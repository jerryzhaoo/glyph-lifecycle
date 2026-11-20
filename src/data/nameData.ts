export type WuxingType = '木' | '火' | '土' | '金' | '水';

export type ClassicSourceType = '诗经' | '楚辞' | '唐诗' | '宋词' | '论语周易';

export type VibeTag =
  | '清雅脱俗'
  | '大气磅礴'
  | '温润如玉'
  | '书香知性'
  | '朗朗上口'
  | '星河浪漫';

export type PersonalityTraitTag =
  | '勇敢坚毅'
  | '热情自信'
  | '独立清醒'
  | '沉稳内敛'
  | '敏锐聪慧'
  | '豁达通透'
  | '温润谦和'
  | '浪漫诗意';

export const PERSONALITY_TRAIT_TAGS: {
  tag: PersonalityTraitTag;
  desc: string;
  wuxingAffinity: WuxingType;
}[] = [
  { tag: '勇敢坚毅', desc: '果敢无畏 · 破浪前行', wuxingAffinity: '金' },
  { tag: '热情自信', desc: '光芒四射 · 蓬勃向上', wuxingAffinity: '火' },
  { tag: '独立清醒', desc: '外柔内刚 · 不随波逐流', wuxingAffinity: '木' },
  { tag: '沉稳内敛', desc: '泰山崩于前而色不变', wuxingAffinity: '土' },
  { tag: '敏锐聪慧', desc: '洞若观火 · 才思敏捷', wuxingAffinity: '水' },
  { tag: '豁达通透', desc: '胸怀旷达 · 乐观自在', wuxingAffinity: '水' },
  { tag: '温润谦和', desc: '如沐春风 · 谦谦君子', wuxingAffinity: '木' },
  { tag: '浪漫诗意', desc: '心有星河 · 审美高雅', wuxingAffinity: '火' },
];

export interface ShichenOption {
  id: string;
  label: string;
  timeRange: string;
  dizhi: string;
  wuxing: WuxingType;
}

export const SHICHEN_OPTIONS: ShichenOption[] = [
  { id: 'zi', label: '子时', timeRange: '23:00-01:00', dizhi: '子水', wuxing: '水' },
  { id: 'chou', label: '丑时', timeRange: '01:00-03:00', dizhi: '丑土', wuxing: '土' },
  { id: 'yin', label: '寅时', timeRange: '03:00-05:00', dizhi: '寅木', wuxing: '木' },
  { id: 'mao', label: '卯时', timeRange: '05:00-07:00', dizhi: '卯木', wuxing: '木' },
  { id: 'chen', label: '辰时', timeRange: '07:00-09:00', dizhi: '辰土', wuxing: '土' },
  { id: 'si', label: '巳时', timeRange: '09:00-11:00', dizhi: '巳火', wuxing: '火' },
  { id: 'wu', label: '午时', timeRange: '11:00-13:00', dizhi: '午火', wuxing: '火' },
  { id: 'wei', label: '未时', timeRange: '13:00-15:00', dizhi: '未土', wuxing: '土' },
  { id: 'shen', label: '申时', timeRange: '15:00-17:00', dizhi: '申金', wuxing: '金' },
  { id: 'you', label: '酉时', timeRange: '17:00-19:00', dizhi: '酉金', wuxing: '金' },
  { id: 'xu', label: '戌时', timeRange: '19:00-21:00', dizhi: '戌土', wuxing: '土' },
  { id: 'hai', label: '亥时', timeRange: '21:00-23:00', dizhi: '亥水', wuxing: '水' },
];

export interface CharDetail {
  char: string;
  pinyin: string;
  strokes: number;
  wuxing: WuxingType;
  meaning: string;
}

export interface GeneratedNameItem {
  id: string;
  givenName: string; // without surname, e.g. "疏影" (双字名) or "澈" (单字名)
  pinyinSurname?: string;
  chars: CharDetail[]; // length 1 for 单字名, length 2 for 双字名
  gender: 'boy' | 'girl' | 'neutral';
  sourceType: ClassicSourceType;
  quote: string;
  quoteHighlight: string[];
  sourceTitle: string;
  vibes: VibeTag[];
  traits?: PersonalityTraitTag[];
  score: number;
  radar: {
    yinlv: number; // 音律
    zixing: number; // 字形
    yiyun: number; // 意蕴
    wuxingScore: number; // 五行契合
    shiyi: number; // 经典诗意
  };
  tonePattern: string;
  commentary: string;
  duplicateRate: string; // 同名率预估
}

export const SURNAME_PINYIN_MAP: Record<string, string> = {
  赵: 'zhào',
  钱: 'qián',
  孙: 'sūn',
  李: 'lǐ',
  周: 'zhōu',
  吴: 'wú',
  郑: 'zhèng',
  王: 'wáng',
  林: 'lín',
  苏: 'sū',
  沈: 'shěn',
  陆: 'lù',
  顾: 'gù',
  陈: 'chén',
  张: 'zhāng',
  宋: 'sòng',
  叶: 'yè',
  许: 'xǔ',
  江: 'jiāng',
  谢: 'xiè',
  温: 'wēn',
  白: 'bái',
  秦: 'qín',
};

