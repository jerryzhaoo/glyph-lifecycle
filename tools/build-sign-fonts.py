"""用 3 款签名字体替换原有 4 款书法字体

签名字体（用户已获授权）：
  经典个性签名   叶根友疾风体    116 KB  一笔连笔签名
  Aa温柔         汉美胡同        215 KB  自然手写
  阿美手写       FlexiFont       177 KB  偏楷书手写
  合计 508 KB（原书法字体 1340 KB，省 832 KB）
"""
import base64
import os
import shutil
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
DL = r'C:\Users\jerry\Downloads'
WORK = os.path.join(ROOT, '_fontwork')
MP = os.path.join(ROOT, 'miniprogram')
OUT = os.path.join(MP, 'utils', 'fontData')

FONTS = [
    ('JingDianSign', '经典个性签名', r'C:\Users\jerry\Downloads\经典.ttf', '一笔连笔 · 签名首选'),
    ('WenRou', 'Aa温柔', r'C:\Users\jerry\Downloads\温柔.ttf', '自然手写 · 温润流畅'),
    ('AMei', '阿美手写', r'C:\Users\jerry\Downloads\阿美.ttf', '手写楷意 · 端正清楚'),
]

cf = os.path.join(WORK, 'charset-sign.txt')
if not os.path.exists(cf):
    raise SystemExit('字符集缺失')

# 清空旧字体
if os.path.isdir(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT, exist_ok=True)

total = 0
for family, cn, src, desc in FONTS:
    if not os.path.exists(src):
        print(f'✗ {family}: 缺 {src}')
        continue
    sub = os.path.join(WORK, f'{family}.final.woff2')
    subset.main([
        src, f'--text-file={cf}', f'--output-file={sub}',
        '--flavor=woff2', '--layout-features=', '--no-hinting',
        '--desubroutinize',
        '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH',
        '--name-IDs=1', '--name-languages=0x409', '--recalc-bounds',
    ])
    b64 = base64.b64encode(open(sub, 'rb').read()).decode('ascii')
    dst = os.path.join(OUT, f'{family}.js')
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'// {cn}（{desc}）\n')
        f.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")
    kb = os.path.getsize(dst) / 1024
    total += kb
    print(f'OK  {family:<14} {cn:<14} {kb:7.1f} KB')

print(f'\n3 款合计: {total:.0f} KB')

main = sum(os.path.getsize(os.path.join(dp, f))
           for dp, _, fs in os.walk(MP) for f in fs)
print(f'主包: {main/1024:.0f} KB / 2048 KB')
