"""为每个字体分包添加占位页面（微信要求分包必须声明 pages，不能为空数组）"""
import os

ROOT = r'V:\code\glyph-lifecycle'
SUBPKG = os.path.join(ROOT, 'miniprogram', 'subpackages')

PAGE_JS = '''// 字体分包占位页（本分包只放字体资源，不含业务页面）
// 微信要求分包必须声明 pages，此页面仅用于满足结构合法，不会被访问
Page({
  data: {},
});
'''

PAGE_JSON = '''{
  "usingComponents": {}
}
'''

PAGE_WXML = '<view></view>\n'

for pkg_dir in sorted(os.listdir(SUBPKG)):
    pkg_path = os.path.join(SUBPKG, pkg_dir)
    if not os.path.isdir(pkg_path) or not pkg_dir.startswith('sig-'):
        continue
    page_dir = os.path.join(pkg_path, 'pages', 'placeholder')
    os.makedirs(page_dir, exist_ok=True)
    with open(os.path.join(page_dir, 'index.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(PAGE_JS)
    with open(os.path.join(page_dir, 'index.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(PAGE_JSON)
    with open(os.path.join(page_dir, 'index.wxml'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(PAGE_WXML)
    print(f'{pkg_dir}: 已添加占位页 pages/placeholder/index')

print('\n完成')
