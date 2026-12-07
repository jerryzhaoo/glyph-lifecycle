"""把 Aa温柔 压到 180KB 以下

诊断依据（真机日志）：
  JingDianSign  116 KB  dataurl 成功
  AMei          177 KB  dataurl 成功
  WenRou        215 KB  两条路均失败
  → Data URL 上限在 177~215 KB 之间，目标压到 180 KB 以下

尝试的手段：
  1. 降低 unitsPerEm：WenRou 是 1000，而 JingDianSign 只有 256。
     unitsPerEm 越小，字形坐标数值越小，woff2 的变长编码压缩率越高。
  2. 坐标取整（去掉小数精度）
  3. 更彻底的子集化
"""
import base64
import os
import subprocess

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.scaleUpem import scale_upem

ROOT = r'V:\code\glyph-lifecycle'
DL = r'C:\Users\jerry\Downloads'
WORK = os.path.join(ROOT, '_fontwork')

SRC = os.path.join(DL, '温柔.ttf')
CF = os.path.join(WORK, 'charset-sign.txt')

if not os.path.exists(SRC):
    raise SystemExit('源文件缺失: ' + SRC)
if not os.path.exists(CF):
    raise SystemExit('字符集缺失')

print('=== 原始 ===')
print('  文件大小: %.1f KB' % (os.path.getsize(SRC) / 1024))
f0 = TTFont(SRC, lazy=True, fontNumber=0)
print('  unitsPerEm:', f0['head'].unitsPerEm)
print('  字形数:', len(f0.getGlyphOrder()))
f0.close()

results = []

# 方案 1：仅子集化（当前做法，已知 215 KB）
out1 = os.path.join(WORK, 'WenRou.opt1.woff2')
subset.main([
    SRC, f'--text-file={CF}', f'--output-file={out1}',
    '--flavor=woff2', '--layout-features=', '--no-hinting',
    '--desubroutinize',
    '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH,kern',
    '--name-IDs=', '--recalc-bounds',
])
kb1 = os.path.getsize(out1) / 1024 * 4 / 3
results.append(('仅子集化（当前）', kb1))
print('\n方案1 仅子集化: base64 %.1f KB' % kb1)

# 方案 2：降到 unitsPerEm=256 再子集化
print('\n方案2 降 unitsPerEm 256 …')
tmp2 = os.path.join(WORK, 'WenRou.upem256.ttf')
try:
    f = TTFont(SRC, fontNumber=0)
    scale_upem(f, 256)
    f.save(tmp2)
    f.close()
    print('  转换完成, 大小 %.1f KB' % (os.path.getsize(tmp2) / 1024))

    out2 = os.path.join(WORK, 'WenRou.opt2.woff2')
    subset.main([
        tmp2, f'--text-file={CF}', f'--output-file={out2}',
        '--flavor=woff2', '--layout-features=', '--no-hinting',
        '--desubroutinize',
        '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH,kern',
        '--name-IDs=', '--recalc-bounds',
    ])
    kb2 = os.path.getsize(out2) / 1024 * 4 / 3
    results.append(('unitsPerEm=256', kb2))
    print('  方案2 base64: %.1f KB' % kb2)
except Exception as e:
    print('  失败:', type(e).__name__, str(e)[:80])

# 方案 3：降到 unitsPerEm=512
print('\n方案3 降 unitsPerEm 512 …')
tmp3 = os.path.join(WORK, 'WenRou.upem512.ttf')
try:
    f = TTFont(SRC, fontNumber=0)
    scale_upem(f, 512)
    f.save(tmp3)
    f.close()

    out3 = os.path.join(WORK, 'WenRou.opt3.woff2')
    subset.main([
        tmp3, f'--text-file={CF}', f'--output-file={out3}',
        '--flavor=woff2', '--layout-features=', '--no-hinting',
        '--desubroutinize',
        '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH,kern',
        '--name-IDs=', '--recalc-bounds',
    ])
    kb3 = os.path.getsize(out3) / 1024 * 4 / 3
    results.append(('unitsPerEm=512', kb3))
    print('  方案3 base64: %.1f KB' % kb3)
except Exception as e:
    print('  失败:', type(e).__name__, str(e)[:80])

print('\n=== 汇总 ===')
print('目标: < 180 KB')
for name, kb in results:
    flag = '✓ 可用' if kb < 180 else '✗ 仍超'
    print('  %-22s %7.1f KB  %s' % (name, kb, flag))
