// ==================== 通用字体栈工具 ====================
// 注意：艺术签字体已迁移到 utils/fontLoader.js（分包按需加载 19 款）
// 本文件只负责：
//   1. 通用 fontStack（页面 CSS/Canvas 用的系统字体栈）
//   2. 缺字回退（书法字体子集未覆盖的生僻字）
//
// 历史：曾在此用 wx.loadFontFace 加载 base64 字体，后因 19 款字体共 8.4MB
// 超过主包 2MB 上限，改为分包 + fontLoader.js 按需加载。

// 字体栈：艺术签按流派指定字体族（见 signatureStyles.js 的 family 字段）
// 这里的映射用于页面普通文字（非艺术签画布）
const STACKS = {
  'font-serif-cn': '"Songti SC", "STSong", "SimSun", "Noto Serif CJK SC", serif',
  'font-brush-xing': '"Songti SC", "STSong", serif',
  'font-brush-kai': '"Songti SC", "STSong", serif',
  'font-brush-cao': '"Songti SC", "STSong", serif',
  'font-mono-num': '"Menlo", "Consolas", monospace',
  'font-sans-sc': '"PingFang SC", "Heiti SC", -apple-system, sans-serif',
};

function fontStack(fontClass) {
  return STACKS[fontClass] || STACKS['font-serif-cn'];
}

function canvasFont(size, fontClass) {
  return size + 'px ' + fontStack(fontClass);
}

// 书法字体子集未覆盖的生僻字（字体源文件本身就没有这些字形）
// 这些字渲染时自动回退系统宋体，避免出现空白或豆腐块
const FONT_GAP_CHARS = '晞玥玦珺萏镕';

function needsSystemFallback(char) {
  return FONT_GAP_CHARS.indexOf(char) >= 0;
}

// 为「单个字」决定字体栈：生僻字直接用系统宋体
function canvasFontForChar(size, fontClass, char) {
  if (char && needsSystemFallback(char)) {
    return size + 'px ' + STACKS['font-serif-cn'];
  }
  return canvasFont(size, fontClass);
}

module.exports = {
  fontStack,
  canvasFont,
  canvasFontForChar,
  needsSystemFallback,
  STACKS,
  FONT_GAP_CHARS,
};
