// ==================== C2 连笔渲染器 ====================
// 字形：书法字体（保证字形好看）
// 连笔：真实笔顺算出收笔/起笔位置，连笔段加粗到接近笔画粗细（视觉连成一体）

const {
  W,
  H,
  CURSIVE_SPECS,
  controlsToPoints,
  mapMedians,
  buildBridge,
  buildTerminalCurve,
} = require('./cursiveEngine');

// 变宽毛笔笔画绘制
// mode: 'bridge' 连笔（中段略粗，两端渐变接入） | 'terminal' 收锋（渐细到尖）
function paintStroke(ctx, pts, baseW, mode) {
  if (!pts || pts.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const n = pts.length - 1;

  for (let i = 1; i <= n; i++) {
    const t = i / n;
    let w;
    if (mode === 'terminal') {
      // 收锋：从粗到极细
      w = baseW * Math.max(0.06, Math.pow(1 - t, 1.6));
    } else if (mode === 'bridge') {
      // 连笔：两端稍细（提笔过渡），中段接近满宽
      const env = 0.72 + 0.28 * Math.sin(Math.PI * t);
      w = baseW * env;
    } else {
      // 普通笔画：起笔细→中段粗→收笔细
      const env = t < 0.3
        ? 0.55 + 0.45 * (t / 0.3)
        : 0.55 + 0.45 * Math.cos(((t - 0.3) / 0.7) * Math.PI * 0.65);
      w = baseW * Math.max(0.35, env);
    }
    ctx.lineWidth = Math.max(0.4, w);
    ctx.beginPath();
    ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
    ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }
}

// 主渲染
// chars: 字符数组
// mediansMap: { 字: medians }
// fontOfChar: (char, size) => fontString
// opts: { styleId, ink, thickness }
function renderCursive(ctx, chars, mediansMap, fontOfChar, opts) {
  const o = opts || {};
  const styleId = o.styleId || 'yibi';
  const spec = CURSIVE_SPECS[styleId] || CURSIVE_SPECS.xingkai;
  const ink = o.ink || '#191716';
  const thickness = o.thickness || 1;
  const total = chars.length;

  const padX = 14;
  const usableW = W - padX * 2;

  const sizeMul = [];
  for (let i = 0; i < total; i++) {
    sizeMul.push(spec.sizes[Math.min(i, spec.sizes.length - 1)] || 1);
  }

  // 1. 实测字宽（按试探字号）
  const probe = 100;
  const widthRatios = chars.map((ch) => {
    ctx.save();
    ctx.font = fontOfChar(ch, probe);
    const w = ctx.measureText(ch).width / probe;
    ctx.restore();
    return w > 0 ? w : 0.9;
  });

  // 旋转膨胀
  const rotInflate = spec.rotations.map((deg) => {
    const r = (Math.abs(deg) * Math.PI) / 180;
    return Math.cos(r) + Math.sin(r);
  });

  let denom = 0;
  for (let i = 0; i < total; i++) {
    const infl = rotInflate[Math.min(i, rotInflate.length - 1)] || 1;
    denom += sizeMul[i] * widthRatios[i] * infl;
  }
  denom += spec.gapRatio * (total - 1);
  if (denom <= 0) denom = 1;

  const baseSize = Math.min(usableW / denom, H * spec.fontRatio);

  // 2. 排布
  const sizes = sizeMul.map((m) => baseSize * m);
  const widths = sizes.map((sz, i) => sz * widthRatios[i]);
  const gapPx = baseSize * spec.gapRatio;
  const totalW = widths.reduce((a, b) => a + b, 0) + gapPx * (total - 1);

  const placements = [];
  let cursor = padX + (usableW - totalW) / 2;
  for (let i = 0; i < total; i++) {
    placements.push({
      ch: chars[i],
      cx: cursor + widths[i] / 2,
      cy: H / 2 + (spec.lifts[Math.min(i, spec.lifts.length - 1)] || 0),
      size: sizes[i],
      width: widths[i],
      rot: spec.rotations[Math.min(i, spec.rotations.length - 1)] || 0,
    });
    cursor += widths[i] + gapPx;
  }

  // 3. 先算每字的笔顺锚点（收笔点 / 起笔点）
  const anchors = placements.map((p) => {
    const med = mediansMap[p.ch];
    if (!med || !med.length) return null;
    return mapMedians(med, p.cx, p.cy, p.size, spec.slant, p.rot);
  });

  // 4. 连笔段先画（垫在字下面，避免盖住字形）
  const strokeW = baseSize * 0.068 * (0.85 + thickness * 0.15);
  const bridgeW = strokeW * spec.bridgeWidthRatio;

  if (spec.bridgeStrength > 0.05) {
    for (let i = 0; i < total - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      if (!a || !b) continue;
      const ctrl = buildBridge(a.exit, b.entry, spec.ligatureShape, spec.bridgeStrength);
      const pts = controlsToPoints(ctrl, 30);
      // 连笔宽度按 strength 插值：越强越接近笔画宽度
      const w = strokeW * spec.bridgeWidthRatio;
      paintStroke(ctx, pts, w, 'bridge');
    }
  }

  // 5. 收锋（也垫在字下，末端延伸出去）
  let hasTerminal = false;
  const lastAnchor = anchors[total - 1];
  if (lastAnchor && spec.terminal) {
    const lastStroke = lastAnchor.strokes[lastAnchor.strokes.length - 1];
    const ctrl = buildTerminalCurve(lastStroke, spec.terminal, sizes[total - 1] * spec.terminalLen);
    if (ctrl) {
      const pts = controlsToPoints(ctrl, 24);
      paintStroke(ctx, pts, strokeW * 1.15, 'terminal');
      hasTerminal = true;
    }
  }

  // 6. 画字（书法字体，盖在连笔之上）
  ctx.save();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  placements.forEach((p) => {
    ctx.save();
    ctx.translate(p.cx, p.cy);
    const rad = (p.rot * Math.PI) / 180;
    ctx.rotate(rad);
    ctx.transform(1, 0, Math.tan(((spec.slant || 0) * Math.PI) / 180), 1, 0, 0);
    ctx.font = fontOfChar(p.ch, Math.round(p.size));
    ctx.shadowColor = 'rgba(50,36,20,.28)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillText(p.ch, 0, 0);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.restore();
  });
  ctx.restore();

  return { placements, anchors, bridgeCount: Math.max(0, total - 1), hasTerminal };
}

module.exports = {
  CURSIVE_SPECS,
  renderCursive,
  paintStroke,
  W,
  H,
};
