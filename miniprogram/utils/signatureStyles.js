// ==================== 艺术签字体与几何配置（4 款） ====================
//
// 4 款字体覆盖完整 578 字符集（121 姓氏 + 445 名字用字），任何名字都能渲染。
//
// 几何参数原则（重写版，解决「大小不一、有斜有正、高低不平」）：
//   1. 只保留三个参数：scaleX（横拉）、scaleY（纵压）、slant（倾斜）、gap（字距）
//   2. **去掉 rise（逐字上下起伏）** —— 之前字高低不平的根源
//   3. **去掉 perChar（逐字大小系数）** —— 之前大小离谱的根源
//   4. 倾斜角统一收敛到 -4° ~ -9°（之前 -11° ~ -19° 太斜）
//   5. 每个字的实际字号由渲染器按「统一墨迹高度」反推，不靠系数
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
const STYLES = {
  // 芝麻行：行书流畅，温和
  zhimangxing: {
    family: 'ZhiMangXing',
    scaleX: 1.04,
    scaleY: 0.96,
    slant: -6,
    gap: -0.06,
    note: '行云流水 · 清朗俊逸',
  },
  // 柳尖毛草：连笔签名感最强
  liujianmaocao: {
    family: 'LiuJianMaoCao',
    scaleX: 1.06,
    scaleY: 0.95,
    slant: -7,
    gap: -0.10,
    note: '连笔潇洒 · 一气呵成',
  },
  // 鸿雷拙书简体：古拙放纵（字体本身就很张扬，参数要收敛）
  hlzhuoshu: {
    family: 'HLZhuoShu',
    scaleX: 1.02,
    scaleY: 0.97,
    slant: -5,
    gap: -0.05,
    note: '古拙放纵 · 手写随性',
  },
  // 演示夏行楷：骨力凌厉（字体本身端正，可略增横拉）
  ysxiaxing: {
    family: 'YSXiaXing',
    scaleX: 1.08,
    scaleY: 0.95,
    slant: -8,
    gap: -0.08,
    note: '骨力遒劲 · 锋棱分明',
  },
};

const FONT_FAMILIES = FONT_LIST.map((x) => x.family);

module.exports = { STYLES, FONT_LIST, FONT_FAMILIES, W, H };
