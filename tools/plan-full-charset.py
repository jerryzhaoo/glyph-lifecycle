"""测算：不同字体数量 × 完整字符集（566字）的体积

目标：在 2048 KB 主包内，做到「字符覆盖完整」而不是「字体数量多」。
当前其他内容 621 KB（1993 - 1372），可用给字体 = 1427 KB
"""
import base64
import os
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')

FONTS = [
    ('YSFoXi', '演示佛系体', r'_fontwork\artfonts\36_演示佛系体.ttf'),
    ('YSYouRan', '演示悠然小楷', r'_fontwork\artfonts\32_演示悠然小楷.ttf'),
    ('YSXiaXing', '演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf'),
    ('HLZhuoShu', '鸿雷拙书简体', r'_fontwork\artfonts\31_鸿雷拙书简体.ttf'),
    ('ZhiMangXing', '芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf'),
    ('LiuJianMaoCao', '柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf'),
]

# 完整字符集：姓氏 121 + 名字 445 + 示例名 + 固定文字
script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const s = new Set();
lib.SURNAMES.forEach(x => s.add(x.ch));
lib.CHARS.forEach(x => s.add(x.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰','李白','王小明','张三丰']
  .forEach(n => [...n].forEach(c => s.add(c)));
['字生字灭','之印','艺术签'].forEach(n => [...n].forEach(c => s.add(c)));
'0123456789'.split('').forEach(c => s.add(c));
console.log([...s].join(''));
'''
r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
charset = r.stdout.strip()
cf = os.path.join(WORK, 'charset-full.txt')
with open(cf, 'w', encoding='utf-8', newline='\n') as f:
    f.write(charset)
print(f'完整字符集: {len(charset)} 字\n')

AVAILABLE = 1427  # 可给字体的空间

sizes = {}
for family, cn, src_rel in FONTS:
    src = os.path.join(ROOT, src_rel)
    if not os.path.exists(src):
        continue
    out = os.path.join(WORK, f'{family}.full.woff2')
    try:
        subset.main([
            src, f'--text-file={cf}', f'--output-file={out}',
            '--flavor=woff2', '--layout-features=', '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH',
            '--name-IDs=1', '--name-languages=0x409', '--recalc-bounds',
        ])
    except Exception as e:
        print(f'✗ {family}: {str(e)[:40]}')
        continue
    kb = os.path.getsize(out) / 1024 * 4 / 3
    sizes[family] = (cn, kb)
    print(f'  {cn:<12} {kb:7.0f} KB')

print(f'\n可用空间: {AVAILABLE} KB')
print('\n=== 组合方案（按体积从小到大累加）===')
ordered = sorted(sizes.items(), key=lambda x: x[1][1])
cum = 0
chosen = []
for fam, (cn, kb) in ordered:
    if cum + kb <= AVAILABLE:
        cum += kb
        chosen.append((fam, cn, kb))
        print(f'  + {cn:<12} {kb:6.0f} KB  累计 {cum:.0f} KB ✓')
    else:
        print(f'  - {cn:<12} {kb:6.0f} KB  累计 {cum+kb:.0f} KB ✗ 超限')

print(f'\n最多可放 {len(chosen)} 款，占用 {cum:.0f} KB')
print('字体:', '、'.join(c[1] for c in chosen))
