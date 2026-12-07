"""对比三种归一化策略，看哪种视觉最自然

A. 固定字号（不归一化）—— 保持字体原设计，但字高会有自然差异
B. 逐字等高归一化 —— 强行让每个字一样高，会导致笔画少的字被拉伸
C. 字体级归一化（当前）—— 按字体平均比例，同字体内部保持自然差异

用「林疏影」「王小明」两个名字对比，因为「王小明」的字高差异最大（35%）。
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
padX, padY = 16, 10
usableW = W - padX * 2
usableH2 = H - padY * 2 - 10
CONTENT_SCALE = 0.88
contentW = usableW * CONTENT_SCALE
contentH = usableH2 * CONTENT_SCALE

FONTS = [
    ('柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf', 1.00, -5, -0.38),
]

NAMES = ['林疏影', '王小明', '李易峰']


def render(name, src, scaleX, slant, gap, mode):
    p = os.path.join(ROOT, src)
    if not os.path.exists(p):
        return None
    chars = list(name)
    n = len(chars)

    try:
        probe = ImageFont.truetype(p, 200)
    except Exception:
        return None

    # 字体参考高比
    refs = []
    for rc in ['国', '田', '日', '永']:
        try:
            bb = probe.getbbox(rc)
            if bb and bb[3] > bb[1]:
                refs.append((bb[3] - bb[1]) / 200.0)
        except Exception:
            continue
    refInk = sum(refs) / len(refs) if refs else 0.88

    # 逐字实测
    ws, hs = [], []
    for ch in chars:
        bb = probe.getbbox(ch)
        if not bb:
            return None
        ws.append((bb[2] - bb[0]) / 200.0)
        hs.append((bb[3] - bb[1]) / 200.0)

    shearAbs = abs(math.tan(math.radians(slant)))
    TH = contentH * 0.78

    if mode == 'A':  # 固定字号
        size = TH / refInk
        sizes = [size] * n
    elif mode == 'B':  # 逐字等高
        sizes = [TH / max(h, 0.1) for h in hs]
        size = sum(sizes) / n
    else:  # C 字体级（当前）
        size = TH / refInk
        sizes = [size] * n

    dY = 1.0

    # 宽度
    preW = [sizes[i] * ws[i] * scaleX for i in range(n)]
    needW = sum(preW)
    avgW = needW / n
    needW += gap * avgW * (n - 1)
    needW += TH * shearAbs * n * 0.8

    hShrink = 1.0
    if needW > contentW:
        hShrink = contentW / needW
        if hShrink < 0.70:
            hShrink = 0.70

    effScaleX = scaleX * hShrink
    charW = [sizes[i] * ws[i] * effScaleX + sizes[i] * hs[i] * dY * shearAbs * hShrink for i in range(n)]
    totalW = sum(charW)
    gapPx = gap * (totalW / n)
    totalW += gapPx * (n - 1)

    # 基线：用最大的字高居中
    maxH = max(sizes[i] * hs[i] * dY for i in range(n))
    startX = padX + (usableW - totalW) / 2
    baselineY = H / 2 + maxH / 2

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    cursor = startX

    for i in range(n):
        px = max(8, int(sizes[i] * SCALE))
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

        shear = math.tan(math.radians(slant)) * hShrink
        a, cc, d = effScaleX, shear, dY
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

    return img


MODES = [('A 固定字号', 'A'), ('B 逐字等高', 'B'), ('C 字体级(当前)', 'C')]
rows = []
for mn, mode in MODES:
    for name in NAMES:
        for fname, src, sx, sl, gp in FONTS:
            im = render(name, src, sx, sl, gp, mode)
            if im:
                rows.append((f'{mn} · {name}', im))
                print(f'✓ {mn} / {name}')

if rows:
    sw = max(im.width for _, im in rows) + 260
    sh = sum(im.height + 8 for _, im in rows) + 16
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, '_fontwork', 'candidates2', 'ZCOOLXiaoWei.ttf'), 16)
    except Exception:
        lf = ImageFont.load_default()
    y = 8
    for label, im in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 250, y + im.height // 2 - 8), label, fill=(30, 30, 30), font=lf)
        y += im.height + 8
    out = os.path.join(OUT, 'norm-compare.png')
    sheet.save(out)
    print('\n对比图:', out)
