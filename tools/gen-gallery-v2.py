"""主包字体目录页 + 修正分包预览页

架构（本次修正）：
- 主包 pages/font-gallery = 目录页，列出全部 19 款，按所属分包分组
- 点任意字体 → navigateTo 该分包内的 pages/gallery/index?font=xxx
- 分包预览页在自己包内 require 字体，渲染可靠

关键修正：
1. wx.loadSubpackage 不会执行分包 entry，主包拿不到分包字体数据 → 放弃该方案
2. 分包预览页的画布尺寸做兜底（防止 width/height 为 0 导致空白）
3. 错误信息直接显示在画布上，便于排查
"""
import io
import os

ROOT = r'V:\code\glyph-lifecycle'
MP = os.path.join(ROOT, 'miniprogram')

# ---------- 1. 主包目录页 ----------
MAIN_JS = '''// ==================== 字体目录页 ====================
// 字体数据按体积分装在 5 个分包里（共 8.4MB），主包无法直接读取分包内的字体数据。
// 因此本页只做目录：列出全部 19 款，点击后跳转到字体所在分包的预览页渲染。
const { FONT_LIST } = require('../../utils/signatureStyles');

Page({
  data: {
    groups: [],
    total: FONT_LIST.length,
    name: '林疏影',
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

    // 按分包分组
    const pkgOrder = ['sig-a', 'sig-b', 'sig-c', 'sig-d', 'sig-e'];
    const map = {};
    FONT_LIST.forEach(function (f) {
      if (!map[f.pkg]) map[f.pkg] = [];
      map[f.pkg].push(f);
    });

    const groups = [];
    pkgOrder.forEach(function (pkg, i) {
      if (!map[pkg]) return;
      groups.push({
        pkg: pkg,
        label: '第 ' + (i + 1) + ' 组 · ' + map[pkg].length + ' 款',
        fonts: map[pkg],
      });
    });

    this.setData({ groups: groups, name: name });
  },

  // 点某款字体 → 去它所在的包预览
  openFont(e) {
    const family = e.currentTarget.dataset.family;
    const pkg = e.currentTarget.dataset.pkg;
    wx.navigateTo({
      url: '/subpackages/' + pkg + '/pages/gallery/index?font=' + family +
        '&name=' + encodeURIComponent(this.data.name),
    });
  },

  useThis(e) {
    const family = e.currentTarget.dataset.family;
    const app = getApp();
    if (app && app.globalData) app.globalData.selectedFontFamily = family;
    wx.navigateBack();
  },

  back() {
    wx.navigateBack();
  },
});
'''

MAIN_JSON = '''{
  "usingComponents": {},
  "navigationStyle": "custom"
}
'''

MAIN_WXML = '''<view class="fd">
  <view class="fd-head">
    <view class="fd-back" bindtap="back">‹ 返回</view>
    <text class="fd-title">全部字体（{{total}} 款）</text>
  </view>

  <text class="fd-hint">点击任意字体查看「{{name}}」的实际效果</text>

  <scroll-view scroll-y class="fd-scroll">
    <view wx:for="{{groups}}" wx:key="pkg" class="fd-group">
      <text class="fd-group-label">{{item.label}}</text>
      <view wx:for="{{item.fonts}}" wx:for-item="f" wx:key="family"
        class="fd-item" bindtap="openFont" data-family="{{f.family}}" data-pkg="{{item.pkg}}">
        <view class="fd-item-main">
          <text class="fd-item-name">{{f.cn}}</text>
          <text class="fd-item-desc">{{f.desc}}</text>
        </view>
        <text class="fd-item-go">查看 ›</text>
      </view>
    </view>
  </scroll-view>
</view>
'''

MAIN_WXSS = '''.fd {
  min-height: 100vh;
  background: #F8F5EE;
  display: flex;
  flex-direction: column;
  padding: 0 24rpx calc(28rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}
.fd-head {
  display: flex; align-items: center; gap: 20rpx;
  padding: 130rpx 0 16rpx;
}
.fd-back { font-size: 28rpx; color: #C83C23; }
.fd-title { font-size: 30rpx; font-weight: 700; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }
.fd-hint { display: block; font-size: 22rpx; color: #A8A29E; margin-bottom: 20rpx; }

.fd-scroll { flex: 1; min-height: 0; }
.fd-group { margin-bottom: 28rpx; }
.fd-group-label {
  display: block; font-size: 20rpx; color: #B8863B;
  padding: 10rpx 4rpx; letter-spacing: 1rpx;
}
.fd-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 22rpx 20rpx; margin-bottom: 10rpx;
  border-radius: 20rpx; border: 1rpx solid rgba(184,134,63,.2);
  background: #FFFCF7;
}
.fd-item-main { display: flex; flex-direction: column; min-width: 0; }
.fd-item-name { font-size: 26rpx; font-weight: 600; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }
.fd-item-desc { font-size: 20rpx; color: #78716C; margin-top: 4rpx; }
.fd-item-go { font-size: 22rpx; color: #C83C23; flex-shrink: 0; }
'''

