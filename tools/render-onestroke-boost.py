"""渲染强化后的「一笔连笔」vs「经典个性签名」，确认肉眼可辨"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
DL = r'C:\Users\jerry\Downloads'
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (25, 30, 120)
BG = (253, 251, 246)
W, H = 340, 165
SCALE = 3
CONTENT_SCALE = 0.88
SRC = os.path.join(DL, '经典.ttf')

NAME = '林疏影'
chars = list(NAME)
n = len(chars)


def poly_stroke(draw, pts, widths, color, scale):
    m = len(pts)
    if m < 2:
        return
    left, right = [], []
    for i in range(m):
        if i == 0:
            dx, dy = pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]
        elif i == m - 1:
            dx, dy = pts[-1][0] - pts[-2][0], pts[-1][1] - pts[-2][1]
        else:
            dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        ln = math.hypot(dx, dy) or 1
        nx, ny = -dy / ln, dx / ln
        hw = widths[i] / 2
        left.append((pts[i][0] + nx * hw, pts[i][1] + ny * hw))
        right.append((pts[i][0] - nx * hw, pts[i][1] - ny * hw))
    poly = left + right[::-1]
    draw.polygon([(p[0] * scale, p[1] * scale) for p in poly], fill=color)


def render(vScale, gap, riseRatio, oneStroke, overhang, tail, widthRatio):
    try:
        probe = ImageFont.truetype(SRC, 200)
    except Exception:
        return None

    padX, padY = 16, 10
    usableW = W - padX * 2
    usableH2 = H - padY * 2 - 10
    contentW = usableW * CONTENT_SCALE
    contentH = usableH2 * CONTENT_SCALE

    refs = []
    for rc in ['国', '田', '日', '永']:
        bb = probe.getbbox(rc)
        if bb and bb[3] > bb[1]:
            refs.append((bb[3] - bb[1]) / 200.0)
    refInk = sum(refs) / len(refs) if refs else 0.88

    ws = []
    for ch in chars:
        bb = probe.getbbox(ch)
        if not bb:
            return None
        ws.append((bb[2] - bb[0]) / 200.0)

    TH = contentH * 0.80
    size = (TH * vScale) / max(refInk, 0.1)
    dY = 1.0

    sumW = sum(ws)
    gapFactor = gap * (sumW / n) * (n - 1)
    needW = size * (sumW + gapFactor)
    hShrink = 1.0
    if needW > contentW:
        hShrink = max(0.72, contentW / needW)

    charW = [size * ws[i] * hShrink for i in range(n)]
    totalW = sum(charW)
    gapPx = gap * (totalW / n)
    totalW += gapPx * (n - 1)

    visualH = size * refInk * dY
    startX = padX + (usableW - totalW) / 2

    rise = riseRatio * size
    baselines = []
    for i in range(n):
        off = (i - (n - 1) / 2) * rise
        baselines.append(H / 2 + visualH / 2 - off)

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    draw = ImageDraw.Draw(img)

    if oneStroke:
        x0 = startX - size * overhang
        y0 = baselines[0] + size * 0.10
        x1 = startX + totalW + size * tail
        y1 = baselines[-1] - visualH - size * 0.05
        steps = 100
        pts, widths = [], []
        baseW = size * widthRatio
        for i in range(steps + 1):
            t = i / steps
            px = x0 + (x1 - x0) * t
            py = y0 + (y1 - y0) * (t ** 0.85) - math.sin(math.pi * t) * size * 0.035
            pts.append((px, py))
            if t < 0.04:
                w = baseW * (0.2 + (t / 0.04) * 1.05)
            elif t < 0.5:
                w = baseW * (1.25 + (t - 0.04) * 0.2)
            elif t < 0.9:
                w = baseW * 1.34 * (1 - (t - 0.5) * 0.55)
            else:
                w = baseW * 1.34 * 0.45 * (1 - (t - 0.9) / 0.1 * 0.97)
            widths.append(max(0.3, w))
        poly_stroke(draw, pts, widths, INK, SCALE)

        # 起笔钩
        hl = size * 0.30
        hp, hw2 = [], []
        for i in range(21):
            t = i / 20
            hp.append((x0 - hl * t, y0 + hl * 0.55 * t - math.sin(math.pi * t) * size * 0.03))
            hw2.append(max(0.3, baseW * 1.3 * (1 - t * 0.92)))
        poly_stroke(draw, hp[::-1], hw2[::-1], INK, SCALE)

    cursor = startX
    for i in range(n):
        px = max(8, int(size * SCALE))
        try:
            font = ImageFont.truetype(SRC, px)
        except Exception:
            return None
        big = px * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        ImageDraw.Draw(c).text((big // 2, big // 2), chars[i], font=font,
                               fill=INK + (255,), anchor='mm')
        bb = c.getbbox()
        if not bb:
            return None
        c = c.crop(bb)
        cx = cursor + charW[i] / 2
        img.paste(c, (int(cx * SCALE - c.width / 2),
                      int(baselines[i] * SCALE - c.height)), c)
        cursor += charW[i] + gapPx

    return img


CASES = [
    ('经典个性签名（无算法）', dict(vScale=1.00, gap=0.00, riseRatio=0, oneStroke=False,
                              overhang=0, tail=0, widthRatio=0)),
    ('一笔连笔（强化后）', dict(vScale=0.86, gap=-0.04, riseRatio=0.085, oneStroke=True,
                          overhang=0.34, tail=0.70, widthRatio=0.055)),
]

rows = []
for label, kw in CASES:
    im = render(**kw)
    if im:
        rows.append((label, im))
        print('✓', label)

if rows:
    sw = max(im.width for _, im in rows) + 300
    sh = sum(im.height + 10 for _, im in rows) + 16
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, r'_fontwork\candidates2\ZCOOLXiaoWei.ttf'), 16)
    except Exception:
        lf = ImageFont.load_default()
    y = 8
    for label, im in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 290, y + im.height // 2 - 8), label, fill=(30, 30, 30), font=lf)
        y += im.height + 10
    out = os.path.join(OUT, 'onestroke-boost.png')
    sheet.save(out)
    print('\n对比图:', out)
