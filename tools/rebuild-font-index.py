"""扫描实际分包目录，重新生成 fontIndex.js（以文件系统为准）"""
import json
import os

ROOT = r'V:\code\glyph-lifecycle'
SUBPKG = os.path.join(ROOT, 'miniprogram', 'subpackages')
OUT = os.path.join(ROOT, 'miniprogram', 'utils', 'fontIndex.js')

# 字体族 → 中文名 + 描述
META = {
    'FotoBangShu': ('仓耳周珂正大榜书', '榜书·粗壮有锋芒'),
    'HLXingShu': ('鸿雷行书简体', '行书·流畅潇洒'),
    'HLZhuoShu': ('鸿雷拙书简体', '古拙手写'),
    'YSYouRan': ('演示悠然小楷', '小楷·清雅闲适'),
    'YSXiaXing': ('演示夏行楷', '行楷·灵动'),
    'YSChunFeng': ('演示春风楷', '楷书·温润'),
    'YSQiuHong': ('演示秋鸿楷', '楷书·疏朗'),
    'YSFoXi': ('演示佛系体', '古拙·禅意'),
    'AliDongFang': ('阿里妈妈东方大楷', '大楷·端庄厚重'),
    'AliDaoLi': ('阿里妈妈刀隶体', '隶书·刀刻感'),
    'ShouShu': ('手书体', '手写·随意自然'),
    'MuYao': ('沐瑶软笔手写体', '软笔·圆润可爱'),
    'JiangXiZhuo': ('江西拙楷', '楷书·古拙'),
    'SanJiXing': ('三极行楷简体粗', '行楷·厚重凌厉'),
    'YFFeiYun': ('云峰飞云体', '飞白·狂放'),
    'YFHanChan': ('云峰寒蝉体', '清瘦有锋'),
    'FeiHuaSong': ('飞花宋体', '宋体·清丽'),
    'HouZunSong': ('猴尊宋体', '宋体·骨力'),
    'XinHuo': ('中华薪火体', '厚重有力'),
}

entries = []
for pkg_dir in sorted(os.listdir(SUBPKG)):
    pkg_path = os.path.join(SUBPKG, pkg_dir)
    if not os.path.isdir(pkg_path) or not pkg_dir.startswith('sig-'):
        continue
    font_dir = os.path.join(pkg_path, 'fonts')
    if not os.path.isdir(font_dir):
        continue
    for f in sorted(os.listdir(font_dir)):
        if not f.endswith('.js'):
            continue
        family = f[:-3]
        cn, desc = META.get(family, (family, ''))
        entries.append({
            'family': family,
            'cn': cn,
            'desc': desc,
            'pkg': pkg_dir,
        })
        print(f'  {pkg_dir:<8} {family:<14} {cn}')

js = '// 艺术签字体索引（自动生成，勿手改）\n'
js += '// 扫描 subpackages/*/fonts 目录生成，19 款免费商用字体分装 5 个分包\n'
js += 'module.exports = ' + json.dumps(entries, ensure_ascii=False, indent=2) + ';\n'

with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    f.write(js)

print(f'\n生成 {OUT}')
print(f'共 {len(entries)} 款字体')
