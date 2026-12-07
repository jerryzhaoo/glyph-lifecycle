// ==================== 字体加载（艺术签） ====================
//
// 体积约束决定了字体分散在两处：
//   主包 utils/fontData/  → 芝麻行、柳尖毛草（2 款，481KB，首页可直接渲染）
//   分包 subpackages/     → 演示佛系体、演示悠然小楷、演示夏行楷、鸿雷拙书简体（4 款）
//
// 主包拿不到分包内的字体数据（微信硬性隔离），所以：
//   主包能渲染的：芝麻行、柳尖毛草
//   其余 4 款需在分包内的页面渲染（pages/signature 所在分包 or 分包预览页）
//
// 注意：必须用顶层 require —— 函数体内的 require 微信静态分析可能漏打包，
// 会导致运行时 "Cannot find module" 且画布整块空白。

const FONT_ZHI_MANG_XING = require('./fontData/ZhiMangXing.js');
const FONT_LIU_JIAN_MAO_CAO = require('./fontData/LiuJianMaoCao.js');

const MAIN_PACKAGE_FONTS = {
  ZhiMangXing: FONT_ZHI_MANG_XING,
  LiuJianMaoCao: FONT_LIU_JIAN_MAO_CAO,
};

// 已注册字体：family → 'ok' | 'fail'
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

// 加载主包内的字体（写本地文件再 loadFontFace，避免 Data URL 传输截断）
function loadMainFont(family) {
  if (!family) return Promise.resolve(false);
  if (loaded[family]) return Promise.resolve(loaded[family] === 'ok');
  if (loading[family]) return loading[family];

  const data = MAIN_PACKAGE_FONTS[family];
  if (!data) {
    // 不在主包内 → 交给分包页面处理
    return Promise.resolve(false);
  }

  const p = new Promise((resolve) => {
    const done = function (ok) {
      loaded[family] = ok ? 'ok' : 'fail';
      resolve(ok);
    };

    try {
      const fs = wx.getFileSystemManager();
      const path = wx.env.USER_DATA_PATH + '/' + family + '.woff2';
      fs.writeFileSync(path, b64ToBuffer(data), 'binary');

      wx.loadFontFace({
        global: true,
        scopes: ['webview', 'native'],
        family: family,
        source: 'url("' + path + '")',
        success: function () {
          done(true);
        },
        fail: function () {
          // 本地文件失败 → 退回 Data URL
          wx.loadFontFace({
            global: true,
            scopes: ['webview', 'native'],
            family: family,
            source: 'url("' + data + '")',
            success: function () {
              done(true);
            },
            fail: function () {
              done(false);
            },
          });
        },
      });
    } catch (e) {
      // 写文件异常 → 直接用 Data URL
      wx.loadFontFace({
        global: true,
        scopes: ['webview', 'native'],
        family: family,
        source: 'url("' + data + '")',
        success: function () {
          done(true);
        },
        fail: function () {
          done(false);
        },
      });
    }
  });

  loading[family] = p;
  return p;
}

// 字体是否在主包内可加载
function isMainFont(family) {
  return !!MAIN_PACKAGE_FONTS[family];
}

function isReady(family) {
  return loaded[family] === 'ok';
}

// 构造 font 字符串（带系统兜底）
function fontByFamily(size, family) {
  if (!family) return size + 'px "Songti SC", "STSong", serif';
  return size + 'px "' + family + '", "Songti SC", "STSong", serif';
}

// 兼容旧接口
function ensureFont() {
  return Promise.resolve(true);
}

module.exports = {
  loadMainFont,
  isMainFont,
  isReady,
  fontByFamily,
  ensureFont,
  b64ToBuffer,
  MAIN_PACKAGE_FONTS,
  loaded,
};
