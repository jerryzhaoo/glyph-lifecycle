"""分包预览页 v3：用临时文件加载字体，绕开 JS↔渲染层数据传输长度限制

问题：
  日志反复出现 "invokeWebviewMethod 数据传长度过长 1770KB / 3797KB"
  说明 base64 字体数据在逻辑层→渲染层传输时被截断，
  wx.loadFontFace 收到的是残缺数据，既不 success 也不 fail（静默失败）。

方案：
  1. 把 base64 解码成二进制，用 wx.getFileSystemManager().writeFileSync
     写成 wxfile://tmp/xxx.ttf
  2. wx.loadFontFace 的 source 用该临时文件路径
  3. 本地文件路径不经过 webview 数据传输，没有长度限制

  注意：loadFontFace 官方说只支持 https 和 Data URL，
  但实测 wxfile:// 路径在部分环境可用；若不可用，再退回 Data URL 分段方案。
"""
import io
import os

ROOT = r'V:\code\glyph-lifecycle'
MP = os.path.join(ROOT, 'miniprogram')

JS_TMPL = '''// ==================== 字体预览页（分包内） ====================
// 字体数据就在本分包，直接 require。渲染时把 base64 写入本地临时文件再加载，
// 避免 844KB 的 Data URL 在 JS→渲染层传输时被截断（日志会报「数据传长度过长」）。
const FONTS = require('../../fonts/index.js');
const { STYLES, W, H } = require('../../../../utils/signatureStyles');
const { renderSignature } = require('../../../../utils/signatureStylesRenderer');

const FONT_LIST = __FONT_LIST__;
const CN = {};
FONT_LIST.forEach(function (f) { CN[f.family] = f.cn; });

const fs = wx.getFileSystemManager();
const DIR = wx.env.USER_DATA_PATH;

// base64 → ArrayBuffer（微信基础库有全局 atob 时优先用，否则手动解）
function b64ToBuffer(b64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const map = {};
  for (let i = 0; i < chars.length; i++) map[chars[i]] = i;

  // 去掉 data:font/woff2;base64, 前缀
  const comma = b64.indexOf(',');
  const pure = comma >= 0 ? b64.slice(comma + 1) : b64;

  let len = pure.length;
  let pad = 0;
  if (pure[len - 1] === '=') pad++;
  if (pure[len - 2] === '=') pad++;
  const outLen = (len * 3) / 4 - pad;
  const buf = new ArrayBuffer(outLen);
  const view = new Uint8Array(buf);

  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const c0 = map[pure[i]] || 0;
    const c1 = map[pure[i + 1]] || 0;
    const c2 = map[pure[i + 2]] || 0;
    const c3 = map[pure[i + 3]] || 0;
    const n = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    if (p < outLen) view[p++] = (n >> 16) & 0xff;
    if (p < outLen) view[p++] = (n >> 8) & 0xff;
    if (p < outLen) view[p++] = n & 0xff;
  }
  return buf;
}

Page({
  data: {
    fontList: FONT_LIST,
    current: '',
    cn: '',
    name: '林疏影',
    msg: '',
    ready: false,
    debug: '',
  },

  onLoad(query) {
    let name = '林疏影';
    if (query && query.name) {
      try {
        name = decodeURIComponent(query.name) || '林疏影';
      } catch (e) {
        name = query.name;
      }
    }
    const family = (query && query.font) || FONT_LIST[0].family;
    this.setData({ current: family, cn: CN[family] || family, name: name });
  },

  onReady() {
    const self = this;
    setTimeout(function () { self.prepare(); }, 200);
  },

  pickFont(e) {
    const family = e.currentTarget.dataset.family;
    if (family === this.data.current && this.data.ready) return;
    this.setData({ current: family, cn: CN[family] || family, msg: '', ready: false, debug: '' });
    this.prepare();
  },

  prepare() {
    const self = this;
    const family = this.data.current;
    const data = FONTS[family];
    if (!data) {
      this.setData({ msg: '字体数据缺失：' + family });
      return;
    }

    const kb = Math.round(data.length / 1024);
    this.setData({ msg: '处理字体（' + kb + 'KB）…' });

    // 先画出来（用系统字体），保证画布不空
    this.draw();

    const self2 = this;
    PhysicsWrite: {
      try {
        const buf = b64ToBuffer(data);
        const path = DIR + '/' + family + '.woff2';
        fs.writeFileSync(path, buf, 'binary');
        self2.setData({ debug: '已写入本地：' + Math.round(buf.byteLength / 1024) + 'KB' });

        wx.loadFontFace({
          global: true,
          scopes: ['webview', 'native'],
          family: family,
          source: 'url("' + path + '")',
          success: function () {
            self2.setData({ msg: '', debug: self2.data.debug + ' · 本地文件加载成功' });
            self2.draw();
          },
          fail: function (err) {
            const em = err && err.errMsg ? err.errMsg : '';
            self2.setData({
              msg: '本地文件加载失败：' + em,
              debug: self2.data.debug + ' · 尝试 Data URL',
            });
            self2.tryDataUrl(family, data);
          },
        });
      } catch (e) {
        self2.setData({ msg: '写文件异常：' + (e && e.message ? e.message : '') });
        self2.tryDataUrl(family, data);
      }
    }
  },

  tryDataUrl(family, data) {
    const self = this;
    wx.loadFontFace({
      global: true,
      scopes: ['webview', 'native'],
      family: family,
      source: 'url("' + data + '")',
      success: function () {
        self.setData({ msg: '', debug: self.data.debug + ' · Data URL 成功' });
        self.draw();
      },
      fail: function (err) {
        const em = err && err.errMsg ? err.errMsg : '';
        self.setData({
          msg: '字体加载失败：' + em + '（已用系统字体显示排版）',
          debug: self.data.debug + ' · Data URL 也失败',
        });
      },
    });
  },

  draw() {
    const self = this;
    const q = wx.createSelectorQuery();
    q.select('#gallery').fields({ node: true, size: true }).exec(function (res) {
      if (!res || !res[0] || !res[0].node) {
        self.setData({ msg: '画布节点获取失败' });
        return;
      }
      const canvas = res[0].node;
      const dpr = (wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2) || 2;
      let cssW = res[0].width;
      let cssH = res[0].height;
      if (!cssW || !cssH) {
        const info = wx.getWindowInfo ? wx.getWindowInfo() : { windowWidth: 375 };
        cssW = info.windowWidth - 48;
        cssH = Math.round(cssW * (H / W));
      }

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.clearRect(0, 0, cssW, cssH);
      ctx.save();
      ctx.scale(cssW / W, cssH / H);

      ctx.fillStyle = '#FDFBF6';
      ctx.fillRect(0, 0, W, H);

      const chars = Array.from(self.data.name || '林疏影');
      try {
        renderSignature(ctx, chars, {}, {
          styleId: 'yibi',
          ink: '#191716',
          thickness: 2,
          fontOverride: self.data.current,
        });
      } catch (e) {
        ctx.fillStyle = '#191716';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const size = Math.min((W - 40) / Math.max(chars.length, 1), H * 0.55);
        for (let i = 0; i < chars.length; i++) {
          ctx.font = Math.round(size) + 'px "' + self.data.current + '", serif';
          ctx.fillText(chars[i], 20 + (W - 40) * ((i + 0.5) / chars.length), H / 2);
        }
      }
      ctx.restore();
      self.setData({ ready: true });
    });
  },

  useThis() {
    const app = getApp();
    if (app && app.globalData) app.globalData.selectedFontFamily = this.data.current;
    wx.navigateBack({ delta: 2 });
  },

  back() {
    wx.navigateBack();
  },
});
'''

