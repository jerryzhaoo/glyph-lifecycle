// ==================== 字体预览页（分包内） ====================
// 字体数据就在本分包，直接 require。渲染时把 base64 写入本地临时文件再加载，
// 避免 844KB 的 Data URL 在 JS→渲染层传输时被截断（日志会报「数据传长度过长」）。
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
    canvasStyle: '',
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

    try {
      const buf = b64ToBuffer(data);
      const path = DIR + '/' + family + '.woff2';
      fs.writeFileSync(path, buf, 'binary');
      const sizeKb = Math.round(buf.byteLength / 1024);
      this.setData({ debug: '已写入本地文件 ' + sizeKb + 'KB' });

      wx.loadFontFace({
        global: true,
        scopes: ['webview', 'native'],
        family: family,
        source: 'url("' + path + '")',
        success: () => {
          this.setData({ msg: '', debug: '本地文件加载成功（' + sizeKb + 'KB）' });
          this.draw();
        },
        fail: (err) => {
          const em = (err && err.errMsg) ? err.errMsg : '';
          this.setData({
            msg: '本地文件加载失败：' + em,
            debug: '回退到 Data URL 方式',
          });
          this.tryDataUrl(family, data);
        },
      });
    } catch (e) {
      this.setData({ msg: '写文件异常：' + (e && e.message ? e.message : '') });
      this.tryDataUrl(family, data);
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
      const win = wx.getWindowInfo ? wx.getWindowInfo() : { windowWidth: 375 };

      // 宽度取容器实际宽度；高度严格按 340:165 等比推算，避免纵向拉伸
      const cssW = res[0].width || Math.round(win.windowWidth - 24);
      const cssH = Math.round(cssW * (H / W));

      // 缓存已设过的高度，只在需要时才 setData（避免反复触发布局重排）
      const styleH = 'height:' + cssH + 'px;';
      if (self.data.canvasStyle !== styleH) {
        self.setData({ canvasStyle: styleH });
      }

      // 位图尺寸只在变化时重设（反复重设会让原生画布重新叠到最上层）
      const bw = Math.round(cssW * dpr);
      const bh = Math.round(cssH * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }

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
