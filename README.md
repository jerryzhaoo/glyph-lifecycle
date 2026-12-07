# 字生字灭 · glyph-lifecycle

> 国学起名与艺术签定制小程序 —— 诗典取名、八字打分、名家手写艺术签

[![微信小程序](https://img.shields.io/badge/微信小程序-上架版-07C160)]()
[![React](https://img.shields.io/badge/React-19-61DAFB)]()
[![Vite](https://img.shields.io/badge/Vite-8-646CFF)]()
[![Tailwind](https://img.shields.io/badge/Tailwind-v4-38BDF8)]()
[![License](https://img.shields.io/badge/license-private-lightgrey)]()

仓库包含两套实现，共享同一套设计语言与数据模型：

| 目录 | 说明 |
|---|---|
| **`miniprogram/`** | **微信小程序**（上架版），原生 WXML/WXSS/JS，直接用微信开发者工具打开 |
| **`src/`** | **Web 原版**（React 19 + Vite 8 + Tailwind v4），Figma Make 出品，小程序的 1:1 复刻参照源 |

## 界面

四个主 Tab：

| Tab | 内容 |
|---|---|
| **寻名台** | 快捷输入、双入口（诗典起名 / 艺术签）、今日吉字、高分美名榜 |
| **智能起名** | 诗典起名 / 姓名打分 / 取英文名 三段切换 |
| **艺术签** | 8 大流派宣纸画布、逐笔跟练、装裱收藏、高清导出 |
| **雅集名册** | 收藏的备选佳名与艺术签 |

## 功能

### 诗典起名
按姓氏、性别倾向、单双字、生辰八字、五行喜用、性格标签、典籍来源多维筛选生成吉名，每个名字给出综合评分、五维雷达、典籍出处与逐字训诂。

### 姓名打分
对任意输入的姓名做五维评测并给出详批：

- **八字契合** — 名字用字五行与八字喜用神的命中率
- **音律平仄** — 真实拼音声调计算的平仄搭配、声母韵母重复避讳
- **五格数理** — 天格 / 人格 / 地格 / 外格 / 总格，81 数理吉凶
- **典籍意蕴** — 是否取自可考经典
- **性格共鸣** — 与用户所选期望性格标签的契合

### 中文名取英文名
按声韵相似度、含义关键词、性格标签三维规则，从 120 个真实词源英文名中匹配推荐，并给出谐音共鸣 / 意境同源 / 性格契合的匹配类型说明。

### 艺术签
8 大书法流派（御玺一笔、凌云总裁、兰亭行书、瘦金、狂草、山水、花鸟、防伪）与 4 种宣纸主题，Canvas 2D 加载真实笔顺数据逐笔书写，含朱砂印章、描红字帖、倍速跟练与无水印高清导出。

## 数据与算法真实性

本项目**刻意避免 mock 数据**，核心算法均基于可验证的真实规则：

| 模块 | 实现方式 |
|---|---|
| **干支八字** | 年柱按公元 4 年甲子起算；月柱按节气分界 + 五虎遁；日柱用儒略日连续纪日（以 1949-10-01 甲子日为锚点，经 `2008-08-08 = 戊子年 庚申月 庚辰日` 校验）；时柱五鼠遁；喜用神用藏干 + 十神旺衰规则引擎推导 |
| **字库** | 121 个姓氏 + 445 个取名用字，每字带真实拼音声调、规范笔顺笔画数、姓名学五行、字义训诂、可考典籍出处（诗经 / 楚辞 / 唐诗 / 宋词 / 论语周易） |
| **五格剖象** | 81 数理吉凶表（通行标准），含吉 / 半吉 / 凶与数理释义 |
| **音律** | 真实拼音声调计算平仄搭配，规避声母重复、韵脚重复、声调单调 |
| **重名率** | 全国重名榜 Top10 使用公安部《二〇二一年全国姓名报告》真实人数；其余按公开姓氏人口比例 × 名字用字频率估算，**页面明确标注「估算」** |
| **笔顺动画** | 真实 `hanzi-writer-data` 中线（medians）数据，非字形轮廓伪造 |

> **关于预置参考名**：快捷试名的 4 个名字（林疏影 / 苏云谦 / 顾星河 / 沈清嘉）用于演示，其**分数与评语为编辑标注**，但字义、笔画、五行仍取自真实字库。这是全项目唯一保留的人工数据。

## 算法细节

### 日柱推算

以儒略日数（JDN）连续纪日，锚点 `1949-10-01 = 甲子日`：

```
JDN = d + ⌊(153m+2)/5⌋ + 365y + ⌊y/4⌋ - ⌊y/100⌋ + ⌊y/400⌋ - 32045
日干支偏移 = (JDN - JDN_锚点) mod 10/12
```

### 喜用神判定

统计四柱五行力量（天干各计 1，地支按藏干本气 1 / 中气 0.5 / 余气 0.5 加权，月令本气 ×2，季节调候 +0.5），按比劫 + 印星与食伤 + 官杀 + 财的比值判定身强 / 身弱 / 中和，再取弱势方位为喜用。

> 说明：此为与主流起名软件同口径的**规则引擎**，并非真人命理师批断。

### 五格计算（单姓双字名）

```
天格 = 姓笔画 + 1        人格 = 姓 + 名1
地格 = 名1 + 名2         外格 = 总格 - 人格 + 1
总格 = 姓 + 名1 + 名2
```

综合分权重：五格 30% + 八字 25% + 音律 15% + 意蕴 15% + 性格 10% + 重名 5%。

## 项目结构

```
glyph-lifecycle/
├── miniprogram/                 # 微信小程序（上架版）
│   ├── app.js                   # 全局状态、字体注入、storage 持久化
│   ├── app.json                 # 页面注册、自定义 tabBar
│   ├── app.wxss                 # 设计系统（宣纸底、朱砂、字号、间距）
│   ├── pages/
│   │   ├── home/                # 寻名台
│   │   ├── naming/              # 智能起名（三段式）
│   │   ├── signature/           # 艺术签工坊
│   │   └── collection/          # 雅集名册
│   ├── components/
│   │   ├── sig-canvas/          # Canvas2D 艺术签渲染与逐笔动画
│   │   ├── name-detail/         # 名帖详批弹层
│   │   ├── ad-modal/            # 激励广告（预留壳）
│   │   └── nav-header/          # 固定顶部导航
│   ├── custom-tab-bar/          # 自定义底部 tabBar
│   └── utils/
│       ├── baziEngine.js        # 真实干支 / 八字 / 喜用神
│       ├── hanziLib.part1-4.js  # 字库源文件（姓氏 / 水部 / 木艹日火 / 金玉德行）
│       ├── hanziLib.js          # ↑ 由 genHanziLib.cjs 生成的运行时文件
│       ├── genHanziLib.cjs      # 字库合并脚本（改字库后必须重跑）
│       ├── pinyinData.js        # 拼音声调、百家姓人口、公安部重名数据
│       ├── realNamingEngine.js  # 起名生成 / 五格 / 打分 / 英文名匹配
│       ├── englishNamesDb.js    # 120 个真实词源英文名
│       ├── hanziStrokeLoader.js # 笔顺数据（本地预置 + CDN 兜底）
│       ├── fonts.js             # 6 套书法字体按需加载
│       ├── path.js              # SVG path 解析与采样
│       ├── icons.js             # lucide 图标 → base64 data URI
│       └── nameData.js          # 基础数据（性格标签 / 时辰 / 签风格 / 宣纸）
│
└── src/                         # Web 原版（React + Vite）
    ├── App.tsx                  # 单文件应用（四页全部 UI）
    ├── components/
    │   ├── SignatureCanvasPreview.tsx
    │   ├── NameDetailSheet.tsx
    │   └── RewardedAdModal.tsx
    └── data/
        ├── nameData.ts          # 数据类型与引擎（原版参照）
        └── hanziStrokeLoader.ts # 预置笔顺数据
```

## 快速开始

### 微信小程序

```bash
# 1. 用微信开发者工具导入
#    项目目录选择 miniprogram/，compileType 为 miniprogram

# 2. 把 project.config.json 的 appid 换成自己的

# 3. 编译预览
```

### 资源全部本地化（已实现，零网络依赖）

小程序**不再依赖任何 CDN**，字体与笔顺数据全部内嵌，开箱即可上架：

| 资源 | 方案 | 体积 |
|---|---|---|
| **书法字体** | 子集化（仅保留项目所需 595 字符）→ woff2 → **base64 Data URL 内嵌** | 953 KB |
| **笔顺数据** | 只保留 `medians` 中线坐标，子集化为 591 字 | 331 KB |
| **图标** | lucide SVG 转 base64 data URI | 5 KB |

> **为什么必须内嵌**：微信小程序「服务器域名」只能填自己已 ICP 备案的域名，公共 CDN（jsdelivr / unpkg）无法配置；而 `wx.loadFontFace` 的 `source` 只接受 https 链接或 Data URL，不接受本地文件路径。内嵌是唯一可靠方案。

当前包体积 **1890 KB / 2048 KB**，剩余 158 KB。

### 字体覆盖与缺字回退

3 套书法字体子集各覆盖 666 字符。以下 6 个生僻字**开源书法字体本身就没有字形**（原始字体文件里也不存在），已声明自动回退系统宋体，不会出现豆腐块：

```
晞 玥 玦 珺 萏 镕
```

清单在 `miniprogram/utils/fonts.js` 的 `FONT_GAP_CHARS`，改动后用 `python tools/verify-font-coverage.py` 校验。

### 艺术签：8 个流派是 8 套笔法，不是一套连笔改参数

这是本项目艺术签的核心设计。**不同流派的笔法本质不同**，不能共用同一套连笔逻辑：

| 流派 | 笔法特征 | 连笔方式 | 专属装饰 |
|---|---|---|---|
| **御玺一笔签** | 首字统摄，龙尾回环 | 笔画相咬（merge） | 螺旋龙尾 |
| **凌云剑锋签** | 18° 阶梯仰角，字字独立 | **不连** | 长剑收尾 |
| **兰亭行书签** | 晋韵行书，空中游丝映带 | 细游丝（thread） | 底部竹叶托底 |
| **瘦金风骨签** | 铁画银钩，撇如匕首 | **不连**，字距最宽 | 鹤膝银钩 |
| **惊鸿狂草签** | 九曲游龙，大小倾侧 | 强笔画相咬 | 飞白墨点 |
| **宋韵合文签** | 花押合文，高低错落 | 笔画相咬 | 首尾远山流云 |
| **簪花回鸾签** | S 形双翼回环 | 细游丝 | 双翼 + 三朵朱砂寒梅 |
| **金融防伪签** | 密织底网，刚柔锁印 | 短连（bridge） | 底部双轨交叉锁扣 |

实现分三层：

| 文件 | 职责 |
|---|---|
| `utils/signatureRecipes.js` | **配方**：每个流派的字号错落、错位、旋转、倾斜、字距、连笔类型、收尾类型、装饰类型 |
| `utils/cursiveEngine.js` | 几何计算：笔顺映射、连笔路径、收尾曲线 |
| `utils/signatureDecoration.js` | 装饰图形：竹叶 / 远山 / 双翼 / 双轨 / 寒梅 / 飞白 |
| `utils/signatureRenderer.js` | 按配方组装：装饰 → 连笔 → 收尾 → 字形 → 点缀 |

**绘制顺序**（从下往上）：底部装饰 → 连笔段 → 收尾 → 书法字形 → 点缀（寒梅）。这样连笔垫在字下方，不会盖住字形。

> **字形来源**：始终是内嵌书法字体 `fillText`。为什么不用 `medians` 骨架直接画？骨架是笔画中线，画出来是火柴棍，无论加粗到什么程度都不像书法字形。
>
> **排布算法**：用 `ctx.measureText` 实测每个字的宽度比例，再乘以字号倍数，并按旋转角计算水平投影膨胀（`cos θ + sin θ`），据此反推能塞进可用宽度的基准字号，保证字不重叠、不溢出。

### 艺术签效果预览

```bash
# 导出绘制数据
node tools/export-signature.cjs "林疏影"

# 渲染 8 流派对比图（需要 _fontwork/ZhiMangXing.ttf）
python tools/render-signature.py
```

### 资源重建

```bash
# 字体（需要 pip install fonttools brotli）
python tools/build-fonts.py

# 笔顺数据
python tools/build-strokes.py

# 校验字体覆盖
python tools/verify-font-coverage.py

# 字库（修改 hanziLib.part1-4.js 后）
node tools/genHanziLib.cjs
```


### Web 原版

```bash
pnpm install
pnpm dev      # 本地开发
pnpm build    # 构建产物
pnpm format   # oxfmt 格式化
```

## 维护指南

### 修改字库

字库源文件拆成 4 个 part 便于维护，**运行时文件是自动生成的，不要直接改**：

```bash
# 1. 编辑 miniprogram/utils/hanziLib.part1-4.js
# 2. 重新生成运行时文件（会做去重与一致性校验）
node miniprogram/utils/genHanziLib.cjs
```

脚本会检查：拼音格式、笔画数 > 0、五行合法、性别/vibes/traits/出处类型合法，重复字自动去重并报告。

### 更新重名率数据

公安部姓名报告数据在 `miniprogram/utils/pinyinData.js` 的 `NATIONAL_TOP_DUP`，姓氏人口占比在 `SURNAME_RATIO`。

## 技术约束（重要，改代码前必读）

这些是踩过的坑，违反会导致真机/开发者工具异常：

### 1. 禁用 `async/await`

微信开发者工具会把 `async/await` 转译出 `require('@babel/runtime/helpers/regeneratorRuntime')`，而项目未安装该包 → 运行时报 `module not defined`。**一律使用纯 Promise 链或递归**。

### 2. `canvas type="2d"` 同层渲染降级

包含 canvas 的组件及其**祖先节点**不能使用 `overflow:hidden` / `transform` / `filter` / `border-radius` 组合，否则同层渲染失效，画布降级为**原生图层**——永远浮在普通 view 之上，`z-index` 完全失效，会盖住 `position:fixed` 的顶部导航。

正确做法：
- 需要圆角 → 把裁切放到 canvas 元素自身，或用一个**兄弟节点**做衬底（非祖先）
- 需要模糊/遮罩 → 画布内绘制或半透明蒙层，不要用 CSS `filter`

### 3. 字体族名不能带空格

`wx.loadFontFace` 的 `family` 必须是无空格 ASCII，用 `ZhiMangXing` 而不是 `Zhi Mang Xing`——微信 Canvas 2D 对带空格的族名匹配不稳定。真机只接受 HTTPS 网络字体地址。

### 4. 原生画布层级

弹窗打开时用 `wx:if` 销毁 canvas，恢复时用 `wx.nextTick` 重新 init。反复重设 `canvas.width` 会让原生画布图层重新叠到最上层。

## 数据存储说明

收藏的吉名与艺术签保存在**本机 storage**（`wx.setStorageSync`），不上传服务器。清除微信缓存或卸载小程序后会消失 —— 页面内已有明确提示。

## 待接入

| 功能 | 现状 |
|---|---|
| 激励广告 | `components/ad-modal` 为完整的 UI 壳（倒计时、VIP 引导），需接入真实广告 SDK 的 `createRewardedVideoAd` |
| VIP 会员 | `isVip` 开关与全站解锁逻辑已就位，支付链路与权益体系待实现 |
| 云端存储 | 当前纯本地。若需「收藏跨设备同步」或「诗经全库在线检索」，需接入微信云开发（CloudBase） |

## 声明

- 命理分析基于传统规则引擎，**仅供文化娱乐参考**，不构成任何决策建议
- 书法字体通过 CDN 加载开源字体（Noto Sans/Serif SC、Zhi Mang Xing、Ma Shan Zheng、Long Cang、JetBrains Mono），遵循各自 SIL OFL 协议
- 笔顺数据来自 [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data)

## 许可

私有项目，未经授权请勿分发或商用。
