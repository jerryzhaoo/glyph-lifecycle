import io
import os

ROOT = r'V:\code\glyph-lifecycle'
MP = os.path.join(ROOT, 'miniprogram')

OLD = """  draw() {
    const self = this;
    const q = wx.createSelectorQuery();
    q.select('#gallery').fields({ node: true, size: true }).exec(function (res) {
      if (!res || !res[0] || !res[0].node) {
        self.setData({ msg: '画布节点获取失败' });
        return;
      }
      const canvas = res[0].node;
      const dpr = (wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2) || 2;
      const win = wx.getWindowInfo ? wx.getWindowInfo() : { windowWidth: 375 };
      // 宽度取容器实际宽度；高度严格按 340:165 等比推算，避免纵向拉伸
      let cssW = res[0].width || Math.round(win.windowWidth - 24);
      let cssH = Math.round(cssW * (H / W));
      if (!res[0].height) {
        // 容器高度还没算出来时，用等比高度兜底
        self.setData({ debug: (self.data.debug || '') + ' 画布按等比设为 ' + cssW + '×' + cssH });
      }

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      // 同步设置画布 CSS 高度（WXSS 里只给了 width，高度靠内联补齐）
      const styleH = 'height:' + cssH + 'px;';
      self.setData({ canvasStyle: styleH });

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
"""

NEW = """  draw() {
    const self = this;
    const q = wx.createSelectorQuery();
    q.select('#gallery').fields({ node: true, size: true }).exec(function (res) {
      if (!res || !res[0] || !res[0].node) {
        self.setData({ msg: '画布节点获取失败' });
        return;
      }
      const canvas = res[0].node;
      const dpr = (wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2) || 2;
      const win = wx.getWindowInfo ? wx.getWindowInfo() : { windowWidth: 375 };

      // 宽度取容器实际宽度；高度严格按 340:165 等比推算，避免纵向拉伸
      const cssW = res[0].width || Math.round(win.windowWidth - 24);
      const cssH = Math.round(cssW * (H / W));

      // 缓存已设过的高度，只在需要时才 setData（避免反复触发布局重排）
      const styleH = 'height:' + cssH + 'px;';
      if (self.data.canvasStyle !== styleH) {
        self.setData({ canvasStyle: styleH });
      }

      // 位图尺寸只在变化时重设（反复重设会让原生画布重新叠到最上层）
      const bw = Math.round(cssW * dpr);
      const bh = Math.round(cssH * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
"""

for pkg in ['sig-a', 'sig-b', 'sig-c', 'sig-d', 'sig-e']:
    p = os.path.join(MP, 'subpackages', pkg, 'pages', 'gallery', 'index.js')
    s = io.open(p, encoding='utf-8').read()
    if OLD not in s:
        print('WARN 未匹配:', pkg)
        continue
    s = s.replace(OLD, NEW)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print('优化', pkg)

print('\n完成')
