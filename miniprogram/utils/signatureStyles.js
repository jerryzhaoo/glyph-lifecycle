// ==================== 艺术签流派配方（19 款字体全量预览版） ====================
//
// 目的：把已下载的 19 款免费商用艺术字体全部接进小程序，供真机预览挑选。
//
// 设计：
//   - 8 个「流派」保留，但每款字体都被分配到一个流派
//   - 同时提供一个「字体列表」模式，可以直接切换 19 款字体看效果
//   - 上线前需要精简（19 款字体 8.4MB，虽然分包能承载，但加载慢）
//
// 字体体积分布：分包 a-e 各 1.4~1.9MB

const W = 340;
const H = 165;

// 19 款字体：family → 显示信息（与 fontIndex 一致）
const FONT_LIST = [
  { family: 'FotoBangShu', cn: '仓耳周珂正大榜书', desc: '榜书·粗壮有锋芒', pkg: 'sig-a' },
  { family: 'YSFoXi', cn: '演示佛系体', desc: '古拙·禅意', pkg: 'sig-a' },
  { family: 'YSQiuHong', cn: '演示秋鸿楷', desc: '楷书·疏朗', pkg: 'sig-b' },
  { family: 'YSYouRan', cn: '演示悠然小楷', desc: '小楷·清雅闲适', pkg: 'sig-b' },
  { family: 'HLXingShu', cn: '鸿雷行书简体', desc: '行书·流畅潇洒', pkg: 'sig-b' },
  { family: 'YSXiaXing', cn: '演示夏行楷', desc: '行楷·灵动', pkg: 'sig-c' },
  { family: 'YSChunFeng', cn: '演示春风楷', desc: '楷书·温润', pkg: 'sig-c' },
  { family: 'YFFeiYun', cn: '云峰飞云体', desc: '飞白·狂放', pkg: 'sig-c' },
  { family: 'XinHuo', cn: '中华薪火体', desc: '厚重有力', pkg: 'sig-d' },
  { family: 'ShouShu', cn: '手书体', desc: '手写·随意自然', pkg: 'sig-d' },
  { family: 'HLZhuoShu', cn: '鸿雷拙书简体', desc: '古拙手写', pkg: 'sig-d' },
  { family: 'JiangXiZhuo', cn: '江西拙楷', desc: '楷书·古拙', pkg: 'sig-d' },
  { family: 'AliDaoLi', cn: '阿里妈妈刀隶体', desc: '隶书·刀刻感', pkg: 'sig-d' },
  { family: 'AliDongFang', cn: '阿里妈妈东方大楷', desc: '大楷·端庄厚重', pkg: 'sig-e' },
  { family: 'YFHanChan', cn: '云峰寒蝉体', desc: '清瘦有锋', pkg: 'sig-e' },
  { family: 'MuYao', cn: '沐瑶软笔手写体', desc: '软笔·圆润可爱', pkg: 'sig-e' },
  { family: 'SanJiXing', cn: '三极行楷简体粗', desc: '行楷·厚重凌厉', pkg: 'sig-e' },
  { family: 'FeiHuaSong', cn: '飞花宋体', desc: '宋体·清丽', pkg: 'sig-e' },
  { family: 'HouZunSong', cn: '猴尊宋体', desc: '宋体·骨力', pkg: 'sig-e' },
];

// 8 个流派 → 各分配一款代表作字体 + 独立几何参数
// （预览阶段：每个流派一款不同字体，保证差异明显）
const STYLES = {
  // 1. 御玺一笔签：气势磅礴
  yibi: {
    family: 'FotoBangShu',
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
  // 2. 凌云剑锋签：凌厉
  shangwu: {
    family: 'SanJiXing',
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
  // 3. 兰亭行书签：秀逸
  xingkai: {
    family: 'HLXingShu',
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
  // 4. 瘦金风骨签：清瘦
  shoujin: {
    family: 'YFHanChan',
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
  // 5. 惊鸿狂草签：狂放
  kuangcao: {
    family: 'YFFeiYun',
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
  // 6. 宋韵合文签：古雅
  shanshui: {
    family: 'YSFoXi',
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
  // 7. 簪花回鸾签：温婉
  huaniao: {
    family: 'ShouShu',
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
  // 8. 金融防伪签：规整凌厉
  fangwei: {
    family: 'AliDaoLi',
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

const FONT_FAMILIES = FONT_LIST.map((x) => x.family);

module.exports = { STYLES, FONT_LIST, FONT_FAMILIES, W, H };
