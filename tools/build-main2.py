"""测试：把 2 款最小字体放进主包，看能否编译 + 首页直接渲染

选最小的两款：
  芝麻行     ZhiMangXing   239 KB
  柳尖毛草   LiuJianMaoCao 242 KB
  合计 481 KB，主包 962 + 481 = 1443 KB < 2048 ✓

如果这 2 款能在首页直接渲染，说明方案可行，
再把其余 4 款按同样方式处理（需要更大空间，可能要精简字库）。
"""
import base64
import os

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')
MP = os.path.join(ROOT, 'miniprogram')
OUT = os.path.join(MP, 'utils', 'fontData')
os.makedirs(OUT, exist_ok=True)

TWO = [
    ('ZhiMangXing', '芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf'),
    ('LiuJianMaoCao', '柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf'),
]

charset_file = os.path.join(WORK, 'charset-tiny.txt')
if not os.path.exists(charset_file):
    print('字符集缺失')
    raise SystemExit(1)

total = 0
for family, cn, src_rel in TWO:
    src = os.path.join(ROOT, src_rel)
    sub = os.path.join(WORK, f'{family}.main.woff2')
    subset.main([
        src,
        f'--text-file={charset_file}',
        f'--output-file={sub}',
        '--flavor=woff2',
        '--layout-features=',
        '--no-hinting',
        '--desubroutinize',
        '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH',
        '--name-IDs=1',
        '--name-languages=0x409',
        '--recalc-bounds',
    ])
    b64 = base64.b64encode(open(sub, 'rb').read()).decode('ascii')
    dst = os.path.join(OUT, f'{family}.js')
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'// {cn}（主包内嵌，首页可直接渲染）\n')
        f.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")
    kb = os.path.getsize(dst) / 1024
    total += kb
    print(f'OK  {family:<16} {cn:<10} {kb:6.1f} KB')

print(f'\n2 款合计: {total:.0f} KB')
print(f'主包: 962 + {total:.0f} = {962 + total:.0f} KB / 2048 KB')
