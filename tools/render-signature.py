"""渲染艺术签（含各流派专属装饰）— 与 JS 版签名逻辑保持一致"""
import json
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '_preview', 'sig-ops.json')
FONT = os.path.join(ROOT, '_fontwork', 'ZhiMangXing.ttf')
OUTDIR = os.path.join(ROOT, '_preview')
SCALE = 3
INK = (24, 22, 20)
RED = (200, 60, 35)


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
    if len(ctrl) == 4:
        p0, p1, p2, p3 = ctrl
        out = []
        for i in range(n + 1):
            t = i / n
            mt = 1 - t
            a, b, c, d = mt**3, 3 * mt * mt * t, 3 * mt * t * t, t**3
            out.append({'x': a * p0['x'] + b * p1['x'] + c * p2['x'] + d * p3['x'],
                        'y': a * p0['y'] + b * p1['y'] + c * p2['y'] + d * p3['y']})
        return out
    return [{'x': p['x'], 'y': p['y']} for p in ctrl]


def dedupe(pts, md=0.7):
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
            w = base_w * max(0.04, (1 - t) ** 1.5)
        elif mode == 'thread':
            w = base_w * (0.45 + 0.55 * math.sin(math.pi * t))
        elif mode == 'bridge':
            w = base_w * (0.75 + 0.25 * math.sin(math.pi * t))
        else:
            w = base_w
        w = max(0.4, w)
        x1, y1 = pts[i - 1]['x'] * SCALE, pts[i - 1]['y'] * SCALE
        x2, y2 = pts[i]['x'] * SCALE, pts[i]['y'] * SCALE
        r = w * SCALE / 2
        draw.line([(x1, y1), (x2, y2)], fill=INK, width=max(1, int(round(w * SCALE))))
        if mode != 'terminal' or t < 0.7:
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


def quad(d, p0, p1, p2, w):
    pts = []
    for i in range(21):
        t = i / 20
        mt = 1 - t
        pts.append(((mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0]) * SCALE,
                    (mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]) * SCALE))
    d.line(pts, fill=INK, width=max(1, int(w * SCALE)), joint='curve')


def bez(d, p0, p1, p2, p3, w):
    pts = []
    for i in range(31):
        t = i / 30
        mt = 1 - t
        a, b, c, e = mt**3, 3 * mt * mt * t, 3 * mt * t * t, t**3
        pts.append(((a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0]) * SCALE,
                    (a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1]) * SCALE))
    d.line(pts, fill=INK, width=max(1, int(w * SCALE)), joint='curve')


def draw_bamboo(d, x0, x1, y, width):
    n = 6
    for i in range(n):
        t = i / (n - 1) if n > 1 else 0.5
        bx = x0 + (x1 - x0) * (0.10 + 0.80 * t)
        lean = (1 if i % 2 else -1) * width * 1.4
        lift = width * (1.6 + (i % 3) * 0.5)
        quad(d, (bx, y - width * 0.5),
             (bx + lean * 0.55, y - lift * 0.75),
             (bx + lean, y - lift - width * 0.5),
             max(0.5, width * 0.38))


def draw_mountains(d, x0, x1, y, width):
    quad(d, (x0, y), (x0 + width * 1.6, y - width * 2.0), (x0 + width * 3.2, y), max(0.5, width * 0.5))
    quad(d, (x0 + width * 2.0, y), (x0 + width * 3.6, y - width * 1.4),
         (x0 + width * 5.2, y), max(0.5, width * 0.5))
    quad(d, (x1 - width * 5.0, y - width * 0.3), (x1 - width * 2.5, y - width * 1.7),
         (x1, y - width * 0.2), max(0.4, width * 0.38))


def draw_swing(d, x0, x1, yT, yB, width):
    midY = (yT + yB) / 2
    bez(d, (x0 + width * 1.5, yT + width * 0.8),
        (x0 - width * 3.2, midY - width * 1.6),
        (x0 - width * 4.0, midY + width * 2.0),
        (x0 + width * 1.5, yB - width * 0.8), max(0.5, width * 0.5))
    bez(d, (x1 - width * 1.5, yT + width * 0.8),
        (x1 + width * 3.2, midY - width * 1.6),
        (x1 + width * 4.0, midY + width * 2.0),
        (x1 - width * 1.5, yB - width * 0.8), max(0.5, width * 0.5))


