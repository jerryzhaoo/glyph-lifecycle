"""从 FreeFronts 仓库下载书法/艺术类字体，实测哪款最像艺术签"""
import os
import urllib.parse
import urllib.request

ROOT = r'V:\code\glyph-lifecycle'
OUTDIR = os.path.join(ROOT, '_fontwork', 'artfonts')
os.makedirs(OUTDIR, exist_ok=True)

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36'}
BASE = 'https://raw.githubusercontent.com/ShuShuHong/FreeFronts/main/fonts/'

# 重点候选：书法/手写/艺术类
CANDIDATES = [
    '28_仓耳周珂正大榜书.ttf',
    '30_鸿雷行书简体.otf',
    '31_鸿雷拙书简体.ttf',
    '32_演示悠然小楷.ttf',
    '33_演示夏行楷.ttf',
    '34_演示春风楷.ttf',
    '35_演示秋鸿楷.ttf',
    '36_演示佛系体.ttf',
    '37_阿里妈妈东方大楷.ttf',
    '39_阿里妈妈刀隶体.ttf',
    '44_手书体.ttf',
    '45_沐瑶软笔手写体.ttf',
    '49_江西拙楷.ttf',
    '51_三极行楷简体-粗.ttf',
    '57_云峰飞云体.ttf',
    '58_云峰寒蝉体.ttf',
    '71_飞花宋体.ttf',
    '72_猴尊宋体.ttf',
    '74_润植家刻本简体.ttf',
    '79_中华薪火体.ttf',
]

ok, fail = 0, 0
for fname in CANDIDATES:
    path = os.path.join(OUTDIR, fname)
    if os.path.exists(path) and os.path.getsize(path) > 10000:
        print(f'跳过 {fname}')
        ok += 1
        continue
    url = BASE + urllib.parse.quote(fname)
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=120) as r, open(path, 'wb') as f:
            f.write(r.read())
        print(f'OK   {fname}  {os.path.getsize(path)/1024/1024:.1f} MB')
        ok += 1
    except Exception as e:
        print(f'FAIL {fname}: {str(e)[:50]}')
        fail += 1

print(f'\n成功 {ok} / 失败 {fail}')
