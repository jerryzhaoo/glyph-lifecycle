"""探测 yishuzi 的签名生成接口，确认它返回的是什么"""
import urllib.error
import urllib.parse
import urllib.request

UA = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
    'Referer': 'https://www.yishuzi.com/b/13.htm',
    'X-Requested-With': 'XMLHttpRequest',
    'Accept': 'text/html, application/xhtml+xml, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9',
}

cases = [
    ('b13y&page=2309', {'id': '李易峰', 'zhenbi': '20191123'}),
    ('b13y&page=2309', {'id': '李易峰', 'zhenbi': '20191123', 'id4': '#000000', 'id5': '#0000FF', 'id6': '#FFFFFE'}),
    ('b13y', {'id': '李易峰', 'zhenbi': '20191123', 'id4': '#000000', 'id5': '#0000FF', 'id6': '#FFFFFE'}),
]

for query, data in cases:
    url = f'https://www.yishuzi.com/make.php?file={query}'
    body = urllib.parse.urlencode(data).encode('utf-8')
    req = urllib.request.Request(url, data=body, headers=UA, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            raw = r.read()
            ctype = r.headers.get('Content-Type', '')
            print(f'--- {url}')
            print(f'    status={r.status} bytes={len(raw)} type={ctype}')
            try:
                text = raw.decode('utf-8')
                print(f'    text: {text[:800]!r}')
            except Exception:
                print(f'    binary head: {raw[:80]!r}')
    except urllib.error.HTTPError as e:
        print(f'--- {url}\n    HTTPError {e.code}: {e.read()[:300]!r}')
    except Exception as e:
        print(f'--- {url}\n    ERROR: {e}')
    print()
