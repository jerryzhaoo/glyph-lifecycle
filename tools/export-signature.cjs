// 导出艺术签绘制数据（含装饰），供 Python 离屏渲染验证
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const mediansMap = require(path.join(root, 'miniprogram/utils/strokeData/strokeMedians.js'));
const E = require(path.join(root, 'miniprogram/utils/cursiveEngine.js'));
const RC = require(path.join(root, 'miniprogram/utils/signatureRecipes.js'));
const SR = require(path.join(root, 'miniprogram/utils/signatureRenderer.js'));

const args = process.argv.slice(2);
const name = args[0] || '林疏影';
const styleIds = args[1] ? args[1].split(',') : Object.keys(RC.STYLE_RECIPES);

const W = E.W;
const H = E.H;

const out = [];

for (const styleId of styleIds) {
  const recipe = RC.STYLE_RECIPES[styleId];
  if (!recipe) continue;
  const chars = Array.from(name);
  const total = chars.length;

  const CHAR_W_RATIO = 0.90;
  const padX = 16;
  const usableW = W - padX * 2;

  const sizeMul = [];
  for (let i = 0; i < total; i++) sizeMul.push(recipe.sizes[Math.min(i, recipe.sizes.length - 1)] || 1);

  const rotInflate = recipe.rotations.map((deg) => {
    const r = (Math.abs(deg) * Math.PI) / 180;
    return Math.cos(r) + Math.sin(r);
  });

  let denom = 0;
  for (let i = 0; i < total; i++) {
    const infl = rotInflate[Math.min(i, rotInflate.length - 1)] || 1;
    denom += sizeMul[i] * CHAR_W_RATIO * infl;
  }
  denom += recipe.gapRatio * (total - 1);

  const baseSize = Math.min(usableW / denom, H * recipe.fontRatio);
  const sizes = sizeMul.map((m) => baseSize * m);
  const widths = sizes.map((sz) => sz * CHAR_W_RATIO);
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

  const anchors = placements.map((p) => {
    const med = mediansMap[p.ch];
    if (!med) return null;
    return E.mapMedians(med, p.cx, p.cy, p.size, recipe.slant, p.rot);
  });

  const layout = {
    x0: placements[0].cx - placements[0].width * 0.45,
    x1: placements[total - 1].cx + placements[total - 1].width * 0.45,
    yTop: H * 0.16,
    yBottom: H * 0.86,
  };

  // 连笔
  const lig = recipe.ligature || { type: 'none' };
  const bridges = [];
  if (lig.type && lig.type !== 'none') {
    const ligW = baseSize * (lig.width || 0.03);
    for (let i = 0; i < total - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      if (!a || !b) continue;
      bridges.push({
        ctrl: E.buildBridge(a.exit, b.entry, lig.shape || 'arc', 1),
        width: ligW,
        mode: lig.type === 'thread' ? 'thread' : lig.type === 'bridge' ? 'bridge' : 'body',
      });
    }
  }

  // 收尾
  let ending = null;
  const endingSpec = recipe.ending || { type: 'none' };
  if (endingSpec.type && endingSpec.type !== 'none') {
    const lastA = anchors[total - 1];
    if (lastA) {
      const lastStroke = lastA.strokes[lastA.strokes.length - 1];
      const lenPx = sizes[total - 1] * (endingSpec.len || 0.2);
      let ctrl = null;
      if (endingSpec.type === 'hook') ctrl = SR.buildHookedEnd(lastStroke, lenPx);
      else if (endingSpec.type === 'loop') ctrl = SR.buildLoopEnd(lastStroke, lenPx, endingSpec.turns || 1);
      else ctrl = E.buildTerminalCurve(lastStroke, endingSpec.type, lenPx);
      if (ctrl) {
        ending = { ctrl, width: baseSize * (endingSpec.width || 0.05) };
      }
    }
  }

  out.push({
    styleId, name, W, H,
    placements,
    bridges,
    ending,
    decoration: recipe.decoration ? { type: recipe.decoration.type, width: baseSize * (recipe.decoration.width || 0.03) } : null,
    accents: recipe.accents ? { type: recipe.accents.type, count: recipe.accents.count || 3, width: baseSize * 0.045 } : null,
    layout,
    spec: { slant: recipe.slant },
    baseSize,
  });
}

const p = path.join(root, '_preview', 'sig-ops.json');
fs.mkdirSync(path.dirname(p), { recursive: true });
fs.writeFileSync(p, JSON.stringify(out, null, 1), 'utf8');

console.log('导出:', p);
out.forEach((o) => {
  console.log(
    '  ' + o.styleId.padEnd(10),
    '字块:' + o.placements.map((x) => Math.round(x.size)).join('/'),
    '连笔:' + o.bridges.length,
    '收尾:' + (o.ending ? 'yes' : 'no'),
    '装饰:' + (o.decoration ? o.decoration.type : '-'),
    '点缀:' + (o.accents ? o.accents.type : '-')
  );
});
