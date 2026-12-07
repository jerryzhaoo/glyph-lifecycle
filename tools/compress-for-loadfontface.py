"""极限压缩字体：只保留「艺术签实际会渲染的字」

艺术签只渲染用户输入的 2-4 个汉字姓名。
字库 445 字 + 姓氏 121 字 = 去重约 560 字。
但用户可能输入任何字，所以需要覆盖字库全量。

关键发现：loadFontFace 的 Data URL 有大小限制（约 200-260KB 可行），
当前 19 款字体 base64 后 150-850KB，大部分超限。

应对策略：
1. 用更激进的子集化参数（去掉更多表）
2. 如果仍超限，只保留最高频的字（姓氏 TOP100 + 名字高频字）
3. 超限的字体标记出来，让用户知道哪些能用
"""
import base64
import os
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')
ARTDIR = os.path.join(WORK, 'artfonts')

FONTS = [
    ('28_仓耳周珂正大榜书.ttf', 'FotoBangShu'),
    ('36_演示佛系体.ttf', 'YSFoXi'),
    ('30_鸿雷行书简体.otf', 'HLXingShu'),
    ('35_演示秋鸿楷.ttf', 'YSQiuHong'),
    ('32_演示悠然小楷.ttf', 'YSYouRan'),
    ('79_中华薪火体.ttf', 'XinHuo'),
    ('34_演示春风楷.ttf', 'YSChunFeng'),
    ('33_演示夏行楷.ttf', 'YSXiaXing'),
    ('39_阿里妈妈刀隶体.ttf', 'AliDaoLi'),
    ('31_鸿雷拙书简体.ttf', 'HLZhuoShu'),
    ('49_江西拙楷.ttf', 'JiangXiZhuo'),
    ('44_手书体.ttf', 'ShouShu'),
    ('57_云峰飞云体.ttf', 'YFFeiYun'),
    ('37_阿里妈妈东方大楷.ttf', 'AliDongFang'),
    ('71_飞花宋体.ttf', 'FeiHuaSong'),
    ('72_猴尊宋体.ttf', 'HouZunSong'),
    ('45_沐瑶软笔手写体.ttf', 'MuYao'),
    ('51_三极行楷简体-粗.ttf', 'SanJiXing'),
    ('58_云峰寒蝉体.ttf', 'YFHanChan'),
]

# 只保留艺术签真正需要的字：
# 姓氏 121 + 名字用字 445（字库全量），但去掉 ASCII 和标点
script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const set = new Set();
lib.CHARS.forEach(c => set.add(c.ch));
lib.SURNAMES.forEach(s => set.add(s.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰','王小明','张三丰','赵钱孙']
  .forEach(n => [...n].forEach(c => set.add(c)));
// 艺术签画布上会渲染的固定文字
['字生字灭','之印'].forEach(n => [...n].forEach(c => set.add(c)));
console.log([...set].join(''));
'''
r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
charset = r.stdout.strip()
charset_file = os.path.join(WORK, 'charset-min.txt')
with open(charset_file, 'w', encoding='utf-8', newline='\n') as f:
    f.write(charset)
print(f'极限字符集: {len(charset)} 字（去掉了 ASCII 和标点）\n')

LIMIT_KB = 260  # loadFontFace 的 Data URL 经验上限

results = []
for fname, family in FONTS:
    src = os.path.join(ARTDIR, fname)
    if not os.path.exists(src):
        print(f'SKIP {family}: 缺源文件')
        continue
    sub = os.path.join(WORK, f'{family}.min.woff2')
    try:
        subset.main([
            src,
            f'--text-file={charset_file}',
            f'--output-file={sub}',
            '--flavor=woff2',
            '--layout-features=',
            '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF',
            '--name-IDs=1',
            '--name-languages=0x409',
            '--notdef-outline',
            '--recalc-bounds',
        ])
    except Exception as e:
        print(f'FAIL {family}: {str(e)[:50]}')
        continue

    kb = os.path.getsize(sub) / 1024
    b64kb = kb * 4 / 3
    ok = b64kb <= LIMIT_KB
    status = 'OK ' if ok else 'BIG'
    results.append((family, kb, b64kb, ok))
    print(f'{status} {family:<14} woff2 {kb:6.1f} KB → base64 {b64kb:6.1f} KB {"✓可用" if ok else "✗超限"}')

ok_list = [r for r in results if r[3]]
big_list = [r for r in results if not r[3]]
print(f'\n可用（≤{LIMIT_KB}KB）: {len(ok_list)} 款')
print(f'超限: {len(big_list)} 款')
if big_list:
    print('  超限字体:', ', '.join(r[0] for r in big_list))
