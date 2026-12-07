"""把 19 款字体拆成多个分包（每包 ≤2MB），并生成索引

分包结构：
  subpackages/sig-a/fonts/  ≤2MB
  subpackages/sig-b/fonts/  ≤2MB
  ...
  utils/fontIndex.js        字体元数据（很小，放主包）
"""
import json
import os
import shutil

ROOT = r'V:\code\glyph-lifecycle'
SRC = os.path.join(ROOT, 'miniprogram', 'utils', 'fontData')
SUBPKG = os.path.join(ROOT, 'miniprogram', 'subpackages')

# 字体元数据（与 build-18-fonts.py 对应）
META = [
    ('FotoBangShu', '仓耳周珂正大榜书', '榜书·粗壮有锋芒'),
    ('HLXingShu', '鸿雷行书简体', '行书·流畅潇洒'),
    ('HLZhuoShu', '鸿雷拙书简体', '古拙手写'),
    ('YSYouRan', '演示悠然小楷', '小楷·清雅闲适'),
    ('YSXiaXing', '演示夏行楷', '行楷·灵动'),
    ('YSChunFeng', '演示春风楷', '楷书·温润'),
    ('YSQiuHong', '演示秋鸿楷', '楷书·疏朗'),
    ('YSFoXi', '演示佛系体', '古拙·禅意'),
    ('AliDongFang', '阿里妈妈东方大楷', '大楷·端庄厚重'),
    ('AliDaoLi', '阿里妈妈刀隶体', '隶书·刀刻感'),
    ('ShouShu', '手书体', '手写·随意自然'),
    ('MuYao', '沐瑶软笔手写体', '软笔·圆润可爱'),
    ('JiangXiZhuo', '江西拙楷', '楷书·古拙'),
    ('SanJiXing', '三极行楷简体粗', '行楷·厚重凌厉'),
    ('YFFeiYun', '云峰飞云体', '飞白·狂放'),
    ('YFHanChan', '云峰寒蝉体', '清瘦有锋'),
    ('FeiHuaSong', '飞花宋体', '宋体·清丽'),
    ('HouZunSong', '猴尊宋体', '宋体·骨力'),
    ('XinHuo', '中华薪火体', '厚重有力'),
]

# 检查文件是否都存在并统计体积
items = []
for family, cn, desc in META:
    p = os.path.join(SRC, f'{family}.js')
    if not os.path.exists(p):
        print(f'MISSING {family}')
        continue
    items.append((family, cn, desc, os.path.getsize(p) / 1024))

total = sum(i[3] for i in items)
print(f'共 {len(items)} 款，合计 {total:.0f} KB')

# 贪心装箱：每包上限 1950KB（留余量）
LIMIT = 1950
packages = [[]]
cur = 0
for item in sorted(items, key=lambda x: -x[3]):
    if cur + item[3] > LIMIT:
        packages.append([])
        cur = 0
    packages[-1].append(item)
    cur += item[3]

print(f'\n分 {len(packages)} 个包：')
for i, pkg in enumerate(packages):
    s = sum(x[3] for x in pkg)
    print(f'  包 {chr(97 + i)}: {len(pkg)} 款, {s:.0f} KB')

# 清理旧分包
for d in os.listdir(SUBPKG) if os.path.exists(SUBPKG) else []:
    fp = os.path.join(SUBPKG, d)
    if os.path.isdir(fp) and d.startswith('sig-'):
        shutil.rmtree(fp)
        print(f'清理旧分包: {d}')

# 复制字体文件到各分包
pkg_names = []
for i, pkg in enumerate(packages):
    name = f'sig-{chr(97 + i)}'
    pkg_names.append(name)
    outdir = os.path.join(SUBPKG, name, 'fonts')
    os.makedirs(outdir, exist_ok=True)
    for family, cn, desc, kb in pkg:
        shutil.copy2(os.path.join(SRC, f'{family}.js'), os.path.join(outdir, f'{family}.js'))
    print(f'{name}: {len(pkg)} 款')

# 生成字体索引（主包，很小）
index_entries = []
for i, pkg in enumerate(packages):
    name = f'sig-{chr(97 + i)}'
    for family, cn, desc, kb in pkg:
        index_entries.append({
            'family': family,
            'cn': cn,
            'desc': desc,
            'pkg': name,
        })

index_js = '// 艺术签字体索引（自动生成）\n'
index_js += '// 19 款免费商用字体分装在 6 个分包中，按需加载\n'
index_js += 'module.exports = ' + json.dumps(index_entries, ensure_ascii=False, indent=2) + ';\n'
with open(os.path.join(ROOT, 'miniprogram', 'utils', 'fontIndex.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write(index_js)
print(f'\n生成字体索引: utils/fontIndex.js（{len(index_entries)} 款）')

# 删除主包里的字体数据（已复制到分包）
shutil.rmtree(SRC)
print('已删除主包 utils/fontData（已移入分包）')
