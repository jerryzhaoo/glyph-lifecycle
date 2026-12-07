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
//
// 4 款字体对应 4 种字体类型，8 个流派通过「字体 + 几何参数」组合区分：
//   LiuJianMaoCao  毛草 → 连笔潇洒（御玺一笔 / 宋韵合文）
//   LongCang       草书 → 狂放凌厉（凌云剑锋 / 惊鸿狂草）
//   ZhiMangXing    行书 → 流畅秀逸（兰亭行书 / 簪花回鸾）
//   ZCOOLXiaoWei   细宋 → 清瘦挺拔（瘦金风骨 / 金融防伪）
const FONT_LIUJIANMAOCAO = require('./fontData/LiuJianMaoCao.js');
const FONT_LONGCANG = require('./fontData/LongCang.js');
const FONT_ZHIMANGXING = require('./fontData/ZhiMangXing.js');
const FONT_ZCOOLXIAOWEI = require('./fontData/ZCOOLXiaoWei.js');

// 已注册的字体族 → 字体数据（base64 Data URL）
const FONT_SOURCES = {
  LiuJianMaoCao: FONT_LIUJIANMAOCAO,
  LongCang: FONT_LONGCANG,
  ZhiMangXing: FONT_ZHIMANGXING,
  ZCOOLXiaoWei: FONT_ZCOOLXIAOWEI,
};

// 字体栈：签名渲染按流派指定字体族（见 signatureStyles.js 的 family 字段）
const STACKS = {
  'font-serif-cn': '"Songti SC", "STSong", "SimSun", "Noto Serif CJK SC", serif',
  'font-brush-xing': '"LiuJianMaoCao", "Songti SC", "STSong", serif',
  'font-brush-kai': '"LiuJianMaoCao", "Songti SC", "STSong", serif',
  'font-brush-cao': '"LongCang", "Songti SC", "STSong", serif',
  'font-mono-num': '"Menlo", "Consolas", monospace',
  'font-sans-sc': '"PingFang SC", "Heiti SC", -apple-system, sans-serif',
};

function fontStack(fontClass) {
  return STACKS[fontClass] || STACKS['font-brush-kai'];
}

// 按「字体族名」直接构造 font 字符串（签名渲染用，不走 fontClass 映射）
// family 为空时回退到系统宋体
function fontByFamily(size, family) {
  if (!family) return size + 'px ' + STACKS['font-serif-cn'];
  const quoted = '"' + family + '"';
  // 系统兜底链：字体加载失败时仍能显示字形
  return size + 'px ' + quoted + ', "Songti SC", "STSong", serif';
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
function familyOf(fontClass) {
  const map = {
    'font-brush-xing': 'LiuJianMaoCao',
    'font-brush-kai': 'LiuJianMaoCao',
    'font-brush-cao': 'LongCang',
  };
  return map[fontClass] || null;
}

// 启动时预加载全部艺术签字体（4 款，共约 1044KB）
// 艺术签在首页展台与艺术签页都会用到，提前加载可避免首帧闪系统字体
let _allPromise = null;
function loadAllFonts() {
  if (_allPromise) return _allPromise;
  const families = ['LiuJianMaoCao', 'LongCang', 'ZhiMangXing', 'ZCOOLXiaoWei'];
  _allPromise = Promise.all(
    families.map(
      (f) =>
        new Promise((resolve) => {
          if (loaded[f]) {
            resolve({ family: f, ok: loaded[f] === 'ok' });
            return;
          }
          ensureFamily(f).then((ok) => resolve({ family: f, ok: ok }));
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

// 按字体族名加载（签名渲染直接指定 family，不走 fontClass 映射）
function ensureFamily(family) {
  if (!family) return Promise.resolve(false);
  if (loaded[family]) return Promise.resolve(loaded[family] === 'ok');
  const source = FONT_SOURCES[family];
  if (!source) return Promise.resolve(false);

  return new Promise((resolve) => {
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

module.exports = {
  fontStack,
  canvasFont,
  canvasFontForChar,
  fontByFamily,
  ensureFont,
  ensureFamily,
  familyOf,
  needsSystemFallback,
  loadAllFonts,
  STACKS,
  FONT_GAP_CHARS,
  FONT_SOURCES,
};
