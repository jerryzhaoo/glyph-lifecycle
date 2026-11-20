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
  "id": "yibi",
  "name": "御玺一笔签",
  "subtitle": "首字统摄 · 龙尾回环",
  "tag": "镇店爆款",
  "fontClass": "font-brush-xing",
  "slantDeg": -10,
  "letterSpacing": "-0.06em",
  "strokeWeightRatio": 1.08,
  "flourishType": "imperial_loop",
  "description": "首字苍劲破阵统摄全局，字间气脉相咬，末笔拉出360°黄金椭圆龙尾回环护印。",
  "suitableFor": "商务合同 / 企业家签批 / 权威文件"
 },
 {
  "id": "shangwu",
  "name": "凌云剑锋签",
  "subtitle": "18°仰角 · 破空长剑",
  "tag": "高管首选",
  "fontClass": "font-brush-cao",
  "slantDeg": -16,
  "letterSpacing": "-0.08em",
  "strokeWeightRatio": 1,
  "flourishType": "sword_slash",
  "description": "18°陡峭阶梯仰角冲刺，刀锋切入、折线硬朗，末笔如长剑出鞘直刺苍穹。",
  "suitableFor": "总裁签批 / 投资协议 / 个人IP"
 },
 {
  "id": "xingkai",
  "name": "兰亭行书签",
  "subtitle": "晋韵流风 · 清朗俊逸",
  "tag": "儒雅清晰",
  "fontClass": "font-brush-kai",
  "slantDeg": -4,
  "letterSpacing": "0.01em",
  "strokeWeightRatio": 1.12,
  "flourishType": "orchid_silk",
  "description": "取王羲之《兰亭序》行书笔意，字字俊朗清晰而空中游丝映带，底部竹叶藏锋托底。",
  "suitableFor": "日常高频 / 公文签署 / 藏书题签"
 },
 {
  "id": "shoujin",
  "name": "瘦金风骨签",
  "subtitle": "铁画银钩 · 锋芒似剑",
  "tag": "VIP典藏",
  "fontClass": "font-serif-cn",
  "slantDeg": -6,
  "letterSpacing": "0.04em",
  "strokeWeightRatio": 0.82,
  "flourishType": "slender_gold",
  "description": "仿宋徽宗瘦金体法度，撇如匕首、捺如切刀，收笔带锐利鹤膝顿角与长掠银钩。",
  "suitableFor": "艺术落款 / 证书签名 / 高冷极简"
 },
 {
  "id": "kuangcao",
  "name": "惊鸿狂草签",
  "subtitle": "九曲游龙 · 飞墨缠绕",
  "tag": "个性张扬",
  "fontClass": "font-brush-cao",
  "slantDeg": -14,
  "letterSpacing": "-0.10em",
  "strokeWeightRatio": 1.2,
  "flourishType": "dragon_wild",
  "description": "取怀素狂草神韵，大小倾侧对比强烈，九曲游龙墨线翻滚贯通并伴随飞白墨点。",
  "suitableFor": "艺术创作 / 潮牌主理 / 演艺签名"
 },
 {
  "id": "shanshui",
  "name": "宋韵合文签",
  "subtitle": "古印花押 · 远山云水",
  "tag": "国潮雅致",
  "fontClass": "font-brush-xing",
  "slantDeg": -5,
  "letterSpacing": "0.02em",
  "strokeWeightRatio": 1.05,
  "flourishType": "cloud_seal",
  "description": "借鉴宋代名士花押合文，字形高低错落如奇峰怪石，首尾化作远山流云与沧海。",
  "suitableFor": "微信头像 / 书画题跋 / 文创周边"
 },
 {
  "id": "huaniao",
  "name": "簪花回鸾签",
  "subtitle": "双翼回鸾 · 寒梅点缀",
  "tag": "女神高赞",
  "fontClass": "font-brush-kai",
  "slantDeg": -4,
  "letterSpacing": "0.02em",
  "strokeWeightRatio": 0.92,
  "flourishType": "phoenix_plum",
  "description": "起收笔呈S形凤凰展翅双翼回环曲线，笔触温婉灵动，尾梢点缀三朵朱砂寒梅。",
  "suitableFor": "手账落款 / 贺卡祝福 / 闺阁雅签"
 },
 {
  "id": "fangwei",
  "name": "金融防伪签",
  "subtitle": "密织底网 · 刚柔锁印",
  "tag": "银行/法务",
  "fontClass": "font-brush-xing",
  "slantDeg": -11,
  "letterSpacing": "-0.05em",
  "strokeWeightRatio": 1,
  "flourishType": "bank_weave",
  "description": "专为大额支票与法务合同设计，底部双轨交叉回锋形成防伪锁扣，极难被他人模仿。",
  "suitableFor": "银行卡背签 / 房产合同 / 股权文件"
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
