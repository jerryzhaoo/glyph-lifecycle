"""核算：去掉笔顺数据后能放几款艺术字体"""
import os

ROOT = r'V:\code\glyph-lifecycle'
WORK = os.path.join(ROOT, '_fontwork')

# 已知各字体子集大小（KB）
ARTS = [
    ('28_仓耳周珂正大榜书', 632.9, '榜书/粗壮有锋芒'),
    ('36_演示佛系体', 613.3, '古拙'),
    ('30_鸿雷行书简体', 396.2, '行书流畅'),
    ('57_云峰飞云体', 356.7, '飞白狂放'),
    ('44_手书体', 318.9, '手写随意'),
    ('39_阿里妈妈刀隶体', 233.7, '隶书刀刻'),
    ('58_云峰寒蝉体', 217.1, '清瘦有锋'),
    ('51_三极行楷简体-粗', 185.1, '行楷厚重'),
]

def b64(kb):
    return kb * 4 / 3

CODE = 260  # 代码（不含笔顺）
STROKE = 331

print('=== 方案对比 ===\n')

# 方案 A：保留笔顺 + 4 款最小艺术字体
four = ARTS[-4:]
sum4 = sum(b64(k[1]) for k in four)
total_a = sum4 + STROKE + CODE
print('A. 保留笔顺 + 4 款最小艺术字')
for name, kb, desc in four:
    print(f'     {name:<24} base64 {b64(kb):6.0f} KB  ({desc})')
print(f'   字体合计 {sum4:.0f} KB + 笔顺 {STROKE} + 代码 {CODE} = {total_a:.0f} KB',
      '✓' if total_a <= 2048 else f'✗ 超{total_a-2048:.0f}')

# 方案 B：去掉笔顺 + 6 款艺术字体
six = ARTS[-6:]
sum6 = sum(b64(k[1]) for k in six)
total_b = sum6 + CODE
print(f'\nB. 去掉笔顺 + 6 款艺术字')
for name, kb, desc in six:
    print(f'     {name:<24} base64 {b64(kb):6.0f} KB  ({desc})')
print(f'   字体合计 {sum6:.0f} KB + 代码 {CODE} = {total_b:.0f} KB',
      '✓' if total_b <= 2048 else f'✗ 超{total_b-2048:.0f}')

# 方案 C：去掉笔顺 + 全部 8 款
sum8 = sum(b64(k[1]) for k in ARTS)
total_c = sum8 + CODE
print(f'\nC. 去掉笔顺 + 8 款全部')
print(f'   字体 {sum8:.0f} KB + 代码 {CODE} = {total_c:.0f} KB',
      '✓' if total_c <= 2048 else f'✗ 超{total_c-2048:.0f}')

# 方案 D：去掉笔顺 + 全部8款 + 精简字库
sum8b = sum(b64(k[1]) for k in ARTS)
total_d = sum8b + CODE - 100  # 若字库也能精简
print(f'\nD. 去掉笔顺 + 8 款 + 字库精简 100KB')
print(f'   预估 {total_d:.0f} KB', '✓' if total_d <= 2048 else f'✗ 超{total_d-2048:.0f}')
