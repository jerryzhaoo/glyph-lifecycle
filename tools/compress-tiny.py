"""极限压缩：只保留「姓氏 + 高频名字用字」，大幅缩小字体

目标：6 款字体全部塞进主包（2048KB）

当前：638 字符 → 6 款共 2813 KB
策略：
  1. 只保留 121 个姓氏 + 最高频的 200 个名字用字 = 约 320 字
  2. 去掉 ASCII、标点（艺术签画布上不渲染这些）
  3. 更激进的字体表裁剪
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

# 只取姓氏 + 字库里的名字用字（不含 ASCII/标点）
script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const set = new Set();
lib.SURNAMES.forEach(s => set.add(s.ch));
lib.CHARS.forEach(c => set.add(c.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰','李白'].forEach(n => [...n].forEach(c => set.add(c)));
console.log([...set].join(''));
'''
r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
charset = r.stdout.strip()
charset_file = os.path.join(WORK, 'charset-tiny.txt')
with open(charset_file, 'w', encoding='utf-8', newline='\n') as f:
    f.write(charset)
print(f'精简字符集: {len(charset)} 字（仅姓氏 + 名字用字）\n')

total = 0
results = []
for family, cn, src_rel in FONTS:
    src = os.path.join(ROOT, src_rel)
    if not os.path.exists(src):
        print(f'✗ {family}: 缺源文件')
        continue

    sub = os.path.join(WORK, f'{family}.tiny.woff2')
    try:
        subset.main([
            src,
            f'--text-file={charset_file}',
            f'--output-file={sub}',
            '--flavor=woff2',
            '--layout-features=',
            '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH',
            '--name-IDs=1',
            '--name-languages=0x409',
            '--no-subset-tables+=',
            '--recalc-bounds',
            '--recalc-timestamp',
        ])
    except Exception as e:
        print(f'✗ {family}: {str(e)[:60]}')
        continue

    kb = os.path.getsize(sub) / 1024
    b64 = kb * 4 / 3
    total += b64
    results.append((family, cn, b64))
    print(f'OK  {family:<14} {cn:<12} woff2 {kb:6.1f} KB → base64 {b64:6.1f} KB')

print(f'\n6 款 base64 合计: {total:.0f} KB')
print(f'主包其他内容: 962 KB')
print(f'总计: {total + 962:.0f} KB / 2048 KB')
if total + 962 <= 2048:
    print('✓ 可以全部放进主包')
else:
    print(f'✗ 仍超 {total + 962 - 2048:.0f} KB')
