// ==================== 基础真实数据（由 extractNameData.cjs 从旧产物提取，勿手改） ====================
// 起名/打分/英文名/八字已迁移到 realNamingEngine.js + baziEngine.js + hanziLib.js + pinyinData.js
// 本文件只保留：性格标签 / 时辰 / 姓氏拼音 / 艺术签流派 / 宣纸主题
module.exports = {
  PERSONALITY_TRAIT_TAGS: [
 {
  "tag": "勇敢坚毅",
  "desc": "果敢无畏 · 破浪前行",
  "wuxingAffinity": "金"
 },
 {
  "tag": "热情自信",
  "desc": "光芒四射 · 蓬勃向上",
  "wuxingAffinity": "火"
 },
 {
  "tag": "独立清醒",
  "desc": "外柔内刚 · 不随波逐流",
  "wuxingAffinity": "木"
 },
 {
  "tag": "沉稳内敛",
  "desc": "泰山崩于前而色不变",
  "wuxingAffinity": "土"
 },
 {
  "tag": "敏锐聪慧",
  "desc": "洞若观火 · 才思敏捷",
  "wuxingAffinity": "水"
 },
 {
  "tag": "豁达通透",
  "desc": "胸怀旷达 · 乐观自在",
  "wuxingAffinity": "水"
 },
 {
  "tag": "温润谦和",
  "desc": "如沐春风 · 谦谦君子",
  "wuxingAffinity": "木"
 },
 {
  "tag": "浪漫诗意",
  "desc": "心有星河 · 审美高雅",
  "wuxingAffinity": "火"
 }
],
  SHICHEN_OPTIONS: [
 {
  "id": "zi",
  "label": "子时",
  "timeRange": "23:00-01:00",
  "dizhi": "子水",
  "wuxing": "水"
 },
 {
  "id": "chou",
  "label": "丑时",
  "timeRange": "01:00-03:00",
  "dizhi": "丑土",
  "wuxing": "土"
 },
 {
  "id": "yin",
  "label": "寅时",
  "timeRange": "03:00-05:00",
  "dizhi": "寅木",
  "wuxing": "木"
 },
 {
  "id": "mao",
  "label": "卯时",
  "timeRange": "05:00-07:00",
  "dizhi": "卯木",
  "wuxing": "木"
 },
 {
  "id": "chen",
  "label": "辰时",
  "timeRange": "07:00-09:00",
  "dizhi": "辰土",
  "wuxing": "土"
 },
 {
  "id": "si",
  "label": "巳时",
  "timeRange": "09:00-11:00",
  "dizhi": "巳火",
  "wuxing": "火"
 },
 {
  "id": "wu",
  "label": "午时",
  "timeRange": "11:00-13:00",
  "dizhi": "午火",
  "wuxing": "火"
 },
 {
  "id": "wei",
  "label": "未时",
  "timeRange": "13:00-15:00",
  "dizhi": "未土",
  "wuxing": "土"
 },
 {
  "id": "shen",
  "label": "申时",
  "timeRange": "15:00-17:00",
  "dizhi": "申金",
  "wuxing": "金"
 },
 {
  "id": "you",
  "label": "酉时",
  "timeRange": "17:00-19:00",
  "dizhi": "酉金",
  "wuxing": "金"
 },
 {
  "id": "xu",
  "label": "戌时",
  "timeRange": "19:00-21:00",
  "dizhi": "戌土",
  "wuxing": "土"
 },
 {
  "id": "hai",
  "label": "亥时",
  "timeRange": "21:00-23:00",
  "dizhi": "亥水",
  "wuxing": "水"
 }
],
  SURNAME_PINYIN_MAP: {
 "赵": "zhào",
 "钱": "qián",
 "孙": "sūn",
 "李": "lǐ",
 "周": "zhōu",
 "吴": "wú",
 "郑": "zhèng",
 "王": "wáng",
 "林": "lín",
 "苏": "sū",
 "沈": "shěn",
 "陆": "lù",
 "顾": "gù",
 "陈": "chén",
 "张": "zhāng",
 "宋": "sòng",
 "叶": "yè",
 "许": "xǔ",
 "江": "jiāng",
 "谢": "xiè",
 "温": "wēn",
 "白": "bái",
 "秦": "qín"
},
  SIGNATURE_STYLES: [
 {
  "id": "ysfoxi",
  "name": "演示佛系体",
  "subtitle": "古拙·禅意",
  "tag": "古雅",
  "fontClass": "font-brush-kai",
  "fontFamily": "YSFoXi",
  "slantDeg": -8,
  "letterSpacing": "-0.04em",
  "strokeWeightRatio": 1.05,
  "flourishType": "ink_wash",
  "description": "古拙禅意笔意，横画沉厚、转折圆融，适合雅致落款与静气题签。",
  "suitableFor": "雅集题签 / 书房落款 / 禅意文案"
 },
 {
  "id": "ysyouran",
  "name": "演示悠然小楷",
  "subtitle": "小楷·清雅闲适",
  "tag": "清秀",
  "fontClass": "font-serif-cn",
  "fontFamily": "YSYouRan",
  "slantDeg": -6,
  "letterSpacing": "0.02em",
  "strokeWeightRatio": 0.88,
  "flourishType": "slender_gold",
  "description": "悠然小楷清雅端正，笔画细劲、结构疏朗，如旧时信札手迹。",
  "suitableFor": "信札落款 / 证书签名 / 高冷极简"
 },
 {
  "id": "ysxiaxing",
  "name": "演示夏行楷",
  "subtitle": "行楷·灵动",
  "tag": "骨力",
  "fontClass": "font-brush-xing",
  "fontFamily": "YSXiaXing",
  "slantDeg": -13,
  "letterSpacing": "-0.08em",
  "strokeWeightRatio": 1.1,
  "flourishType": "sword_slash",
  "description": "夏行楷笔势灵动，粗细对比强烈，起收笔锋棱分明，劲道十足。",
  "suitableFor": "商务签批 / 投资协议 / 个人IP"
 },
 {
  "id": "hlzhuoshu",
  "name": "鸿雷拙书简体",
  "subtitle": "古拙手写",
  "tag": "个性",
  "fontClass": "font-brush-cao",
  "fontFamily": "HLZhuoShu",
  "slantDeg": -15,
  "letterSpacing": "-0.10em",
  "strokeWeightRatio": 1.15,
  "flourishType": "dragon_wild",
  "description": "鸿雷拙书古拙放纵，字形大小错落、墨色浓重，带手写随性味道。",
  "suitableFor": "艺术创作 / 潮牌主理 / 手写落款"
 },
 {
  "id": "zhimangxing",
  "name": "芝麻行",
  "subtitle": "行书·流畅潇洒",
  "tag": "儒雅",
  "fontClass": "font-brush-xing",
  "fontFamily": "ZhiMangXing",
  "slantDeg": -11,
  "letterSpacing": "-0.06em",
  "strokeWeightRatio": 1.0,
  "flourishType": "orchid_silk",
  "description": "芝麻行书流畅潇洒，字间游丝映带，如行云流水一气呵成。",
  "suitableFor": "日常高频 / 公文签署 / 藏书题签"
 },
 {
  "id": "liujianmaocao",
  "name": "柳尖毛草",
  "subtitle": "毛草·连笔签名",
  "tag": "镇店爆款",
  "fontClass": "font-brush-cao",
  "fontFamily": "LiuJianMaoCao",
  "slantDeg": -14,
  "letterSpacing": "-0.09em",
  "strokeWeightRatio": 1.08,
  "flourishType": "imperial_loop",
  "description": "柳尖毛草自带连笔与甩尾结构，字字紧咬成一体，签名感最强。",
  "suitableFor": "商务合同 / 企业家签批 / 权威文件"
 }
],
  PAPER_THEMES: [
 {
  "id": "xuan",
  "name": "泾县熟宣",
  "subtitle": "温润米白 · 经典书卷",
  "bgHex": "#FAF6EE",
  "borderHex": "#E2D9C5",
  "defaultInk": "nongmo",
  "textSubtle": "#78716C"
 },
 {
  "id": "sujin",
  "name": "洒金笺纸",
  "subtitle": "宫廷金粟 · 吉庆雅致",
  "bgHex": "#F5EAD6",
  "borderHex": "#D8BE8E",
  "defaultInk": "nongmo",
  "textSubtle": "#7C6846"
 },
 {
  "id": "xuanhei",
  "name": "徽墨乌金",
  "subtitle": "玄黑底金 · 尊贵现代",
  "bgHex": "#181615",
  "borderHex": "#3A3227",
  "defaultInk": "liujin",
  "textSubtle": "#A8A29E"
 },
 {
  "id": "tianqing",
  "name": "汝窑天青",
  "subtitle": "雨过天青 · 宋韵极简",
  "bgHex": "#E5EFEA",
  "borderHex": "#BDD1C7",
  "defaultInk": "nongmo",
  "textSubtle": "#4E6E62"
 }
],
};
