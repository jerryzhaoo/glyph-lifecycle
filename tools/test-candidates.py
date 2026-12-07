"""实测候选字体：并排渲染「李易峰」，看哪个像艺术签"""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
FONTDIR = os.path.join(ROOT, '_fontwork', 'candidates')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (18, 26, 170)
BG = (255, 255, 255)

# 统一用「李易峰」（与参考图一致），另外加一个证明确实随名字变化
NAMES = ['李易峰']

# 只测有 CJK 覆盖的字体
FONTS = [
    ('柳建毛草', 'LiuJianMaoCao.ttf'),
    ('钟齐志莽行书', 'ZhiMangXing.ttf'),
    ('马善政毛笔楷书', 'MaShanZheng.ttf'),
    ('龙藏体', 'LongCang.ttf'),
    ('站酷小薇', 'ZCOOLXiaoWei.ttf'),
    ('站酷庆科黄油', 'ZCOOLQingKeHuangYou.ttf'),
    ('站酷快乐体', 'ZCOOLKuaiLe.ttf'),
    ('思源宋体', 'SourceHanSerifSC.otf'),
]

SIZE = 110


def render(name, font_path, tight=True):
    """并排渲染（字距收紧，模拟签名排布）"""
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
            return None, f'缺字: {ch}'
        layers.append(c.crop(bbox))

    if not layers:
        return None, '无字形'

    maxh = max(l.height for l in layers)
    gap = -int(layers[0].width * 0.08) if tight else int(layers[0].width * 0.05)
    total_w = sum(l.width for l in layers) + gap * (len(layers) - 1)
    margin = 30
    W = total_w + margin * 2
    H = maxh + margin * 2
    img = Image.new('RGB', (max(1, W), max(1, H)), BG)
    x = margin
    for layer in layers:
        y = margin + (maxh - layer.height) // 2
        img.paste(layer, (x, y), layer)
        x += layer.width + gap
    return img, None


rows = []
for label, fname in FONTS:
    path = os.path.join(FONTDIR, fname)
    if not os.path.exists(path):
        print(f'跳过（不存在）: {label}')
        continue
    img, err = render('李易峰', path)
    if img is None:
        print(f'✗ {label}: {err}')
        continue
    # 放大 1.5 倍便于观察
    img = img.resize((int(img.width * 1.5), int(img.height * 1.5)), Image.LANCZOS)
    rows.append((label, img))
    print(f'✓ {label}: {img.size}')

if rows:
    maxw = max(im.width for _, im in rows)
    gapy = 18
    totalh = sum(im.height + gapy for _, im in rows)
    sheet = Image.new('RGB', (maxw + 40, totalh + 20), (240, 240, 240))
    y = 10
    d = ImageDraw.Draw(sheet)
    for label, im in rows:
        sheet.paste(im, (20, y))
        y += im.height + gapy
    p = os.path.join(OUT, 'font-candidates-1.png')
    sheet.save(p)
    print(f'\n对比图: {p}')
    print('顺序（上→下）:')
    for i, (label, _) in enumerate(rows, 1):
        print(f'  {i}. {label}')
