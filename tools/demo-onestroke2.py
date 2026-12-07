"""深入分析 yishuzi 一笔签的几何参数

用户截图「赵宏伟」的具体特征（目测像素比例）：

1. 长横的起点
   - 在「赵」字的**左下方**，低于字底约 0.3 个字高
   - 起点处有一个向左的小钩（起笔顿点）

2. 长横的轨迹
   - 从左下向右上，**斜率约 -18°**
   - 穿过「赵」的底部、「宏」的中部、「伟」的中上部
   - 不是直线，有轻微弧度（中段略下沉）

3. 长横的终点
   - 超出「伟」右侧约 0.5 个字宽
   - 收笔处是**尖的**（渐细）

4. 长横的粗细
   - 起点细（约 0.02 字高）
   - 中段最粗（约 0.05 字高）
   - 收笔极细（趋近 0）

5. 字的位置
   - 三个字沿这条斜线**逐字上升**
   - 每个字相对上一个小幅上移（约 0.05 字高）

6. 首字额外笔画
   - 「赵」的左下有一个明显的长撇，和长横的起点相接

关键洞察：
  这条长横**不是装饰线，而是"共用笔画"** ——
  它在视觉上替代了「赵」的末笔、「宏」的底笔、「伟」的某笔，
  所以看起来是从字里长出来的，而不是叠加的。

  实现要诀：长横必须**穿过字形内部的笔画区域**（而不是在字下方平行走），
  并且和首字、末字的笔画有视觉接触点。

参数化：
  - 起点：(首字左边, 首字底 + 0.25×字高)
  - 终点：(末字右边 + 0.5×字宽, 末字顶 - 0.2×字高)
  - 斜率由这两点决定，约 -15° ~ -20°
  - 逐字上升 rise = 0.06 × 字高
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (25, 30, 160)
BG = (253, 251, 246)
W, H = 340, 165
SCALE = 3

FONTS = {
    '经典个性签名': r'C:\Users\jerry\Downloads\经典.ttf',
    '柳尖毛草': r'_fontwork\candidates2\LiuJianMaoCao.ttf',
    'Aa温柔': r'C:\Users\jerry\Downloads\温柔.ttf',
}

NAME = '赵宏伟'


def render(font_path, name, opts):
    """
    opts:
      gap        字距（负）
      rise       逐字上升比例
      slope      长横斜率（度，负值向上）
      overhang   长横起笔超出量（字高的倍数）
      tail       长横收笔超出量（字宽的倍数）
      lineRatio  长横最大粗细（字高的倍数）
    """
    if not os.path.exists(font_path):
        return None

    chars = list(name)
    n = len(chars)

    try:
        probe = ImageFont.truetype(font_path, 200)
    except Exception:
        return None

    metrics = []
    for ch in chars:
        bb = probe.getbbox(ch)
        if not bb:
            return None
        metrics.append({
            'w': (bb[2] - bb[0]) / 200.0,
            'h': (bb[3] - bb[1]) / 200.0,
        })

    padX, padY = 12, 14
    usableW = W - padX * 2
    usableH = H - padY * 2

    maxH = max(m['h'] for m in metrics)
    sumW = sum(m['w'] for m in metrics)
    gap = opts.get('gap', -0.20)
    gapTotal = gap * (sumW / n) * (n - 1)

    # 字号：同时受宽高约束
    sizeByW = usableW / max(sumW + gapTotal, 0.1)
    sizeByH = usableH / max(maxH + abs(opts.get('rise', 0.06)) * (n - 1), 0.1)
    size = min(sizeByW, sizeByH)

    charW = [size * metrics[i]['w'] for i in range(n)]
    gapPx = gap * (sum(charW) / n)
    totalW = sum(charW) + gapPx * (n - 1)

    startX = padX + (usableW - totalW) / 2
    rise = opts.get('rise', 0.06) * size

    # 每个字的基线（逐字上升）
    baselines = []
    for i in range(n):
        # 中间字作为基线中心
        offset = (i - (n - 1) / 2) * rise
        baselines.append(H / 2 + (size * maxH) / 2 - offset)

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    draw = ImageDraw.Draw(img)

    # ---------- 长横（画在字的下面，让字压住线，形成"字在线上"的层次） ----------
    charsLeft = startX
    charsRight = startX + totalW
    firstBaseline = baselines[0]
    lastBaseline = baselines[n - 1]

    # 起点：首字左下，低于首字底
    x0 = charsLeft - size * opts.get('overhang', 0.28)
    y0 = firstBaseline + size * 0.16

    # 终点：末字右侧之外，高于末字顶
    x1 = charsRight + size * opts.get('tail', 0.55)
    y1 = lastBaseline - size * maxH - size * 0.10

    steps = 80
    pts = []
    for i in range(steps + 1):
        t = i / steps
        px = x0 + (x1 - x0) * t
        # 轻微 S 弧：起笔略沉，中后段上扬
        py = y0 + (y1 - y0) * (t ** 0.82) - math.sin(math.pi * t) * size * 0.05
        pts.append((px, py))

    baseW = size * opts.get('lineRatio', 0.048)
    for i in range(1, len(pts)):
        t = i / steps
        # 起笔：从极细快速变粗（模拟毛笔落纸）
        if t < 0.06:
            w = baseW * (0.15 + (t / 0.06) * 0.85)
        # 中段：稳定且略粗
        elif t < 0.55:
            w = baseW * (1.0 + (t - 0.06) * 0.35)
        # 后段：缓慢收细
        elif t < 0.88:
            w = baseW * 1.17 * (1 - (t - 0.55) * 0.5)
        # 收笔：快速收尖
        else:
            w = baseW * 0.7 * (1 - (t - 0.88) / 0.12 * 0.96)
        w = max(0.3, w)

        a, b = pts[i - 1], pts[i]
        draw.line([(a[0] * SCALE, a[1] * SCALE), (b[0] * SCALE, b[1] * SCALE)],
                  fill=INK, width=max(1, int(w * SCALE)))
        r = w * SCALE / 2
        draw.ellipse([b[0] * SCALE - r, b[1] * SCALE - r,
                      b[0] * SCALE + r, b[1] * SCALE + r], fill=INK)

    # ---------- 字（覆盖在长横之上） ----------
    cursor = startX
    for i in range(n):
        px = max(8, int(size * SCALE))
        try:
            font = ImageFont.truetype(font_path, px)
        except Exception:
            return None
        big = px * 3
        c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        try:
            ImageDraw.Draw(c).text((big // 2, big // 2), chars[i], font=font,
                                   fill=INK + (255,), anchor='mm')
        except Exception:
            return None
        bb = c.getbbox()
        if not bb:
            return None
        c = c.crop(bb)

        cx = cursor + charW[i] / 2
        img.paste(c, (int(cx * SCALE - c.width / 2),
                      int(baselines[i] * SCALE - c.height)), c)
        cursor += charW[i] + gapPx

    return img


# 三组参数对比
VARIANTS = [
    ('A 温和（gap-0.20 rise0.05 长横细）',
     {'gap': -0.20, 'rise': 0.05, 'overhang': 0.28, 'tail': 0.55, 'lineRatio': 0.042}),
    ('B 激进（gap-0.26 rise0.08 长横粗）',
     {'gap': -0.26, 'rise': 0.08, 'overhang': 0.35, 'tail': 0.68, 'lineRatio': 0.055}),
    ('C 极简（gap-0.16 rise0.03 长横细）',
     {'gap': -0.16, 'rise': 0.03, 'overhang': 0.22, 'tail': 0.45, 'lineRatio': 0.036}),
]

rows = []
for vname, opts in VARIANTS:
    for fname, fpath in FONTS.items():
        im = render(fpath, NAME, opts)
        if im:
            rows.append((f'{vname.split("（")[0]} · {fname}', im))
            print(f'✓ {vname.split("（")[0]} / {fname}')

if rows:
    sw = max(im.width for _, im in rows) + 330
    sh = sum(im.height + 8 for _, im in rows) + 16
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, r'_fontwork\candidates2\ZCOOLXiaoWei.ttf'), 16)
    except Exception:
        lf = ImageFont.load_default()
    y = 8
    for label, im in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 320, y + im.height // 2 - 8), label, fill=(30, 30, 30), font=lf)
        y += im.height + 8
    out = os.path.join(OUT, 'onestroke-v2.png')
    sheet.save(out)
    print('\n对比图:', out)
