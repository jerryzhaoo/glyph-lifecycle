"""测试强化排版：用柳建毛草 + 签名式变换，对比参考图"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
FONT = os.path.join(ROOT, '_fontwork', 'candidates', 'LiuJianMaoCao.ttf')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (18, 26, 170)
BG = (255, 255, 255)
SIZE = 130
NAME = '李易峰'

# 强化排版参数梯度
VARIANTS = [
    {
        'label': '1 轻',
        'scaleX': 1.30, 'scaleY': 0.90, 'slant': -12,
        'gap': -0.14, 'rise': 0.0, 'swash': True, 'swashLen': 1.0,
    },
    {
        'label': '2 中',
        'scaleX': 1.55, 'scaleY': 0.82, 'slant': -18,
        'gap': -0.26, 'rise': 0.04, 'swash': True, 'swashLen': 1.4,
    },
    {
        'label': '3 强',
        'scaleX': 1.80, 'scaleY': 0.75, 'slant': -24,
        'gap': -0.36, 'rise': 0.08, 'swash': True, 'swashLen': 1.9,
    },
    {
        'label': '4 极强',
        'scaleX': 2.10, 'scaleY': 0.68, 'slant': -30,
        'gap': -0.45, 'rise': 0.12, 'swash': True, 'swashLen': 2.4,
    },
]


def shear_img(img, deg):
    """倾斜（负角度向右倾）"""
    shear = math.tan(math.radians(deg))
    w, h = img.size
    off = int(abs(shear) * h)
    return img.transform((w + off, h), Image.AFFINE,
                         (1, shear, -min(0, shear) * h, 0, 1, 0),
                         resample=Image.BICUBIC)


def render(variant):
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
        # 横拉纵压
        c = c.resize((max(1, int(w * variant['scaleX'])), max(1, int(h * variant['scaleY']))), Image.LANCZOS)
        # 倾斜
        c = shear_img(c, variant['slant'])
        layers.append(c)

    maxh = max(l.height for l in layers)
    gap = int(layers[0].width * variant['gap'])
    total_w = sum(l.width for l in layers) + gap * (len(layers) - 1)
    margin = 40

    swash_extra = int(maxh * 0.9 * variant['swashLen']) if variant['swash'] else 0
    W = total_w + margin * 2 + swash_extra
    H = int(maxh * 1.5) + margin * 2

    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)

    # 贴字（带上升趋势）
    x = margin
    placed = []
    for i, layer in enumerate(layers):
        rise = int(maxh * variant['rise'] * i)
        y = margin + int(maxh * 0.25) - rise
        img.paste(layer, (x, y), layer)
        placed.append((x, y, layer))
        x += layer.width + gap

    # 甩尾：从末字的横画位置向右拖出长线
    if variant['swash'] and placed:
        lx, ly, last = placed[-1]
        # 起点：末字右部靠上的位置（模拟横画）
        sx = lx + last.width * 0.45
        sy = ly + last.height * 0.35
        ex = W - margin * 0.3
        ey = sy - maxh * 0.10 * variant['swashLen']  # 微微上扬

        steps = 40
        pts = []
        for i in range(steps + 1):
            t = i / steps
            px = sx + (ex - sx) * t
            # 轻微弧度
            py = sy + (ey - sy) * t - math.sin(math.pi * t) * maxh * 0.03
            pts.append((px, py))

        # 变宽：起笔粗 → 中间略粗 → 收笔尖
        for i in range(1, len(pts)):
            t = i / (len(pts) - 1)
            if t < 0.15:
                w = 3 + t / 0.15 * 5
            else:
                w = 8 * (1 - (t - 0.15) / 0.85 * 0.85)
            d.line([pts[i - 1], pts[i]], fill=INK, width=max(1, int(w)))

    return img


rows = []
# 参考图
for label, fname in [('参考:一笔艺术签', 'ref-yishuzi-1.png')]:
    p = os.path.join(OUT, fname)
    if os.path.exists(p):
        im = Image.open(p).convert('RGB')
        scale = 320 / im.height
        im = im.resize((int(im.width * scale), 320), Image.LANCZOS)
        rows.append((label, im, True))

for v in VARIANTS:
    im = render(v)
    if im is None:
        continue
    scale = 320 / im.height
    im = im.resize((int(im.width * scale), 320), Image.LANCZOS)
    rows.append((f"柳建毛草 {v['label']}", im, False))
    print(f"✓ {v['label']}")

if rows:
    maxw = max(im.width for _, im, _ in rows) + 260
    gapy = 20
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
        d.text((maxw - 240, y + im.height // 2 - 8), label, fill=(70, 70, 70), font=lf)
        y += im.height + gapy
    p = os.path.join(OUT, 'swash-test.png')
    sheet.save(p)
    print('\n对比图:', p)
