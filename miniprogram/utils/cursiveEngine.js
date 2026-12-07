// ==================== C2 草书连笔引擎 ====================
//
// 与 C1 的区别：
//   C1：字用字体画（完整字形），字间另画一条细牵丝 → 视觉上「连」但笔画是断的
//   C2：把前字末笔「延长」出去，一路画到后字首笔的起笔处再接下笔
//       → 这段延长就是连笔本身，笔迹是连续的
//
// 关键技术：
//   1. 用 medians（笔顺中线）作为「行笔轨迹」，不画字形，只画轨迹
//   2. 轨迹按字号缩放并做毛笔变宽绘制（起笔细→中段粗→收锋细）
//   3. 字间：末笔终点 → 下一字首笔起点，用平滑贝塞尔连接
//   4. 字内：同一字的相邻笔画之间也做「笔断意连」的轻提按，不完全断开
//
// 注意：medians 是字骨，单独画会像火柴棍。所以 C2 的正确做法是
//   **字形用字体，但把连笔段画粗到与笔画相当**，让视觉上连成一体。
//   这里提供两种模式：
//   - 'bridge'：字形用字体，连笔段加粗到接近笔画粗细（推荐，安全）
//   - 'skeleton'：全部用 medians 画（纯骨架，实验性）

const W = 340;
const H = 165;

// 各流派的草书连笔参数
const CURSIVE_SPECS = {
  yibi: {
    // 御玺一笔签：一字贯穿，大环收尾
    fontRatio: 0.60,
    sizes: [1.14, 0.98, 1.06, 1.00],
    lifts: [-2, 2, -1, 0],
    rotations: [-6, -5, -6, -5],
    slant: -11,
    gapRatio: 0.0, // 草书字距紧凑
    // 连笔强度：0=不连，1=完全合并
    bridgeStrength: 0.95,
    bridgeWidthRatio: 0.85, // 连笔段宽度 / 正常笔画宽度
    ligatureShape: 'arc',
    terminal: 'loop',
    terminalLen: 0.22,
  },
  shangwu: {
    // 凌云剑锋签：斜势凌厉，剑锋收尾
    fontRatio: 0.58,
    sizes: [1.10, 0.98, 1.06, 1.00],
    lifts: [7, 2, -4, -10],
    rotations: [-10, -9, -11, -10],
    slant: -17,
    gapRatio: 0.005,
    bridgeStrength: 0.88,
    bridgeWidthRatio: 0.75,
    ligatureShape: 'hook',
    terminal: 'blade',
    terminalLen: 0.30,
  },
  xingkai: {
    // 兰亭行书签：行云流水，笔断意连
    fontRatio: 0.58,
    sizes: [1.02, 1.00, 1.02, 1.00],
    lifts: [0, 0, 0, 0],
    rotations: [-3, -2, -3, -2],
    slant: -4,
    gapRatio: 0.015,
    bridgeStrength: 0.82,
    bridgeWidthRatio: 0.70,
    ligatureShape: 'arc',
    terminal: 'return',
    terminalLen: 0.14,
  },
  shoujin: {
    // 瘦金风骨签：细劲，连而不滞
    fontRatio: 0.60,
    sizes: [1.04, 0.98, 1.02, 1.00],
    lifts: [0, 0, -2, -2],
    rotations: [-4, -3, -5, -4],
    slant: -8,
    gapRatio: 0.02,
    bridgeStrength: 0.80,
    bridgeWidthRatio: 0.62,
    ligatureShape: 'line',
    terminal: 'flick',
    terminalLen: 0.20,
  },
  kuangcao: {
    // 惊鸿狂草签：极致连绵，字形错落
    fontRatio: 0.62,
    sizes: [1.16, 0.94, 1.10, 1.00],
    lifts: [-3, 8, -5, 5],
    rotations: [-9, 4, -10, -7],
    slant: -19,
    gapRatio: 0.0,
    bridgeStrength: 1.0,
    bridgeWidthRatio: 0.92,
    ligatureShape: 's',
    terminal: 'loop',
    terminalLen: 0.26,
  },
  shanshui: {
    // 宋韵合文签：疏朗有致，云水收笔
    fontRatio: 0.58,
    sizes: [1.10, 0.96, 1.06, 0.98],
    lifts: [-5, 3, -3, 3],
    rotations: [-4, 2, -4, -3],
    slant: -5,
    gapRatio: 0.03,
    bridgeStrength: 0.85,
    bridgeWidthRatio: 0.72,
    ligatureShape: 'arc',
    terminal: 'return',
    terminalLen: 0.16,
  },
  huaniao: {
    // 簪花回鸾签：婉转回环
    fontRatio: 0.58,
    sizes: [1.04, 0.96, 1.00, 0.96],
    lifts: [3, -5, 3, -3],
    rotations: [-5, 2, -5, -3],
    slant: -7,
    gapRatio: 0.025,
    bridgeStrength: 0.84,
    bridgeWidthRatio: 0.70,
    ligatureShape: 'hook',
    terminal: 'flick',
    terminalLen: 0.18,
  },
  fangwei: {
    // 金融防伪签：规整凌厉，双轨交叉
    fontRatio: 0.60,
    sizes: [1.08, 1.00, 1.06, 1.00],
    lifts: [0, 0, 0, 0],
    rotations: [-5, -4, -6, -5],
    slant: -10,
    gapRatio: 0.01,
    bridgeStrength: 0.86,
    bridgeWidthRatio: 0.78,
    ligatureShape: 'line',
    terminal: 'blade',
    terminalLen: 0.26,
  },
};

