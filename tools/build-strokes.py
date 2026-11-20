"""构建小程序笔顺数据：只保留 medians 中线坐标，子集化为项目用到的字

用法：
    python tools/build-strokes.py

数据源：hanzi-writer-data@2.0.1 (MIT)
输出：miniprogram/utils/strokeData/strokeMedians.js

说明：
- 只保留 medians 字段（sig-canvas 只用这个画逐笔动画，strokes 的 SVG 路径用不到）
- 坐标取整，紧凑 JSON，体积从 2.4MB 压到 331KB
- hanzi-writer-data 未收录的生僻字会跳过，代码里已有方框兜底
"""

import json
import os
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, '_fontwork', 'strokes')
OUT = os.path.join(ROOT, 'miniprogram', 'utils', 'strokeData')


def collect_chars():
    import subprocess

    script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const set = new Set();
lib.CHARS.forEach(c => set.add(c.ch));
lib.SURNAMES.forEach(s => set.add(s.ch));
['林疏影','苏云谦','顾星河','沈清嘉','牧之','浩然','瑾言','宋琬宁','墨韵','字生字灭','清晏']
  .forEach(n => [...n].forEach(c => set.add(c)));
console.log([...set].join(''));
'''
    r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
    return sorted({c for c in r.stdout.strip() if '\u4e00' <= c <= '\u9fff'})


def fetch(char, cache_dir):
    path = os.path.join(cache_dir, f'{char}.json')
    if os.path.exists(path) and os.path.getsize(path) > 10:
        try:
            with open(path, encoding='utf-8-sig') as f:
                return json.load(f)
        except Exception:
            pass
    url = f'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/{urllib.parse.quote(char)}.json'
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=20) as r:
            data = json.loads(r.read().decode('utf-8'))
        with open(path, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(data, f, ensure_ascii=False)
        return data
    except Exception:
        return None


def main():
    os.makedirs(CACHE, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)

    chars = collect_chars()
    print(f'目标汉字: {len(chars)}')

    result = {}
    missing = []
    for i, c in enumerate(chars):
        obj = fetch(c, CACHE)
        if not obj or not obj.get('medians'):
            missing.append(c)
            continue
        strokes = []
        for stroke in obj['medians']:
            pts = [[int(round(p[0])), int(round(p[1]))] for p in stroke if len(p) >= 2]
            if pts:
                strokes.append(pts)
        if strokes:
            result[c] = strokes
        else:
            missing.append(c)
        if (i + 1) % 100 == 0:
            print(f'  进度 {i+1}/{len(chars)}')

    print(f'成功: {len(result)}, 缺数据: {len(missing)}')
    if missing:
        print(f'缺: {"".join(missing)}  ← 这些字 hanzi-writer-data 未收录，代码有方框兜底')

    dst = os.path.join(OUT, 'strokeMedians.js')
    body = json.dumps(result, ensure_ascii=False, separators=(',', ':'))
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// 自动生成，勿手改。数据源 hanzi-writer-data@2.0.1 (MIT)\n')
        f.write('// 结构: { 汉字: [ [ [x,y], ... ], ... ] } 每字为若干笔画的中线点列（1024 空间）\n')
        f.write('module.exports = ' + body + ';\n')
    print(f'\n输出 {os.path.getsize(dst)/1024:.1f} KB')


if __name__ == '__main__':
    main()
