"""最终 6 款字体：重新生成 + 重新分包

保留（用户指定）：
  演示佛系体       YSFoXi
  演示悠然小楷     YSYouRan
  演示夏行楷       YSXiaXing
  鸿雷拙书简体     HLZhuoShu
  芝麻行           ZhiMangXing   （截图上的「芝麻街」）
  柳尖毛草         LiuJianMaoCao （截图上的「奶油毛毛」）

其余 13 款全部移除。
"""
import base64
import os
import shutil
import subprocess

from fontTools import subset

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')
MP = os.path.join(ROOT, 'miniprogram')
SUBPKG = os.path.join(MP, 'subpackages')

FONTS = [
    # (family, 中文名, 描述, 源文件, 分包)
    ('YSFoXi', '演示佛系体', '古拙·禅意', r'_fontwork\artfonts\36_演示佛系体.ttf', 'sig-a'),
    ('YSYouRan', '演示悠然小楷', '小楷·清雅闲适', r'_fontwork\artfonts\32_演示悠然小楷.ttf', 'sig-a'),
    ('YSXiaXing', '演示夏行楷', '行楷·灵动', r'_fontwork\artfonts\33_演示夏行楷.ttf', 'sig-b'),
    ('HLZhuoShu', '鸿雷拙书简体', '古拙手写', r'_fontwork\artfonts\31_鸿雷拙书简体.ttf', 'sig-b'),
    ('ZhiMangXing', '芝麻行', '行书·流畅潇洒', r'_fontwork\candidates2\ZhiMangXing.ttf', 'sig-c'),
    ('LiuJianMaoCao', '柳尖毛草', '毛草·连笔签名', r'_fontwork\candidates2\LiuJianMaoCao.ttf', 'sig-c'),
]

# 字符集（姓氏 + 名字用字 + 界面固定字）
script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const set = new Set();
lib.CHARS.forEach(c => set.add(c.ch));
lib.SURNAMES.forEach(s => set.add(s.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰','王小明','张三丰','赵钱孙','李白']
  .forEach(n => [...n].forEach(c => set.add(c)));
['字生字灭','之印','艺术签','预览'].forEach(n => [...n].forEach(c => set.add(c)));
const ascii='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
[...ascii].forEach(c=>set.add(c));
['·','「','」','、','，','。'].forEach(c=>set.add(c));
console.log([...set].join(''));
'''
r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
charset_file = os.path.join(WORK, 'charset-final6.txt')
with open(charset_file, 'w', encoding='utf-8', newline='\n') as f:
    f.write(r.stdout.strip())
print(f'字符集: {len(r.stdout.strip())} 字\n')

# 清理所有旧分包
for d in os.listdir(SUBPKG):
    p = os.path.join(SUBPKG, d)
    if os.path.isdir(p) and d.startswith('sig-'):
        shutil.rmtree(p)
print('已清理旧分包\n')

# 生成字体数据
total = 0
for family, cn, desc, src_rel, pkg in FONTS:
    src = os.path.join(ROOT, src_rel)
    if not os.path.exists(src):
        print(f'✗ {family}: 源文件缺失 {src_rel}')
        continue

    sub = os.path.join(WORK, f'{family}.final.woff2')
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
            '--name-IDs=1',
            '--name-languages=0x409',
        ])
    except Exception as e:
        print(f'✗ {family}: 子集化失败 {str(e)[:60]}')
        continue

    b64 = base64.b64encode(open(sub, 'rb').read()).decode('ascii')
    outdir = os.path.join(SUBPKG, pkg, 'fonts')
    os.makedirs(outdir, exist_ok=True)
    dst = os.path.join(outdir, f'{family}.js')
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'// {cn}（{desc}）\n')
        f.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")
    kb = os.path.getsize(dst) / 1024
    total += kb
    print(f'OK  {family:<14} {cn:<12} {kb:7.1f} KB  → {pkg}')

print(f'\n6 款字体 base64 合计: {total:.0f} KB')
