"""生成「字体总览页」（主包内）

架构：
1. 主包页面，通过 wx.loadSubpackage 依次加载 5 个字体分包
2. 每个分包的 entry（fonts/index.js）执行时把字体注册到 globalData.__sigFonts
3. 页面从 globalData 读取全部 19 款字体，逐个渲染预览
4. 选中后写 globalData.selectedFontFamily，navigateBack 返回

这样：
- 一个页面看到全部 19 款（不再分 5 个包各看一部分）
- 分包内静态 require → 字体被编译器收录
- 不依赖跨包 require.async
"""
import os

ROOT = r'V:\code\glyph-lifecycle'
PAGEDIR = os.path.join(ROOT, 'miniprogram', 'pages', 'font-gallery')
os.makedirs(PAGEDIR, exist_ok=True)

JS = '''// ==================== 字体总览页 ====================
// 展示全部 19 款艺术签字体的实际渲染效果，可逐个切换预览并选用。
//
// 关键机制：
// 字体数据以 base64 存在 5 个分包里，每个分包有 entry 文件静态 require 自身字体，
// 并在执行时注册到 getApp().globalData.__sigFonts。
// 本页调用 wx.loadSubpackage 触发分包注入 → entry 执行 → 字体进入 globalData。
const { FONT_LIST, STYLES, W, H } = require('../../utils/signatureStyles');
const { renderSignature } = require('../../utils/signatureStylesRenderer');
const { fontByFamily } = require('../../utils/fontLoader');
const { PAPER_THEMES } = require('../../utils/nameData');

const SUBPACKAGES = ['sig-a', 'sig-b', 'sig-c', 'sig-d', 'sig-e'];

Page({
  data: {
    fontList: FONT_LIST,
    current: '',
    name: '林疏影',
    loadedCount: 0,
    totalCount: FONT_LIST.length,
    loading: true,
    progressText: '正在加载字体…',
    failMsg: '',
  },

  onLoad(query) {
    const raw = (query && query.name) || '';
    let name = '林疏影';
    if (raw) {
      try {
        name = decodeURIComponent(raw) || '林疏影';
      } catch (e) {
        name = raw;
      }
    }
    const family = (query && query.family) || FONT_LIST[0].family;
    this.setData({ name: name, current: family });
  },

  onReady() {
    const self = this;
    this.loadAllPackages().then(function () {
      self.setData({ loading: false });
      self.renderCurrent();
    });
  },

  // 并行加载 5 个字体分包
  loadAllPackages() {
    const self = this;
    const globalData = getApp().globalData;

    // 有些环境可能已经预加载过
    if (globalData.__sigFonts && Object.keys(globalData.__sigFonts).length >= FONT_LIST.length) {
      this.setData({ loadedCount: FONT_LIST.length, progressText: '' });
      return Promise.resolve();
    }

    const tasks = SUBPACKAGES.map(function (pkg) {
      return new Promise(function (resolve) {
        if (typeof wx.loadSubpackage !== 'function') {
          resolve(false);
          return;
        }
        wx.loadSubpackage({
          name: pkg,
          success: function () {
            const fonts = globalData.__sigFonts || {};
            self.setData({
              loadedCount: Object.keys(fonts).length,
              progressText: '已加载 ' + Object.keys(fonts).length + ' / ' + FONT_LIST.length + ' 款字体',
            });
            resolve(true);
          },
          fail: function (err) {
            console.error('[fontGallery] 分包加载失败:', pkg, JSON.stringify(err));
            resolve(false);
          },
        });
      });
    });

    return Promise.all(tasks).then(function () {
      const fonts = globalData.__sigFonts || {};
      const n = Object.keys(fonts).length;
      self.setData({
        loadedCount: n,
        progressText: n < FONT_LIST.length ? '部分字体未能加载（' + n + '/' + FONT_LIST.length + '）' : '',
      });
      return true;
    });
  },

  pickFont(e) {
    const family = e.currentTarget.dataset.family;
    this.setData({ current: family, failMsg: '' });
    this.renderCurrent();
  },

  renderCurrent() {
    const self = this;
    const family = this.data.current;
    const fonts = getApp().globalData.__sigFonts || {};
    const source = fonts[family];

    if (!source) {
      this.setData({ failMsg: '字体数据未加载：' + family });
      return;
    }

    wx.loadFontFace({
      global: true,
      scopes: ['webview', 'native'],
      family: family,
      source: 'url("' + source + '")',
      success: function () {
        self.draw();
      },
      fail: function (err) {
        console.error('[fontGallery] loadFontFace 失败:', family, JSON.stringify(err),
          Math.round(source.length / 1024) + 'KB');
        self.setData({ failMsg: '字体注册失败（' + Math.round(source.length / 1024) + 'KB）：' + JSON.stringify(err) });
      },
    });
  },

  draw() {
    const self = this;
    const query = wx.createSelectorQuery();
    query.select('#gallery').fields({ node: true, size: true }).exec(function (res) {
      if (!res || !res[0] || !res[0].node) {
        self.setData({ failMsg: '画布节点获取失败' });
        return;
      }
      const canvas = res[0].node;
      const dpr = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2;
      const cssW = res[0].width;
      const cssH = res[0].height;
      canvas.width = cssW * dpr;
      canvas.height = cssH * dpr;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      const sx = cssW / W;
      const sy = cssH / H;

      ctx.clearRect(0, 0, cssW, cssH);
      ctx.save();
      ctx.scale(sx, sy);

      // 宣纸底
      ctx.fillStyle = '#F8F5EE';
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
        console.error('[fontGallery] renderSignature 异常:', e && e.message);
        // 兜底：逐字居中排布
        ctx.fillStyle = '#191716';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const size = Math.min((W - 40) / Math.max(chars.length, 1), H * 0.55);
        ctx.font = fontByFamily(Math.round(size), self.data.current);
        for (let i = 0; i < chars.length; i++) {
          ctx.fillText(chars[i], 20 + (W - 40) * ((i + 0.5) / chars.length), H / 2);
        }
      }

      ctx.restore();
      self.setData({ failMsg: '' });
    });
  },

  useThis() {
    const app = getApp();
    if (app && app.globalData) app.globalData.selectedFontFamily = this.data.current;
    wx.navigateBack();
  },

  back() {
    wx.navigateBack();
  },
});
'''

