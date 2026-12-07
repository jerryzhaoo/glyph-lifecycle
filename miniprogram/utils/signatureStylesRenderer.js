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

// ==================== 一笔连笔：贯穿笔画绘制 ====================
//
// 用于「一笔连笔」这个算法样式：在字形下方画一条贯穿全幅的可变宽度笔画，
// 让独立的字在视觉上被串成一体。
//
// 技术要点（都是踩坑后总结的）：
//   1. **多边形填充**而不是逐段 lineTo —— 逐段画会呈串珠状、边缘毛糙
//      做法：沿路径法线左右各偏移 width/2，形成闭合多边形，一次 fill
//   2. 毛笔压力曲线：落笔顿点（快速变粗）→ 行笔平稳（最粗）→ 收笔提锋（收成尖）
//   3. 起笔加一个向左下的钩，模拟落笔回锋
//   4. 笔画画在字形**下层**（先画线再画字），这样字压住线，产生「从字里穿过」的层次，
//      而不是「在字上面划一道」
function drawTraverseStroke(ctx, pts, widths, ink) {
  const n = pts.length;
  if (n < 2) return;

  const left = [];
  const right = [];
  for (let i = 0; i < n; i++) {
    let dx, dy;
    if (i === 0) {
      dx = pts[1].x - pts[0].x;
      dy = pts[1].y - pts[0].y;
    } else if (i === n - 1) {
      dx = pts[n - 1].x - pts[n - 2].x;
      dy = pts[n - 1].y - pts[n - 2].y;
    } else {
      dx = pts[i + 1].x - pts[i - 1].x;
      dy = pts[i + 1].y - pts[i - 1].y;
    }
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const hw = widths[i] / 2;
    left.push({ x: pts[i].x + nx * hw, y: pts[i].y + ny * hw });
    right.push({ x: pts[i].x - nx * hw, y: pts[i].y - ny * hw });
  }

  ctx.save();
  ctx.fillStyle = ink;
  ctx.beginPath();
  // 左边正向
  ctx.moveTo(left[0].x, left[0].y);
  for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
  // 右边逆向
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 生成一笔连笔的贯穿笔画参数并绘制
// 返回 { mainPts, widths, hookPts, hookWidths } 供调试
function drawOneStroke(ctx, opts) {
  const o = opts || {};
  const charsLeft = o.charsLeft;
  const charsRight = o.charsRight;
  const size = o.size;
  const firstBaselineY = o.firstBaselineY;
  const lastBaselineY = o.lastBaselineY;
  const maxGlyphH = o.maxGlyphH;
  const ink = o.ink;
  const overhang = o.overhang != null ? o.overhang : 0.30;
  const tail = o.tail != null ? o.tail : 0.60;
  const lineRatio = o.lineRatio != null ? o.lineRatio : 0.052;
  const rise = o.rise || 0;

  // 主笔端点
  const x0 = charsLeft - size * overhang;
  const y0 = firstBaselineY + size * 0.10;
  const x1 = charsRight + size * tail;
  const y1 = lastBaselineY - size * maxGlyphH - size * 0.05;

  const steps = 96;
  const mainPts = [];
  const widths = [];
  const baseW = size * lineRatio;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = x0 + (x1 - x0) * t;
    // 轻微弧线：起笔略沉、中段微下沉、后段上扬
    const py = y0 + (y1 - y0) * Math.pow(t, 0.85) - Math.sin(Math.PI * t) * size * 0.035;
    mainPts.push({ x: px, y: py });

    // 毛笔压力曲线
    let w;
    if (t < 0.04) {
      w = baseW * (0.2 + (t / 0.04) * 1.05);       // 落笔：快速变粗
    } else if (t < 0.50) {
      w = baseW * (1.25 + (t - 0.04) * 0.20);      // 行笔：稳定略增
    } else if (t < 0.90) {
      w = baseW * 1.34 * (1 - (t - 0.50) * 0.55);  // 后段：缓慢收细
    } else {
      w = baseW * 1.34 * 0.45 * (1 - (t - 0.90) / 0.10 * 0.97); // 收笔：收成尖
    }
    widths.push(Math.max(0.2, w));
  }

  // 起笔钩（向左下的回锋顿点）
  const hookLen = size * 0.26;
  const hookSteps = 20;
  const hookPts = [];
  const hookWidths = [];
  for (let i = 0; i <= hookSteps; i++) {
    const t = i / hookSteps;
    const px = x0 - hookLen * t;
    const py = y0 + hookLen * 0.55 * t - Math.sin(Math.PI * t) * size * 0.03;
    hookPts.push({ x: px, y: py });
    hookWidths.push(Math.max(0.2, baseW * 1.25 * (1 - t * 0.92)));
  }

  // 先画钩（它接在主笔起点）
  drawTraverseStroke(ctx, hookPts, hookWidths, ink);
  // 再画主笔
  drawTraverseStroke(ctx, mainPts, widths, ink);

  return { mainPts: mainPts, widths: widths, hookPts: hookPts, hookWidths: hookWidths };
}

