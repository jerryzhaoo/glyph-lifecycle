"""第二批候选：找字形差异更大的字体（隶书/魏碑/篆书/圆体/行楷/瘦金）"""
import os
import urllib.error
import urllib.request

ROOT = r'V:\code\glyph-lifecycle'
FONTDIR = os.path.join(ROOT, '_fontwork', 'candidates2')
os.makedirs(FONTDIR, exist_ok=True)

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36'}

# 目标：字形风格拉开差距
CANDIDATES = [
    # 已有但复用
    ('柳建毛草', 'LiuJianMaoCao.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/liujianmaocao/LiuJianMaoCao-Regular.ttf', 'OFL'),
    # 隶书类
    ('思源宋体', 'SourceHanSerifSC.otf',
     'https://cdn.jsdelivr.net/gh/adobe-fonts/source-han-serif@release/SubsetOTF/CN/SourceHanSerifCN-Regular.otf', 'OFL'),
    # 楷书
    ('马善政楷书', 'MaShanZheng.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/mashanzheng/MaShanZheng-Regular.ttf', 'OFL'),
    # 行书
    ('钟齐志莽行书', 'ZhiMangXing.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zhimangxing/ZhiMangXing-Regular.ttf', 'OFL'),
    # 草书
    ('龙藏体', 'LongCang.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/longcang/LongCang-Regular.ttf', 'OFL'),
    # 圆体
    ('站酷快乐体', 'ZCOOLKuaiLe.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zcoolkuaile/ZCOOLKuaiLe-Regular.ttf', 'OFL'),
    # 黑体/粗黑
    ('站酷庆科黄油', 'ZCOOLQingKeHuangYou.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zcoolqingkehuangyou/ZCOOLQingKeHuangYou-Regular.ttf', 'OFL'),
    # 细宋（瘦金感）
    ('站酷小薇', 'ZCOOLXiaoWei.ttf',
     'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zcoolxiaowei/ZCOOLXiaoWei-Regular.ttf', 'OFL'),
    # ---------- 尝试更多 GitHub 开源中文艺术字体 ----------
    ('演示悠然小楷', 'Yourantianxin.ttf',
     'https://cdn.jsdelivr.net/gh/ZhiHuiChengXu/YanRanXiaoKai@main/YanRanXiaoKai.ttf', '免费商用'),
    ('优设标题黑', 'YouSheBiaoTiHei.ttf',
     'https://cdn.jsdelivr.net/gh/ktwxs/YouSheBiaoTiHei@main/YouSheBiaoTiHei.ttf', '免费商用'),
    ('庞门正道标题体', 'PangMenZhengDao.ttf',
     'https://cdn.jsdelivr.net/gh/kaienfr/Font@master/font/PangMenZhengDaoBiaoTiTi.ttf', '免费商用'),
    ('阿里妈妈东方大楷', 'AlimamaDongFang.ttf',
     'https://cdn.jsdelivr.net/gh/kaienfr/Font@master/font/AlimamaDongFangDaKai-Regular.ttf', '免费商用'),
    ('也字工厂手写', 'YeZiGongChangXiaoWoNiuTi.ttf',
     'https://cdn.jsdelivr.net/gh/kaienfr/Font@master/font/YeZiGongChangXiaoWoNiuTi.ttf', '免费商用'),
    ('清松手写体', 'QingSongShouXie.ttf',
     'https://cdn.jsdelivr.net/gh/kaienfr/Font@master/font/QingSongShouXieTi.ttf', '免费商用'),
]

ok, fail = 0, 0
good = []
for name, fname, url, lic in CANDIDATES:
    path = os.path.join(FONTDIR, fname)
    if os.path.exists(path) and os.path.getsize(path) > 10000:
        size_mb = os.path.getsize(path) / 1024 / 1024
        print(f'跳过 {name}: {size_mb:.1f} MB')
        good.append((name, fname))
        ok += 1
        continue
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=180) as r, open(path, 'wb') as f:
            f.write(r.read())
        size_mb = os.path.getsize(path) / 1024 / 1024
        print(f'OK   {name}: {size_mb:.1f} MB [{lic}]')
        good.append((name, fname))
        ok += 1
    except Exception as e:
        print(f'FAIL {name}: {str(e)[:60]}')
        fail += 1

print(f'\n成功 {ok} / 失败 {fail}')
