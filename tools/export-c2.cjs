// 导出 C2 连笔渲染数据，供 Python 渲染验证
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const mediansMap = require(path.join(root, 'miniprogram/utils/strokeData/strokeMedians.js'));
const C = require(path.join(root, 'miniprogram/utils/cursiveEngine.js'));

const args = process.argv.slice(2);
const name = args[0] || '林疏影';
const styleIds = args[1] ? args[1].split(',') : Object.keys(C.CURSIVE_SPECS);

const out = [];

for (const styleId of styleIds) {
  const spec = C.CURSIVE_SPECS[styleId];
  if (!spec) continue;
  const chars = Array.from(name);
  const total = chars.length;

  const CHAR_W_RATIO = 0.90;
  const padX = 14;
  const usableW = C.W - padX * 2;

  const sizeMul = [];
  for (let i = 0; i < total; i++) sizeMul.push(spec.sizes[Math.min(i, spec.sizes.length - 1)] || 1);

  const rotInflate = spec.rotations.map((deg) => {
    const r = (Math.abs(deg) * Math.PI) / 180;
    return Math.cos(r) + Math.sin(r);
  });

  let denom = 0;
  for (let i = 0; i < total; i++) {
    const infl = rotInflate[Math.min(i, rotInflate.length - 1)] || 1;
    denom += sizeMul[i] * CHAR_W_RATIO * infl;
  }
  denom += spec.gapRatio * (total - 1);

  const baseSize = Math.min(usableW / denom, C.H * spec.fontRatio);
  const sizes = sizeMul.map((m) => baseSize * m);
  const widths = sizes.map((sz) => sz * CHAR_W_RATIO);
  const gapPx = baseSize * spec.gapRatio;
  const totalW = widths.reduce((a, b) => a + b, 0) + gapPx * (total - 1);

  const placements = [];
  let cursor = padX + (usableW - totalW) / 2;
  for (let i = 0; i < total; i++) {
    placements.push({
      ch: chars[i],
      cx: cursor + widths[i] / 2,
      cy: C.H / 2 + (spec.lifts[Math.min(i, spec.lifts.length - 1)] || 0),
      size: sizes[i],
      rot: spec.rotations[Math.min(i, spec.rotations.length - 1)] || 0,
    });
    cursor += widths[i] + gapPx;
  }

  // 锚点
  const anchors = placements.map((p) => {
    const med = mediansMap[p.ch];
    if (!med) return null;
    return C.mapMedians(med, p.cx, p.cy, p.size, spec.slant, p.rot);
  });

  const strokeW = baseSize * 0.068;
  const bridges = [];
  if (spec.bridgeStrength > 0.05) {
    for (let i = 0; i < total - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      if (!a || !b) continue;
      const ctrl = C.buildBridge(a.exit, b.entry, spec.ligatureShape, spec.bridgeStrength);
      bridges.push({ ctrl, width: strokeW * spec.bridgeWidthRatio });
    }
  }

  let terminal = null;
  const lastA = anchors[total - 1];
  if (lastA && spec.terminal) {
    const lastStroke = lastA.strokes[lastA.strokes.length - 1];
    const ctrl = C.buildTerminalCurve(lastStroke, spec.terminal, sizes[total - 1] * spec.terminalLen);
    if (ctrl) terminal = { ctrl, width: strokeW * 1.15 };
  }

  out.push({
    styleId, name,
    W: C.W, H: C.H,
    placements,
    bridges,
    terminal,
    spec: { slant: spec.slant },
    strokeW,
  });
}

const p = path.join(root, '_preview', 'c2-ops.json');
fs.mkdirSync(path.dirname(p), { recursive: true });
fs.writeFileSync(p, JSON.stringify(out, null, 1), 'utf8');
console.log('导出:', p, '| 流派:', out.length);
const s = out[0];
console.log('yibi 放置:', JSON.stringify(s.placements.map((x) => `${x.ch}@${Math.round(x.cx)}/${Math.round(x.size)}px`)));
console.log('yibi 连笔段:', s.bridges.length, '收锋:', !!s.terminal);
if (s.bridges.length) {
  const b = s.bridges[0];
  console.log('首个连笔从', JSON.stringify(b.ctrl[0]), '到', JSON.stringify(b.ctrl[b.ctrl.length - 1]));
}
