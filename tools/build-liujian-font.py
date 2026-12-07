"""柳建毛草子集化 + 生成 base64 模块"""
import base64
import os
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')
SRC = os.path.join(WORK, 'candidates', 'LiuJianMaoCao.ttf')
OUT_JS = os.path.join(ROOT, 'miniprogram', 'utils', 'fontData')

# 生成字符集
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
charset_file = os.path.join(WORK, 'charset-liujian.txt')
with open(charset_file, 'w', encoding='utf-8', newline='\n') as f:
    f.write(r.stdout.strip())
print('字符集已生成:', len(r.stdout.strip()), '字符')

# 子集化
sub_woff2 = os.path.join(WORK, 'LiuJianMaoCao.sub.woff2')
subset.main([
    SRC,
    f'--text-file={charset_file}',
    f'--output-file={sub_woff2}',
    '--flavor=woff2',
    '--layout-features=',
    '--no-hinting',
    '--desubroutinize',
    '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM',
    '--name-IDs=1,2',
    '--name-languages=0x409',
])
kb = os.path.getsize(sub_woff2) / 1024
print(f'子集化 woff2: {kb:.1f} KB')

# base64 模块
b64 = base64.b64encode(open(sub_woff2, 'rb').read()).decode('ascii')
os.makedirs(OUT_JS, exist_ok=True)
dst = os.path.join(OUT_JS, 'LiuJianMaoCao.js')
with open(dst, 'w', encoding='utf-8', newline='\n') as f:
    f.write('// 自动生成，勿手改。字体: 柳建毛草 LiuJianMaoCao（SIL OFL 1.1，已子集化）\n')
    f.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")
print(f'输出 {dst}: {os.path.getsize(dst)/1024:.1f} KB')
print(f'\n对比现有 3 套字体（953 KB），新增 {os.path.getsize(dst)/1024:.0f} KB')
