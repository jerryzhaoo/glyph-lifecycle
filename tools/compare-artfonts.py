"""实测 20 款艺术字体：用「林疏影」渲染，找出最像艺术签的"""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
DIR = os.path.join(ROOT, '_fontwork', 'artfonts')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (18, 26, 170)
BG = (255, 255, 255)
NAME = '林疏影'
SIZE = 100

FONTS = sorted([f for f in os.listdir(DIR) if f.endswith(('.ttf', '.otf'))])


def render(font_path, name):
    try:
        font = ImageFont.truetype(font_path, SIZE)
    except Exception as e:
        return None, str(e)

    layers = []
    for ch in name:
        big = SIZE * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        ImageDraw.Draw(c).text((big // 2, big // 2), ch, font=font, fill=INK + (255,), anchor='mm')
        bbox = c.getbbox()
        if not bbox:
            return None, f'缺字 {ch}'
        c = c.crop(bbox)
        layers.append(c)

    maxh = max(l.height for l in layers)
    g = int(layers[0].width * -0.06)
    total_w = sum(l.width for l in layers) + g * (len(layers) - 1)
    margin = 25
    img = Image.new('RGB', (total_w + margin * 2, maxh + margin * 2), BG)
    x = margin
    for l in layers:
        img.paste(l, (x, margin + (maxh - l.height) // 2), l)
        x += l.width + g
    return img, None


rows = []
for fname in FONTS:
    p = os.path.join(DIR, fname)
    label = fname.replace('.ttf', '').replace('.otf', '')
    try:
        img, err = render(p, NAME)
    except Exception as e:
        # 某些超大字体（TTF 复杂）会让 PIL 的 FreeType 报 "too many function definitions"
        print(f'✗ {label}: 字体过大无法渲染 ({str(e)[:40]})')
        continue
    if img is None:
        print(f'✗ {label}: {err}')
        continue
    scale = 150 / img.height
    img = img.resize((int(img.width * scale), 150), Image.LANCZOS)
    rows.append((label, img))
    print(f'✓ {label}')

if rows:
    maxw = max(im.width for _, im in rows) + 340
    gapy = 10
    totalh = sum(im.height + gapy for _, im in rows) + 20
    sheet = Image.new('RGB', (maxw, totalh), (238, 238, 238))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(DIR, '44_手书体.ttf'), 20)
    except Exception:
        lf = None
    y = 10
    for label, im in rows:
        sheet.paste(im, (15, y))
        d.text((maxw - 330, y + im.height // 2 - 8), label, fill=(40, 40, 40), font=lf)
        y += im.height + gapy
    p = os.path.join(OUT, 'artfonts-compare.png')
    sheet.save(p)
    print(f'\n对比图: {p}')
    print(f'共 {len(rows)} 款')