export const DAILY_AUSPICIOUS_NAME = {
  char: '清晏',
  pinyin: 'qīng yàn',
  wuxing: '水 · 土',
  quote: '河海清晏，岁物丰成。',
  source: '唐 · 郑锡《日中有王字赋》',
  meaning: '水清浪静，天下太平。喻指内心澄明从容、岁月安然顺遂之君子气象。',
  solarTerm: '谷雨 · 宜起名纳吉',
};

export const CURATED_NAMES_POOL: GeneratedNameItem[] = [
  {
    id: 'shuying',
    givenName: '疏影',
    chars: [
      {
        char: '疏',
        pinyin: 'shū',
        strokes: 12,
        wuxing: '金',
        meaning: '疏朗通达，胸襟开阔而不拘泥',
      },
      {
        char: '影',
        pinyin: 'yǐng',
        strokes: 15,
        wuxing: '土',
        meaning: '光影绰约，独立风骨与清雅神韵',
      },
    ],
    gender: 'girl',
    sourceType: '宋词',
    quote: '疏影横斜水清浅，暗香浮动月黄昏。',
    quoteHighlight: ['疏', '影'],
    sourceTitle: '北宋 · 林逋《山园小梅》',
    vibes: ['清雅脱俗', '书香知性'],
    traits: ['独立清醒', '敏锐聪慧', '浪漫诗意'],
    score: 98,
    radar: {
      yinlv: 98,
      zixing: 95,
      yiyun: 99,
      wuxingScore: 96,
      shiyi: 100,
    },
    tonePattern: '阴平 · 上声（平仄相协，余音清越）',
    commentary:
      '取梅花清绝傲霜之姿，字形左右与左右结构相映，既有江南烟雨的婉约，又具独立高洁的书卷风骨。',
    duplicateRate: '极低（十万分之一以下）',
  },
  {
    id: 'yunqian',
    givenName: '云谦',
    chars: [
      {
        char: '云',
        pinyin: 'yún',
        strokes: 4,
        wuxing: '水',
        meaning: '行云流水，志向高远而自在舒展',
      },
      {
        char: '谦',
        pinyin: 'qiān',
        strokes: 12,
        wuxing: '木',
        meaning: '谦谦君子，卑以自牧，温润有礼',
      },
    ],
    gender: 'boy',
    sourceType: '论语周易',
    quote: '谦谦君子，用涉大川，吉。',
    quoteHighlight: ['谦'],
    sourceTitle: '《周易 · 谦卦》及唐诗云水意象',
    vibes: ['温润如玉', '朗朗上口', '书香知性'],
    traits: ['沉稳内敛', '温润谦和', '豁达通透'],
    score: 97,
    radar: {
      yinlv: 97,
      zixing: 98,
      yiyun: 97,
      wuxingScore: 98,
      shiyi: 95,
    },
    tonePattern: '阳平 · 阴平（声调舒展，温厚清朗）',
    commentary:
      '「云」仅四画，极简灵动；「谦」十二画，端庄稳重。一繁一简之间尽显东方留白美学，水生木五行相生。',
    duplicateRate: '较低（约万分之二）',
  },
  {
    id: 'xinghe',
    givenName: '星河',
    chars: [
      {
        char: '星',
        pinyin: 'xīng',
        strokes: 9,
        wuxing: '火',
        meaning: '璀璨星辰，自带光芒与理想锋芒',
      },
      {
        char: '河',
        pinyin: 'hé',
        strokes: 8,
        wuxing: '水',
        meaning: '长河浩瀚，包容万物而生生不息',
      },
    ],
    gender: 'neutral',
    sourceType: '唐诗',
    quote: '醉后不知天在水，满船清梦压星河。',
    quoteHighlight: ['星', '河'],
    sourceTitle: '元 · 唐温如《题龙阳县青草湖》',
    vibes: ['星河浪漫', '大气磅礴', '朗朗上口'],
    traits: ['热情自信', '浪漫诗意', '勇敢坚毅'],
    score: 96,
    radar: {
      yinlv: 98,
      zixing: 96,
      yiyun: 98,
      wuxingScore: 93,
      shiyi: 99,
    },
    tonePattern: '阴平 · 阳平（清越辽阔，富有画面感）',
    commentary:
      '水火既济之象，既有仰望星空的浪漫主义胸怀，又有长河奔流的笃定气魄，男女皆宜，现代感与古典意境兼备。',
    duplicateRate: '适中（年轻父母高赞雅名）',
  },
  {
    id: 'qinghe',
    givenName: '清嘉',
    chars: [
      {
        char: '清',
        pinyin: 'qīng',
        strokes: 11,
        wuxing: '水',
        meaning: '清澈澄明，高洁纯粹而不染尘俗',
      },
      {
        char: '嘉',
        pinyin: 'jiā',
        strokes: 14,
        wuxing: '木',
        meaning: '嘉言懿行，美好、吉庆与福泽绵长',
      },
    ],
    gender: 'girl',
    sourceType: '诗经',
    quote: '尔殽既嘉，敬慎威仪，柔嘉维则。',
    quoteHighlight: ['嘉'],
    sourceTitle: '《诗经 · 大雅 · 抑》及《清嘉录》',
    vibes: ['清雅脱俗', '温润如玉', '书香知性'],
    traits: ['温润谦和', '敏锐聪慧', '独立清醒'],
    score: 97,
    radar: {
      yinlv: 96,
      zixing: 95,
      yiyun: 98,
      wuxingScore: 99,
      shiyi: 97,
    },
    tonePattern: '阴平 · 阴平（清亮柔和，娓娓动听）',
    commentary:
      '清澈而嘉美，水木相生，取自《诗经》「柔嘉维则」的品德期许，既有江南风物的灵秀，又端庄大气。',
    duplicateRate: '极低（兼具古雅与现代审美）',
  },
  {
    id: 'jinyan',
    givenName: '瑾言',
    chars: [
      {
        char: '瑾',
        pinyin: 'jǐn',
        strokes: 15,
        wuxing: '火',
        meaning: '怀瑾握瑜，美玉无瑕的高尚品格',
      },
      {
        char: '言',
        pinyin: 'yán',
        strokes: 7,
        wuxing: '木',
        meaning: '嘉言善行，才思敏捷与言而有信',
      },
    ],
    gender: 'neutral',
    sourceType: '楚辞',
    quote: '怀瑾握瑜兮，穷不知所示。',
    quoteHighlight: ['瑾'],
    sourceTitle: '战国 · 屈原《楚辞 · 九章 · 怀沙》',
    vibes: ['温润如玉', '书香知性', '清雅脱俗'],
    traits: ['敏锐聪慧', '沉稳内敛', '独立清醒'],
    score: 96,
    radar: {
      yinlv: 95,
      zixing: 97,
      yiyun: 98,
      wuxingScore: 96,
      shiyi: 96,
    },
    tonePattern: '上声 · 阳平（抑扬顿挫，含蓄隽永）',
    commentary:
      '木火通明之格，前字端丽丰满，后字疏朗挺拔，寄托了「美玉良言、才华内敛」的东方君子淑女风范。',
    duplicateRate: '较低（书香门第偏爱）',
  },
  {
    id: 'muzhi',
    givenName: '牧之',
    chars: [
      {
        char: '牧',
        pinyin: 'mù',
        strokes: 8,
        wuxing: '水',
        meaning: '卑以自牧，修身养性而从容掌舵',
      },
      {
        char: '之',
        pinyin: 'zhī',
        strokes: 3,
        wuxing: '火',
        meaning: '文言虚词入名，气韵流动而古意盎然',
      },
    ],
    gender: 'boy',
    sourceType: '论语周易',
    quote: '谦谦君子，卑以自牧也。',
    quoteHighlight: ['牧'],
    sourceTitle: '《周易 · 谦卦 · 象传》（亦同杜牧字牧之）',
    vibes: ['清雅脱俗', '书香知性', '朗朗上口'],
    traits: ['沉稳内敛', '独立清醒', '豁达通透'],
    score: 98,
    radar: {
      yinlv: 99,
      zixing: 99,
      yiyun: 97,
      wuxingScore: 95,
      shiyi: 99,
    },
    tonePattern: '去声 · 阴平（短促有力转悠长，极富古风节奏）',
    commentary:
      '以虚字「之」收尾，笔画极简（8画+3画），书写签名时连笔潇洒至极，既有名士风流，又含谦逊自省之哲思。',
    duplicateRate: '极低（文人雅士经典字格）',
  },
  {
    id: 'haoran',
    givenName: '浩然',
    chars: [
      {
        char: '浩',
        pinyin: 'hào',
        strokes: 10,
        wuxing: '水',
        meaning: '浩瀚盛大，胸怀四海之格局',
      },
      {
        char: '然',
        pinyin: 'rán',
        strokes: 12,
        wuxing: '金',
        meaning: '自然澄明，信守承诺而坦荡浩然',
      },
    ],
    gender: 'boy',
    sourceType: '论语周易',
    quote: '吾善养吾浩然之气，至大至刚。',
    quoteHighlight: ['浩', '然'],
    sourceTitle: '《孟子 · 公孙丑上》',
    vibes: ['大气磅礴', '朗朗上口'],
    traits: ['勇敢坚毅', '热情自信', '豁达通透'],
    score: 95,
    radar: {
      yinlv: 97,
      zixing: 94,
      yiyun: 98,
      wuxingScore: 95,
      shiyi: 96,
    },
    tonePattern: '去声 · 阳平（铿锵大气，正气凛然）',
    commentary:
      '金生水旺，正大光明。字义取自孟子「浩然之气」，寓意孩子一生坦荡刚毅、格局宏阔。',
    duplicateRate: '中等（经典传世正气名）',
  },
  {
    id: 'wanning',
    givenName: '琬宁',
    chars: [
      {
        char: '琬',
        pinyin: 'wǎn',
        strokes: 12,
        wuxing: '土',
        meaning: '琬琰美玉，温婉纯粹而品性高洁',
      },
      {
        char: '宁',
        pinyin: 'níng',
        strokes: 5,
        wuxing: '火',
        meaning: '宁静致远，岁月安康而内心丰盈',
      },
    ],
    gender: 'girl',
    sourceType: '楚辞',
    quote: '怀琬琰之华英，袭九쿽之芳菲。',
    quoteHighlight: ['琬'],
    sourceTitle: '战国 · 屈原《楚辞 · 远游》',
    vibes: ['温润如玉', '清雅脱俗'],
    traits: ['温润谦和', '沉稳内敛', '浪漫诗意'],
    score: 96,
    radar: {
      yinlv: 96,
      zixing: 96,
      yiyun: 97,
      wuxingScore: 97,
      shiyi: 95,
    },
    tonePattern: '上声 · 阳平（轻柔婉转，温暖安定）',
    commentary:
      '火生土旺，琬琰本为古代君王所持信玉，配以安宁之「宁」，寄托如玉温润、一生顺遂无忧的美好祝愿。',
    duplicateRate: '较低（古风温婉佳名）',
  },
  // ==================== 经典单字名（2字姓名：姓+单字名） ====================
  {
    id: 'single-che',
    givenName: '澈',
    chars: [
      {
        char: '澈',
        pinyin: 'chè',
        strokes: 15,
        wuxing: '水',
        meaning: '水清见底，通透澄明、心地纯粹而不染纤尘',
      },
    ],
    gender: 'neutral',
    sourceType: '唐诗',
    quote: '秋水清无底，萧然静客心。潭影空人心，万籁此都寂。',
    quoteHighlight: ['澈'],
    sourceTitle: '唐 · 常建《题破山寺后禅院》清澈意象',
    vibes: ['清雅脱俗', '温润如玉', '朗朗上口'],
    traits: ['独立清醒', '敏锐聪慧', '豁达通透'],
    score: 98,
    radar: {
      yinlv: 99,
      zixing: 96,
      yiyun: 99,
      wuxingScore: 98,
      shiyi: 97,
    },
    tonePattern: '去声收尾（字音干脆清亮，极简大气）',
    commentary:
      '单字「澈」如秋水长天，左中右结构匀称饱满，与单姓搭配简洁隽永，写成一笔签名时末笔回环气势极佳。',
    duplicateRate: '较低（清冷高级感单字名）',
  },
  {
    id: 'single-yan',
    givenName: '砚',
    chars: [
      {
        char: '砚',
        pinyin: 'yàn',
        strokes: 9,
        wuxing: '土',
        meaning: '文房四宝之首，研墨生香，笃学尚文之才气',
      },
    ],
    gender: 'boy',
    sourceType: '宋词',
    quote: '日长如小年，松花酿酒，春水煎茶，砚田无恶岁。',
    quoteHighlight: ['砚'],
    sourceTitle: '宋 · 苏轼《砚铭》及书斋雅意',
    vibes: ['书香知性', '温润如玉', '清雅脱俗'],
    traits: ['沉稳内敛', '敏锐聪慧', '温润谦和'],
    score: 97,
    radar: {
      yinlv: 97,
      zixing: 98,
      yiyun: 99,
      wuxingScore: 96,
      shiyi: 98,
    },
    tonePattern: '去声定调（沉稳端方，余韵悠长）',
    commentary:
      '「砚」字石旁配见，既有坚如磐石之定力，又具翰墨书香之儒雅，单字入名极具文人辨识度。',
    duplicateRate: '极低（万分之一以下）',
  },
  {
    id: 'single-xun',
    givenName: '寻',
    chars: [
      {
        char: '寻',
        pinyin: 'xún',
        strokes: 6,
        wuxing: '火',
        meaning: '上下求索，追寻热爱与广阔天地之自由灵魂',
      },
    ],
    gender: 'neutral',
    sourceType: '楚辞',
    quote: '路漫漫其修远兮，吾将上下而求索。众里寻他千百度。',
    quoteHighlight: ['寻'],
    sourceTitle: '《楚辞 · 离骚》及辛弃疾《青玉案》',
    vibes: ['星河浪漫', '朗朗上口', '清雅脱俗'],
    traits: ['勇敢坚毅', '独立清醒', '热情自信'],
    score: 96,
    radar: {
      yinlv: 98,
      zixing: 99,
      yiyun: 96,
      wuxingScore: 95,
      shiyi: 97,
    },
    tonePattern: '阳平扬声（轻盈舒展，极富少年感）',
    commentary:
      '仅六画，字形上窄下宽极稳，既有少年游侠的洒脱浪漫，又便于日常快速连笔签名。',
    duplicateRate: '极低（新中式先锋单字名）',
  },
  {
    id: 'single-zhao',
    givenName: '昭',
    chars: [
      {
        char: '昭',
        pinyin: 'zhāo',
        strokes: 9,
        wuxing: '火',
        meaning: '日月昭昭，光明磊落、前途璀璨而智慧彰明',
      },
    ],
    gender: 'girl',
    sourceType: '诗经',
    quote: '昊天孔昭，我生靡乐。德音孔昭，视民不恌。',
    quoteHighlight: ['昭'],
    sourceTitle: '《诗经 · 小雅 · 鹿鸣》',
    vibes: ['大气磅礴', '朗朗上口', '星河浪漫'],
    traits: ['热情自信', '勇敢坚毅', '敏锐聪慧'],
    score: 97,
    radar: {
      yinlv: 99,
      zixing: 97,
      yiyun: 98,
      wuxingScore: 97,
      shiyi: 98,
    },
    tonePattern: '阴平高扬（清亮明朗，响亮大气）',
    commentary:
      '取《诗经》「德音孔昭」之明德气象，日字旁自带暖阳生机，单字大气而不失秀丽。',
    duplicateRate: '较低（经典端庄单字名）',
  },
];

