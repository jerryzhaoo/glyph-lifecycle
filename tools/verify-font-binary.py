"""验证 3 款字体的二进制文件是否真的有效

从 miniprogram/utils/font_*.js 里提取 base64，解码，检查：
  1. 魔数是否为 wOF2
  2. fontTools 能否解压并读出 cmap
  3. 能否覆盖「林疏影」
  4. 用 PIL 渲染，确认字形不是宋体
"""
import base64
import io
import os

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')

FONTS = [
    ('JingDianSign', '经典个性签名', 'font_JingDianSign.js'),
    ('WenRou', 'Aa温柔', 'font_WenRou.js'),
    ('AMei', '阿美手写', 'font_AMei.js'),
]

print('=== 字体文件有效性检查 ===\n')

for family, cn, jsfile in FONTS:
    p = os.path.join(ROOT, 'miniprogram', 'utils', jsfile)
    if not os.path.exists(p):
        print(f'✗ {cn}: 文件不存在 {jsfile}')
        continue

    src = io.open(p, encoding='utf-8').read()
    # 提取 base64
    idx = src.find("base64,")
    if idx < 0:
        print(f'✗ {cn}: 找不到 base64 标记')
        continue
    b64 = src[idx + 7:]
    # 去掉结尾的引号和分号
    b64 = b64.split("'")[0].strip()

    try:
        raw = base64.b64decode(b64)
    except Exception as e:
        print(f'✗ {cn}: base64 解码失败 {e}')
        continue

    magic = raw[:4]
    ok_magic = magic == b'wOF2'
    print(f'{cn}')
    print(f'  base64 长度 = {len(b64)}')
    print(f'  二进制大小 = {len(raw)/1024:.1f} KB')
    print(f'  魔数 = {magic!r}  {"✓ wOF2" if ok_magic else "✗ 不是 woff2!"}')

    # 用 fontTools 验证
    try:
        f = TTFont(io.BytesIO(raw), fontNumber=0)
        cmap = f.getBestCmap()
        upm = f['head'].unitsPerEm
        nglyphs = len(f.getGlyphOrder())
        missing = [c for c in '林疏影' if ord(c) not in cmap]
        print(f'  unitsPerEm = {upm}, 字形数 = {nglyphs}')
        print(f'  cmap 条目 = {len(cmap)}')
        print(f'  覆盖「林疏影」: {"✓ 全覆盖" if not missing else "✗ 缺 " + "".join(missing)}')
        f.close()
    except Exception as e:
        print(f'  ✗ fontTools 无法解析: {type(e).__name__}: {str(e)[:80]}')

    # 用 PIL 渲染，看字形
    tmp = os.path.join(WORK, f'_verify_{family}.woff2')
    with open(tmp, 'wb') as fh:
        fh.write(raw)
    try:
        font = ImageFont.truetype(tmp, 60)
        img = Image.new('RGB', (260, 90), (255, 255, 255))
        d = ImageDraw.Draw(img)
        d.text((10, 12), '林疏影', font=font, fill=(0, 0, 0))
        out = os.path.join(ROOT, '_preview', f'verify_{family}.png')
        img.save(out)
        print(f'  ✓ PIL 渲染成功 → {os.path.basename(out)}')
    except Exception as e:
        print(f'  ✗ PIL 渲染失败: {type(e).__name__}: {str(e)[:60]}')

    print()
