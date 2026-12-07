// ==================== 艺术签渲染器（按流派配方驱动） ====================
//
// 核心变化：不再「一套连笔改参数」，而是每个流派按自己的配方决定：
//   - 连不连笔（none / thread 细游丝 / bridge 短连 / merge 笔画相咬）
//   - 怎么收尾（blade 剑锋 / flick 挑锋 / return 回锋 / loop 龙尾 / hook 银钩 / none）
//   - 有没有底部与首尾装饰（竹叶 / 远山 / 双翼 / 双轨 / 飞白）
//   - 有没有点缀（寒梅）
//
// 字形始终来自书法字体（保证好看），笔顺数据只用来算连笔和收锋的精确位置。

const { W, H } = require('./cursiveEngine');
const {
  controlsToPoints,
  mapMedians,
  buildBridge,
  buildTerminalCurve,
} = require('./cursiveEngine');
const { STYLE_RECIPES } = require('./signatureRecipes');
const { drawDecoration, drawPlum } = require('./signatureDecoration');

// 画笔：变宽毛笔
// mode: 'body' 普通笔画 | 'bridge' 连笔 | 'thread' 游丝 | 'terminal' 收锋渐细
function paintStroke(ctx, pts, baseW, mode) {
  if (!pts || pts.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const n = pts.length - 1;

  for (let i = 1; i <= n; i++) {
    const t = i / n;
    let w;
    if (mode === 'terminal') {
      w = baseW * Math.max(0.05, Math.pow(1 - t, 1.5));
    } else if (mode === 'thread') {
      // 游丝：细，两端收细
      w = baseW * (0.45 + 0.55 * Math.sin(Math.PI * t));
    } else if (mode === 'bridge') {
      w = baseW * (0.75 + 0.25 * Math.sin(Math.PI * t));
    } else {
      w = baseW;
    }
    ctx.lineWidth = Math.max(0.35, w);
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
function renderSignature(ctx, chars, mediansMap, fontOfChar, opts) {
  const o = opts || {};
  const styleId = o.styleId || 'xingkai';
  const recipe = STYLE_RECIPES[styleId] || STYLE_RECIPES.xingkai;
  const ink = o.ink || '#191716';
  const thickness = o.thickness || 1;
  const total = chars.length;

  const padX = 16;
  const usableW = W - padX * 2;

  // ---------- 1. 排布 ----------
  const sizeMul = [];
  for (let i = 0; i < total; i++) {
    sizeMul.push(recipe.sizes[Math.min(i, recipe.sizes.length - 1)] || 1);
  }

  const probe = 100;
  const widthRatios = chars.map((ch) => {
    ctx.save();
    ctx.font = fontOfChar(ch, probe);
    const w = ctx.measureText(ch).width / probe;
    ctx.restore();
    return w > 0 ? w : 0.9;
  });

  const rotInflate = recipe.rotations.map((deg) => {
    const r = (Math.abs(deg) * Math.PI) / 180;
    return Math.cos(r) + Math.sin(r);
  });

  let denom = 0;
  for (let i = 0; i < total; i++) {
    const infl = rotInflate[Math.min(i, rotInflate.length - 1)] || 1;
    denom += sizeMul[i] * widthRatios[i] * infl;
  }
  denom += recipe.gapRatio * (total - 1);
  if (denom <= 0) denom = 1;

  const baseSize = Math.min(usableW / denom, H * recipe.fontRatio);

  const sizes = sizeMul.map((m) => baseSize * m);
  const widths = sizes.map((sz, i) => sz * widthRatios[i]);
  const gapPx = baseSize * recipe.gapRatio;
  const totalW = widths.reduce((a, b) => a + b, 0) + gapPx * (total - 1);

  const placements = [];
  let cursor = padX + (usableW - totalW) / 2;
  for (let i = 0; i < total; i++) {
    placements.push({
      ch: chars[i],
      cx: cursor + widths[i] / 2,
      cy: H / 2 + (recipe.lifts[Math.min(i, recipe.lifts.length - 1)] || 0),
      size: sizes[i],
      width: widths[i],
      rot: recipe.rotations[Math.min(i, recipe.rotations.length - 1)] || 0,
    });
    cursor += widths[i] + gapPx;
  }

  // ---------- 2. 笔顺锚点 ----------
  const anchors = placements.map((p) => {
    const med = mediansMap[p.ch];
    if (!med || !med.length) return null;
    return mapMedians(med, p.cx, p.cy, p.size, recipe.slant, p.rot);
  });

  // 画布布局（供装饰使用）
  const layout = {
    x0: placements[0].cx - placements[0].width * 0.45,
    x1: placements[total - 1].cx + placements[total - 1].width * 0.45,
    yTop: H * 0.16,
    yBottom: H * 0.86,
  };

  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;

  // ---------- 3. 底部/首尾装饰（垫在最下层） ----------
  if (recipe.decoration) {
    drawDecoration(
      ctx,
      recipe.decoration.type,
      layout,
      baseSize * (recipe.decoration.width || 0.03),
      ink,
      4321
    );
  }

  // ---------- 4. 连笔（按配方类型） ----------
  const lig = recipe.ligature || { type: 'none' };
  let bridgeCount = 0;
  if (lig.type && lig.type !== 'none') {
    const ligW = baseSize * (lig.width || 0.03);
    const paintMode = lig.type === 'thread' ? 'thread' : lig.type === 'bridge' ? 'bridge' : 'body';

    for (let i = 0; i < total - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      if (!a || !b) continue;
      const ctrl = buildBridge(a.exit, b.entry, lig.shape || 'arc', 1);
      const pts = controlsToPoints(ctrl, 28);
      paintStroke(ctx, pts, ligW, paintMode);
      bridgeCount++;
    }
  }

  // ---------- 5. 收尾（按配方类型） ----------
  let hasEnding = false;
  const ending = recipe.ending || { type: 'none' };
  if (ending.type && ending.type !== 'none') {
    const lastA = anchors[total - 1];
    if (lastA) {
      const lastStroke = lastA.strokes[lastA.strokes.length - 1];
      let ctrl = null;
      const lenPx = sizes[total - 1] * (ending.len || 0.2);
      const endW = baseSize * (ending.width || 0.05);

      if (ending.type === 'hook') {
        // 鹤膝银钩：先顿再长掠
        ctrl = buildHookedEnd(lastStroke, lenPx);
      } else if (ending.type === 'loop') {
        // 龙尾回环：椭圆回环，可绕多圈
        ctrl = buildLoopEnd(lastStroke, lenPx, ending.turns || 1);
      } else {
        ctrl = buildTerminalCurve(lastStroke, ending.type, lenPx);
      }

      if (ctrl) {
        paintStroke(ctx, controlsToPoints(ctrl, 26), endW, 'terminal');
        hasEnding = true;
      }
    }
  }

  // ---------- 6. 点缀（寒梅 / 飞白点） ----------
  if (recipe.accents) {
    const acc = recipe.accents;
    if (acc.type === 'plum') {
      const lastP = placements[total - 1];
      drawPlum(ctx, lastP.cx + lastP.width * 0.35, H * 0.30, baseSize * 0.045, acc.count || 3);
    }
    // 飞白点在装饰层已处理（decoration.type === 'feibai'）
  }

  // ---------- 7. 画字（盖在最上层） ----------
  ctx.save();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  placements.forEach((p) => {
    ctx.save();
    ctx.translate(p.cx, p.cy);
    const rad = (p.rot * Math.PI) / 180;
    ctx.rotate(rad);
    ctx.transform(1, 0, Math.tan(((recipe.slant || 0) * Math.PI) / 180), 1, 0, 0);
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

  return { placements, anchors, bridgeCount, hasEnding, styleId };
}

// 鹤膝银钩：末笔收尾处先顿一下再锐利掠出（瘦金体特征）
function buildHookedEnd(lastStrokePts, lenPx) {
  const n = lastStrokePts.length;
  if (n < 2) return null;
  const end = lastStrokePts[n - 1];
  const prev = lastStrokePts[Math.max(0, n - 3)] || lastStrokePts[n - 2];
  const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
  const perp = ang + Math.PI / 2;
  // 顿笔点：稍微往垂直方向压一下
  const kneeX = end.x + Math.cos(perp) * lenPx * 0.10;
  const kneeY = end.y + Math.sin(perp) * lenPx * 0.10;
  // 掠出
  return [
    end,
    { x: kneeX, y: kneeY },
    {
      x: kneeX + Math.cos(ang) * lenPx * 0.75,
      y: kneeY + Math.sin(ang) * lenPx * 0.75,
    },
  ];
}

// 龙尾回环：螺旋形收尾（御玺一笔签标志性）
// 关键：必须是**开放式螺旋**，不能是闭合椭圆——闭合会被描成空心圈
function buildLoopEnd(lastStrokePts, lenPx, turns) {
  const n = lastStrokePts.length;
  if (n < 2) return null;
  const end = lastStrokePts[n - 1];
  const prev = lastStrokePts[Math.max(0, n - 3)] || lastStrokePts[n - 2];
  const ang = Math.atan2(end.y - prev.y, end.x - prev.x);

  const t = Math.max(1, turns || 1);
  const rx = lenPx * 1.0;
  const ry = lenPx * 0.62;
  const steps = 34;
  const sweep = Math.PI * 1.55 * t; // 约 280°×圈数，留缺口成为开放的尾巴

  const pts = [end];
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const a = ang + sweep * u;
    // 半径先增后收，形成螺旋尾巴（不是等半径圆）
    const grow = Math.sin(Math.PI * Math.min(u * 1.35, 1)) * 0.55 + 0.45;
    const shrink = 1 - Math.pow(u, 2.2) * 0.55;
    pts.push({
      x: end.x + Math.cos(a) * rx * grow * shrink,
      y: end.y + Math.sin(a) * ry * grow * shrink,
    });
  }
  // 尾巴末端向外甩出一点，避免收得太突然
  const last = pts[pts.length - 1];
  const tailA = ang + sweep;
  pts.push({
    x: last.x + Math.cos(tailA + 0.9) * lenPx * 0.35,
    y: last.y + Math.sin(tailA + 0.9) * lenPx * 0.35,
  });
  return pts;
}

module.exports = {
  renderSignature,
  paintStroke,
  buildHookedEnd,
  buildLoopEnd,
  W,
  H,
};
