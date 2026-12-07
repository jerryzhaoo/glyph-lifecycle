"""修正版：甩尾从笔画自然生长 + 拉伸收敛"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
FONT = os.path.join(ROOT, '_fontwork', 'candidates', 'LiuJianMaoCao.ttf')
OUT = os.path.join(ROOT, '_preview')

INK = (18, 26, 170)
BG = (255, 255, 255)
SIZE = 130
NAME = '李易峰'

VARIANTS = [
    {'label': 'A 中', 'scaleX': 1.42, 'scaleY': 0.84, 'slant': -15,
     'gap': -0.20, 'rise': 0.05, 'swash': 1.0},
    {'label': 'B 强', 'scaleX': 1.58, 'scaleY': 0.80, 'slant': -19,
     'gap': -0.28, 'rise': 0.07, 'swash': 1.2},
    {'label': 'C 更强', 'scaleX': 1.72, 'scaleY': 0.76, 'slant': -23,
     'gap': -0.34, 'rise': 0.09, 'swash': 1.4},
]


def shear_img(img, deg):
    shear = math.tan(math.radians(deg))
    w, h = img.size
    off = int(abs(shear) * h)
    return img.transform((w + off, h), Image.AFFINE,
                         (1, shear, -min(0, shear) * h, 0, 1, 0),
                         resample=Image.BICUBIC)


def find_rightmost_ink(layer_img, threshold=60):
    """找图层最右侧有墨迹的位置（y, 以及该列的最上/最下）"""
    w, h = layer_img.size
    px = layer_img.load()
    best_x = -1
    ys = []
    for x in range(w - 1, -1, -1):
        found = False
        for y in range(h):
            a = px[x, y][3]
            if a > threshold:
                found = True
                ys.append(y)
        if found:
            best_x = x
            break
    if best_x < 0 or not ys:
        return None
    return best_x, (min(ys) + max(ys)) / 2


def render(v):
    font = ImageFont.truetype(FONT, SIZE)
    layers = []
    for ch in NAME:
        big = SIZE * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        ImageDraw.Draw(c).text((big // 2, big // 2), ch, font=font, fill=INK + (255,), anchor='mm')
        bbox = c.getbbox()
        if not bbox:
            return None
        c = c.crop(bbox)
        w, h = c.size
        c = c.resize((max(1, int(w * v['scaleX'])), max(1, int(h * v['scaleY']))), Image.LANCZOS)
        c = shear_img(c, v['slant'])
        layers.append(c)

    maxh = max(l.height for l in layers)
    gap = int(layers[0].width * v['gap'])
    total_w = sum(l.width for l in layers) + gap * (len(layers) - 1)
    margin = 40
    swash_extra = int(maxh * 1.1 * v['swash'])
    W = total_w + margin * 2 + swash_extra
    H = int(maxh * 1.45) + margin * 2

    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)

    x = margin
    placed = []
    for i, layer in enumerate(layers):
        rise = int(maxh * v['rise'] * i)
        y = margin + int(maxh * 0.22) - rise
        img.paste(layer, (x, y), layer)
        placed.append((x, y, layer))
        x += layer.width + gap

    # 甩尾：从末字最右侧墨迹处自然延伸
    if placed:
        lx, ly, last = placed[-1]
        anchor = find_rightmost_ink(last)
        if anchor:
            ax, ay = anchor
            sx = lx + ax
            sy = ly + ay
            # 长度适中，微微上扬带弧度
            length = maxh * 1.05 * v['swash']
            steps = 50
            pts = []
            for i in range(steps + 1):
                t = i / steps
                px = sx + length * t
                # 上扬 + 轻微 S 弧（更像笔势）
                py = sy - maxh * 0.16 * (t ** 1.4) + math.sin(math.pi * t) * maxh * 0.05
                pts.append((px, py))

            # 变宽：接续笔画（起笔粗，中段保持，收笔细）
            for i in range(1, len(pts)):
                t = i / (len(pts) - 1)
                if t < 0.10:
                    w = 2.5 + (t / 0.10) * 4.5
                elif t < 0.75:
                    w = 7 - (t - 0.10) * 2.2
                else:
                    w = 5.6 * (1 - (t - 0.75) / 0.25 * 0.92)
                d.line([pts[i - 1], pts[i]], fill=INK, width=max(1, int(w)))
    return img


rows = []
p = os.path.join(OUT, 'ref-yishuzi-1.png')
if os.path.exists(p):
    im = Image.open(p).convert('RGB')
    s = 330 / im.height
    rows.append(('参考:一笔艺术签', im.resize((int(im.width * s), 330), Image.LANCZOS), True))

for v in VARIANTS:
    im = render(v)
    if im is None:
        continue
    s = 330 / im.height
    rows.append((f"柳建毛草 {v['label']}", im.resize((int(im.width * s), 330), Image.LANCZOS), False))
    print(f"✓ {v['label']}")

if rows:
    maxw = max(im.width for _, im, _ in rows) + 250
    gapy = 18
    totalh = sum(im.height + gapy for _, im, _ in rows) + 20
    sheet = Image.new('RGB', (maxw, totalh), (238, 238, 238))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, '_fontwork', 'candidates', 'ZCOOLXiaoWei.ttf'), 20)
    except Exception:
        lf = None
    y = 10
    for label, im, is_ref in rows:
        if is_ref:
            d.rectangle([8, y - 4, maxw - 8, y + im.height + 6], fill=(252, 252, 252))
        sheet.paste(im, (20, y))
        d.text((maxw - 235, y + im.height // 2 - 8), label, fill=(70, 70, 70), font=lf)
        y += im.height + gapy
    out = os.path.join(OUT, 'swash-test2.png')
    sheet.save(out)
    print('\n对比图:', out)
