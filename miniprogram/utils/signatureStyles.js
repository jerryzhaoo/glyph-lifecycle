// ==================== 艺术签字体与流派配置 ====================
//
// 字体清单（用户 2026-12 指定保留的 6 款免费商用字体）：
//   演示佛系体     YSFoXi         古拙·禅意
//   演示悠然小楷   YSYouRan       小楷·清雅闲适
//   演示夏行楷     YSXiaXing      行楷·灵动
//   鸿雷拙书简体   HLZhuoShu      古拙手写
//   芝麻行         ZhiMangXing    行书·流畅潇洒   （原截图上的「芝麻街」）
//   柳尖毛草       LiuJianMaoCao  毛草·连笔签名   （原截图上的「奶油毛毛」）
//
// 其余 13 款已移除（飞花宋体/猴尊宋体/阿里妈妈系列/各类楷书等，
// 因为字形过于接近印刷体，不适合做艺术签）。
//
// 字体来源：FreeFronts 免费商用中文字体库 + Google Fonts
// 体积：6 款子集化后 base64 合计 2813 KB，分装 3 个分包（每包 ≤2MB）

const W = 340;
const H = 165;

const FONT_LIST = [
  { family: 'YSFoXi', cn: '演示佛系体', desc: '古拙·禅意', pkg: 'sig-a' },
  { family: 'YSYouRan', cn: '演示悠然小楷', desc: '小楷·清雅闲适', pkg: 'sig-a' },
  { family: 'YSXiaXing', cn: '演示夏行楷', desc: '行楷·灵动', pkg: 'sig-b' },
  { family: 'HLZhuoShu', cn: '鸿雷拙书简体', desc: '古拙手写', pkg: 'sig-b' },
  { family: 'ZhiMangXing', cn: '芝麻行', desc: '行书·流畅潇洒', pkg: 'sig-c' },
  { family: 'LiuJianMaoCao', cn: '柳尖毛草', desc: '毛草·连笔签名', pkg: 'sig-c' },
];

// 8 个流派 → 从 6 款字体中分配（每款字体服务 1~2 个流派，靠几何参数区分）
const STYLES = {
  // 1. 御玺一笔签：气势磅礴 → 柳尖毛草（连笔最强）
  yibi: {
    family: 'LiuJianMaoCao',
    scaleX: 1.14,
    scaleY: 0.90,
    slant: -13,
    gap: -0.18,
    rise: 0.05,
    perChar: [1.10, 0.97, 1.03, 1.00],
    swash: { len: 1.10, lift: 0.13, width: 0.055, curve: 0.04 },
    note: '首字统摄 · 龙尾回环',
  },
  // 2. 凌云剑锋签：凌厉 → 演示夏行楷（行楷骨力）
  shangwu: {
    family: 'YSXiaXing',
    scaleX: 1.10,
    scaleY: 0.88,
    slant: -16,
    gap: -0.14,
    rise: 0.09,
    perChar: [1.06, 0.98, 1.04, 1.00],
    swash: { len: 1.35, lift: 0.18, width: 0.048, curve: 0.02 },
    note: '18° 仰角 · 破空长剑',
  },
  // 3. 兰亭行书签：秀逸 → 芝麻行（行书本体）
  xingkai: {
    family: 'ZhiMangXing',
    scaleX: 1.08,
    scaleY: 0.92,
    slant: -11,
    gap: -0.10,
    rise: 0.03,
    perChar: [1.02, 1.00, 1.01, 1.00],
    swash: { len: 0.80, lift: 0.09, width: 0.042, curve: 0.05 },
    note: '晋韵流风 · 清朗俊逸',
  },
  // 4. 瘦金风骨签：清瘦 → 演示悠然小楷
  shoujin: {
    family: 'YSYouRan',
    scaleX: 1.02,
    scaleY: 0.94,
    slant: -8,
    gap: -0.04,
    rise: 0.02,
    perChar: [1.04, 0.98, 1.01, 1.00],
    swash: { len: 0.95, lift: 0.11, width: 0.036, curve: 0.03 },
    note: '铁画银钩 · 锋芒似剑',
  },
  // 5. 惊鸿狂草签：狂放 → 鸿雷拙书简体（古拙放纵）
  kuangcao: {
    family: 'HLZhuoShu',
    scaleX: 1.22,
    scaleY: 0.84,
    slant: -19,
    gap: -0.28,
    rise: -0.02,
    perChar: [1.14, 0.94, 1.08, 1.00],
    swash: { len: 1.28, lift: 0.20, width: 0.062, curve: 0.09 },
    note: '九曲游龙 · 飞墨缠绕',
  },
  // 6. 宋韵合文签：古雅 → 演示佛系体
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
  // 7. 簪花回鸾签：温婉 → 柳尖毛草（柔和参数）
  huaniao: {
    family: 'LiuJianMaoCao',
    scaleX: 1.06,
    scaleY: 0.93,
    slant: -9,
    gap: 0.0,
    rise: 0.04,
    perChar: [1.03, 0.97, 1.00, 0.98],
    swash: { len: 0.88, lift: 0.12, width: 0.046, curve: 0.06 },
    note: '双翼回鸾 · 寒梅点缀',
  },
  // 8. 金融防伪签：规整凌厉 → 演示夏行楷（强压缩）
  fangwei: {
    family: 'YSXiaXing',
    scaleX: 1.18,
    scaleY: 0.86,
    slant: -15,
    gap: -0.20,
    rise: 0.06,
    perChar: [1.05, 1.00, 1.03, 1.00],
    swash: { len: 1.18, lift: 0.14, width: 0.052, curve: 0.02 },
    note: '密织底网 · 刚柔锁印',
  },
};

const FONT_FAMILIES = FONT_LIST.map((x) => x.family);

module.exports = { STYLES, FONT_LIST, FONT_FAMILIES, W, H };
