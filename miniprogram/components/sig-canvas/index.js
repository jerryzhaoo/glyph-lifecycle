const { parsePath, tracePath, samplePath, pointAt } = require('../../utils/path');
const { SIGNATURE_STYLES, PAPER_THEMES } = require('../../utils/nameData');
const { loadHanziStrokeData, getSyncHanziStrokeData } = require('../../utils/hanziStrokeLoader');
const { renderSignature } = require('../../utils/signatureStylesRenderer');
const { STYLES } = require('../../utils/signatureStyles');
const fontLoader = require('../../utils/fontLoader');
const { iconsFor } = require('../../utils/icons');
const IC = { goldlt: iconsFor('#E5B869'), cream: iconsFor('#FAF6EE'), red: iconsFor('#C83C23') };

const INK_COLOR_MAP = {
  nongmo: { label: '徽州松烟墨', hex: '#191716', secondaryHex: '#44403C', shadow: 'rgba(25,23,22,.18)' },
  liujin: { label: '泥金灿若星', hex: '#C69343', secondaryHex: '#E5B869', shadow: 'rgba(198,147,67,.28)' },
  zhusha: { label: '辰州朱砂红', hex: '#B9341D', secondaryHex: '#DC5037', shadow: 'rgba(185,52,29,.22)' },
};

const W = 340, H = 165;
const CHAR_PHASE = 0.72;

// 字体统一由 app.js 在 onLaunch 全局加载，此处只取原版字形回退链
const { canvasFont, canvasFontForChar } = require('../../utils/fonts');

// 8 大流派的字位与连笔路径（与 Web 版一致的空间排布）
function buildPlacements(styleId, chars, compact, thickness) {
  const baseFont = compact ? 54 : 68;
  const table = {
    yibi: [
      { cx: 100, cy: 78, f: 1.34, slant: -12, rot: -10, sx: 1.08, sy: 1.04 },
      { cx: 160, cy: 84, f: 0.86, slant: -9, rot: -6, sx: 0.96, sy: 1.04 },
      { cx: 218, cy: 76, f: 1.08, slant: -14, rot: -12, sx: 1.1, sy: 0.96 },
      { cx: 266, cy: 72, f: 0.94, slant: -14, rot: -12, sx: 1.06, sy: 0.96 },
    ],
    shangwu: [
      { cx: 92, cy: 102, f: 1.22, slant: -18, rot: -17, sx: 0.86, sy: 1.3 },
      { cx: 152, cy: 82, f: 0.94, slant: -16, rot: -15, sx: 0.88, sy: 1.24 },
      { cx: 214, cy: 62, f: 1.16, slant: -20, rot: -19, sx: 1.0, sy: 1.32 },
      { cx: 264, cy: 48, f: 0.98, slant: -20, rot: -19, sx: 0.98, sy: 1.26 },
    ],
    xingkai: [
      { cx: 98, cy: 80, f: 1.06, slant: -5, rot: -3, sx: 1.02, sy: 1.02 },
      { cx: 164, cy: 78, f: 0.98, slant: -4, rot: -2, sx: 1.0, sy: 1.0 },
      { cx: 230, cy: 76, f: 1.04, slant: -5, rot: -4, sx: 1.04, sy: 1.0 },
      { cx: 278, cy: 74, f: 0.96, slant: -4, rot: -3, sx: 1.0, sy: 1.0 },
    ],
    shoujin: [
      { cx: 98, cy: 80, f: 1.08, slant: -8, rot: -5, sx: 0.84, sy: 1.22 },
      { cx: 162, cy: 78, f: 0.96, slant: -7, rot: -4, sx: 0.84, sy: 1.18 },
      { cx: 226, cy: 74, f: 1.06, slant: -9, rot: -6, sx: 0.88, sy: 1.24 },
      { cx: 274, cy: 72, f: 0.94, slant: -8, rot: -5, sx: 0.86, sy: 1.18 },
    ],
    kuangcao: [
      { cx: 94, cy: 72, f: 1.38, slant: -20, rot: -18, sx: 1.18, sy: 0.96 },
      { cx: 158, cy: 100, f: 0.8, slant: 10, rot: 9, sx: 0.92, sy: 1.1 },
      { cx: 218, cy: 70, f: 1.28, slant: -22, rot: -20, sx: 1.22, sy: 1.04 },
      { cx: 268, cy: 90, f: 0.96, slant: -15, rot: -14, sx: 1.1, sy: 1.0 },
    ],
    shanshui: [
      { cx: 106, cy: 68, f: 1.18, slant: -4, rot: -4, sx: 1.06, sy: 1.04 },
      { cx: 158, cy: 96, f: 0.92, slant: 3, rot: 3, sx: 0.98, sy: 0.98 },
      { cx: 214, cy: 72, f: 1.1, slant: -6, rot: -5, sx: 1.08, sy: 1.02 },
      { cx: 262, cy: 92, f: 0.92, slant: -3, rot: -3, sx: 1.0, sy: 1.0 },
    ],
    huaniao: [
      { cx: 100, cy: 86, f: 1.06, slant: -6, rot: -5, sx: 0.94, sy: 1.12 },
      { cx: 162, cy: 72, f: 0.92, slant: 2, rot: 2, sx: 0.94, sy: 1.08 },
      { cx: 222, cy: 86, f: 1.04, slant: -7, rot: -6, sx: 0.98, sy: 1.1 },
      { cx: 268, cy: 80, f: 0.9, slant: -4, rot: -4, sx: 0.95, sy: 1.05 },
    ],
  };
  const specs = table[styleId] || table.yibi;
  const shift = chars.length === 2 ? (table[styleId] === table.shangwu ? 28 : 26) : 0;
  return chars.map((c, i) => {
    const s = specs[Math.min(i, 3)];
    return {
      char: c,
      cx: i === 0 ? s.cx + shift : s.cx,
      cy: s.cy,
      fontSize: baseFont * s.f,
      slantXDeg: s.slant,
      rotateDeg: s.rot,
      scaleX: s.sx,
      scaleY: s.sy,
    };
  });
}

