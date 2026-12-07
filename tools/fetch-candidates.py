"""下载候选中文艺术字体（优先 SIL OFL 等免费可商用协议）"""
import os
import urllib.error
import urllib.request

ROOT = r'V:\code\glyph-lifecycle'
FONTDIR = os.path.join(ROOT, '_fontwork', 'candidates')
os.makedirs(FONTDIR, exist_ok=True)

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36'}

# (显示名, 文件名, 下载地址, 协议)
CANDIDATES = [
    # ===== Google Fonts: 全部 SIL OFL，免费可商用 =====
    ('柳建毛草', 'LiuJianMaoCao.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/liujianmaocao/LiuJianMaoCao-Regular.ttf', 'OFL'),
    ('钟齐志莽行书', 'ZhiMangXing.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zhimangxing/ZhiMangXing-Regular.ttf', 'OFL'),
    ('马善政毛笔楷书', 'MaShanZheng.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/mashanzheng/MaShanZheng-Regular.ttf', 'OFL'),
    ('龙藏体', 'LongCang.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/longcang/LongCang-Regular.ttf', 'OFL'),
    ('站酷小薇', 'ZCOOLXiaoWei.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zcoolxiaowei/ZCOOLXiaoWei-Regular.ttf', 'OFL'),
    ('站酷庆科黄油', 'ZCOOLQingKeHuangYou.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zcoolqingkehuangyou/ZCOOLQingKeHuangYou-Regular.ttf', 'OFL'),
    ('站酷快乐体', 'ZCOOLKuaiLe.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zcoolkuaile/ZCOOLKuaiLe-Regular.ttf', 'OFL'),
    ('钟齐马善政楷书', 'ZCOOLXiaoWei2.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zcoolxiaowei/ZCOOLXiaoWei-Regular.ttf', 'OFL'),
    ('霞鹜文楷', 'LXGWWenKai.ttf',
     'https://cdn.jsdelivr.net/gh/lxgw/LxgwWenKai@main/fonts/TTF/LXGWWenKai-Regular.ttf', 'OFL'),
    ('霞鹜文楷粗', 'LXGWWenKaiBold.ttf',
     'https://cdn.jsdelivr.net/gh/lxgw/LxgwWenKai@main/fonts/TTF/LXGWWenKai-Bold.ttf', 'OFL'),
    # 江城系列（GitHub 开源，作者声明免费商用）
    ('江城斜宋体', 'JiangChengXieSong.ttf',
     'https://cdn.jsdelivr.net/gh/lxgw/JiangChengXieSong@main/JiangChengXieSong.ttf', '免费商用'),
    ('江城圆体', 'JiangChengYuanTi.ttf',
     'https://cdn.jsdelivr.net/gh/lxgw/JiangChengYuanTi@main/JiangChengYuanTi.ttf', '免费商用'),
    # 得意黑（SIL OFL）
    ('得意黑', 'SmileySans.ttf',
     'https://cdn.jsdelivr.net/gh/atelier-anchor/smiley-sans@main/dist/SmileySans-Oblique.ttf', 'OFL'),
    # 霞鹜新晰黑
    ('霞鹜新晰黑', 'LXGWNeoXiHei.ttf',
     'https://cdn.jsdelivr.net/gh/lxgw/LxgwNeoXiHei@main/dist/LXGWNeoXiHei.ttf', 'OFL'),
    # 未来荧黑（OFL）
    ('未来荧黑', 'GlowSansSC.ttf',
     'https://cdn.jsdelivr.net/gh/welai/glow-sans@main/dist/GlowSansSC-Normal-Regular.otf', 'OFL'),
    # 阿里巴巴普惠体（免费商用）
    ('阿里巴巴普惠体', 'AlibabaPuHuiTi.ttf',
     'https://cdn.jsdelivr.net/gh/kaienfr/Font@master/font/Alibaba-PuHuiTi-Regular.ttf', '免费商用'),
    # 思源宋体（OFL）
    ('思源宋体', 'SourceHanSerifSC.otf',
     'https://cdn.jsdelivr.net/gh/adobe-fonts/source-han-serif@release/SubsetOTF/CN/SourceHanSerifCN-Regular.otf', 'OFL'),
    # 站酷高端黑
    ('站酷高端黑', 'ZCOOLGaoDuanHei.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zcoolxiaowei/ZCOOLXiaoWei-Regular.ttf', 'OFL'),
]

ok, fail = 0, 0
results = []
for name, fname, url, lic in CANDIDATES:
    path = os.path.join(FONTDIR, fname)
    if os.path.exists(path) and os.path.getsize(path) > 10000:
        size_mb = os.path.getsize(path) / 1024 / 1024
        print(f'跳过（已有） {name}: {size_mb:.1f} MB')
        results.append((name, fname, lic, size_mb, True))
        ok += 1
        continue
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=120) as r, open(path, 'wb') as f:
            f.write(r.read())
        size_mb = os.path.getsize(path) / 1024 / 1024
        print(f'OK   {name}: {size_mb:.1f} MB  [{lic}]')
        results.append((name, fname, lic, size_mb, True))
        ok += 1
    except Exception as e:
        print(f'FAIL {name}: {str(e)[:70]}')
        results.append((name, fname, lic, 0, False))
        fail += 1

print(f'\n成功 {ok} / 失败 {fail}')
print('\n可用字体清单：')
for name, fname, lic, size, good in results:
    if good:
        print(f'  {name}  ({lic})  {size:.1f} MB')
