"""查这 8 款字体是否能找到可下载的版本 / 归属哪个字库"""
import re
import urllib.error
import urllib.parse
import urllib.request

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36'}

TARGETS = ['艺术花鸟签', '一笔艺术签', '连笔商务签', '一笔商务签', '云霄体', '御守锦书', '漫画体', '毛泽东字体']


def bing(q, n=8):
    """用 bing 搜索，提取标题+链接"""
    url = 'https://www.bing.com/search?q=' + urllib.parse.quote(q)
    req = urllib.request.Request(url, headers=UA)
    try:
        html = urllib.request.urlopen(req, timeout=25).read().decode('utf-8', errors='replace')
    except Exception as e:
        return [f'搜索失败: {e}']

    # 提取搜索结果块
    out = []
    for m in re.finditer(r'<li class="b_algo".*?</li>', html, re.S):
        block = m.group(0)
        t = re.search(r'<h2[^>]*>(.*?)</h2>', block, re.S)
        a = re.search(r'<a[^>]+href="(https?://[^"]+)"', block)
        title = re.sub(r'<[^>]+>', '', t.group(1)).strip() if t else ''
        link = a.group(1) if a else ''
        if title:
            out.append(f'    {title[:70]}\n      {link[:100]}')
        if len(out) >= n:
            break
    return out if out else ['    （无结果）']


for name in TARGETS:
    print(f'\n{"="*60}')
    print(f'【{name}】')
    for q in [f'{name} 字体 下载', f'{name} 字体 商用 授权']:
        print(f'  查询: {q}')
        for line in bing(q, 4):
            print(line)
