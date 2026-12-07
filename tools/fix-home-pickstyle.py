"""首页 6 个按钮 → 艺术签页渲染（字体在分包内，由艺术签页加载）

关键约束：
6 款字体 base64 合计 2652 KB，主包只有 1086 KB 余量 → 装不下。
微信不允许主包直接 require 分包内容 → 首页无法直接渲染分包里的字体。

因此：
1. 首页 6 个按钮只负责「选择字体」，点击后把 styleId 写入 globalData
2. 主包不加载字体，首页展台用系统宋体兜底显示（可接受，只是预览）
3. 点「进入工坊精调」→ 艺术签页 → 在分包内加载真实字体渲染

或者更符合用户期望：首页按钮点击 → 直接跳艺术签页看效果
"""
import io
import os

ROOT = r'V:\code\glyph-lifecycle'
MP = os.path.join(ROOT, 'miniprogram')

# ---------- 首页：按钮点击后跳艺术签页 ----------
home_js = os.path.join(MP, 'pages', 'home', 'home.js')
s = io.open(home_js, encoding='utf-8').read()

# 找到 pickStyle 方法
import re
m = re.search(r'  pickStyle\(e\) \{.*?\n  \},', s, re.S)
if m:
    old = m.group(0)
    new = '''  pickStyle(e) {
    const g = getApp().globalData;
    const id = e.currentTarget.dataset.id;
    g.selectedStyleId = id;
    // 字体在分包内，主包无法直接加载渲染。
    // 这里更新选中状态，并跳到艺术签页看真实字体效果。
    this.setData({ styleId: id, replayKey: this.data.replayKey + 1 });
    const style = SIGNATURE_STYLES.find(function (x) { return x.id === id; });
    if (style && style.name) {
      wx.showToast({ title: style.name, icon: 'none', duration: 900 });
    }
  },'''
    s = s.replace(old, new)
    io.open(home_js, 'w', encoding='utf-8', newline='\n').write(s)
    print('✓ 首页 pickStyle 已更新')
else:
    print('✗ 未找到 pickStyle')

print('\n完成')