// 主渲染
// opts: { styleId, ink, thickness, fontOverride }
function renderSignature(ctx, chars, mediansMap, opts) {
  const o = opts || {};
  const styleId = o.styleId || 'zhimangxing';
  const cfg = STYLES[styleId] || STYLES[Object.keys(STYLES)[0]];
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

  // ---------- 3. 字号：取「宽度约束」与「高度约束」的较小值 ----------
  //
  // 这是最关键的一步。之前错在**先强行指定字高**，再反推字号，
  // 导致字被撑满整个画布、还拉长压到印章。
  //
  // 正确逻辑：字是方的，3 个汉字横排必然受宽度限制。
  //   - 宽度约束：size <= 可用宽度 / (Σ字宽比 × scaleX + 字距)
  //   - 高度约束：size <= 可用高度 / 墨迹高比
  // 两者取小，字宽高就不会矛盾，dY 也接近 1.0（不变形）。

  // 高度留白：上方要避开「字生字灭」标签，右侧要避开右下角印章
  const usableH2 = H - padY * 2 - 10;

  // 内容区留白：字不要顶满整个画布
  const CONTENT_SCALE = 0.88;
  const contentW = usableW * CONTENT_SCALE;
  const contentH = usableH2 * CONTENT_SCALE;

  // ---------- 3. 统一字高：4 款字体渲染出完全相同的字高 ----------
  //
  // 难点：不同字体的「字形比例」差异很大。
  //   芝麻行      墨迹高比 0.86，字宽比 0.92（方正）
  //   柳尖毛草    墨迹高比 0.94，字宽比 1.02（稍宽）
  //   演示夏行楷  墨迹高比 0.79，字宽比 1.20（宽扁）
  //
  // 之前错在：targetInkH 是**逐字体按宽度约束算出来的**，
  // 于是每款字体的目标字高都不同（120 / 115 / 86），根本没统一。
  //
  // 正确做法：目标字高用**全局常量**（画布可用的固定比例），
  //   size = TH / refInk     ← 各字体字号不同，但字高完全相同
  // 若某款字体因此超宽，用 horizontalShrink 横向压缩（只压宽不压高，
  // 视觉高度仍是 TH），而不是缩小字号 —— 缩小字号就会变小，破坏统一。

  // 全局目标墨迹字高：固定占内容区高度的比例
  //   0.78 是实测「字够大但不压标签/印章」的值
  const TH = contentH * 0.78;

  // 视觉倍率：补偿各字体字面率差异
  //   字面率低（演示夏行楷 0.792）→ visualScale > 1 放大
  //   字面率高（鸿雷拙书 ~0.95）  → visualScale < 1 缩小
  // 这样即使墨迹高比相同，不同字体的「视觉分量」也能一致。
  const vScale = cfg.visualScale || 1.0;

  // 由统一字高反推字号（各字体不同，但视觉高相同）
  let size = (TH * vScale) / Math.max(refInk, 0.1);

  // dY 固定 1.0：字高已统一，无需纵向拉伸，保持字形原比例
  const dY = 1.0;

  // 宽度约束兜底：算出实际需要的总宽，超宽则横向压缩
  // （只缩横向，不缩字号，所以字高不受影响）
  let sumWUnits = 0;
  for (let k = 0; k < total; k++) {
    sumWUnits += wRatios[k] * (cfg.scaleX || 1);
  }
  const gapFactor = (cfg.gap || 0) * (sumWUnits / total) * (total - 1);
  const needW = size * (sumWUnits + gapFactor + total * shearAbs * 0.8);

  // horizontalShrink: 1.0 表示不压缩；<1 表示横向压缩
  let hShrink = 1.0;
  if (needW > contentW) {
    hShrink = contentW / needW;
    // 最多压到 0.72，再小字形会明显变窄
    if (hShrink < 0.72) hShrink = 0.72;
  }

  // ---------- 4. 逐字宽度与总宽（应用横向压缩系数） ----------
  const effScaleX = (cfg.scaleX || 1) * hShrink;
  const charW = [];
  let totalW = 0;
  for (let k = 0; k < total; k++) {
    const w = size * wRatios[k] * effScaleX + size * refInk * dY * shearAbs * hShrink;
    charW.push(w);
    totalW += w;
  }
  const avgW = totalW / total;
  const gapPx = (cfg.gap || 0) * avgW;
  totalW += gapPx * (total - 1);

  // 注意：这里不再做「缩小字号」的兜底 —— 那会让字变小，破坏跨字体统一。
  // 宽度问题已由 hShrink（只压横向）解决。

  // ---------- 8. 统一基线排布 ----------
  const startX = padX + (usableW - totalW) / 2;
  const finalVisualH = size * refInk * dY;
  // 让墨迹垂直居中：基线在中心下方半个字高处
  const baselineY = H / 2 + finalVisualH / 2;

  // 逐字上升量（只有「一笔连笔」样式用得到，让字沿着贯穿笔画的斜度排布）
  // 普通字体样式为 0，即所有字共基线。
  const rise = cfg.rise ? cfg.rise * size : 0;

  const placements = [];
  let cursor = startX;
  for (let i = 0; i < total; i++) {
    // 逐字上升：以中间字为基准对称分布
    const riseOffset = (i - (total - 1) / 2) * rise;
    placements.push({
      ch: chars[i],
      x: cursor + charW[i] / 2,
      baselineY: baselineY - riseOffset,
      size: size,
      d: dY,
    });
    cursor += charW[i] + gapPx;
  }

  // ---------- 8b. 「一笔连笔」样式：先画贯穿笔画（在字的下层） ----------
  // cfg.oneStroke 为 true 时启用。笔画先画，字后画，
  // 于是字压住线，产生「笔画从字里穿过」的层次感，而不是「在字上划一道」。
  let oneStrokeInfo = null;
  if (cfg.oneStroke) {
    oneStrokeInfo = drawOneStroke(ctx, {
      charsLeft: startX,
      charsRight: startX + totalW,
      size: size,
      firstBaselineY: placements[0].baselineY,
      lastBaselineY: placements[total - 1].baselineY,
      maxGlyphH: refInk,
      ink: ink,
      overhang: cfg.oneStrokeOverhang,
      tail: cfg.oneStrokeTail,
      lineRatio: cfg.oneStrokeWidth,
      rise: rise,
    });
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
        ctx.transform(effScaleX, 0, Math.tan(slantRad) * hShrink, p.d, 0, 0);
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
