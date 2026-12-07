"""解析 yishuzi 的 63 个字体选项，并检查是否有下载/授权信息"""
import re
import urllib.request

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36',
      'Referer': 'https://www.yishuzi.com/b/13.htm'}

req = urllib.request.Request('https://www.yishuzi.com/b/13.htm', headers=UA)
html = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', errors='replace')

m = re.search(r'<select[^>]*id="id2"[^>]*>(.*?)</select>', html, re.S)
if not m:
    print('未找到 select')
    raise SystemExit(1)

opts = re.findall(r'<option value="(\d+)"[^>]*>([^<]*)</option>', m.group(1))
print(f'=== yishuzi 共 {len(opts)} 个字体 ===\n')
for v, t in opts:
    print(f'  {v:>4}  {t}')

# 检查页面里是否有这些字体的下载/授权链接
print('\n=== 页面中的下载/授权关键词 ===')
for kw in ['下载', '授权', '版权', '商业', '.ttf', '.otf', '.zip', 'font', 'zip']:
    idxs = [mm.start() for mm in re.finditer(kw, html)]
    if idxs:
        print(f'  [{kw}] 出现 {len(idxs)} 次')
        for i in idxs[:2]:
            seg = html[max(0, i - 60):i + 80].replace('\n', ' ')
            print(f'      ...{seg}...')
