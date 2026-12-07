"""用 PIL 实测书法字体在各字号下的真实字宽，输出给 export 脚本用"""
import json
import os

from PIL import ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, '_fontwork', 'ZhiMangXing.ttf')

chars = '林疏影苏云谦顾星河沈清嘉'
sizes = [60, 80, 95, 100, 110, 120, 131]

out = {}
for sz in sizes:
    f = ImageFont.truetype(FONT, sz)
    row = {}
    for ch in chars:
        # 用 getbbox 取实际墨迹宽度
        bbox = f.getbbox(ch)
        adv = f.getlength(ch)
        row[ch] = {
            'ink_w': bbox[2] - bbox[0],
            'ink_h': bbox[3] - bbox[1],
            'advance': round(adv, 1),
            'ratio_ink': round((bbox[2] - bbox[0]) / sz, 3),
            'ratio_adv': round(adv / sz, 3),
        }
    out[sz] = row

print(json.dumps(out[131], ensure_ascii=False, indent=1))
print()
print('=== 各字号下平均墨迹宽度比 ===')
for sz in sizes:
    ratios = [out[sz][c]['ratio_ink'] for c in chars]
    advs = [out[sz][c]['ratio_adv'] for c in chars]
    print(f'{sz}px: 墨迹宽 {sum(ratios)/len(ratios):.3f}×字号, 步进 {sum(advs)/len(advs):.3f}×字号')
