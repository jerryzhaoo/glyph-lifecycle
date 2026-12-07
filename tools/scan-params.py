"""扫描参数：找出「视觉高度统一」与「不变形」的平衡点

核心矛盾：
  字宽受限 → 字号受限 → 要填满目标高度 → dY 必须很大 → 字被拉得瘦长
  字体墨迹越瘦（柳尖毛草 0.72），这个矛盾越尖锐

可调手段：
  1. gap 更负 → 总宽变小 → 字号可变大 → dY 变小
  2. scaleX 更小 → 单字占宽小 → 字号变大 → dY 变小（但字会变窄）
  3. 接受一定的高度差异
"""
import math
import os

from PIL import ImageFont

ROOT = r'V:\code\glyph-lifecycle'
W, H = 340, 165
padX, padY = 18, 12
usableW = W - padX * 2
usableH = H - padY * 2
targetH = usableH * 0.94

FONTS = [
    ('芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf'),
    ('柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf'),
    ('演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf'),
]

NAME = ['林', '疏', '影']
n = len(NAME)


def font_info(src):
    p = os.path.join(ROOT, src)
    if not os.path.exists(p):
        return None
    try:
        f = ImageFont.truetype(p, 200)
    except Exception:
        return None
    # 参考字墨迹比例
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
    return {'ref': ref, 'ws': ws}


def calc(ref, ws, scaleX, slant, gap):
    shearAbs = abs(math.tan(math.radians(slant)))
    shearTotal = n * targetH * shearAbs
    sumW = sum(ws) * scaleX
    gapFactor = gap * (sumW / n) * (n - 1)
    size = (usableW - shearTotal) / max(sumW + gapFactor, 0.1)

    charW = [size * ws[i] * scaleX + size * ref * 1.0 * shearAbs for i in range(n)]
    totalW = sum(charW)
    avgW = totalW / n
    gapPx = gap * avgW
    totalW += gapPx * (n - 1)

    dY = targetH / max(size * ref, 0.1)
    if totalW > usableW:
        k = usableW / totalW
        size *= k
        dY = dY / k
    # 视觉高度
    visualH = size * ref * dY
    return {'size': size, 'dY': dY, 'visualH': visualH, 'totalW': totalW if totalW <= usableW else usableW}


print('=== 各字体在不同 (scaleX, gap) 下的 dY ===')
print('（dY 越接近 1.0 字形越自然；>1.6 就会明显瘦长）\n')

for name, src in FONTS:
    info = font_info(src)
    if not info:
        print(f'✗ {name} 无法读取')
        continue
    print(f'{name}  (字体墨迹比例 ref={info["ref"]:.2f})')
    print('  scaleX  gap    字号    dY     视觉高')
    for scaleX in [0.90, 1.00, 1.10]:
        for gap in [-0.05, -0.15, -0.25, -0.35]:
            r = calc(info['ref'], info['ws'], scaleX, -5, gap)
            flag = 'OK ' if r['dY'] <= 1.5 else ('偏高' if r['dY'] <= 2.0 else '瘦长!')
            print(f'  {scaleX:.2f}   {gap:+.2f}   {r["size"]:5.1f}  {r["dY"]:5.2f}  {r["visualH"]:5.1f}  {flag}')
    print()
