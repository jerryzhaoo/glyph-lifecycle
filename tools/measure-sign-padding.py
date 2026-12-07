"""测量「经典个性签名」的字形留白，找出正确字距

问题：截图里三个字糊成一团。
原因：这款字体 unitsPerEm=256 且字形紧贴字框（xMin≈0, xMax≈adv），
      字与字之间本来就没有留白，再设 gap=-0.12 就直接重叠了。
"""
import os

from fontTools.ttLib import TTFont

DL = r'C:\Users\jerry\Downloads'
FONTS = [
    ('经典个性签名', os.path.join(DL, '经典.ttf')),
    ('Aa温柔', os.path.join(DL, '温柔.ttf')),
    ('阿美手写', os.path.join(DL, '阿美.ttf')),
]

NAME = '林疏影'

for cn, p in FONTS:
    if not os.path.exists(p):
        print(f'{cn}: 文件缺失')
        continue
    try:
        f = TTFont(p, lazy=True, fontNumber=0)
    except Exception as e:
        print(f'{cn}: 无法加载 {type(e).__name__}')
        continue

    cmap = f.getBestCmap()
    hmtx = f['hmtx']
    glyf = f['glyf'] if 'glyf' in f else None
    upm = f['head'].unitsPerEm

    print(f'\n=== {cn} (unitsPerEm={upm}) ===')
    total_ink = 0
    total_adv = 0
    for ch in NAME:
        gn = cmap.get(ord(ch))
        if not gn:
            print(f'  {ch}: 无映射')
            continue
        adv = hmtx[gn][0]
        if glyf:
            g = glyf[gn]
            if g.numberOfContours > 0:
                ink_w = g.xMax - g.xMin
                # 左右留白
                left_pad = g.xMin
                right_pad = adv - g.xMax
                total_ink += ink_w
                total_adv += adv
                print(f'  {ch}  adv={adv:4d}  ink={ink_w:4d}  '
                      f'左留白={left_pad:4d}  右留白={right_pad:4d}  '
                      f'留白率={(left_pad+right_pad)/adv*100:5.1f}%')

    if total_adv > 0:
        # 实际需要的字距：如果字形已经贴边，gap 必须 >= 0
        # 墨迹占字宽的比例
        ink_ratio = total_ink / total_adv
        print(f'\n  墨迹占字宽比例: {ink_ratio*100:.1f}%')
        print(f'  → 如果 <90%，说明有留白，可以用负 gap')
        print(f'  → 如果 >95%，说明字形贴边，gap 必须 >= 0 才不会重叠')

    f.close()
