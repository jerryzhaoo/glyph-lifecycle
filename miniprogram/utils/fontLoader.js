// ==================== 艺术签字体加载（4 款，全部内嵌主包） ====================
//
// 内嵌 4 款，覆盖完整 578 字符集（121 姓氏 + 445 名字用字 + 示例名 + 数字）：
//   芝麻行         ZhiMangXing    243 KB  行书·流畅潇洒
//   柳尖毛草       LiuJianMaoCao  247 KB  毛草·连笔签名
//   鸿雷拙书简体   HLZhuoShu      347 KB  古拙手写
//   演示夏行楷     YSXiaXing      503 KB  行楷·灵动
//   合计 1340 KB，主包 1961 KB / 2048 KB
//
// 取舍说明：字符覆盖完整优先于字体数量。
// 6 款字体时字符集只能压到 297 字，用户输入常见名字会缺字变方块；
// 4 款字体可覆盖全部字库用字，任何名字都能正常渲染。
//
// 关键实现：
//   1. 顶层 require（函数内 require 微信静态分析会漏打包）
//   2. base64 → 二进制 → 写本地文件 → loadFontFace 用 wxfile:// 路径
//      （大体积 Data URL 在 JS→渲染层传输时会被截断，静默失败）
//   3. 本地文件失败时回退 Data URL

const FONT_ZHIMANGXING = require('./fontData/ZhiMangXing.js');
const FONT_LIUJIANMAOCAO = require('./fontData/LiuJianMaoCao.js');
const FONT_HLZHUOSHU = require('./fontData/HLZhuoShu.js');
const FONT_YSXIAXING = require('./fontData/YSXiaXing.js');

const FONTS = {
  ZhiMangXing: FONT_ZHIMANGXING,
  LiuJianMaoCao: FONT_LIUJIANMAOCAO,
  HLZhuoShu: FONT_HLZHUOSHU,
  YSXiaXing: FONT_YSXIAXING,
};

const loaded = {};
const loading = {};

// base64 → ArrayBuffer（小程序不保证有全局 atob）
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

function writeTempFile(family, data) {
  try {
    const fs = wx.getFileSystemManager();
    const path = wx.env.USER_DATA_PATH + '/font_' + family + '.woff2';
    fs.writeFileSync(path, b64ToBuffer(data), 'binary');
    return path;
  } catch (e) {
    return '';
  }
}

// 加载单款字体；返回 Promise<boolean>
function loadFont(family) {
  if (!family) return Promise.resolve(false);
  if (loaded[family]) return Promise.resolve(loaded[family] === 'ok');
  if (loading[family]) return loading[family];

  const data = FONTS[family];
  if (!data) return Promise.resolve(false);

  const p = new Promise((resolve) => {
    let settled = false;
    const done = function (ok) {
      if (settled) return;
      settled = true;
      loaded[family] = ok ? 'ok' : 'fail';
      resolve(ok);
    };

    const timer = setTimeout(function () { done(false); }, 12000);
    const finish = function (ok) {
      clearTimeout(timer);
      done(ok);
    };

    const tryDataUrl = function () {
      wx.loadFontFace({
        global: true,
        scopes: ['webview', 'native'],
        family: family,
        source: 'url("' + data + '")',
        success: function () { finish(true); },
        fail: function () { finish(false); },
      });
    };

    const path = writeTempFile(family, data);
    if (!path) {
      tryDataUrl();
      return;
    }

    wx.loadFontFace({
      global: true,
      scopes: ['webview', 'native'],
      family: family,
      source: 'url("' + path + '")',
      success: function () { finish(true); },
      fail: function () { tryDataUrl(); },
    });
  });

  loading[family] = p;
  return p;
}

let allPromise = null;
function loadAllFonts() {
  if (allPromise) return allPromise;
  allPromise = Promise.all(Object.keys(FONTS).map(function (f) { return loadFont(f); }));
  return allPromise;
}

function isReady(family) {
  return loaded[family] === 'ok';
}

function fontByFamily(size, family) {
  if (!family) return size + 'px "Songti SC", "STSong", serif';
  return size + 'px "' + family + '", "Songti SC", "STSong", serif';
}

module.exports = {
  loadFont,
  loadAllFonts,
  isReady,
  fontByFamily,
  b64ToBuffer,
  FONTS,
  loaded,
};
