"""测出 4 款字体「共同可达到的字高」，实现真正的大小统一

问题：
  演示夏行楷 的字形是「宽扁」的（宽比 1.2、墨迹高比 0.79），
  芝麻行是「方正」的（宽比 0.92、墨迹高比 0.86）。
  按宽度约束算，宽扁字体拿到的字号更小 → 视觉上明显更小。

  用户要求：4 款字体渲染出来必须一样大。

解法：
  统一按「目标墨迹高度」定字号（size = targetInkH / refInk），
  这样所有字体的字高完全相等；
  再用宽度约束兜底：若某款字体宽度放不下，只能缩小它（这类字体天生宽）。

  关键：targetInkH 要取「所有字体宽度都放得下」的最大值，
  否则宽字体永远达不到统一高度。
"""
import math
import os

from PIL import ImageFont

ROOT = r'V:\code\glyph-lifecycle'
W, H = 340, 165
padX = 16
usableW = W - padX * 2   # 308

FONTS = [
    ('ZhiMangXing', '芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf', 1.00, -4, -0.38),
    ('LiuJianMaoCao', '柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf', 1.00, -5, -0.38),
    ('HLZhuoShu', '鸿雷拙书简体', r'_fontwork\artfonts\31_鸿雷拙书简体.ttf', 1.00, -4, -0.36),
    ('YSXiaXing', '演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf', 1.00, -5, -0.42),
]

NAME = ['林', '疏', '影']
n = len(NAME)


def measure(src):
    p = os.path.join(ROOT, src)
    if not os.path.exists(p):
        return None
    try:
        f = ImageFont.truetype(p, 200)
    except Exception:
        return None
    ref = None
    for rc in ['国', '田', '日']:
        try:
            bb = f.getbbox(rc)
            if bb and bb[3] > bb[1]:
                ref = (bb[3] - bb[1]) / 200.0
                break
        except Exception:
            continue
    if ref is None:
        return None
    ws = []
    for ch in NAME:
        try:
            bb = f.getbbox(ch)
        except Exception:
            return None
        if not bb:
            return None
        ws.append((bb[2] - bb[0]) / 200.0)
    return ref, ws


print('=== 各字体参数 ===\n')
info = {}
for fam, cn, src, sx, sl, gp in FONTS:
    m = measure(src)
    if not m:
        print(f'{cn}: 无法测量（字体过大，PIL 限制）')
        # 鸿雷用估算值
        if fam == 'HLZhuoShu':
            info[fam] = (0.90, [1.0, 1.0, 1.0], sx, sl, gp, cn)
        continue
    ref, ws = m
    info[fam] = (ref, ws, sx, sl, gp, cn)
    print(f'{cn:14s} 墨迹高比={ref:.3f}  字宽比={[round(w,2) for w in ws]}')

print('\n=== 各字体「宽度放得下」的最大字号与对应字高 ===\n')
limits = []
for fam, (ref, ws, sx, sl, gp, cn) in info.items():
    shearAbs = abs(math.tan(math.radians(sl)))
    sumW = sum(ws) * sx
    gapFactor = gp * (sumW / n) * (n - 1)
    # 加倾斜投影
    denom = sumW + gapFactor + n * shearAbs * 0.8
    maxSize = usableW / max(denom, 0.1)
    maxInkH = maxSize * ref
    limits.append((cn, fam, maxSize, maxInkH, ref))
    print(f'{cn:14s} 最大字号={maxSize:6.1f}  可达到字高={maxInkH:6.1f}px')

commonH = min(x[3] for x in limits)
print(f'\n>>> 所有字体共同可达的字高上限 = {commonH:.1f}px')
print(f'>>> 占画布高比例 = {commonH/H*100:.1f}%')

print('\n=== 按统一字高 {:.0f}px 渲染时各字体的字号 ===\n'.format(commonH * 0.96))
targetH = commonH * 0.96
for cn, fam, maxSize, maxInkH, ref in limits:
    size = targetH / ref
    capped = size > maxSize
    realSize = min(size, maxSize)
    realH = realSize * ref
    print(f'{cn:14s} 字号={realSize:6.1f}  实际字高={realH:5.1f}px  {"(宽度受限)" if capped else ""}')
