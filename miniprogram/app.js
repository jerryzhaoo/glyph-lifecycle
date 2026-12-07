// 全局 fetch 垫片：hanziStrokeLoader 使用 fetch 拉取笔顺数据，小程序用 wx.request 实现
if (typeof globalThis.fetch !== 'function') {
  globalThis.fetch = function (url) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: String(url),
        dataType: 'json',
        success: (res) =>
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            json: () => Promise.resolve(res.data),
          }),
        fail: reject,
      });
    });
  };
}

const fontLoader = require('./utils/fontLoader');

// 全局共享状态（跨 tab 页面）
const savedSignatures = wx.getStorageSync('savedSignatures') || [
  { id: 'sig-init-1', name: '林疏影', styleId: 'shanshui', styleName: '山水意境签', paperId: 'xuan', inkColor: 'nongmo', createdAt: '今日 · 宣纸典藏' },
  { id: 'sig-init-2', name: '苏云谦', styleId: 'shangwu', styleName: '凌云总裁签', paperId: 'xuanhei', inkColor: 'liujin', createdAt: '今日 · 泥金乌笺' },
];
// 收藏的吉名同样持久化到本机 storage（清除缓存/卸载小程序后消失）
// 旧版初始收藏是 mock 名字 id；现在只保留两个参考演示名，其余由真实引擎生成时写入
const savedNameIds = wx.getStorageSync('savedNameIds') || ['shuying', 'yunqian'];
const savedNameItems = wx.getStorageSync('savedNameItems') || [];

App({
  onLaunch() {
    // 3 款签名字体全部内嵌主包（578 字子集，合计 508 KB），启动时全部预加载。
    // 加载采用双路并发：Data URL 与本地临时文件同时尝试，谁先成功用谁。
    const self = this;
    this.globalData.fontsReady = fontLoader.loadAllFonts().then(function () {
      // 打印每款字体最终用哪条路加载成功，方便真机排查
      const how = fontLoader.loadedHow || {};
      const detail = Object.keys(fontLoader.FONTS).map(function (f) {
        return f + '=' + (how[f] || '未加载');
      });
      console.log('[艺术签] 字体加载结果:', detail.join('  '));
      self.globalData.fontsHow = how;
      return how;
    });
  },
  globalData: {
    surname: '林',
    sigNameInput: '林疏影',
    scoreNameInput: '林疏影',
    enChineseInput: '林疏影',
    selectedStyleId: 'zhimangxing',
    selectedPaperId: 'xuan',
    selectedInk: 'nongmo',
    strokeThickness: 1,
    showSeal: true,
    sealStyle: 'yin',
    playbackSpeed: 0.5,
    showTracingGuide: true,
    isVip: false,
    unlockedSurnames: [],
    unlockedSigNames: ['林疏影', '苏云谦'],
    unlockedScoreNames: [],
    unlockedEnQueries: [],
    unlockedTutorialNames: [],
    savedNameIds,
    savedNameItems,
    savedSignatures,
    namingSubMode: 'cn_naming',
  },
  persist() {
    wx.setStorageSync('savedSignatures', this.globalData.savedSignatures);
    wx.setStorageSync('savedNameIds', this.globalData.savedNameIds);
    wx.setStorageSync('savedNameItems', this.globalData.savedNameItems);
    this.syncBadge();
  },
  // 收藏增删改后立即同步底部「雅集名册」角标
  syncBadge() {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1];
    if (page && typeof page.getTabBar === 'function') {
      const bar = page.getTabBar();
      if (bar && typeof bar.refreshBadge === 'function') bar.refreshBadge();
    }
  },
});
