"""最终方案：6 款字体全部进主包（279 字子集）+ 删除笔顺数据

字符集：121 姓氏 + 150 个高频名字用字 + 示例名 = 279 字
字体：6 款 base64 合计 1330 KB

删除笔顺数据（331 KB）：
  strokeData/strokeMedians.js 只服务于教学模式（showTutorialDeck: false，已关闭）
  新的签名渲染器 renderSignature 根本不使用 mediansMap（已确认函数体内未引用）
  naming.js 只用它补笔画数（次要功能，可从笔画表读取）

预算：
  主包现有 962 - 331(笔顺) = 631 KB
  + 1330 KB 字体 = 1961 KB / 2048 KB  ✓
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

FONTS = [
    ('YSFoXi', '演示佛系体', r'_fontwork\artfonts\36_演示佛系体.ttf'),
    ('YSYouRan', '演示悠然小楷', r'_fontwork\artfonts\32_演示悠然小楷.ttf'),
    ('YSXiaXing', '演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf'),
    ('HLZhuoShu', '鸿雷拙书简体', r'_fontwork\artfonts\31_鸿雷拙书简体.ttf'),
    ('ZhiMangXing', '芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf'),
    ('LiuJianMaoCao', '柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf'),
]

# 字符集：姓氏全部 + 前 150 个名字用字 + 示例名
script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const s = new Set();
lib.SURNAMES.forEach(x => s.add(x.ch));
lib.CHARS.slice(0, 150).forEach(x => s.add(x.ch));
['林疏影','苏云谦','顾星河','沈清嘉','李易峰','李白','王小明','张三丰']
  .forEach(n => [...n].forEach(c => s.add(c)));
// 画布上会渲染的固定文字
['字生字灭','之印'].forEach(n => [...n].forEach(c => s.add(c)));
// 数字和常用符号（签到落款可能需要）
'0123456789'.split('').forEach(c => s.add(c));
console.log([...s].join(''));
'''
r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
charset = r.stdout.strip()
cf = os.path.join(WORK, 'charset-279.txt')
with open(cf, 'w', encoding='utf-8', newline='\n') as f:
    f.write(charset)
print(f'字符集: {len(charset)} 字\n')

# 清空旧字体目录
if os.path.isdir(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT, exist_ok=True)

total = 0
meta = []
for family, cn, src_rel in FONTS:
    src = os.path.join(ROOT, src_rel)
    if not os.path.exists(src):
        print(f'✗ {family}: 缺源文件')
        continue

    sub = os.path.join(WORK, f'{family}.final279.woff2')
    try:
        subset.main([
            src, f'--text-file={cf}', f'--output-file={sub}',
            '--flavor=woff2', '--layout-features=', '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM,GDEF,GSUB,GPOS,BASE,JSTF,MATH',
            '--name-IDs=1', '--name-languages=0x409', '--recalc-bounds',
        ])
    except Exception as e:
        print(f'✗ {family}: {str(e)[:60]}')
        continue

    b64 = base64.b64encode(open(sub, 'rb').read()).decode('ascii')
    dst = os.path.join(OUT, f'{family}.js')
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'// {cn}（主包内嵌，279 字子集）\n')
        f.write("module.exports = 'data:font/woff2;base64," + b64 + "';\n")

    kb = os.path.getsize(dst) / 1024
    total += kb
    meta.append((family, cn, round(kb)))
    print(f'OK  {family:<16} {cn:<12} {kb:7.1f} KB')

print(f'\n6 款合计: {total:.0f} KB')

# 删除笔顺数据
stroke_dir = os.path.join(MP, 'utils', 'strokeData')
if os.path.isdir(stroke_dir):
    kb = sum(f.stat().st_size for f in os.scandir(stroke_dir) if f.is_file()) / 1024
    shutil.rmtree(stroke_dir)
    print(f'已删除笔顺数据: {kb:.0f} KB（仅教学模式使用，已关闭）')

loader = os.path.join(MP, 'utils', 'hanziStrokeLoader.js')
if os.path.exists(loader):
    kb = os.path.getsize(loader) / 1024
    os.remove(loader)
    print(f'已删除 hanziStrokeLoader.js: {kb:.0f} KB')

# 统计主包
main = 0
for dirpath, dirnames, filenames in os.walk(MP):
    if 'subpackages' in dirpath:
        continue
    for f in filenames:
        main += os.path.getsize(os.path.join(dirpath, f))
print(f'\n主包: {main/1024:.0f} KB / 2048 KB')

# 输出字体元数据给 JS 用
print('\n字体清单：')
for fam, cn, kb in meta:
    print(f"  {fam}: {{ cn: '{cn}', kb: {kb} }}")
