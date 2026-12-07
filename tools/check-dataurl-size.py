"""验证当前 WenRou 字体（163KB 版）的完整性和 Data URL 长度

诊断目标：确认 163KB 的 base64 是否真的能通过 loadFontFace。
上次日志显示 215KB 失败，现在 163KB 应该能过，但需要确认实际字符数。

Data URL 的字符数 = base64 长度 + 'data:font/woff2;base64,' 前缀 22 字符
"""
import base64
import io
import os

from fontTools.ttLib import TTFont

ROOT = r'V:\code\glyph-lifecycle'

FONTS = [
    ('JingDianSign', '经典个性签名', 'font_JingDianSign.js'),
    ('WenRou', 'Aa温柔', 'font_WenRou.js'),
    ('AMei', '阿美手写', 'font_AMei.js'),
]

print('=== 字体体积与 Data URL 长度 ===\n')
for family, cn, jsfile in FONTS:
    p = os.path.join(ROOT, 'miniprogram', 'utils', jsfile)
    src = io.open(p, encoding='utf-8').read()

    # 完整 module.exports 值
    idx1 = src.find("'data:")
    idx2 = src.rfind("'")
    dataurl = src[idx1 + 1:idx2]

    b64 = dataurl.split('base64,')[1]
    raw = base64.b64decode(b64)

    f = TTFont(io.BytesIO(raw), fontNumber=0)
    upm = f['head'].unitsPerEm
    nglyph = len(f.getGlyphOrder())
    cmap = f.getBestCmap()
    miss = [c for c in '林疏影' if ord(c) not in cmap]
    f.close()

    print('%s' % cn)
    print('  js 文件       : %.1f KB' % (os.path.getsize(p) / 1024))
    print('  二进制        : %.1f KB' % (len(raw) / 1024))
    print('  Data URL 字符 : %d' % len(dataurl))
    print('  upem          : %d' % upm)
    print('  字形数        : %d' % nglyph)
    print('  覆盖林疏影    : %s' % ('✓' if not miss else '✗ 缺 ' + ''.join(miss)))
    print()

print('=== 微信 loadFontFace Data URL 上限经验值 ===')
print('  已知 116 KB (JingDianSign) 成功')
print('  已知 177 KB (AMei 旧版)    成功')
print('  已知 215 KB (WenRou 旧版)  失败')
print('  → 当前 WenRou 是 163 KB，应该能过')