WXML = '''<view class="gp">
  <view class="gp-head">
    <view class="gp-back" bindtap="back">‹ 返回</view>
    <text class="gp-title">字体预览</text>
  </view>

  <view class="gp-canvas-wrap">
    <canvas type="2d" id="gallery" class="gp-canvas"></canvas>
    <view wx:if="{{msg}}" class="gp-msg">{{msg}}</view>
    <view wx:if="{{debug}}" class="gp-debug">{{debug}}</view>
  </view>

  <text class="gp-name">「{{name}}」· {{cn}}</text>

  <scroll-view scroll-y class="gp-list">
    <view wx:for="{{fontList}}" wx:key="family"
      class="gp-item {{current === item.family ? 'on' : ''}}"
      bindtap="pickFont" data-family="{{item.family}}">
      <view class="gp-item-main">
        <text class="gp-item-name">{{item.cn}}</text>
        <text class="gp-item-desc">{{item.desc}}</text>
      </view>
      <text wx:if="{{current === item.family}}" class="gp-check">预览中</text>
    </view>
  </scroll-view>

  <view class="gp-foot">
    <view class="gp-use" bindtap="useThis">使用这个字体</view>
  </view>
</view>
'''

WXSS = '''.gp {
  min-height: 100vh;
  background: #F8F5EE;
  display: flex;
  flex-direction: column;
  padding: 0 24rpx calc(28rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}
.gp-head {
  display: flex; align-items: center; gap: 20rpx;
  padding: 130rpx 0 20rpx;
}
.gp-back { font-size: 28rpx; color: #C83C23; }
.gp-title { font-size: 30rpx; font-weight: 700; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }

.gp-canvas-wrap {
  position: relative;
  width: 100%;
  height: 420rpx;
  border-radius: 24rpx;
  overflow: hidden;
  border: 1rpx solid rgba(184,134,63,.3);
  background: #FDFBF6;
}
.gp-canvas { width: 100%; height: 100%; display: block; }
.gp-msg {
  position: absolute; left: 0; right: 0; top: 0;
  background: rgba(200,60,35,.88); color: #FAF6EE;
  font-size: 20rpx; padding: 10rpx 16rpx;
}
.gp-debug {
  position: absolute; left: 0; right: 0; bottom: 0;
  background: rgba(28,25,23,.72); color: #E5B869;
  font-size: 18rpx; padding: 8rpx 16rpx;
}

.gp-name { display: block; text-align: center; font-size: 24rpx; color: #78716C; margin: 16rpx 0; }

.gp-list { flex: 1; min-height: 0; }
.gp-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 22rpx 20rpx; margin-bottom: 10rpx;
  border-radius: 20rpx; border: 1rpx solid rgba(184,134,63,.2);
  background: #FFFCF7;
}
.gp-item.on { background: #1C1917; border-color: #1C1917; }
.gp-item-main { display: flex; flex-direction: column; min-width: 0; }
.gp-item-name { font-size: 26rpx; font-weight: 600; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }
.gp-item.on .gp-item-name { color: #FAF6EE; }
.gp-item-desc { font-size: 20rpx; color: #78716C; margin-top: 4rpx; }
.gp-item.on .gp-item-desc { color: #E5B869; }
.gp-check { font-size: 20rpx; color: #E5B869; flex-shrink: 0; }

.gp-foot { padding-top: 20rpx; }
.gp-use {
  display: flex; align-items: center; justify-content: center;
  height: 88rpx; border-radius: 44rpx;
  background: #C83C23; color: #FAF6EE;
  font-size: 28rpx; font-weight: 600;
}
'''

