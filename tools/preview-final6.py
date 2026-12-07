"""渲染最终保留的 6 款字体效果对照"""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (24, 24, 22)
BG = (253, 251, 246)
NAME = '林疏影'

FONTS = [
    ('演示佛系体', r'_fontwork\artfonts\36_演示佛系体.ttf'),
    ('演示悠然小楷', r'_fontwork\artfonts\32_演示悠然小楷.ttf'),
    ('演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf'),
    ('鸿雷拙书简体', r'_fontwork\artfonts\31_鸿雷拙书简体.ttf'),
    ('芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf'),
    ('柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf'),
]

rows = []
for cn, rel in FONTS:
    p = os.path.join(ROOT, rel)
    if not os.path.exists(p):
        print('缺:', cn)
        continue
    try:
        font = ImageFont.truetype(p, 120)
    except Exception as e:
        print('✗', cn, str(e)[:40])
        continue

    layers = []
    ok = True
    skip = False
    for ch in NAME:
        big = 400
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        try:
            ImageDraw.Draw(c).text((big // 2, big // 2), ch, font=font, fill=INK + (255,), anchor='mm')
        except Exception as e:
            print('✗', cn, '字体过大无法渲染:', str(e)[:40])
            skip = True
            break
        bb = c.getbbox()
        if not bb:
            ok = False
            break
        layers.append(c.crop(bb))
    if skip or not ok:
        if not skip:
            print('✗ 缺字:', cn)
        continue

    maxh = max(l.height for l in layers)
    gap = 26
    total_w = sum(l.width for l in layers) + gap * (len(layers) - 1)
    img = Image.new('RGB', (total_w + 80, maxh + 60), BG)
    x = 40
    for l in layers:
        img.paste(l, (x, 30 + (maxh - l.height) // 2), l)
        x += l.width + gap
    rows.append((cn, img))
    print('✓', cn)

if rows:
    W = max(im.width for _, im in rows) + 240
    H = sum(im.height + 16 for _, im in rows) + 20
    sheet = Image.new('RGB', (W, H), (240, 237, 231))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, '_fontwork', 'candidates2', 'ZCOOLXiaoWei.ttf'), 24)
    except Exception:
        lf = ImageFont.load_default()

    y = 12
    for cn, im in rows:
        sheet.paste(im, (0, y))
        d.text((W - 210, y + im.height // 2 - 12), cn, fill=(30, 30, 30), font=lf)
        y += im.height + 16

    p = os.path.join(OUT, 'final-6-fonts.png')
    sheet.save(p)
    print('\n效果图:', p)
    print('尺寸:', sheet.width, 'x', sheet.height)