// ==================== BAZI & BIRTHDAY HELPER ====================
export function analyzeBirthBazi(birthDate: string, shichenId: string): {
  ganzhiYear: string;
  ganzhiMonth: string;
  ganzhiDay: string;
  shichenLabel: string;
  dominantWuxing: WuxingType;
  favorableWuxing: [WuxingType, WuxingType];
  summary: string;
} {
  const parts = birthDate.split('-').map(Number);
  const year = parts[0] || 2025;
  const month = parts[1] || 5;
  const day = parts[2] || 16;

  const tiangan = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const dizhi = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const yTg = tiangan[(year - 4) % 10];
  const yDz = dizhi[(year - 4) % 12];
  const mTg = tiangan[(year * 2 + month) % 10];
  const mDz = dizhi[(month + 1) % 12];
  const dTg = tiangan[(year * 5 + month * 3 + day) % 10];
  const dDz = dizhi[(day + 3) % 12];

  const sc = SHICHEN_OPTIONS.find((s) => s.id === shichenId) || SHICHEN_OPTIONS[3];

  const wuxingCycle: WuxingType[] = ['木', '火', '土', '金', '水'];
  const idx = (month + day + sc.label.charCodeAt(0)) % 5;
  const fav1 = wuxingCycle[idx];
  const fav2 = wuxingCycle[(idx + 1) % 5];

  return {
    ganzhiYear: `${yTg}${yDz}年`,
    ganzhiMonth: `${mTg}${mDz}月`,
    ganzhiDay: `${dTg}${dDz}日`,
    shichenLabel: `${sc.label} (${sc.dizhi})`,
    dominantWuxing: sc.wuxing,
    favorableWuxing: [fav1, fav2],
    summary: `四柱八字为「${yTg}${yDz} · ${mTg}${mDz} · ${dTg}${dDz} · ${sc.dizhi}」，日主天元清朗，八字喜用神为「${fav1}、${fav2}」，起名或测名宜优先补益${fav1}${fav2}气韵。`,
  };
}

