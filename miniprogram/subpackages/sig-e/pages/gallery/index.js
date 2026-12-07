// ==================== 字体预览页（分包内，纯 WXML 渲染） ====================
// 不依赖 canvas：wx.loadFontFace 注册后，直接用 font-family 在 WXML 里引用。
// 这样彻底避开 canvas 2d 的降级、dpr、位图尺寸、数据传输等问题。
const FONTS = require('../../fonts/index.js');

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
    // 预览区内联字体样式（WXML 的 style 里不放三元表达式）
    previewStyle: "font-family: 'Songti SC', serif;",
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
      previewStyle: this.buildStyle(family, false),
    });
    this.apply(family);
  },

  // 生成预览区字体样式：字体就绪时用真实字体族，否则回退宋体
  buildStyle(family, ready) {
    if (ready) {
      return "font-family: '" + family + "', 'Songti SC', 'STSong', serif;";
    }
    return "font-family: 'Songti SC', 'STSong', serif;";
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
      this.setData({
        fontReady: true,
        status: '字体已就绪',
        errMsg: '',
        previewStyle: this.buildStyle(family, true),
      });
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
          previewStyle: self.buildStyle(family, true),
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
          previewStyle: self.buildStyle(family, false),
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
