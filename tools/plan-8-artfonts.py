"""为 8 个流派各选一款差异最大的艺术字体，验证体积可行性"""
import os

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = r'V:\code\glyph-lifecycle'
DIR = os.path.join(ROOT, '_fontwork', 'artfonts')
WORK = os.path.join(ROOT, '_fontwork')
CHARSET = os.path.join(WORK, 'charset-all.txt')

if not os.path.exists(CHARSET):
    print('字符集缺失，先运行 build-all-fonts.py')
    exit(1)

# 8 流派 → 8 字体（按字形差异最大原则）
ASSIGN = [
    ('yibi',     '28_仓耳周珂正大榜书.ttf'),   # 榜书：粗壮有锋芒，一笔签气场
    ('shangwu',  '51_三极行楷简体-粗.ttf'),   # 行楷粗：凌厉厚重，剑锋感
    ('xingkai',  '30_鸿雷行书简体.otf'),      # 行书：流畅潇洒，兰亭本体
    ('shoujin',  '58_云峰寒蝉体.ttf'),        # 清瘦有锋：瘦金气质
    ('kuangcao', '57_云峰飞云体.ttf'),        # 飞白狂放：狂草
    ('shanshui', '36_演示佛系体.ttf'),        # 古拙：宋韵古印感
    ('huaniao',  '44_手书体.ttf'),            # 手写随意：簪花婉转
    ('fangwei',  '39_阿里妈妈刀隶体.ttf'),     # 隶书刀刻：防伪凌厉
]

print('=== 体积测算（子集化后）===\n')
total = 0
results = []
for styleId, fname in ASSIGN:
    src = os.path.join(DIR, fname)
    if not os.path.exists(src):
        print(f'✗ {styleId}: 缺 {fname}')
        continue
    out = os.path.join(WORK, f'art_{styleId}.woff2')
    try:
        subset.main([
            src,
            f'--text-file={CHARSET}',
            f'--output-file={out}',
            '--flavor=woff2',
            '--layout-features=',
            '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM',
            '--name-IDs=1,2',
            '--name-languages=0x409',
        ])
        kb = os.path.getsize(out) / 1024
        b64kb = kb * 4 / 3
        total += b64kb
        results.append((styleId, fname.replace('.ttf', '').replace('.otf', ''), kb, b64kb))
        print(f'OK  {styleId:<10} {fname.replace(".ttf", "").replace(".otf", ""):<24} 子集 {kb:6.1f} KB  base64 {b64kb:6.1f} KB')
    except Exception as e:
        print(f'✗ {styleId}: 子集化失败 {str(e)[:50]}')

print(f'\n8 款字体 base64 合计: {total:.0f} KB')
OTHER = 331 + 260
print(f'笔顺+代码: ~{OTHER} KB')
print(f'预估主包: {total + OTHER:.0f} KB / 2048 KB')

if total + OTHER > 2048:
    print(f'⚠ 超限 {total + OTHER - 2048:.0f} KB，需要减少字体数或压缩')
else:
    print(f'✓ 可行，剩余 {2048 - total - OTHER:.0f} KB')