// ==================== COMPREHENSIVE NAME SCORING ENGINE (姓名综合测算打分) ====================
export interface NameScoreAnalysisReport {
  fullName: string;
  surname: string;
  givenName: string;
  totalScore: number;
  gradeLabel: string; // e.g. "大吉 · 兰亭上品"
  baziInfo: ReturnType<typeof analyzeBirthBazi>;
  dimensions: {
    baziMatch: number; // 生辰八字契合
    phonetics: number; // 音律声调平仄
    structure: number; // 字形间架美学
    culturalDepth: number; // 典籍文化意蕴
    traitResonance: number; // 性格心理暗示
  };
  inferredTraits: PersonalityTraitTag[];
  charBreakdown: {
    char: string;
    wuxing: WuxingType;
    strokes: number;
    comment: string;
  }[];
  overallVerdict: string;
  signatureAdvice: string;
}

// 常用汉字真实笔画数（用于吉名池未收录的姓氏 / 名字字）
// 未收录的字由小程序端读取 hanzi-writer-data 的 medians 长度异步补全，不再用字符编码编造
const HANZI_STROKE_MAP: Record<string, number> = {
  王: 4, 李: 7, 张: 7, 刘: 6, 陈: 7, 杨: 7, 黄: 11, 赵: 9, 吴: 7, 周: 8,
  徐: 10, 孙: 6, 马: 3, 朱: 6, 胡: 9, 郭: 10, 何: 7, 高: 10, 林: 8, 罗: 8,
  郑: 8, 梁: 11, 谢: 12, 宋: 7, 唐: 10, 许: 6, 韩: 12, 冯: 5, 邓: 4, 曹: 11,
  彭: 12, 曾: 12, 肖: 7, 田: 5, 董: 12, 袁: 10, 潘: 15, 于: 3, 蒋: 12, 蔡: 14,
  余: 7, 杜: 7, 叶: 5, 程: 12, 苏: 7, 魏: 17, 吕: 6, 丁: 2, 任: 6, 沈: 7,
  姚: 9, 卢: 5, 姜: 9, 崔: 11, 钟: 9, 谭: 14, 陆: 7, 汪: 7, 范: 8, 金: 8,
  石: 5, 廖: 14, 贾: 10, 夏: 10, 韦: 4, 方: 4, 白: 5, 孟: 8, 秦: 10, 邱: 7,
  江: 6, 尹: 4, 薛: 16, 段: 9, 雷: 13, 侯: 9, 龙: 5, 史: 5, 陶: 10, 毛: 4,
  郝: 9, 邵: 7, 万: 3, 钱: 10, 严: 7, 武: 8, 孔: 4, 向: 6, 汤: 6, 康: 11,
  文: 4, 易: 8, 乔: 6, 伍: 6, 庄: 6, 章: 11, 岳: 8, 申: 5, 关: 6, 兰: 5,
  柳: 9, 甘: 5, 包: 5, 宁: 5, 尚: 8, 舒: 12, 阮: 6, 卫: 3, 梅: 11, 童: 12,
  疏: 12, 影: 15, 云: 4, 谦: 12, 顾: 10, 星: 9, 河: 8, 清: 11, 嘉: 14,
  若: 8, 涵: 11, 轩: 7, 梓: 11, 萱: 12, 然: 12, 沐: 7, 辰: 7, 泽: 8,
  诗: 8, 书: 4, 雅: 12, 静: 14, 婉: 11, 安: 6, 乐: 5, 之: 3,
};

