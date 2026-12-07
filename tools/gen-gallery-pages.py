"""为每个字体分包生成「字体预览页」

关键点：
1. 分包必须用 entry 字段指定入口，入口文件静态 require 全部字体 →
   这样字体文件才会被微信编译器收录
2. 预览页在分包内部，可直接 require 本包字体，不存在跨包加载问题
3. 主包点击字体 → wx.navigateTo 到对应分包页 → 页内渲染 → 选中后返回
"""
import json
import os

ROOT = r'V:\code\glyph-lifecycle'
SUBPKG = os.path.join(ROOT, 'miniprogram', 'subpackages')

# 每个分包包含的字体（family → 中文名 → 描述）
PACKAGES = {
    'sig-a': [
        ('FotoBangShu', '仓耳周珂正大榜书', '榜书·粗壮有锋芒'),
        ('YSFoXi', '演示佛系体', '古拙·禅意'),
    ],
    'sig-b': [
        ('HLXingShu', '鸿雷行书简体', '行书·流畅潇洒'),
        ('YSQiuHong', '演示秋鸿楷', '楷书·疏朗'),
        ('YSYouRan', '演示悠然小楷', '小楷·清雅闲适'),
    ],
    'sig-c': [
        ('XinHuo', '中华薪火体', '厚重有力'),
        ('YSChunFeng', '演示春风楷', '楷书·温润'),
        ('YSXiaXing', '演示夏行楷', '行楷·灵动'),
    ],
    'sig-d': [
        ('AliDaoLi', '阿里妈妈刀隶体', '隶书·刀刻感'),
        ('HLZhuoShu', '鸿雷拙书简体', '古拙手写'),
        ('JiangXiZhuo', '江西拙楷', '楷书·古拙'),
        ('ShouShu', '手书体', '手写·随意自然'),
        ('YFFeiYun', '云峰飞云体', '飞白·狂放'),
    ],
    'sig-e': [
        ('AliDongFang', '阿里妈妈东方大楷', '大楷·端庄厚重'),
        ('FeiHuaSong', '飞花宋体', '宋体·清丽'),
        ('HouZunSong', '猴尊宋体', '宋体·骨力'),
        ('MuYao', '沐瑶软笔手写体', '软笔·圆润可爱'),
        ('SanJiXing', '三极行楷简体粗', '行楷·厚重凌厉'),
        ('YFHanChan', '云峰寒蝉体', '清瘦有锋'),
    ],
}

# ---------- 1. 字体入口文件（让编译器收录字体） ----------
for pkg, fonts in PACKAGES.items():
    lines = [
        '// ' + pkg + ' 分包字体入口',
        '// 通过静态 require 让微信编译器收录字体文件（否则会被当成未使用的文件丢弃）',
        '// app.json 的 subPackages[].entry 指向本文件，分包注入时自动执行',
        'const FONTS = {',
    ]
    for family, cn, desc in fonts:
        lines.append(f"  {family}: require('./{family}.js'),")
    lines.append('};')
    lines.append('')
    lines.append('// 注册到全局，主包渲染时从这里读取字体数据')
    lines.append('const app = getApp();')
    lines.append('if (app && app.globalData) {')
    lines.append("  app.globalData.__sigFonts = Object.assign(app.globalData.__sigFonts || {}, FONTS);")
    lines.append('}')
    lines.append('')
    lines.append('module.exports = FONTS;')
    lines.append('')

    dst = os.path.join(SUBPKG, pkg, 'fonts', 'index.js')
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines))
    print(f'{pkg}: fonts/index.js（{len(fonts)} 款字体）')

