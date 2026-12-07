"""验证全局统一字高方案：4 款字体字高必须完全相等"""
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

FONTS = [
    ('芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf', 1.00, -4, -0.38),
    ('柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf', 1.00, -5, -0.38),
    ('演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf', 1.00, -5, -0.42),
]

NAME = '林疏影'


def render(name, src, scaleX, slant, gap):
    p = os.path.join(ROOT, src)
    if not os.path.exists(p):
        return None
    chars = list(name)
    n = len(chars)

    try:
        probe = ImageFont.truetype(p, 200)
    except Exception:
        return None

    ref = None
    for rc in ['国', '田', '日']:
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
    size = TH / max(ref, 0.1)
    dY = 1.0

    sumW = sum(ws) * scaleX
    gapFactor = gap * (sumW / n) * (n - 1)
    needW = size * (sumW + gapFactor + n * shearAbs * 0.8)

    hShrink = 1.0
    if needW > contentW:
        hShrink = contentW / needW
        if hShrink < 0.72:
            hShrink = 0.72

    effScaleX = scaleX * hShrink
    charW = [size * ws[i] * effScaleX + size * ref * dY * shearAbs * hShrink for i in range(n)]
    totalW = sum(charW)
    gapPx = gap * (totalW / n)
    totalW += gapPx * (n - 1)

    finalH = size * ref * dY
    startX = padX + (usableW - totalW) / 2
    baselineY = H / 2 + finalH / 2

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    cursor = startX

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

    return img, size, finalH, totalW, ref, hShrink


rows = []
print('=== 全局统一字高验证（TH = %.1f px）===\n' % TH)
for fname, src, sx, sl, gp in FONTS:
    r = render(NAME, src, sx, sl, gp)
    if r:
        im, sz, fh, tw, ref, hs = r
        rows.append((fname, im, fh))
        print(f'{fname:12s} 墨迹比={ref:.3f} 字号={sz:6.1f} 字高={fh:5.1f}px 总宽={tw:5.1f} 横向压缩={hs:.2f}')

if rows:
    hs2 = [x[2] for x in rows]
    diff = (max(hs2) - min(hs2)) / max(hs2) * 100
    print(f'\n字高范围: {min(hs2):.2f} ~ {max(hs2):.2f}px  差异 {diff:.2f}%  {"✓ 完全统一" if diff < 1 else "✗ 不统一"}')

    sw = max(im.width for _, im, _ in rows) + 220
    sh = sum(im.height + 10 for _, im, _ in rows) + 16
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, '_fontwork', 'candidates2', 'ZCOOLXiaoWei.ttf'), 17)
    except Exception:
        lf = ImageFont.load_default()
    y = 8
    for fname, im, fh in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 210, y + im.height // 2 - 8), fname, fill=(30, 30, 30), font=lf)
        d.text((sw - 210, y + im.height // 2 + 10), f'h={fh:.0f}', fill=(120, 120, 120), font=lf)
        y += im.height + 10
    out = os.path.join(OUT, 'unified-final2.png')
    sheet.save(out)
    print('\n效果图:', out)
