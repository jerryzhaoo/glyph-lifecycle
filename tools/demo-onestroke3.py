"""一笔签 v3：用多边形填充绘制平滑的可变宽度笔画

之前的问题：
  用 line + circle 逐段绘制 → 呈串珠状、边缘毛糙、像一道划线

改进：
  1. 用**多边形填充**（polygon）绘制可变宽度笔画，边缘平滑
  2. 起笔加一个向左下的钩（模拟毛笔落笔顿点）
  3. 收笔延长并收成尖锋
  4. 笔画粗细按毛笔压力曲线变化（起细→中粗→收尖）
  5. 线条整体略微弯曲（不是直线）

毛笔压力曲线参考：
  落笔瞬间重（有明显顿点）→ 行笔平稳（中段最粗）→ 收笔提锋（渐细到零）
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
SCALE = 4   # 超采样，让多边形边缘更平滑

FONTS = {
    '经典个性签名': r'C:\Users\jerry\Downloads\经典.ttf',
    '柳尖毛草': r'_fontwork\candidates2\LiuJianMaoCao.ttf',
}

NAME = '赵宏伟'


def draw_stroke_polygon(draw, pts, widths, color, scale):
    """用多边形填充绘制可变宽度的平滑笔画

    做法：沿路径法线方向左右各偏移 width/2，形成闭合多边形，一次填充。
    这样边缘是平滑的，不会像逐段绘制那样出现串珠。
    """
    n = len(pts)
    if n < 2:
        return

    # 计算每个点的法线方向
    left = []
    right = []
    for i in range(n):
        if i == 0:
            dx = pts[1][0] - pts[0][0]
            dy = pts[1][1] - pts[0][1]
        elif i == n - 1:
            dx = pts[-1][0] - pts[-2][0]
            dy = pts[-1][1] - pts[-2][1]
        else:
            dx = pts[i + 1][0] - pts[i - 1][0]
            dy = pts[i + 1][1] - pts[i - 1][1]

        length = math.hypot(dx, dy) or 1
        # 法线（垂直方向）
        nx = -dy / length
        ny = dx / length

        hw = widths[i] / 2
        left.append((pts[i][0] + nx * hw, pts[i][1] + ny * hw))
        right.append((pts[i][0] - nx * hw, pts[i][1] - ny * hw))

    # 闭合多边形：左边正行 + 右边倒行
    poly = left + right[::-1]
    poly = [(p[0] * scale, p[1] * scale) for p in poly]
    draw.polygon(poly, fill=color)


def render(font_path, name, opts):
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
    gap = opts.get('gap', -0.22)
    gapTotal = gap * (sumW / n) * (n - 1)

    sizeByW = usableW / max(sumW + gapTotal, 0.1)
    sizeByH = usableH / max(maxH + abs(opts.get('rise', 0.05)) * (n - 1), 0.1)
    size = min(sizeByW, sizeByH)

    charW = [size * metrics[i]['w'] for i in range(n)]
    gapPx = gap * (sum(charW) / n)
    totalW = sum(charW) + gapPx * (n - 1)

    startX = padX + (usableW - totalW) / 2
    rise = opts.get('rise', 0.05) * size

    baselines = []
    for i in range(n):
        offset = (i - (n - 1) / 2) * rise
        baselines.append(H / 2 + (size * maxH) / 2 - offset)

    # 超采样画布
    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)
    draw = ImageDraw.Draw(img)

    # ============ 一笔贯穿的长笔画 ============
    charsLeft = startX
    charsRight = startX + totalW
    firstBaseline = baselines[0]
    lastBaseline = baselines[n - 1]

    # 主笔：从左下到右上
    x0 = charsLeft - size * opts.get('overhang', 0.30)
    y0 = firstBaseline + size * 0.10
    x1 = charsRight + size * opts.get('tail', 0.60)
    y1 = lastBaseline - size * maxH - size * 0.05

    steps = 120
    mainPts = []
    for i in range(steps + 1):
        t = i / steps
        px = x0 + (x1 - x0) * t
        # 轻微弧线：起笔略沉，中段微下沉，后段上扬
        py = y0 + (y1 - y0) * (t ** 0.85) - math.sin(math.pi * t) * size * 0.035
        mainPts.append((px, py))

    # 粗细：毛笔压力曲线
    baseW = size * opts.get('lineRatio', 0.052)
    widths = []
    for i in range(steps + 1):
        t = i / steps
        if t < 0.04:
            # 起笔：从细快速变粗（落笔顿点）
            w = baseW * (0.2 + (t / 0.04) * 1.05)
        elif t < 0.50:
            # 行笔：稳定略增
            w = baseW * (1.25 + (t - 0.04) * 0.20)
        elif t < 0.90:
            # 后段：缓慢收细
            w = baseW * 1.34 * (1 - (t - 0.50) * 0.55)
        else:
            # 收笔：快速收成尖锋
            w = baseW * 1.34 * 0.45 * (1 - (t - 0.90) / 0.10 * 0.97)
        widths.append(max(0.2, w))

    draw_stroke_polygon(draw, mainPts, widths, INK, SCALE)

    # ============ 起笔钩（向左下的小顿点）============
    if opts.get('hook', True):
        hookLen = size * 0.28
        hookPts = []
        hookW = []
        hsteps = 24
        for i in range(hsteps + 1):
            t = i / hsteps
            # 从主笔起点向左下延伸
            px = x0 - hookLen * t
            py = y0 + hookLen * 0.55 * t - math.sin(math.pi * t) * size * 0.03
            hookPts.append((px, py))
            # 从主笔的粗细逐渐收细到零
            hookW.append(max(0.2, baseW * 1.25 * (1 - t * 0.92)))
        hookPts = hookPts[::-1]
        hookW = hookW[::-1]
        draw_stroke_polygon(draw, hookPts, hookW, INK, SCALE)

    # ============ 字 ============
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

    # 降采样，得到平滑结果
    return img.resize((int(W * SCALE / 1.33), int(H * SCALE / 1.33)), Image.LANCZOS)


VARIANTS = [
    ('A gap-0.22 粗笔', {'gap': -0.22, 'rise': 0.05, 'overhang': 0.30, 'tail': 0.60, 'lineRatio': 0.052}),
    ('B gap-0.26 更粗', {'gap': -0.26, 'rise': 0.07, 'overhang': 0.36, 'tail': 0.72, 'lineRatio': 0.062}),
]

rows = []
for vname, opts in VARIANTS:
    for fname, fpath in FONTS.items():
        im = render(fpath, NAME, opts)
        if im:
            rows.append((f'{vname} · {fname}', im))
            print(f'✓ {vname} / {fname}')

if rows:
    sw = max(im.width for _, im in rows) + 320
    sh = sum(im.height + 10 for _, im in rows) + 16
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(ROOT, r'_fontwork\candidates2\ZCOOLXiaoWei.ttf'), 16)
    except Exception:
        lf = ImageFont.load_default()
    y = 8
    for label, im in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 310, y + im.height // 2 - 8), label, fill=(30, 30, 30), font=lf)
        y += im.height + 10
    out = os.path.join(OUT, 'onestroke-v3.png')
    sheet.save(out)
    print('\n对比图:', out)
