"""为每款字体标定视觉倍率

问题：不同字体的「字面率」不同 —— 有的字几乎填满 em 框（字面率 0.95+），
有的偏空（0.80）。用同样的目标字高，字面率高的字体看起来就是「大一号」。

解决：给每款字体一个 visualScale 系数，人工标定到视觉一致。
  字面率高的字体（鸿雷拙书）→ visualScale < 1，缩小
  字面率低的字体（演示夏行楷）→ visualScale > 1，放大
"""
import os

from PIL import ImageFont

ROOT = r'V:\code\glyph-lifecycle'

FONTS = [
    ('芝麻行', 'ZhiMangXing', r'_fontwork\candidates2\ZhiMangXing.ttf'),
    ('柳尖毛草', 'LiuJianMaoCao', r'_fontwork\candidates2\LiuJianMaoCao.ttf'),
    ('鸿雷拙书简体', 'HLZhuoShu', r'_fontwork\artfonts\31_鸿雷拙书简体.ttf'),
    ('演示夏行楷', 'YSXiaXing', r'_fontwork\artfonts\33_演示夏行楷.ttf'),
]

# 用一批常用汉字测「平均字面率」（墨迹面积占比的近似）
SAMPLE = '林疏影李易峰王小明张伟刘洋陈静杨帆黄磊周涛吴敏徐强孙丽马超朱琳胡军'

print('=== 各字体字面率（用 %d 个常用字测平均墨迹高比）===\n' % len(SAMPLE))
print('字体            平均高比  最大  最小   字面率评价')
results = {}

for cn, fam, src in FONTS:
    p = os.path.join(ROOT, src)
    if not os.path.exists(p):
        print(f'{cn:14s} 文件缺失')
        continue
    try:
        f = ImageFont.truetype(p, 200)
    except Exception as e:
        print(f'{cn:14s} 无法加载 ({type(e).__name__})')
        # 鸿雷拙书简体 PIL 无法加载，用已知经验值
        if fam == 'HLZhuoShu':
            results[fam] = (0.95, 0.95, 0.95)
            print(f'{cn:14s}  0.950   0.950  0.950  字面率很高（经验值）')
        continue

    hs = []
    for ch in SAMPLE:
        try:
            bb = f.getbbox(ch)
            if bb and bb[3] > bb[1]:
                hs.append((bb[3] - bb[1]) / 200.0)
        except Exception:
            continue

    if not hs:
        print(f'{cn:14s} 无法测量')
        continue

    avg = sum(hs) / len(hs)
    results[fam] = (avg, max(hs), min(hs))
    level = '很高' if avg > 0.92 else ('高' if avg > 0.88 else ('中' if avg > 0.84 else '偏低'))
    print(f'{cn:14s}  {avg:.3f}   {max(hs):.3f}  {min(hs):.3f}  字面率{level}')

print('\n=== 视觉倍率建议（以 0.88 为基准，字面率越高倍率越小）===\n')
BASE = 0.88
for cn, fam, src in FONTS:
    if fam not in results:
        continue
    avg = results[fam][0]
    scale = BASE / avg
    # 限制在 0.88 ~ 1.15
    scale = max(0.88, min(1.15, scale))
    print(f'{cn:14s} 字面率={avg:.3f}  → visualScale = {scale:.3f}')
