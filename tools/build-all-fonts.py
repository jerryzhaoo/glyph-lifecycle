"""子集化全部 7 款字体并生成 base64 模块"""
import base64
import os
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')
OUT_JS = os.path.join(ROOT, 'miniprogram', 'utils', 'fontData')
os.makedirs(OUT_JS, exist_ok=True)

# 字体来源目录与文件名
FONT_FILES = {
    'LiuJianMaoCao': (os.path.join(WORK, 'candidates2'), 'LiuJianMaoCao.ttf'),
    'LongCang': (os.path.join(WORK, 'candidates2'), 'LongCang.ttf'),
    'ZhiMangXing': (os.path.join(WORK, 'candidates2'), 'ZhiMangXing.ttf'),
    'ZCOOLXiaoWei': (os.path.join(WORK, 'candidates2'), 'ZCOOLXiaoWei.ttf'),
    'SourceHanSerifSC': (os.path.join(WORK, 'candidates2'), 'SourceHanSerifSC.otf'),
    'MaShanZheng': (os.path.join(WORK, 'candidates2'), 'MaShanZheng.ttf'),
    'ZCOOLQingKeHuangYou': (os.path.join(WORK, 'candidates2'), 'ZCOOLQingKeHuangYou.ttf'),
}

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
charset_file = os.path.join(WORK, 'charset-all.txt')
with open(charset_file, 'w', encoding='utf-8', newline='\n') as f:
    f.write(r.stdout.strip())
print(f'字符集: {len(r.stdout.strip())} 字符\n')

total_js = 0
results = []
for family, (d, fname) in FONT_FILES.items():
    src = os.path.join(d, fname)
    if not os.path.exists(src):
        print(f'✗ {family}: 源文件缺失 {src}')
        continue

    sub = os.path.join(WORK, f'{family}.sub.woff2')
    try:
        subset.main([
            src,
            f'--text-file={charset_file}',
            f'--output-file={sub}',
            '--flavor=woff2',
            '--layout-features=',
            '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM',
            '--name-IDs=1,2',
            '--name-languages=0x409',
        ])
    except Exception as e:
        print(f'✗ {family} 子集化失败: {e}')
        continue

    sub_kb = os.path.getsize(sub) / 1024
    b64 = base64.b64encode(open(sub, 'rb').read()).decode('ascii')
    dst = os.path.join(OUT_JS, f'{family}.js')
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'// 自动生成，勿手改。字体: {family}（免费可商用，已子集化）\n')
        f.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")
    js_kb = os.path.getsize(dst) / 1024
    total_js += js_kb
    results.append((family, sub_kb, js_kb))
    print(f'OK   {family:<22} 子集 {sub_kb:6.1f} KB -> base64 {js_kb:6.1f} KB')

print(f'\n合计 base64: {total_js:.0f} KB')
print(f'加上笔顺数据 331KB + 其他代码，预估主包: {total_js + 331 + 250:.0f} KB / 2048 KB')
