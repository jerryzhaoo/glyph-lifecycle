// ==================== 艺术签渲染器 ====================
//
// 目标：**跨字体、跨名字，视觉大小高度完全统一**
//
// 关键认知（前几版都栽在这里）：
//   1. 中文字体各有不同的「墨迹占 em 框比例」。
//      例如鸿雷拙书简体的字很满（约 0.95 em），柳尖毛草的字很瘦（约 0.72 em）。
//      用同一个字号渲染，视觉高度就差 30% —— 这就是用户看到的「大小不一样」。
//   2. 如果按「每个字各自的墨迹高度」归一化（上一版做法），
//      笔画少的字（一、二、十）会被拉伸到撑满，完全变形。
//
// 正确做法：**按字体归一**
//   a. 用参考字「国」测出该字体的标准墨迹比例 refInk（每款字体测一次）
//   b. 字号按「宽度装得下」来定 → 保证不溢出
//   c. 用 scaleY 动态补偿：d = targetH / (size × refInk)
//      让所有字体的最终墨迹高度都等于 targetH
//   d. 所有字共用一条基线
//
// 这样：字体宽的字号小但被纵向拉高，字体窄的字号大但被纵向压扁，
// 最终视觉高度一致。

const { STYLES, FONT_FAMILIES } = require('./signatureStyles');
const { fontByFamily } = require('./fontLoader');

const W = 340;
const H = 165;

// 笔锋粗细（1~5）→ 描边宽度占字号的比例
// 用 strokeText 沿字形轮廓描边来实现「笔画变粗」，这是矢量字体唯一可行的加粗方式。
//
// 比例必须很克制：汉字笔画密集，描边过大会让笔画彼此粘连成一团黑块。
// 实测 130px 字号下：
//   0.008 → 1.0px 描边（轻微，明显可辨）
//   0.018 → 2.3px 描边（已接近粘连）
//   0.030 → 3.9px 描边（糊成黑块，不可读）
// 因此最大值控制在 0.018。
const THICKNESS_STROKE_RATIO = {
  1: 0,       // 瘦金纤细：不加粗，保持字体原始笔画
  2: 0.004,   // 清秀挺拔：约 0.5px
  3: 0.008,   // 骨肉停匀：约 1.0px
  4: 0.013,   // 丰润饱满：约 1.7px
  5: 0.018,   // 重墨苍劲：约 2.3px（再大就粘连了）
};

// 墨影强度随粗细增强，让重墨更有分量感
const THICKNESS_SHADOW_BLUR = {
  1: 2.0,
  2: 2.5,
  3: 3.0,
  4: 3.5,
  5: 4.0,
};

// 用于测量字体标准墨迹比例的参考字（笔画饱满、结构方正，最接近中文字体的设计基准）
const REF_CHARS = ['国', '田', '日'];

// 画一条两端渐细的笔画（保留接口，当前未使用）
function paintTaperedLine(ctx, pts, baseWidth) {
  if (!pts || pts.length < 2) return;
  const n = pts.length - 1;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    let w;
    if (t < 0.12) w = baseWidth * (0.35 + (t / 0.12) * 0.65);
    else if (t < 0.72) w = baseWidth * (1 - (t - 0.12) * 0.25);
    else w = baseWidth * 0.85 * (1 - (t - 0.72) / 0.28 * 0.9);
    ctx.beginPath();
    ctx.lineWidth = Math.max(0.4, w);
    ctx.lineCap = 'round';
    ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
    ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }
}

// 测量一个字的墨迹尺寸（相对字号归一化）
// 返回 { w, h }，w/h 都是「除以字号」的比值
function measureGlyph(ctx, ch, family, probeSize) {
  ctx.save();
  ctx.font = fontByFamily(probeSize, family);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const m = ctx.measureText(ch);
  const w = (m && typeof m.width === 'number' && m.width > 0) ? m.width / probeSize : 1.0;

  let ascent = m ? m.actualBoundingBoxAscent : undefined;
  let descent = m ? m.actualBoundingBoxDescent : undefined;

  // 有些环境不提供 actualBoundingBox*，用 em 框典型值兜底
  const hasAsc = typeof ascent === 'number' && !isNaN(ascent) && ascent > 0;
  const hasDesc = typeof descent === 'number' && !isNaN(descent) && descent >= 0;

  let h;
  if (hasAsc && hasDesc) {
    h = (ascent + descent) / probeSize;
  } else {
    h = 0.88; // 中文字形典型墨迹高约占 88% em
  }

  ctx.restore();
  return { w: w, h: h, measured: hasAsc && hasDesc };
}

