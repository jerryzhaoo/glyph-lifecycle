"""8 流派 × 8 款艺术字体：渲染最终效果（先不管包体积）"""
import json
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
ARTDIR = os.path.join(ROOT, '_fontwork', 'artfonts')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (18, 26, 170)
BG = (255, 255, 255)
SCALE = 4
NAME = '林疏影'

# 8 流派 → 8 款字形差异最大的艺术字体
ASSIGN = {
    'yibi':     ('28_仓耳周珂正大榜书.ttf', '榜书·粗壮有锋芒'),
    'shangwu':  ('51_三极行楷简体-粗.ttf', '行楷粗·凌厉'),
    'xingkai':  ('30_鸿雷行书简体.otf', '行书·流畅潇洒'),
    'shoujin':  ('58_云峰寒蝉体.ttf', '清瘦有锋'),
    'kuangcao': ('57_云峰飞云体.ttf', '飞白狂放'),
    'shanshui': ('36_演示佛系体.ttf', '古拙'),
    'huaniao':  ('44_手书体.ttf', '手写随意'),
    'fangwei':  ('39_阿里妈妈刀隶体.ttf', '隶书刀刻'),
}

# 各流派的签名几何参数（来自 signatureStyles.js）
GEOM = {
    'yibi':     dict(scaleX=1.62, scaleY=0.80, slant=-19, gap=-0.30, rise=0.07, sizeRatio=0.60,
                     perChar=[1.18, 0.96, 1.04, 1.00], swash=(1.44, 0.16, 0.0884, 0.05)),
    'shangwu':  dict(scaleX=1.42, scaleY=0.80, slant=-21, gap=-0.20, rise=0.12, sizeRatio=0.58,
                     perChar=[1.10, 0.98, 1.06, 1.00], swash=(1.69, 0.22, 0.0714, 0.02)),
    'xingkai':  dict(scaleX=1.36, scaleY=0.86, slant=-14, gap=-0.17, rise=0.04, sizeRatio=0.60,
                     perChar=[1.04, 1.00, 1.02, 1.00], swash=(0.94, 0.10, 0.0612, 0.06)),
    'shoujin':  dict(scaleX=1.26, scaleY=0.88, slant=-12, gap=-0.08, rise=0.03, sizeRatio=0.60,
                     perChar=[1.06, 0.98, 1.02, 1.00], swash=(1.19, 0.14, 0.051, 0.03)),
    'kuangcao': dict(scaleX=1.62, scaleY=0.76, slant=-26, gap=-0.40, rise=-0.02, sizeRatio=0.62,
                     perChar=[1.22, 0.90, 1.12, 1.00], swash=(1.60, 0.26, 0.0986, 0.12)),
    'shanshui': dict(scaleX=1.34, scaleY=0.88, slant=-12, gap=-0.10, rise=0.03, sizeRatio=0.58,
                     perChar=[1.10, 0.96, 1.06, 0.98], swash=(1.25, 0.12, 0.0748, 0.09)),
    'huaniao':  dict(scaleX=1.42, scaleY=0.84, slant=-16, gap=0.0, rise=0.06, sizeRatio=0.60,
                     perChar=[1.05, 0.96, 1.01, 0.97], swash=(1.06, 0.15, 0.0646, 0.07)),
    'fangwei':  dict(scaleX=1.46, scaleY=0.80, slant=-20, gap=-0.24, rise=0.09, sizeRatio=0.58,
                     perChar=[1.08, 1.00, 1.05, 1.00], swash=(1.50, 0.18, 0.0782, 0.025)),
}

W, H = 340, 165


