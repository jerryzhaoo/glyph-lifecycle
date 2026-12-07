"""渲染 8 流派（各自字体），验证差异是否肉眼可辨"""
import json
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
CAND = os.path.join(ROOT, '_fontwork', 'candidates2')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (18, 26, 170)
BG = (255, 255, 255)
SCALE = 4

FONT_FILES = {
    'LiuJianMaoCao': 'LiuJianMaoCao.ttf',
    'LongCang': 'LongCang.ttf',
    'ZhiMangXing': 'ZhiMangXing.ttf',
    'ZCOOLXiaoWei': 'ZCOOLXiaoWei.ttf',
}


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


def render(item):
    W, H = int(item['W'] * SCALE), int(item['H'] * SCALE)
    img = Image.new('RGB', (W, H), BG)
    cfg = item['style']
    fpath = os.path.join(CAND, FONT_FILES.get(item['family'], 'LiuJianMaoCao.ttf'))
    if not os.path.exists(fpath):
        return None

    for p in item['placements']:
        layer = render_transformed(p['ch'], int(p['size'] * SCALE), cfg['scaleX'], cfg['scaleY'],
                                   cfg['slant'], fpath)
        if layer is None:
            continue
        img.paste(layer, (int(p['x'] * SCALE - layer.width / 2),
                          int(p['y'] * SCALE - layer.height / 2)), layer)

    if item.get('swash'):
        pts = item['swash']['pts']
        baseW = item['swash']['width']
        d = ImageDraw.Draw(img)
        n = len(pts) - 1
        for i in range(1, n + 1):
            t = i / n
            if t < 0.1:
                w = baseW * (0.35 + (t / 0.1) * 0.65)
            elif t < 0.75:
                w = baseW * (1 - (t - 0.1) * 0.3)
            else:
                w = baseW * 0.8 * (1 - (t - 0.75) / 0.25 * 0.92)
            w = max(0.5, w)
            x1, y1 = pts[i - 1]['x'] * SCALE, pts[i - 1]['y'] * SCALE
            x2, y2 = pts[i]['x'] * SCALE, pts[i]['y'] * SCALE
            d.line([(x1, y1), (x2, y2)], fill=INK, width=max(1, int(w)))
            r = w / 2
            d.ellipse([x2 - r, y2 - r, x2 + r, y2 + r], fill=INK)
    return img


with open(os.path.join(OUT, 'style-ops.json'), encoding='utf-8') as f:
    results = json.load(f)

imgs = []
for item in results:
    im = render(item)
    if im is None:
        print('✗ 渲染失败:', item['styleId'])
        continue
    imgs.append(item, )
    imgs[-1] = (item, im)
    print('✓', item['styleId'], item['family'])

if imgs:
    w = max(im.width for _, im in imgs) + 260
    hh = max(im.height for _, im in imgs)
    cols, rows = 2, (len(imgs) + 1) // 2
    sheet = Image.new('RGB', (w * cols, hh * rows), (243, 243, 243))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(CAND, 'ZCOOLXiaoWei.ttf'), 20)
    except Exception:
        lf = None
    for i, (item, im) in enumerate(imgs):
        cx = (i % cols) * w
        cy = (i // cols) * hh
        sheet.paste(im, (cx + 10, cy + 10))
        d.text((cx + 10, cy + im.height + 16), f"{item['styleId']} / {item['family']}",
               fill=(60, 60, 60), font=lf)
        d.text((cx + 10, cy + im.height + 42), item['note'], fill=(120, 120, 120), font=lf)
    p = os.path.join(OUT, 'final-8-styles.png')
    sheet.save(p)
    print('\n总览:', p)