// ---------- 几何工具 ----------
function lerp(a, b, t) {
  return a + (b - a) * t;
}

function cubicPts(p0, p1, p2, p3, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const mt = 1 - t;
    out.push({
      x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
      y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y,
    });
  }
  return out;
}

function quadPts(p0, p1, p2, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const mt = 1 - t;
    out.push({
      x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
    });
  }
  return out;
}

// 按 2/3/4 控制点生成采样点
function controlsToPoints(ctrl, n) {
  if (ctrl.length === 2) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      out.push({
        x: lerp(ctrl[0].x, ctrl[1].x, i / n),
        y: lerp(ctrl[0].y, ctrl[1].y, i / n),
      });
    }
    return out;
  }
  if (ctrl.length === 3) return quadPts(ctrl[0], ctrl[1], ctrl[2], n);
  return cubicPts(ctrl[0], ctrl[1], ctrl[2], ctrl[3], n);
}

// ---------- 笔画锚点 ----------
function boundsOf(medians) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const s of medians) {
    for (const [x, y] of s) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!isFinite(minX)) return { minX: 0, maxX: 1024, minY: 0, maxY: 1024, w: 1024, h: 1024 };
  return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY };
}

// 把 medians 映射到画布，返回 { entry, exit, strokes(笔画点列) }
function mapMedians(medians, cx, cy, size, slantDeg, rotDeg) {
  const bb = boundsOf(medians);
  const scale = size / Math.max(bb.w, bb.h, 1);
  const midX = (bb.minX + bb.maxX) / 2;
  const midY = (bb.minY + bb.maxY) / 2;
  const rad = ((rotDeg || 0) * Math.PI) / 180;
  const slant = Math.tan(((slantDeg || 0) * Math.PI) / 180);
  const cosR = Math.cos(rad);
  const sinR = Math.sin(rad);

  const toCanvas = (p) => {
    let px = (p[0] - midX) * scale;
    let py = (p[1] - midY) * scale;
    px += py * slant;
    return { x: cx + px * cosR - py * sinR, y: cy + px * sinR + py * cosR };
  };

  const strokes = medians.map((s) => s.map(toCanvas));
  return {
    strokes,
    entry: strokes[0][0],
    exit: strokes[strokes.length - 1][strokes[strokes.length - 1].length - 1],
    bb,
  };
}

