# MEMORY

## 项目约定（glyph-lifecycle / 字生字灭）
- `src/App.tsx` + `src/index.css` 是原版权威设计源；`miniprogram/` 是微信小程序实现，用户要求四页严格 1:1 复刻（含字体、边距、字号、图标、配色）。拿不准排版时先查原版对应 JSX 的 Tailwind 类，不要自行改结构。
- 用户说的「一排 / 一行」通常指**左右并排**，不是上下堆叠；调整布局时不要为了容纳内容而把原本并排的组拆成多排，也不要轻易删元素或改文案凑宽度，优先压缩间距/padding。
- 艺术签页「快捷试名」四个名字必须单行不换行，前两个「林疏影」「苏云谦」默认解锁免广告（后两个保留锁定）。
- 微信开发者工具会把小程序 JS 里的 `async/await` 转成 require('@babel/runtime/helpers/regeneratorRuntime') 而项目没有该包，代码必须用纯 Promise（.then 链 / 递归 attempt）。
- `canvas type="2d"` 是原生组件，层级永远高于普通 view，`z-index` 无效；弹窗打开需 `wx:if` 销毁 canvas，恢复时用 `wx.nextTick` 重新 init。
- `wx.loadFontFace` 字体族名不能带空格（用 ZhiMangXing/LongCang/MaShanZheng 等别名），真机只接受 HTTPS 网络字体地址；上线需配置 jsdelivr/fastly/unpkg/raw.githubusercontent 合法域名。
- 艺术签「运笔私教」暂隐藏但代码保留，`signature.js` 的 `showTutorialDeck` 改为 `true` 即恢复（后续做 VIP 付费）。
