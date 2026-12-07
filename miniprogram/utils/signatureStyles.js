// ==================== 艺术签字体与几何配置（4 款） ====================
//
// 4 款字体覆盖完整 578 字符集（121 姓氏 + 445 名字用字），任何名字都能渲染。
// 取舍：字符覆盖完整优先于字体数量
//   （6 款时字符集只能到 297 字，常见名字会缺字变方块）
//
// 字体来源：FreeFronts 免费商用字体库 + Google Fonts
// 体积：4 款子集化后 base64 合计 1340 KB，全部内嵌主包（总 1961 KB / 2048 KB）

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
  // 芝麻行：行书流畅，温和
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
};

const FONT_FAMILIES = FONT_LIST.map((x) => x.family);

module.exports = { STYLES, FONT_LIST, FONT_FAMILIES, W, H };
