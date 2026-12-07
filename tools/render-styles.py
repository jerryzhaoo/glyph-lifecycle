"""用 JS 导出的排布数据渲染，验证 8 流派签名式排版效果

关键：Python 端必须复刻 JS 的 ctx.transform(a,0,c,d,0,0) 语义：
  x' = a*x + c*y
  y' =        d*y
即先横拉纵压，再水平倾斜。
"""
import json
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
FONT = os.path.join(ROOT, '_fontwork', 'candidates', 'LiuJianMaoCao.ttf')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (18, 26, 170)
BG = (255, 255, 255)
SCALE = 4


def render_glyph_transformed(ch, size_px, scaleX, scaleY, slant_deg):
    """渲染单字并应用签名式变换（模拟 ctx.transform）"""
    font = ImageFont.truetype(FONT, size_px)
    big = size_px * 3
    c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    ImageDraw.Draw(c).text((big // 2, big // 2), ch, font=font, fill=INK + (255,), anchor='mm')
    bbox = c.getbbox()
    if not bbox:
        return None
    c = c.crop(bbox)
    w, h = c.size

    # 变换后的边界：x' = a*x + c*y, y' = d*y
    shear = math.tan(math.radians(slant_deg))
    a, cc, d = scaleX, shear, scaleY
    # 四角映射
    corners = [(0, 0), (w, 0), (0, h), (w, h)]
    xs, ys = [], []
    for (x, y) in corners:
        xs.append(a * x + cc * y)
        ys.append(d * y)
    minx, maxx = min(xs), max(xs)
    miny, maxy = min(ys), max(ys)
    nw = max(1, int(math.ceil(maxx - minx)))
    nh = max(1, int(math.ceil(maxy - miny)))

    # 目标像素 (X,Y) 对应源像素：
    #   X = a*x + cc*y - minx  →  x = (X + minx - cc*y)/a
    #   Y = d*y - miny         →  y = (Y + miny)/d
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

    # 贴字
    for p in item['placements']:
        layer = render_glyph_transformed(
            p['ch'], int(p['size'] * SCALE), cfg['scaleX'], cfg['scaleY'], cfg['slant']
        )
        if layer is None:
            continue
        img.paste(layer, (int(p['x'] * SCALE - layer.width / 2),
                          int(p['y'] * SCALE - layer.height / 2)), layer)

    # 甩尾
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
    im.save(os.path.join(OUT, f"style-{item['styleId']}.png"))
    imgs.append((item['styleId'], im))
    print('渲染:', item['styleId'])

w, h = imgs[0][1].size
cols, rows = 2, (len(imgs) + 1) // 2
sheet = Image.new('RGB', (w * cols, h * rows), (243, 243, 243))
for i, (_, im) in enumerate(imgs):
    sheet.paste(im, ((i % cols) * w, (i // cols) * h))
p = os.path.join(OUT, 'style-overview.png')
sheet.save(p)
print('\n总览:', p)
print('顺序:', ' | '.join(s for s, _ in imgs))
