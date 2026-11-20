// ==================== 笔顺数据加载（本地内置，零网络依赖） ====================
// 数据来源：hanzi-writer-data@2.0.1 (MIT)，仅保留 medians 中线坐标（1024 空间）
// 已子集化为项目实际用到的 591 个汉字，共 331 KB
// 原方案从 cdn.jsdelivr.net 实时请求，但小程序服务器域名只能填已备案域名，
// 公共 CDN 无法配置，故改为本地内置。
//
// 数据结构: { 汉字: [ [ [x,y], ... ], ... ] }  每字为若干笔画的中线点列

const MEDIANS = require('./strokeData/strokeMedians.js');

const runtimeCache = {};

// 同步获取（已内置，无需异步）
function getSyncHanziStrokeData(char) {
  if (runtimeCache[char]) return runtimeCache[char];
  const med = MEDIANS[char];
  if (!med) return null;
  // 兼容原接口结构 { strokes, medians }
  const data = { medians: med };
  runtimeCache[char] = data;
  return data;
}

// 保持 Promise 接口不变（调用方都是 .then 风格）
function loadHanziStrokeData(char) {
  return Promise.resolve(getSyncHanziStrokeData(char));
}

// 数据覆盖情况（供调试）
function hasStrokeData(char) {
  return !!MEDIANS[char];
}

function stats() {
  return { total: Object.keys(MEDIANS).length };
}

module.exports = { loadHanziStrokeData, getSyncHanziStrokeData, hasStrokeData, stats };
