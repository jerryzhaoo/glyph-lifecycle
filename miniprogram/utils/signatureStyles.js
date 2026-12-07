// ==================== 艺术签字体与几何配置（4 款） ====================
//
// 目标：跨字体视觉大小高度统一，且字形不变形。
//
// 关键参数结论（实测扫描得出）：
//   gap 收紧到 -0.35 ~ -0.40 是解决「字太小 / 被纵向拉长」的核心。
//
//   原因：画布 340×165，3 个汉字横排。字若接近正方形，三个并排要 465px，
//   超出 340px 的可用宽度，所以字号必然被压小；字号小 → 字高不够 →
//   渲染器用 dY 拉高补偿 → 字形瘦长。
//
//   收紧字距后字号明显变大，dY 自然逼近 1.0：
//     芝麻行    gap -0.20 → dY 1.29    |  gap -0.40 → dY 1.09
//     柳尖毛草  gap -0.20 → dY 1.33    |  gap -0.40 → dY 1.13
//     演示夏行楷 gap -0.20 → dY 1.87    |  gap -0.40 → dY 1.58
//
//   签名本来就该「字字紧咬成一体」，负字距符合设计意图，不是妥协。
//
// 斜度统一收敛到 -4° ~ -6°（之前 -11°~-19° 太歪）
//
// 字体来源：FreeFronts 免费商用字体库 + Google Fonts
// 体积：4 款子集化后 base64 合计 1340 KB，全部内嵌主包（总 1958 KB / 2048 KB）

const W = 340;
const H = 165;

const FONT_LIST = [
  { family: 'ZhiMangXing', cn: '芝麻行', desc: '行书·流畅潇洒' },
  { family: 'LiuJianMaoCao', cn: '柳尖毛草', desc: '毛草·连笔签名' },
  { family: 'HLZhuoShu', cn: '鸿雷拙书简体', desc: '古拙手写' },
  { family: 'YSXiaXing', cn: '演示夏行楷', desc: '行楷·灵动' },
];

// key = nameData 的 style.id
// 不设 scaleY：纵向由渲染器按字体墨迹比例自动补偿，保证视觉统一
// scaleX 全部收敛到 1.0 —— 横向拉伸会让字变胖，破坏字形比例
const STYLES = {
  // 芝麻行：行书流畅
  zhimangxing: {
    family: 'ZhiMangXing',
    scaleX: 1.00,
    slant: -4,
    gap: -0.38,
    note: '行云流水 · 清朗俊逸',
  },
  // 柳尖毛草：连笔签名感最强
  liujianmaocao: {
    family: 'LiuJianMaoCao',
    scaleX: 1.00,
    slant: -5,
    gap: -0.38,
    note: '连笔潇洒 · 一气呵成',
  },
  // 鸿雷拙书简体：字形满、笔势张扬
  hlzhuoshu: {
    family: 'HLZhuoShu',
    scaleX: 1.00,
    slant: -4,
    gap: -0.36,
    note: '古拙放纵 · 手写随性',
  },
  // 演示夏行楷：字形最瘦，字距再紧一点
  ysxiaxing: {
    family: 'YSXiaXing',
    scaleX: 1.00,
    slant: -5,
    gap: -0.42,
    note: '骨力遒劲 · 锋棱分明',
  },
};

const FONT_FAMILIES = FONT_LIST.map((x) => x.family);

module.exports = { STYLES, FONT_LIST, FONT_FAMILIES, W, H };
