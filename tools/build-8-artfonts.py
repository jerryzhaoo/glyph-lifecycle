"""为 8 流派生成艺术字体数据（8 款各不同的字体）"""
import base64
import os
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')
ARTDIR = os.path.join(WORK, 'artfonts')
OUT_JS = os.path.join(ROOT, 'miniprogram', 'subpackages', 'signature', 'fonts')
os.makedirs(OUT_JS, exist_ok=True)

# 8 流派 → 8 款字形差异最大的艺术字体
ASSIGN = [
    ('yibi', 'YibiBangShu', '28_仓耳周珂正大榜书.ttf', '榜书：粗壮有锋芒'),
    ('shangwu', 'SanJiXingKai', '51_三极行楷简体-粗.ttf', '行楷厚重：凌厉'),
    ('xingkai', 'HongLeiXingShu', '30_鸿雷行书简体.otf', '行书：流畅潇洒'),
    ('shoujin', 'HanChanTi', '58_云峰寒蝉体.ttf', '清瘦有锋：瘦金'),
    ('kuangcao', 'FeiYunTi', '57_云峰飞云体.ttf', '飞白狂放：狂草'),
    ('shanshui', 'FoXiTi', '36_演示佛系体.ttf', '古拙：宋韵古印'),
    ('huaniao', 'ShouShuTi', '44_手书体.ttf', '手写随意：婉转'),
    ('fangwei', 'DaoLiTi', '39_阿里妈妈刀隶体.ttf', '隶书刀刻：防伪'),
]

# 字符集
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
charset_file = os.path.join(WORK, 'charset-art.txt')
with open(charset_file, 'w', encoding='utf-8', newline='\n') as f:
    f.write(r.stdout.strip())
print(f'字符集: {len(r.stdout.strip())} 字符\n')

results = []
total = 0
for styleId, family, fname, desc in ASSIGN:
    src = os.path.join(ARTDIR, fname)
    if not os.path.exists(src):
        print(f'✗ {styleId}: 缺 {fname}')
        continue
    sub = os.path.join(WORK, f'{family}.art.woff2')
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
        print(f'✗ {styleId}: {str(e)[:60]}')
        continue

    kb = os.path.getsize(sub) / 1024
    b64 = base64.b64encode(open(sub, 'rb').read()).decode('ascii')
    dst = os.path.join(OUT_JS, f'{family}.js')
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'// 自动生成，勿手改。流派 {styleId} → {fname}\n')
        f.write(f'// {desc}\n')
        f.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")
    js_kb = os.path.getsize(dst) / 1024
    total += js_kb
    results.append((styleId, family, js_kb))
    print(f'OK  {styleId:<10} {family:<16} {js_kb:7.1f} KB  ({desc})')

print(f'\n8 款字体 base64 合计: {total:.0f} KB')
print(f'分包预算 2048 KB，剩余 {2048 - total:.0f} KB')