# ---------- 2. 分包内的字体预览页 ----------
PAGE_JS_TMPL = '''// 字体预览页（分包内，可直接 require 本包字体）
const FONTS = require('../../fonts/index.js');
const { STYLES } = require('../../../utils/signatureStyles');
const { renderSignature } = require('../../../utils/signatureStylesRenderer');
const { fontByFamily } = require('../../../utils/fontLoader');
const { iconsFor } = require('../../../utils/icons');

const IC = {
  red: iconsFor('#C83C23'), ink: iconsFor('#191716'), mute: iconsFor('#78716C'),
  gold: iconsFor('#B8863B'), cream: iconsFor('#FAF6EE'),
};

// 本包字体清单
const FONT_LIST = __FONT_LIST__;

Page({
  data: {
    ic: IC,
    fontList: FONT_LIST,
    current: '',
    name: '林疏影',
    styleId: 'yibi',
    ready: false,
    msg: '正在加载字体…',
  },

  onLoad(query) {
    const family = (query && query.family) || FONT_LIST[0].family;
    const name = (query && query.name) || '林疏影';
    this.setData({ current: family, name: name });
  },

  onReady() {
    // 页面渲染完成后 canvas 才能取到节点
    const self = this;
    setTimeout(function () {
      self.doRender();
    }, 100);
  },

  pickFont(e) {
    const family = e.currentTarget.dataset.family;
    this.setData({ current: family });
    this.doRender();
  },

  doRender() {
    const self = this;
    const family = this.data.current;
    const data = FONTS[family];
    if (!data) {
      this.setData({ msg: '字体数据缺失：' + family });
      return;
    }

    wx.loadFontFace({
      global: false,
      scopes: ['webview', 'native'],
      family: family,
      source: 'url("' + data + '")',
      success: function () {
        self.setData({ msg: '' });
        self.draw();
      },
      fail: function (err) {
        self.setData({ msg: '字体加载失败：' + JSON.stringify(err) });
      },
    });
  },

  draw() {
    const self = this;
    const query = wx.createSelectorQuery();
    query.select('#gallery').fields({ node: true, size: true }).exec(function (res) {
      if (!res || !res[0] || !res[0].node) return;
      const canvas = res[0].node;
      const dpr = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2;
      canvas.width = res[0].width * dpr;
      canvas.height = res[0].height * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      const W = 340;
      const H = 165;
      const sx = res[0].width / W;
      const sy = res[0].height / H;

      ctx.save();
      ctx.scale(sx, sy);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#F8F5EE';
      ctx.fillRect(0, 0, W, H);

      const chars = Array.from(self.data.name || '林疏影');
      try {
        renderSignature(ctx, chars, {}, {
          styleId: self.data.styleId,
          ink: '#191716',
          thickness: 2,
          fontOverride: self.data.current,
        });
      } catch (e) {
        // 兜底：直接逐字画
        ctx.fillStyle = '#191716';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const size = Math.min((W - 40) / chars.length, H * 0.6);
        ctx.font = fontByFamily(Math.round(size), self.data.current);
        for (let i = 0; i < chars.length; i++) {
          ctx.fillText(chars[i], 20 + (W - 40) * ((i + 0.5) / chars.length), H / 2);
        }
      }
      ctx.restore();
      self.setData({ ready: true });
    });
  },

  // 选中当前字体，回传给上一页
  useThis() {
    const app = getApp();
    if (app && app.globalData) app.globalData.selectedFontFamily = this.data.current;
    wx.navigateBack();
  },

  back() {
    wx.navigateBack();
  },
});
'''

PAGE_WXML_TMPL = '''<view class="gp">
  <view class="gp-head">
    <view class="gp-back" bindtap="back">‹ 返回</view>
    <text class="gp-title">字体预览</text>
  </view>

  <!-- 预览画布 -->
  <view class="gp-canvas-wrap">
    <canvas type="2d" id="gallery" class="gp-canvas"></canvas>
    <view wx:if="{{msg}}" class="gp-msg">{{msg}}</view>
  </view>

  <text class="gp-name">「{{name}}」</text>

  <!-- 字体列表 -->
  <scroll-view scroll-y class="gp-list">
    <view wx:for="{{fontList}}" wx:key="family"
      class="gp-item {{current === item.family ? 'on' : ''}}"
      bindtap="pickFont" data-family="{{item.family}}">
      <view class="gp-item-main">
        <text class="gp-item-name">{{item.cn}}</text>
        <text class="gp-item-desc">{{item.desc}}</text>
      </view>
      <text wx:if="{{current === item.family}}" class="gp-check">✓ 预览中</text>
    </view>
  </scroll-view>

  <view class="gp-foot">
    <view class="gp-use" bindtap="useThis">使用这个字体</view>
  </view>
</view>
'''

