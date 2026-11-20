const { iconsFor } = require('../../utils/icons');
const realEngine = require('../../utils/realNamingEngine');

const IC = {
  red: iconsFor('#C83C23'), ink: iconsFor('#1C1917'), mute: iconsFor('#78716C'),
  gold: iconsFor('#B8863B'), goldlt: iconsFor('#E5B869'), cream: iconsFor('#FAF6EE'),
  green: iconsFor('#3D6B5E'), body: iconsFor('#57534E'),
};

Page({
  data: {
    ic: IC,
    surname: '林',
    savedNames: [],
    surnameMap: [],
    savedSignatures: [],
    storageHint: '收藏数据仅保存在本机，清除微信缓存或卸载小程序后会消失，重要内容请及时截图保存',
    toast: '',
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) this.getTabBar().setData({ selected: 3 });
    const g = getApp().globalData;
    // 收藏吉名：优先读持久化的完整条目；旧数据（只有 id）用参考名回填
    const s = g.surname || '林';
    const savedNames = g.savedNameIds.map((id) => {
      const hit = g.savedNameItems.find((x) => x.id === id);
      if (hit) return { ...hit, surname: hit.surname || s };
      const ref = realEngine.buildReferenceName(id, s);
      return ref ? { ...ref, surname: s } : null;
    }).filter(Boolean);
    this.setData({
      surname: s,
      savedNames,
      surnameMap: savedNames.map((n) => n.surname || s),
      savedSignatures: g.savedSignatures,
    });
    getApp().syncBadge();
  },

  toast(msg) {
    this.setData({ toast: msg });

    clearTimeout(this._tt);
    this._tt = setTimeout(() => this.setData({ toast: '' }), 2400);
  },

  goNaming() { wx.switchTab({ url: '/pages/naming/naming' }); },
  goSignature() { wx.switchTab({ url: '/pages/signature/signature' }); },
  shareVote() { this.toast('已生成微信好友对比投票卡'); },
  removeName(e) {
    const g = getApp().globalData;
    const id = e.currentTarget.dataset.id;
    g.savedNameIds = g.savedNameIds.filter((x) => x !== id);
    g.savedNameItems = g.savedNameItems.filter((x) => x.id !== id);
    getApp().persist();
    this.setData({ savedNames: this.data.savedNames.filter((n) => n.id !== id) });
    this.toast('已从名册移除');
  },
  removeSig(e) {
    const g = getApp().globalData;
    const id = e.currentTarget.dataset.id;
    g.savedSignatures = g.savedSignatures.filter((x) => x.id !== id);
    getApp().persist();
    this.setData({ savedSignatures: g.savedSignatures });
    this.toast('已从装裱斋移除');
  },
  goSigWithName(e) {
    getApp().globalData.sigNameInput = e.currentTarget.dataset.name;
    wx.switchTab({ url: '/pages/signature/signature' });
  },
  openSig(e) {
    const item = e.currentTarget.dataset.item;
    const g = getApp().globalData;
    g.sigNameInput = item.name;
    g.selectedStyleId = item.styleId;
    g.selectedPaperId = item.paperId;
    g.selectedInk = item.inkColor;
    wx.switchTab({ url: '/pages/signature/signature' });
  },
});
