"""把 WenRou 压到 156,000 字符以下（AAA 已知成功线）

真机数据：
  经典个性签名  118,975 字符  ✓
  阿美手写      156,323 字符  ✓
  Aa温柔        166,579 字符  ✗  A network error occurred

目标：< 156,000 字符（约 117 KB 二进制）

手段：
  1. upem 256 → 128（更小的坐标数值，压缩率更高）
  2. upem 256 → 96
  3. 缩减字符集（去掉生僻字，只保留姓氏 + 高频名字字）
"""
import base64
import os

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.scaleUpem import scale_upem

ROOT = r'V:\code\glyph-lifecycle'
DL = r'C:\Users\jerry\Downloads'
WORK = os.path.join(ROOT, '_fontwork')

SRC = os.path.join(DL, '温柔.ttf')
CF = os.path.join(WORK, 'charset-sign.txt')
TARGET = 156000

if not os.path.exists(SRC):
    raise SystemExit('源文件缺失')

print('目标: < %d 字符\n' % TARGET)

results = []

for upem in [192, 160, 128, 96]:
    tmp = os.path.join(WORK, 'WenRou.upem%d.ttf' % upem)
    out = os.path.join(WORK, 'WenRou.upem%d.woff2' % upem)
    try:
        f = TTFont(SRC, fontNumber=0)
        scale_upem(f, upem)
        f.save(tmp)
        f.close()

        subset.main([
            tmp, '--text-file=' + CF, '--output-file=' + out,
            '--flavor=woff2', '--layout-features=', '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH,kern',
            '--name-IDs=', '--recalc-bounds',
        ])
        b64len = len(base64.b64encode(open(out, 'rb').read()))
        results.append((upem, b64len))
        flag = '✓ 可用' if b64len < TARGET else '✗ 仍超'
        print('  upem=%-4d base64 %7d 字符  二进制 %5.1f KB  %s' % (
            upem, b64len, os.path.getsize(out) / 1024, flag))
    except Exception as e:
        print('  upem=%-4d 失败: %s' % (upem, str(e)[:50]))

# 如果 upem 降到 96 还不够，缩减字符集
if results and min(r[1] for r in results) >= TARGET:
    print('\nupem 手段不够，尝试缩减字符集…')
    # 只保留姓氏 + 前 200 个名字字
    script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const s = new Set();
lib.SURNAMES.forEach(x => s.add(x.ch));
lib.CHARS.slice(0, 200).forEach(x => s.add(x.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰'].forEach(n => [...n].forEach(c => s.add(c)));
console.log([...s].join(''));
'''
    import subprocess
    r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
    small_cf = os.path.join(WORK, 'charset-small.txt')
    with open(small_cf, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(r.stdout.strip())
    print('  精简字符集: %d 字' % len(r.stdout.strip()))

    for upem in [192, 160, 128]:
        tmp = os.path.join(WORK, 'WenRou.small%d.ttf' % upem)
        out = os.path.join(WORK, 'WenRou.small%d.woff2' % upem)
        try:
            f = TTFont(SRC, fontNumber=0)
            scale_upem(f, upem)
            f.save(tmp)
            f.close()
            subset.main([
                tmp, '--text-file=' + small_cf, '--output-file=' + out,
                '--flavor=woff2', '--layout-features=', '--no-hinting',
                '--desubroutinize',
                '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH,kern',
                '--name-IDs=', '--recalc-bounds',
            ])
            b64len = len(base64.b64encode(open(out, 'rb').read()))
            flag = '✓ 可用' if b64len < TARGET else '✗ 仍超'
            print('  small upem=%-4d base64 %7d 字符  %s' % (upem, b64len, flag))
        except Exception as e:
            print('  small upem=%-4d 失败: %s' % (upem, str(e)[:40]))

print('\n=== 汇总 ===')
for upem, b64len in results:
    print('  upem=%-4d %7d 字符  %s' % (upem, b64len, '✓' if b64len < TARGET else '✗'))