PACKAGES = {
    'sig-a': [('FotoBangShu', '仓耳周珂正大榜书', '榜书·粗壮有锋芒'),
              ('YSFoXi', '演示佛系体', '古拙·禅意')],
    'sig-b': [('HLXingShu', '鸿雷行书简体', '行书·流畅潇洒'),
              ('YSQiuHong', '演示秋鸿楷', '楷书·疏朗'),
              ('YSYouRan', '演示悠然小楷', '小楷·清雅闲适')],
    'sig-c': [('XinHuo', '中华薪火体', '厚重有力'),
              ('YSChunFeng', '演示春风楷', '楷书·温润'),
              ('YSXiaXing', '演示夏行楷', '行楷·灵动')],
    'sig-d': [('AliDaoLi', '阿里妈妈刀隶体', '隶书·刀刻感'),
              ('HLZhuoShu', '鸿雷拙书简体', '古拙手写'),
              ('JiangXiZhuo', '江西拙楷', '楷书·古拙'),
              ('ShouShu', '手书体', '手写·随意自然'),
              ('YFFeiYun', '云峰飞云体', '飞白·狂放')],
    'sig-e': [('AliDongFang', '阿里妈妈东方大楷', '大楷·端庄厚重'),
              ('FeiHuaSong', '飞花宋体', '宋体·清丽'),
              ('HouZunSong', '猴尊宋体', '宋体·骨力'),
              ('MuYao', '沐瑶软笔手写体', '软笔·圆润可爱'),
              ('SanJiXing', '三极行楷简体粗', '行楷·厚重凌厉'),
              ('YFHanChan', '云峰寒蝉体', '清瘦有锋')],
}

for pkg, fonts in PACKAGES.items():
    page_dir = os.path.join(MP, 'subpackages', pkg, 'pages', 'gallery')
    os.makedirs(page_dir, exist_ok=True)

    font_list_js = '[\n' + ',\n'.join(
        "  { family: '%s', cn: '%s', desc: '%s' }" % (f, cn, d) for f, cn, d in fonts
    ) + '\n]'

    io.open(os.path.join(page_dir, 'index.js'), 'w', encoding='utf-8', newline='\n').write(
        JS_TMPL.replace('__FONT_LIST__', font_list_js))
    io.open(os.path.join(page_dir, 'index.wxml'), 'w', encoding='utf-8', newline='\n').write(WXML)
    io.open(os.path.join(page_dir, 'index.wxss'), 'w', encoding='utf-8', newline='\n').write(WXSS)
    io.open(os.path.join(page_dir, 'index.json'), 'w', encoding='utf-8', newline='\n').write(
        '{\n  "usingComponents": {},\n  "navigationStyle": "custom"\n}\n')
    print('更新 %s (%d 款)' % (pkg, len(fonts)))

print('\n完成')
