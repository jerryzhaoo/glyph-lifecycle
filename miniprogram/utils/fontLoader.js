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

const FONT_JINGDIANSIGN = require('./font_JingDianSign.js');
const FONT_WENROU = require('./font_WenRou.js');
const FONT_AMEI = require('./font_AMei.js');

const FONTS = {
  JingDianSign: FONT_JINGDIANSIGN,
  WenRou: FONT_WENROU,
  AMei: FONT_AMEI,
};

const loaded = {};
// 记录每款字体是用哪条路线加载成功的（'dataurl' | 'localfile' | 'fail'）
// 用于诊断：真机上到底哪条路可用
const loadedHow = {};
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
    const done = function (ok, how) {
      if (settled) return;
      settled = true;
      loaded[family] = ok ? 'ok' : 'fail';
      loadedHow[family] = how || '';
      // 失败时允许重试：清掉 loading 缓存，下次调用会重新发起
      if (!ok) {
        delete loading[family];
      }
      resolve(ok);
    };

    const timer = setTimeout(function () { done(false, 'timeout'); }, 12000);
    const finish = function (ok, how) {
      clearTimeout(timer);
      done(ok, how);
    };

    // ---------- 双路并发：Data URL + 本地文件 ----------
    //
    // 两条路同时发起，谁先成功算谁。
    // 真机实测：wxfile:// 本地文件路径在微信里不可用，
    // 有效的只有 Data URL 这一条。
    let pending = 2;

    const onFail = function (how) {
      pending--;
      if (pending === 0 && !settled) {
        finish(false, how + ' 均失败');
      }
    };

    // 路线 1：Data URL（真机上唯一有效的路径）
    wx.loadFontFace({
      global: true,
      scopes: ['webview', 'native'],
      family: family,
      source: 'url("' + data + '")',
      success: function () { finish(true, 'dataurl'); },
      fail: function (err) {
        console.error('[字体] Data URL 失败:', family,
          Math.round(data.length / 1024) + 'KB',
          err && err.errMsg ? err.errMsg : '');
        onFail('dataurl');
      },
    });

    // 路线 2：本地文件（绕开大数据传输，但实测在微信里不可用）
    const path = writeTempFile(family, data);
    if (path) {
      wx.loadFontFace({
        global: true,
        scopes: ['webview', 'native'],
        family: family,
        source: 'url("' + path + '")',
        success: function () { finish(true, 'localfile'); },
        fail: function () { onFail('localfile'); },
      });
    } else {
      pending--;
    }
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
  loadedHow,
};
