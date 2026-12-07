// ==================== 艺术签字体与几何配置（3 款签名字体） ====================
//
// 字体清单（用户已获授权）：
//   经典个性签名   叶根友疾风体    116 KB  一笔连笔签名 —— 真正的「一笔签」
//   Aa温柔         汉美胡同        215 KB  自然手写
//   阿美手写       FlexiFont       177 KB  手写楷意
//
// 为什么换掉之前的 4 款书法字体：
//   之前的柳尖毛草/芝麻行等属于「书法字帖字体」，每个字独立成型，
//   实测 GSUB 连字表 = 0，没有任何跨字连笔结构，做不出「一笔签」。
//   签名字体是专门为签名设计的，字形自带连笔与收笔延伸。
//
// 几何参数极简化：
//   签名字体本身已经设计好了字形比例和连笔，
//   不需要横拉/倾斜/缩放这些「人工签名感」补偿，那样反而破坏设计。
//   scaleX = 1.0, slant = 0, gap 轻微收紧即可。

const W = 340;
const H = 165;

const FONT_LIST = [
  { family: 'JingDianSign', cn: '经典个性签名', desc: '一笔连笔 · 签名首选' },
  { family: 'WenRou', cn: 'Aa温柔', desc: '自然手写 · 温润流畅' },
  { family: 'AMei', cn: '阿美手写', desc: '手写楷意 · 端正清楚' },
];

// key = nameData 的 style.id
const STYLES = {
  // 经典个性签名：一笔连笔，字形本身已是签名，不做任何变形
  jingdiansign: {
    family: 'JingDianSign',
    visualScale: 1.00,
    scaleX: 1.00,
    slant: 0,
    gap: -0.10,
    note: '一笔连笔 · 气脉贯通',
  },
  // Aa温柔：自然手写，字距稍松
  wenrou: {
    family: 'WenRou',
    visualScale: 1.00,
    scaleX: 1.00,
    slant: 0,
    gap: -0.06,
    note: '温润流畅 · 自然洒脱',
  },
  // 阿美手写：楷意端正
  amei: {
    family: 'AMei',
    visualScale: 1.00,
    scaleX: 1.00,
    slant: 0,
    gap: -0.05,
    note: '手写楷意 · 端正清朗',
  },
};

const FONT_FAMILIES = FONT_LIST.map((x) => x.family);

module.exports = { STYLES, FONT_LIST, FONT_FAMILIES, W, H };