// ---------- 连笔路径 ----------
// from: 前字末笔终点；to: 后字首笔起点
// strength: 0~1，越大连笔越粗越明显
function buildBridge(from, to, shape, strength) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const d = Math.hypot(dx, dy);

  if (shape === 'line') {
    // 直线带轻微弧度
    const sag = d * 0.06 * strength;
    return [
      from,
      { x: from.x + dx * 0.5, y: from.y + dy * 0.5 + sag },
      to,
    ];
  }
  if (shape === 'arc') {
    // 下垂弧线（行书牵丝最自然）
    const sag = d * 0.16 * strength;
    return [
      from,
      { x: from.x + dx * 0.35, y: from.y + dy * 0.35 + sag },
      { x: from.x + dx * 0.72, y: from.y + dy * 0.72 + sag * 0.6 },
      to,
    ];
  }
  if (shape === 'hook') {
    // 先外带再折回（草书回锋连笔）
    const out = Math.min(d * 0.22, 12) * strength;
    const up = dy > 0 ? 1 : -1;
    return [
      from,
      { x: from.x + dx * 0.18, y: from.y - out * up },
      { x: from.x + dx * 0.55, y: from.y + dy * 0.5 + out * up * 0.4 },
      to,
    ];
  }
  if (shape === 's') {
    // S 形游龙（狂草）
    const amp = Math.min(d * 0.3, 14) * strength;
    return [
      from,
      { x: from.x + dx * 0.28, y: from.y - amp },
      { x: from.x + dx * 0.68, y: to.y + amp },
      to,
    ];
  }
  return [from, to];
}

// ---------- 收锋 ----------
function buildTerminalCurve(lastStrokePts, mode, lenPx) {
  const n = lastStrokePts.length;
  if (n < 2) return null;
  const end = lastStrokePts[n - 1];
  const prev = lastStrokePts[Math.max(0, n - 3)] || lastStrokePts[n - 2];
  const ang = Math.atan2(end.y - prev.y, end.x - prev.x);

  if (mode === 'blade') {
    return [
      end,
      { x: end.x + Math.cos(ang) * lenPx * 0.55, y: end.y + Math.sin(ang) * lenPx * 0.55 },
      { x: end.x + Math.cos(ang) * lenPx, y: end.y + Math.sin(ang) * lenPx },
    ];
  }
  if (mode === 'flick') {
    return [
      end,
      { x: end.x + Math.cos(ang) * lenPx * 0.5, y: end.y + Math.sin(ang) * lenPx * 0.5 - lenPx * 0.3 },
      { x: end.x + Math.cos(ang) * lenPx * 0.9, y: end.y + Math.sin(ang) * lenPx * 0.9 - lenPx * 0.62 },
    ];
  }
  if (mode === 'return') {
    return [
      end,
      { x: end.x + Math.cos(ang) * lenPx * 0.4, y: end.y + Math.sin(ang) * lenPx * 0.4 },
      { x: end.x + Math.cos(ang) * lenPx * 0.05, y: end.y + Math.sin(ang) * lenPx * 0.05 - lenPx * 0.45 },
    ];
  }
  if (mode === 'loop') {
    const r = lenPx;
    const perp = ang + Math.PI / 2;
    return [
      end,
      { x: end.x + Math.cos(ang) * r * 0.45, y: end.y + Math.sin(ang) * r * 0.45 },
      {
        x: end.x + Math.cos(ang) * r * 0.5 + Math.cos(perp) * r * 0.85,
        y: end.y + Math.sin(ang) * r * 0.5 + Math.sin(perp) * r * 0.85,
      },
      { x: end.x - Math.cos(ang) * r * 0.25, y: end.y - Math.sin(ang) * r * 0.25 },
    ];
  }
  return null;
}

module.exports = {
  W,
  H,
  CURSIVE_SPECS,
  controlsToPoints,
  boundsOf,
  mapMedians,
  buildBridge,
  buildTerminalCurve,
  lerp,
};
