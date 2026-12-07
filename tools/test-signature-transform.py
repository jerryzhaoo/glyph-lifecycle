"""测试：对现有书法字体施加「签名式变换」，看能否接近参考图效果

参考图特征（从用户截图提炼）：
1. 强烈横向压缩 + 纵向拉长（字形变瘦高）—— 实际是横向拉伸让字更宽扁
2. 大幅倾斜（-20° ~ -30°）
3. 字与字明显重叠（负字距）
4. 末字向右拖出一条长横线（甩尾）
5. 笔画粗细对比强
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTDIR = os.path.join(ROOT, '_fontwork')
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

name = '李易峰'
SCALE = 4
INK = (20, 30, 190)  # 参考图是蓝色
BG = (255, 255, 255)

fonts = [
    ('ZhiMangXing', 'ZhiMangXing.ttf'),
    ('MaShanZheng', 'MaShanZheng.ttf'),
    ('LongCang', 'LongCang.ttf'),
]

# 签名式变换参数
VARIANTS = [
    {
        'label': 'A 温和',
        'scaleX': 1.25, 'scaleY': 0.92, 'slant': -14, 'gapRatio': -0.10, 'swash': True,
    },
    {
        'label': 'B 中等',
        'scaleX': 1.45, 'scaleY': 0.85, 'slant': -20, 'gapRatio': -0.22, 'swash': True,
    },
    {
        'label': 'C 夸张',
        'scaleX': 1.70, 'scaleY': 0.78, 'slant': -26, 'gapRatio': -0.34, 'swash': True,
    },
]


def render_variant(font_path, variant, chars):
    base_size = 120
    font = ImageFont.truetype(font_path, base_size)

    # 每字渲染成图层
    layers = []
    for ch in chars:
        big = base_size * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        ImageDraw.Draw(c).text((big // 2, big // 2), ch, font=font, fill=INK + (255,), anchor='mm')
        bbox = c.getbbox()
        if not bbox:
            continue
        c = c.crop(bbox)
        w, h = c.size

        # 1. 缩放（横拉纵压）
        nw = max(1, int(w * variant['scaleX']))
        nh = max(1, int(h * variant['scaleY']))
        c = c.resize((nw, nh), Image.LANCZOS)

        # 2. 倾斜
        shear = math.tan(math.radians(variant['slant']))
        sw, sh = c.size
        c = c.transform((sw + int(abs(shear) * sh), sh), Image.AFFINE,
                        (1, shear, -min(0, shear) * sh, 0, 1, 0), resample=Image.BICUBIC)
        layers.append(c)

    if not layers:
        return None

    # 排布（负字距产生重叠）
    widths = [l.width for l in layers]
    maxH = max(l.height for l in layers)
    gap = int(layers[0].width * variant['gapRatio'])
    total_w = sum(widths) + gap * (len(layers) - 1)

    margin = 40
    W = total_w + margin * 2 + (200 if variant['swash'] else 0)
    H = maxH + margin * 2
    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)

    # 贴字（垂直居中对齐基线）
    x = margin
    positions = []
    for layer in layers:
        y = margin + (maxH - layer.height) // 2
        img.paste(layer, (x, y), layer)
        positions.append((x, y, layer))
        x += layer.width + gap

    # 甩尾：从末字底部向右拖出长横线（签名标志性特征）
    if variant['swash'] and positions:
        lx, ly, last = positions[-1]
        # 从末字中心偏下开始
        start_x = lx + last.width * 0.55
        start_y = ly + last.height * 0.72
        end_x = W - margin * 0.4
        # 一条微微上扬的粗线
        pts = []
        steps = 30
        for i in range(steps + 1):
            t = i / steps
            px = start_x + (end_x - start_x) * t
            py = start_y - (start_y - (ly + last.height * 0.55)) * t
            pts.append((px, py))
        # 变宽绘制：起笔粗、收笔细
        for i in range(1, len(pts)):
            t = i / (len(pts) - 1)
            w = max(1, int(9 * (1 - t * 0.75) * SCALE / 4 * 1.6))
            d.line([pts[i - 1], pts[i]], fill=INK, width=w)

    return img


rows = []
for fname, ffile in fonts:
    fpath = os.path.join(FONTDIR, ffile)
    if not os.path.exists(fpath):
        print('缺失字体:', ffile)
        continue
    for v in VARIANTS:
        im = render_variant(fpath, v, name)
        if im is None:
            continue
        im = im.resize((im.width * SCALE // 2, im.height * SCALE // 2), Image.LANCZOS)
        rows.append((f'{fname} - {v["label"]}', im))
        print(f'{fname} {v["label"]}: {im.size}')

if rows:
    maxw = max(im.width for _, im in rows)
    totalh = sum(im.height for _, im in rows)
    sheet = Image.new('RGB', (maxw, totalh), (245, 245, 245))
    y = 0
    for label, im in rows:
        sheet.paste(im, (0, y))
        y += im.height
    p = os.path.join(OUT, 'signature-transform-test.png')
    sheet.save(p)
    print('\n测试图:', p)
    print('顺序（上→下）:')
    for label, _ in rows:
        print('  ' + label)
