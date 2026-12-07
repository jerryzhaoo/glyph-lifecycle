// ==================== 书法字体加载（本地内置，零网络依赖） ====================
// 字体已子集化（仅含本项目所需 595 字符）并转为 base64 Data URL 内嵌。
// 原因：微信小程序 wx.loadFontFace 的 source 只接受 https 链接或 Data URL，
//      不接受本地文件路径；而服务器域名只能填自己已 ICP 备案的域名，
//      公共 CDN 无法配置，所以内嵌是唯一可靠的上架方案。
// 体积：3 套书法字体共 953 KB（原始 14 MB，压缩 93%）
// 注意：family 必须是无空格 ASCII，微信 Canvas 2D 对带空格族名匹配不稳定

// 字体数据必须用**顶层 require**：
// 微信小程序的依赖分析是静态的，写在函数体里的 require 可能不被打包，
// 会在运行时抛 "Cannot find module" 导致艺术签画布整块空白（踩过这个坑）。
const FONT_LIUJIANMAOCAO = require('./fontData/LiuJianMaoCao.js');

// 已注册的字体族 → 字体数据（base64 Data URL）
const FONT_SOURCES = {
  LiuJianMaoCao: FONT_LIUJIANMAOCAO,
};

// 字体栈：艺术签统一用柳建毛草；系统字体作为兜底
const STACKS = {
  'font-serif-cn': '"Songti SC", "STSong", "SimSun", "Noto Serif CJK SC", serif',
  'font-brush-xing': '"LiuJianMaoCao", "Songti SC", "STSong", serif',
  'font-brush-kai': '"LiuJianMaoCao", "Songti SC", "STSong", serif',
  'font-brush-cao': '"LiuJianMaoCao", "Songti SC", "STSong", serif',
  'font-mono-num': '"Menlo", "Consolas", monospace',
  'font-sans-sc': '"PingFang SC", "Heiti SC", -apple-system, sans-serif',
};

function fontStack(fontClass) {
  return STACKS[fontClass] || STACKS['font-brush-kai'];
}

// 书法字体子集未覆盖的生僻字（字体源文件本身就没有这些字形）
// 这些字渲染时自动回退系统宋体，避免出现空白或豆腐块
// 校验方法见 tools/verify-font-coverage.py
const FONT_GAP_CHARS = '晞玥玦珺萏镕';

// 判断某字是否需要回退系统字体
function needsSystemFallback(char) {
  return FONT_GAP_CHARS.indexOf(char) >= 0;
}

// 为「单个字」决定字体栈：书法字体缺字时该字用系统宋体
function canvasFontForChar(size, fontClass, char) {
  if (char && needsSystemFallback(char)) {
    return size + 'px ' + STACKS['font-serif-cn'];
  }
  return canvasFont(size, fontClass);
}

function canvasFont(size, fontClass) {
  return size + 'px ' + fontStack(fontClass);
}

// 已注册的字体族（避免重复 loadFontFace）
const loaded = {};

// 让某个字体类可用；返回 Promise<boolean>（是否加载成功）
// 系统字体类直接 resolve(true)
function ensureFont(fontClass) {
  const family = familyOf(fontClass);
  if (!family) return Promise.resolve(true); // 系统字体
  if (loaded[family]) return Promise.resolve(loaded[family] === 'ok');

  const source = FONT_SOURCES[family];
  if (!source) return Promise.resolve(false);

  return new Promise((resolve) => {
    // 超时保护：某些机型 loadFontFace 可能既不 success 也不 fail，
    // 不加超时会让 fontsReady 永远 pending，导致画布一直空白
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      loaded[family] = 'fail';
      resolve(false);
    }, 8000);

    const settle = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      loaded[family] = ok ? 'ok' : 'fail';
      resolve(ok);
    };

    wx.loadFontFace({
      global: true,
      scopes: ['webview', 'native'],
      family: family,
      source: 'url("' + source + '")',
      success: () => settle(true),
      fail: () => settle(false),
    });
  });
}

// 从 fontClass 映射到内置字体族名（系统字体返回 null）
// 艺术签三个字体类统一用 LiuJianMaoCao（签名风格最强）
function familyOf(fontClass) {
  const map = {
    'font-brush-xing': 'LiuJianMaoCao',
    'font-brush-kai': 'LiuJianMaoCao',
    'font-brush-cao': 'LiuJianMaoCao',
  };
  return map[fontClass] || null;
}

// 启动时预加载书法字体（艺术签在各页面都用到，只加载主用的一款）
let _allPromise = null;
function loadAllFonts() {
  if (_allPromise) return _allPromise;
  // 只预加载 LiuJianMaoCao：它是艺术签主字体，体积 263KB，加载可控
  const families = ['LiuJianMaoCao'];
  const classMap = { LiuJianMaoCao: 'font-brush-xing' };
  _allPromise = Promise.all(
    families.map(
      (f) =>
        new Promise((resolve) => {
          if (loaded[f]) {
            resolve({ family: f, ok: loaded[f] === 'ok' });
            return;
          }
          ensureFont(classMap[f]).then((ok) => resolve({ family: f, ok: ok }));
        })
    )
  ).then((list) => {
    const status = {};
    list.forEach((x) => {
      status[x.family] = x.ok;
    });
    return status;
  });
  return _allPromise;
}

module.exports = {
  fontStack,
  canvasFont,
  canvasFontForChar,
  ensureFont,
  familyOf,
  needsSystemFallback,
  loadAllFonts,
  STACKS,
  FONT_GAP_CHARS,
};
