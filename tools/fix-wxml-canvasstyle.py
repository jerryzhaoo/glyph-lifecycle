import io
import os

ROOT = r'V:\code\glyph-lifecycle'
MP = os.path.join(ROOT, 'miniprogram')

WXML = '''<view class="gp">
  <view class="gp-head">
    <view class="gp-back" bindtap="back">‹ 返回</view>
    <text class="gp-title">字体预览</text>
  </view>

  <!-- 画布：容器不能有 overflow:hidden / border-radius，
       否则 canvas 2d 会降级为原生图层，内容浮到最上层并错位遮挡导航栏 -->
  <view class="gp-canvas-box">
    <canvas type="2d" id="gallery" class="gp-canvas" style="{{canvasStyle}}"></canvas>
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

for pkg in ['sig-a', 'sig-b', 'sig-c', 'sig-d', 'sig-e']:
    p = os.path.join(MP, 'subpackages', pkg, 'pages', 'gallery', 'index.wxml')
    io.open(p, 'w', encoding='utf-8', newline='\n').write(WXML)
    print('更新 wxml:', pkg)

print('\n完成')
