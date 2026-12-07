"""最终方案 B：4 款字体 × 完整 578 字符集

取舍理由：
  6 款字体只能覆盖 297 字（用户输入常见名字会缺字变方块）
  4 款字体可覆盖完整 578 字（含全部 121 姓氏 + 445 名字用字）

保留 4 款（按体积从小到大，累计 1340 KB）：
  芝麻行        243 KB   行书·流畅潇洒
  柳尖毛草      247 KB   毛草·连笔签名
  鸿雷拙书简体  347 KB   古拙手写
  演示夏行楷    503 KB   行楷·灵动

舍弃：
  演示悠然小楷  598 KB（超预算）
  演示佛系体    763 KB（超预算）
"""
import base64
import os
import shutil
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')
MP = os.path.join(ROOT, 'miniprogram')
OUT = os.path.join(MP, 'utils', 'fontData')

KEEP = [
    ('ZhiMangXing', '芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf'),
    ('LiuJianMaoCao', '柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf'),
    ('HLZhuoShu', '鸿雷拙书简体', r'_fontwork\artfonts\31_鸿雷拙书简体.ttf'),
    ('YSXiaXing', '演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf'),
]

cf = os.path.join(WORK, 'charset-full.txt')
if not os.path.exists(cf):
    raise SystemExit('字符集缺失，先运行 plan-full-charset.py')

if os.path.isdir(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT, exist_ok=True)

total = 0
for family, cn, src_rel in KEEP:
    src = os.path.join(ROOT, src_rel)
    out = os.path.join(WORK, f'{family}.v2.woff2')
    subset.main([
        src, f'--text-file={cf}', f'--output-file={out}',
        '--flavor=woff2', '--layout-features=', '--no-hinting',
        '--desubroutinize',
        '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH',
        '--name-IDs=1', '--name-languages=0x409', '--recalc-bounds',
    ])
    b64 = base64.b64encode(open(out, 'rb').read()).decode('ascii')
    dst = os.path.join(OUT, f'{family}.js')
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'// {cn}（578 字完整子集）\n')
        f.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")
    kb = os.path.getsize(dst) / 1024
    total += kb
    print(f'OK  {family:<16} {cn:<12} {kb:7.1f} KB')

print(f'\n4 款合计: {total:.0f} KB')

main = 0
for dirpath, dirnames, filenames in os.walk(MP):
    for f in filenames:
        main += os.path.getsize(os.path.join(dirpath, f))
print(f'主包: {main/1024:.0f} KB / 2048 KB')
