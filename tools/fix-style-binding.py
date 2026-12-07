import io
import os

ROOT = r'V:\code\glyph-lifecycle'
MP = os.path.join(ROOT, 'miniprogram')

# WXML：style 改用数据绑定的完整 fontFamily 字符串（WXML 里三元表达式在 style 中不可靠）
WXML = '''<view class="gp">
  <view class="gp-head">
    <view class="gp-back" bindtap="back">‹ 返回</view>
    <text class="gp-title">字体预览</text>
  </view>

  <!-- 预览区：用 font-family 直接渲染，不依赖 canvas -->
  <view class="gp-preview" style="{{previewStyle}}">
    <text class="gp-char" wx:for="{{chars}}" wx:key="index">{{item}}</text>
  </view>

  <view class="gp-bar">
    <text wx:if="{{status}}" class="gp-status">{{status}}</text>
    <text wx:if="{{errMsg}}" class="gp-err">{{errMsg}}</text>
  </view>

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
    page_dir = os.path.join(MP, 'subpackages', pkg, 'pages', 'gallery')

    io.open(os.path.join(page_dir, 'index.wxml'), 'w', encoding='utf-8', newline='\n').write(WXML)

    jp = os.path.join(page_dir, 'index.js')
    s = io.open(jp, encoding='utf-8').read()

    # 1. data 增加 previewStyle
    s = s.replace(
        "    status: '',\n    errMsg: '',\n    loadedFamilies: {},",
        "    status: '',\n    errMsg: '',\n    loadedFamilies: {},\n    // 预览区内联字体样式（WXML 的 style 里不放三元表达式）\n    previewStyle: \"font-family: 'Songti SC', serif;\","
    )

    # 2. 新增 buildStyle 方法
    s = s.replace(
        "  // 加载并注册字体，成功后 WXML 立刻用新字体族渲染\n  apply(family) {",
        "  // 生成预览区字体样式：字体就绪时用真实字体族，否则回退宋体\n  buildStyle(family, ready) {\n"
        "    if (ready) {\n"
        "      return \"font-family: '\" + family + \"', 'Songti SC', 'STSong', serif;\";\n"
        "    }\n"
        "    return \"font-family: 'Songti SC', 'STSong', serif;\";\n"
        "  },\n\n"
        "  // 加载并注册字体，成功后 WXML 立刻用新字体族渲染\n  apply(family) {"
    )

    # 3. loadedFamilies 命中时更新样式
    s = s.replace(
        "    if (this.data.loadedFamilies[family]) {\n      this.setData({ fontReady: true, status: '字体已就绪', errMsg: '' });\n      return;\n    }",
        "    if (this.data.loadedFamilies[family]) {\n"
        "      this.setData({\n"
        "        fontReady: true,\n"
        "        status: '字体已就绪',\n"
        "        errMsg: '',\n"
        "        previewStyle: this.buildStyle(family, true),\n"
        "      });\n"
        "      return;\n"
        "    }"
    )

    # 4. 注册成功时更新样式
    s = s.replace(
        "        self.setData({\n          fontReady: true,\n          loadedFamilies: loaded,\n          status: '加载成功（' + kb + 'KB）',\n          errMsg: '',\n        });",
        "        self.setData({\n"
        "          fontReady: true,\n"
        "          loadedFamilies: loaded,\n"
        "          status: '加载成功（' + kb + 'KB）',\n"
        "          errMsg: '',\n"
        "          previewStyle: self.buildStyle(family, true),\n"
        "        });"
    )

    # 5. 失败时回退宋体
    s = s.replace(
        "        self.setData({\n          fontReady: false,\n          errMsg: '字体注册失败：' + em,\n          status: '当前用系统宋体显示',\n        });",
        "        self.setData({\n"
        "          fontReady: false,\n"
        "          errMsg: '字体注册失败：' + em,\n"
        "          status: '当前用系统宋体显示',\n"
        "          previewStyle: self.buildStyle(family, false),\n"
        "        });"
    )

    # 6. 切换字体时先回退宋体样式
    s = s.replace(
        "    this.setData({\n      current: family,\n      cn: CN[family] || family,\n      fontReady: false,\n      errMsg: '',\n      status: '正在加载…',\n    });",
        "    this.setData({\n"
        "      current: family,\n"
        "      cn: CN[family] || family,\n"
        "      fontReady: false,\n"
        "      errMsg: '',\n"
        "      status: '正在加载…',\n"
        "      previewStyle: this.buildStyle(family, false),\n"
        "    });"
    )

    io.open(jp, 'w', encoding='utf-8', newline='\n').write(s)
    print('更新', pkg)

print('\n完成')
