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
  "id": "jingdiansign",
  "name": "经典个性签名",
  "subtitle": "一笔连笔 · 气脉贯通",
  "tag": "镇店爆款",
  "fontClass": "font-brush-cao",
  "fontFamily": "JingDianSign",
  "slantDeg": 0,
  "letterSpacing": "-0.04em",
  "strokeWeightRatio": 1.0,
  "flourishType": "imperial_loop",
  "description": "一笔连笔的签名字体，字与字之间笔势连贯、气脉贯通，最接近真实的手写签名。",
  "suitableFor": "商务合同 / 企业家签批 / 权威文件"
 },
 {
  "id": "onestroke",
  "name": "一笔连笔",
  "subtitle": "一笔贯穿 · 铁线穿珠",
  "tag": "算法生成",
  "fontClass": "font-brush-cao",
  "fontFamily": "JingDianSign",
  "slantDeg": 0,
  "letterSpacing": "-0.10em",
  "strokeWeightRatio": 1.05,
  "flourishType": "dragon_wild",
  "description": "在字形下方生成一条贯穿全幅的可变宽度笔画，起笔带回锋顿点、收笔成尖锋，字压在线之上形成一笔写就的气象。",
  "suitableFor": "艺术签名 / 收藏落款 / 视觉冲击"
 },
 {
  "id": "wenrou",
  "name": "Aa温柔",
  "subtitle": "温润流畅 · 自然洒脱",
  "tag": "自然手写",
  "fontClass": "font-brush-xing",
  "fontFamily": "WenRou",
  "slantDeg": 0,
  "letterSpacing": "-0.02em",
  "strokeWeightRatio": 1.0,
  "flourishType": "orchid_silk",
  "description": "自然手写风格，笔画温润流畅，字距舒展，像随手写下的名字。",
  "suitableFor": "日常高频 / 私人落款 / 藏书题签"
 },
 {
  "id": "amei",
  "name": "阿美手写",
  "subtitle": "手写楷意 · 端正清朗",
  "tag": "端正清楚",
  "fontClass": "font-brush-kai",
  "fontFamily": "AMei",
  "slantDeg": 0,
  "letterSpacing": "0em",
  "strokeWeightRatio": 1.0,
  "flourishType": "ink_wash",
  "description": "手写楷意，字形端正清楚，易认易读，适合需要辨识度的正式落款。",
  "suitableFor": "证件签署 / 公文落款 / 清晰易读"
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
