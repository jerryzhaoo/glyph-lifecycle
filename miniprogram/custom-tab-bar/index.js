const { iconsFor } = require('../utils/icons');

const RED = iconsFor('#C83C23', 2);
const GRAY = iconsFor('#78716C', 2);

Component({
  data: {
    selected: 0,
    list: [
      { pagePath: 'pages/home/home', text: '寻名台', icon: GRAY.compass, activeIcon: RED.compass },
      { pagePath: 'pages/naming/naming', text: '智能起名', icon: GRAY.bookOpen, activeIcon: RED.bookOpen },
      { pagePath: 'pages/signature/signature', text: '艺术签', icon: GRAY.feather, activeIcon: RED.feather },
      { pagePath: 'pages/collection/collection', text: '雅集名册', icon: GRAY.bookmark, activeIcon: RED.bookmark, badge: 0 },
    ],
  },

  lifetimes: {
    attached() { this.refreshBadge(); },
  },

  pageLifetimes: {
    show() { this.refreshBadge(); },
  },

  methods: {
    refreshBadge() {
      const app = getApp();
      const g = (app && app.globalData) || {};
      const badge = (g.savedNameIds ? g.savedNameIds.length : 0) + (g.savedSignatures ? g.savedSignatures.length : 0);
      this.setData({ 'list[3].badge': badge });
    },
    switchTab(e) {
      const { path, index } = e.currentTarget.dataset;
      this.setData({ selected: Number(index) });
      wx.switchTab({ url: '/' + path });
    },
  },
});
