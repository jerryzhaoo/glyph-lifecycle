"""体积优化：评估各字体必要性，给出最优组合"""
import os

ROOT = r'V:\code\glyph-lifecycle'
FONTDIR = os.path.join(ROOT, 'miniprogram', 'utils', 'fontData')

sizes = {}
for f in os.listdir(FONTDIR):
    if f.endswith('.js'):
        sizes[f[:-3]] = os.path.getsize(os.path.join(FONTDIR, f)) / 1024

print('当前字体体积：')
for k, v in sorted(sizes.items(), key=lambda x: -x[1]):
    print(f'  {k:<22} {v:6.1f} KB')
total = sum(sizes.values())
print(f'  {"合计":<22} {total:6.1f} KB')

# 主包其他内容
OTHER = 331 + 260  # 笔顺 + 代码
print(f'  笔顺+代码              ~{OTHER} KB')
print(f'  总计                   ~{total + OTHER:.0f} KB / 2048 KB')

print('\n=== 方案对比 ===')

# 方案A：精简到 4 款（去掉最贵的，剩下的复用）
plan_a = ['LiuJianMaoCao', 'ZhiMangXing', 'ZCOOLXiaoWei', 'MaShanZheng']
sum_a = sum(sizes[k] for k in plan_a if k in sizes)
print(f'A. 4 款字体: {sum_a:.0f} KB → 总计 {sum_a + OTHER:.0f} KB', '✓' if sum_a + OTHER <= 2048 else '✗')

# 方案B：5 款（加 LongCang 草书，去掉较贵的）
plan_b = ['LiuJianMaoCao', 'LongCang', 'ZhiMangXing', 'ZCOOLXiaoWei', 'MaShanZheng']
sum_b = sum(sizes[k] for k in plan_b if k in sizes)
print(f'B. 5 款字体: {sum_b:.0f} KB → 总计 {sum_b + OTHER:.0f} KB', '✓' if sum_b + OTHER <= 2048 else '✗')

# 方案C：全部 7 款（需砍其他）
print(f'C. 7 款字体: {total:.0f} KB → 总计 {total + OTHER:.0f} KB', '✗ 超限')
