// ==================== 签名式艺术签渲染器 ====================
//
// 核心：用艺术字体 + 签名式几何变换（横拉纵压 / 倾斜 / 负字距 / 上扬 / 甩尾）
// 每个流派有独立参数（signatureStyles.js），做出不同的签名风格
//
// 为什么这样能像艺术签：
//   普通排版 = 字并排 + 等宽 + 不倾斜 → 看起来是「写字」
//   签名排版 = 字压扁拉宽 + 大幅倾斜 + 互相重叠 + 整体上扬 + 长甩尾 → 看起来是「签名」
//
// Canvas 2D 的 ctx.transform 支持完整 6 参数矩阵，所以非等比缩放和斜切都能做。

const { STYLES, FONT_FAMILIES } = require('./signatureStyles');
const { fontByFamily } = require('./fontLoader');

const W = 340;
const H = 165;

// 绘制变宽笔画（甩尾用）：起笔粗 → 收笔尖
function paintTaperedLine(ctx, pts, baseW) {
  if (!pts || pts.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const n = pts.length - 1;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    // 前 10% 快速加粗，之后缓慢收细
    let w;
    if (t < 0.1) {
      w = baseW * (0.35 + (t / 0.1) * 0.65);
    } else if (t < 0.75) {
      w = baseW * (1 - (t - 0.1) * 0.3);
    } else {
      w = baseW * (0.8 * (1 - (t - 0.75) / 0.25 * 0.92));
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
// opts: { styleId, ink, thickness, fontOverride }
//   fontOverride: 指定字体族（来自字体选择器），为空则用流派的默认字体
function renderSignature(ctx, chars, mediansMap, opts) {
  const o = opts || {};
  const styleId = o.styleId || 'yibi';
  const cfg = STYLES[styleId] || STYLES.yibi;
  const ink = o.ink || '#191716';
  const thickness = o.thickness || 1;
  // 字体：优先用选择器覆盖的字体，否则用流派默认
  const useFamily = o.fontOverride || cfg.family;
  const total = chars.length;

  const padX = 18;
  const usableW = W - padX * 2;

  // ---------- 1. 基准字号 ----------
  // 每字最终宽度 ≈ size * 0.9(字体墨迹比) * scaleX
  // 总宽 = Σ(size*perChar*0.9*scaleX) + gap*(n-1)，要求 ≤ usableW
  const CHAR_INK_RATIO = 0.90;
  let sumUnits = 0;
  for (let i = 0; i < total; i++) {
    sumUnits += (cfg.perChar[Math.min(i, cfg.perChar.length - 1)] || 1) * CHAR_INK_RATIO * cfg.scaleX;
  }
  // 负 gap 会减小总宽，按平均字宽估算
  const avgUnit = sumUnits / total;
  sumUnits += cfg.gap * avgUnit * (total - 1);

  let baseSize = usableW / Math.max(sumUnits, 0.1);
  // 同时受高度约束：字高 = size * scaleY * (墨迹高度比≈1.0)
  const byHeight = (H * 0.94) / Math.max(cfg.scaleY, 0.1) / 1.05;
  baseSize = Math.min(baseSize, byHeight, H * cfg.sizeRatio);

  // ---------- 2. 逐字排布 ----------
  const sizes = [];
  for (let i = 0; i < total; i++) {
    sizes.push(baseSize * (cfg.perChar[Math.min(i, cfg.perChar.length - 1)] || 1));
  }
  const charW = sizes.map((s) => s * CHAR_INK_RATIO * cfg.scaleX);
  const gapPx = cfg.gap * (baseSize * CHAR_INK_RATIO * cfg.scaleX);
  const totalW = charW.reduce((a, b) => a + b, 0) + gapPx * (total - 1);

  // 垂直基准：签名整体偏下（横画在中下部）
  const baseY = H * 0.52;
  const placements = [];
  let cursor = padX + (usableW - totalW) / 2;
  for (let i = 0; i < total; i++) {
    // 逐字上升
    const rise = H * cfg.rise * i;
    placements.push({
      ch: chars[i],
      x: cursor + charW[i] / 2,
      y: baseY - rise,
      size: sizes[i],
      rot: 0,
    });
    cursor += charW[i] + gapPx;
  }

  // ---------- 3. 画字（应用签名式变换） ----------
  // 注意：transform 会累积到当前矩阵，每个字必须 save/restore 成对出现
  ctx.save();
  try {
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    placements.forEach((p) => {
      ctx.save();
      try {
        ctx.translate(p.x, p.y);
        // 签名式变换矩阵：先横拉纵压，再倾斜
        // transform(a, b, c, d, e, f):
        //   x' = a*x + c*y + e
        //   y' = b*x + d*y + f
        const a = cfg.scaleX;
        const d = cfg.scaleY;
        const cVal = Math.tan((cfg.slant * Math.PI) / 180); // 水平倾斜
        ctx.transform(a, 0, cVal, d, 0, 0);

        ctx.font = fontByFamily(Math.round(p.size), useFamily);
        // 墨影
        ctx.shadowColor = 'rgba(50,36,20,.22)';
        ctx.shadowBlur = 3;
        ctx.shadowOffsetY = 1.5;
        ctx.fillText(p.ch, 0, 0);
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      } finally {
        // 必须恢复：否则 transform 会累积到后续所有绘制
        ctx.restore();
      }
    });
  } finally {
    ctx.restore();
  }

  // ---------- 4. 甩尾（签名标志性长横） ----------
  let hasSwash = false;
  const sw = cfg.swash;
  if (sw && sw.len > 0.05 && placements.length) {
    const last = placements[total - 1];
    // 起点：末字右边缘、偏中下位置（模拟横画的收笔处）
    const lastW = charW[total - 1];
    const sx = last.x + lastW * 0.42;
    const sy = last.y + last.size * cfg.scaleY * 0.10;

    // 长度按字号缩放
    const len = baseSize * sw.len * 2.2;
    const lift = H * sw.lift;
    const steps = 48;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = sx + len * t;
      // 上扬 + S 弧（更自然）
      const py = sy - lift * Math.pow(t, 1.4) + Math.sin(Math.PI * t) * baseSize * sw.curve;
      pts.push({ x: px, y: py });
    }

    const swashW = baseSize * sw.width * (0.85 + thickness * 0.15);
    ctx.strokeStyle = ink;
    paintTaperedLine(ctx, pts, swashW);
    hasSwash = true;
  }

  return { placements, hasSwash, styleId };
}

module.exports = { renderSignature, paintTaperedLine, STYLES, FONT_FAMILIES, W, H };
