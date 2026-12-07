"""把 8 款艺术字体拆成 2 个分包（每个 ≤2MB）"""
import base64
import os
import shutil
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')
ARTDIR = os.path.join(WORK, 'artfonts')
SUBPKG = os.path.join(ROOT, 'miniprogram', 'subpackages')

# 8 流派 → 8 字体，按体积分配：
#   包A（signature-a）：yibi(844) + shanshui(818) → 1662 KB
#   包B（signature-b）：xingkai(528) + kuangcao(476) + huaniao(425) + fangwei(312) + shoujin(290) + shangwu(247) → 2278 KB 超了
# 重新分配：
#   包A：yibi(844) + shangwu(247) + shoujin(290) + fangwei(312) = 1693 KB
#   包B：shanshui(818) + xingkai(528) + kuangcao(476) + huaniao(425) = 2247 KB 还超
# 更均衡：
#   包A：yibi(844) + shanshui(818) + shangwu(247) = 1909 KB ... 接近上限
# 最均衡：
#   包A：yibi(844) + xingkai(528) + fangwei(312) + shangwu(247) = 1931 KB
#   包B：shanshui(818) + kuangcao(476) + huaniao(425) + shoujin(290) = 2009 KB
PACKAGE_A = [
    ('yibi', 'YibiBangShu', '28_仓耳周珂正大榜书.ttf', '榜书：粗壮有锋芒'),
    ('xingkai', 'HongLeiXingShu', '30_鸿雷行书简体.otf', '行书：流畅潇洒'),
    ('fangwei', 'DaoLiTi', '39_阿里妈妈刀隶体.ttf', '隶书刀刻：防伪'),
    ('shangwu', 'SanJiXingKai', '51_三极行楷简体-粗.ttf', '行楷厚重：凌厉'),
]
PACKAGE_B = [
    ('shanshui', 'FoXiTi', '36_演示佛系体.ttf', '古拙：宋韵古印'),
    ('kuangcao', 'FeiYunTi', '57_云峰飞云体.ttf', '飞白狂放：狂草'),
    ('huaniao', 'ShouShuTi', '44_手书体.ttf', '手写随意：婉转'),
    ('shoujin', 'HanChanTi', '58_云峰寒蝉体.ttf', '清瘦有锋：瘦金'),
]

CHARSET = os.path.join(WORK, 'charset-art.txt')
if not os.path.exists(CHARSET):
    print('字符集缺失')
    exit(1)


def build_package(pkg_name, assignments):
    outdir = os.path.join(SUBPKG, pkg_name, 'fonts')
    os.makedirs(outdir, exist_ok=True)
    total = 0
    for styleId, family, fname, desc in assignments:
        src = os.path.join(ARTDIR, fname)
        if not os.path.exists(src):
            print(f'  ✗ {styleId}: 缺 {fname}')
            continue
        sub = os.path.join(WORK, f'{family}.{pkg_name}.woff2')
        subset.main([
            src,
            f'--text-file={CHARSET}',
            f'--output-file={sub}',
            '--flavor=woff2',
            '--layout-features=',
            '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM',
            '--name-IDs=1,2',
            '--name-languages=0x409',
        ])
        b64 = base64.b64encode(open(sub, 'rb').read()).decode('ascii')
        dst = os.path.join(outdir, f'{family}.js')
        with open(dst, 'w', encoding='utf-8', newline='\n') as f:
            f.write(f'// 流派 {styleId} → {fname}（{desc}）\n')
            f.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")
        kb = os.path.getsize(dst) / 1024
        total += kb
        print(f'  OK {styleId:<10} {family:<16} {kb:7.1f} KB')
    return total


print('=== 分包 A（signature-a）===')
a = build_package('signature-a', PACKAGE_A)
print(f'  小计: {a:.0f} KB / 2048 KB')

print('\n=== 分包 B（signature-b）===')
b = build_package('signature-b', PACKAGE_B)
print(f'  小计: {b:.0f} KB / 2048 KB')

print(f'\n两包合计: {a + b:.0f} KB')
print(f'A 剩余: {2048 - a:.0f} KB')
print(f'B 剩余: {2048 - b:.0f} KB')
