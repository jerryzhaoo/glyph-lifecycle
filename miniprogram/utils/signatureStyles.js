// ==================== 艺术签流派配方（19 款字体全量预览版） ====================
//
// 几何参数原则（修复「字太大、穿模」问题后）：
//   1. scaleX 控制在 1.0~1.25（之前 1.3~1.7 过度横向拉伸，导致溢出画布）
//   2. scaleY 0.82~0.94（轻微压扁保留签名感，但不至于变形）
//   3. slant -9° ~ -19°（适度倾斜）
//   4. 字号由 measureText 实测宽度反推，不再靠估算
//
// 字体体积分布：分包 a-e 各 1.4~1.9MB

const W = 340;
const H = 165;

// 19 款字体：family → 显示信息（与 fontIndex 一致）
const FONT_LIST = [
  { family: 'FotoBangShu', cn: '仓耳周珂正大榜书', desc: '榜书·粗壮有锋芒', pkg: 'sig-a' },
  { family: 'YSFoXi', cn: '演示佛系体', desc: '古拙·禅意', pkg: 'sig-a' },
  { family: 'HLXingShu', cn: '鸿雷行书简体', desc: '行书·流畅潇洒', pkg: 'sig-b' },
  { family: 'YSQiuHong', cn: '演示秋鸿楷', desc: '楷书·疏朗', pkg: 'sig-b' },
  { family: 'YSYouRan', cn: '演示悠然小楷', desc: '小楷·清雅闲适', pkg: 'sig-b' },
  { family: 'XinHuo', cn: '中华薪火体', desc: '厚重有力', pkg: 'sig-c' },
  { family: 'YSChunFeng', cn: '演示春风楷', desc: '楷书·温润', pkg: 'sig-c' },
  { family: 'YSXiaXing', cn: '演示夏行楷', desc: '行楷·灵动', pkg: 'sig-c' },
  { family: 'AliDaoLi', cn: '阿里妈妈刀隶体', desc: '隶书·刀刻感', pkg: 'sig-d' },
  { family: 'HLZhuoShu', cn: '鸿雷拙书简体', desc: '古拙手写', pkg: 'sig-d' },
  { family: 'JiangXiZhuo', cn: '江西拙楷', desc: '楷书·古拙', pkg: 'sig-d' },
  { family: 'ShouShu', cn: '手书体', desc: '手写·随意自然', pkg: 'sig-d' },
  { family: 'YFFeiYun', cn: '云峰飞云体', desc: '飞白·狂放', pkg: 'sig-d' },
  { family: 'AliDongFang', cn: '阿里妈妈东方大楷', desc: '大楷·端庄厚重', pkg: 'sig-e' },
  { family: 'FeiHuaSong', cn: '飞花宋体', desc: '宋体·清丽', pkg: 'sig-e' },
  { family: 'HouZunSong', cn: '猴尊宋体', desc: '宋体·骨力', pkg: 'sig-e' },
  { family: 'MuYao', cn: '沐瑶软笔手写体', desc: '软笔·圆润可爱', pkg: 'sig-e' },
  { family: 'SanJiXing', cn: '三极行楷简体粗', desc: '行楷·厚重凌厉', pkg: 'sig-e' },
  { family: 'YFHanChan', cn: '云峰寒蝉体', desc: '清瘦有锋', pkg: 'sig-e' },
];

// 8 个流派 → 各一款代表作字体 + 克制的几何参数
const STYLES = {
  // 1. 御玺一笔签：榜书，气势磅礴
  yibi: {
    family: 'FotoBangShu',
    scaleX: 1.16,
    scaleY: 0.88,
    slant: -13,
    gap: -0.20,
    rise: 0.05,
    perChar: [1.10, 0.97, 1.03, 1.00],
    swash: { len: 1.10, lift: 0.13, width: 0.055, curve: 0.04 },
    note: '首字统摄 · 龙尾回环',
  },
  // 2. 凌云剑锋签：行楷粗，凌厉
  shangwu: {
    family: 'SanJiXing',
    scaleX: 1.10,
    scaleY: 0.88,
    slant: -16,
    gap: -0.14,
    rise: 0.09,
    perChar: [1.06, 0.98, 1.04, 1.00],
    swash: { len: 1.35, lift: 0.18, width: 0.048, curve: 0.02 },
    note: '18° 仰角 · 破空长剑',
  },
  // 3. 兰亭行书签：行书，秀逸
  xingkai: {
    family: 'HLXingShu',
    scaleX: 1.08,
    scaleY: 0.92,
    slant: -11,
    gap: -0.10,
    rise: 0.03,
    perChar: [1.02, 1.00, 1.01, 1.00],
    swash: { len: 0.80, lift: 0.09, width: 0.042, curve: 0.05 },
    note: '晋韵流风 · 清朗俊逸',
  },
  // 4. 瘦金风骨签：寒蝉体，清瘦
  shoujin: {
    family: 'YFHanChan',
    scaleX: 1.02,
    scaleY: 0.94,
    slant: -8,
    gap: -0.04,
    rise: 0.02,
    perChar: [1.04, 0.98, 1.01, 1.00],
    swash: { len: 0.95, lift: 0.11, width: 0.036, curve: 0.03 },
    note: '铁画银钩 · 锋芒似剑',
  },
  // 5. 惊鸿狂草签：飞云体，狂放
  kuangcao: {
    family: 'YFFeiYun',
    scaleX: 1.22,
    scaleY: 0.84,
    slant: -19,
    gap: -0.28,
    rise: -0.02,
    perChar: [1.14, 0.94, 1.08, 1.00],
    swash: { len: 1.28, lift: 0.20, width: 0.062, curve: 0.09 },
    note: '九曲游龙 · 飞墨缠绕',
  },
  // 6. 宋韵合文签：佛系体，古雅
  shanshui: {
    family: 'YSFoXi',
    scaleX: 1.06,
    scaleY: 0.92,
    slant: -8,
    gap: -0.06,
    rise: 0.02,
    perChar: [1.06, 0.97, 1.02, 0.99],
    swash: { len: 1.00, lift: 0.10, width: 0.050, curve: 0.07 },
    note: '古印花押 · 远山云水',
  },
  // 7. 簪花回鸾签：手书体，温婉
  huaniao: {
    family: 'ShouShu',
    scaleX: 1.12,
    scaleY: 0.90,
    slant: -12,
    gap: 0.0,
    rise: 0.04,
    perChar: [1.03, 0.97, 1.00, 0.98],
    swash: { len: 0.88, lift: 0.12, width: 0.046, curve: 0.06 },
    note: '双翼回鸾 · 寒梅点缀',
  },
  // 8. 金融防伪签：刀隶体，规整凌厉
  fangwei: {
    family: 'AliDaoLi',
    scaleX: 1.15,
    scaleY: 0.88,
    slant: -15,
    gap: -0.16,
    rise: 0.06,
    perChar: [1.05, 1.00, 1.03, 1.00],
    swash: { len: 1.18, lift: 0.14, width: 0.052, curve: 0.02 },
    note: '密织底网 · 刚柔锁印',
  },
};

const FONT_FAMILIES = FONT_LIST.map((x) => x.family);

module.exports = { STYLES, FONT_LIST, FONT_FAMILIES, W, H };
