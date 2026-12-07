"""把 18 款免费商用艺术字体全部子集化，生成小程序可用的 base64 模块

注意：18 款字体 base64 后约 7-8MB，远超主包 2MB 限制。
本版本用于「真机预览效果」，上架前必须精简到 4-6 款或改用分包。
"""
import base64
import os
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')
ARTDIR = os.path.join(WORK, 'artfonts')
OUT_JS = os.path.join(ROOT, 'miniprogram', 'utils', 'fontData')

# 18 款字体：文件名 → 英文字体族名（微信字体族名要用无空格 ASCII）
FONTS = [
    ('28_仓耳周珂正大榜书.ttf', 'FotoBangShu', '仓耳周珂正大榜书', '榜书·粗壮有锋芒'),
    ('30_鸿雷行书简体.otf', 'HLXingShu', '鸿雷行书简体', '行书·流畅潇洒'),
    ('31_鸿雷拙书简体.ttf', 'HLZhuoShu', '鸿雷拙书简体', '古拙手写'),
    ('32_演示悠然小楷.ttf', 'YSYouRan', '演示悠然小楷', '小楷·清雅闲适'),
    ('33_演示夏行楷.ttf', 'YSXiaXing', '演示夏行楷', '行楷·灵动'),
    ('34_演示春风楷.ttf', 'YSChunFeng', '演示春风楷', '楷书·温润'),
    ('35_演示秋鸿楷.ttf', 'YSQiuHong', '演示秋鸿楷', '楷书·疏朗'),
    ('36_演示佛系体.ttf', 'YSFoXi', '演示佛系体', '古拙·禅意'),
    ('37_阿里妈妈东方大楷.ttf', 'AliDongFang', '阿里妈妈东方大楷', '大楷·端庄厚重'),
    ('39_阿里妈妈刀隶体.ttf', 'AliDaoLi', '阿里妈妈刀隶体', '隶书·刀刻感'),
    ('44_手书体.ttf', 'ShouShu', '手书体', '手写·随意自然'),
    ('45_沐瑶软笔手写体.ttf', 'MuYao', '沐瑶软笔手写体', '软笔·圆润可爱'),
    ('49_江西拙楷.ttf', 'JiangXiZhuo', '江西拙楷', '楷书·古拙'),
    ('51_三极行楷简体-粗.ttf', 'SanJiXing', '三极行楷简体粗', '行楷·厚重凌厉'),
    ('57_云峰飞云体.ttf', 'YFFeiYun', '云峰飞云体', '飞白·狂放'),
    ('58_云峰寒蝉体.ttf', 'YFHanChan', '云峰寒蝉体', '清瘦有锋'),
    ('71_飞花宋体.ttf', 'FeiHuaSong', '飞花宋体', '宋体·清丽'),
    ('72_猴尊宋体.ttf', 'HouZunSong', '猴尊宋体', '宋体·骨力'),
    ('79_中华薪火体.ttf', 'XinHuo', '中华薪火体', '厚重有力'),
]

# 字符集
script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const set = new Set();
lib.CHARS.forEach(c => set.add(c.ch));
lib.SURNAMES.forEach(s => set.add(s.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰','王小明','张三丰','赵钱孙']
  .forEach(n => [...n].forEach(c => set.add(c)));
['字生字灭','艺术签防伪','预览水印','下载去水印','名家成品签','逐笔跟练','之印','收锋']
  .forEach(n => [...n].forEach(c => set.add(c)));
const ascii='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
[...ascii].forEach(c=>set.add(c));
['·','「','」','《','》','，','。','、','：','；','（','）','—','…',' ','　'].forEach(c=>set.add(c));
console.log([...set].join(''));
'''
r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
charset_file = os.path.join(WORK, 'charset-18.txt')
with open(charset_file, 'w', encoding='utf-8', newline='\n') as f:
    f.write(r.stdout.strip())
print(f'字符集: {len(r.stdout.strip())} 字符\n')

results = []
total = 0
for fname, family, cn_name, desc in FONTS:
    src = os.path.join(ARTDIR, fname)
    if not os.path.exists(src):
        print(f'SKIP {family}: 文件缺失 {fname}')
        continue

    sub = os.path.join(WORK, f'{family}.woff2')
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
        print(f'FAIL {family}: 子集化失败 {str(e)[:60]}')
        continue

    b64 = base64.b64encode(open(sub, 'rb').read()).decode('ascii')
    dst = os.path.join(OUT_JS, f'{family}.js')
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'// {cn_name}（{desc}）\n')
        f.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")
    kb = os.path.getsize(dst) / 1024
    total += kb
    results.append((family, cn_name, desc, kb))
    print(f'OK  {family:<14} {cn_name:<12} {kb:7.1f} KB')

print(f'\n共 {len(results)} 款，base64 合计 {total:.0f} KB')
print(f'（主包限制 2048 KB，本版本仅供真机预览）')
