"""找到「字够大 + 不变形 + 高度接近」的最优参数组合

关键洞察：
  画布 340×165（比例 2.06:1），3 个汉字横排。
  若字是正方形，每个字最高 = 165×0.94 = 155px，三个并排 = 465px > 340px。
  所以**字宽必须压缩**才能放下 3 个字。

  但「压缩字宽」有两个方向：
    a. scaleX < 1 → 字变窄，看起来瘦（丑）
    b. 字号变小 → 整体变小，dY 变小 → 字更自然（但整体小）

  最优策略：
    - scaleX 保持 1.0 左右（不变形）
    - 字距用负值让字挨紧（签名本来就这样）
    - 字号由宽度定，dY 尽量接近 1.0（纵向不变形）
    - 高度不强行统一，允许 10-15% 差异（视觉上可接受）

  下面扫描：给定画布，字能多大、dY 会是多少。
"""
import math
import os

from PIL import ImageFont

ROOT = r'V:\code\glyph-lifecycle'
W, H = 340, 165
padX, padY = 16, 10
usableW = W - padX * 2
usableH = H - padY * 2

FONTS = [
    ('芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf'),
    ('柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf'),
    ('鸿雷拙书简体', r'_fontwork\artfonts\31_鸿雷拙书简体.ttf'),
    ('演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf'),
]

NAME = ['林', '疏', '影']
n = len(NAME)


def meta(src):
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


print('画布 %dx%d，字区 %dx%d，%d 个字横排\n' % (W, H, usableW, usableH, n))
print('目标：dY 尽量接近 1.0（纵向不变形），同时字尽量大\n')

for name, src in FONTS:
    m = meta(src)
    if not m:
        print('✗ %s 读取失败\n' % name)
        continue
    ref, ws = m
    print('%s  ref=%.2f  字宽比=%s' % (name, ref, [round(w, 2) for w in ws]))
    print('  scaleX  gap    字号    字高(dY=1)  dY需要   视觉高')
    for scaleX in [1.00, 1.05, 1.10]:
        for gap in [-0.10, -0.20, -0.30, -0.40]:
            # 无倾斜简化：假设 slant=0，先看纯几何
            sumW = sum(ws) * scaleX
            gapFactor = gap * (sumW / n) * (n - 1)
            size = usableW / max(sumW + gapFactor, 0.1)
            charH = size * ref          # dY=1 时的字高
            dYneed = usableH / max(charH, 0.1)   # 要填满高度需要多少 dY
            visualH = charH * min(dYneed, 1.55)
            print('  %.2f   %+.2f   %6.1f   %7.1f    %5.2f   %6.1f' % (scaleX, gap, size, charH, dYneed, visualH))
    print()
