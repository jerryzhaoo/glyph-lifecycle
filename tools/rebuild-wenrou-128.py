"""用 upem=128 重建 Aa温柔，确保 Data URL 字符数安全

真机确认的成功线：156,323 字符（阿美手写）
upem=128 后：140,552 字符，低于成功线 10%，有余量。
"""
import base64
import os

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.scaleUpem import scale_upem

ROOT = r'V:\code\glyph-lifecycle'
DL = r'C:\Users\jerry\Downloads'
WORK = os.path.join(ROOT, '_fontwork')
MP = os.path.join(ROOT, 'miniprogram')

SRC = os.path.join(DL, '温柔.ttf')
CF = os.path.join(WORK, 'charset-sign.txt')
TARGET_UPEM = 128

tmp = os.path.join(WORK, 'WenRou.final%d.ttf' % TARGET_UPEM)
out = os.path.join(WORK, 'WenRou.final%d.woff2' % TARGET_UPEM)

f = TTFont(SRC, fontNumber=0)
old_upem = f['head'].unitsPerEm
scale_upem(f, TARGET_UPEM)
f.save(tmp)
f.close()

subset.main([
    tmp, '--text-file=' + CF, '--output-file=' + out,
    '--flavor=woff2', '--layout-features=', '--no-hinting',
    '--desubroutinize',
    '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH,kern',
    '--name-IDs=', '--recalc-bounds',
])

b64 = base64.b64encode(open(out, 'rb').read()).decode('ascii')
dst = os.path.join(MP, 'utils', 'font_WenRou.js')
with open(dst, 'w', encoding='utf-8', newline='\n') as fh:
    fh.write('// Aa温柔（unitsPerEm=%d 深度压缩，Data URL %d 字符）\n' % (TARGET_UPEM, len(b64) + 22))
    fh.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")

print('Aa温柔')
print('  upem: %d → %d' % (old_upem, TARGET_UPEM))
print('  二进制: %.1f KB' % (os.path.getsize(out) / 1024))
print('  Data URL: %d 字符' % (len(b64) + 22))
print('  成功线: 156,323 字符')
print('  %s' % ('✓ 安全（低于成功线）' if len(b64) + 22 < 156323 else '✗ 仍超'))

# 验证字形
from fontTools.ttLib import TTFont as TF2
import io
fv = TF2(io.BytesIO(open(out, 'rb').read()), fontNumber=0)
cmap = fv.getBestCmap()
miss = [c for c in '林疏影' if ord(c) not in cmap]
print('  覆盖林疏影: %s' % ('✓' if not miss else '✗ 缺 ' + ''.join(miss)))
fv.close()

main = 0
for dp, _, fs in os.walk(MP):
    for fn in fs:
        main += os.path.getsize(os.path.join(dp, fn))
print('\n主包: %.0f KB / 2048 KB' % (main / 1024))