def render_transformed(ch, size_px, scaleX, scaleY, slant_deg, font_path):
    font = ImageFont.truetype(font_path, size_px)
    big = size_px * 3
    c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    ImageDraw.Draw(c).text((big // 2, big // 2), ch, font=font, fill=INK + (255,), anchor='mm')
    bbox = c.getbbox()
    if not bbox:
        return None
    c = c.crop(bbox)
    w, h = c.size

    shear = math.tan(math.radians(slant_deg))
    a, cc, d = scaleX, shear, scaleY
    corners = [(0, 0), (w, 0), (0, h), (w, h)]
    xs, ys = [], []
    for (x, y) in corners:
        xs.append(a * x + cc * y)
        ys.append(d * y)
    minx, maxx = min(xs), max(xs)
    miny, maxy = min(ys), max(ys)
    nw = max(1, int(math.ceil(maxx - minx)))
    nh = max(1, int(math.ceil(maxy - miny)))

    def inv(px, py):
        Y = py + miny
        y = Y / d
        x = (px + minx - cc * y) / a
        return (x, y)

    out = Image.new('RGBA', (nw, nh), (0, 0, 0, 0))
    src = c.load()
    dst = out.load()
    for py in range(nh):
        for px in range(nw):
            sx, sy = inv(px, py)
            sx, sy = int(round(sx)), int(round(sy))
            if 0 <= sx < w and 0 <= sy < h:
                dst[px, py] = src[sx, sy]
    return out


def render_style(style_id):
    geo = GEOM[style_id]
    fname, desc = ASSIGN[style_id]
    fpath = os.path.join(ARTDIR, fname)
    if not os.path.exists(fpath):
        return None, f'缺字体 {fname}'

    chars = list(NAME)
    total = len(chars)
    padX = 18
    usableW = W - padX * 2
    CHAR_INK_RATIO = 0.90

    sumUnits = 0
    for i in range(total):
        sumUnits += geo['perChar'][min(i, 3)] * CHAR_INK_RATIO * geo['scaleX']
    avgUnit = sumUnits / total
    sumUnits += geo['gap'] * avgUnit * (total - 1)

    baseSize = usableW / max(sumUnits, 0.1)
    byHeight = (H * 0.94) / max(geo['scaleY'], 0.1) / 1.05
    baseSize = min(baseSize, byHeight, H * geo['sizeRatio'])

    sizes = [baseSize * geo['perChar'][min(i, 3)] for i in range(total)]
    charW = [s * CHAR_INK_RATIO * geo['scaleX'] for s in sizes]
    gapPx = geo['gap'] * (baseSize * CHAR_INK_RATIO * geo['scaleX'])
    totalW = sum(charW) + gapPx * (total - 1)

    baseY = H * 0.52
    placements = []
    cursor = padX + (usableW - totalW) / 2
    for i in range(total):
        rise = H * geo['rise'] * i
        placements.append(dict(ch=chars[i], x=cursor + charW[i] / 2, y=baseY - rise, size=sizes[i]))
        cursor += charW[i] + gapPx

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    for p in placements:
        layer = render_transformed(p['ch'], int(p['size'] * SCALE), geo['scaleX'], geo['scaleY'],
                                   geo['slant'], fpath)
        if layer is None:
            continue
        img.paste(layer, (int(p['x'] * SCALE - layer.width / 2),
                          int(p['y'] * SCALE - layer.height / 2)), layer)

    # 甩尾
    swlen, swlift, swwidth, swcurve = geo['swash']
    last = placements[-1]
    sx = last['x'] + charW[-1] * 0.42
    sy = last['y'] + last['size'] * geo['scaleY'] * 0.10
    length = baseSize * swlen * 2.2
    lift = H * swlift
    pts = []
    for i in range(49):
        t = i / 48
        pts.append((sx + length * t,
                    sy - lift * (t ** 1.4) + math.sin(math.pi * t) * baseSize * swcurve))
    d = ImageDraw.Draw(img)
    bw = baseSize * swwidth
    for i in range(1, len(pts)):
        t = i / 48
        if t < 0.1:
            w = bw * (0.35 + (t / 0.1) * 0.65)
        elif t < 0.75:
            w = bw * (1 - (t - 0.1) * 0.3)
        else:
            w = bw * 0.8 * (1 - (t - 0.75) / 0.25 * 0.92)
        w = max(0.5, w)
        x1, y1 = pts[i - 1][0] * SCALE, pts[i - 1][1] * SCALE
        x2, y2 = pts[i][0] * SCALE, pts[i][1] * SCALE
        d.line([(x1, y1), (x2, y2)], fill=INK, width=max(1, int(w)))
        r = w / 2
        d.ellipse([x2 - r, y2 - r, x2 + r, y2 + r], fill=INK)

    return img, desc


imgs = []
for sid in ['yibi', 'shangwu', 'xingkai', 'shoujin', 'kuangcao', 'shanshui', 'huaniao', 'fangwei']:
    img, desc = render_style(sid)
    if img is None:
        print(f'✗ {sid}: {desc}')
        continue
    imgs.append((sid, ASSIGN[sid][0].replace('.ttf', '').replace('.otf', ''), desc, img))
    print(f'✓ {sid}  {desc}')

if imgs:
    w = max(im.width for _, _, _, im in imgs) + 300
    hh = max(im.height for _, _, _, im in imgs)
    cols, rows = 2, (len(imgs) + 1) // 2
    sheet = Image.new('RGB', (w * cols, hh * rows), (243, 243, 243))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ARTDIR, '44_手书体.ttf'), 18)
        lf2 = ImageFont.truetype(os.path.join(ARTDIR, '44_手书体.ttf'), 15)
    except Exception:
        lf = lf2 = None
    for i, (sid, fontname, desc, im) in enumerate(imgs):
        cx = (i % cols) * w
        cy = (i // cols) * hh
        sheet.paste(im, (cx + 8, cy + 8))
        d.text((cx + 10, cy + im.height + 14), sid, fill=(30, 30, 30), font=lf)
        d.text((cx + 10, cy + im.height + 38), fontname, fill=(90, 90, 90), font=lf2)
        d.text((cx + 10, cy + im.height + 58), desc, fill=(140, 140, 140), font=lf2)
    p = os.path.join(OUT, 'artfonts-8styles.png')
    sheet.save(p)
    print(f'\n效果图: {p}')
