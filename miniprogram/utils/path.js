// 极简 SVG path 解析器：支持 M L C S Q T，用于 Canvas 2D 重绘艺术签连笔
function parsePath(d) {
  const cmds = [];
  const re = /([MLCSQT])([^MLCSQT]+)/gi;
  let m;
  let cur = [0, 0];
  let lastC = null;
  while ((m = re.exec(d))) {
    const cmd = m[1].toUpperCase();
    const nums = m[2].trim().split(/[\s,]+/).map(Number);
    let i = 0;
    while (i < nums.length) {
      if (cmd === 'M' || cmd === 'L') {
        cur = [nums[i], nums[i + 1]];
        cmds.push({ c: cmd, p: [cur[0], cur[1]] });
        i += 2;
      } else if (cmd === 'C') {
        const p = [nums[i], nums[i + 1], nums[i + 2], nums[i + 3], nums[i + 4], nums[i + 5]];
        cmds.push({ c: 'C', p });
        lastC = [p[2], p[3]];
        cur = [p[4], p[5]];
        i += 6;
      } else if (cmd === 'S') {
        const c1 = lastC ? [2 * cur[0] - lastC[0], 2 * cur[1] - lastC[1]] : cur.slice();
        const p = [c1[0], c1[1], nums[i], nums[i + 1], nums[i + 2], nums[i + 3]];
        cmds.push({ c: 'C', p });
        lastC = [p[2], p[3]];
        cur = [p[4], p[5]];
        i += 4;
      } else if (cmd === 'Q') {
        const p = [nums[i], nums[i + 1], nums[i + 2], nums[i + 3]];
        cmds.push({ c: 'Q', p });
        cur = [p[2], p[3]];
        lastC = null;
        i += 4;
      } else if (cmd === 'T') {
        const p = [nums[i], nums[i + 1]];
        const prevQ = cmds[cmds.length - 1];
        const c1 = prevQ && prevQ.c === 'Q'
          ? [2 * cur[0] - prevQ.p[0], 2 * cur[1] - prevQ.p[1]]
          : cur.slice();
        cmds.push({ c: 'Q', p: [c1[0], c1[1], p[0], p[1]] });
        cur = p;
        lastC = null;
        i += 2;
      } else break;
    }
  }
  return cmds;
}

function tracePath(ctx, cmds) {
  ctx.beginPath();
  let started = false;
  for (const { c, p } of cmds) {
    if (c === 'M') {
      ctx.moveTo(p[0], p[1]);
      started = true;
    } else if (c === 'L') {
      if (!started) { ctx.moveTo(p[0], p[1]); started = true; }
      else ctx.lineTo(p[0], p[1]);
    } else if (c === 'C') {
      ctx.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
    } else if (c === 'Q') {
      ctx.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    }
  }
}

// 均匀采样路径点，用于逐笔动画的笔尖位置
function samplePath(cmds, n) {
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    pts.push(pointAt(cmds, t));
  }
  return pts;
}

function pointAt(cmds, t) {
  // 按段数近似采样：每条 C/Q 段按参数中点取值（足够用于动画笔尖）
  const curves = [];
  let startPt = null;
  for (const { c, p } of cmds) {
    if (c === 'M') startPt = p;
    else if (startPt) curves.push({ c, p, start: startPt });
  }
  if (curves.length === 0) return { x: 0, y: 0 };
  const idx = Math.min(curves.length - 1, Math.floor(t * curves.length));
  const local = t * curves.length - idx;
  const seg = curves[idx];
  const u = Math.min(1, Math.max(0, local));
  if (seg.c === 'C') return cubicAt(seg.start, [seg.p[0], seg.p[1]], [seg.p[2], seg.p[3]], [seg.p[4], seg.p[5]], u);
  if (seg.c === 'Q') return quadAt(seg.start, [seg.p[0], seg.p[1]], [seg.p[2], seg.p[3]], u);
  return { x: seg.p[0], y: seg.p[1] };
}

function cubicAt(p0, p1, p2, p3, t) {
  const a = 1 - t;
  return {
    x: a*a*a*p0[0] + 3*a*a*t*p1[0] + 3*a*t*t*p2[0] + t*t*t*p3[0],
    y: a*a*a*p0[1] + 3*a*a*t*p1[1] + 3*a*t*t*p2[1] + t*t*t*p3[1],
  };
}

function quadAt(p0, p1, p2, t) {
  const a = 1 - t;
  return {
    x: a*a*p0[0] + 2*a*t*p1[0] + t*t*p2[0],
    y: a*a*p0[1] + 2*a*t*p1[1] + t*t*p2[1],
  };
}

module.exports = { parsePath, tracePath, samplePath, pointAt };
