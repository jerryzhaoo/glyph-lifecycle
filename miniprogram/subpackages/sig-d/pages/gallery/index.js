// 字体预览页（分包内，可直接 require 本包字体）
const FONTS = require('../../fonts/index.js');
const { STYLES } = require('../../../../utils/signatureStyles');
const { renderSignature } = require('../../../../utils/signatureStylesRenderer');
const { fontByFamily } = require('../../../../utils/fontLoader');
const { iconsFor } = require('../../../../utils/icons');

const IC = {
  red: iconsFor('#C83C23'), ink: iconsFor('#191716'), mute: iconsFor('#78716C'),
  gold: iconsFor('#B8863B'), cream: iconsFor('#FAF6EE'),
};

// 本包字体清单
const FONT_LIST = [
  { family: 'AliDaoLi', cn: '阿里妈妈刀隶体', desc: '隶书·刀刻感' },
  { family: 'HLZhuoShu', cn: '鸿雷拙书简体', desc: '古拙手写' },
  { family: 'JiangXiZhuo', cn: '江西拙楷', desc: '楷书·古拙' },
  { family: 'ShouShu', cn: '手书体', desc: '手写·随意自然' },
  { family: 'YFFeiYun', cn: '云峰飞云体', desc: '飞白·狂放' }
];

Page({
  data: {
    ic: IC,
    fontList: FONT_LIST,
    current: '',
    name: '林疏影',
    styleId: 'yibi',
    ready: false,
    msg: '正在加载字体…',
  },

  onLoad(query) {
    const family = (query && query.family) || FONT_LIST[0].family;
    const name = (query && query.name) || '林疏影';
    this.setData({ current: family, name: name });
  },

  onReady() {
    // 页面渲染完成后 canvas 才能取到节点
    const self = this;
    setTimeout(function () {
      self.doRender();
    }, 100);
  },

  pickFont(e) {
    const family = e.currentTarget.dataset.family;
    this.setData({ current: family });
    this.doRender();
  },

  doRender() {
    const self = this;
    const family = this.data.current;
    const data = FONTS[family];
    if (!data) {
      this.setData({ msg: '字体数据缺失：' + family });
      return;
    }

    wx.loadFontFace({
      global: false,
      scopes: ['webview', 'native'],
      family: family,
      source: 'url("' + data + '")',
      success: function () {
        self.setData({ msg: '' });
        self.draw();
      },
      fail: function (err) {
        self.setData({ msg: '字体加载失败：' + JSON.stringify(err) });
      },
    });
  },

  draw() {
    const self = this;
    const query = wx.createSelectorQuery();
    query.select('#gallery').fields({ node: true, size: true }).exec(function (res) {
      if (!res || !res[0] || !res[0].node) return;
      const canvas = res[0].node;
      const dpr = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2;
      canvas.width = res[0].width * dpr;
      canvas.height = res[0].height * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      const W = 340;
      const H = 165;
      const sx = res[0].width / W;
      const sy = res[0].height / H;

      ctx.save();
      ctx.scale(sx, sy);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#F8F5EE';
      ctx.fillRect(0, 0, W, H);

      const chars = Array.from(self.data.name || '林疏影');
      try {
        renderSignature(ctx, chars, {}, {
          styleId: self.data.styleId,
          ink: '#191716',
          thickness: 2,
          fontOverride: self.data.current,
        });
      } catch (e) {
        // 兜底：直接逐字画
        ctx.fillStyle = '#191716';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const size = Math.min((W - 40) / chars.length, H * 0.6);
        ctx.font = fontByFamily(Math.round(size), self.data.current);
        for (let i = 0; i < chars.length; i++) {
          ctx.fillText(chars[i], 20 + (W - 40) * ((i + 0.5) / chars.length), H / 2);
        }
      }
      ctx.restore();
      self.setData({ ready: true });
    });
  },

  // 选中当前字体，回传给上一页
  useThis() {
    const app = getApp();
    if (app && app.globalData) app.globalData.selectedFontFamily = this.data.current;
    wx.navigateBack();
  },

  back() {
    wx.navigateBack();
  },
});
