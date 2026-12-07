"""为最终 6 款字体生成分包页面、目录页、字体索引，并更新 app.json / signatureStyles"""
import io
import os

ROOT = r'V:\code\glyph-lifecycle'
MP = os.path.join(ROOT, 'miniprogram')

PACKAGES = {
    'sig-a': [
        ('YSFoXi', '演示佛系体', '古拙·禅意'),
        ('YSYouRan', '演示悠然小楷', '小楷·清雅闲适'),
    ],
    'sig-b': [
        ('YSXiaXing', '演示夏行楷', '行楷·灵动'),
        ('HLZhuoShu', '鸿雷拙书简体', '古拙手写'),
    ],
    'sig-c': [
        ('ZhiMangXing', '芝麻行', '行书·流畅潇洒'),
        ('LiuJianMaoCao', '柳尖毛草', '毛草·连笔签名'),
    ],
}

# ---------- 1. 分包预览页 ----------
PAGE_JS_TMPL = '''// 字体预览页（纯 WXML 渲染，不依赖 canvas）
const FONTS = require('../../fonts/index.js');

const FONT_LIST = __FONT_LIST__;
const CN = {};
FONT_LIST.forEach(function (f) { CN[f.family] = f.cn; });

const fs = wx.getFileSystemManager();
const DIR = wx.env.USER_DATA_PATH;

// base64 → ArrayBuffer
function b64ToBuffer(b64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const map = {};
  for (let i = 0; i < chars.length; i++) map[chars[i]] = i;

  const comma = b64.indexOf(',');
  const pure = comma >= 0 ? b64.slice(comma + 1) : b64;
  const len = pure.length;
  let pad = 0;
  if (pure[len - 1] === '=') pad++;
  if (pure[len - 2] === '=') pad++;
  const outLen = Math.floor((len * 3) / 4) - pad;
  const buf = new ArrayBuffer(outLen);
  const view = new Uint8Array(buf);

  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const c0 = map[pure[i]] || 0;
    const c1 = map[pure[i + 1]] || 0;
    const c2 = map[pure[i + 2]] || 0;
    const c3 = map[pure[i + 3]] || 0;
    const n = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    if (p < outLen) view[p++] = (n >> 16) & 0xff;
    if (p < outLen) view[p++] = (n >> 8) & 0xff;
    if (p < outLen) view[p++] = n & 0xff;
  }
  return buf;
}

Page({
  data: {
    fontList: FONT_LIST,
    current: '',
    cn: '',
    name: '林疏影',
    chars: [],
    fontReady: false,
    status: '',
    errMsg: '',
    loadedFamilies: {},
    previewStyle: "font-family: 'Songti SC', serif;",
  },

  onLoad(query) {
    let name = '林疏影';
    if (query && query.name) {
      try {
        name = decodeURIComponent(query.name) || '林疏影';
      } catch (e) {
        name = query.name;
      }
    }
    const family = (query && query.font) || FONT_LIST[0].family;
    this.setData({
      current: family,
      cn: CN[family] || family,
      name: name,
      chars: Array.from(name),
    });
  },

  onReady() {
    this.apply(this.data.current);
  },

  pickFont(e) {
    const family = e.currentTarget.dataset.family;
    if (family === this.data.current && this.data.fontReady) return;
    this.setData({
      current: family,
      cn: CN[family] || family,
      fontReady: false,
      errMsg: '',
      status: '正在加载…',
      previewStyle: this.buildStyle(family, false),
    });
    this.apply(family);
  },

  buildStyle(family, ready) {
    if (ready) {
      return "font-family: '" + family + "', 'Songti SC', 'STSong', serif;";
    }
    return "font-family: 'Songti SC', 'STSong', serif;";
  },

  apply(family) {
    const data = FONTS[family];
    if (!data) {
      this.setData({ errMsg: '字体数据缺失：' + family, status: '' });
      return;
    }

    if (this.data.loadedFamilies[family]) {
      this.setData({
        fontReady: true,
        status: '字体已就绪',
        errMsg: '',
        previewStyle: this.buildStyle(family, true),
      });
      return;
    }

    const kb = Math.round(data.length / 1024);
    this.setData({ status: '处理中（' + kb + 'KB）…' });

    const path = DIR + '/' + family + '.woff2';
    try {
      const buf = b64ToBuffer(data);
      fs.writeFileSync(path, buf, 'binary');
      this.setData({ status: '已写入 ' + Math.round(buf.byteLength / 1024) + 'KB，注册中…' });
      this.register(family, 'url("' + path + '")', data, kb);
    } catch (e) {
      this.setData({ errMsg: '写文件失败：' + (e && e.message ? e.message : '') });
      this.register(family, 'url("' + data + '")', data, kb);
    }
  },

  register(family, source, data, kb) {
    const self = this;
    wx.loadFontFace({
      global: true,
      scopes: ['webview', 'native'],
      family: family,
      source: source,
      success: function () {
        const loaded = self.data.loadedFamilies;
        loaded[family] = true;
        self.setData({
          fontReady: true,
          loadedFamilies: loaded,
          status: '加载成功（' + kb + 'KB）',
          errMsg: '',
          previewStyle: self.buildStyle(family, true),
        });
      },
      fail: function (err) {
        const em = (err && err.errMsg) ? err.errMsg : '未知错误';
        if (source.indexOf('data:') < 0 && source.indexOf('.woff2') >= 0) {
          self.setData({ status: '本地文件失败，改用 Data URL…' });
          self.register(family, 'url("' + data + '")', data, kb);
          return;
        }
        self.setData({
          fontReady: false,
          errMsg: '字体注册失败：' + em,
          status: '当前用系统宋体显示',
          previewStyle: self.buildStyle(family, false),
        });
      },
    });
  },

  useThis() {
    const app = getApp();
    if (app && app.globalData) app.globalData.selectedFontFamily = this.data.current;
    wx.navigateBack({ delta: 2 });
  },

  back() {
    wx.navigateBack();
  },
});
'''

