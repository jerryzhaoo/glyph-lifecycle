const { SIGNATURE_STYLES, SURNAME_PINYIN_MAP } = require('../../utils/nameData');
const { iconsFor } = require('../../utils/icons');
// 真实引擎：今日吉字（当日干支喜用推字）+ 高分美名榜（真实生成）
const realEngine = require('../../utils/realNamingEngine');
const baziEngine = require('../../utils/baziEngine');

const IC = {
  red: iconsFor('#C83C23'), ink: iconsFor('#1C1917'), mute: iconsFor('#78716C'),
  gold: iconsFor('#B8863B'), goldlt: iconsFor('#E5B869'), cream: iconsFor('#FAF6EE'),
  green: iconsFor('#3D6B5E'), body: iconsFor('#57534E'),
};

Page({
  data: {
    ic: IC,
    sigNameInput: '林疏影',
    surname: '林',
    styleId: 'yibi',
    paperId: 'xuan',
    ink: 'nongmo',
    thickness: 1,
    showSeal: true,
    sealStyle: 'yin',
    replayKey: 1,
    isVip: false,
    sigUnlocked: true,
    sigClicked: true,
    namingUnlocked: true,
    styles: SIGNATURE_STYLES,
    daily: {}, // 今日吉字由真实引擎按当日干支推演
    dailyBasis: '',
    topNames: [],
    surnamePinyin: 'lín',
    detailItem: null,
    detailSaved: false,
    toast: '',
    adOpen: false,
    adScene: 'naming',
    adText: '',
  },

  onLoad() {
    this.refresh();
  },
  onShow() {
    this.refresh();
    if (typeof this.getTabBar === 'function' && this.getTabBar()) this.getTabBar().setData({ selected: 0 });
  },

  refresh() {
    const g = getApp().globalData;
    const surname = g.surname || '林';
    const namingUnlocked = g.isVip || g.unlockedSurnames.includes(surname);
    const sigUnlocked = g.isVip || g.unlockedSigNames.includes(g.sigNameInput);
    // 真实生成高分美名榜 TOP3：默认用当天八字喜用
    const dailyBazi = baziEngine.analyzeBirthBazi(
      new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0') + '-' + String(new Date().getDate()).padStart(2, '0'),
      'mao'
    );
    const topNames = realEngine.generateNames({
      surname,
      gender: 'all',
      len: 'all',
      traits: [],
      vibes: 'all',
      sources: '全部',
      wuxingFilter: '不限',
      bazi: dailyBazi,
      count: 3,
    }).map((item) => ({
      ...item,
      pyFull: item.chars.map((c) => c.pinyin).join(' '),
      wxStr: item.chars.map((c) => c.wuxing).join('·'),
    }));
    // 今日吉字：当日干支喜用推演
    const daily = realEngine.getDailyAuspiciousChar(new Date());
    this.setData({
      sigNameInput: g.sigNameInput,
      surname,
      styleId: g.selectedStyleId,
      paperId: g.selectedPaperId,
      ink: g.selectedInk,
      thickness: g.strokeThickness,
      showSeal: g.showSeal,
      sealStyle: g.sealStyle,
      isVip: g.isVip,
      namingUnlocked,
      sigUnlocked,
      sigClicked: true,
      topNames,
      daily,
      dailyBasis: daily.basis || '',
      surnamePinyin: SURNAME_PINYIN_MAP[surname] || 'lín',
    });
  },

  toast(msg) {
    this.setData({ toast: msg });
    clearTimeout(this._tt);
    this._tt = setTimeout(() => this.setData({ toast: '' }), 2400);
  },

  onNameInput(e) {
    const val = e.detail.value;
    const g = getApp().globalData;
    g.sigNameInput = val;
    if (val.trim().length >= 1) g.surname = val.trim().slice(0, 1);
    this.setData({ sigNameInput: val, sigClicked: false, sigUnlocked: g.isVip || g.unlockedSigNames.includes(val.trim().slice(0, 4)) });
  },

  onQuickGenerate() {
    const g = getApp().globalData;
    const v = this.data.sigNameInput.trim();
    if (v.length === 1) {
      g.surname = v;
      g.sigNameInput = v;
      wx.switchTab({ url: '/pages/naming/naming' });
    } else {
      wx.switchTab({ url: '/pages/signature/signature' });
    }
  },

  goNaming() {
    getApp().globalData.namingSubMode = 'cn_naming';
    wx.switchTab({ url: '/pages/naming/naming' });
  },
  goScore() {
    getApp().globalData.namingSubMode = 'name_score';
    wx.switchTab({ url: '/pages/naming/naming' });
  },
  goEn() {
    getApp().globalData.namingSubMode = 'en_naming';
    wx.switchTab({ url: '/pages/naming/naming' });
  },
  goSignature() {
    wx.switchTab({ url: '/pages/signature/signature' });
  },

  pickStyle(e) {
    const g = getApp().globalData;
    g.selectedStyleId = e.currentTarget.dataset.id;
    this.setData({ styleId: g.selectedStyleId, replayKey: this.data.replayKey + 1 });
  },

  onSigUnlock() {
    this.requestSignature();
  },
  requestSignature() {
    const g = getApp().globalData;
    const name = this.data.sigNameInput.trim().slice(0, 4) || '林疏影';
    this.setData({ sigClicked: true });
    if (g.isVip || g.unlockedSigNames.includes(name)) {
      this.toast(`已为您重新挥毫「${name}」艺术签`);
      this.setData({ replayKey: this.data.replayKey + 1 });
      return;
    }
    this.setData({
      adOpen: true,
      adScene: 'signature',
      adText: `「${name}」 · ${SIGNATURE_STYLES.find((s) => s.id === g.selectedStyleId).name}手写艺术签`,
    });
  },

  onNameTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!this.data.namingUnlocked) {
      this.requestNaming();
      return;
    }
    const item = this.data.topNames.find((n) => n.id === id);
    const g = getApp().globalData;
    this.setData({ detailItem: item, detailSaved: g.savedNameIds.includes(id) });
  },
  onNameAction(e) {
    const id = e.currentTarget.dataset.id;
    if (!this.data.namingUnlocked) {
      this.requestNaming();
      return;
    }
    const item = this.data.topNames.find((n) => n.id === id);
    const full = this.data.surname + item.givenName;
    getApp().globalData.sigNameInput = full;
    wx.switchTab({ url: '/pages/signature/signature' });
  },
  requestNaming() {
    const g = getApp().globalData;
    if (g.isVip || g.unlockedSurnames.includes(g.surname)) {
      this.setData({ namingUnlocked: true });
      return;
    }
    this.setData({
      adOpen: true,
      adScene: 'naming',
      adText: `「${g.surname}」氏诗典吉名与八字详批`,
    });
  },

  closeDetail() {
    this.setData({ detailItem: null });
  },
  toggleSaveDetail() {
    const g = getApp().globalData;
    const item = this.data.detailItem;
    if (!item) return;
    const exists = g.savedNameIds.includes(item.id);
    if (exists) {
      g.savedNameIds = g.savedNameIds.filter((x) => x !== item.id);
      g.savedNameItems = g.savedNameItems.filter((x) => x.id !== item.id);
      this.toast(`已从名册移除「${this.data.surname}${item.givenName}」`);
    } else {
      g.savedNameIds = [item.id, ...g.savedNameIds];
      g.savedNameItems = [{ id: item.id, ...item, surname: this.data.surname }, ...g.savedNameItems];
      this.toast(`已将「${this.data.surname}${item.givenName}」收入雅集名册`);
    }
    this.setData({ detailSaved: !exists });
    getApp().persist();
  },
  jumpSig(e) {
    const name = e.detail.name;
    const g = getApp().globalData;
    g.sigNameInput = name;
    this.setData({ detailItem: null });
    wx.switchTab({ url: '/pages/signature/signature' });
  },

  adClose() {
    this.setData({ adOpen: false });
  },
  adVip() {
    const g = getApp().globalData;
    g.isVip = true;
    this.setData({ adOpen: false, isVip: true, namingUnlocked: true, sigUnlocked: true });
    this.toast('尊享 VIP 已开通！全解锁免广告特权生效');
  },
  adReward() {
    const g = getApp().globalData;
    const scene = this.data.adScene;
    this.setData({ adOpen: false });
    if (scene === 'naming') {
      if (!g.unlockedSurnames.includes(g.surname)) g.unlockedSurnames.push(g.surname);
      this.setData({ namingUnlocked: true });
      this.toast(`激励广告完成！已揭晓「${g.surname}」氏全部诗典吉名`);
    } else if (scene === 'signature') {
      const name = this.data.sigNameInput.trim().slice(0, 4) || '林疏影';
      if (!g.unlockedSigNames.includes(name)) g.unlockedSigNames.push(name);
      this.setData({ sigUnlocked: true, replayKey: this.data.replayKey + 1 });
      this.toast(`激励广告完成！已揭封印「${name}」专属艺术签`);
    }
  },
});
