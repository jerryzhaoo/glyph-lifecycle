"""极限压缩测试：只保留姓氏 + 高频名字用字，看 6 款字体能否进主包

主包余量 1086 KB（未删笔顺数据）
删笔顺数据后 1417 KB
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

# 三种字符集规模测试
TESTS = [
    ('姓氏121', '''
const lib = require('./miniprogram/utils/hanziLib.js');
const s = new Set();
lib.SURNAMES.forEach(x => s.add(x.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰','李白'].forEach(n => [...n].forEach(c => s.add(c)));
console.log([...s].join(''));
'''),
    ('姓氏+前150名字字', '''
const lib = require('./miniprogram/utils/hanziLib.js');
const s = new Set();
lib.SURNAMES.forEach(x => s.add(x.ch));
lib.CHARS.slice(0, 150).forEach(x => s.add(x.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰','李白'].forEach(n => [...n].forEach(c => s.add(c)));
console.log([...s].join(''));
'''),
    ('姓氏+前250名字字', '''
const lib = require('./miniprogram/utils/hanziLib.js');
const s = new Set();
lib.SURNAMES.forEach(x => s.add(x.ch));
lib.CHARS.slice(0, 250).forEach(x => s.add(x.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰','李白'].forEach(n => [...n].forEach(c => s.add(c)));
console.log([...s].join(''));
'''),
]

for label, script in TESTS:
    r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
    charset = r.stdout.strip()
    cf = os.path.join(WORK, 'charset-test.txt')
    with open(cf, 'w', encoding='utf-8', newline='\n') as f:
        f.write(charset)

    total = 0
    detail = []
    for family, cn, src_rel in FONTS:
        src = os.path.join(ROOT, src_rel)
        if not os.path.exists(src):
            continue
        out = os.path.join(WORK, f'{family}.test.woff2')
        try:
            subset.main([
                src, f'--text-file={cf}', f'--output-file={out}',
                '--flavor=woff2', '--layout-features=', '--no-hinting',
                '--desubroutinize',
                '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH',
                '--name-IDs=1', '--name-languages=0x409', '--recalc-bounds',
            ])
        except Exception:
            continue
        kb = os.path.getsize(out) / 1024 * 4 / 3
        total += kb
        detail.append((cn, kb))

    print(f'\n=== {label}（{len(charset)} 字）===')
    for cn, kb in detail:
        print(f'  {cn:<12} {kb:7.0f} KB')
    print(f'  合计 {total:.0f} KB')
    print(f'  主包现有 962 KB + {total:.0f} KB = {962 + total:.0f} KB', 
          '✓ 可入主包' if 962 + total <= 2048 else f'✗ 超 {962 + total - 2048:.0f} KB')