PAGE_WXML = '''<view class="gp">
  <view class="gp-head">
    <view class="gp-back" bindtap="back">‹ 返回</view>
    <text class="gp-title">字体预览</text>
  </view>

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

PAGE_WXSS = '''.gp {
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

.gp-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 300rpx;
  padding: 30rpx 20rpx;
  background: #FDFBF6;
  border: 1rpx solid rgba(184,134,63,.35);
  border-radius: 20rpx;
  box-sizing: border-box;
}
.gp-char {
  font-size: 150rpx;
  line-height: 1.05;
  color: #191716;
  margin: 0 4rpx;
}

.gp-bar {
  display: flex; flex-direction: column; gap: 6rpx;
  padding: 14rpx 4rpx;
  min-height: 44rpx;
}
.gp-status { font-size: 20rpx; color: #A8A29E; }
.gp-err { font-size: 20rpx; color: #C83C23; }

.gp-name { display: block; text-align: center; font-size: 24rpx; color: #78716C; margin-bottom: 16rpx; }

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

for pkg, fonts in PACKAGES.items():
    page_dir = os.path.join(MP, 'subpackages', pkg, 'pages', 'gallery')
    os.makedirs(page_dir, exist_ok=True)

    fl = '[\n' + ',\n'.join(
        "  { family: '%s', cn: '%s', desc: '%s' }" % (f, cn, d) for f, cn, d in fonts
    ) + '\n]'

    io.open(os.path.join(page_dir, 'index.js'), 'w', encoding='utf-8', newline='\n').write(
        PAGE_JS_TMPL.replace('__FONT_LIST__', fl))
    io.open(os.path.join(page_dir, 'index.wxml'), 'w', encoding='utf-8', newline='\n').write(PAGE_WXML)
    io.open(os.path.join(page_dir, 'index.wxss'), 'w', encoding='utf-8', newline='\n').write(PAGE_WXSS)
    io.open(os.path.join(page_dir, 'index.json'), 'w', encoding='utf-8', newline='\n').write(
        '{\n  "usingComponents": {},\n  "navigationStyle": "custom"\n}\n')

    # 字体入口
    entry = ['// ' + pkg + ' 字体入口（静态 require 让编译器收录字体文件）', 'const FONTS = {']
    for f, cn, d in fonts:
        entry.append("  %s: require('./%s.js')," % (f, f))
    entry.append('};')
    entry.append('module.exports = FONTS;')
    entry.append('')
    io.open(os.path.join(MP, 'subpackages', pkg, 'fonts', 'index.js'), 'w',
            encoding='utf-8', newline='\n').write('\n'.join(entry))
    print('%s: %d 款' % (pkg, len(fonts)))

# ---------- 2. 字体索引（主包目录页用） ----------
import json
idx = []
for pkg, fonts in PACKAGES.items():
    for f, cn, d in fonts:
        idx.append({'family': f, 'cn': cn, 'desc': d, 'pkg': pkg})

js = '// 艺术签字体索引（自动生成）\n'
js += '// 保留 6 款：演示佛系体、演示悠然小楷、演示夏行楷、鸿雷拙书简体、芝麻行、柳尖毛草\n'
js += 'module.exports = ' + json.dumps(idx, ensure_ascii=False, indent=2) + ';\n'
io.open(os.path.join(MP, 'utils', 'fontIndex.js'), 'w', encoding='utf-8', newline='\n').write(js)
print('\nfontIndex.js: %d 款' % len(idx))

# ---------- 3. app.json ----------
app = {
    'pages': [
        'pages/home/home',
        'pages/naming/naming',
        'pages/signature/signature',
        'pages/collection/collection',
        'pages/font-gallery/index',
    ],
    'window': {
        'navigationBarBackgroundColor': '#F8F5EE',
        'navigationBarTextStyle': 'black',
        'navigationBarTitleText': '字生字灭',
        'navigationStyle': 'custom',
        'backgroundColor': '#F8F5EE',
    },
    'tabBar': {
        'custom': True,
        'color': '#78716C',
        'selectedColor': '#C83C23',
        'backgroundColor': '#FFFCF7',
        'borderStyle': 'white',
        'list': [
            {'pagePath': 'pages/home/home', 'text': '寻名台'},
            {'pagePath': 'pages/naming/naming', 'text': '智能起名'},
            {'pagePath': 'pages/signature/signature', 'text': '艺术签'},
            {'pagePath': 'pages/collection/collection', 'text': '雅集名册'},
        ],
    },
    'subPackages': [
        {'root': 'subpackages/sig-a', 'name': 'sig-a', 'pages': ['pages/gallery/index']},
        {'root': 'subpackages/sig-b', 'name': 'sig-b', 'pages': ['pages/gallery/index']},
        {'root': 'subpackages/sig-c', 'name': 'sig-c', 'pages': ['pages/gallery/index']},
    ],
    'sitemapLocation': 'sitemap.json',
    'lazyCodeLoading': 'requiredComponents',
}
io.open(os.path.join(MP, 'app.json'), 'w', encoding='utf-8', newline='\n').write(
    json.dumps(app, ensure_ascii=False, indent=2) + '\n')
print('app.json: 3 个分包')

print('\n完成')