for n, c in [('index.js', MAIN_JS), ('index.json', MAIN_JSON), ('index.wxml', MAIN_WXML), ('index.wxss', MAIN_WXSS)]:
    p = os.path.join(MP, 'pages', 'font-gallery', n)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(c)
print('主包目录页: pages/font-gallery')

# ---------- 2. 修正分包预览页 ----------
SUB_JS_TMPL = '''// ==================== 字体预览页（分包内） ====================
// 字体数据在本分包内，可直接 require，不依赖跨包加载。
const FONTS = require('../../fonts/index.js');
const { STYLES, W, H } = require('../../../../utils/signatureStyles');
const { renderSignature } = require('../../../../utils/signatureStylesRenderer');

const FONT_LIST = __FONT_LIST__;
const CN = {};
FONT_LIST.forEach(function (f) { CN[f.family] = f.cn; });

Page({
  data: {
    fontList: FONT_LIST,
    current: '',
    cn: '',
    name: '林疏影',
    msg: '',
    ready: false,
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
    this.setData({
      current: family,
      cn: CN[family] || family,
      name: name,
    });
  },

  onReady() {
    const self = this;
    // 等布局稳定后再取 canvas 节点
    setTimeout(function () { self.prepare(); }, 150);
  },

  pickFont(e) {
    const family = e.currentTarget.dataset.family;
    this.setData({ current: family, cn: CN[family] || family, msg: '', ready: false });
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
    this.setData({ msg: '正在注册字体（' + Math.round(data.length / 1024) + 'KB）…' });

    wx.loadFontFace({
      global: true,
      scopes: ['webview', 'native'],
      family: family,
      source: 'url("' + data + '")',
      success: function () {
        self.setData({ msg: '' });
        self.draw();
      },
      fail: function (err) {
        const kb = Math.round(data.length / 1024);
        self.setData({ msg: '字体注册失败（' + kb + 'KB）：' + (err && err.errMsg ? err.errMsg : '') });
        // 即使字体没注册成功，也用系统字体画出来，至少能看到排版
        self.draw();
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
      // 兜底：如果容器尺寸为 0，用屏幕宽度推算
      let cssW = res[0].width;
      let cssH = res[0].height;
      if (!cssW || !cssH) {
        const info = wx.getWindowInfo ? wx.getWindowInfo() : { windowWidth: 375 };
        cssW = info.windowWidth - 48;
        cssH = cssW * (H / W);
        self.setData({ msg: '容器尺寸为 0，已用兜底尺寸' });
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
        // 兜底：逐字居中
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

SUB_WXML = '''<view class="gp">
  <view class="gp-head">
    <view class="gp-back" bindtap="back">‹ 返回</view>
    <text class="gp-title">字体预览</text>
  </view>

  <view class="gp-canvas-wrap">
    <canvas type="2d" id="gallery" class="gp-canvas"></canvas>
    <view wx:if="{{msg}}" class="gp-msg">{{msg}}</view>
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

SUB_WXSS = '''.gp {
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
  position: absolute; left: 0; right: 0; bottom: 0;
  background: rgba(200,60,35,.88); color: #FAF6EE;
  font-size: 20rpx; padding: 10rpx 16rpx;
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
        SUB_JS_TMPL.replace('__FONT_LIST__', font_list_js))
    io.open(os.path.join(page_dir, 'index.wxml'), 'w', encoding='utf-8', newline='\n').write(SUB_WXML)
    io.open(os.path.join(page_dir, 'index.wxss'), 'w', encoding='utf-8', newline='\n').write(SUB_WXSS)
    io.open(os.path.join(page_dir, 'index.json'), 'w', encoding='utf-8', newline='\n').write(
        '{\n  "usingComponents": {},\n  "navigationStyle": "custom"\n}\n')
    print('分包预览页: %s (%d 款)' % (pkg, len(fonts)))

print('\n完成')
