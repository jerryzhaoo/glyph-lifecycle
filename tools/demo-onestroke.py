"""分析 yishuzi「一笔艺术签」的几何特征

从用户截图观察到的特征（赵宏伟 三字）：
  1. 有一条**贯穿全幅的长横线**，从左下方起笔，一路向右上扬，
     穿过所有字，末梢超出最后一个字很多
  2. 首字（赵）的起笔从很低的位置开始，形成一个向左下的长撇
  3. 末字（伟）的竖笔下拉很长，超出字底
  4. 字与字之间的空隙被这条长横"串"起来
  5. 整体是一个连续的墨迹，不是独立的字

这类效果的本质：
  **不是字体的字形，而是「字形 + 贯穿线」的组合**

  字形部分：用的还是普通行草字体
  贯穿线部分：一条从首字起笔位置画到末字之后的长弧线，
             宽度有粗细变化（起笔细、中段粗、收笔尖）

  这条线在视觉上把独立的字"串联"成一体，产生「一笔写就」的错觉。

业界实现方式（三种）：
  A. 字体方案：购买/制作专门的签名连笔字体
     - 每个字形的左右边界有延伸笔画，设计时就考虑了连笔
     - 需要为「字与字的组合」做设计，或依赖 OpenType 连字
     - yishuzi 的「一笔艺术签」大概率是这种

  B. 算法方案：字形 + 自动生成的贯穿线
     - 用普通行草字体渲染字
     - 计算所有字的整体包围盒
     - 生成一条穿过所有字的贝塞尔曲线（起笔在首字左下，收笔在末字右侧）
     - 用可变宽度的笔刷绘制这条线
     - 调整字距让字紧咬，线条填补空隙，形成连笔错觉

  C. 手绘方案：人工为每个常见姓名画一条签名
     - 不可能覆盖所有名字，只能做 TOP N
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
OUT = os.path.join(ROOT, '_preview')
os.makedirs(OUT, exist_ok=True)

INK = (25, 30, 160)  # 截图里的蓝色墨
BG = (253, 251, 246)
W, H = 340, 165
SCALE = 3

# 用已有的签名/草书字体做字形
FONTS = {
    '经典个性签名': r'C:\Users\jerry\Downloads\经典.ttf',
    '柳尖毛草': r'_fontwork\candidates2\LiuJianMaoCao.ttf',
}

NAME = '赵宏伟'


def render_with_swash(font_path, name, W=340, H=165):
    """方案 B 演示：字形 + 贯穿长横"""
    if not os.path.exists(font_path):
        return None

    chars = list(name)
    n = len(chars)

    try:
        probe = ImageFont.truetype(font_path, 200)
    except Exception:
        return None

    # 测每个字的墨迹宽高
    metrics = []
    for ch in chars:
        bb = probe.getbbox(ch)
        if not bb:
            return None
        metrics.append({
            'w': (bb[2] - bb[0]) / 200.0,
            'h': (bb[3] - bb[1]) / 200.0,
        })

    padX, padY = 14, 12
    usableW = W - padX * 2
    usableH = H - padY * 2

    # 字距很紧（连笔签名特征）
    GAP = -0.22
    sumW = sum(m['w'] for m in metrics)
    gapTotal = GAP * (sumW / n) * (n - 1)
    size = usableW / max(sumW + gapTotal, 0.1)
    # 高度约束
    size = min(size, usableH / max(max(m['h'] for m in metrics), 0.1))

    sizes = [size] * n
    charW = [sizes[i] * metrics[i]['w'] for i in range(n)]
    totalW = sum(charW) + GAP * (sum(charW) / n) * (n - 1)

    startX = padX + (usableW - totalW) / 2
    baseY = H / 2 + (size * max(m['h'] for m in metrics)) / 2

    img = Image.new('RGB', (int(W * SCALE), int(H * SCALE)), BG)

    # --- 先画贯穿长横（在字的下层，模拟笔画穿过）---
    draw = ImageDraw.Draw(img)

    # 起点：首字左下（比字底再低一些），终点：末字右侧之外
    x0 = startX - size * 0.10
    y0 = baseY + size * 0.30
    x1 = startX + totalW + size * 0.55
    y1 = baseY - size * 0.62

    pts = []
    steps = 60
    for i in range(steps + 1):
        t = i / steps
        # 微弧度：起笔略下沉，中段平，收笔上扬
        px = x0 + (x1 - x0) * t
        py = y0 + (y1 - y0) * (t ** 0.78) - math.sin(math.pi * t) * size * 0.06
        pts.append((px, py))

    # 可变宽度：起笔细 → 中段粗 → 收笔尖
    baseW = size * 0.045
    for i in range(1, len(pts)):
        t = i / steps
        if t < 0.08:
            w = baseW * (0.25 + t / 0.08 * 0.75)
        elif t < 0.35:
            w = baseW * (1.0 + (t - 0.08) * 0.7)
        elif t < 0.85:
            w = baseW * 1.15
        else:
            w = baseW * 1.15 * (1 - (t - 0.85) / 0.15 * 0.92)
        w = max(0.5, w)

        a = pts[i - 1]
        b = pts[i]
        draw.line([(a[0] * SCALE, a[1] * SCALE), (b[0] * SCALE, b[1] * SCALE)],
                  fill=INK, width=max(1, int(w * SCALE)))
        r = w * SCALE / 2
        draw.ellipse([b[0] * SCALE - r, b[1] * SCALE - r,
                      b[0] * SCALE + r, b[1] * SCALE + r], fill=INK)

    # --- 再画字（覆盖在线上面）---
    cursor = startX
    for i in range(n):
        px = max(8, int(sizes[i] * SCALE))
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
        img.paste(c, (int(cx * SCALE - c.width / 2), int(baseY * SCALE - c.height)), c)
        cursor += charW[i] + GAP * (sum(charW) / n)

    return img


rows = []
for fname, fpath in FONTS.items():
    im = render_with_swash(fpath, NAME)
    if im:
        rows.append((f'方案B 演示 · {fname}', im))
        print(f'✓ {fname}')
    else:
        print(f'✗ {fname} 渲染失败')

if rows:
    sw = max(im.width for _, im in rows) + 300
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
        d.text((sw - 290, y + im.height // 2 - 8), label, fill=(30, 30, 30), font=lf)
        y += im.height + 10
    out = os.path.join(OUT, 'onestroke-demo.png')
    sheet.save(out)
    print('\n演示图:', out)
