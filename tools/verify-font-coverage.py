"""校验字体子集是否覆盖项目需要的全部字符

用法：
    python tools/verify-font-coverage.py

若发现缺字，把缺失的汉字加到 miniprogram/utils/fonts.js 的 FONT_GAP_CHARS，
这些字渲染时会自动回退系统宋体，不会出现豆腐块。
"""

import json
import os
import subprocess
import sys

from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTDATA = os.path.join(ROOT, 'miniprogram', 'utils', 'fontData')

FONT_GAP_CHARS = None  # 从 fonts.js 动态读取


def get_required_chars():
    script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const set = new Set();
lib.CHARS.forEach(c => set.add(c.ch));
lib.SURNAMES.forEach(s => set.add(s.ch));
['林疏影','苏云谦','顾星河','沈清嘉'].forEach(n => [...n].forEach(c => set.add(c)));
console.log(JSON.stringify([...set]));
'''
    r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
    return set(json.loads(r.stdout))


def get_gap_chars():
    """读取 fonts.js 中声明的缺字清单"""
    path = os.path.join(ROOT, 'miniprogram', 'utils', 'fonts.js')
    with open(path, encoding='utf-8') as f:
        content = f.read()
    marker = 'const FONT_GAP_CHARS = '
    i = content.find(marker)
    if i < 0:
        return set()
    start = content.find("'", i)
    end = content.find("'", start + 1)
    return set(content[start + 1:end])


def main():
    required = get_required_chars()
    gap = get_gap_chars()
    print(f'项目需要字符: {len(required)}')
    print(f'已声明缺字回退: {len(gap)}  {("".join(sorted(gap)))}')
    print()

    ok = True
    for filename in sorted(os.listdir(FONTDATA)):
        if not filename.endswith('.js'):
            continue
        name = filename[:-3]
        # 构造临时模块读取 base64
        js_path = os.path.join(FONTDATA, filename)
        with open(js_path, encoding='utf-8') as f:
            line = [l for l in f if l.startswith('module.exports')][0]
        b64 = line.split("base64,", 1)[1].rstrip().rstrip("';\n")
        import base64
        import io

        font = TTFont(io.BytesIO(base64.b64decode(b64)))
        covered = set(chr(c) for c in font.getBestCmap().keys())
        font.close()

        missing = sorted(required - covered)
        uncovored_undeclared = [c for c in missing if c not in gap]
        status = 'OK' if not uncovored_undeclared else f'⚠ {len(uncovored_undeclared)} 字未声明回退'
        print(f'{name}: 覆盖 {len(covered)} 字 | {status}')
        if uncovored_undeclared:
            ok = False
            print(f'   未回退: {"".join(uncovored_undeclared)}')
            print(f'   请加到 fonts.js 的 FONT_GAP_CHARS')

    print()
    if ok:
        print('✓ 全部缺字已声明系统回退，不会出现豆腐块')
    else:
        print('✗ 存在未处理的缺字，需补 FONT_GAP_CHARS')
        sys.exit(1)


if __name__ == '__main__':
    main()
