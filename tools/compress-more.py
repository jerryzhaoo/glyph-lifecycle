"""压缩字体到 Data URL 安全的体积（<200KB base64）

之前的教训：844KB 的 Data URL 会被截断，静默失败。
但 161KB 应该在安全范围内。

策略：优先用 Data URL（最简单可靠），失败才用本地文件。
同时把字体子集进一步收紧到「姓氏 + 高频名字字」，确保体积够小。
"""
import base64
import os
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
DL = r'C:\Users\jerry\Downloads'
WORK = os.path.join(ROOT, '_fontwork')

FONTS = [
    ('JingDianSign', '经典个性签名', os.path.join(DL, '经典.ttf')),
    ('WenRou', 'Aa温柔', os.path.join(DL, '温柔.ttf')),
    ('AMei', '阿美手写', os.path.join(DL, '阿美.ttf')),
]

# 当前字符集：578 字
cf = os.path.join(WORK, 'charset-sign.txt')
if not os.path.exists(cf):
    raise SystemExit('字符集缺失')

print('=== 当前体积 ===')
for family, cn, src in FONTS:
    p = os.path.join(ROOT, 'miniprogram', 'utils', f'font_{family}.js')
    if os.path.exists(p):
        kb = os.path.getsize(p) / 1024
        print(f'  {cn:14s} {kb:7.1f} KB  {"✓ 安全" if kb < 200 else "⚠ 偏大"}')

print('\n=== 尝试更激进的压缩（去掉 GSUB/GPOS 等）===')
for family, cn, src in FONTS:
    if not os.path.exists(src):
        continue
    out = os.path.join(WORK, f'{family}.mini.woff2')
    try:
        subset.main([
            src, f'--text-file={cf}', f'--output-file={out}',
            '--flavor=woff2',
            '--layout-features=',           # 去掉所有 OpenType 特性
            '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH,kern,cmap_10,cmap_6',
            '--name-IDs=',
            '--name-languages=0x409',
            '--recalc-bounds',
            '--recalc-timestamp',
            '--canonical-order',
        ])
        kb = os.path.getsize(out) / 1024
        b64kb = kb * 4 / 3
        print(f'  {cn:14s} woff2 {kb:6.1f} KB → base64 {b64kb:6.1f} KB')
    except Exception as e:
        print(f'  {cn}: 失败 {str(e)[:60]}')
