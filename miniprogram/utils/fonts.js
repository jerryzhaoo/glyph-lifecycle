// 原版 src/index.css 的 6 套字体，通过 wx.loadFontFace 全局注入
// 字体资源：@fontsource 简中切片 woff2（覆盖 7947 常用汉字），失败回退 Google Fonts 完整 TTF
// 注意：真机只接受 HTTPS 网络地址（本地 tempFilePath / 相对路径无效）；不能用 async/await
// 重要：family 必须用无空格的 ASCII 名，微信 Canvas 2D 对带空格的字体族名匹配不稳定
const NPM = 'https://cdn.jsdelivr.net/npm/';
const NPM_FAST = 'https://fastly.jsdelivr.net/npm/';
const NPM_UNPKG = 'https://unpkg.com/';
const GH = 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/';
const GH_FAST = 'https://fastly.jsdelivr.net/gh/google/fonts@main/ofl/';
const GH_RAW = 'https://raw.githubusercontent.com/google/fonts/main/ofl/';

function fontFile(pkg, file) {
  const p = '@fontsource/' + pkg + '@5.3.0/files/' + file;
  return [NPM + p, NPM_FAST + p, NPM_UNPKG + p];
}
function ttfFallback(dir, file) {
  const p = dir + '/' + file;
  return [GH + p, GH_FAST + p, GH_RAW + p];
}

const FONTS = [
  {
    family: 'NotoSansSC',
    urls: fontFile('noto-sans-sc', 'noto-sans-sc-chinese-simplified-400-normal.woff2'),
  },
  {
    family: 'NotoSerifSC',
    urls: fontFile('noto-serif-sc', 'noto-serif-sc-chinese-simplified-400-normal.woff2'),
  },
  {
    family: 'JetBrainsMono',
    urls: fontFile('jetbrains-mono', 'jetbrains-mono-latin-400-normal.woff2'),
  },
  {
    family: 'ZhiMangXing',
    urls: fontFile('zhi-mang-xing', 'zhi-mang-xing-chinese-simplified-400-normal.woff2')
      .concat(ttfFallback('zhimangxing', 'ZhiMangXing-Regular.ttf')),
  },
  {
    family: 'LongCang',
    urls: fontFile('long-cang', 'long-cang-chinese-simplified-400-normal.woff2')
      .concat(ttfFallback('longcang', 'LongCang-Regular.ttf')),
  },
  {
    family: 'MaShanZheng',
    urls: fontFile('ma-shan-zheng', 'ma-shan-zheng-chinese-simplified-400-normal.woff2')
      .concat(ttfFallback('mashanzheng', 'MaShanZheng-Regular.ttf')),
  },
];

// 对应原版 .font-*；字体没加载成功时退到系统宋体，而不是 cursive（小程序里 cursive 会变黑体）
const STACKS = {
  'font-serif-cn': '"NotoSerifSC", "Songti SC", serif',
  'font-brush-xing': '"ZhiMangXing", "MaShanZheng", "Songti SC", serif',
  'font-brush-kai': '"MaShanZheng", "NotoSerifSC", "Songti SC", serif',
  'font-brush-cao': '"LongCang", "ZhiMangXing", "Songti SC", serif',
  'font-mono-num': '"JetBrainsMono", monospace',
  'font-sans-sc': '"NotoSansSC", "PingFang SC", -apple-system, sans-serif',
};

function fontStack(fontClass) {
  return STACKS[fontClass] || STACKS['font-brush-kai'];
}

function canvasFont(size, fontClass) {
  return size + 'px ' + fontStack(fontClass);
}

// 依次尝试镜像；开发者工具首次请求偶发 ERR_CACHE_MISS，故每个 URL 追加一次带参数的重试
function loadOne(def) {
  const urls = [];
  def.urls.forEach((u) => {
    urls.push(u);
    urls.push(u + (u.indexOf('?') > -1 ? '&' : '?') + 'retry=1');
  });
  function attempt(i) {
    if (i >= urls.length) return Promise.resolve(false);
    return new Promise((resolve) => {
      wx.loadFontFace({
        global: true,
        scopes: ['webview', 'native'],
        family: def.family,
        source: 'url("' + urls[i] + '")',
        success: () => resolve(true),
        fail: () => attempt(i + 1).then(resolve),
      });
    });
  }
  return attempt(0);
}

let _allPromise = null;
function loadAllFonts() {
  if (_allPromise) return _allPromise;
  _allPromise = Promise.all(
    FONTS.map((def) => loadOne(def).then((ok) => ({ family: def.family, ok: ok })))
  ).then((list) => {
    const status = {};
    list.forEach((x) => { status[x.family] = x.ok; });
    return status;
  });
  return _allPromise;
}

module.exports = { FONTS, fontStack, canvasFont, loadAllFonts };