function buildFlourish(styleId, placements, thickness, weightRatio) {
  const p0 = placements[0] || { cx: 100, cy: 78 };
  const p1 = placements[1] || { cx: 160, cy: 84 };
  const pl = placements[placements.length - 1] || p1;
  const sw = (1.6 + thickness * 0.55) * weightRatio;
  const T = {
    yibi: {
      name: '御玺360°龙尾巨环收锋',
      mainD: `M ${p0.cx - 42} ${p0.cy - 22} C ${p0.cx - 18} ${p0.cy - 48}, ${p0.cx + 12} ${p0.cy + 18}, ${p1.cx - 4} ${p1.cy - 8} S ${pl.cx - 10} ${pl.cy + 16}, ${pl.cx + 22} ${pl.cy - 4} C ${p1.cx} ${p1.cy + 6}, ${pl.cx} ${pl.cy + 10}, ${pl.cx + 42} ${pl.cy + 4} C ${pl.cx + 98} ${pl.cy - 6}, 302 146, 164 138 C 36 130, 18 90, 66 56 C 114 24, 248 42, 322 96`,
      feibaiD: 'M 278 122 C 195 146, 44 132, 38 88 C 34 56, 128 36, 265 68',
      strokeW: sw * 1.35,
    },
    shangwu: {
      name: '18°凌云破空长剑收锋',
      mainD: `M ${p0.cx - 32} ${p0.cy + 24} L ${p0.cx + 14} ${p0.cy - 18} L ${p0.cx + 4} ${p0.cy + 12} L ${p1.cx + 12} ${p1.cy - 16} L ${p1.cx + 4} ${p1.cy + 10} L ${pl.cx + 18} ${pl.cy - 18} L ${pl.cx + 4} ${pl.cy + 26} L 40 144 Q 185 102 330 32 L 284 78`,
      strokeW: sw * 1.25,
    },
    xingkai: {
      name: '兰亭竹叶藏锋托底',
      mainD: `M ${p0.cx + 12} ${p0.cy + 10} Q ${(p0.cx + p1.cx) / 2} ${p0.cy - 18} ${p1.cx - 12} ${p1.cy - 6} Q ${(p1.cx + pl.cx) / 2} ${p1.cy - 16} ${pl.cx + 16} ${pl.cy + 14} C ${pl.cx + 44} 128, 195 134, 52 124`,
      strokeW: sw * 1.1,
    },
    shoujin: {
      name: '瘦金铁画银钩收锋',
      mainD: `M ${p0.cx - 28} ${p0.cy - 24} L ${p0.cx - 18} ${p0.cy - 28} L ${p0.cx + 12} ${p0.cy + 18} L ${p1.cx - 8} ${p1.cy - 12} L ${pl.cx + 18} ${pl.cy + 20} L 52 126 L 62 131 L 306 112 L 292 94`,
      strokeW: sw * 0.9,
    },
    kuangcao: {
      name: '狂草九曲游龙收锋',
      mainD: `M 34 94 C 56 22, ${p0.cx + 28} 26, ${p0.cx + 4} ${p0.cy + 28} C ${p0.cx - 20} 146, ${p1.cx - 24} 38, ${p1.cx + 8} ${p1.cy + 14} C ${p1.cx + 38} 152, ${pl.cx - 28} 20, ${pl.cx + 18} ${pl.cy + 18} C ${pl.cx + 58} 140, 302 38, 322 82 C 336 112, 218 158, 72 132`,
      strokeW: sw * 1.35,
    },
    shanshui: {
      name: '宋韵沧海流云收笔',
      mainD: `M ${p0.cx - 22} ${p0.cy + 12} C ${p0.cx + 24} ${p0.cy - 18}, ${p1.cx - 18} ${p1.cy + 26}, ${p1.cx + 16} ${p1.cy + 2} S ${pl.cx - 8} ${pl.cy - 18}, ${pl.cx + 28} ${pl.cy + 16} C 288 130, 182 144, 58 126`,
      feibaiD: 'M 26 130 Q 72 78 116 114 T 202 88 T 316 122',
      strokeW: sw * 1.18,
    },
    huaniao: {
      name: '回鸾簪花点梅收笔',
      mainD: `M 46 74 C 28 120, ${p0.cx - 8} 114, ${p0.cx + 14} ${p0.cy + 6} C ${p0.cx + 36} 56, ${p1.cx - 12} 96, ${p1.cx + 14} ${p1.cy + 6} C ${p1.cx + 38} 56, ${pl.cx - 8} 108, ${pl.cx + 24} ${pl.cy + 12} Q 270 130 298 92`,
      strokeW: sw * 1.0,
    },
  };
  return (
    T[styleId] || {
      name: '双轨交叉防伪锁网',
      mainD: `M ${p0.cx - 30} ${p0.cy + 10} C ${p0.cx + 20} ${p0.cy - 28}, ${p1.cx - 10} ${p1.cy + 28}, ${pl.cx + 32} ${pl.cy - 6} C 318 68, 288 138, 162 132 C 42 126, 38 96, 174 112 C 268 122, 298 104, 318 116`,
      strokeW: sw * 1.18,
    }
  );
}