JSON_FILE = '''{
  "usingComponents": {},
  "navigationStyle": "custom"
}
'''

WXML = '''<view class="fg">
  <view class="fg-head">
    <view class="fg-back" bindtap="back">‹ 返回</view>
    <text class="fg-title">全部字体（{{totalCount}} 款）</text>
  </view>

  <!-- 预览区 -->
  <view class="fg-canvas-wrap">
    <canvas type="2d" id="gallery" class="fg-canvas"></canvas>
    <view wx:if="{{loading}}" class="fg-overlay">
      <text class="fg-overlay-text">{{progressText}}</text>
    </view>
    <view wx:if="{{failMsg}}" class="fg-error">{{failMsg}}</view>
  </view>

  <text class="fg-name">「{{name}}」</text>

  <!-- 字体列表 -->
  <scroll-view scroll-y class="fg-list">
    <view wx:for="{{fontList}}" wx:key="family"
      class="fg-item {{current === item.family ? 'on' : ''}}"
      bindtap="pickFont" data-family="{{item.family}}">
      <view class="fg-item-main">
        <text class="fg-item-name">{{item.cn}}</text>
        <text class="fg-item-desc">{{item.desc}}</text>
      </view>
      <text wx:if="{{current === item.family}}" class="fg-check">预览中</text>
    </view>
  </scroll-view>

  <view class="fg-foot">
    <view class="fg-use" bindtap="useThis">使用这个字体</view>
  </view>
</view>
'''

WXSS = '''.fg {
  position: relative;
  min-height: 100vh;
  background: #F8F5EE;
  display: flex;
  flex-direction: column;
  padding: 0 24rpx calc(28rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}
.fg-head {
  display: flex; align-items: center; gap: 20rpx;
  padding: 130rpx 0 24rpx;   /* 避开自定义导航栏 */
}
.fg-back { font-size: 28rpx; color: #C83C23; }
.fg-title { font-size: 30rpx; font-weight: 700; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }

.fg-canvas-wrap {
  position: relative;
  width: 100%;
  height: 420rpx;
  border-radius: 24rpx;
  overflow: hidden;
  border: 1rpx solid rgba(184,134,63,.3);
  background: #F8F5EE;
}
.fg-canvas { width: 100%; height: 100%; }

.fg-overlay {
  position: absolute; left: 0; top: 0; right: 0; bottom: 0;
  display: flex; align-items: center; justify-content: center;
  background: rgba(248,245,238,.85);
}
.fg-overlay-text { font-size: 24rpx; color: #78716C; }

.fg-error {
  position: absolute; left: 0; right: 0; bottom: 0;
  background: rgba(200,60,35,.9); color: #FAF6EE;
  font-size: 20rpx; padding: 12rpx 16rpx;
}

.fg-name { display: block; text-align: center; font-size: 24rpx; color: #78716C; margin: 18rpx 0; }

.fg-list { flex: 1; min-height: 0; }
.fg-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 22rpx 20rpx; margin-bottom: 10rpx;
  border-radius: 20rpx; border: 1rpx solid rgba(184,134,63,.2);
  background: #FFFCF7;
}
.fg-item.on { background: #1C1917; border-color: #1C1917; }
.fg-item-main { display: flex; flex-direction: column; min-width: 0; }
.fg-item-name { font-size: 26rpx; font-weight: 600; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }
.fg-item.on .fg-item-name { color: #FAF6EE; }
.fg-item-desc { font-size: 20rpx; color: #78716C; margin-top: 4rpx; }
.fg-item.on .fg-item-desc { color: #E5B869; }
.fg-check { font-size: 20rpx; color: #E5B869; flex-shrink: 0; }

.fg-foot { padding-top: 20rpx; }
.fg-use {
  display: flex; align-items: center; justify-content: center;
  height: 88rpx; border-radius: 44rpx;
  background: #C83C23; color: #FAF6EE;
  font-size: 28rpx; font-weight: 600;
}
'''

for name, content in [('index.js', JS), ('index.json', JSON_FILE), ('index.wxml', WXML), ('index.wxss', WXSS)]:
    with open(os.path.join(PAGEDIR, name), 'w', encoding='utf-8', newline='\n') as f:
        f.write(content)

print('已生成 pages/font-gallery/index.{js,json,wxml,wxss}')
