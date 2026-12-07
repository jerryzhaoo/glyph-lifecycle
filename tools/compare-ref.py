"""把参考样张与候选字体放在一起对比"""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
FONTDIR = os.path.join(ROOT, '_fontwork', 'candidates')
OUT = os.path.join(ROOT, '_preview')

INK = (18, 26, 170)
BG = (255, 255, 255)
SIZE = 110

# 参考图
ref_files = [
    ('参考:一笔艺术签', 'ref-yishuzi-1.png'),
    ('参考:连笔商务签', 'ref-yishuzi-14.png'),
]

FONTS = [
    ('候选1:柳建毛草', 'LiuJianMaoCao.ttf'),
    ('候选2:钟齐志莽行书', 'ZhiMangXing.ttf'),
    ('候选3:龙藏体', 'LongCang.ttf'),
]


def render_text(name, font_path):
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
        layers.append(c.crop(bbox))
    maxh = max(l.height for l in layers)
    gap = -int(layers[0].width * 0.10)
    total_w = sum(l.width for l in layers) + gap * (len(layers) - 1)
    margin = 30
    img = Image.new('RGB', (total_w + margin * 2, maxh + margin * 2), BG)
    x = margin
    for layer in layers:
        img.paste(layer, (x, margin + (maxh - layer.height) // 2), layer)
        x += layer.width + gap
    return img


rows = []

# 参考图先放
for label, fname in ref_files:
    p = os.path.join(OUT, fname)
    if os.path.exists(p):
        im = Image.open(p).convert('RGB')
        # 统一高度
        scale = 300 / im.height
        im = im.resize((int(im.width * scale), 300), Image.LANCZOS)
        rows.append((label, im, True))

# 候选字体
for label, fname in FONTS:
    p = os.path.join(FONTDIR, fname)
    if not os.path.exists(p):
        continue
    im = render_text('李易峰', p)
    if im is None:
        continue
    scale = 300 / im.height
    im = im.resize((int(im.width * scale), 300), Image.LANCZOS)
    rows.append((label, im, False))

if rows:
    maxw = max(im.width for _, im, _ in rows) + 200
    gapy = 26
    totalh = sum(im.height + gapy for _, im, _ in rows) + 20
    sheet = Image.new('RGB', (maxw, totalh), (235, 235, 235))
    d = ImageDraw.Draw(sheet)
    try:
        labelfont = ImageFont.truetype(os.path.join(FONTDIR, 'ZCOOLXiaoWei.ttf'), 22)
    except Exception:
        labelfont = None
    y = 10
    for label, im, is_ref in rows:
        # 参考图加浅色底衬托
        if is_ref:
            d.rectangle([10, y, maxw - 10, y + im.height + 8], fill=(250, 250, 250))
        sheet.paste(im, (30, y + 4))
        d.text((maxw - 190, y + im.height // 2 - 10), label, fill=(80, 80, 80), font=labelfont)
        y += im.height + gapy

    p = os.path.join(OUT, 'compare-ref-vs-candidates.png')
    sheet.save(p)
    print('对比图:', p)
    print('顺序（上→下）:')
    for label, _, _ in rows:
        print('  ' + label)
