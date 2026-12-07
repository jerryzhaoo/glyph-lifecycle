// ==================== 签名式排版引擎 ====================
// 目标：用「艺术字体 + 签名式几何变换」做出真正的艺术签效果
//
// 关键变换（参考 yishuzi「一笔艺术签」样张提炼）：
//   1. 横拉纵压（scaleX 1.4~1.8, scaleY 0.75~0.85）—— 让字变宽扁，符合签名的横向伸展
//   2. 整体向右倾斜（-15° ~ -25°）
//   3. 负字距（-0.2 ~ -0.35）—— 字与字重叠，形成一体感
//   4. 逐字上升（rise）—— 签名常见的上扬走势
//   5. 甩尾（swash）—— 从末字最右侧墨迹自然延伸的长横，是签名标志

const W = 340;
const H = 165;

// 8 个流派的签名式参数
// 依据：每个流派的名字与描述，映射到不同的签名几何风格
const SIGNATURE_STYLES = {
  // 御玺一笔签：首字统摄 + 龙尾大回环
  yibi: {
    fontFamily: 'LiuJianMaoCao',
    scaleX: 1.62,
    scaleY: 0.80,
    slant: -19,
    gap: -0.38,
    rise: 0.07,
    sizeRatio: 0.60,
    perChar: [1.18, 0.96, 1.04, 1.00],
    swash: { len: 1.44, lift: 0.16, width: 0.0884, curve: 0.05 },
  },
  // 凌云剑锋签：强倾斜 + 陡峭上升 + 剑锋直刺甩尾
  shangwu: {
    fontFamily: 'LiuJianMaoCao',
    scaleX: 1.55,
    scaleY: 0.76,
    slant: -24,
    gap: -0.32,
    rise: 0.13,
    sizeRatio: 0.58,
    perChar: [1.10, 0.98, 1.06, 1.00],
    swash: { len: 1.69, lift: 0.22, width: 0.0714, curve: 0.02 },
  },
  // 兰亭行书签：温和压缩，游丝感，短甩尾
  xingkai: {
    fontFamily: 'LiuJianMaoCao',
    scaleX: 1.38,
    scaleY: 0.86,
    slant: -14,
    gap: -0.24,
    rise: 0.04,
    sizeRatio: 0.60,
    perChar: [1.04, 1.00, 1.02, 1.00],
    swash: { len: 0.94, lift: 0.1, width: 0.0612, curve: 0.06 },
  },
  // 瘦金风骨签：压缩小，字距略开（字字分明），细长甩尾
  shoujin: {
    fontFamily: 'LiuJianMaoCao',
    scaleX: 1.30,
    scaleY: 0.82,
    slant: -12,
    gap: -0.16,
    rise: 0.02,
    sizeRatio: 0.60,
    perChar: [1.06, 0.98, 1.02, 1.00],
    swash: { len: 1.19, lift: 0.14, width: 0.051, curve: 0.03 },
  },
  // 惊鸿狂草签：极致压缩重叠，大幅上升，长甩尾
  kuangcao: {
    fontFamily: 'LiuJianMaoCao',
    scaleX: 1.72,
    scaleY: 0.74,
    slant: -26,
    gap: -0.46,
    rise: 0.11,
    sizeRatio: 0.61,
    perChar: [1.20, 0.92, 1.10, 1.00],
    swash: { len: 1.62, lift: 0.2, width: 0.0986, curve: 0.08 },
  },
  // 宋韵合文签：中等压缩，平缓，曲线甩尾（云水感）
  shanshui: {
    fontFamily: 'LiuJianMaoCao',
    scaleX: 1.48,
    scaleY: 0.83,
    slant: -16,
    gap: -0.3,
    rise: 0.05,
    sizeRatio: 0.59,
    perChar: [1.12, 0.96, 1.06, 1.00],
    swash: { len: 1.25, lift: 0.12, width: 0.0748, curve: 0.09 },
  },
  // 簪花回鸾签：温和，少重叠，上扬甩尾
  huaniao: {
    fontFamily: 'LiuJianMaoCao',
    scaleX: 1.40,
    scaleY: 0.85,
    slant: -15,
    gap: -0.26,
    rise: 0.06,
    sizeRatio: 0.60,
    perChar: [1.05, 0.96, 1.01, 0.97],
    swash: { len: 1.06, lift: 0.15, width: 0.0646, curve: 0.07 },
  },
  // 金融防伪签：压缩明显，倾斜大，直长甩尾（凌厉）
  fangwei: {
    fontFamily: 'LiuJianMaoCao',
    scaleX: 1.58,
    scaleY: 0.78,
    slant: -21,
    gap: -0.34,
    rise: 0.09,
    sizeRatio: 0.59,
    perChar: [1.08, 1.00, 1.05, 1.00],
    swash: { len: 1.5, lift: 0.18, width: 0.0782, curve: 0.025 },
  },
};

module.exports = { SIGNATURE_STYLES, W, H };
