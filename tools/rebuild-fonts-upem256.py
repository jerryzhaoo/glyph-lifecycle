"""重建 3 款字体，统一用 unitsPerEm=256 压缩

真机日志证实：Data URL 上限在 177~215 KB 之间
  JingDianSign  116 KB  ✓
  AMei          177 KB  ✓
  WenRou        215 KB  ✗

WenRou 降到 unitsPerEm=256 后 → 162 KB ✓
顺便把另两款也统一降 upem，进一步减小体积。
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

FONTS = [
    ('JingDianSign', '经典个性签名', os.path.join(DL, '经典.ttf')),
    ('WenRou', 'Aa温柔', os.path.join(DL, '温柔.ttf')),
    ('AMei', '阿美手写', os.path.join(DL, '阿美.ttf')),
]

CF = os.path.join(WORK, 'charset-sign.txt')
TARGET_UPEM = 256

total = 0
print('=== 重建 3 款字体（unitsPerEm=%d）===\n' % TARGET_UPEM)

for family, cn, src in FONTS:
    if not os.path.exists(src):
        print('✗ %s: 源文件缺失' % cn)
        continue

    # 1. 降 upem
    tmp = os.path.join(WORK, family + '.upem.ttf')
    f = TTFont(src, fontNumber=0)
    old_upem = f['head'].unitsPerEm
    if old_upem != TARGET_UPEM:
        scale_upem(f, TARGET_UPEM)
    f.save(tmp)
    f.close()

    # 2. 子集化
    out = os.path.join(WORK, family + '.final.woff2')
    subset.main([
        tmp, '--text-file=' + CF, '--output-file=' + out,
        '--flavor=woff2', '--layout-features=', '--no-hinting',
        '--desubroutinize',
        '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH,kern',
        '--name-IDs=', '--recalc-bounds',
    ])

    # 3. 生成 js
    b64 = base64.b64encode(open(out, 'rb').read()).decode('ascii')
    dst = os.path.join(MP, 'utils', 'font_%s.js' % family)
    with open(dst, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('// %s（unitsPerEm=%d 压缩）\n' % (cn, TARGET_UPEM))
        fh.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")

    kb = os.path.getsize(dst) / 1024
    total += kb
    ok = '✓' if kb < 180 else '✗ 仍超限'
    print('  %-14s upem %d→%d  base64 %6.1f KB  %s' % (cn, old_upem, TARGET_UPEM, kb, ok))

print('\n3 款合计: %.0f KB' % total)

main = 0
for dp, _, fs in os.walk(MP):
    for fn in fs:
        main += os.path.getsize(os.path.join(dp, fn))
print('主包: %.0f KB / 2048 KB' % (main / 1024))
