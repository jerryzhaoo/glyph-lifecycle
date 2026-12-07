"""
把已下载的 20 款免费商用艺术字体全部渲染出来，含两种视图：
  A 原始字形（看清字体本身长什么样）
  B 套用艺术签几何后的效果（小程序里实际看到的样子）
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
DIR = os.path.join(ROOT, '_fontwork', 'artfonts')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (18, 26, 170)
BG = (255, 255, 255)
NAME = '林疏影'

# 签名几何（取 yibi 参数，代表「艺术签」观感）
GEO = dict(scaleX=1.5, scaleY=0.82, slant=-17, gap=-0.22, rise=0.06, sizeRatio=0.60,
           perChar=[1.12, 0.96, 1.04, 1.00])

FONTS = sorted([f for f in os.listdir(DIR) if f.endswith(('.ttf', '.otf'))])


def render_plain(font_path, size=100):
    """原始字形并排"""
    font = ImageFont.truetype(font_path, size)
    layers = []
    for ch in NAME:
        big = size * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        ImageDraw.Draw(c).text((big // 2, big // 2), ch, font=font, fill=INK + (255,), anchor='mm')
        bb = c.getbbox()
        if not bb:
            return None
        layers.append(c.crop(bb))
    maxh = max(l.height for l in layers)
    g = int(layers[0].width * -0.04)
    total = sum(l.width for l in layers) + g * (len(layers) - 1)
    img = Image.new('RGB', (total + 40, maxh + 40), BG)
    x = 20
    for l in layers:
        img.paste(l, (x, 20 + (maxh - l.height) // 2), l)
        x += l.width + g
    return img


def render_signed(font_path, W=340, H=165, SCALE=3):
    """套用签名几何"""
    chars = list(NAME)
    total = len(chars)
    padX = 18
    usableW = W - padX * 2
    R = 0.90

    sumU = sum(GEO['perChar'][min(i, 3)] * R * GEO['scaleX'] for i in range(total))
    sumU += GEO['gap'] * (sumU / total) * (total - 1)
    base = min(usableW / max(sumU, 0.1),
               (H * 0.94) / GEO['scaleY'] / 1.05,
               H * GEO['sizeRatio'])

    sizes = [base * GEO['perChar'][min(i, 3)] for i in range(total)]
    cw = [s * R * GEO['scaleX'] for s in sizes]
    gpx = GEO['gap'] * (base * R * GEO['scaleX'])
    tw = sum(cw) + gpx * (total - 1)

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    cursor = padX + (usableW - tw) / 2
    placed = []
    for i in range(total):
        size_px = int(sizes[i] * SCALE)
        font = ImageFont.truetype(font_path, max(8, size_px))
        big = size_px * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        ImageDraw.Draw(c).text((big // 2, big // 2), chars[i], font=font, fill=INK + (255,), anchor='mm')
        bb = c.getbbox()
        if not bb:
            return None
        c = c.crop(bb)
        w0, h0 = c.size

        # 仿射：横拉纵压 + 倾斜
        shear = math.tan(math.radians(GEO['slant']))
        a, cc, d = GEO['scaleX'], shear, GEO['scaleY']
        xs, ys = [], []
        for (px, py) in [(0, 0), (w0, 0), (0, h0), (w0, h0)]:
            xs.append(a * px + cc * py)
            ys.append(d * py)
        minx, maxx = min(xs), max(xs)
        miny, maxy = min(ys), max(ys)
        nw = max(1, int(math.ceil(maxx - minx)))
        nh = max(1, int(math.ceil(maxy - miny)))
        out = Image.new('RGBA', (nw, nh), (0, 0, 0, 0))
        src, dst = c.load(), out.load()
        for py in range(nh):
            for px in range(nw):
                Y = py + miny
                y = Y / d
                x = (px + minx - cc * y) / a
                xi, yi = int(round(x)), int(round(y))
                if 0 <= xi < w0 and 0 <= yi < h0:
                    dst[px, py] = src[xi, yi]

        cx = cursor + cw[i] / 2
        cy = H * 0.52 - H * GEO['rise'] * i
        img.paste(out, (int(cx * SCALE - out.width / 2), int(cy * SCALE - out.height / 2)), out)
        placed.append((cx, cy, cw[i], sizes[i]))
        cursor += cw[i] + gpx

    # 甩尾
    if placed:
        cx, cy, w, sz = placed[-1]
        sx = cx + w * 0.42
        sy = cy + sz * GEO['scaleY'] * 0.10
        length = base * 1.3 * 2.2
        lift = H * 0.16
        pts = [(sx + length * i / 48,
                sy - lift * (i / 48) ** 1.4 + math.sin(math.pi * i / 48) * base * 0.05)
               for i in range(49)]
        dr = ImageDraw.Draw(img)
        bw = base * 0.085
        for i in range(1, len(pts)):
            t = i / 48
            ww = bw * ((0.35 + (t / 0.1) * 0.65) if t < 0.1 else
                       (1 - (t - 0.1) * 0.3) if t < 0.75 else
                       0.8 * (1 - (t - 0.75) / 0.25 * 0.92))
            ww = max(0.5, ww)
            dr.line([(pts[i - 1][0] * SCALE, pts[i - 1][1] * SCALE),
                     (pts[i][0] * SCALE, pts[i][1] * SCALE)], fill=INK, width=max(1, int(ww)))
            r = ww / 2
            dr.ellipse([pts[i][0] * SCALE - r, pts[i][1] * SCALE - r,
                        pts[i][0] * SCALE + r, pts[i][1] * SCALE + r], fill=INK)
    return img


rows = []
for i, fname in enumerate(FONTS, 1):
    p = os.path.join(DIR, fname)
    label = fname.replace('.ttf', '').replace('.otf', '')
    try:
        plain = render_plain(p)
        signed = render_signed(p)
    except Exception as e:
        print(f'✗ {label}: {str(e)[:40]}')
        continue
    if plain is None or signed is None:
        print(f'✗ {label}: 缺字')
        continue
    # 统一高度
    ph = 90
    plain = plain.resize((int(plain.width * ph / plain.height), ph), Image.LANCZOS)
    sh = 110
    signed = signed.resize((int(signed.width * sh / signed.height), sh), Image.LANCZOS)
    rows.append((f'{i:02d}', label, plain, signed))
    print(f'✓ {i:02d} {label}')

if rows:
    plain_w = max(row[2].width for row in rows)
    signed_w = max(row[3].width for row in rows)
    row_h = max(max(row[2].height, row[3].height) for row in rows) + 12
    total_h = row_h * len(rows) + 30
    sheet = Image.new('RGB', (plain_w + signed_w + 400, total_h), (240, 240, 240))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(DIR, '44_手书体.ttf'), 15)
        lh = ImageFont.truetype(os.path.join(DIR, '44_手书体.ttf'), 17)
    except Exception:
        lf = lh = None

    y = 34
    d.text((30, 6), '左：原始字形', fill=(60, 60, 60), font=lh)
    d.text((plain_w + 60, 6), '右：套用艺术签几何后的效果', fill=(60, 60, 60), font=lh)
    for num, label, plain, signed in rows:
        d.text((8, y + 30), num, fill=(150, 150, 150), font=lf)
        d.text((30, y + 30), label, fill=(30, 30, 30), font=lf)
        sheet.paste(plain, (30, y))
        sheet.paste(signed, (plain_w + 60, y))
        y += row_h

    p = os.path.join(OUT, 'all-20-fonts.png')
    sheet.save(p)
    print(f'\n总表: {p}')
    print(f'共 {len(rows)} 款')
