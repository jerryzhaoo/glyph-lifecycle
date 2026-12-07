"""渲染 C2 连笔效果：书法字体 + 加粗连笔段"""
import json
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '_preview', 'c2-ops.json')
FONT = os.path.join(ROOT, '_fontwork', 'ZhiMangXing.ttf')
OUTDIR = os.path.join(ROOT, '_preview')
SCALE = 3
INK = (24, 22, 20)


def ctrl_to_pts(ctrl, n=40):
    if len(ctrl) == 2:
        p0, p1 = ctrl
        return [{'x': p0['x'] + (p1['x'] - p0['x']) * i / n,
                 'y': p0['y'] + (p1['y'] - p0['y']) * i / n} for i in range(n + 1)]
    if len(ctrl) == 3:
        p0, p1, p2 = ctrl
        out = []
        for i in range(n + 1):
            t = i / n
            mt = 1 - t
            out.append({'x': mt * mt * p0['x'] + 2 * mt * t * p1['x'] + t * t * p2['x'],
                        'y': mt * mt * p0['y'] + 2 * mt * t * p1['y'] + t * t * p2['y']})
        return out
    p0, p1, p2, p3 = ctrl
    out = []
    for i in range(n + 1):
        t = i / n
        mt = 1 - t
        a, b, c, d = mt**3, 3 * mt * mt * t, 3 * mt * t * t, t**3
        out.append({'x': a * p0['x'] + b * p1['x'] + c * p2['x'] + d * p3['x'],
                    'y': a * p0['y'] + b * p1['y'] + c * p2['y'] + d * p3['y']})
    return out


def dedupe(pts, md=0.8):
    if not pts:
        return pts
    out = [pts[0]]
    for p in pts[1:]:
        if math.hypot(p['x'] - out[-1]['x'], p['y'] - out[-1]['y']) >= md:
            out.append(p)
    if out[-1] is not pts[-1]:
        out.append(pts[-1])
    return out


def paint(draw, pts, base_w, mode):
    pts = dedupe(pts)
    n = len(pts) - 1
    if n < 1:
        return
    for i in range(1, n + 1):
        t = i / n
        if mode == 'terminal':
            w = base_w * max(0.05, (1 - t) ** 1.6)
        elif mode == 'bridge':
            w = base_w * (0.72 + 0.28 * math.sin(math.pi * t))
        else:
            w = base_w
        w = max(0.5, w)
        x1, y1 = pts[i - 1]['x'] * SCALE, pts[i - 1]['y'] * SCALE
        x2, y2 = pts[i]['x'] * SCALE, pts[i]['y'] * SCALE
        r = w * SCALE / 2
        draw.line([(x1, y1), (x2, y2)], fill=INK, width=max(1, int(round(w * SCALE))))
        draw.ellipse([x2 - r, y2 - r, x2 + r, y2 + r], fill=INK)


def glyph_layer(ch, size_px, rot_deg, slant_deg):
    font = ImageFont.truetype(FONT, size_px)
    big = size_px * 3
    c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    ImageDraw.Draw(c).text((big // 2, big // 2), ch, font=font, fill=INK + (255,), anchor='mm')
    bbox = c.getbbox()
    if not bbox:
        return None
    c = c.crop(bbox)
    if rot_deg:
        c = c.rotate(-rot_deg, expand=True, resample=Image.BICUBIC)
    if slant_deg:
        shear = math.tan(math.radians(slant_deg))
        w, h = c.size
        c = c.transform((w + int(abs(shear) * h), h), Image.AFFINE,
                        (1, shear, -min(0, shear) * h, 0, 1, 0), resample=Image.BICUBIC)
    return c


def render(item):
    W, H = int(item['W'] * SCALE), int(item['H'] * SCALE)
    img = Image.new('RGB', (W, H), (248, 245, 238))
    d = ImageDraw.Draw(img)

    # 连笔段先画（垫底）
    for b in item['bridges']:
        paint(d, ctrl_to_pts(b['ctrl']), b['width'], 'bridge')
    if item.get('terminal'):
        paint(d, ctrl_to_pts(item['terminal']['ctrl']), item['terminal']['width'], 'terminal')

    # 再画字
    for pl in item['placements']:
        size_px = max(8, int(pl['size'] * SCALE))
        layer = glyph_layer(pl['ch'], size_px, pl['rot'], item['spec']['slant'])
        if layer is None:
            continue
        img.paste(layer, (int(pl['cx'] * SCALE - layer.width / 2),
                          int(pl['cy'] * SCALE - layer.height / 2)), layer)
    return img


with open(SRC, encoding='utf-8') as f:
    results = json.load(f)

imgs = []
for item in results:
    im = render(item)
    im.save(os.path.join(OUTDIR, f"c2-{item['styleId']}.png"))
    imgs.append((item['styleId'], im))

w, h = imgs[0][1].size
cols, rows = 2, (len(imgs) + 1) // 2
sheet = Image.new('RGB', (w * cols, h * rows), (255, 255, 255))
for i, (_, im) in enumerate(imgs):
    sheet.paste(im, ((i % cols) * w, (i // cols) * h))
sp = os.path.join(OUTDIR, 'c2-overview.png')
sheet.save(sp)
print('总览:', sp)
print('顺序:', ' | '.join(s for s, _ in imgs))