def draw_dual_track(d, x0, x1, y, width):
    y1 = y - width * 3.2
    y2 = y - width * 1.4
    w = max(1, int(width * 0.4 * SCALE))
    d.line([(x0 * SCALE, y1 * SCALE), (x1 * SCALE, y1 * SCALE)], fill=INK, width=w)
    d.line([((x0 + width * 1.2) * SCALE, y2 * SCALE), ((x1 - width * 1.2) * SCALE, y2 * SCALE)],
           fill=INK, width=w)
    s = width * 1.0
    for i in range(5):
        t = (i + 0.5) / 4
        lx = x0 + (x1 - x0) * t
        d.line([((lx - s) * SCALE, y1 * SCALE), ((lx + s) * SCALE, y2 * SCALE)], fill=INK, width=w)
        d.line([((lx + s) * SCALE, y1 * SCALE), ((lx - s) * SCALE, y2 * SCALE)], fill=INK, width=w)


def draw_feibai(d, x0, x1, yt, yb, width, seed=4321):
    s = seed
    for _ in range(7):
        s = (s * 9301 + 49297) % 233280
        x = x0 + (x1 - x0) * (s / 233280)
        s = (s * 9301 + 49297) % 233280
        y = yt + (yb - yt) * (s / 233280)
        s = (s * 9301 + 49297) % 233280
        r = width * (0.35 + (s / 233280) * 0.85) * SCALE
        d.ellipse([x * SCALE - r, y * SCALE - r * 0.55, x * SCALE + r, y * SCALE + r * 0.55], fill=INK)


def draw_plum(d, x, y, size):
    spots = [(0, 0), (size * 2.6, -size * 1.5), (size * 4.6, size * 0.6)]
    for (dx, dy) in spots:
        cx = (x + dx) * SCALE
        cy = (y + dy) * SCALE
        r = size * 0.85 * SCALE
        for p in range(5):
            a = (p / 5) * math.pi * 2 - math.pi / 2
            px = cx + math.cos(a) * r * 0.62
            py_ = cy + math.sin(a) * r * 0.62
            d.ellipse([px - r * 0.42, py_ - r * 0.42, px + r * 0.42, py_ + r * 0.42], fill=RED)
        d.ellipse([cx - r * 0.2, cy - r * 0.2, cx + r * 0.2, cy + r * 0.2], fill=(229, 184, 105))


def render(item):
    W, H = int(item['W'] * SCALE), int(item['H'] * SCALE)
    img = Image.new('RGB', (W, H), (248, 245, 238))
    d = ImageDraw.Draw(img)
    lay = item['layout']

    dec = item.get('decoration')
    if dec:
        t, w = dec['type'], dec['width']
        if t == 'bamboo':
            draw_bamboo(d, lay['x0'], lay['x1'], lay['yBottom'], w)
        elif t == 'mountains':
            draw_mountains(d, lay['x0'], lay['x1'], lay['yBottom'], w)
        elif t == 'swing':
            draw_swing(d, lay['x0'], lay['x1'], lay['yTop'], lay['yBottom'], w)

    for b in item['bridges']:
        paint(d, ctrl_to_pts(b['ctrl']), b['width'], b.get('mode', 'body'))

    if item.get('ending'):
        paint(d, ctrl_to_pts(item['ending']['ctrl']), item['ending']['width'], 'terminal')

    for pl in item['placements']:
        size_px = max(8, int(pl['size'] * SCALE))
        layer = glyph_layer(pl['ch'], size_px, pl['rot'], item['spec']['slant'])
        if layer is None:
            continue
        img.paste(layer, (int(pl['cx'] * SCALE - layer.width / 2),
                          int(pl['cy'] * SCALE - layer.height / 2)), layer)

    # 后置装饰（避免被字盖住）
    if dec:
        t, w = dec['type'], dec['width']
        if t == 'dualTrack':
            draw_dual_track(d, lay['x0'], lay['x1'], lay['yBottom'], w)
        elif t == 'feibai':
            draw_feibai(d, lay['x0'], lay['x1'], lay['yTop'], lay['yBottom'], w)

    acc = item.get('accents')
    if acc and acc['type'] == 'plum':
        last = item['placements'][-1]
        draw_plum(d, last['cx'] + last['size'] * 0.35, item['H'] * 0.30, acc['width'])

    return img


with open(SRC, encoding='utf-8') as f:
    results = json.load(f)

imgs = []
for item in results:
    im = render(item)
    im.save(os.path.join(OUTDIR, f"sig-{item['styleId']}.png"))
    imgs.append((item['styleId'], im))

w, h = imgs[0][1].size
cols, rows = 2, (len(imgs) + 1) // 2
sheet = Image.new('RGB', (w * cols, h * rows), (255, 255, 255))
for i, (_, im) in enumerate(imgs):
    sheet.paste(im, ((i % cols) * w, (i // cols) * h))
sp = os.path.join(OUTDIR, 'sig-overview.png')
sheet.save(sp)
print('总览:', sp)
print('顺序:', ' | '.join(s for s, _ in imgs))
