// ==================== 艺术签装饰图形 ====================
// 各流派专属的底部/首尾装饰与点缀，是流派辨识度的关键
// 全部以「相对字号的宽度」为参数，随画布自适应

// 竹叶藏锋托底（兰亭行书）：底部一排细长竹叶，起托底作用
function drawBamboo(ctx, x0, x1, y, width, ink) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const bx = x0 + (x1 - x0) * (0.10 + 0.80 * t);
    // 竹叶：细长弧线，向上翘（宽度基于字号，约 3% 字号 → 约 3px）
    const len = width * (3.0 + (i % 2) * 1.2);
    const lean = (i % 2 ? 1 : -1) * width * 1.4;
    const lift = width * (1.6 + (i % 3) * 0.5);
    ctx.lineWidth = Math.max(0.5, width * 0.38);
    ctx.beginPath();
    ctx.moveTo(bx, y - width * 0.5);
    ctx.quadraticCurveTo(bx + lean * 0.55, y - lift * 0.75, bx + lean, y - lift - width * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

// 远山流云（宋韵合文）：首尾各一组高低起伏的山形
// 画在字的下方安全区域内（y 已含底部留白），山高控制在 2 倍宽度内
function drawMountains(ctx, x0, x1, y, width, ink) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 0.8;

  // 左端：两座小山峰（对称弧）
  ctx.lineWidth = Math.max(0.5, width * 0.5);
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.quadraticCurveTo(x0 + width * 1.6, y - width * 2.0, x0 + width * 3.2, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + width * 2.0, y);
  ctx.quadraticCurveTo(x0 + width * 3.6, y - width * 1.4, x0 + width * 5.2, y);
  ctx.stroke();

  // 右端：流云（横向飘带）
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(0.4, width * 0.38);
  ctx.beginPath();
  ctx.moveTo(x1 - width * 5.0, y - width * 0.3);
  ctx.quadraticCurveTo(x1 - width * 2.5, y - width * 1.7, x1, y - width * 0.2);
  ctx.stroke();
  ctx.restore();
}

// 双翼回环（簪花回鸾）：文字左右两侧展开的弧形翼（明显外扩，不是竖线）
function drawSwing(ctx, x0, x1, yTop, yBot, width, ink) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(0.5, width * 0.5);
  ctx.globalAlpha = 0.8;

  const midY = (yTop + yBot) / 2;

  // 左翼：从文字左上方起，向左外扩后回到左下（喇叭形）
  ctx.beginPath();
  ctx.moveTo(x0 + width * 1.5, yTop + width * 0.8);
  ctx.bezierCurveTo(
    x0 - width * 3.2, midY - width * 1.6,
    x0 - width * 4.0, midY + width * 2.0,
    x0 + width * 1.5, yBot - width * 0.8
  );
  ctx.stroke();

  // 右翼：镜像
  ctx.beginPath();
  ctx.moveTo(x1 - width * 1.5, yTop + width * 0.8);
  ctx.bezierCurveTo(
    x1 + width * 3.2, midY - width * 1.6,
    x1 + width * 4.0, midY + width * 2.0,
    x1 - width * 1.5, yBot - width * 0.8
  );
  ctx.stroke();
  ctx.restore();
}

// 双轨交叉防伪锁扣（金融防伪）：底部两条轨道 + 交叉锁扣
// 位置：从 yBottom 往上抬足够距离，确保不出画布
function drawDualTrack(ctx, x0, x1, y, width, ink) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(0.45, width * 0.38);
  ctx.globalAlpha = 0.7;

  const y1 = y - width * 3.2; // 上轨
  const y2 = y - width * 1.4; // 下轨
  const s = width * 1.0;

  // 上轨
  ctx.beginPath();
  ctx.moveTo(x0, y1);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  // 下轨
  ctx.beginPath();
  ctx.moveTo(x0 + width * 1.0, y2);
  ctx.lineTo(x1 - width * 1.0, y2);
  ctx.stroke();

  // 交叉锁扣
  const locks = 5;
  for (let i = 0; i < locks; i++) {
    const t = (i + 0.5) / locks;
    const lx = x0 + (x1 - x0) * t;
    ctx.beginPath();
    ctx.moveTo(lx - s, y1);
    ctx.lineTo(lx + s, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx + s, y1);
    ctx.lineTo(lx - s, y2);
    ctx.stroke();
  }
  ctx.restore();
}

// 朱砂寒梅（簪花回鸾）：尾梢点缀若干朵五瓣梅花
function drawPlum(ctx, x, y, size, count) {
  ctx.save();
  const spots = [
    [0, 0], [size * 2.6, -size * 1.5], [size * 4.6, size * 0.6],
    [size * 1.4, size * 2.4], [size * 5.6, size * 2.8],
  ];
  for (let i = 0; i < Math.min(count, spots.length); i++) {
    const s = spots[i];
    const cx = x + s[0];
    const cy = y + s[1];
    const r = size * (0.85 + (i % 2) * 0.25);
    ctx.fillStyle = '#C83C23';
    ctx.globalAlpha = 0.85;
    // 五瓣
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    // 花心
    ctx.fillStyle = '#E5B869';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// 飞白墨点（惊鸿狂草）：随机散落的墨点
function drawFeibaiDots(ctx, x0, x1, yTop, yBot, width, count, ink, seed) {
  ctx.save();
  ctx.fillStyle = ink;
  // 简易伪随机（同一名字每次渲染结果一致）
  let s = seed || 12345;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = 0; i < count; i++) {
    const x = x0 + (x1 - x0) * rnd();
    const y = yTop + (yBot - yTop) * rnd();
    const r = width * (0.35 + rnd() * 0.85);
    ctx.globalAlpha = 0.35 + rnd() * 0.4;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.4 + rnd() * 0.4), rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// 统一入口：按配方绘制装饰
function drawDecoration(ctx, type, layout, width, ink, seed) {
  const { x0, x1, yBottom, yTop } = layout;
  if (type === 'bamboo') drawBamboo(ctx, x0, x1, yBottom, width, ink);
  else if (type === 'mountains') drawMountains(ctx, x0, x1, yBottom, width, ink);
  else if (type === 'swing') drawSwing(ctx, x0, x1, yTop, yBottom, width, ink);
  else if (type === 'dualTrack') drawDualTrack(ctx, x0, x1, yBottom, width, ink);
  else if (type === 'feibai') drawFeibaiDots(ctx, x0, x1, yTop, yBottom, width, 7, ink, seed);
  return;
}

module.exports = {
  drawBamboo,
  drawMountains,
  drawSwing,
  drawDualTrack,
  drawPlum,
  drawFeibaiDots,
  drawDecoration,
};
