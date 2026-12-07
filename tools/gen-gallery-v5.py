"""v5：预览页彻底放弃 canvas，改用 WXML text + font-family

为什么要换：
canvas 2d 在这台环境下问题不断：
  - 父容器 overflow/border-radius 导致降级原生层，内容错位压导航栏
  - 位图尺寸与 CSS 尺寸不一致时内容不可见
  - dpr / setTransform 组合容易出错
  - 日志持续报「数据传输长度过长」

决定性简化：
wx.loadFontFace({ global: true, scopes: ['webview'] }) 注册的字体，
可以直接在 WXSS/内联 style 里用 font-family 引用 —— 完全不需要 canvas。

于是预览页变成：
  <view style="font-family: 'FontFamily', serif">
    <text>林</text><text>疏</text><text>影</text>
  </view>

字体加载成功 → 立即显示该字体的字形；加载失败 → 显示系统宋体，
并且页面上明确提示失败原因。零 canvas、零 dpr、零图片数据传输。
"""
import io
import os

ROOT = r'V:\code\glyph-lifecycle'
MP = os.path.join(ROOT, 'miniprogram')

JS_TMPL = '''// ==================== 字体预览页（分包内，纯 WXML 渲染） ====================
// 不依赖 canvas：wx.loadFontFace 注册后，直接用 font-family 在 WXML 里引用。
// 这样彻底避开 canvas 2d 的降级、dpr、位图尺寸、数据传输等问题。
const FONTS = require('../../fonts/index.js');

const FONT_LIST = __FONT_LIST__;
const CN = {};
FONT_LIST.forEach(function (f) { CN[f.family] = f.cn; });

const fs = wx.getFileSystemManager();
const DIR = wx.env.USER_DATA_PATH;

// base64 → ArrayBuffer（小程序环境不保证有全局 atob，手动解）
function b64ToBuffer(b64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const map = {};
  for (let i = 0; i < chars.length; i++) map[chars[i]] = i;

  const comma = b64.indexOf(',');
  const pure = comma >= 0 ? b64.slice(comma + 1) : b64;

  const len = pure.length;
  let pad = 0;
  if (pure[len - 1] === '=') pad++;
  if (pure[len - 2] === '=') pad++;
  const outLen = Math.floor((len * 3) / 4) - pad;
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
    chars: [],
    // 是否已成功注册字体（true 时 WXML 用真实字体族，否则回退宋体）
    fontReady: false,
    status: '',
    errMsg: '',
    loadedFamilies: {},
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
    const chars = Array.from(name);
    this.setData({
      current: family,
      cn: CN[family] || family,
      name: name,
      chars: chars,
    });
  },

  onReady() {
    this.apply(this.data.current);
  },

  pickFont(e) {
    const family = e.currentTarget.dataset.family;
    if (family === this.data.current && this.data.fontReady) return;
    this.setData({
      current: family,
      cn: CN[family] || family,
      fontReady: false,
      errMsg: '',
      status: '正在加载…',
    });
    this.apply(family);
  },

  // 加载并注册字体，成功后 WXML 立刻用新字体族渲染
  apply(family) {
    const data = FONTS[family];
    if (!data) {
      this.setData({ errMsg: '字体数据缺失：' + family, status: '' });
      return;
    }

    // 已注册过就直接用
    if (this.data.loadedFamilies[family]) {
      this.setData({ fontReady: true, status: '字体已就绪', errMsg: '' });
      return;
    }

    const kb = Math.round(data.length / 1024);
    this.setData({ status: '正在写入字体文件（' + kb + 'KB）…' });

    const path = DIR + '/' + family + '.woff2';
    try {
      const buf = b64ToBuffer(data);
      fs.writeFileSync(path, buf, 'binary');
      this.setData({ status: '已写入 ' + Math.round(buf.byteLength / 1024) + 'KB，正在注册…' });
      this.register(family, 'url("' + path + '")', data, kb);
    } catch (e) {
      this.setData({ errMsg: '写文件失败：' + (e && e.message ? e.message : '') });
      // 回退 Data URL
      this.register(family, 'url("' + data + '")', data, kb);
    }
  },

  register(family, source, data, kb) {
    const self = this;
    wx.loadFontFace({
      global: true,
      scopes: ['webview', 'native'],
      family: family,
      source: source,
      success: function () {
        const loaded = self.data.loadedFamilies;
        loaded[family] = true;
        self.setData({
          fontReady: true,
          loadedFamilies: loaded,
          status: '加载成功（' + kb + 'KB）',
          errMsg: '',
        });
      },
      fail: function (err) {
        const em = (err && err.errMsg) ? err.errMsg : '未知错误';
        // 本地文件失败时，尝试 Data URL 一次
        if (source.indexOf('data:') < 0 && source.indexOf('.woff2') >= 0) {
          self.setData({ status: '本地文件失败，改用 Data URL 重试…' });
          self.register(family, 'url("' + data + '")', data, kb);
          return;
        }
        self.setData({
          fontReady: false,
          errMsg: '字体注册失败：' + em,
          status: '当前用系统宋体显示',
        });
      },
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

  <!-- 预览区：直接用 font-family 渲染，不用 canvas
       fontReady 为 true 时使用真实字体族，否则回退系统宋体 -->
  <view class="gp-preview" style="font-family: {{fontReady ? current : 'serif'}}, 'Songti SC', serif;">
    <text class="gp-char" wx:for="{{chars}}" wx:key="index">{{item}}</text>
  </view>

  <view class="gp-bar">
    <text wx:if="{{status}}" class="gp-status">{{status}}</text>
    <text wx:if="{{errMsg}}" class="gp-err">{{errMsg}}</text>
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
  padding: 130rpx 0 24rpx;
  flex-shrink: 0;
}
.gp-back { font-size: 28rpx; color: #C83C23; }
.gp-title { font-size: 30rpx; font-weight: 700; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }

/* 预览区：大字并排显示 */
.gp-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 300rpx;
  padding: 30rpx 20rpx;
  background: #FDFBF6;
  border: 1rpx solid rgba(184,134,63,.35);
  border-radius: 20rpx;
  box-sizing: border-box;
}
.gp-char {
  font-size: 150rpx;
  line-height: 1.05;
  color: #191716;
  margin: 0 4rpx;
}

.gp-bar {
  display: flex; flex-direction: column; gap: 6rpx;
  padding: 14rpx 4rpx;
  min-height: 44rpx;
}
.gp-status { font-size: 20rpx; color: #A8A29E; }
.gp-err { font-size: 20rpx; color: #C83C23; }

.gp-name { display: block; text-align: center; font-size: 24rpx; color: #78716C; margin-bottom: 16rpx; }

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

.gp-foot { padding-top: 20rpx; flex-shrink: 0; }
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
    print('重写 %s (%d 款) —— 纯 WXML 渲染' % (pkg, len(fonts)))

print('\n完成')
