// ==================== 字体预览页（分包内） ====================
// 字体数据在本分包内，可直接 require，不依赖跨包加载。
const FONTS = require('../../fonts/index.js');
const { STYLES, W, H } = require('../../../../utils/signatureStyles');
const { renderSignature } = require('../../../../utils/signatureStylesRenderer');

const FONT_LIST = [
  { family: 'AliDongFang', cn: '阿里妈妈东方大楷', desc: '大楷·端庄厚重' },
  { family: 'FeiHuaSong', cn: '飞花宋体', desc: '宋体·清丽' },
  { family: 'HouZunSong', cn: '猴尊宋体', desc: '宋体·骨力' },
  { family: 'MuYao', cn: '沐瑶软笔手写体', desc: '软笔·圆润可爱' },
  { family: 'SanJiXing', cn: '三极行楷简体粗', desc: '行楷·厚重凌厉' },
  { family: 'YFHanChan', cn: '云峰寒蝉体', desc: '清瘦有锋' }
];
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
