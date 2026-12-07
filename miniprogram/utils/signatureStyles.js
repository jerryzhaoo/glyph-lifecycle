// ==================== 艺术签字体与几何配置（3 款字体 + 1 个算法样式） ====================
//
// 字体清单（用户已获授权）：
//   经典个性签名   叶根友疾风体    116 KB  一笔连笔签名
//   Aa温柔         汉美胡同        215 KB  自然手写
//   阿美手写       FlexiFont       177 KB  手写楷意
//
// 算法样式：
//   一笔连笔       基于「经典个性签名」+ 贯穿笔画算法
//                  在字形下方画一条可变宽度的贯穿笔画（起笔有钩、收笔成尖），
//                  字压在线上面，形成笔画穿过的层次。
//
// 几何参数极简化：
//   签名字体本身已经设计好了字形比例和连笔，
//   不需要横拉/倾斜/缩放这些「人工签名感」补偿，那样反而破坏设计。

const W = 340;
const H = 165;

const FONT_LIST = [
  { family: 'JingDianSign', cn: '经典个性签名', desc: '一笔连笔 · 签名首选' },
  { family: 'WenRou', cn: 'Aa温柔', desc: '自然手写 · 温润流畅' },
  { family: 'AMei', cn: '阿美手写', desc: '手写楷意 · 端正清楚' },
];

// key = nameData 的 style.id
const STYLES = {
  // 经典个性签名：字体自带连笔
  jingdiansign: {
    family: 'JingDianSign',
    visualScale: 1.00,
    scaleX: 1.00,
    slant: 0,
    gap: -0.12,
    note: '一笔连笔 · 气脉贯通',
  },
  // 一笔连笔：算法加成 —— 贯穿笔画 + 逐字上升
  onestroke: {
    family: 'JingDianSign',
    visualScale: 1.00,
    scaleX: 1.00,
    slant: 0,
    gap: -0.26,        // 字距更紧，让字咬合成一体
    rise: 0.055,       // 逐字上升，沿贯穿笔画斜度排布
    oneStroke: true,
    oneStrokeOverhang: 0.30,  // 起笔超出首字左侧
    oneStrokeTail: 0.60,      // 收笔超出末字右侧
    oneStrokeWidth: 0.052,    // 笔画最大粗细（字高的比例）
    note: '一笔贯穿 · 铁线穿珠',
  },
  // Aa温柔：自然手写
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
