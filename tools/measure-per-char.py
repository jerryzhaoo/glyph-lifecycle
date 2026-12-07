"""测量单字墨迹高度差异 —— 这是「同一字体里大小不一」的根源

汉字有「满格字」和「空格字」的区别：
  影、峰、影（笔画多、占满格子）
  林、之、王（笔画少、偏空）
在固定字号下，它们的实际墨迹高度能差 20-30%。

用户看到「大小奇怪」，就是这个原因。
"""
import os

from PIL import ImageFont

ROOT = r'V:\code\glyph-lifecycle'

FONTS = [
    ('芝麻行', r'_fontwork\candidates2\ZhiMangXing.ttf'),
    ('柳尖毛草', r'_fontwork\candidates2\LiuJianMaoCao.ttf'),
    ('演示夏行楷', r'_fontwork\artfonts\33_演示夏行楷.ttf'),
]

NAMES = ['林疏影', '李易峰', '王小明']
PROBE = 200


def measure(font, ch):
    bb = font.getbbox(ch)
    if not bb:
        return None
    w = (bb[2] - bb[0]) / PROBE
    h = (bb[3] - bb[1]) / PROBE
    return w, h


for cn, src in FONTS:
    p = os.path.join(ROOT, src)
    if not os.path.exists(p):
        print(f'{cn}: 文件缺失')
        continue
    try:
        f = ImageFont.truetype(p, PROBE)
    except Exception as e:
        print(f'{cn}: 无法加载 ({e})')
        continue

    print(f'\n=== {cn} ===')
    # 字体级参考比例
    refs = []
    for rc in ['国', '田', '日', '永', '臧']:
        m = measure(f, rc)
        if m:
            refs.append(m[1])
    print(f'  字体参考墨迹高比: {[round(r,3) for r in refs]}  平均={sum(refs)/len(refs):.3f}')

    for name in NAMES:
        print(f'  「{name}」:')
        hs = []
        for ch in name:
            m = measure(f, ch)
            if not m:
                print(f'    {ch}: 无法测量')
                continue
            w, h = m
            hs.append((ch, w, h))
            print(f'    {ch}  宽比={w:.3f}  高比={h:.3f}')
        if hs:
            hlist = [x[2] for x in hs]
            hmin, hmax = min(hlist), max(hlist)
            diff = (hmax - hmin) / hmax * 100
            print(f'    → 字高范围 {hmin:.3f}~{hmax:.3f}，差异 {diff:.1f}%')
