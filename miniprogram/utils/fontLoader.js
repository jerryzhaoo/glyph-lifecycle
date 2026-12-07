// ==================== 艺术签字体加载（3 款签名字体） ====================
//
// 3 款字体全部内嵌主包 utils/fontData/（578 字子集，合计 508 KB）：
//   经典个性签名  JingDianSign  116 KB  叶根友疾风体，一笔连笔签名
//   Aa温柔        WenRou        215 KB  汉美胡同，自然手写
//   阿美手写      AMei          177 KB  FlexiFont，手写楷意
//
// 关键实现要点（前几轮踩过的坑）：
//   1. 顶层 require —— 函数体内的 require 微信静态分析会漏打包
//   2. base64 → 二进制 → 写本地文件 → loadFontFace 用 wxfile:// 路径
//      （大体积 Data URL 直接传给 loadFontFace 会在 JS→渲染层传输时截断，
//        表现为静默失败：既不 success 也不 fail）
//   3. 本地文件失败时回退 Data URL

const FONT_JINGDIANSIGN = require('./fontData/JingDianSign.js');
const FONT_WENROU = require('./fontData/WenRou.js');
const FONT_AMEI = require('./fontData/AMei.js');

const FONTS = {
  JingDianSign: FONT_JINGDIANSIGN,
  WenRou: FONT_WENROU,
  AMei: FONT_AMEI,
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
