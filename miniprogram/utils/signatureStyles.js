// ==================== 艺术签字体与几何配置（4 个样式） ====================
//
// 字体清单（用户已获授权）：
//   经典个性签名   叶根友疾风体    116 KB
//   Aa温柔         汉美胡同        215 KB
//   阿美手写       FlexiFont       177 KB
//
// ============================================================
// 字距（gap）必须按各字体的「墨迹占字宽比例」来定，不能一刀切
// ============================================================
// 实测（用「林疏影」三字，见 tools/measure-sign-padding.py）：
//
//   经典个性签名  unitsPerEm=256   墨迹占字宽 94.0%   留白仅 4~10%
//     → 字形几乎贴满字框，负字距会直接重叠糊成一团
//     → gap 必须 >= 0
//
//   Aa温柔        unitsPerEm=1000  墨迹占字宽 87.9%   留白 6~20%
//     → 略有留白，可用轻微负字距
//     → gap ≈ -0.04
//
//   阿美手写      unitsPerEm=512   墨迹占字宽 82.9%   留白 12~21%
//     → 留白充裕，可用较大负字距让字紧凑
//     → gap ≈ -0.08
//
// 之前给「经典个性签名」设 gap=-0.12 是重大失误 ——
// 它本来就没有留白，负字距直接让三个字糊成一个黑块。

const W = 340;
const H = 165;

const FONT_LIST = [
  { family: 'JingDianSign', cn: '经典个性签名', desc: '一笔连笔 · 签名首选' },
  { family: 'WenRou', cn: 'Aa温柔', desc: '自然手写 · 温润流畅' },
  { family: 'AMei', cn: '阿美手写', desc: '手写楷意 · 端正清楚' },
];

// key = nameData 的 style.id
const STYLES = {
  // 经典个性签名：字形贴满字框，gap 取 0，靠字体本身的连笔产生签名感
  jingdiansign: {
    family: 'JingDianSign',
    visualScale: 1.00,
    scaleX: 1.00,
    slant: 0,
    gap: 0.00,
    note: '一笔连笔 · 气脉贯通',
  },
  // 一笔连笔（算法）：贯穿笔画大幅强化，确保与「经典个性签名」一眼可辨
  //   参数刻意做得夸张 —— 宁可太明显，也不要用户看不出差别
  onestroke: {
    family: 'JingDianSign',
    visualScale: 0.86,   // 缩小字，给贯穿笔画让出空间
    scaleX: 1.00,
    slant: 0,
    gap: -0.04,
    rise: 0.085,         // 逐字上升加大，形成明显的斜向排布
    oneStroke: true,
    oneStrokeOverhang: 0.34,   // 起笔超出首字左侧（更长）
    oneStrokeTail: 0.70,       // 收笔超出末字右侧（更长）
    oneStrokeWidth: 0.055,     // 笔画最大粗细（0.030 太细看不出）
    note: '一笔贯穿 · 铁线穿珠',
  },
  // Aa温柔：略有留白，轻微负字距
  wenrou: {
    family: 'WenRou',
    visualScale: 1.00,
    scaleX: 1.00,
    slant: 0,
    gap: -0.04,
    note: '温润流畅 · 自然洒脱',
  },
  // 阿美手写：留白充裕，可较大负字距
  amei: {
    family: 'AMei',
    visualScale: 1.00,
    scaleX: 1.00,
    slant: 0,
    gap: -0.08,
    note: '手写楷意 · 端正清朗',
  },
};

const FONT_FAMILIES = FONT_LIST.map((x) => x.family);

module.exports = { STYLES, FONT_LIST, FONT_FAMILIES, W, H };
