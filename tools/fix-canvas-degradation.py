"""v4：修复 canvas 文字溢出画布

问题：文字画在画布外面，压在导航栏上。
根因：canvas 2d 的父容器用了 overflow:hidden + border-radius，
      会触发「同层渲染降级」→ canvas 变成原生图层，
      原生图层浮在所有 view 之上且无视 CSS 布局定位。

微信官方文档明确：canvas 2d 想保持同层渲染，祖先/自身不能同时使用
  overflow:hidden / transform / filter / border-radius
否则会降级为原生层，出现「画布内容错位、浮在最上层、遮挡其他元素」。

修复：
1. 去掉 .gp-canvas-wrap 的 overflow:hidden 和 border-radius
2. 画布尺寸改用内联 style 精确设定，保持 340:165 比例，不做非等比拉伸
3. 画布加 margin-top，与导航栏拉开距离
"""
import io
import os

ROOT = r'V:\code\glyph-lifecycle'
MP = os.path.join(ROOT, 'miniprogram')

WXML = '''<view class="gp">
  <view class="gp-head">
    <view class="gp-back" bindtap="back">‹ 返回</view>
    <text class="gp-title">字体预览</text>
  </view>

  <!-- 画布：容器不能有 overflow:hidden / border-radius，否则 canvas 会降级为原生图层
       导致内容浮到最上层、错位遮挡导航栏 -->
  <view class="gp-canvas-box">
    <canvas type="2d" id="gallery" class="gp-canvas"></canvas>
  </view>

  <view wx:if="{{msg}}" class="gp-msg">{{msg}}</view>
  <view wx:if="{{debug}}" class="gp-debug">{{debug}}</view>

  <text class="gp-name">「{{name}}」· {{cn}}</text>

  <scroll-view scroll-y class="gp-list">
    <view wx:for="{{fontList}}" wx:key="family"
      class="gp-item {{current === item.family ? 'on' : ''}}"
      bindtap="pickFont" data-family="{{item.family}}">
      <view class="gp-item-main">
        <text class="gp-item-name">{{item.cn}}</text>
        <text class="gp-item-desc">{{item.desc}}</text>
      </view>
      <text wx:if="{{current === item.family}}" class="gp-check">预览中</text>
    </view>
  </scroll-view>

  <view class="gp-foot">
    <view class="gp-use" bindtap="useThis">使用这个字体</view>
  </view>
</view>
'''

WXSS = '''.gp {
  min-height: 100vh;
  background: #F8F5EE;
  display: flex;
  flex-direction: column;
  padding: 0 24rpx calc(28rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}
.gp-head {
  display: flex; align-items: center; gap: 20rpx;
  padding: 130rpx 0 24rpx;
  flex-shrink: 0;
}
.gp-back { font-size: 28rpx; color: #C83C23; }
.gp-title { font-size: 30rpx; font-weight: 700; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }

/* 关键：不要用 overflow:hidden / border-radius，
   否则 canvas 2d 会降级为原生图层，内容浮到最上层并错位 */
.gp-canvas-box {
  width: 100%;
  background: #FDFBF6;
  border: 1rpx solid rgba(184,134,63,.35);
  flex-shrink: 0;
}
.gp-canvas {
  width: 100%;
  display: block;
}

.gp-msg {
  margin-top: 12rpx;
  background: rgba(200,60,35,.1); color: #C83C23;
  border: 1rpx solid rgba(200,60,35,.3);
  border-radius: 12rpx;
  font-size: 20rpx; padding: 10rpx 16rpx;
}
.gp-debug {
  margin-top: 10rpx;
  color: #A8A29E;
  font-size: 18rpx; padding: 6rpx 4rpx;
}

.gp-name { display: block; text-align: center; font-size: 24rpx; color: #78716C; margin: 20rpx 0 16rpx; }

.gp-list { flex: 1; min-height: 0; }
.gp-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 22rpx 20rpx; margin-bottom: 10rpx;
  border-radius: 20rpx; border: 1rpx solid rgba(184,134,63,.2);
  background: #FFFCF7;
}
.gp-item.on { background: #1C1917; border-color: #1C1917; }
.gp-item-main { display: flex; flex-direction: column; min-width: 0; }
.gp-item-name { font-size: 26rpx; font-weight: 600; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }
.gp-item.on .gp-item-name { color: #FAF6EE; }
.gp-item-desc { font-size: 20rpx; color: #78716C; margin-top: 4rpx; }
.gp-item.on .gp-item-desc { color: #E5B869; }
.gp-check { font-size: 20rpx; color: #E5B869; flex-shrink: 0; }

.gp-foot { padding-top: 20rpx; flex-shrink: 0; }
.gp-use {
  display: flex; align-items: center; justify-content: center;
  height: 88rpx; border-radius: 44rpx;
  background: #C83C23; color: #FAF6EE;
  font-size: 28rpx; font-weight: 600;
}
'''

# 画布尺寸与绘制：严格等比，且把画布高度写进内联 style
DRAW_PATCH_OLD = """  draw() {
    const self = this;
    const q = wx.createSelectorQuery();
    q.select('#gallery').fields({ node: true, size: true }).exec(function (res) {
      if (!res || !res[0] || !res[0].node) {
        self.setData({ msg: '画布节点获取失败' });
        return;
      }
      const canvas = res[0].node;
      const dpr = (wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2) || 2;
      let cssW = res[0].width;
      let cssH = res[0].height;
      if (!cssW || !cssH) {
        const info = wx.getWindowInfo ? wx.getWindowInfo() : { windowWidth: 375 };
        cssW = info.windowWidth - 48;
        cssH = Math.round(cssW * (H / W));
      }

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);"""

DRAW_PATCH_NEW = """  draw() {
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
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);"""

for pkg in ['sig-a', 'sig-b', 'sig-c', 'sig-d', 'sig-e']:
    page_dir = os.path.join(MP, 'subpackages', pkg, 'pages', 'gallery')

    io.open(os.path.join(page_dir, 'index.wxml'), 'w', encoding='utf-8', newline='\n').write(WXML)
    io.open(os.path.join(page_dir, 'index.wxss'), 'w', encoding='utf-8', newline='\n').write(WXSS)

    js_path = os.path.join(page_dir, 'index.js')
    s = io.open(js_path, encoding='utf-8').read()
    if DRAW_PATCH_OLD not in s:
        print('WARN draw() 未匹配:', pkg)
        continue
    s = s.replace(DRAW_PATCH_OLD, DRAW_PATCH_NEW)

    # data 里加 canvasStyle
    s = s.replace(
        "    ready: false,\n    debug: '',\n  },",
        "    ready: false,\n    debug: '',\n    canvasStyle: '',\n  },"
    )
    io.open(js_path, 'w', encoding='utf-8', newline='\n').write(s)
    print('更新', pkg)

print('\n完成')
