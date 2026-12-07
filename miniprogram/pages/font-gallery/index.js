// ==================== 字体总览页 ====================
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
