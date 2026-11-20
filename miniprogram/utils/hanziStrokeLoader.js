// 小程序版笔顺加载器：优先从 jsdelivr CDN 拉取 hanzi-writer-data，带内存缓存
const runtimeCache = {};

function loadHanziStrokeData(char) {
  if (runtimeCache[char]) return Promise.resolve(runtimeCache[char]);
  return new Promise((resolve) => {
    wx.request({
      url:
        'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/' +
        encodeURIComponent(char) +
        '.json',
      dataType: 'json',
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300 && res.data && res.data.medians) {
          runtimeCache[char] = res.data;
          resolve(res.data);
        } else {
          resolve(null);
        }
      },
      fail: () => resolve(null),
    });
  });
}

function getSyncHanziStrokeData(char) {
  return runtimeCache[char] || null;
}

module.exports = { loadHanziStrokeData, getSyncHanziStrokeData };