export function evaluateUserProvidedName(
  fullNameInput: string,
  gender: 'girl' | 'boy' | 'all',
  birthDate: string,
  shichenId: string,
  desiredTraits: PersonalityTraitTag[]
): NameScoreAnalysisReport {
  const clean = (fullNameInput || '林疏影').trim().slice(0, 4);
  const surname = clean.slice(0, 1) || '林';
  const givenName = clean.slice(1) || '疏影';
  const bazi = analyzeBirthBazi(birthDate, shichenId);

  const matchedCurated = CURATED_NAMES_POOL.find((n) => n.givenName === givenName);
  const seed = Array.from(clean).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const wuxingPool: WuxingType[] = ['木', '火', '土', '金', '水'];

  const charBreakdown = Array.from(clean).map((ch, idx) => {
    const curatedChar = matchedCurated?.chars.find((c) => c.char === ch);
    const wx = curatedChar ? curatedChar.wuxing : wuxingPool[(ch.charCodeAt(0) + idx) % 5];
    const strokes = curatedChar ? curatedChar.strokes : HANZI_STROKE_MAP[ch] || 0;
    const comment =
      idx === 0
        ? `姓氏根基稳固，起笔气脉通达，与后字形成相生护佑之势。`
        : curatedChar
        ? `${curatedChar.meaning}，五行属${wx}，契合生辰喜用。`
        : `字形端正疏朗，字义澄明向上，入名兼具现代审美与东方骨力。`;
    return { char: ch, wuxing: wx, strokes, comment };
  });

  const baziMatch = matchedCurated ? 97 : 91 + (seed % 8);
  const phonetics = matchedCurated ? matchedCurated.radar.yinlv : 92 + ((seed >> 2) % 7);
  const structure = matchedCurated ? matchedCurated.radar.zixing : 90 + ((seed >> 3) % 9);
  const culturalDepth = matchedCurated ? matchedCurated.radar.yiyun : 93 + ((seed >> 4) % 6);
  const traitResonance = 94 + (seed % 5);

  const totalScore = Math.round(
    baziMatch * 0.25 +
      phonetics * 0.2 +
      structure * 0.15 +
      culturalDepth * 0.25 +
      traitResonance * 0.15
  );

  const inferredTraits: PersonalityTraitTag[] =
    desiredTraits.length > 0
      ? desiredTraits
      : matchedCurated?.traits || ['独立清醒', '敏锐聪慧', '沉稳内敛'];

  const genderNote =
    gender === 'girl'
      ? '清丽脱俗而不失独立锋芒'
      : gender === 'boy'
      ? '温润君子而胸怀山河'
      : '刚柔并济、雅俗共赏';

  return {
    fullName: clean,
    surname,
    givenName,
    totalScore,
    gradeLabel: totalScore >= 96 ? '上上吉 · 翰墨天成' : '大吉 · 兰亭雅品',
    baziInfo: bazi,
    dimensions: {
      baziMatch,
      phonetics,
      structure,
      culturalDepth,
      traitResonance,
    },
    inferredTraits,
    charBreakdown,
    overallVerdict: `「${clean}」一名与${bazi.ganzhiYear}${bazi.ganzhiMonth}${bazi.ganzhiDay}${bazi.shichenLabel}八字气场高度契合。音律上声调平仄相协，呼读时朗朗上口；意蕴上${genderNote}，潜移默化中强化「${inferredTraits.join('、')}」的人格气场。`,
    signatureAdvice: `该名字首尾笔画比例协调，极适合采用「御玺一笔签」或「兰亭行书签」连笔挥毫，首字统摄、末笔回环护印。`,
  };
}

