// ==================== 艺术签渲染器 ====================
//
// 设计原则（重写版）：
//   1. **统一高度**：逐字实测真实墨迹包围盒（metrics 的 actualBoundingBox*），
//      按「目标字高」反推每个字的字号，让所有字视觉高度一致。
//      不再依赖 perChar 猜测系数 —— 那是之前「大小离谱」的根源。
//   2. **统一基线**：所有字共用同一条水平基线，不再逐字上下起伏（rise=0）。
//   3. **统一倾斜**：全局统一倾斜角，不做逐字差异。
//   4. **只保留横拉纵压**：这是签名感的核心，且作用于整体而非单字。
//   5. 无甩尾（需要字体自带收笔延伸，后处理画线太假）。
//
// 关键 API：
//   ctx.measureText(ch).actualBoundingBoxAscent / Descent
//   —— 返回字形真实墨迹相对基线的上下延展，比 em 框准确得多。

const { STYLES, FONT_FAMILIES } = require('./signatureStyles');
const { fontByFamily } = require('./fontLoader');

const W = 340;
const H = 165;

// 画一条两端渐细的笔画（保留给将来可能的装饰，当前未使用）
function paintTaperedLine(ctx, pts, baseWidth) {
  if (!pts || pts.length < 2) return;
  const n = pts.length - 1;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    // 起笔细、中段粗、收笔尖
    let w;
    if (t < 0.12) w = baseWidth * (0.35 + (t / 0.12) * 0.65);
    else if (t < 0.72) w = baseWidth * (1 - (t - 0.12) * 0.25);
    else w = baseWidth * 0.85 * (1 - (t - 0.72) / 0.28 * 0.9);
    w = Math.max(0.4, w);

    ctx.beginPath();
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
    ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }
}

// 测量某个字在指定字号下的真实墨迹包围盒（相对绘制原点、baseline 为 0）
// 返回 { w, h, top, bottom }，均以字号为单位归一化
function measureGlyph(ctx, ch, family, probeSize) {
  ctx.save();
  ctx.font = fontByFamily(probeSize, family);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const m = ctx.measureText(ch);
  const w = m.width;

  // 真实墨迹上下延展（优先用 actualBoundingBox，退化时用 em 框估算）
  let ascent = m.actualBoundingBoxAscent;
  let descent = m.actualBoundingBoxDescent;

  if (typeof ascent !== 'number' || isNaN(ascent) || ascent <= 0) {
    ascent = probeSize * 0.88;
  }
  if (typeof descent !== 'number' || isNaN(descent) || descent < 0) {
    descent = probeSize * 0.12;
  }

  ctx.restore();

  const h = ascent + descent;
  return {
    ratioW: w / probeSize,   // 宽度 / 字号
    ratioH: h / probeSize,   // 墨迹高度 / 字号
    ascentRatio: ascent / probeSize,
    descentRatio: descent / probeSize,
  };
}

// 主渲染
// opts: { styleId, ink, thickness, fontOverride, align }
function renderSignature(ctx, chars, mediansMap, opts) {
  const o = opts || {};
  const styleId = o.styleId || 'zhimangxing';
  const cfg = STYLES[styleId] || STYLES[zhimangxing];
  const ink = o.ink || '#191716';
  const thickness = o.thickness || 1;
  const useFamily = o.fontOverride || cfg.family;
  const total = chars.length;
  if (!total) return { placements: [], hasSwash: false, styleId: styleId };

  const padX = 16;
  const padY = 12;
  const usableW = W - padX * 2;
  const usableH = H - padY * 2;

  // ---------- 1. 逐字实测墨迹尺寸 ----------
  const PROBE = 200;
  const metrics = chars.map(function (ch) {
    return measureGlyph(ctx, ch, useFamily, PROBE);
  });

  // ---------- 2. 目标字高（统一） ----------
  // 所有字最终墨迹高度一致 = targetH
  // 受画布高度约束，并留出倾斜带来的额外竖直空间需求
  const slantRad = (cfg.slant * Math.PI) / 180;
  const shearAbs = Math.abs(Math.tan(slantRad));
  // 倾斜会让字高在竖直方向不变，但宽度增加；这里只需控制高度
  let targetH = usableH;

  // ---------- 3. 由目标高度反推每字字号 ----------
  // size_i = targetH / ratioH_i  → 每个字墨迹高度都等于 targetH
  const sizes = metrics.map(function (m) {
    return targetH / Math.max(m.ratioH, 0.1);
  });

  // ---------- 4. 计算总宽（含横拉纵压与倾斜投影） ----------
  // 横向：字宽 × scaleX + 字高 × tan(倾斜)
  const charW = metrics.map(function (m, i) {
    const s = sizes[i];
    return s * m.ratioW * cfg.scaleX + s * m.ratioH * shearAbs;
  });

  let totalW = charW.reduce(function (a, b) { return a + b; }, 0);
  // 字距按平均字宽的比例
  const avgW = totalW / total;
  const gapPx = cfg.gap * avgW;
  totalW += gapPx * (total - 1);

  // ---------- 5. 若超宽，等比缩小 ----------
  if (totalW > usableW) {
    const k = usableW / totalW;
    for (let i = 0; i < total; i++) {
      sizes[i] *= k;
      charW[i] *= k;
    }
    totalW *= k;
    targetH *= k;
  }

  // ---------- 6. 统一基线排布 ----------
  // 所有字共用一条基线，中心对齐画布
  const startX = padX + (usableW - totalW) / 2;
  const baselineY = H / 2 + (targetH * cfg.scaleY) / 2;

  const placements = [];
  let cursor = startX;
  for (let i = 0; i < total; i++) {
    placements.push({
      ch: chars[i],
      x: cursor + charW[i] / 2,          // 字的视觉中心 X
      baselineY: baselineY,               // 统一基线
      size: sizes[i],
      matrix: {
        a: cfg.scaleX,
        d: cfg.scaleY,
        c: Math.tan(slantRad),
      },
    });
    cursor += charW[i] + gapPx;
  }

  // ---------- 7. 绘制 ----------
  ctx.save();
  try {
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    for (let i = 0; i < total; i++) {
      const p = placements[i];
      ctx.save();
      try {
        // 平移到该字中心（水平居中）与统一基线
        ctx.translate(p.x, p.baselineY);
        // 应用横拉纵压 + 统一倾斜
        ctx.transform(p.matrix.a, 0, p.matrix.c, p.matrix.d, 0, 0);

        ctx.font = fontByFamily(Math.round(p.size), useFamily);

        // 轻微墨影，增加宣纸质感
        ctx.shadowColor = 'rgba(50,36,20,.18)';
        ctx.shadowBlur = 2.5;
        ctx.shadowOffsetY = 1.2;
        ctx.fillText(p.ch, 0, 0);
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      } finally {
        ctx.restore();
      }
    }
  } finally {
    ctx.restore();
  }

  return { placements: placements, hasSwash: false, styleId: styleId };
}

module.exports = {
  renderSignature,
  paintTaperedLine,
  measureGlyph,
  STYLES,
  FONT_FAMILIES,
  W,
  H,
};
