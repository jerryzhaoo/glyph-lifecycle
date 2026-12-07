"""为签名字体做子集化，测算体积

字符集：姓氏 121 + 名字用字 445 + 示例名 = 578 字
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

# 字符集：与现有 4 款一致（578 字）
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
cf = os.path.join(WORK, 'charset-sign.txt')
with open(cf, 'w', encoding='utf-8', newline='\n') as f:
    f.write(charset)
print(f'字符集: {len(charset)} 字\n')

total = 0
for family, cn, src in FONTS:
    if not os.path.exists(src):
        print(f'✗ {family}: 缺文件')
        continue
    out = os.path.join(WORK, f'{family}.woff2')
    try:
        subset.main([
            src, f'--text-file={cf}', f'--output-file={out}',
            '--flavor=woff2', '--layout-features=', '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH',
            '--name-IDs=1', '--name-languages=0x409', '--recalc-bounds',
        ])
    except Exception as e:
        print(f'✗ {family}: 子集化失败 {str(e)[:60]}')
        continue
    kb = os.path.getsize(out) / 1024
    b64kb = kb * 4 / 3
    total += b64kb
    print(f'OK  {cn:14s} woff2 {kb:7.1f} KB → base64 {b64kb:7.1f} KB')

print(f'\n3 款合计 base64: {total:.0f} KB')
print(f'当前主包 1959 KB（含旧字体 1340 KB）')
print(f'替换后预估: {1959 - 1340 + total:.0f} KB / 2048 KB')
