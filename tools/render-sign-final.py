"""渲染 3 款签名字体的最终效果"""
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
TH = contentH * 0.78

DL = r'C:\Users\jerry\Downloads'
FONTS = [
    ('经典个性签名', os.path.join(DL, '经典.ttf'), 1.00, 1.00, 0, -0.10),
    ('Aa温柔', os.path.join(DL, '温柔.ttf'), 1.00, 1.00, 0, -0.06),
    ('阿美手写', os.path.join(DL, '阿美.ttf'), 1.00, 1.00, 0, -0.05),
]

NAMES = ['林疏影', '李易峰', '苏云谦']


def render(name, src, vScale, scaleX, slant, gap):
    if not os.path.exists(src):
        return None
    chars = list(name)
    n = len(chars)

    try:
        probe = ImageFont.truetype(src, 200)
    except Exception:
        return None

    ref = None
    for rc in ['国', '田', '日', '永']:
        try:
            bb = probe.getbbox(rc)
            if bb and bb[3] > bb[1]:
                ref = (bb[3] - bb[1]) / 200.0
                break
        except Exception:
            continue
    if ref is None:
        return None

    ws = []
    for ch in chars:
        bb = probe.getbbox(ch)
        if not bb:
            return None
        ws.append((bb[2] - bb[0]) / 200.0)

    shearAbs = abs(math.tan(math.radians(slant)))
    size = (TH * vScale) / max(ref, 0.1)
    dY = 1.0

    sumW = sum(ws) * scaleX
    gapFactor = gap * (sumW / n) * (n - 1)
    needW = size * (sumW + gapFactor + n * shearAbs * 0.8)

    hShrink = 1.0
    if needW > contentW:
        hShrink = contentW / needW
        if hShrink < 0.70:
            hShrink = 0.70

    effScaleX = scaleX * hShrink
    charW = [size * ws[i] * effScaleX + size * ref * dY * shearAbs * hShrink for i in range(n)]
    totalW = sum(charW)
    gapPx = gap * (totalW / n)
    totalW += gapPx * (n - 1)

    visualH = size * ref * dY
    startX = padX + (usableW - totalW) / 2
    baselineY = H / 2 + visualH / 2

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    cursor = startX

    for i in range(n):
        px = max(8, int(size * SCALE))
        try:
            font = ImageFont.truetype(src, px)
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

    return img, size, visualH


rows = []
print('=== 3 款签名字体最终效果 ===\n')
for fname, src, vs, sx, sl, gp in FONTS:
    for name in NAMES:
        r = render(name, src, vs, sx, sl, gp)
        if r:
            im, sz, vh = r
            rows.append((f'{fname} · {name}', im))
            print(f'✓ {fname:14s} {name:6s} 字号={sz:6.1f} 字高={vh:5.1f}')

if rows:
    sw = max(im.width for _, im in rows) + 280
    sh = sum(im.height + 8 for _, im in rows) + 16
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, r'_fontwork\candidates2\ZCOOLXiaoWei.ttf'), 17)
    except Exception:
        lf = ImageFont.load_default()
    y = 8
    for label, im in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 270, y + im.height // 2 - 8), label, fill=(30, 30, 30), font=lf)
        y += im.height + 8
    out = os.path.join(OUT, 'sign-fonts-final.png')
    sheet.save(out)
    print('\n效果图:', out)
