"""用真实字体渲染，验证视觉高度统一"""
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

FONTS = [
    ('芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf', 1.04, -5, -0.04),
    ('柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf', 1.10, -6, -0.08),
    ('演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf', 1.06, -6, -0.06),
]

NAMES = ['林疏影', '李易峰', '欧阳修之']


def render_name(name, src, scaleX, slant, gap):
    p = os.path.join(ROOT, src)
    if not os.path.exists(p):
        return None
    chars = list(name)
    n = len(chars)
    padX, padY = 18, 12
    usableW = W - padX * 2
    usableH = H - padY * 2
    shearAbs = abs(math.tan(math.radians(slant)))

    # 1. 该字体的标准墨迹比例（用「国」等参考字测）
    ref_ink = None
    for rc in ['国', '田', '日']:
        try:
            f = ImageFont.truetype(p, 200)
            bb = f.getbbox(rc)
            if bb:
                ref_ink = (bb[3] - bb[1]) / 200.0
                break
        except Exception:
            continue
    if ref_ink is None:
        return None

    # 2. 逐字宽度
    try:
        probe = ImageFont.truetype(p, 200)
    except Exception:
        return None
    wRatios = []
    for ch in chars:
        try:
            bb = probe.getbbox(ch)
        except Exception:
            return None
        if not bb:
            return None
        wRatios.append((bb[2] - bb[0]) / 200.0)

    # 3. 目标字高
    targetH = usableH * 0.94

    # 4. 宽度约束定字号
    shearTotal = n * targetH * shearAbs
    sumW = sum(wRatios) * scaleX
    gapFactor = gap * (sumW / n) * (n - 1)
    size = (usableW - shearTotal) / max(sumW + gapFactor, 0.1)

    # 5. dY 由高度补偿反推
    dY = targetH / max(size * ref_ink, 0.1)

    # 6. 字符宽度与总宽
    charW = [size * wRatios[i] * scaleX + size * ref_ink * dY * shearAbs for i in range(n)]
    totalW = sum(charW)
    avgW = totalW / n
    gapPx = gap * avgW
    totalW += gapPx * (n - 1)

    # 7. 超宽补偿
    if totalW > usableW:
        k = usableW / totalW
        size *= k
        charW = [c * k for c in charW]
        totalW *= k
        dY = dY / k
        maxDY = usableH / max(size * ref_ink, 0.1)
        if dY > maxDY:
            dY = maxDY

    # 8. 统一基线
    startX = padX + (usableW - totalW) / 2
    visualH = size * ref_ink * dY
    baselineY = H / 2 + visualH / 2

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
        bottom = baselineY * SCALE
        img.paste(out, (int(cx * SCALE - out.width / 2), int(bottom - out.height)), out)
        cursor += charW[i] + gapPx

    return img, visualH


rows = []
for name in NAMES:
    for fname, src, sx, sl, gp in FONTS:
        res = render_name(name, src, sx, sl, gp)
        if res:
            im, vh = res
            rows.append((name + ' · ' + fname, im, vh))
            print(f'✓ {name} · {fname}  视觉高={vh:.1f}')

if rows:
    sw = max(im.width for _, im, _ in rows) + 260
    sh = sum(im.height + 10 for _, im, _ in rows) + 16
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, '_fontwork', 'candidates2', 'ZCOOLXiaoWei.ttf'), 17)
    except Exception:
        lf = ImageFont.load_default()
    y = 8
    for label, im, vh in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 255, y + im.height // 2 - 8), label[:16], fill=(30, 30, 30), font=lf)
        d.text((sw - 255, y + im.height // 2 + 10), f'h={vh:.0f}px', fill=(120, 120, 120), font=lf)
        y += im.height + 10
    out = os.path.join(OUT, 'unified-final.png')
    sheet.save(out)
    print('\n效果图:', out)

    hs = [vh for _, _, vh in rows]
    print(f'视觉高范围: {min(hs):.1f} ~ {max(hs):.1f}  px')
