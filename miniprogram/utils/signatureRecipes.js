// ==================== 艺术签流派配方（每个流派独立笔法） ====================
//
// 关键认知：8 个流派不是「同一套连笔改参数」，而是笔法本质不同：
//   - 一笔签 / 狂草：真正连笔（笔画相连）
//   - 行书：细游丝映带（不是粗连笔）+ 底部竹叶托底
//   - 瘦金 / 剑锋：字字独立，不连，靠字形与收锋取胜
//   - 宋韵合文：花押合文 + 首尾图形化
//   - 簪花回鸾：S 形回环 + 寒梅点缀
//   - 金融防伪：底部双轨交叉防伪锁扣
//
// 配方字段说明：
//   ligature.type  : 'none' 不连 | 'thread' 细游丝 | 'bridge' 粗连笔 | 'merge' 笔画相咬
//   ligature.width : 相对字号的宽度
//   ending.type    : 'none' | 'blade' 剑锋 | 'flick' 挑锋 | 'return' 回锋 | 'loop' 龙尾回环 | 'hook' 鹤膝钩
//   decoration     : 底部/首尾装饰
//   accents        : 点缀（寒梅、飞白点）

const STYLE_RECIPES = {
  // ---------- 1. 御玺一笔签：真一笔，龙尾回环 ----------
  yibi: {
    fontRatio: 0.58,
    sizes: [1.14, 0.98, 1.06, 1.00],
    lifts: [-2, 2, -1, 0],
    rotations: [-6, -5, -6, -5],
    slant: -11,
    gapRatio: 0.0,
    ligature: { type: 'merge', width: 0.062, shape: 'arc' },
    ending: { type: 'loop', len: 0.30, width: 0.078, turns: 1 },
    decoration: null,
    accents: null,
  },

  // ---------- 2. 凌云剑锋签：阶梯仰角，字字独立，长剑收尾 ----------
  shangwu: {
    fontRatio: 0.58,
    sizes: [1.08, 1.00, 1.06, 1.02],
    lifts: [10, 3, -4, -11], // 明显阶梯上升
    rotations: [-9, -8, -10, -9],
    slant: -16,
    gapRatio: 0.055, // 字距拉开，强化独立感
    ligature: { type: 'none' }, // 不连笔（剑锋锐利，笔笔独立）
    ending: { type: 'blade', len: 0.34, width: 0.058 },
    decoration: null,
    accents: null,
  },

  // ---------- 3. 兰亭行书签：细游丝映带 + 底部竹叶托底 ----------
  xingkai: {
    fontRatio: 0.58,
    sizes: [1.02, 1.00, 1.02, 1.00],
    lifts: [0, 0, 0, 0],
    rotations: [-3, -2, -3, -2],
    slant: -4,
    gapRatio: 0.03,
    ligature: { type: 'thread', width: 0.016, shape: 'arc' }, // 细游丝，不是粗连笔
    ending: { type: 'return', len: 0.12, width: 0.040 },
    decoration: { type: 'bamboo', width: 0.030 }, // 底部竹叶藏锋托底
    accents: null,
  },

  // ---------- 4. 瘦金风骨签：字字独立，铁画银钩，不收连 ----------
  shoujin: {
    fontRatio: 0.60,
    sizes: [1.04, 0.98, 1.02, 1.00],
    lifts: [0, 0, -2, -2],
    rotations: [-4, -3, -5, -4],
    slant: -8,
    gapRatio: 0.075, // 字距最宽，突出独立
    ligature: { type: 'none' }, // 完全不连
    ending: { type: 'hook', len: 0.20, width: 0.042 }, // 长掠银钩（锐利）
    decoration: null,
    accents: null,
  },

  // ---------- 5. 惊鸿狂草签：九曲游龙强连笔 + 飞白墨点 ----------
  kuangcao: {
    fontRatio: 0.62,
    sizes: [1.16, 0.94, 1.10, 1.00],
    lifts: [-3, 8, -5, 5],
    rotations: [-9, 4, -10, -7],
    slant: -19,
    gapRatio: -0.01, // 字略微叠压，狂草特质
    ligature: { type: 'merge', width: 0.082, shape: 's' }, // 最粗的连笔
    ending: { type: 'loop', len: 0.24, width: 0.085, turns: 2 },
    decoration: null,
    accents: { type: 'feibai', count: 7, width: 0.020 }, // 飞白墨点
  },

  // ---------- 6. 宋韵合文签：花押合文，首尾化为远山流云 ----------
  shanshui: {
    fontRatio: 0.58,
    sizes: [1.10, 0.96, 1.06, 0.98],
    lifts: [-6, 4, -3, 3],
    rotations: [-4, 2, -4, -3],
    slant: -5,
    gapRatio: 0.0,
    ligature: { type: 'merge', width: 0.050, shape: 'arc' },
    ending: { type: 'none' }, // 尾部化为图形
    decoration: { type: 'mountains', width: 0.022 }, // 首尾远山流云
    accents: null,
  },

  // ---------- 7. 簪花回鸾签：S 形双翼回环 + 三朵朱砂寒梅 ----------
  huaniao: {
    fontRatio: 0.58,
    sizes: [1.04, 0.96, 1.00, 0.96],
    lifts: [3, -5, 3, -3],
    rotations: [-5, 2, -5, -3],
    slant: -7,
    gapRatio: 0.02,
    ligature: { type: 'thread', width: 0.020, shape: 's' }, // S 形游丝
    ending: { type: 'flick', len: 0.18, width: 0.045 },
    decoration: { type: 'swing', width: 0.026 }, // 双翼回环
    accents: { type: 'plum', count: 3 }, // 三朵朱砂寒梅
  },

  // ---------- 8. 金融防伪签：底部双轨交叉防伪锁扣 ----------
  fangwei: {
    fontRatio: 0.60,
    sizes: [1.08, 1.00, 1.06, 1.00],
    lifts: [-2, 0, 0, -2],
    rotations: [-5, -4, -6, -5],
    slant: -10,
    gapRatio: 0.015,
    ligature: { type: 'bridge', width: 0.030, shape: 'line' }, // 规整短连
    ending: { type: 'blade', len: 0.22, width: 0.052 },
    decoration: { type: 'dualTrack', width: 0.024 }, // 双轨交叉
    accents: null,
  },
};

// 兼容旧字段名（引用处可能用 CURSIVE_SPECS）
module.exports = {
  STYLE_RECIPES,
  CURSIVE_SPECS: STYLE_RECIPES,
};
