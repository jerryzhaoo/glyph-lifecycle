const { SURNAME_PINYIN_MAP, SHICHEN_OPTIONS, PERSONALITY_TRAIT_TAGS } = require('../../utils/nameData');
const { iconsFor } = require('../../utils/icons');
const { loadHanziStrokeData } = require('../../utils/hanziStrokeLoader');
// 真实引擎：八字干支 / 五格剖象起名 / 五维打分 / 英文名规则匹配
const realEngine = require('../../utils/realNamingEngine');
const baziEngine = require('../../utils/baziEngine');

const IC = {
  red: iconsFor('#C83C23'), ink: iconsFor('#1C1917'), mute: iconsFor('#78716C'),
  gold: iconsFor('#B8863B'), goldlt: iconsFor('#E5B869'), cream: iconsFor('#FAF6EE'),
  green: iconsFor('#3D6B5E'), body: iconsFor('#57534E'),
};

const SOURCES = ['全部', '诗经', '楚辞', '唐诗', '宋词', '论语周易'];
const WUXINGS = ['不限', '木', '火', '土', '金', '水'];
const VIBES = ['清雅脱俗', '温润如玉', '书香知性', '大气磅礴', '朗朗上口', '星河浪漫'];

Page({
  data: {
    ic: IC,
    subMode: 'cn_naming',
    surname: '林',
    surnamePinyin: 'lín',
    quickSurnames: ['赵', '钱', '孙', '李', '周', '吴', '郑', '王'],
    gender: 'all',
    lenFilter: 'all',
    birthDate: '2025-05-16',
    shichenIdx: 3,
    shichenLabels: SHICHEN_OPTIONS.map((s) => `${s.label} ${s.timeRange}`),
    traits: PERSONALITY_TRAIT_TAGS,
    selectedTraits: ['独立清醒', '敏锐聪慧'],
    selectedMap: { '独立清醒': true, '敏锐聪慧': true },
    sources: SOURCES,
    sourceFilter: '全部',
    wuxings: WUXINGS,
    wuxingFilter: '不限',
    vibes: VIBES,
    selectedVibe: 'all',
    bazi: {},
    filteredNames: [],
    namingUnlocked: true,
    // 打分：性别必选，默认女生；不再走广告门控
    scoreNameInput: '林疏影',
    scoreGender: 'girl',
    scoreUnlocked: false,
    scoreHasName: true,
    scoreReport: null,
    scoreRadar: [],
    // 英文名：性别同样必选，默认女生
    enChineseInput: '林疏影',
    enGender: 'girl',
    enUnlocked: false,
    englishList: [],
    // 详情 / 广告
    detailItem: null,
    detailSaved: false,
    adOpen: false,
    adScene: 'naming',
    adText: '',
    toast: '',
    navHeight: 64,
  },

  onLoad() {
    const g = getApp().globalData;
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    const navHeight = (info.statusBarHeight || 20) + 88 * ((info.windowWidth || 375) / 750);
    this.setData({ navHeight });
    this.recompute({
      subMode: g.namingSubMode || 'cn_naming',
      surname: g.surname,
      scoreNameInput: g.scoreNameInput,
      enChineseInput: g.enChineseInput,
      scoreUnlocked: false,
      enUnlocked: g.isVip || g.unlockedEnQueries.includes(g.enChineseInput),
    });
  },
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) this.getTabBar().setData({ selected: 1 });
    const g = getApp().globalData;
    this.recompute({
      subMode: g.namingSubMode || 'cn_naming',
      namingUnlocked: g.isVip || g.unlockedSurnames.includes(g.surname),
    });
  },
  onPageScroll(e) {
    this._scrollTop = e.scrollTop;
  },

  toast(msg) {
    this.setData({ toast: msg });
    clearTimeout(this._tt);
    this._tt = setTimeout(() => this.setData({ toast: '' }), 2400);
  },

  // 一次点击只做一次 setData：状态 + 全部派生数据一起提交，避免多帧重渲染造成页面跳动
  recompute(patch, keepScroll) {
    const p = patch || {};
    const d = Object.assign({}, this.data, p);
    const shichen = SHICHEN_OPTIONS[d.shichenIdx] || SHICHEN_OPTIONS[0];
    // 真实干支八字（儒略日推算日柱 + 节气定月柱 + 五鼠遁时柱 + 藏干旺衰喜用神）
    const bazi = baziEngine.analyzeBirthBazi(d.birthDate, shichen.id);

    // 真实起名：445 字库组合 + 五格剖象 81 数理 + 八字喜用 + 音律平仄 + 重名率
    const filtered = realEngine.generateNames({
      surname: d.surname,
      gender: d.gender,
      len: d.lenFilter,
      traits: d.selectedTraits,
      vibes: d.selectedVibe,
      sources: d.sourceFilter,
      wuxingFilter: d.wuxingFilter,
      bazi: bazi,
      count: 60,
    }).map((item) => ({
      ...item,
      pyFull: item.chars.map((c) => c.pinyin).join(' '),
      wxStr: item.chars.map((c) => c.wuxing).join('·'),
      traitMatches: (item.traits || []).filter((t) => d.selectedTraits.includes(t)).length,
    }))
      .sort((a, b) => b.traitMatches - a.traitMatches || b.score - a.score);

    const clean = (d.scoreNameInput || '林疏影').trim().slice(0, 4);
    const scoreGender = d.scoreGender === 'boy' ? 'boy' : 'girl';
    // 真实打分：五格数理 + 真实笔画/声调 + 八字喜用对照
    const report = realEngine.evaluateName(clean, scoreGender, d.birthDate, shichen.id, d.selectedTraits);
    const cleanEn = (d.enChineseInput || '林疏影').trim().slice(0, 4);

    this.setData(Object.assign({}, p, {
      bazi,
      favorableText: (bazi.favorableWuxing || []).join('·'),
      filteredNames: filtered,
      surnamePinyin: SURNAME_PINYIN_MAP[d.surname] || 'lín',
      scoreReport: report,
      scoreHasName: ((d.scoreNameInput || '').trim().length > 0),
      scoreRadar: [
        { label: '生辰八字契合', value: report.dimensions.baziMatch },
        { label: '音律平仄声调', value: report.dimensions.phonetics },
        { label: '五格数理吉凶', value: report.dimensions.structure },
        { label: '典籍文化意蕴', value: report.dimensions.culturalDepth },
        { label: '期望性格共鸣', value: report.dimensions.traitResonance },
      ],
      englishList: realEngine.generateEnglishNamesFromChinese(cleanEn, d.enGender === 'boy' ? 'boy' : 'girl', d.selectedTraits),
    }), () => {
      // 筛选后结果条数变化会改变页面高度，把滚动位置钉回点击前的位置
      if (keepScroll && this._scrollTop !== undefined) {
        wx.pageScrollTo({ scrollTop: this._scrollTop, duration: 0 });
      }
      this.fillStrokeCounts(clean);
    });
  },

  // 笔画数以真实笔顺数据的 medians 长度为准，补上笔画表里没收录的字
  fillStrokeCounts(clean) {
    const self = this;
    Array.from(clean).forEach((ch, idx) => {
      const report = self.data.scoreReport;
      const row = report && report.charBreakdown && report.charBreakdown[idx];
      if (!row || row.char !== ch || row.strokes > 0) return;
      loadHanziStrokeData(ch).then((data) => {
        if (!data || !data.medians || !data.medians.length) return;
        const count = data.medians.length;
        const cur = self.data.scoreReport;
        if (!cur || cur.fullName !== clean) return;
        const now = cur.charBreakdown[idx];
        if (!now || now.char !== ch || now.strokes === count) return;
        const patch = {};
        patch['scoreReport.charBreakdown[' + idx + '].strokes'] = count;
        self.setData(patch);
      });
    });
  },

  setMode(e) {
    const mode = e.currentTarget.dataset.mode;
    getApp().globalData.namingSubMode = mode;
    this.setData({ subMode: mode });
  },

  onSurnameInput(e) {
    const g = getApp().globalData;
    g.surname = e.detail.value || '林';
    this.recompute({ surname: g.surname, namingUnlocked: g.isVip || g.unlockedSurnames.includes(g.surname) });
  },
  pickQuickSurname(e) {
    const g = getApp().globalData;
    g.surname = e.currentTarget.dataset.s;
    this.recompute({ surname: g.surname, namingUnlocked: g.isVip || g.unlockedSurnames.includes(g.surname) }, true);
  },
  setGender(e) { this.recompute({ gender: e.currentTarget.dataset.v }, true); },
  setLen(e) { this.recompute({ lenFilter: e.currentTarget.dataset.v }, true); },
  onDateChange(e) { this.recompute({ birthDate: e.detail.value }, true); },
  onShichenChange(e) { this.recompute({ shichenIdx: Number(e.detail.value) }, true); },
  toggleTrait(e) {
    const t = e.currentTarget.dataset.t;
    const cur = this.data.selectedTraits.slice();
    const i = cur.indexOf(t);
    if (i > -1) cur.splice(i, 1);
    else cur.push(t);
    const map = {};
    cur.forEach((x) => { map[x] = true; });
    this.recompute({ selectedTraits: cur, selectedMap: map }, true);
  },
  setSource(e) { this.recompute({ sourceFilter: e.currentTarget.dataset.v }, true); },
  setWuxing(e) { this.recompute({ wuxingFilter: e.currentTarget.dataset.v }, true); },
  setVibe(e) { this.recompute({ selectedVibe: e.currentTarget.dataset.v }, true); },
  resetFilters() {
    this.recompute({ sourceFilter: '全部', wuxingFilter: '不限', selectedVibe: 'all', gender: 'all', lenFilter: 'all' }, true);
    this.toast('已重置筛选条件，展示全部典藏吉名');
  },
  saveName(e) {
    const g = getApp().globalData;
    const item = this.data.filteredNames[e.currentTarget.dataset.index];
    if (!item) return;
    const exists = g.savedNameIds.includes(item.id);
    if (exists) {
      g.savedNameIds = g.savedNameIds.filter((x) => x !== item.id);
      g.savedNameItems = g.savedNameItems.filter((x) => x.id !== item.id);
      this.toast('已从雅集名册移除');
    } else {
      g.savedNameIds = [item.id, ...g.savedNameIds];
      g.savedNameItems = [{ id: item.id, ...item, surname: this.data.surname }, ...g.savedNameItems];
      this.toast(`已将「${this.data.surname}${item.givenName}」收入雅集名册`);
    }
    getApp().persist();
  },
  jumpSigByName(e) {
    const item = this.data.filteredNames[e.currentTarget.dataset.index];
    if (!item) return;
    getApp().globalData.sigNameInput = this.data.surname + item.givenName;
    wx.switchTab({ url: '/pages/signature/signature' });
  },
  jumpSigByName2() {
    const name = (this.data.scoreReport && this.data.scoreReport.fullName) || this.data.scoreNameInput;
    getApp().globalData.sigNameInput = name;
    wx.switchTab({ url: '/pages/signature/signature' });
  },

  onScoreInput(e) {
    const v = e.detail.value;
    getApp().globalData.scoreNameInput = v;
    // 名字一变（含清空）就回到「未出报告」状态，必须重新点按钮才算
    this.recompute({ scoreNameInput: v, scoreUnlocked: false });
  },
  onEnInput(e) {
    getApp().globalData.enChineseInput = e.detail.value;
    this.recompute({ enChineseInput: e.detail.value });
  },

  requestNaming() {
    const g = getApp().globalData;
    if (g.isVip || g.unlockedSurnames.includes(g.surname)) {
      this.toast(`已为您刷新「${g.surname}」氏诗典吉名方案`);
      return;
    }
    this.setData({
      adOpen: true,
      adScene: 'naming',
      adText: `「${g.surname}」氏 ${this.data.filteredNames.length} 组诗典吉名与八字详批`,
    });
  },
  // 姓名打分无需广告：点击「立即测算」→ 短暂推演反馈 → 展示完整报告
  requestScore() {
    const name = (this.data.scoreNameInput || '').trim().slice(0, 4);
    if (!name) {
      this.toast('请先输入姓名');
      return;
    }
    wx.showLoading({ title: '八字推演中', mask: true });
    const self = this;
    setTimeout(() => {
      wx.hideLoading();
      self.recompute({ scoreUnlocked: true });
      self.toast(`已完成「${name}」综合评分`);
    }, 420);
  },
  setScoreGender(e) {
    const v = e.currentTarget.dataset.v;
    // 必选：只接受 girl / boy，点到已选中项也不取消
    if (v !== 'girl' && v !== 'boy') return;
    if (this.data.scoreGender === v) return;
    this.recompute({ scoreGender: v }, true);
  },
  setEnGender(e) {
    const v = e.currentTarget.dataset.v;
    if (v !== 'girl' && v !== 'boy') return;
    if (this.data.enGender === v) return;
    this.recompute({ enGender: v }, true);
  },
  requestEn() {
    const g = getApp().globalData;
    const name = (this.data.enChineseInput || '林疏影').trim().slice(0, 4);
    if (g.isVip || g.unlockedEnQueries.includes(name)) {
      this.setData({ enUnlocked: true });
      this.toast(`已根据「${name}」刷新高阶英文名匹配方案`);
      return;
    }
    this.setData({
      adOpen: true,
      adScene: 'english_name',
      adText: `中文名「${name}」专属谐音/意境高阶英文名方案`,
    });
  },

  onNameTap(e) {
    if (!this.data.namingUnlocked) {
      this.requestNaming();
      return;
    }
    const item = this.data.filteredNames[e.currentTarget.dataset.index];
    const g = getApp().globalData;
    this.setData({ detailItem: item, detailSaved: g.savedNameIds.includes(item.id) });
  },
  closeDetail() { this.setData({ detailItem: null }); },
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
    const g = getApp().globalData;
    g.sigNameInput = e.detail.name;
    this.setData({ detailItem: null });
    wx.switchTab({ url: '/pages/signature/signature' });
  },

  adClose() { this.setData({ adOpen: false }); },
  adVip() {
    const g = getApp().globalData;
    g.isVip = true;
    this.setData({ adOpen: false, namingUnlocked: true, scoreUnlocked: true, enUnlocked: true });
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
    } else if (scene === 'english_name') {
      const name = this.data.enChineseInput.trim().slice(0, 4);
      if (!g.unlockedEnQueries.includes(name)) g.unlockedEnQueries.push(name);
      this.setData({ enUnlocked: true });
      this.toast(`激励广告完成！已揭晓「${name}」专属英文名方案`);
    }
  },
});