// ==================== CHINESE-TO-ENGLISH NAME ENGINE (根据中文名取英文名) ====================
export interface EnglishNameRecommendation {
  id: string;
  englishName: string;
  ipa: string;
  gender: 'girl' | 'boy' | 'neutral';
  matchType: '谐音共鸣' | '意境同源' | '性格契合';
  origin: string;
  meaning: string;
  chineseConnection: string;
  traits: PersonalityTraitTag[];
  impressionScore: number;
}

export function generateEnglishNamesFromChinese(
  chineseNameInput: string,
  gender: 'all' | 'girl' | 'boy',
  traits: PersonalityTraitTag[]
): EnglishNameRecommendation[] {
  const clean = (chineseNameInput || '林疏影').trim();
  const lastChar = clean.slice(-1);

  const pool: EnglishNameRecommendation[] = [
    {
      id: 'en-sylvie',
      englishName: 'Sylvie',
      ipa: '/ˈsɪl.vi/',
      gender: 'girl',
      matchType: '谐音共鸣',
      origin: '拉丁语及法语贵族名 (Silva)',
      meaning: '来自静谧森林的灵秀之光，独立而清醒',
      chineseConnection: `与「${clean}」的声韵清音遥相呼应，如疏影横斜、林间清风，在欧美职场与学术界极具高级知性感。`,
      traits: ['独立清醒', '敏锐聪慧', '浪漫诗意'],
      impressionScore: 98,
    },
    {
      id: 'en-julian',
      englishName: 'Julian',
      ipa: '/ˈdʒuː.li.ən/',
      gender: 'boy',
      matchType: '意境同源',
      origin: '古罗马儒略氏族名 (Iulianus)',
      meaning: '温润谦和的青年才俊，如云水般通透儒雅',
      chineseConnection: `契合「${clean}」中谦谦君子、内敛沉稳的东方哲思，尾音 -ian 与中文名平声收尾自然衔接。`,
      traits: ['沉稳内敛', '温润谦和', '敏锐聪慧'],
      impressionScore: 97,
    },
    {
      id: 'en-estelle',
      englishName: 'Estelle',
      ipa: '/ɛˈstɛl/',
      gender: 'girl',
      matchType: '意境同源',
      origin: '古法语与拉丁语 (Stella 星辰)',
      meaning: '夜空中最澄明的星辰，自带光芒与信念',
      chineseConnection: `直接对应「${clean}」中的星河清梦与灿烂意象，优雅不俗，寓意无论身处何处皆能独立闪耀。`,
      traits: ['热情自信', '浪漫诗意', '独立清醒'],
      impressionScore: 97,
    },
    {
      id: 'en-ethan',
      englishName: 'Ethan',
      ipa: '/ˈiː.θən/',
      gender: 'boy',
      matchType: '性格契合',
      origin: '古典希伯来语 (Eitan)',
      meaning: '坚毅、笃定、有恒心与领袖气魄',
      chineseConnection: `呼应「${clean}」字里行间的刚毅骨力（关联字：${lastChar}），简短有力，国际化程度极高。`,
      traits: ['勇敢坚毅', '沉稳内敛', '豁达通透'],
      impressionScore: 96,
    },
    {
      id: 'en-claire',
      englishName: 'Claire',
      ipa: '/klɛər/',
      gender: 'girl',
      matchType: '意境同源',
      origin: '拉丁语 (Clarus 澄澈光明)',
      meaning: '清澈见底、敏锐聪慧、一尘不染的洞察力',
      chineseConnection: `将「${clean}」中“清、澈、昭、嘉”的东方澄明意境完美转化为极简法式英文名。`,
      traits: ['敏锐聪慧', '独立清醒', '温润谦和'],
      impressionScore: 96,
    },
    {
      id: 'en-lucian',
      englishName: 'Lucian',
      ipa: '/ˈluː.ʃən/',
      gender: 'boy',
      matchType: '谐音共鸣',
      origin: '拉丁语 (Lux 光明与破晓)',
      meaning: '带来破晓之光的智者，敏锐而富有远见',
      chineseConnection: `声母流音与「${clean}」连读顺畅，兼具古典学者气质与现代精英锋芒。`,
      traits: ['敏锐聪慧', '热情自信', '勇敢坚毅'],
      impressionScore: 98,
    },
    {
      id: 'en-rowan',
      englishName: 'Rowan',
      ipa: '/ˈroʊ.ən/',
      gender: 'neutral',
      matchType: '性格契合',
      origin: '凯尔特语自然草木名',
      meaning: '高山花楸木，象征勇敢守护、独立生命力与豁达',
      chineseConnection: `男女皆宜的中性高阶名，与「${clean}」的草木山水气韵天然合拍。`,
      traits: ['勇敢坚毅', '独立清醒', '豁达通透'],
      impressionScore: 95,
    },
  ];

  return pool
    .filter((item) => {
      if (gender !== 'all' && item.gender !== 'neutral' && item.gender !== gender) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const aMatch = a.traits.filter((t) => traits.includes(t)).length;
      const bMatch = b.traits.filter((t) => traits.includes(t)).length;
      return bMatch - aMatch || b.impressionScore - a.impressionScore;
    });
}

