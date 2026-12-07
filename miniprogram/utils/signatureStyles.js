// ==================== 艺术签字体与几何配置（4 款） ====================
//
// 目标：4 款字体在画布上视觉大小一致。
//
// 关键概念：visualScale（视觉倍率）
//   不同字体的「字面率」差异很大 —— 有的字几乎填满 em 框，有的偏空。
//   实测 33 个常用字的平均墨迹高比：
//     演示夏行楷   0.792  （字面率偏低，显得小）
//     芝麻行       0.810  （字面率偏低）
//     柳尖毛草     0.919  （字面率高，显得大）
//     鸿雷拙书简体  ~0.95  （字面率最高，最显大，且笔画粗）
//
//   因此用 visualScale 补偿：字面率低的放大，高的缩小。
//   基准 0.88，倍率 = 0.88 / 字面率（限制在 0.88 ~ 1.15）
//
// 其余参数：
//   scaleX  横拉强度（1.0 保持字形原比例）
//   slant   倾斜角（-4°~-5°，收敛过，之前 -19° 太歪）
//   gap     字距（负值让字紧咬成一体，签名本该如此）

const W = 340;
const H = 165;

const FONT_LIST = [
  { family: 'ZhiMangXing', cn: '芝麻行', desc: '行书·流畅潇洒' },
  { family: 'LiuJianMaoCao', cn: '柳尖毛草', desc: '毛草·连笔签名' },
  { family: 'HLZhuoShu', cn: '鸿雷拙书简体', desc: '古拙手写' },
  { family: 'YSXiaXing', cn: '演示夏行楷', desc: '行楷·灵动' },
];

// key = nameData 的 style.id
const STYLES = {
  // 芝麻行：字面率 0.810，偏低 → 放大补偿
  zhimangxing: {
    family: 'ZhiMangXing',
    visualScale: 1.08,
    scaleX: 1.00,
    slant: -4,
    gap: -0.38,
    note: '行云流水 · 清朗俊逸',
  },
  // 柳尖毛草：字面率 0.919，偏高 → 缩小补偿
  liujianmaocao: {
    family: 'LiuJianMaoCao',
    visualScale: 0.96,
    scaleX: 1.00,
    slant: -5,
    gap: -0.38,
    note: '连笔潇洒 · 一气呵成',
  },
  // 鸿雷拙书简体：字面率最高（~0.95）且笔画粗，最显大 → 缩小最多
  hlzhuoshu: {
    family: 'HLZhuoShu',
    visualScale: 0.90,
    scaleX: 1.00,
    slant: -4,
    gap: -0.36,
    note: '古拙放纵 · 手写随性',
  },
  // 演示夏行楷：字面率 0.792，最低 → 放大最多
  ysxiaxing: {
    family: 'YSXiaXing',
    visualScale: 1.11,
    scaleX: 1.00,
    slant: -5,
    gap: -0.42,
    note: '骨力遒劲 · 锋棱分明',
  },
};

const FONT_FAMILIES = FONT_LIST.map((x) => x.family);

module.exports = { STYLES, FONT_LIST, FONT_FAMILIES, W, H };
