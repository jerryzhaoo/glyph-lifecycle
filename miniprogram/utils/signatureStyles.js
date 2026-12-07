// ==================== 艺术签流派配方（6 款字体 = 6 个按钮） ====================
//
// 每个按钮就是一款字体（用户要求）。key 与 nameData.js 的 SIGNATURE_STYLES[].id 一致。
//
// 保留的 6 款字体：
//   演示佛系体     YSFoXi         古拙·禅意
//   演示悠然小楷   YSYouRan       小楷·清雅闲适
//   演示夏行楷     YSXiaXing      行楷·灵动
//   鸿雷拙书简体   HLZhuoShu      古拙手写
//   芝麻行         ZhiMangXing    行书·流畅潇洒
//   柳尖毛草       LiuJianMaoCao  毛草·连笔签名
//
// 字体来源：FreeFronts 免费商用字体库 + Google Fonts
// 6 款子集化后 base64 合计 2813 KB，分装 3 个分包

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

// key = nameData 的 style.id，每款字体一套签名几何参数
const STYLES = {
  // 演示佛系体：古拙禅意，端庄不张扬
  ysfoxi: {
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
  // 演示悠然小楷：清雅瘦劲
  ysyouran: {
    family: 'YSYouRan',
    scaleX: 1.02,
    scaleY: 0.94,
    slant: -6,
    gap: -0.04,
    rise: 0.02,
    perChar: [1.04, 0.98, 1.01, 1.00],
    swash: { len: 0.95, lift: 0.11, width: 0.036, curve: 0.03 },
    note: '铁画银钩 · 锋芒似剑',
  },
  // 演示夏行楷：骨力凌厉
  ysxiaxing: {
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
  // 鸿雷拙书简体：古拙放纵
  hlzhuoshu: {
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
  // 芝麻行：行书流畅
  zhimangxing: {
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
  // 柳尖毛草：连笔签名感最强
  liujianmaocao: {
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
};

const FONT_FAMILIES = FONT_LIST.map((x) => x.family);

module.exports = { STYLES, FONT_LIST, FONT_FAMILIES, W, H };
