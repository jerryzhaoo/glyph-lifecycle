"""验证新版渲染：统一高度 + 统一基线 + 统一倾斜"""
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

# 与 signatureStyles.js 一致
FONTS = [
    ('芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf', 1.04, 0.96, -6, -0.06),
    ('柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf', 1.06, 0.95, -7, -0.10),
    ('演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf', 1.08, 0.95, -8, -0.08),
]


def render(name, src, scaleX, scaleY, slant, gap):
    p = os.path.join(ROOT, src)
    if not os.path.exists(p):
        return None
    chars = list(name)
    n = len(chars)
    padX, padY = 16, 12
    usableW = W - padX * 2
    usableH = H - padY * 2
    shearAbs = abs(math.tan(math.radians(slant)))

    # 1. 逐字实测墨迹尺寸（PIL 用 getbbox 测量真实墨迹）
    metrics = []
    try:
        probe = ImageFont.truetype(p, 200)
    except Exception:
        return None
    for ch in chars:
        try:
            bb = probe.getbbox(ch)
        except Exception:
            return None
        if not bb:
            return None
        w = (bb[2] - bb[0]) / 200.0
        h = (bb[3] - bb[1]) / 200.0
        metrics.append({'w': w, 'h': h})

    # 2. 统一目标字高
    targetH = usableH

    # 3. 由目标高度反推每字字号
    sizes = [targetH / max(m['h'], 0.1) for m in metrics]

    # 4. 计算总宽
    charW = [sizes[i] * metrics[i]['w'] * scaleX + sizes[i] * metrics[i]['h'] * shearAbs
             for i in range(n)]
    totalW = sum(charW)
    avgW = totalW / n
    gapPx = gap * avgW
    totalW += gapPx * (n - 1)

    # 5. 超宽等比缩小
    if totalW > usableW:
        k = usableW / totalW
        sizes = [s * k for s in sizes]
        charW = [c * k for c in charW]
        totalW *= k
        targetH *= k

    # 6. 统一基线
    startX = padX + (usableW - totalW) / 2
    baselineY = H / 2 + (targetH * scaleY) / 2

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    cursor = startX

    for i in range(n):
        size = max(8, int(sizes[i] * SCALE))
        try:
            font = ImageFont.truetype(p, size)
        except Exception:
            return None
        big = size * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        try:
            # 以墨迹包围盒左上为基准绘制
            ImageDraw.Draw(c).text((big // 2, big // 2), chars[i], font=font,
                                   fill=INK + (255,), anchor='mm')
        except Exception:
            return None
        bb = c.getbbox()
        if not bb:
            return None
        c = c.crop(bb)
        w0, h0 = c.size

        # 横拉纵压 + 倾斜
        shear = math.tan(math.radians(slant))
        a, cc, d = scaleX, shear, scaleY
        xs, ys = [], []
        for (px, py) in [(0, 0), (w0, 0), (0, h0), (w0, h0)]:
            xs.append(a * px + cc * py)
            ys.append(d * py)
        minx, maxx = min(xs), max(xs)
        miny, maxy = min(ys), max(ys)
        nw = max(1, int(math.ceil(maxx - minx)))
        nh = max(1, int(math.ceil(maxy - miny)))
        out = Image.new('RGBA', (nw, nh), (0, 0, 0, 0))
        sp, dp = c.load(), out.load()
        for py in range(nh):
            Y = py + miny
            y = Y / d
            for px in range(nw):
                x = (px + minx - cc * y) / a
                xi, yi = int(round(x)), int(round(y))
                if 0 <= xi < w0 and 0 <= yi < h0:
                    dp[px, py] = sp[xi, yi]

        # 统一基线：字底部对齐 baselineY
        cx = cursor + charW[i] / 2
        bottom = baselineY * SCALE
        img.paste(out, (int(cx * SCALE - out.width / 2), int(bottom - out.height)), out)
        cursor += charW[i] + gapPx

    return img


rows = []
for name, src, sx, sy, sl, gp in FONTS:
    im = render(NAME, src, sx, sy, sl, gp)
    if im:
        rows.append((name, im))
        print('✓', name)
    else:
        print('✗', name, '(字体过大，PIL 无法渲染)')

if rows:
    sw = max(im.width for _, im in rows) + 200
    sh = sum(im.height + 12 for _, im in rows) + 16
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, '_fontwork', 'candidates2', 'ZCOOLXiaoWei.ttf'), 20)
    except Exception:
        lf = ImageFont.load_default()
    y = 8
    for name, im in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 175, y + im.height // 2 - 10), name, fill=(30, 30, 30), font=lf)
        y += im.height + 12
    out = os.path.join(OUT, 'unified-3fonts.png')
    sheet.save(out)
    print('\n效果图:', out)
