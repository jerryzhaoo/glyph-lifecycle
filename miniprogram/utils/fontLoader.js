// ==================== 艺术签字体加载（分包按需加载） ====================
//
// 19 款免费商用艺术字体分装在 5 个分包里（每个 ≤2MB，总 8.4MB）。
// 主包只保留 fontIndex.js（索引，几 KB）。
//
// 关键约束：
//   1. 分包里的文件不能直接 require，必须用 require.async 异步加载
//      （跨分包 require 需要基础库 2.11.2+）
//   2. wx.loadFontFace 的 source 只接受 https 链接或 Data URL
//   3. 字体族名必须是**无空格 ASCII**（微信 Canvas 2D 对带空格族名匹配不稳定）

const FONT_INDEX = require('./fontIndex');

// 索引表：family → { cn, desc, pkg }
const INDEX = {};
FONT_INDEX.forEach((item) => {
  INDEX[item.family] = item;
});

// 已注册的字体族：family → 'ok' | 'fail'
const loaded = {};

// 加载中的 Promise 缓存，避免重复请求
const loading = {};

// 加载单个字体（从对应分包异步 require 字体数据，再 loadFontFace）
// 返回 Promise<boolean>
function loadFont(family) {
  if (!family) return Promise.resolve(false);
  if (loaded[family]) return Promise.resolve(loaded[family] === 'ok');
  if (loading[family]) return loading[family];

  const meta = INDEX[family];
  if (!meta) {
    // 未知字体：直接用系统字体兜底
    return Promise.resolve(false);
  }

  // 路径相对当前文件（miniprogram/utils/fontLoader.js）
  // → ../subpackages/<pkg>/fonts/<family>.js
  const path = '../subpackages/' + meta.pkg + '/fonts/' + family + '.js';

  const p = new Promise((resolve) => {
    // require.async：跨分包异步加载，微信 2.11.2+ 支持（不需要增强编译）
    if (typeof require.async !== 'function') {
      console.error('[fontLoader] require.async 不可用，基础库版本过低或编译模式不支持');
      loaded[family] = 'fail';
      resolve(false);
      return;
    }

    require.async(path)
      .then((mod) => {
        const source = mod && (mod.default || mod);
        if (!source || typeof source !== 'string') {
          console.error('[fontLoader] 字体数据为空:', family, typeof source);
          loaded[family] = 'fail';
          resolve(false);
          return;
        }
        console.log('[fontLoader] 字体数据已加载:', family, Math.round(source.length / 1024) + 'KB');

        // 超时保护：某些机型 loadFontFace 可能既不 success 也不 fail
        let done = false;
        const timer = setTimeout(() => {
          if (done) return;
          done = true;
          console.error('[fontLoader] loadFontFace 超时:', family);
          loaded[family] = 'fail';
          resolve(false);
        }, 15000);

        wx.loadFontFace({
          global: true,
          scopes: ['webview', 'native'],
          family: family,
          source: 'url("' + source + '")',
          success: () => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            console.log('[fontLoader] 字体注册成功:', family);
            loaded[family] = 'ok';
            resolve(true);
          },
          fail: (err) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            console.error('[fontLoader] loadFontFace 失败:', family, JSON.stringify(err), '数据大小', Math.round(source.length / 1024) + 'KB');
            loaded[family] = 'fail';
            resolve(false);
          },
        });
      })
      .catch((err) => {
        console.error('[fontLoader] require.async 失败:', family, path, JSON.stringify(err));
        loaded[family] = 'fail';
        resolve(false);
      });
  });

  loading[family] = p;
  return p;
}

// 预加载某个包里的全部字体（用于进入艺术签页时预热）
// packageName: 'sig-a' ... 'sig-e'
function preloadPackage(packageName) {
  const families = FONT_INDEX.filter((x) => x.pkg === packageName).map((x) => x.family);
  return Promise.all(families.map((f) => loadFont(f)));
}

// 预加载全部字体（首次进入艺术签页时调用，加载 8.4MB 需要时间）
function preloadAll() {
  return Promise.all(FONT_INDEX.map((x) => loadFont(x.family)));
}

// 按字体族构造 font 字符串（带系统兜底）
function fontByFamily(size, family) {
  if (!family) return size + 'px "Songti SC", "STSong", serif';
  return size + 'px "' + family + '", "Songti SC", "STSong", serif';
}

// 某字体是否已就绪
function isReady(family) {
  return loaded[family] === 'ok';
}

// 已加载数量（用于 UI 显示进度）
function readyCount() {
  return Object.keys(loaded).filter((k) => loaded[k] === 'ok').length;
}

module.exports = {
  FONT_INDEX,
  INDEX,
  loadFont,
  preloadPackage,
  preloadAll,
  fontByFamily,
  isReady,
  readyCount,
  loaded,
};
