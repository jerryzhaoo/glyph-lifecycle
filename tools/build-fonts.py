"""艺术签字体子集化 + base64 内嵌生成脚本

用途：微信小程序 wx.loadFontFace 只接受 https 链接或 Data URL，不接受本地文件路径，
      而服务器域名只能填已 ICP 备案的域名（公共 CDN 无法配置），
      因此把书法字体子集化后转成 base64 内嵌是最可靠的上架方案。

用法：
    python tools/build-fonts.py

依赖：pip install fonttools brotli

流程：
    1. 下载开源书法字体源文件（SIL OFL 协议）
    2. 只保留项目需要的字符（字库 + 姓氏 + 预置名 + 界面文案）
    3. 压缩为 woff2 并转 base64 Data URL
    4. 输出到 miniprogram/utils/fontData/*.js

注意：字体子集不覆盖的生僻字清单需同步到 miniprogram/utils/fonts.js 的 FONT_GAP_CHARS，
      这些字渲染时回退系统宋体，见 tools/verify-font-coverage.py
"""

import base64
import os
import urllib.request

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMP = os.path.join(ROOT, '_fontwork')
OUT = os.path.join(ROOT, 'miniprogram', 'utils', 'fontData')

# 开源书法字体（Google Fonts / fontsource，SIL OFL 1.1）
SOURCES = {
    'ZhiMangXing': 'https://cdn.jsdelivr.net/npm/@fontsource/zhi-mang-xing@5.3.0/files/zhi-mang-xing-chinese-simplified-400-normal.woff2',
    'MaShanZheng': 'https://cdn.jsdelivr.net/npm/@fontsource/ma-shan-zheng@5.3.0/files/ma-shan-zheng-chinese-simplified-400-normal.woff2',
    'LongCang': 'https://cdn.jsdelivr.net/npm/@fontsource/long-cang@5.3.0/files/long-cang-chinese-simplified-400-normal.woff2',
}


def collect_chars():
    """从字库 + 姓氏 + 预置名收集需要的字符"""
    import json
    import subprocess

    script = '''
const lib = require('./miniprogram/utils/hanziLib.js');
const set = new Set();
lib.CHARS.forEach(c => set.add(c.ch));
lib.SURNAMES.forEach(s => set.add(s.ch));
['林疏影','苏云谦','顾星河','沈清嘉','牧之','浩然','瑾言','宋琬宁','墨韵','字生字灭','清晏']
  .forEach(n => [...n].forEach(c => set.add(c)));
['字生字灭','艺术签防伪','预览水印','下载去水印','名家成品签','逐笔跟练','之印','收锋']
  .forEach(n => [...n].forEach(c => set.add(c)));
const ascii = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
[...ascii].forEach(c => set.add(c));
['·','「','」','《','》','，','。','、','：','；','（','）','—','…',' ','　'].forEach(c => set.add(c));
console.log([...set].join(''));
'''
    r = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
    return r.stdout.strip()


def main():
    os.makedirs(TMP, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)

    chars = collect_chars()
    charset_file = os.path.join(TMP, 'charset.txt')
    with open(charset_file, 'w', encoding='utf-8', newline='\n') as f:
        f.write(chars)
    print(f'目标字符数: {len(chars)}')

    total = 0
    for name, url in SOURCES.items():
        src = os.path.join(TMP, f'src_{name}.woff2')
        if not os.path.exists(src):
            print(f'下载 {name} ...')
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=120) as r, open(src, 'wb') as f:
                f.write(r.read())
            print(f'  {os.path.getsize(src)/1024:.1f} KB')

        sub = os.path.join(TMP, f'{name}.sub.woff2')
        subset.main([
            src,
            f'--text-file={charset_file}',
            f'--output-file={sub}',
            '--flavor=woff2',
            '--layout-features=',
            '--no-hinting',
            '--desubroutinize',
            '--drop-tables+=DSIG,gasp,prep,fpgm,cvt,hdmx,LTSH,VDMX,PCLT,FFTM',
            '--name-IDs=1,2',
            '--name-languages=0x409',
        ])
        sub_kb = os.path.getsize(sub) / 1024

        # 检查覆盖情况
        font = TTFont(sub)
        covered = set(chr(c) for c in font.getBestCmap().keys())
        missing = [c for c in set(chars) if c not in covered and '\u4e00' <= c <= '\u9fff']
        font.close()

        b64 = base64.b64encode(open(sub, 'rb').read()).decode('ascii')
        dst = os.path.join(OUT, f'{name}.js')
        with open(dst, 'w', encoding='utf-8', newline='\n') as f:
            f.write(f'// 自动生成，勿手改。字体: {name}（SIL OFL 1.1，已子集化）\n')
            f.write(f"module.exports = 'data:font/woff2;base64,{b64}';\n")
        js_kb = os.path.getsize(dst) / 1024
        total += js_kb

        print(f'{name}: 子集 {sub_kb:.1f} KB → base64 {js_kb:.1f} KB | 缺字 {len(missing)} 个')
        if missing:
            print(f'   缺: {"".join(sorted(missing))}')
            print('   ↑ 请把这些字加到 miniprogram/utils/fonts.js 的 FONT_GAP_CHARS')

    print(f'\n合计 {total:.1f} KB')


if __name__ == '__main__':
    main()