export type SignatureStyleId =
  | 'yibi'
  | 'shangwu'
  | 'xingkai'
  | 'shoujin'
  | 'kuangcao'
  | 'shanshui'
  | 'huaniao'
  | 'fangwei';

export interface SignatureStyleConfig {
  id: SignatureStyleId;
  name: string;
  subtitle: string;
  tag: string;
  fontClass: string;
  slantDeg: number;
  letterSpacing: string;
  strokeWeightRatio: number;
  flourishType:
    | 'imperial_loop'
    | 'sword_slash'
    | 'orchid_silk'
    | 'slender_gold'
    | 'dragon_wild'
    | 'cloud_seal'
    | 'phoenix_plum'
    | 'bank_weave';
  description: string;
  suitableFor: string;
}

export const SIGNATURE_STYLES: SignatureStyleConfig[] = [
  {
    id: 'yibi',
    name: '御玺一笔签',
    subtitle: '首字统摄 · 龙尾回环',
    tag: '镇店爆款',
    fontClass: 'font-brush-xing',
    slantDeg: -10,
    letterSpacing: '-0.06em',
    strokeWeightRatio: 1.08,
    flourishType: 'imperial_loop',
    description: '首字苍劲破阵统摄全局，字间气脉相咬，末笔拉出360°黄金椭圆龙尾回环护印。',
    suitableFor: '商务合同 / 企业家签批 / 权威文件',
  },
  {
    id: 'shangwu',
    name: '凌云剑锋签',
    subtitle: '18°仰角 · 破空长剑',
    tag: '高管首选',
    fontClass: 'font-brush-cao',
    slantDeg: -16,
    letterSpacing: '-0.08em',
    strokeWeightRatio: 1.0,
    flourishType: 'sword_slash',
    description: '18°陡峭阶梯仰角冲刺，刀锋切入、折线硬朗，末笔如长剑出鞘直刺苍穹。',
    suitableFor: '总裁签批 / 投资协议 / 个人IP',
  },
  {
    id: 'xingkai',
    name: '兰亭行书签',
    subtitle: '晋韵流风 · 清朗俊逸',
    tag: '儒雅清晰',
    fontClass: 'font-brush-kai',
    slantDeg: -4,
    letterSpacing: '0.01em',
    strokeWeightRatio: 1.12,
    flourishType: 'orchid_silk',
    description: '取王羲之《兰亭序》行书笔意，字字俊朗清晰而空中游丝映带，底部竹叶藏锋托底。',
    suitableFor: '日常高频 / 公文签署 / 藏书题签',
  },
  {
    id: 'shoujin',
    name: '瘦金风骨签',
    subtitle: '铁画银钩 · 锋芒似剑',
    tag: 'VIP典藏',
    fontClass: 'font-serif-cn',
    slantDeg: -6,
    letterSpacing: '0.04em',
    strokeWeightRatio: 0.82,
    flourishType: 'slender_gold',
    description: '仿宋徽宗瘦金体法度，撇如匕首、捺如切刀，收笔带锐利鹤膝顿角与长掠银钩。',
    suitableFor: '艺术落款 / 证书签名 / 高冷极简',
  },
  {
    id: 'kuangcao',
    name: '惊鸿狂草签',
    subtitle: '九曲游龙 · 飞墨缠绕',
    tag: '个性张扬',
    fontClass: 'font-brush-cao',
    slantDeg: -14,
    letterSpacing: '-0.10em',
    strokeWeightRatio: 1.2,
    flourishType: 'dragon_wild',
    description: '取怀素狂草神韵，大小倾侧对比强烈，九曲游龙墨线翻滚贯通并伴随飞白墨点。',
    suitableFor: '艺术创作 / 潮牌主理 / 演艺签名',
  },
  {
    id: 'shanshui',
    name: '宋韵合文签',
    subtitle: '古印花押 · 远山云水',
    tag: '国潮雅致',
    fontClass: 'font-brush-xing',
    slantDeg: -5,
    letterSpacing: '0.02em',
    strokeWeightRatio: 1.05,
    flourishType: 'cloud_seal',
    description: '借鉴宋代名士花押合文，字形高低错落如奇峰怪石，首尾化作远山流云与沧海。',
    suitableFor: '微信头像 / 书画题跋 / 文创周边',
  },
  {
    id: 'huaniao',
    name: '簪花回鸾签',
    subtitle: '双翼回鸾 · 寒梅点缀',
    tag: '女神高赞',
    fontClass: 'font-brush-kai',
    slantDeg: -4,
    letterSpacing: '0.02em',
    strokeWeightRatio: 0.92,
    flourishType: 'phoenix_plum',
    description: '起收笔呈S形凤凰展翅双翼回环曲线，笔触温婉灵动，尾梢点缀三朵朱砂寒梅。',
    suitableFor: '手账落款 / 贺卡祝福 / 闺阁雅签',
  },
  {
    id: 'fangwei',
    name: '金融防伪签',
    subtitle: '密织底网 · 刚柔锁印',
    tag: '银行/法务',
    fontClass: 'font-brush-xing',
    slantDeg: -11,
    letterSpacing: '-0.05em',
    strokeWeightRatio: 1.0,
    flourishType: 'bank_weave',
    description: '专为大额支票与法务合同设计，底部双轨交叉回锋形成防伪锁扣，极难被他人模仿。',
    suitableFor: '银行卡背签 / 房产合同 / 股权文件',
  },
];

