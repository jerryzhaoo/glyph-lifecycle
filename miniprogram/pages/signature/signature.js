const { SIGNATURE_STYLES, PAPER_THEMES } = require('../../utils/nameData');
const { iconsFor } = require('../../utils/icons');
const { canvasFont } = require('../../utils/fonts');
const { STYLES, FONT_LIST } = require('../../utils/signatureStyles');
const fontLoader = require('../../utils/fontLoader');

const IC = {
  red: iconsFor('#C83C23'), ink: iconsFor('#1C1917'), mute: iconsFor('#78716C'),
  gold: iconsFor('#B8863B'), goldlt: iconsFor('#E5B869'), cream: iconsFor('#FAF6EE'),
  green: iconsFor('#3D6B5E'), body: iconsFor('#57534E'),
};

const INK_COLOR_MAP = {
  nongmo: { id: 'nongmo', label: '松烟墨', dot: '#191716', hex: '#191716' },
  liujin: { id: 'liujin', label: '泥金', dot: '#C69343', hex: '#C69343' },
  zhusha: { id: 'zhusha', label: '朱砂', dot: '#B9341D', hex: '#B9341D' },
};

Page({
  data: {
    // 运笔私教尚未调好，先整体隐藏；后面做 VIP 付费时改成 true 即可展开
    showTutorialDeck: false,
    ic: IC,
    presets: ['林疏影', '苏云谦', '顾星河', '沈清嘉'],
    presetUnlocked: [true, true, false, false],
    thicknessLabels: { 1: '瘦金纤细', 2: '清秀挺拔', 3: '骨肉停匀', 4: '丰润饱满', 5: '重墨苍劲' },
    sigNameInput: '林疏影',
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
    tutorialUnlocked: false,
    styles: SIGNATURE_STYLES,
    papers: PAPER_THEMES,
    inks: Object.values(INK_COLOR_MAP),
    // ---- 字体选择器（19 款免费商用字体逐个预览）----
    fontPickerOpen: false,
    fontList: FONT_LIST,
    fontTotal: FONT_LIST.length,
    currentFontFamily: '', // 当前生效的字体族（为空表示跟随流派）
    currentFontName: '跟随流派',
    fontLoading: '', // 正在加载的字体族
    // 教学控制
    teaching: false,
    playing: false,
    speed: 0.5,
    speeds: [
      { v: 0.25, label: '0.25x 极慢' },
      { v: 0.5, label: '0.5x 跟练' },
      { v: 1, label: '1.0x 常速' },
      { v: 1.5, label: '1.5x 行云' },
    ],
    showTracing: true,
    sliderVal: 1000,
    scrubLabel: '当前展示：名家成品艺术签',
    pct: 100,
    adOpen: false,
    adScene: 'signature',
    adText: '',
    toast: '',
  },

  onLoad() {
    this.refresh();
  },
  onShow() {
    this.refresh();
    if (typeof this.getTabBar === 'function' && this.getTabBar()) this.getTabBar().setData({ selected: 2 });

    // 从字体预览页返回时，接收选中的字体
    const g = getApp().globalData;
    if (g.selectedFontFamily && g.selectedFontFamily !== this.data.currentFontFamily) {
      const family = g.selectedFontFamily;
      g.selectedFontFamily = '';
      this.setData({
        currentFontFamily: family,
        currentFontName: this.fontNameOf(family) || '跟随流派',
        replayKey: this.data.replayKey + 1,
      });
    }
  },

  refresh() {
    const g = getApp().globalData;
    const name = g.sigNameInput;
    // 解锁状态：只要名字在 unlockedSigNames 或解锁记录里即可（不依赖 mock 名册）
    const presetUnlocked = this.data.presets.map((n) => g.isVip || g.unlockedSigNames.includes(n));
    this.setData({
      sigNameInput: name,
      styleId: g.selectedStyleId,
      paperId: g.selectedPaperId,
      ink: g.selectedInk,
      thickness: g.strokeThickness,
      showSeal: g.showSeal,
      sealStyle: g.sealStyle,
      isVip: g.isVip,
      presetUnlocked,
      currentSuitable: (SIGNATURE_STYLES.find((s) => s.id === g.selectedStyleId) || SIGNATURE_STYLES[0]).suitableFor || '',
      sigUnlocked: g.isVip || g.unlockedSigNames.includes(name),
      sigClicked: true,
      tutorialUnlocked: g.isVip || g.unlockedTutorialNames.includes(name),
    });
  },

  toast(msg) {
    this.setData({ toast: msg });
    clearTimeout(this._tt);
    this._tt = setTimeout(() => this.setData({ toast: '' }), 2400);
  },

  onNameInput(e) {
    const g = getApp().globalData;
    g.sigNameInput = e.detail.value;
    const name = e.detail.value.trim().slice(0, 4);
    this.setData({
      sigNameInput: e.detail.value,
      sigClicked: false,
      sigUnlocked: g.isVip || g.unlockedSigNames.includes(name),
      tutorialUnlocked: g.isVip || g.unlockedTutorialNames.includes(name),
    });
  },

  pickPreset(e) {
    const name = e.currentTarget.dataset.name;
    const g = getApp().globalData;
    g.sigNameInput = name;
    this.setData({
      sigNameInput: name,
      sigClicked: true,
      sigUnlocked: g.isVip || g.unlockedSigNames.includes(name),
      tutorialUnlocked: g.isVip || g.unlockedTutorialNames.includes(name),
      replayKey: this.data.replayKey + 1,
    });
  },

  requestSignature() {
    const g = getApp().globalData;
    const name = (this.data.sigNameInput || '林疏影').trim().slice(0, 4);
    this.setData({ sigClicked: true });
    if (g.isVip || g.unlockedSigNames.includes(name)) {
      this.toast(`已为您重新挥毫「${name}」艺术签`);
      this.setData({ replayKey: this.data.replayKey + 1 });
      return;
    }
    const st = SIGNATURE_STYLES.find((s) => s.id === g.selectedStyleId) || SIGNATURE_STYLES[0];
    this.setData({
      adOpen: true,
      adScene: 'signature',
      adText: `「${name}」 · ${st.name}手写艺术签`,
    });
  },
  onSigUnlock() {
    this.requestSignature();
  },

  requestTutorial() {
    const g = getApp().globalData;
    const name = (this.data.sigNameInput || '林疏影').trim().slice(0, 4) || '林疏影';
    if (g.isVip || g.unlockedTutorialNames.includes(name)) {
      this.setData({ tutorialUnlocked: true });
      return;
    }
    const st = SIGNATURE_STYLES.find((s) => s.id === this.data.styleId) || SIGNATURE_STYLES[0];
    this.setData({
      adOpen: true,
      adScene: 'stroke_tutorial',
      adText: `「${name}」(${st.name}) 逐笔下笔顺序 & 0.25x慢放跟练`,
    });
  },

  pickStyle(e) {
    const g = getApp().globalData;
    g.selectedStyleId = e.currentTarget.dataset.id;
    // 选择流派时清空自定义字体，回到该流派的默认字体
    const styleCfg = STYLES[g.selectedStyleId];
    const fontName = this.fontNameOf(styleCfg ? styleCfg.family : '');
    this.setData({
      styleId: g.selectedStyleId,
      replayKey: this.data.replayKey + 1,
      teaching: false,
      currentFontFamily: '',
      currentFontName: fontName || '跟随流派',
    });
  },

  // ---------- 字体选择器 ----------
  // 方案：跳转到分包内的字体预览页（分包内可直接 require 字体，无跨包问题）
  fontNameOf(family) {
    for (let i = 0; i < FONT_LIST.length; i++) {
      if (FONT_LIST[i].family === family) return FONT_LIST[i].cn;
    }
    return '';
  },

  openFontPicker() {
    // 跳转到主包的字体总览页（该页会加载全部 5 个分包，展示 19 款字体）
    const name = this.data.sigNameInput || '林疏影';
    const family = this.data.currentFontFamily || (STYLES[this.data.styleId] || {}).family || '';
    wx.navigateTo({
      url: '/pages/font-gallery/index?name=' + encodeURIComponent(name) +
        (family ? '&family=' + family : ''),
    });
  },

  pkgOf(family) {
    for (let i = 0; i < FONT_LIST.length; i++) {
      if (FONT_LIST[i].family === family) return FONT_LIST[i].pkg;
    }
    return '';
  },

  closeFontPicker() {
    this.setData({ fontPickerOpen: false, fontLoading: '' });
  },

  noop() {},

  pickFont(e) {
    const family = e.currentTarget.dataset.family;
    const self = this;

    if (family === this.data.currentFontFamily) {
      this.closeFontPicker();
      return;
    }

    this.setData({ fontLoading: family });

    fontLoader.loadFont(family).then((ok) => {
      if (!ok) {
        self.setData({ fontLoading: '' });
        self.toast('字体加载失败，请检查网络后重试');
        return;
      }
      self.setData({
        fontLoading: '',
        fontPickerOpen: false,
        currentFontFamily: family,
        currentFontName: self.fontNameOf(family),
        replayKey: self.data.replayKey + 1,
      });
      self.toast('已切换为「' + self.fontNameOf(family) + '」');
    });
  },
  pickPaper(e) {
    const g = getApp().globalData;
    g.selectedPaperId = e.currentTarget.dataset.id;
    this.setData({ paperId: g.selectedPaperId, replayKey: this.data.replayKey + 1 });
  },
  pickInk(e) {
    const g = getApp().globalData;
    g.selectedInk = e.currentTarget.dataset.id;
    this.setData({ ink: g.selectedInk, replayKey: this.data.replayKey + 1 });
  },
  onThickness(e) {
    const g = getApp().globalData;
    g.strokeThickness = Number(e.detail.value);
    this.setData({ thickness: g.strokeThickness, replayKey: this.data.replayKey + 1 });
  },
  toggleSeal(e) {
    const g = getApp().globalData;
    g.showSeal = e.detail.value;
    this.setData({ showSeal: g.showSeal });
  },
  toggleSeal2() {
    const g = getApp().globalData;
    g.showSeal = !g.showSeal;
    this.setData({ showSeal: g.showSeal });
  },
  setSeal(e) {
    const g = getApp().globalData;
    g.sealStyle = e.currentTarget.dataset.v;
    this.setData({ sealStyle: g.sealStyle, replayKey: this.data.replayKey + 1 });
  },

  // ===== 教学控制 =====
  sigComp() {
    return this.selectComponent('#sig');
  },
  togglePlay() {
    if (!this.data.tutorialUnlocked && !this.data.isVip) {
      this.requestTutorial();
      return;
    }
    const comp = this.sigComp();
    if (this.data.playing) {
      comp.pauseFromApi();
      this.setData({ playing: false });
    } else {
      comp.playFromApi(this.data.speed);
      this.setData({ playing: true, teaching: true });
    }
  },
  stepBack() {
    if (!this.data.tutorialUnlocked && !this.data.isVip) { this.requestTutorial(); return; }
    this.sigComp().scrubTo(Math.max(0, this._progress() - 0.12));
  },
  stepForward() {
    if (!this.data.tutorialUnlocked && !this.data.isVip) { this.requestTutorial(); return; }
    this.sigComp().scrubTo(this._progress() >= 0.95 ? 0 : Math.min(1, this._progress() + 0.12));
  },
  backMaster() {
    this.sigComp().backFromApi();
    this.setData({ playing: false, teaching: false, sliderVal: 1000, pct: 100, scrubLabel: '当前展示：名家成品艺术签' });
  },
  _progress() {
    return this._lastProgress !== undefined ? this._lastProgress : 0;
  },
  onScrub(e) {
    if (!this.data.tutorialUnlocked && !this.data.isVip) { this.requestTutorial(); return; }
    const p = Number(e.detail.value) / 1000;
    this._lastProgress = p;
    this.sigComp().scrubTo(p);
    this.setData({ playing: false, teaching: true, pct: Math.round(p * 100) });
  },
  pickSpeed(e) {
    const v = Number(e.currentTarget.dataset.v);
    if (!this.data.tutorialUnlocked && !this.data.isVip) { this.requestTutorial(); return; }
    this.setData({ speed: v, playing: true, teaching: true });
    this.sigComp().playFromApi(v);
  },
  toggleTracing() {
    if (!this.data.tutorialUnlocked && !this.data.isVip) { this.requestTutorial(); return; }
    this.setData({ showTracing: !this.data.showTracing, teaching: true });
    const comp = this.sigComp();
    comp.setData({ showTracingGuide: this.data.showTracing });
    comp.scrubTo(this._progress() || 0.3);
  },

  // ===== 收藏 / 导出 =====
  saveSignature() {
    const g = getApp().globalData;
    if (!this.data.sigUnlocked) {
      this.requestSignature();
      return;
    }
    const clean = (this.data.sigNameInput || '林疏影').trim().slice(0, 4);
    const st = SIGNATURE_STYLES.find((s) => s.id === this.data.styleId) || SIGNATURE_STYLES[0];
    const paper = PAPER_THEMES.find((p) => p.id === this.data.paperId) || PAPER_THEMES[0];
    g.savedSignatures = [
      {
        id: `sig-${Date.now()}`,
        name: clean,
        styleId: this.data.styleId,
        styleName: st.name,
        paperId: this.data.paperId,
        inkColor: this.data.ink,
        createdAt: `刚刚 · ${paper.name}`,
      },
      ...g.savedSignatures,
    ];
    getApp().persist();
    this.toast(`已装裱收藏「${clean} · ${st.name}」`);
  },

  downloadPoster() {
    const g = getApp().globalData;
    if (!this.data.sigUnlocked) {
      this.requestSignature();
      return;
    }
    const query = wx.createSelectorQuery();
    query.select('#poster').fields({ node: true, size: true }).exec((res) => {
      if (!res[0] || !res[0].node) return;
      const canvas = res[0].node;
      const dpr = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2;
      canvas.width = 960 * dpr;
      canvas.height = 540 * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      const paper = PAPER_THEMES.find((p) => p.id === this.data.paperId) || PAPER_THEMES[0];
      const st = SIGNATURE_STYLES.find((s) => s.id === this.data.styleId) || SIGNATURE_STYLES[0];
      const clean = (this.data.sigNameInput || '林疏影').trim().slice(0, 4);
      const inkHex =
        this.data.paperId === 'xuanhei' && this.data.ink === 'nongmo'
          ? '#F3E7D3'
          : INK_COLOR_MAP[this.data.ink].hex;

      ctx.fillStyle = paper.bgHex;
      ctx.fillRect(0, 0, 960, 540);
      ctx.strokeStyle = paper.borderHex;
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, 912, 492);
      ctx.fillStyle = paper.textSubtle;
      ctx.font = canvasFont(20, 'font-serif-cn');
      ctx.fillText(`字生字灭 · ${st.name}典藏笺`, 52, 68);

      const chars = Array.from(clean);
      const coords = [
        { x: 310, y: 245, size: 192, rot: -10 },
        { x: 465, y: 262, size: 132, rot: -6 },
        { x: 615, y: 238, size: 162, rot: -12 },
        { x: 745, y: 226, size: 142, rot: -12 },
      ];
      chars.forEach((ch, idx) => {
        const s = coords[idx] || coords[3];
        ctx.save();
        ctx.translate(chars.length === 2 ? s.x + 65 : s.x, s.y);
        ctx.rotate((s.rot * Math.PI) / 180);
        ctx.fillStyle = inkHex;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = canvasFont(s.size, st.fontClass || 'font-brush-xing');
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      });

      ctx.strokeStyle = inkHex;
      ctx.lineWidth = 3.2 + this.data.thickness * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(325, 275);
      ctx.bezierCurveTo(480, 260, 680, 265, 760, 250);
      ctx.bezierCurveTo(910, 225, 860, 445, 465, 420);
      ctx.bezierCurveTo(110, 395, 65, 275, 195, 175);
      ctx.bezierCurveTo(325, 85, 695, 135, 895, 295);
      ctx.stroke();

      if (this.data.showSeal) {
        ctx.fillStyle = '#C83C23';
        ctx.fillRect(790, 370, 92, 92);
        ctx.fillStyle = '#FAF6EE';
        ctx.font = canvasFont(28, 'font-serif-cn');
        ctx.textAlign = 'center';
        const seal = clean.slice(-2);
        ctx.fillText(`${seal[0] || '墨'}之`, 836, 410);
        ctx.fillText(`${seal[1] || '韵'}印`, 836, 446);
      }

      wx.canvasToTempFilePath({
        canvas,
        success: (r) => {
          wx.saveImageToPhotosAlbum({
            filePath: r.tempFilePath,
            success: () => this.toast(`已导出「${clean}」高清宣纸签名图并保存到相册`),
            fail: () => this.toast('保存失败，请授权相册权限后重试'),
          });
        },
        fail: () => this.toast('海报生成失败'),
      });
    });
  },

  adClose() { this.setData({ adOpen: false }); },
  adVip() {
    const g = getApp().globalData;
    g.isVip = true;
    this.setData({ adOpen: false, isVip: true, sigUnlocked: true, tutorialUnlocked: true, presetUnlocked: this.data.presets.map(() => true) });
    this.toast('尊享 VIP 已开通！全解锁免广告特权生效');
  },
  adReward() {
    const g = getApp().globalData;
    const scene = this.data.adScene;
    this.setData({ adOpen: false });
    const name = (this.data.sigNameInput || '林疏影').trim().slice(0, 4);
    if (scene === 'signature') {
      if (!g.unlockedSigNames.includes(name)) g.unlockedSigNames.push(name);
      this.setData({
        sigUnlocked: true,
        replayKey: this.data.replayKey + 1,
        presetUnlocked: this.data.presets.map((n) => g.isVip || g.unlockedSigNames.includes(n)),
      });
      this.toast(`激励广告完成！已揭封印「${name}」专属艺术签`);
    } else if (scene === 'stroke_tutorial') {
      if (!g.unlockedTutorialNames.includes(name)) g.unlockedTutorialNames.push(name);
      this.setData({ tutorialUnlocked: true });
      this.toast(`激励广告完成！已解锁「${name}」逐笔下笔顺序与倍速跟练`);
    }
  },
});
