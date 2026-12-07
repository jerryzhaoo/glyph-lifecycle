// 导出 8 流派数据（含各自字体），供 Python 渲染验证
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const { STYLES } = require(path.join(root, 'miniprogram/utils/signatureStyles.js'));

const W = 340, H = 165;
const name = process.argv[2] || '林疏影';
const chars = Array.from(name);
const total = chars.length;
const out = [];

for (const [styleId, cfg] of Object.entries(STYLES)) {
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
  for (let i = 0; i < total; i++) sizes.push(baseSize * (cfg.perChar[Math.min(i, cfg.perChar.length - 1)] || 1));
  const charW = sizes.map((s) => s * CHAR_INK_RATIO * cfg.scaleX);
  const gapPx = cfg.gap * (baseSize * CHAR_INK_RATIO * cfg.scaleX);
  const totalW = charW.reduce((a, b) => a + b, 0) + gapPx * (total - 1);

  const baseY = H * 0.52;
  const placements = [];
  let cursor = padX + (usableW - totalW) / 2;
  for (let i = 0; i < total; i++) {
    const rise = H * cfg.rise * i;
    placements.push({ ch: chars[i], x: cursor + charW[i] / 2, y: baseY - rise, size: sizes[i] });
    cursor += charW[i] + gapPx;
  }

  let swash = null;
  const sw = cfg.swash;
  if (sw && sw.len > 0.05) {
    const last = placements[total - 1];
    const lastW = charW[total - 1];
    const sx = last.x + lastW * 0.42;
    const sy = last.y + last.size * cfg.scaleY * 0.10;
    const len = baseSize * sw.len * 2.2;
    const lift = H * sw.lift;
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      pts.push({
        x: sx + len * t,
        y: sy - lift * Math.pow(t, 1.4) + Math.sin(Math.PI * t) * baseSize * sw.curve,
      });
    }
    swash = { pts, width: baseSize * sw.width };
  }

  out.push({
    styleId, name, W, H,
    family: cfg.family,
    note: cfg.note,
    style: { scaleX: cfg.scaleX, scaleY: cfg.scaleY, slant: cfg.slant },
    placements,
    swash,
  });
}

const p = path.join(root, '_preview', 'style-ops.json');
fs.mkdirSync(path.dirname(p), { recursive: true });
fs.writeFileSync(p, JSON.stringify(out, null, 1), 'utf8');
console.log('导出:', p);
out.forEach((o) => console.log(`  ${o.styleId.padEnd(10)} ${o.family.padEnd(20)} ${o.note}`));