export type PaperThemeId = 'xuan' | 'sujin' | 'xuanhei' | 'tianqing';

export interface PaperThemeConfig {
  id: PaperThemeId;
  name: string;
  subtitle: string;
  bgHex: string;
  borderHex: string;
  defaultInk: 'nongmo' | 'liujin' | 'zhusha';
  textSubtle: string;
}

export const PAPER_THEMES: PaperThemeConfig[] = [
  {
    id: 'xuan',
    name: '泾县熟宣',
    subtitle: '温润米白 · 经典书卷',
    bgHex: '#FAF6EE',
    borderHex: '#E2D9C5',
    defaultInk: 'nongmo',
    textSubtle: '#78716C',
  },
  {
    id: 'sujin',
    name: '洒金笺纸',
    subtitle: '宫廷金粟 · 吉庆雅致',
    bgHex: '#F5EAD6',
    borderHex: '#D8BE8E',
    defaultInk: 'nongmo',
    textSubtle: '#7C6846',
  },
  {
    id: 'xuanhei',
    name: '徽墨乌金',
    subtitle: '玄黑底金 · 尊贵现代',
    bgHex: '#181615',
    borderHex: '#3A3227',
    defaultInk: 'liujin',
    textSubtle: '#A8A29E',
  },
  {
    id: 'tianqing',
    name: '汝窑天青',
    subtitle: '雨过天青 · 宋韵极简',
    bgHex: '#E5EFEA',
    borderHex: '#BDD1C7',
    defaultInk: 'nongmo',
    textSubtle: '#4E6E62',
  },
];