// 测量某款字体的标准墨迹比例（用参考字平均，避免单字偶然性）
function measureFontInkRatio(ctx, family, probeSize) {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < REF_CHARS.length; i++) {
    const g = measureGlyph(ctx, REF_CHARS[i], family, probeSize);
    if (g.measured) {
      sum += g.h;
      count++;
    }
  }
  if (count === 0) return 0.88; // 全部测量失败 → 用典型值
  return sum / count;
}

// 主渲染
// opts: { styleId, ink, thickness, fontOverride }
function renderSignature(ctx, chars, mediansMap, opts) {
  const o = opts || {};
  const styleId = o.styleId || 'zhimangxing';
  const cfg = STYLES[styleId] || STYLES[zhimangxing];
  const ink = o.ink || '#191716';
  // 笔锋粗细 1~5（页面滑块传入）；缺省按 1 级最细处理
  const thickness = Math.min(5, Math.max(1, Number(o.thickness) || 1));
  const useFamily = o.fontOverride || cfg.family;
  const total = chars.length;
  if (!total) return { placements: [], hasSwash: false, styleId: styleId };

  const padX = 18;
  const padY = 12;
  const usableW = W - padX * 2;
  const usableH = H - padY * 2;

  const PROBE = 200;
  const slantRad = ((cfg.slant || 0) * Math.PI) / 180;
  const shearAbs = Math.abs(Math.tan(slantRad));

  // ---------- 1. 该字体的标准墨迹比例 ----------
  const refInk = measureFontInkRatio(ctx, useFamily, PROBE);

  // ---------- 2. 逐字宽度 ----------
  const wRatios = [];
  for (let i = 0; i < total; i++) {
    const g = measureGlyph(ctx, chars[i], useFamily, PROBE);
    wRatios.push(g.w);
  }

  // ---------- 3. 目标字高（统一） ----------
  const targetH = usableH * 0.94;

  // ---------- 4. 由宽度约束定字号 ----------
  // 总宽 = Σ(字宽比 × scaleX × size) + 倾斜投影 + 字距
  // 倾斜投影 ≈ 字高 × |tan(倾斜)| = targetH × shearAbs（每字）
  const shearTotal = total * targetH * shearAbs;
  let sumWUnits = 0;
  for (let i = 0; i < total; i++) {
    sumWUnits += wRatios[i] * (cfg.scaleX || 1);
  }
  // 字距按平均字宽比例（gap 为负会缩小总宽）
  const gapFactor = (cfg.gap || 0) * (sumWUnits / total) * (total - 1);

  const widthForChars = usableW - shearTotal;
  let size = widthForChars / Math.max(sumWUnits + gapFactor, 0.1);

  // ---------- 5. 由高度补偿反推纵压系数 dY ----------
  // 视觉字高 = size × refInk × dY  ==  targetH
  //   → dY = targetH / (size × refInk)
  //
  // dY 是「高度补偿系数」：字体墨迹瘦（如柳尖毛草 0.72）就拉高，
  // 字体墨迹满（如鸿雷拙书 0.96）就压扁，让所有字体视觉高度一致。
  // 这里**不设硬上限**（之前写死 2.2 导致长名字补偿不足，字体间差 25%），
  // 最终由「画布可用高度」兜底（见第 7 步之后）。
  let dY = targetH / Math.max(size * refInk, 0.1);

  // 若高度补偿被夹住导致字变小，按比例补偿字号
  // （保证视觉高度尽量接近 targetH）
  const visualH = size * refInk * dY;
  if (visualH < targetH) {
    const k = targetH / visualH;
    // 字号变大后宽度会超，因此只补一部分，优先保证不溢出
    const maxK = usableW / (size * (sumWUnits + gapFactor) + shearTotal);
    size *= Math.min(k, Math.max(maxK, 1));
  }

  // ---------- 6. 逐字宽度与总宽 ----------
  const charW = [];
  let totalW = 0;
  for (let i = 0; i < total; i++) {
    const w = size * wRatios[i] * (cfg.scaleX || 1) + size * refInk * dY * shearAbs;
    charW.push(w);
    totalW += w;
  }
  const avgW = totalW / total;
  const gapPx = (cfg.gap || 0) * avgW;
  totalW += gapPx * (total - 1);

  // ---------- 7. 超宽则缩小字号，并同步放大 dY 保持视觉高度 ----------
  if (totalW > usableW) {
    const k = usableW / totalW;
    size *= k;
    for (let i = 0; i < total; i++) charW[i] *= k;
    totalW *= k;
    dY = dY / k;
  }

  // ---------- 7b. dY 上限：兼顾「高度统一」与「字形不变形」 ----------
  // 实测数据（3 字横排、340×165 画布）：
  //   芝麻行    dY 需要 1.40
  //   柳尖毛草  dY 需要 1.50
  //   演示夏行楷 dY 需要 2.00（字体墨迹只有 0.79，很瘦）
  //
  // 完全按差值补偿（A 方案）会让演示夏行楷拉到 2.0，字形明显瘦长失真；
  // 完全限死 1.35（B 方案）字形最自然，但演示夏行楷只有 90px，比另两款矮 40%。
  //
  // 取 1.55 折中：前两款完全统一（1.40/1.50 都在限内），
  // 演示夏行楷略矮但字形仍可接受。这是「统一」与「自然」的平衡点。
  const DY_CAP = 1.55;
  if (dY > DY_CAP) dY = DY_CAP;
  if (dY < 0.35) dY = 0.35;

  // ---------- 8. 统一基线排布 ----------
  const startX = padX + (usableW - totalW) / 2;
  const finalVisualH = size * refInk * dY;
  // 让墨迹垂直居中：基线在中心下方半个字高处
  const baselineY = H / 2 + finalVisualH / 2;

  const placements = [];
  let cursor = startX;
  for (let i = 0; i < total; i++) {
    placements.push({
      ch: chars[i],
      x: cursor + charW[i] / 2,
      baselineY: baselineY,
      size: size,
      d: dY,
    });
    cursor += charW[i] + gapPx;
  }

  // ---------- 9. 绘制 ----------
  //
  // 笔锋粗细（thickness 1~5）：字体是矢量字形，无法直接改笔画粗细，
  // 用 strokeText 沿字形轮廓描边来加粗 —— 描边宽度按字号比例，
  // 这样粗细调节在不同字号下视觉一致。
  //
  // 注意：描边是在填充之前画的，且用同一颜色，视觉上等同于笔画变粗。
  const strokeRatio = THICKNESS_STROKE_RATIO[thickness] || 0;
  const shadowBlur = THICKNESS_SHADOW_BLUR[thickness] || 2.5;

  ctx.save();
  try {
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    for (let i = 0; i < total; i++) {
      const p = placements[i];
      ctx.save();
      try {
        ctx.translate(p.x, p.baselineY);
        // 横拉 + 统一倾斜 + 高度补偿
        ctx.transform(cfg.scaleX || 1, 0, Math.tan(slantRad), p.d, 0, 0);
        ctx.font = fontByFamily(Math.round(p.size), useFamily);

        ctx.shadowColor = 'rgba(50,36,20,.16)';
        ctx.shadowBlur = shadowBlur;
        ctx.shadowOffsetY = 1.2;

        // 先描边加粗（描边会让字形外扩）
        if (strokeRatio > 0) {
          ctx.lineWidth = p.size * strokeRatio;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.strokeText(p.ch, 0, 0);
        }
        // 再填充保证内部实心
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

  return {
    placements: placements,
    hasSwash: false,
    styleId: styleId,
    refInk: refInk,
    size: size,
    dY: dY,
    visualH: finalVisualH,
  };
}

module.exports = {
  renderSignature,
  paintTaperedLine,
  measureGlyph,
  measureFontInkRatio,
  STYLES,
  FONT_FAMILIES,
  W,
  H,
};
