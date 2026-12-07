"""渲染 8 款候选字体，用「林疏影」对比字形差异"""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
D1 = os.path.join(ROOT, '_fontwork', 'candidates')
D2 = os.path.join(ROOT, '_fontwork', 'candidates2')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (18, 26, 170)
BG = (255, 255, 255)
NAME = '林疏影'
SIZE = 110

FONTS = [
    ('1 柳建毛草', D2, 'LiuJianMaoCao.ttf'),
    ('2 龙藏体(草)', D2, 'LongCang.ttf'),
    ('3 钟齐志莽(行)', D2, 'ZhiMangXing.ttf'),
    ('4 马善政(楷)', D2, 'MaShanZheng.ttf'),
    ('5 思源宋体(宋)', D2, 'SourceHanSerifSC.otf'),
    ('6 站酷小薇(细宋)', D2, 'ZCOOLXiaoWei.ttf'),
    ('7 站酷庆科(粗黑)', D2, 'ZCOOLQingKeHuangYou.ttf'),
    ('8 站酷快乐(圆)', D2, 'ZCOOLKuaiLe.ttf'),
]


def render_one(font_path, name, scaleX=1.0, scaleY=1.0, slant=0, gap=-0.08):
    """渲染：不做夸张变换，纯看字体本身差异"""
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
    g = int(layers[0].width * gap)
    total_w = sum(l.width for l in layers) + g * (len(layers) - 1)
    margin = 30
    img = Image.new('RGB', (total_w + margin * 2, maxh + margin * 2), BG)
    x = margin
    for l in layers:
        img.paste(l, (x, margin + (maxh - l.height) // 2), l)
        x += l.width + g
    return img, None


rows = []
for label, dirpath, fname in FONTS:
    p = os.path.join(dirpath, fname)
    if not os.path.exists(p):
        print(f'✗ {label}: 文件缺失')
        continue
    img, err = render_one(p, NAME)
    if img is None:
        print(f'✗ {label}: {err}')
        continue
    # 统一高度便于对比
    scale = 200 / img.height
    img = img.resize((int(img.width * scale), 200), Image.LANCZOS)
    rows.append((label, img))
    print(f'✓ {label}')

if rows:
    maxw = max(im.width for _, im in rows) + 300
    gapy = 16
    totalh = sum(im.height + gapy for _, im in rows) + 20
    sheet = Image.new('RGB', (maxw, totalh), (240, 240, 240))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(D2, 'ZCOOLXiaoWei.ttf'), 24)
    except Exception:
        lf = None
    y = 10
    for label, im in rows:
        sheet.paste(im, (20, y))
        d.text((maxw - 275, y + im.height // 2 - 10), label, fill=(50, 50, 50), font=lf)
        y += im.height + gapy
    p = os.path.join(OUT, 'font-diff-8.png')
    sheet.save(p)
    print('\n对比图:', p)