PAGE_WXSS = '''.gp {
  min-height: 100vh;
  background: #F8F5EE;
  display: flex;
  flex-direction: column;
  padding: 20rpx 24rpx 40rpx;
  box-sizing: border-box;
}
.gp-head {
  display: flex; align-items: center; gap: 20rpx;
  padding: 16rpx 0 20rpx;
}
.gp-back { font-size: 28rpx; color: #C83C23; }
.gp-title { font-size: 30rpx; font-weight: 700; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }

.gp-canvas-wrap {
  position: relative;
  width: 100%;
  height: 460rpx;
  border-radius: 24rpx;
  overflow: hidden;
  border: 1rpx solid rgba(184,134,63,.3);
  background: #F8F5EE;
}
.gp-canvas { width: 100%; height: 100%; }
.gp-msg {
  position: absolute; left: 0; right: 0; bottom: 0;
  background: rgba(28,25,23,.8); color: #FAF6EE;
  font-size: 20rpx; padding: 10rpx 16rpx;
}
.gp-name { display: block; text-align: center; font-size: 24rpx; color: #78716C; margin: 16rpx 0; }

.gp-list { flex: 1; min-height: 0; }
.gp-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 22rpx 20rpx; margin-bottom: 10rpx;
  border-radius: 20rpx; border: 1rpx solid rgba(184,134,63,.2);
  background: #FFFCF7;
}
.gp-item.on { background: #1C1917; border-color: #1C1917; }
.gp-item-main { display: flex; flex-direction: column; }
.gp-item-name { font-size: 26rpx; font-weight: 600; color: #1C1917; font-family: 'NotoSerifSC', 'Songti SC', serif; }
.gp-item.on .gp-item-name { color: #FAF6EE; }
.gp-item-desc { font-size: 20rpx; color: #78716C; margin-top: 4rpx; }
.gp-item.on .gp-item-desc { color: #E5B869; }
.gp-check { font-size: 20rpx; color: #E5B869; }

.gp-foot { padding-top: 20rpx; }
.gp-use {
  display: flex; align-items: center; justify-content: center;
  height: 88rpx; border-radius: 44rpx;
  background: #C83C23; color: #FAF6EE;
  font-size: 28rpx; font-weight: 600;
}
'''

PAGE_JSON = '''{
  "usingComponents": {},
  "navigationStyle": "custom"
}
'''

for pkg, fonts in PACKAGES.items():
    # 删除旧占位页
    old = os.path.join(SUBPKG, pkg, 'pages', 'placeholder')
    if os.path.isdir(old):
        import shutil
        shutil.rmtree(old)

    page_dir = os.path.join(SUBPKG, pkg, 'pages', 'gallery')
    os.makedirs(page_dir, exist_ok=True)

    font_list_js = '[\n' + ',\n'.join(
        f"  {{ family: '{f}', cn: '{cn}', desc: '{desc}' }}" for f, cn, desc in fonts
    ) + '\n]'

    with open(os.path.join(page_dir, 'index.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(PAGE_JS_TMPL.replace('__FONT_LIST__', font_list_js))
    with open(os.path.join(page_dir, 'index.wxml'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(PAGE_WXML_TMPL)
    with open(os.path.join(page_dir, 'index.wxss'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(PAGE_WXSS)
    with open(os.path.join(page_dir, 'index.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(PAGE_JSON)

    print(f'{pkg}: pages/gallery/index（{len(fonts)} 款）')

print('\n完成')
