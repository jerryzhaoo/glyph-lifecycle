import io

p = 'miniprogram/utils/signatureStylesRenderer.js'
text = io.open(p, encoding='utf-8').read()

START = '  // ---------- 3. 统一字高：4 款字体渲染出完全相同的字高 ----------'
END = '  // ---------- 4. 逐字宽度与总宽（应用横向压缩系数） ----------'

i = text.find(START)
j = text.find(END)
if i < 0 or j < 0:
    print('未找到', i, j)
    raise SystemExit(1)

NEW = '''  // ---------- 3. 统一字高：逐字归一化（每个字视觉高度都相同） ----------
  //
  // 这一步要同时解决两个层次的不统一：
  //   a. 字体之间：不同字体墨迹占 em 框比例不同（0.76 ~ 0.90）
  //   b. 字体内部：同一字体的不同汉字墨迹高度差异很大（实测 5% ~ 35%）
  //      例：柳尖毛草写「王小明」，『小』只有 0.570、『王』有 0.880，差 35%
  //
  // 用户要的『大小统一』是**视觉上每个字看起来一样高**，
  // 所以必须逐字归一化：size_i = TH / inkH_i
  //
  // 注意与第一版失败做法的区别：
  //   第一版也是逐字归一，但用的是**估算的固定比例**，导致笔画少的字被过度拉伸；
  //   这次用 measureGlyph 实测每个字的真实墨迹高度，且横向独立计算，
  //   dY 固定 1.0 不做任何人为拉伸。

  // 全局目标墨迹字高：固定占内容区高度的比例
  const TH = contentH * 0.80;

  // 逐字实测墨迹高度（已在步骤 2 的 metrics 里测好）
  // 这里再测一次高比（wRatios 只有宽度，需要高度）
  const inkHList = [];
  for (let m = 0; m < total; m++) {
    const g = measureGlyph(ctx, chars[m], useFamily, PROBE);
    // 兜底：测不到就用该字体参考比例
    inkHList.push(g.h > 0.1 ? g.h : refInk);
  }

  // 每个字的字号 = 统一字高 / 该字的墨迹高比
  // 结果：所有字的墨迹高度都等于 TH
  const sizes = [];
  for (let m = 0; m < total; m++) {
    sizes.push(TH / Math.max(inkHList[m], 0.1));
  }

  // 基准字号（用于后续宽度估算与粗细计算）
  let size = 0;
  for (let m = 0; m < total; m++) size += sizes[m];
  size = size / total;

  // dY 固定 1.0：字高已逐字统一，无需纵向拉伸
  const dY = 1.0;

  // 宽度约束：按逐字实际宽度算总宽，超宽则整体横向压缩
  let needW = 0;
  const preW = [];
  for (let m = 0; m < total; m++) {
    const w = sizes[m] * wRatios[m] * (cfg.scaleX || 1);
    preW.push(w);
    needW += w;
  }
  // 字距与倾斜投影
  const avgPreW = needW / total;
  needW += (cfg.gap || 0) * avgPreW * (total - 1);
  needW += TH * shearAbs * total * 0.8;

  let hShrink = 1.0;
  if (needW > contentW) {
    hShrink = contentW / needW;
    if (hShrink < 0.70) hShrink = 0.70;
  }

'''

text = text[:i] + NEW + text[j:]
io.open(p, 'w', encoding='utf-8', newline='\n').write(text)
print('✓ 已改为逐字归一化')
