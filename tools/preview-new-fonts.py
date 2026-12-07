"""渲染新下载的签名字体，对比现有 4 款"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
DL = r'C:\Users\jerry\Downloads'
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (25, 23, 22)
BG = (253, 251, 246)

NAMES = ['林疏影', '李易峰', '王小明']

FONTS = [
    ('经典个性签名字体', os.path.join(DL, '经典.ttf')),
    ('Aa独一无二的温柔', os.path.join(DL, '温柔.ttf')),
    ('阿美手写体', os.path.join(DL, '阿美.ttf')),
    ('芝麻行(现有)', os.path.join(ROOT, r'_fontwork\candidates2\ZhiMangXing.ttf')),
    ('柳尖毛草(现有)', os.path.join(ROOT, r'_fontwork\candidates2\LiuJianMaoCao.ttf')),
]

SIZE = 90


def render_row(font_path, name):
    """纯字形并排，不做任何变换，先看字体本来长什么样"""
    try:
        font = ImageFont.truetype(font_path, SIZE)
    except Exception as e:
        return None, str(e)

    layers = []
    for ch in name:
        big = SIZE * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        try:
            ImageDraw.Draw(c).text((big // 2, big // 2), ch, font=font,
                                   fill=INK + (255,), anchor='mm')
        except Exception as e:
            return None, str(e)
        bb = c.getbbox()
        if not bb:
            return None, '缺字 ' + ch
        layers.append(c.crop(bb))

    maxh = max(l.height for l in layers)
    gap = 12
    total = sum(l.width for l in layers) + gap * (len(layers) - 1)
    img = Image.new('RGB', (total + 60, maxh + 40), BG)
    x = 30
    for l in layers:
        img.paste(l, (x, 20 + (maxh - l.height) // 2), l)
        x += l.width + gap
    return img, None


rows = []
for fname, fpath in FONTS:
    if not os.path.exists(fpath):
        print(f'✗ {fname}: 文件不存在')
        continue
    for name in NAMES:
        img, err = render_row(fpath, name)
        if img is None:
            print(f'✗ {fname} / {name}: {err}')
            continue
        rows.append((f'{fname} · {name}', img))
        print(f'✓ {fname} / {name}')

if rows:
    sw = max(im.width for _, im in rows) + 340
    sh = sum(im.height + 6 for _, im in rows) + 16
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, r'_fontwork\candidates2\ZCOOLXiaoWei.ttf'), 17)
    except Exception:
        lf = ImageFont.load_default()
    y = 8
    for label, im in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 330, y + im.height // 2 - 8), label, fill=(30, 30, 30), font=lf)
        y += im.height + 6
    out = os.path.join(OUT, 'new-signature-fonts.png')
    sheet.save(out)
    print('\n效果图:', out)