Component({
  properties: {
    name: { type: String, value: '林疏影' },
    styleId: { type: String, value: 'yibi' },
    paperId: { type: String, value: 'xuan' },
    inkColor: { type: String, value: 'nongmo' },
    strokeThickness: { type: Number, value: 1 },
    showSeal: { type: Boolean, value: true },
    sealStyle: { type: String, value: 'yin' },
    replayKey: { type: Number, value: 1 },
    compact: { type: Boolean, value: false },
    isLocked: { type: Boolean, value: false },
    hasClickedGenerate: { type: Boolean, value: true },
    tutorialUnlocked: { type: Boolean, value: false },
    isVip: { type: Boolean, value: false },
    showTracingGuide: { type: Boolean, value: true },
    hide: { type: null, value: false },
    showTutorial: { type: Boolean, value: true },
    // 自定义字体族（为空则跟随流派的默认字体）
    fontOverride: { type: String, value: '' },
  },

  data: {
    ic: IC,
    viewMode: 'masterpiece',
    isPlaying: false,
    progress: 1,
    curChar: '',
    curStrokeNo: 1,
    showSealNow: true,
    style: SIGNATURE_STYLES[0],
    paper: PAPER_THEMES[0],
    flourish: { name: '', strokeW: 3 },
    displayName: '林疏影',
    sealText: '',
  },

  lifetimes: {
    detached() {
      this._stopped = true;
      if (this._timer) clearInterval(this._timer);
    },
  },

  observers: {
    'name, styleId, paperId, inkColor, strokeThickness, replayKey, compact': function () {
      this.rebuild();
    },
    isLocked: function (v) {
      // 解锁/上锁时重绘：锁定态清空画布，解锁后补画内容
      if (this._ctx) {
        if (v) this._ctx.clearRect(0, 0, W, H);
        else this.initCanvas();
      }
    },
    hide: function (v) {
      // 画布节点由 wx:if 重建，需丢弃旧的 canvas/ctx 引用并等下一帧重新取节点
      if (!v) {
        this._canvas = null;
        this._ctx = null;
        const self = this;
        if (wx.nextTick) wx.nextTick(() => self.initCanvas());
        else setTimeout(() => self.initCanvas(), 0);
      }
    },
    fontOverride: function (family) {
      // 字体选择器切换字体：加载后重绘
      const self = this;
      if (!family) {
        this.initCanvas();
        return;
      }
      if (fontLoader.isReady(family)) {
        this.initCanvas();
        return;
      }
      // 只有主包内嵌的字体能在这里加载；其余在分包里，回退系统宋体
      if (fontLoader.isMainFont(family)) {
        fontLoader.loadMainFont(family).then(() => {
          self.initCanvas();
        });
      } else {
        this.initCanvas();
      }
    },
  },

  methods: {
    rebuild() {
      const dName = (this.data.name || '林疏影').trim().slice(0, 4) || '林疏影';
      const chars = Array.from(dName);
      const style = SIGNATURE_STYLES.find((s) => s.id === this.data.styleId) || SIGNATURE_STYLES[0];
      const paper = PAPER_THEMES.find((p) => p.id === this.data.paperId) || PAPER_THEMES[0];
      const placements = buildPlacements(style.id, chars, this.data.compact, this.data.strokeThickness);
      const flourish = buildFlourish(style.id, placements, this.data.strokeThickness, style.strokeWeightRatio || 1);
      flourish.mainCmds = parsePath(flourish.mainD);
      flourish.feibaiCmds = flourish.feibaiD ? parsePath(flourish.feibaiD) : null;

      this._placements = placements;
      this._flourish = flourish;
      this._chars = chars;
      this._fontClass = style.fontClass;
      this.setData({
        style,
        paper,
        displayName: dName,
        sealText: dName.length >= 2 ? dName.slice(-2) : dName,
        flourish: { name: flourish.name, strokeW: flourish.strokeW },
        viewMode: 'masterpiece',
        progress: 1,
        isPlaying: false,
        showSealNow: true,
      });

      // 预取每字笔顺 medians
      // 笔顺数据已本地内嵌（strokeData），同步可得，无需等待，首帧即可带连笔
      this._medians = {};
      const self = this;
      chars.forEach((c) => {
        const sync = getSyncHanziStrokeData(c);
        if (sync && sync.medians) {
          self._medians[c] = sync.medians;
          return;
        }
        // 兜底：若同步取不到再走异步（理论不会发生）
        loadHanziStrokeData(c).then((data) => {
          if (data && data.medians) {
            self._medians[c] = data.medians;
            self.initCanvas();
          }
        });
      });
      this.initCanvas();

      // 加载当前流派对应的字体
      // 主包内嵌 2 款（芝麻行、柳尖毛草）可直接加载；其余 4 款在分包里，
      // 主包拿不到 → 回退系统宋体渲染。进艺术签页（分包）时才用真实字体。
      const styleCfg = STYLES[this.data.styleId] || STYLES.liujianmaocao;
      const family = styleCfg && styleCfg.family;
      if (family && !fontLoader.isReady(family) && fontLoader.isMainFont(family)) {
        fontLoader.loadMainFont(family).then(() => {
          self.initCanvas();
        });
      }

      // 全局 fontsReady（app.js 预加载的 sig-a 包）完成后也重绘一次
      const ready = (getApp().globalData || {}).fontsReady;
      if (ready && typeof ready.then === 'function') {
        ready.then(() => {
          self.initCanvas();
          if (self.data.viewMode === 'teaching') self.drawTeaching();
        });
      }
    },

    initCanvas() {
      const query = this.createSelectorQuery();
      query.select('#sig').fields({ node: true, size: true }).exec((res) => {
        if (!res || !res[0] || !res[0].node) return;
        const canvas = res[0].node;
        const dpr = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2;
        const w = res[0].width * dpr;
        const h = res[0].height * dpr;
        // 只在尺寸变化时重建位图；反复重设 canvas.width 会让原生画布图层重新叠到最上层
        if (this._canvas !== canvas || this._canvas.width !== w || this._canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          this._canvas = canvas;
          this._ctx = canvas.getContext('2d');
          this._ctx.scale(dpr, dpr);
        }
        this._sx = res[0].width / W;
        this._sy = res[0].height / H;
        // 锁定态不绘制内容（蒙层用 wx:if 覆盖），也避免用 CSS filter 模糊触发 canvas 降级
        if (this.data.isLocked) {
          this._ctx.clearRect(0, 0, W, H);
          return;
        }
        if (this.data.viewMode === 'teaching') this.drawTeaching();
        else this.drawMasterpiece();
      });
    },

    inkHex() {
      const ink = INK_COLOR_MAP[this.data.inkColor] || INK_COLOR_MAP.nongmo;
      if (this.data.paperId === 'xuanhei' && this.data.inkColor === 'nongmo') return '#F3E7D3';
      return ink.hex;
    },

    // 按字取字体：书法字体子集缺字的生僻字自动回退系统宋体，避免豆腐块
    fontStr(size, char) {
      return canvasFontForChar(size, this._fontClass, char);
    },

    // 毛笔收锋：沿路径采样逐段绘制，起笔细、行笔渐粗、收锋再细，避免等宽线条像马克笔
    strokeFlourish(ctx, cmds, baseW) {
      const pts = samplePath(cmds, 180);
      if (!pts || pts.length < 3) {
        tracePath(ctx, cmds);
        ctx.stroke();
        return;
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const n = pts.length - 1;
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const taper = 0.28 + 0.72 * Math.sin(Math.PI * t);
        ctx.lineWidth = Math.max(0.7, baseW * taper);
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
    },

    drawMasterpiece() {
      const ctx = this._ctx;
      if (!ctx) return;
      const s = this._sx || 1, sy = this._sy || 1;
      ctx.save();
      try {
        ctx.scale(s, sy);
        ctx.clearRect(0, 0, W, H);
        const ink = this.inkHex();

        // 底部淡墨晕
        ctx.globalAlpha = this.data.paperId === 'xuanhei' ? 0.06 : 0.035;
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.ellipse(165, 84, 105, 36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // ===== 艺术签渲染：签名风格字体 + 签名式几何排版 =====
        const self = this;
        let stats = null;
        try {
          stats = renderSignature(
            ctx,
            this._chars || [],
            this._medians || {},
            {
              styleId: this.data.styleId,
              ink: ink,
              thickness: this.data.strokeThickness,
              fontOverride: this.data.fontOverride || '',
            }
          );
        } catch (e) {
          // 渲染异常时兜底：直接用系统字体把字画出来，绝不留白屏
          ctx.save();
          try {
            this._fallbackDrawChars(ctx, ink);
          } catch (e2) {
            // 最后兜底：至少画一个占位提示
            ctx.fillStyle = '#A8A29E';
            ctx.font = '14px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('签名预览生成失败，请重试', W / 2, H / 2);
          } finally {
            ctx.restore();
          }
          stats = null;
        }

        // 花鸟流派点缀
        if (stats && this.data.styleId === 'huaniao') {
          ctx.save();
          ctx.fillStyle = '#C83C23';
          const dots = [[296, 92, 3.2], [306, 84, 2.2], [286, 83, 1.8]];
          for (let i = 0; i < dots.length; i++) {
            ctx.globalAlpha = 0.75;
            ctx.beginPath();
            ctx.arc(dots[i][0], dots[i][1], dots[i][2], 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 防伪水印
        this.drawWatermark(ctx, this.data.paperId === 'xuanhei');
      } finally {
        ctx.restore();
      }
    },

    // 渲染失败兜底：用字体逐字画出
    _fallbackDrawChars(ctx, ink) {
      const chars = this._chars || [];
      const total = chars.length || 1;
      const size = Math.min((W - 40) / total, H * 0.62);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      chars.forEach((ch, i) => {
        ctx.font = this.fontStr(Math.round(size), ch);
        ctx.fillText(ch, 20 + (W - 40) * ((i + 0.5) / total), H / 2);
      });
    },

    // 斜向平铺水印，密度比 Web 版略高
    drawWatermark(ctx, isDark) {
      ctx.save();
      ctx.globalAlpha = isDark ? 0.14 : 0.12;
      ctx.font = '9px "NotoSansSC", "Songti SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.translate(-70, -50);
      ctx.rotate((-22 * Math.PI) / 180);
      const stepX = 96, stepY = 42;
      for (let y = -60; y < H + 140; y += stepY) {
        for (let x = -80; x < W + 180; x += stepX) {
          ctx.fillStyle = isDark ? '#FAF6EE' : '#1C1917';
          ctx.fillText('字生字灭 · 艺术签防伪', x + 8, y + 13);
          ctx.fillStyle = '#C83C23';
          ctx.fillText('预览水印 · 下载去水印', x + 24, y + 30);
          ctx.strokeStyle = isDark ? '#FAF6EE' : '#B8863B';
          ctx.lineWidth = 0.5;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(x, y + 38);
          ctx.lineTo(x + stepX, y + 38);
          ctx.stroke();
        }
      }
      ctx.restore();
    },

    // 教学模式：用笔顺 medians 逐笔书写 + 连笔 progressive
    drawTeaching() {
      const ctx = this._ctx;
      if (!ctx || !this._placements || !this._flourish) return;
      const s = this._sx, sy = this._sy;
      ctx.save();
      ctx.scale(s, sy);
      ctx.clearRect(0, 0, W, H);
      const ink = this.inkHex();
      const progress = this.data.progress;

      // 朱砂描红底稿
      if (this.data.showTracingGuide && progress < 0.995) {
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = '#C83C23';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        this._placements.forEach((pl) => {
          ctx.save();
          ctx.translate(pl.cx, pl.cy);
          ctx.rotate((pl.rotateDeg * Math.PI) / 180);
          ctx.font = this.fontStr(pl.fontSize, pl.char);
          ctx.fillText(pl.char, 0, 0);
          ctx.restore();
        });
        ctx.restore();
      }

      // 计算每一笔的折线（映射到字位框）
      const strokes = this.buildStrokeLines();
      const totalStrokes = strokes.reduce((a, st) => a + st.pts.length, 0) || 1;
      const charTotal = Math.max(1, Math.floor(totalStrokes * CHAR_PHASE));
      const upto = Math.floor(Math.min(progress / CHAR_PHASE, 1) * charTotal);

      let curChar = this.data.curChar;
      let curNo = this.data.curStrokeNo;
      let done = 0;
      ctx.strokeStyle = ink;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      let tip = null;

      for (const st of strokes) {
        for (let k = 0; k < st.pts.length; k++) {
          if (done >= upto) { tip = st.pts[k]; break; }
          if (k === 0) {
            ctx.beginPath();
            ctx.lineWidth = st.width;
            ctx.moveTo(st.pts[0].x, st.pts[0].y);
            curChar = st.char;
            curNo = st.no;
          } else {
            ctx.lineTo(st.pts[k].x, st.pts[k].y);
          }
          if (k === st.pts.length - 1) ctx.stroke();
          done++;
        }
        if (tip) break;
      }

      // 连笔阶段
      const f = this._flourish;
      if (progress > CHAR_PHASE) {
        const fp = (progress - CHAR_PHASE) / (1 - CHAR_PHASE);
        ctx.lineWidth = f.strokeW;
        const n = 260;
        const pts = f.mainPts || (f.mainPts = samplePath(f.mainCmds, n));
        const count = Math.floor(fp * n);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i <= count; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
        tip = pts[count] || tip;
        curChar = '收锋';
        curNo = 0;
      }

      // 笔尖
      if (tip && progress < 0.995) {
        ctx.fillStyle = 'rgba(200,60,35,.24)';
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#C83C23';
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(tip.x + 7, tip.y - 15);
        ctx.lineTo(tip.x + 12, tip.y - 11);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (curChar !== this.data.curChar || curNo !== this.data.curStrokeNo) {
        this.setData({ curChar, curStrokeNo: curNo });
      }
      this.drawWatermark(ctx, this.data.paperId === 'xuanhei');
      ctx.restore();
    },

    // 将 medians (1024 空间) 映射到每个字的排布框
    buildStrokeLines() {
      const strokes = [];
      this._placements.forEach((pl, ci) => {
        const medians = (this._medians && this._medians[pl.char]) || null;
        const size = pl.fontSize * 0.86;
        const half = size / 2;
        let lines = [];
        if (medians) {
          // 求 medians 包围盒（y 翻转后）
          // 注意：不能用数组解构参数 ([hx, hy]) => {}，Babel 会引入
          // @babel/runtime/helpers/arrayWithHoles，而项目未安装该包会导致崩溃
          let minX = 9999, maxX = -9999, minY = 9999, maxY = -9999;
          medians.forEach(function (m) {
            m.forEach(function (pt) {
              const hx = pt[0];
              const hy = pt[1];
              if (hx < minX) minX = hx;
              if (hx > maxX) maxX = hx;
              const fy = 900 - hy;
              if (fy < minY) minY = fy;
              if (fy > maxY) maxY = fy;
            });
          });
          const w = Math.max(80, maxX - minX);
          const h = Math.max(80, maxY - minY);
          lines = medians.map(function (m) {
            return m.map(function (pt) {
              const hx = pt[0];
              const hy = pt[1];
              return {
                x: pl.cx - half + ((hx - minX) / w) * size,
                y: pl.cy - half + ((900 - hy - minY) / h) * size,
              };
            });
          });
        } else {
          lines = [
            [
              { x: pl.cx - half, y: pl.cy - half },
              { x: pl.cx + half, y: pl.cy + half },
            ],
          ];
        }
        lines.forEach((pts, li) => {
          strokes.push({
            char: pl.char,
            no: li + 1,
            pts,
            width: Math.max(2.2, 3.4 - li * 0.05) + this.data.strokeThickness * 0.3,
          });
        });
      });
      return strokes;
    },

    startPlayback() {
      this.setData({ viewMode: 'teaching', isPlaying: true, showSealNow: false });
      if (this.data.progress >= 0.98) this.setData({ progress: 0 });
      if (this._timer) clearInterval(this._timer);
      const baseMs = 5600;
      const speed = this._speed || 0.5;
      let last = Date.now();
      this._timer = setInterval(() => {
        if (this._stopped) return clearInterval(this._timer);
        if (!this.data.isPlaying) return;
        const now = Date.now();
        const delta = now - last;
        last = now;
        let p = this.data.progress + (delta * speed) / baseMs;
        if (p >= 1) {
          p = 1;
          this.setData({ isPlaying: false, showSealNow: true, progress: 1 });
          clearInterval(this._timer);
        } else {
          this.setData({ progress: p });
        }
        this.drawTeaching();
      }, 40);
    },

    tapPlayBtn() {
      if (!this.data.tutorialUnlocked && !this.data.isVip) {
        this.triggerEvent('tutorialunlock');
        return;
      }
      this.startPlayback();
    },

    backToMasterpiece() {
      if (this._timer) clearInterval(this._timer);
      this.setData({ viewMode: 'masterpiece', isPlaying: false, progress: 1, showSealNow: true });
      this.drawMasterpiece();
    },

    // 供父页面控制
    setSpeed(v) {
      this._speed = v;
    },
    playFromApi(speed) {
      if (speed) this._speed = speed;
      this.startPlayback();
    },
    pauseFromApi() {
      this.setData({ isPlaying: false });
    },
    scrubTo(progress) {
      this.setData({ viewMode: 'teaching', isPlaying: false, progress, showSealNow: progress >= 0.995 });
      this.drawTeaching();
    },
    backFromApi() {
      this.backToMasterpiece();
    },

    onUnlock() {
      this.triggerEvent('unlock');
    },
  },
});
