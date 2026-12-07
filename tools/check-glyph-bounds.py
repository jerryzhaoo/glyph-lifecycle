import os
from fontTools.ttLib import TTFont

fonts = [
    ('经典个性签名（用户购买）', r'C:\Users\jerry\Downloads\经典.ttf'),
    ('柳尖毛草（书法字体）', r'_fontwork\candidates2\LiuJianMaoCao.ttf'),
    ('Aa温柔', r'C:\Users\jerry\Downloads\温柔.ttf'),
]
chars = ['赵', '宏', '伟', '林', '疏', '影']

for cn, p in fonts:
    if not os.path.exists(p):
        continue
    print('--- ' + cn + ' ---')
    try:
        f = TTFont(p, lazy=True, fontNumber=0)
        cmap = f.getBestCmap()
        hmtx = f['hmtx']
        glyf = f['glyf'] if 'glyf' in f else None
        upm = f['head'].unitsPerEm
        print('  unitsPerEm = %d' % upm)
        print('  字   字宽   xMin   xMax   超出量')
        for ch in chars:
            gname = cmap.get(ord(ch))
            if not gname:
                print('  ' + ch + ': 无映射')
                continue
            adv = hmtx[gname][0]
            if glyf:
                g = glyf[gname]
                if g.numberOfContours > 0:
                    xmin, ymin, xmax, ymax = g.xMin, g.yMin, g.xMax, g.yMax
                    left_over = max(0, -xmin)
                    right_over = max(0, xmax - adv)
                    total_over = left_over + right_over
                    flag = '  <== 笔画超出字宽 ' + str(total_over) if total_over > 30 else ''
                    print('  %s  %5d  %5d  %5d   %5d%s' % (ch, adv, xmin, xmax, total_over, flag))
                else:
                    print('  ' + ch + ': 空字形')
        f.close()
    except Exception as e:
        print('  读取失败: ' + type(e).__name__)
    print()
