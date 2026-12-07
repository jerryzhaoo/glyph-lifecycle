"""验证降 upem 后字形质量没有损失

关键：scale_upem 是矢量缩放，理论无损；但要确认
  - 字形仍完整覆盖
  - PIL 渲染出来还是原来的手写体（不是宋体、不是变形）
"""
import base64
import io
import os

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')
OUT = os.path.join(ROOT, '_preview')

FONTS = [
    ('JingDianSign', '经典个性签名'),
    ('WenRou', 'Aa温柔'),
    ('AMei', '阿美手写'),
]

NAME = '林疏影'
rows = []

for family, cn in FONTS:
    p = os.path.join(ROOT, 'miniprogram', 'utils', 'font_%s.js' % family)
    src = io.open(p, encoding='utf-8').read()
    idx = src.find('base64,')
    b64 = src[idx + 7:].split("'")[0].strip()
    raw = base64.b64decode(b64)

    # 校验
    f = TTFont(io.BytesIO(raw), fontNumber=0)
    cmap = f.getBestCmap()
    upm = f['head'].unitsPerEm
    nglyph = len(f.getGlyphOrder())
    missing = [c for c in NAME if ord(c) not in cmap]
    f.close()

    info = '%s upem=%d 字形=%d' % (cn, upm, nglyph)
    if missing:
        info += ' 缺字:' + ''.join(missing)
    print(info)

    # 落盘用 PIL 渲染
    tmp = os.path.join(WORK, '_chk_%s.woff2' % family)
    with open(tmp, 'wb') as fh:
        fh.write(raw)

    font = ImageFont.truetype(tmp, 70)
    tw = 320
    th = 110
    img = Image.new('RGB', (tw, th), (253, 251, 246))
    d = ImageDraw.Draw(img)
    d.text((10, 18), NAME, font=font, fill=(25, 30, 120))
    rows.append((cn + '  %dKB' % (len(raw) // 1024), img))

if rows:
    sw = max(im.width for _, im in rows) + 220
    sh = sum(im.height + 8 for _, im in rows) + 12
    sheet = Image.new('RGB', (sw, sh), (238, 235, 229))
    d = ImageDraw.Draw(sheet)
    try:
        lf = ImageFont.truetype(os.path.join(WORK, 'candidates2', 'ZCOOLXiaoWei.ttf'), 15)
    except Exception:
        lf = ImageFont.load_default()
    y = 6
    for label, im in rows:
        sheet.paste(im, (0, y))
        d.text((sw - 200, y + im.height // 2 - 7), label, fill=(30, 30, 30), font=lf)
        y += im.height + 8
    out = os.path.join(OUT, 'upem256-check.png')
    sheet.save(out)
    print('\n对比图:', out)
