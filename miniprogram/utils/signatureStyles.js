// ==================== 艺术签流派配方（8 流派 / 5 字体） ====================
//
// 核心原则：**风格差异主要来自字体本身，几何参数做二次区分**
//
// 之前的设计错误：8 个流派共用一个字体（柳建毛草），只改 scaleX/scaleY/slant，
// 结果四个签名几乎一模一样——几何变换无法改变字形。
//
// 体积约束：主包 2MB 上限。7 款字体 = 1703KB 会超限（含笔顺 331KB + 代码），
// 因此精选 5 款字形差异最大的字体（1075→1398KB 区间），
// 剩下 3 个流派复用字体 + 采用反差极大的几何参数来区分。
//
// 字体类型覆盖：
//   毛草（LiuJianMaoCao）  → 连笔潇洒，签名感最强
//   草书（LongCang）       → 狂放凌厉
//   行书（ZhiMangXing）    → 流畅秀逸
//   细宋（ZCOOLXiaoWei）   → 清瘦挺拔
//   楷书（MaShanZheng）    → 端正圆润

const STYLES = {
  // 1. 御玺一笔签：一笔贯穿、龙尾回环
  //    毛草 + 最紧字距 + 最大甩尾 → 一气呵成感
  yibi: {
    family: 'LiuJianMaoCao',
    scaleX: 1.62,
    scaleY: 0.80,
    slant: -19,
    gap: -0.30,
    rise: 0.07,
    sizeRatio: 0.60,
    perChar: [1.18, 0.96, 1.04, 1.00],
    swash: { len: 1.44, lift: 0.16, width: 0.0884, curve: 0.05 },
    note: '首字统摄 · 龙尾回环',
  },

  // 2. 凌云剑锋签：苍劲挺拔、长剑收尾
  //    草书 + 陡峭上升 + 细长甩尾 → 凌厉感
  //    （压缩从 1.52 收到 1.42，避免字变形到不可辨认）
  shangwu: {
    family: 'LongCang',
    scaleX: 1.42,
    scaleY: 0.80,
    slant: -21,
    gap: -0.20,
    rise: 0.12,
    sizeRatio: 0.58,
    perChar: [1.10, 0.98, 1.06, 1.00],
    swash: { len: 1.69, lift: 0.22, width: 0.0714, curve: 0.02 },
    note: '18° 仰角 · 破空长剑',
  },

  // 3. 兰亭行书签：行云流水、游丝映带
  //    行书 + 温和参数 + 短甩尾 → 秀逸感
  xingkai: {
    family: 'ZhiMangXing',
    scaleX: 1.36,
    scaleY: 0.86,
    slant: -14,
    gap: -0.17,
    rise: 0.04,
    sizeRatio: 0.60,
    perChar: [1.04, 1.00, 1.02, 1.00],
    swash: { len: 0.94, lift: 0.10, width: 0.0612, curve: 0.06 },
    note: '晋韵流风 · 清朗俊逸',
  },

  // 4. 瘦金风骨签：清瘦挺拔、铁画银钩
  //    细宋 + 最小压缩 + 宽字距 → 清瘦感（细宋本身就是瘦长字形）
  shoujin: {
    family: 'ZCOOLXiaoWei',
    scaleX: 1.26,
    scaleY: 0.88,
    slant: -12,
    gap: -0.08,
    rise: 0.03,
    sizeRatio: 0.60,
    perChar: [1.06, 0.98, 1.02, 1.00],
    swash: { len: 1.19, lift: 0.14, width: 0.051, curve: 0.03 },
    note: '铁画银钩 · 锋芒似剑',
  },

  // 5. 惊鸿狂草签：九曲游龙、飞墨缠绕
  //    复用草书但走向相反（上升改下沉、字距极致重叠、倾斜最大） → 与剑锋签明显区分
  //    （压缩从 1.80/0.70 收到 1.62/0.76，保留狂草感但字仍可辨）
  kuangcao: {
    family: 'LongCang',
    scaleX: 1.62,
    scaleY: 0.76,
    slant: -26,
    gap: -0.40,
    rise: -0.02,
    sizeRatio: 0.62,
    perChar: [1.22, 0.90, 1.12, 1.00],
    swash: { len: 1.60, lift: 0.26, width: 0.0986, curve: 0.12 },
    note: '九曲游龙 · 飞墨缠绕',
  },

  // 6. 宋韵合文签：端庄典雅、疏朗有致
  //    复用毛草但保守参数（几乎不压缩、正字距）→ 与一笔签形成"疏/密"对比
  //    （字距从 +0.02 收回到 -0.10，正字距会让整体太散、不像签名）
  shanshui: {
    family: 'LiuJianMaoCao',
    scaleX: 1.34,
    scaleY: 0.88,
    slant: -12,
    gap: -0.10,
    rise: 0.03,
    sizeRatio: 0.58,
    perChar: [1.10, 0.96, 1.06, 0.98],
    swash: { len: 1.25, lift: 0.12, width: 0.0748, curve: 0.09 },
    note: '古印花押 · 远山云水',
  },

  // 7. 簪花回鸾签：端正温婉、回环婉转
  //    行书 + 正向字距 + 上扬甩尾 → 温婉感
  //    （原用 MaShanZheng 楷书，但它是 354KB 最重的一款，为控体积改用行书）
  huaniao: {
    family: 'ZhiMangXing',
    scaleX: 1.42,
    scaleY: 0.84,
    slant: -16,
    gap: 0.0,
    rise: 0.06,
    sizeRatio: 0.60,
    perChar: [1.05, 0.96, 1.01, 0.97],
    swash: { len: 1.06, lift: 0.15, width: 0.0646, curve: 0.07 },
    note: '双翼回鸾 · 寒梅点缀',
  },

  // 8. 金融防伪签：刚硬规整、密织凌厉
  //    复用细宋但高压缩、强倾斜 → 与瘦金签形成"细瘦/压扁"对比
  //    （压缩从 1.56/0.74 收到 1.46/0.80，保证字可辨）
  fangwei: {
    family: 'ZCOOLXiaoWei',
    scaleX: 1.46,
    scaleY: 0.80,
    slant: -20,
    gap: -0.24,
    rise: 0.09,
    sizeRatio: 0.58,
    perChar: [1.08, 1.00, 1.05, 1.00],
    swash: { len: 1.50, lift: 0.18, width: 0.0782, curve: 0.025 },
    note: '密织底网 · 刚柔锁印',
  },
};

// 需要注册的字体族（去重）—— 5 款
const FONT_FAMILIES = [];
Object.keys(STYLES).forEach((k) => {
  const f = STYLES[k].family;
  if (FONT_FAMILIES.indexOf(f) < 0) FONT_FAMILIES.push(f);
});

module.exports = { STYLES, FONT_FAMILIES };

