"""证明：真正的差异来自「字体」，而不是「几何参数」

渲染同一个名字，两种对比：
A) 同一字体 + 4 组不同几何参数  → 应该几乎看不出区别（当前的问题）
B) 4 个不同字体 + 同一组几何参数 → 应该差异明显（正确的方向）
"""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
CAND = os.path.join(ROOT, '_fontwork', 'candidates')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (18, 26, 170)
BG = (255, 255, 255)
NAME = '林疏影'
SIZE = 110

# A 组：同一字体 + 不同几何参数（复现当前问题）
GEOM = [
    ('参数1 斜-19 压0.80', 1.62, 0.80, -19, -0.30),
    ('参数2 斜-24 压0.76', 1.55, 0.76, -24, -0.24),
    ('参数3 斜-14 压0.86', 1.38, 0.86, -14, -0.17),
    ('参数4 斜-15 压0.85', 1.40, 0.85, -15, -0.18),
]

# B 组：不同字体 + 同一几何参数
FONTS = [
    ('柳建毛草', 'LiuJianMaoCao.ttf'),
    ('钟齐志莽行书', 'ZhiMangXing.ttf'),
    ('马善政楷书', 'MaShanZheng.ttf'),
    ('龙藏体', 'LongCang.ttf'),
    ('站酷小薇', 'ZCOOLXiaoWei.ttf'),
    ('站酷庆科黄油', 'ZCOOLQingKeHuangYou.ttf'),
]
GEOM_FIXED = (1.5, 0.82, -18, -0.24)


def render(font_path, name, scaleX, scaleY, slant, gap):
    try:
        font = ImageFont.truetype(font_path, SIZE)
    except Exception:
        return None
    layers = []
    for ch in name:
        big = SIZE * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        ImageDraw.Draw(c).text((big // 2, big // 2), ch, font=font, fill=INK + (255,), anchor='mm')
        bbox = c.getbbox()
        if not bbox:
            return None
        c = c.crop(bbox)
        w, h = c.size
        c = c.resize((max(1, int(w * scaleX)), max(1, int(h * scaleY))), Image.LANCZOS)
        # 倾斜
        shear = __import__('math').tan(__import__('math').radians(slant))
        w2, h2 = c.size
        off = int(abs(shear) * h2)
        c = c.transform((w2 + off, h2), Image.AFFINE,
                        (1, shear, -min(0, shear) * h2, 0, 1, 0), resample=Image.BICUBIC)
        layers.append(c)

    maxh = max(l.height for l in layers)
    g = int(layers[0].width * gap)
    total_w = sum(l.width for l in layers) + g * (len(layers) - 1)
    margin = 30
    img = Image.new('RGB', (total_w + margin * 2, maxh + margin * 2), BG)
    x = margin
    for l in layers:
        img.paste(l, (x, margin + (maxh - l.height) // 2), l)
        x += l.width + g
    return img


rows = []

# A 组
mj = os.path.join(CAND, 'LiuJianMaoCao.ttf')
for label, sx, sy, sl, gp in GEOM:
    im = render(mj, NAME, sx, sy, sl, gp)
    if im:
        rows.append(('A|同一字体·' + label, im))
        print('A', label)

# 分隔
rows.append((None, None))

# B 组
for label, fname in FONTS:
    p = os.path.join(CAND, fname)
    if not os.path.exists(p):
        continue
    sx, sy, sl, gp = GEOM_FIXED
    im = render(p, NAME, sx, sy, sl, gp)
    if im:
        rows.append(('B|' + label, im))
        print('B', label)

# 拼接
valid = [r for r in rows]
maxw = max(im.width for _, im in valid if im is not None) + 280
gapy = 14
totalh = 20
for label, im in valid:
    totalh += (im.height + gapy) if im is not None else 30

sheet = Image.new('RGB', (maxw, totalh), (240, 240, 240))
d = ImageDraw.Draw(sheet)
try:
    lf = ImageFont.truetype(os.path.join(CAND, 'ZCOOLXiaoWei.ttf'), 22)
except Exception:
    lf = None

y = 10
for label, im in valid:
    if im is None:
        # 分隔带
        d.rectangle([0, y, maxw, y + 26], fill=(60, 60, 60))
        d.text((20, y + 3), '↓ 下面换成「不同字体 + 同一参数」 ↓', fill=(255, 255, 255), font=lf)
        y += 30
        continue
    sheet.paste(im, (20, y))
    d.text((maxw - 265, y + im.height // 2 - 10), label, fill=(60, 60, 60), font=lf)
    y += im.height + gapy

p = os.path.join(OUT, 'prove-font-vs-geometry.png')
sheet.save(p)
print('\n证据图:', p)
