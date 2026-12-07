"""方案对比：验证「合理变形」而非「强行统一」

三种策略：
A. 强行统一高度（当前）→ dY 高达 2.4，字形瘦长
B. 限制 dY ≤ 1.35，允许高度有差异 → 字形自然，但大小略不同
C. 限制 dY ≤ 1.5，字距更紧、scaleX 更小 → 折中

用真实字体渲染，对比三种策略的实际观感。
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (25, 23, 22)
BG = (253, 251, 246)
SCALE = 3
W, H = 340, 165
padX, padY = 18, 12
usableW = W - padX * 2
usableH = H - padY * 2

FONTS = [
    ('芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf', 1.04, -5, -0.20),
    ('柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf', 1.06, -6, -0.22),
    ('演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf', 1.02, -5, -0.20),
]

NAME = '林疏影'
chars = list(NAME)
n = len(chars)

STRATS = [
    ('A 强行统一 dY无限', None),
    ('B dY上限1.35', 1.35),
    ('C dY上限1.55', 1.55),
]


def font_meta(src):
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
    for ch in chars:
        try:
            bb = f.getbbox(ch)
        except Exception:
            return None
        if not bb:
            return None
        ws.append((bb[2] - bb[0]) / 200.0)
    return ref, ws


def render(src, scaleX, slant, gap, dYcap):
    meta = font_meta(src)
    if not meta:
        return None
    ref, ws = meta
    shearAbs = abs(math.tan(math.radians(slant)))
    targetH = usableH * 0.94
    shearTotal = n * targetH * shearAbs
    sumW = sum(ws) * scaleX
    gapFactor = gap * (sumW / n) * (n - 1)
    size = (usableW - shearTotal) / max(sumW + gapFactor, 0.1)

    charW = [size * ws[i] * scaleX + size * ref * shearAbs for i in range(n)]
    totalW = sum(charW)
    gapPx = gap * (totalW / n)
    totalW += gapPx * (n - 1)

    dY = targetH / max(size * ref, 0.1)
    if totalW > usableW:
        k = usableW / totalW
        size *= k
        charW = [c * k for c in charW]
        totalW *= k
        dY = dY / k
    if dYcap is not None and dY > dYcap:
        dY = dYcap
    maxDY = usableH / max(size * ref, 0.1)
    if dY > maxDY:
        dY = maxDY

    visualH = size * ref * dY
    startX = padX + (usableW - totalW) / 2
    baselineY = H / 2 + visualH / 2

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    cursor = startX
    p = os.path.join(ROOT, src)

    for i in range(n):
        px = max(8, int(size * SCALE))
        try:
            font = ImageFont.truetype(p, px)
        except Exception:
            return None
        big = px * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        try:
            ImageDraw.Draw(c).text((big // 2, big // 2), chars[i], font=font,
                                   fill=INK + (255,), anchor='mm')
        except Exception:
            return None
        bb = c.getbbox()
        if not bb:
            return None
        c = c.crop(bb)
        w0, h0 = c.size

        shear = math.tan(math.radians(slant))
        a, cc, d = scaleX, shear, dY
        xs, ys = [], []
        for (qx, qy) in [(0, 0), (w0, 0), (0, h0), (w0, h0)]:
            xs.append(a * qx + cc * qy)
            ys.append(d * qy)
        minx, maxx = min(xs), max(xs)
        miny, maxy = min(ys), max(ys)
        nw, nh = max(1, int(math.ceil(maxx - minx))), max(1, int(math.ceil(maxy - miny)))
        out = Image.new('RGBA', (nw, nh), (0, 0, 0, 0))
        sp, dp = c.load(), out.load()
        for py in range(nh):
            Y = py + miny
            y = Y / d
            for qx in range(nw):
                x = (qx + minx - cc * y) / a
                xi, yi = int(round(x)), int(round(y))
                if 0 <= xi < w0 and 0 <= yi < h0:
                    dp[qx, py] = sp[xi, yi]

        cx = cursor + charW[i] / 2
        img.paste(out, (int(cx * SCALE - out.width / 2), int(baselineY * SCALE - out.height)), out)
        cursor += charW[i] + gapPx

    return img, visualH, dY


rows = []
for strat, cap in STRATS:
    for fname, src, sx, sl, gp in FONTS:
        r = render(src, sx, sl, gp, cap)
        if r:
            im, vh, dy = r
            rows.append((f'{strat} | {fname}', im, vh, dy))
            print(f'✓ {strat} / {fname}  h={vh:.0f}  dY={dy:.2f}')

if rows:
    sw = max(im.width for _, im, _, _ in rows) + 320
    sh = sum(im.height + 8 for _, im, _, _ in rows) + 16
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, '_fontwork', 'candidates2', 'ZCOOLXiaoWei.ttf'), 16)
    except Exception:
        lf = ImageFont.load_default()
    y = 8
    for label, im, vh, dy in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 310, y + im.height // 2 - 8), label, fill=(30, 30, 30), font=lf)
        d.text((sw - 310, y + im.height // 2 + 8), f'h={vh:.0f} dY={dy:.2f}', fill=(120, 120, 120), font=lf)
        y += im.height + 8
    out = os.path.join(OUT, 'strategy-compare.png')
    sheet.save(out)
    print('\n对比图:', out)
