"""渲染 4 款字体，确认没有甩尾横线"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (25, 23, 22)
BG = (253, 251, 246)
SCALE = 3
NAME = '林疏影'
W, H = 340, 165

FONTS = [
    ('芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf', 1.08, 0.92, -11, -0.10),
    ('柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf', 1.14, 0.90, -13, -0.18),
    ('鸿雷拙书简体', r'_fontwork\artfonts\31_鸿雷拙书简体.ttf', 1.22, 0.84, -19, -0.28),
    ('演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf', 1.10, 0.88, -16, -0.14),
]


def render(name, src, scaleX, scaleY, slant, gap):
    p = os.path.join(ROOT, src)
    if not os.path.exists(p):
        return None
    chars = list(name)
    total = len(chars)
    perChar = [1.06, 0.98, 1.03, 1.00]

    try:
        probe = ImageFont.truetype(p, 100)
    except Exception:
        return None

    # 实测字宽比
    ratios = []
    for ch in chars:
        try:
            bb = probe.getbbox(ch)
        except Exception:
            # 某些超大字体（如鸿雷拙书简体 6.3MB）PIL 的 FreeType 会报
            # "too many function definitions"，真机上正常
            return None
        if not bb or bb[2] - bb[0] <= 0:
            return None
        ratios.append((bb[2] - bb[0]) / 100)

    padX, padY = 14, 10
    usableW = W - padX * 2
    usableH = H - padY * 2
    shearAbs = abs(math.tan(math.radians(slant)))

    sumU = 0
    for i in range(total):
        mul = perChar[min(i, 3)]
        sumU += mul * ratios[i] * scaleX + mul * scaleY * shearAbs
    sumU += gap * (sumU / total) * (total - 1)

    base = usableW / max(sumU, 0.1)
    byH = usableH / max(scaleY, 0.1)
    base = min(base, byH)

    sizes = [base * perChar[min(i, 3)] for i in range(total)]
    cw = [s * r * scaleX + s * scaleY * shearAbs for s, r in zip(sizes, ratios)]
    gpx = gap * (base * ratios[0] * scaleX)
    tw = sum(cw) + gpx * (total - 1)

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    cursor = padX + (usableW - tw) / 2

    for i in range(total):
        size = max(8, int(sizes[i] * SCALE))
        try:
            font = ImageFont.truetype(p, size)
        except Exception:
            return None
        big = size * 3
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
        a, cc, d = scaleX, shear, scaleY
        xs, ys = [], []
        for (px, py) in [(0, 0), (w0, 0), (0, h0), (w0, h0)]:
            xs.append(a * px + cc * py)
            ys.append(d * py)
        minx, maxx = min(xs), max(xs)
        miny, maxy = min(ys), max(ys)
        nw, nh = max(1, int(math.ceil(maxx - minx))), max(1, int(math.ceil(maxy - miny)))
        out = Image.new('RGBA', (nw, nh), (0, 0, 0, 0))
        s_px, d_px = c.load(), out.load()
        for py in range(nh):
            Y = py + miny
            y = Y / d
            for px in range(nw):
                x = (px + minx - cc * y) / a
                xi, yi = int(round(x)), int(round(y))
                if 0 <= xi < w0 and 0 <= yi < h0:
                    d_px[px, py] = s_px[xi, yi]

        cx = cursor + cw[i] / 2
        cy = H / 2
        img.paste(out, (int(cx * SCALE - out.width / 2), int(cy * SCALE - out.height / 2)), out)
        cursor += cw[i] + gpx

    return img


rows = []
for name, src, sx, sy, sl, gp in FONTS:
    im = render(NAME, src, sx, sy, sl, gp)
    if im:
        rows.append((name, im))
        print('✓', name)
    else:
        print('✗', name, '(字体过大或异常，跳过)')

if rows:
    sheetW = max(im.width for _, im in rows) + 220
    sheetH = sum(im.height + 14 for _, im in rows) + 20
    sheet = Image.new('RGB', (sheetW, sheetH), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, '_fontwork', 'candidates2', 'ZCOOLXiaoWei.ttf'), 22)
    except Exception:
        lf = ImageFont.load_default()

    y = 10
    for name, im in rows:
        sheet.paste(im, (0, y))
        d.text((sheetW - 195, y + im.height // 2 - 11), name, fill=(30, 30, 30), font=lf)
        y += im.height + 14

    p = os.path.join(OUT, 'no-swash-4fonts.png')
    sheet.save(p)
    print('\n效果图:', p)
