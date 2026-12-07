"""直接渲染 19 款字体的艺术签效果，输出成图片给用户看

跳过小程序的所有限制（包体积、loadFontFace），纯 Python 渲染。
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
REFDIR = os.path.join(ROOT, '_fontwork', 'candidates2')
ARTDIR = os.path.join(ROOT, '_fontwork', 'artfonts')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (18, 26, 170)
BG = (248, 245, 238)  # 宣纸色，接近小程序实际背景
SCALE = 3

# 19 款字体：文件名 → (中文名, 分组)
FONTS = [
    # artfonts 目录
    ('28_仓耳周珂正大榜书.ttf', '仓耳周珂正大榜书', 'artfonts'),
    ('36_演示佛系体.ttf', '演示佛系体', 'artfonts'),
    ('30_鸿雷行书简体.otf', '鸿雷行书简体', 'artfonts'),
    ('35_演示秋鸿楷.ttf', '演示秋鸿楷', 'artfonts'),
    ('32_演示悠然小楷.ttf', '演示悠然小楷', 'artfonts'),
    ('79_中华薪火体.ttf', '中华薪火体', 'artfonts'),
    ('34_演示春风楷.ttf', '演示春风楷', 'artfonts'),
    ('33_演示夏行楷.ttf', '演示夏行楷', 'artfonts'),
    ('39_阿里妈妈刀隶体.ttf', '阿里妈妈刀隶体', 'artfonts'),
    ('31_鸿雷拙书简体.ttf', '鸿雷拙书简体', 'artfonts'),
    ('49_江西拙楷.ttf', '江西拙楷', 'artfonts'),
    ('44_手书体.ttf', '手书体', 'artfonts'),
    ('57_云峰飞云体.ttf', '云峰飞云体', 'artfonts'),
    ('37_阿里妈妈东方大楷.ttf', '阿里妈妈东方大楷', 'artfonts'),
    ('71_飞花宋体.ttf', '飞花宋体', 'artfonts'),
    ('72_猴尊宋体.ttf', '猴尊宋体', 'artfonts'),
    ('45_沐瑶软笔手写体.ttf', '沐瑶软笔手写体', 'artfonts'),
    ('51_三极行楷简体-粗.ttf', '三极行楷简体粗', 'artfonts'),
    ('58_云峰寒蝉体.ttf', '云峰寒蝉体', 'artfonts'),
]

NAMES = ['林疏影', '李易峰']


def render_signed(font_path, name, W=340, H=165):
    """渲染艺术签效果（与小程序参数一致）"""
    chars = list(name)
    total = len(chars)
    if total == 0:
        return None

    # 用与 signatureStyles.js yibi 接近的参数
    scaleX, scaleY, slant, gap, rise = 1.16, 0.88, -13, -0.20, 0.05
    perChar = [1.10, 0.97, 1.03, 1.00]

    # 实测字宽比
    try:
        probe_font = ImageFont.truetype(font_path, 100)
    except Exception:
        return None
    ink_ratios = []
    for ch in chars:
        try:
            bb = probe_font.getbbox(ch)
            if bb[2] - bb[0] <= 0:
                return None
            ink_ratios.append((bb[2] - bb[0]) / 100)
        except Exception:
            return None

    padX, padY = 14, 10
    usableW = W - padX * 2
    usableH = H - padY * 2
    shearAbs = abs(math.tan(math.radians(slant)))

    sumUnits = 0
    for i in range(total):
        mul = perChar[min(i, 3)]
        sumUnits += mul * ink_ratios[i] * scaleX + mul * scaleY * shearAbs
    sumUnits += gap * (sumUnits / total) * (total - 1)

    baseSize = usableW / max(sumUnits, 0.1)
    riseTotal = abs(rise) * H * (total - 1)
    heightAvail = max(usableH - riseTotal, usableH * 0.55)
    baseSize = min(baseSize, heightAvail / max(scaleY, 0.1))

    sizes = [baseSize * perChar[min(i, 3)] for i in range(total)]
    charW = [s * r * scaleX + s * scaleY * shearAbs for s, r in zip(sizes, ink_ratios)]
    gapPx = gap * (baseSize * ink_ratios[0] * scaleX)
    totalW = sum(charW) + gapPx * (total - 1)

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    baseY = H / 2
    cursor = padX + (usableW - totalW) / 2

    for i in range(total):
        size_px = max(8, int(sizes[i] * SCALE))
        try:
            font = ImageFont.truetype(font_path, size_px)
        except Exception:
            return None

        big = size_px * 3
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
        src, dst = c.load(), out.load()
        for py in range(nh):
            Y = py + miny
            y = Y / d
            for px in range(nw):
                x = (px + minx - cc * y) / a
                xi, yi = int(round(x)), int(round(y))
                if 0 <= xi < w0 and 0 <= yi < h0:
                    dst[px, py] = src[xi, yi]

        cx = cursor + charW[i] / 2
        cy = baseY - H * rise * (i - (total - 1) / 2)
        img.paste(out, (int(cx * SCALE - out.width / 2),
                        int(cy * SCALE - out.height / 2)), out)
        cursor += charW[i] + gapPx

    # 甩尾
    if total > 0:
        lastCx = None
        cursor2 = padX + (usableW - totalW) / 2
        for i in range(total):
            lastCx = cursor2 + charW[i] / 2
            cursor2 += charW[i] + gapPx
        lastCy = baseY - H * rise * (total - 1 - (total - 1) / 2)

        sx = lastCx + charW[-1] * 0.40
        sy = lastCy + sizes[-1] * scaleY * 0.08
        length = baseSize * 1.10 * 2.0
        lift = H * 0.13
        pts = [(sx + length * i / 40,
                sy - lift * (i / 40) ** 1.4 + math.sin(math.pi * i / 40) * baseSize * 0.04)
               for i in range(41)]
        dr = ImageDraw.Draw(img)
        bw = baseSize * 0.055
        for i in range(1, len(pts)):
            t = i / 40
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


# 逐个渲染
rows = []
for fname, cn, srcdir in FONTS:
    d = ARTDIR if srcdir == 'artfonts' else REFDIR
    p = os.path.join(d, fname)
    if not os.path.exists(p):
        print(f'✗ 缺文件: {fname}')
        continue
    try:
        imgs = []
        ok = True
        for nm in NAMES:
            r = render_signed(p, nm)
            if r is None:
                ok = False
                break
            imgs.append(r)
        if not ok:
            print(f'✗ {cn}: 渲染失败（缺字或字体异常）')
            continue
        rows.append((cn, imgs))
        print(f'✓ {cn}')
    except Exception as e:
        print(f'✗ {cn}: {str(e)[:50]}')

print(f'\n成功渲染 {len(rows)} 款')

if rows:
    # 拼接：每行一个字体，左「林疏影」右「李易峰」
    imgW = max(im[0].width for _, im in rows)
    imgH = max(im[0].height for _, im in rows)
    labelW = 240
    rowH = imgH + 16
    sheet = Image.new('RGB', (labelW + imgW * len(NAMES) + 40, rowH * len(rows) + 60), (235, 232, 226))
    d = ImageDraw.Draw(sheet)

    try:
        lf = ImageFont.truetype(os.path.join(ARTDIR, '44_手书体.ttf'), 22)
    except Exception:
        lf = ImageFont.load_default()

    # 表头
    d.text((10, 16), f'共 {len(rows)} 款字体', fill=(60, 60, 60), font=lf)
    for ci, nm in enumerate(NAMES):
        d.text((labelW + ci * imgW + 20, 16), nm, fill=(60, 60, 60), font=lf)

    y = 50
    for cn, imgs in rows:
        d.text((10, y + imgH // 2 - 12), cn, fill=(30, 30, 30), font=lf)
        for ci, im in enumerate(imgs):
            sheet.paste(im, (labelW + ci * imgW + 10, y))
        y += rowH

    outpath = os.path.join(OUT, 'ALL-FONTS-preview.png')
    sheet.save(outpath)
    print(f'\n效果图: {outpath}')
    print(f'尺寸: {sheet.width} x {sheet.height}')
