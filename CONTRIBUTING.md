# 开发须知

本文件给继续维护这个项目的人（或 AI 代理）看，记录项目约定与已知坑。

## 项目定位

- `src/` 是 **Figma Make 原版**，属于权威设计源，一般不改
- `miniprogram/` 是**微信小程序上架版**，是主要开发目标
- 用户要求四页**严格 1:1 复刻**原版（含字体、边距、字号、图标、配色）。拿不准排版时先查 `src/App.tsx` 对应 JSX 的 Tailwind 类，不要自行改结构

## 用户表达习惯

- 用户说的「一排 / 一行」通常指**左右并排**，不是上下堆叠。调整布局时不要为了容纳内容把并排组拆成多排，也不要轻易删元素或改文案凑宽度，优先压缩间距/padding

## 硬性技术约束

### 1. 禁止 `async/await`

微信开发者工具会把小程序 JS 里的 `async/await` 转译成 `require('@babel/runtime/helpers/regeneratorRuntime')`，而项目没装该包 → 运行时报 `module not defined`。

**手写小程序代码必须用纯 Promise（.then 链 / 递归 attempt）。**

### 2. `canvas type="2d"` 同层渲染降级

微信 `canvas type="2d"` 的**祖先节点**带以下任一组合会让同层渲染失效、退回**原生图层**：

- `overflow:hidden` + `border-radius`
- `transform`
- `filter`

降级后 canvas 永远浮在普通 view 之上，`z-index` 完全无效，会盖住 `position:fixed` 的导航栏。

正确做法：
- 需要圆角 → 裁切放到 canvas 元素自身，或用**兄弟节点**做衬底（非祖先）
- 需要模糊 → 画布内不绘制 + 半透明蒙层，不要用 CSS `filter`
- 弹窗打开时用 `wx:if` 销毁 canvas，恢复时 `wx.nextTick` 重新 init
- 反复重设 `canvas.width` 会让原生画布图层重新叠到最上层

### 3. 字体族名不能带空格

`wx.loadFontFace` 的 `family` 必须无空格 ASCII：用 `ZhiMangXing` 而不是 `Zhi Mang Xing`。微信 Canvas 2D 对带空格的族名匹配不稳定。

真机**只接受 HTTPS 网络字体地址**（本地 tempFilePath / 相对路径无效），上线需在公众平台配置 downloadFile 合法域名：

```
cdn.jsdelivr.net  fastly.jsdelivr.net  unpkg.com  raw.githubusercontent.com
```

### 4. 字库是生成文件

`utils/hanziLib.js` 由 `genHanziLib.cjs` 从 `hanziLib.part1-4.js` 生成，**不要直接改 hanziLib.js**。改字库后必须：

```bash
node miniprogram/utils/genHanziLib.cjs
```

脚本会做去重与一致性校验（拼音格式、笔画 > 0、五行合法、vibes/traits/出处类型合法）。

## 数据真实性原则

用户明确要求「不要 mock 数据」，这是本项目的核心约束：

- 命理计算必须是**真实算法**（儒略日干支、节气、藏干旺衰），不能用伪随机
- 字库每字必须有**真实**拼音声调、笔画数、五行、字义、典籍出处
- 典籍引文必须是**确实存在**的原句，出处明确，不能编造或拼接古句
- 重名率：能拿到官方数据的用官方数据，其余**明确标注「估算」**，不能假装精确

**唯一允许的 mock**：快捷试名的 4 个参考名（林疏影/苏云谦/顾星河/沈清嘉）的分数与评语。

## 字段命名约定

字库内部对象与下发数据字段名不同，写代码时注意：

| 场景 | 字段 |
|---|---|
| 字库内部（`hanziLib.CHARS`） | `ch`（如 `c.ch`、`CHAR_MAP[ch]`） |
| 下发给页面的 `item.chars` | `char`（WXML 里 `{{ch.char}}`） |

混用会把正常数据打印成 `NaN`（这个坑踩过）。

## 状态管理

- 全局状态在 `app.js` 的 `globalData`
- 收藏数据（`savedNameIds` / `savedNameItems` / `savedSignatures`）持久化到本机 storage
- 改动后用 `getApp().persist()` 同步落盘并刷新 tabBar 角标

## 修改后的验证清单

改完代码至少跑一遍：

```bash
# 1. JS 语法（全量）
Get-ChildItem -Recurse -Filter *.js miniprogram | ForEach-Object { node --check $_.FullName }

# 2. WXML 标签闭合
# 3. JSON 有效性
# 4. 引擎回归（若有算法改动）
node -e "const r=require('./miniprogram/utils/realNamingEngine.js'),b=require('./miniprogram/utils/baziEngine.js');
const x=b.analyzeBirthBazi('2008-08-08','chen');
console.log(x.ganzhiYear,x.ganzhiMonth,x.ganzhiDay,'应= 戊子年 庚申月 庚辰日')"
```

基准校验：`2008-08-08` 辰时应为 `戊子年 庚申月 庚辰日 庚辰时`（公开事实）。

## 待接入功能

- **激励广告**：`components/ad-modal` 是完整 UI 壳，接真实 SDK 时替换为 `wx.createRewardedVideoAd`，保持 `bind:rewardsuccess` 事件契约
- **VIP**：`isVip` 开关与全站解锁逻辑已就位，只需补支付链路
