// 导出签名式排版数据，供 Python 渲染验证
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const { SIGNATURE_STYLES, W, H } = require(path.join(root, 'miniprogram/utils/signatureStyles.js'));

const name = process.argv[2] || '李易峰';
const chars = Array.from(name);
const total = chars.length;

const out = [];

for (const [styleId, cfg] of Object.entries(SIGNATURE_STYLES)) {
  const padX = 18;
  const usableW = W - padX * 2;
  const CHAR_INK_RATIO = 0.90;

  let sumUnits = 0;
  for (let i = 0; i < total; i++) {
    sumUnits += (cfg.perChar[Math.min(i, cfg.perChar.length - 1)] || 1) * CHAR_INK_RATIO * cfg.scaleX;
  }
  const avgUnit = sumUnits / total;
  sumUnits += cfg.gap * avgUnit * (total - 1);

  let baseSize = usableW / Math.max(sumUnits, 0.1);
  const byHeight = (H * 0.94) / Math.max(cfg.scaleY, 0.1) / 1.05;
  baseSize = Math.min(baseSize, byHeight, H * cfg.sizeRatio);

  const sizes = [];
  for (let i = 0; i < total; i++) {
    sizes.push(baseSize * (cfg.perChar[Math.min(i, cfg.perChar.length - 1)] || 1));
  }
  const charW = sizes.map((s) => s * CHAR_INK_RATIO * cfg.scaleX);
  const gapPx = cfg.gap * (baseSize * CHAR_INK_RATIO * cfg.scaleX);
  const totalW = charW.reduce((a, b) => a + b, 0) + gapPx * (total - 1);

  const baseY = H * 0.52;
  const placements = [];
  let cursor = padX + (usableW - totalW) / 2;
  for (let i = 0; i < total; i++) {
    const rise = H * cfg.rise * i;
    placements.push({
      ch: chars[i],
      x: cursor + charW[i] / 2,
      y: baseY - rise,
      size: sizes[i],
    });
    cursor += charW[i] + gapPx;
  }

  // 甩尾
  let swash = null;
  const sw = cfg.swash;
  if (sw && sw.len > 0.05) {
    const last = placements[total - 1];
    const lastW = charW[total - 1];
    const sx = last.x + lastW * 0.42;
    const sy = last.y + last.size * cfg.scaleY * 0.10;
    const len = baseSize * sw.len * 2.2;
    const lift = H * sw.lift;
    const steps = 48;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const tvt = i / steps;
      pts.push({
        x: sx + len * tvt,
        y: sy - lift * Math.pow(tvt, 1.4) + Math.sin(Math.PI * tvt) * baseSize * sw.curve,
      });
    }
    swash = { pts, width: baseSize * sw.width };
  }

  out.push({
    styleId,
    W, H,
    style: { scaleX: cfg.scaleX, scaleY: cfg.scaleY, slant: cfg.slant },
    placements,
    swash,
  });
}

const p = path.join(root, '_preview', 'style-ops.json');
fs.mkdirSync(path.dirname(p), { recursive: true });
fs.writeFileSync(p, JSON.stringify(out, null, 1), 'utf8');
console.log('导出:', p, '| 流派:', out.length);
console.log('示例 yibi 放置:');
out[0].placements.forEach((x) => console.log('  ' + x.ch + ' @x=' + Math.round(x.x) + ' size=' + Math.round(x.size)));
console.log('yibi 甩尾点数:', out[0].swash ? out[0].swash.pts.length : 0);
