# 2026-11-20（续）

## 艺术签彻底重做：从「书法字体排版」到「签名字体 + 签名式几何」

### 问题定位（关键突破）
用户提供了 yishuzi.com（艺术字网）的截图和链接。该站下拉框暴露真相：
**63 种「艺术字体」全是字体，不是算法** —
一笔艺术签/连笔商务签/云霄体/御守锦书/漫画体/毛泽东字体/Signature…
它的宣传语「极品连笔艺术字签名转换器」实际就是换字体。

之前失败的根本原因：用 ZhiMangXing/MaShanZheng/LongCang 这些**书法字体**
（为书法作品设计，字字独立等宽）去做艺术签，并排后只是「书法字排版」。

同时也验证了：medians（笔顺中线/骨架）画不出书法字形，
三种笔刷测试（等宽细线/可变宽毛笔/粗圆笔刷）最粗也只成黑块，这条路已废弃。

### 字体选型（实测 10 款免费可商用字体）
用「李易峰」逐个渲染对比，柳建毛草（LiuJianMaoCao）最接近参考图：
- 字形自带连笔与甩尾结构
- SIL OFL 1.1，免费可商用，Google Fonts 收录
- 项目字库 584 汉字覆盖 99.1%（仅缺 晞玥玦珺萏镕 5 个生僻字，与之前一致）
- 子集化后 woff2 197KB → base64 263KB

候选实测记录（tools/test-candidates.py）：
柳建毛草 > 钟齐志莽行书 > 龙藏体 > 马善政楷书 > 站酷小薇 > 思源宋体
（其余为黑体/圆体，完全不像签名）

### 签名式几何排版（这是第二个关键）
签名与写字的差别不只在字体，更在排版几何：
1. 横拉纵压 scaleX 1.3~1.7 / scaleY 0.74~0.86
2. 整体倾斜 -12° ~ -26°
3. 负字距 -0.16 ~ -0.46（字字紧咬成一体）
4. 逐字上升 rise 0.02~0.13（上扬走势）
5. 甩尾：从末字右缘延伸的上扬长横，起笔粗收笔尖

实现：`ctx.transform(a, 0, skew, d, 0, 0)` 做非等比缩放+斜切
（微信 Canvas 2D 接口「与 Web 一致」，支持完整 6 参数矩阵）

新增文件：
- `utils/signatureStyles.js`        8 流派签名参数
- `utils/signatureStylesRenderer.js` 渲染器（含甩尾绘制）
删除：signatureRenderer/signatureRecipes/signatureDecoration/cursiveEngine（旧连笔方案，30KB）

### 白屏事故与根因（重要教训）
现象：首页「名家笔意展台」画布整块空白，控制台报
  `module '@babel/runtime/helpers/arrayWithHoles.js' is not defined`
  `Component is not found in path "components/sig-canvas/index"`

根因：`sig-canvas/index.js` 的 `buildStrokeLines()` 里有两处**数组解构参数**：
  `m.forEach(([hx, hy]) => {...})`
  `m.map(([hx, hy]) => ({...}))`
微信开发者工具用 Babel **按文件**转译，只要文件里存在数组解构，
就注入 `@babel/runtime/helpers/arrayWithHoles`，项目未装该包 → 整个模块 require 阶段崩溃。
**该方法属于教学笔顺模式，首页根本不调用，但同样会让整个组件加载失败。**

这是项目记忆里「禁用 async/await」那条坑的同类变体，已彻底确认两类语法黑名单：
- 数组解构：`const [a,b] = arr`、`([a,b]) => {}`、`[...arr]` 展开
- async/await

新增 `tools/check-babel-syntax.cjs` 专门扫描这两类，改完小程序代码后必须运行。

### 其他加固
- `fonts.js` 字体数据改**顶层 require**（函数内 require 微信静态分析可能漏打包）
- `loadFontFace` 加 8 秒超时（避免某些机型既不 success 也不 fail，fontsReady 永远 pending）
- `renderSignature` 的 `ctx.transform` 用 try-finally 保证 save/restore 配对
- `drawMasterpiece` 三层兜底：渲染异常 → 系统字体逐字画 → 提示文案

### 包体积
1920 KB → **1211 KB / 2048 KB**（移除 3 套旧字体省 689KB，新增柳建毛草 263KB）

## 遗留：艺术签与参考图仍有差距
yishuzi「一笔艺术签」的效果是**笔画互相穿插、长横贯穿全幅**，
这需要专用签名字体本身具备该特性。柳建毛草已是免费字体里最好的，但达不到。
若要完全还原，只能购买商业签名字体（叶根友/青柳衡山等，几百到一两千元）。
已向用户说明此限制。
