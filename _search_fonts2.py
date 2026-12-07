"""用带引号的精确查询，查找这 8 款字体"""
import re
import urllib.parse
import urllib.request

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36'}

# 用引号强制精确匹配，避免被拆成单字
QUERIES = [
    ('艺术花鸟签', '"花鸟签" 字体'),
    ('一笔艺术签', '"一笔签" 字体 下载'),
    ('连笔商务签', '"商务签" 字体 艺术字'),
    ('一笔商务签', '"一笔商务签"'),
    ('云霄体', '"云霄体" 字体'),
    ('御守锦书', '"御守锦书" 字体'),
    ('漫画体', '"漫画体" 字体 下载 商用'),
    ('毛泽东字体', '"毛体" 字体 商用 版权'),
]


def bing(q, n=6):
    url = 'https://www.bing.com/search?q=' + urllib.parse.quote(q)
    req = urllib.request.Request(url, headers=UA)
    try:
        html = urllib.request.urlopen(req, timeout=25).read().decode('utf-8', errors='replace')
    except Exception as e:
        return [f'    搜索失败: {e}']
    out = []
    for m in re.finditer(r'<li class="b_algo".*?</li>', html, re.S):
        block = m.group(0)
        t = re.search(r'<h2[^>]*>(.*?)</h2>', block, re.S)
        a = re.search(r'<a[^>]+href="(https?://[^"]+)"', block)
        snip = re.search(r'<p[^>]*>(.*?)</p>', block, re.S)
        title = re.sub(r'<[^>]+>', '', t.group(1)).strip() if t else ''
        link = a.group(1) if a else ''
        s = re.sub(r'<[^>]+>', '', snip.group(1)).strip()[:120] if snip else ''
        if title:
            out.append(f'    · {title[:60]}')
            out.append(f'      {link[:95]}')
            if s:
                out.append(f'      {s}')
        if len(out) >= n * 3:
            break
    return out if out else ['    （无结果）']


for name, q in QUERIES:
    print(f'\n{"=" * 62}')
    print(f'【{name}】 query={q}')
    for line in bing(q, 4):
        print(line)
