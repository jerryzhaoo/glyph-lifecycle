"""检查柳建毛草对项目字库的覆盖率，以及子集化后体积"""
import json
import os
import subprocess

from fontTools.ttLib import TTFont

ROOT = r'V:\code\glyph-lifecycle'
FONT = os.path.join(ROOT, '_fontwork', 'candidates', 'LiuJianMaoCao.ttf')

# 取项目需要的全部字符
script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const set = new Set();
lib.CHARS.forEach(c => set.add(c.ch));
lib.SURNAMES.forEach(s => set.add(s.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰','王小明','张三丰']
  .forEach(n => [...n].forEach(c => set.add(c)));
['字生字灭','艺术签防伪','预览水印','下载去水印','名家成品签','逐笔跟练','之印','收锋']
  .forEach(n => [...n].forEach(c => set.add(c)));
const ascii='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
[...ascii].forEach(c=>set.add(c));
['·','「','」','《','》','，','。','、','：','；','（','）','—','…',' ','　'].forEach(c=>set.add(c));
console.log([...set].join(''));
'''
r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
required = set(r.stdout.strip())
hanzi_req = {c for c in required if '\u4e00' <= c <= '\u9fff'}
print(f'项目需要字符: {len(required)}（其中汉字 {len(hanzi_req)}）')

font = TTFont(FONT)
cmap = font.getBestCmap()
covered = set(chr(c) for c in cmap.keys())
font.close()

missing = sorted(hanzi_req - covered)
print(f'柳建毛草覆盖: {len(covered)} 字')
print(f'缺失: {len(missing)} 字')
if missing:
    print('  缺字清单:', ''.join(missing[:80]))
    if len(missing) > 80:
        print(f'  （共 {len(missing)} 个，仅显示前 80）')

coverage = (len(hanzi_req) - len(missing)) / len(hanzi_req) * 100
print(f'\n汉字覆盖率: {coverage:.1f}%')
