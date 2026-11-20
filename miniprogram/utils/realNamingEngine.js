// ==================== 真实起名引擎（生成 + 五格剖象 + 八字契合 + 音律） ====================
// 五格剖象法：天格/人格/地格/外格/总格 + 81 数理吉凶表（通行标准）
// 八字契合：真实干支喜用神（baziEngine）与字库五行对照
// 音律：真实拼音声调平仄 + 同声母/同韵脚避讳规则
// 重名率：pinyinData 真实榜内数据 + 公开人口比例估算
// 纯 CJS，无 async/await

const { SURNAME_PY, SURNAME_RATIO, toneNum, toneName, isPing, estimateDuplicateRate, phoneticSimilarity, CHAR_FREQ } = require('./pinyinData');
const bazi = require('./baziEngine');
const lib = require('./hanziLib');

const WX_LIST = ['木', '火', '土', '金', '水'];
const TRAITS = ['勇敢坚毅', '热情自信', '独立清醒', '沉稳内敛', '敏锐聪慧', '豁达通透', '温润谦和', '浪漫诗意'];
const VIBES = ['清雅脱俗', '大气磅礴', '温润如玉', '书香知性', '朗朗上口', '星河浪漫'];
const SOURCES = ['全部', '诗经', '楚辞', '唐诗', '宋词', '论语周易'];

// 81 数理吉凶表（五格剖象法通行标准；0 与 >81 的数取余 80 后归表，表中 81 为吉）
const SHULI_TABLE = {};
function buildShuli() {
  const ji = [1, 3, 5, 6, 7, 8, 11, 13, 15, 16, 17, 18, 21, 23, 24, 25, 29, 31, 32, 33, 35, 37, 39, 41, 45, 47, 48, 52, 57, 61, 63, 65, 67, 68, 81];
  const banji = [27, 38, 51, 55, 58, 71, 73, 75];
  for (let n = 1; n <= 81; n++) {
    if (ji.includes(n)) SHULI_TABLE[n] = { luck: '吉', score: 100 };
    else if (banji.includes(n)) SHULI_TABLE[n] = { luck: '半吉', score: 70 };
    else SHULI_TABLE[n] = { luck: '凶', score: 40 };
  }
  // 常见数理释义（通行《五格剖象》）
  SHULI_TABLE[1].desc = '太极之数，万物开泰';
  SHULI_TABLE[3].desc = '三才之数，天地人和';
  SHULI_TABLE[5].desc = '五行之数，循环相生';
  SHULI_TABLE[6].desc = '六爻之数，发展变化';
  SHULI_TABLE[7].desc = '七政之数，精悍严谨';
  SHULI_TABLE[8].desc = '八卦之数，乾坎艮震';
  SHULI_TABLE[11].desc = '旱苗逢雨，挽回家运';
  SHULI_TABLE[13].desc = '春日牡丹，才艺多能';
  SHULI_TABLE[15].desc = '福寿圆满，富贵荣誉';
  SHULI_TABLE[16].desc = '厚重载德，安富尊荣';
  SHULI_TABLE[17].desc = '刚强果断，突破万难';
  SHULI_TABLE[18].desc = '铁镜重磨，有志竟成';
  SHULI_TABLE[21].desc = '先历困苦，后得幸福';
  SHULI_TABLE[23].desc = '旭日东升，壮丽壮观';
  SHULI_TABLE[24].desc = '家门余庆，金钱丰盈';
  SHULI_TABLE[25].desc = '资性英敏，才能奇特';
  SHULI_TABLE[29].desc = '智谋兼备，成就大业';
  SHULI_TABLE[31].desc = '春日花开，智勇得志';
  SHULI_TABLE[32].desc = '侥幸多望，贵人得助';
  SHULI_TABLE[33].desc = '家门隆昌，才德开展';
  SHULI_TABLE[35].desc = '温和平静，优雅发展';
  SHULI_TABLE[37].desc = '猛虎出林，权威显达';
  SHULI_TABLE[39].desc = '云开见月，光明坦途';
  SHULI_TABLE[41].desc = '德高望重，纯阳独秀';
  SHULI_TABLE[45].desc = '顺风扬帆，新生泰和';
  SHULI_TABLE[47].desc = '有贵人助，开花结果';
  SHULI_TABLE[48].desc = '德智兼备，鹤立鸡群';
  SHULI_TABLE[52].desc = '先见之明，理想实现';
  SHULI_TABLE[57].desc = '寒雪青松，百事如意';
  SHULI_TABLE[61].desc = '名利双收，修业成功';
  SHULI_TABLE[63].desc = '富贵荣华，身心安泰';
  SHULI_TABLE[65].desc = '巨流归海，福寿绵长';
  SHULI_TABLE[67].desc = '天赋幸运，事事如意';
  SHULI_TABLE[68].desc = '思虑周详，发明创造';
  SHULI_TABLE[81].desc = '最极之数，还本归元';
  SHULI_TABLE[27].desc = '欲望无止，宜静待时';
  SHULI_TABLE[38].desc = '意志薄弱，刻意经营';
  SHULI_TABLE[51].desc = '盛衰交加，浮沉不定';
  SHULI_TABLE[55].desc = '外美内苦，宜守旧业';
  SHULI_TABLE[58].desc = '半凶半吉，浮沉多端';
  SHULI_TABLE[71].desc = '石上栽花，劳而无功';
  SHULI_TABLE[73].desc = '志高力微，事倍功半';
  SHULI_TABLE[75].desc = '保守平安，安贫乐道';
  SHULI_TABLE[2].desc = '混沌未定，宜守本分';
  SHULI_TABLE[4].desc = '身遭凶变，万事休止';
  SHULI_TABLE[9].desc = '兴尽凶始，穷乏困苦';
  SHULI_TABLE[10].desc = '万事终局，零暗之数';
  SHULI_TABLE[12].desc = '意志薄弱，难酬志向';
  SHULI_TABLE[14].desc = '破兆之数，沦落天涯';
  SHULI_TABLE[19].desc = '风云蔽日，辛苦重来';
  SHULI_TABLE[20].desc = '非业破运，灾难重重';
  SHULI_TABLE[22].desc = '秋草逢霜，怀才不遇';
  SHULI_TABLE[26].desc = '变怪之数，波折重重';
  SHULI_TABLE[28].desc = '豪气生离，遭难之数';
  SHULI_TABLE[30].desc = '浮沉不定，吉凶难分';
  SHULI_TABLE[34].desc = '破家亡身，祸乱频生';
  SHULI_TABLE[36].desc = '波澜重叠，常陷穷困';
  SHULI_TABLE[40].desc = '谨慎保安，退守勿进';
  SHULI_TABLE[42].desc = '十艺不成，博而不精';
  SHULI_TABLE[43].desc = '散财破产，须防邪途';
  SHULI_TABLE[44].desc = '烦闷凄惨，破家亡身';
  SHULI_TABLE[46].desc = '坎坷不平，艰难重重';
  SHULI_TABLE[49].desc = '吉凶难分，须防倾覆';
  SHULI_TABLE[50].desc = '小舟入海，吉凶参半';
  SHULI_TABLE[53].desc = '外祥内苦，先吉后凶';
  SHULI_TABLE[54].desc = '石上栽花，难望成功';
  SHULI_TABLE[56].desc = '缺乏实益，徒劳无功';
  SHULI_TABLE[59].desc = '遇事犹疑，难望成事';
  SHULI_TABLE[60].desc = '黑暗无光，动摇不安';
  SHULI_TABLE[62].desc = '烦闷懊恼，事业难展';
  SHULI_TABLE[64].desc = '骨肉分离，孤独悲愁';
  SHULI_TABLE[66].desc = '进退维谷，内外不和';
  SHULI_TABLE[69].desc = '动摇不安，常陷逆境';
  SHULI_TABLE[70].desc = '惨淡经营，难免贫困';
  SHULI_TABLE[72].desc = '凶中带吉，安分自保';
  SHULI_TABLE[74].desc = '坐食山空，无智无能';
  SHULI_TABLE[76].desc = '倾覆离散，骨肉分离';
  SHULI_TABLE[77].desc = '乐极生悲，半吉半凶';
  SHULI_TABLE[78].desc = '晚景凄凉，先苦后甜';
  SHULI_TABLE[79].desc = '云头望月，身疲力尽';
  SHULI_TABLE[80].desc = '遁世无望，辛苦不绝';
}
buildShuli();

function shuliOf(n) {
  let x = ((n - 1) % 80) + 1; // 大于 81 的数按 81 数理循环取
  return SHULI_TABLE[x] || { luck: '吉', score: 100, desc: '' };
}

// 部首五行兜底规则（未收录字用）
function radicalWuxing(char) {
  const c = String(char || '');
  if (/[艹艹⺿]/.test(c[0])) return '木';
  if (/^[水氵冫]/.test(c[0]) || /[氵冫]/.test(c)) return '水';
  if (/^[钅釒金]/.test(c[0]) || /[钅釒]/.test(c)) return '金';
  if (/^[火灬]/.test(c[0]) || /[火灬]/.test(c)) return '火';
  if (/^[土山石田阝]/.test(c[0]) || /[土山石田]/.test(c)) return '土';
  if (/^[木]/.test(c[0])) return '木';
  return '木';
}
function wuxingOf(char) {
  const info = lib.CHAR_MAP[char] || lib.SURNAME_MAP[char];
  return info ? info.wx : radicalWuxing(char);
}
function strokesOf(char) {
  const info = lib.CHAR_MAP[char] || lib.SURNAME_MAP[char];
  return info ? info.strokes : 0;
}
function pyOf(char) {
  const info = lib.CHAR_MAP[char] || lib.SURNAME_MAP[char];
  if (info) return info.py;
  if (SURNAME_PY[char]) return SURNAME_PY[char];
  return '';
}

// ==================== 五格剖象 ====================
// 单姓双字名：天格=姓+1 人格=姓+名1 地格=名1+名2 外格=总格-人格+1 总格=姓+名1+名2
function calcWuge(surnameStrokes, givenChars) {
  const g1 = givenChars[0];
  const g2 = givenChars[1];
  const tian = surnameStrokes + 1;
  const ren = surnameStrokes + g1;
  const di = givenChars.length === 2 ? g1 + g2 : g1 + 1;
  const zong = surnameStrokes + g1 + (g2 || 0);
  const wai = zong - ren + 1;
  const parts = [
    { name: '天格', num: tian, ...shuliOf(tian) },
    { name: '人格', num: ren, ...shuliOf(ren) },
    { name: '地格', num: di, ...shuliOf(di) },
    { name: '外格', num: wai, ...shuliOf(wai) },
    { name: '总格', num: zong, ...shuliOf(zong) },
  ];
  const score = Math.round(parts.reduce((s, p) => s + p.score, 0) / parts.length);
  const luckyCount = parts.filter((p) => p.luck === '吉').length;
  const luckyNames = parts.filter((p) => p.luck === '吉').map((p) => p.name);
  return { parts, score, luckyCount, luckyNames, desc: `五格${luckyCount}/5 为吉（${luckyNames.join('、')}）` };
}

// ==================== 音律评分 ====================
// 规则：平仄搭配（忌全平/全仄）、声母重复（忌连续同声母）、韵母重复（忌同韵脚）、声调递进
function phoneticScore(surnamePy, givenPys) {
  const all = [surnamePy].concat(givenPys).filter(Boolean);
  if (all.length < 2) return 70;
  let score = 100;
  const tones = all.map(toneNum);
  const ping = tones.filter(isPing).length;
  const ze = tones.length - ping;
  // 全平或全仄 -12
  if (ping === tones.length || ze === tones.length) score -= 12;
  // 连续同声母 -6/处
  const initials = all.map((p) => {
    const s = String(p);
    if (/^zh|^ch|^sh/.test(s)) return s.slice(0, 2);
    return s.charAt(0);
  });
  for (let i = 1; i < initials.length; i++) {
    if (initials[i] === initials[i - 1]) score -= 6;
  }
  // 同韵母 -4/处
  for (let i = 1; i < all.length; i++) {
    const a = all[i - 1].replace(/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+/, '');
    if (a === all[i].slice(-1 * a.length)) score -= 4;
  }
  // 声调连升或连降太多 -3
  for (let i = 2; i < tones.length; i++) {
    if ((tones[i] > tones[i - 1] && tones[i - 1] > tones[i - 2]) || (tones[i] < tones[i - 1] && tones[i - 1] < tones[i - 2])) score -= 3;
  }
  return Math.max(55, Math.min(100, score));
}

// 声调描述
function tonePatternText(surnamePy, givenPys) {
  const all = [surnamePy].concat(givenPys).filter(Boolean);
  const names = all.map((p) => toneName(toneNum(p)));
  const pingZe = all.map((p) => (isPing(toneNum(p)) ? '平' : '仄')).join('·');
  const good = pingZe.includes('平') && pingZe.includes('仄');
  return names.join(' · ') + `（${pingZe}${good ? '，平仄相协' : '，声调稍单一'}）`;
}

// ==================== 生成名字 ====================
function generateNames(opts) {
  const o = opts || {};
  const surname = (o.surname || '林').trim().slice(0, 2);
  const gender = o.gender || 'all';
  const len = o.len || 'all'; // 'all' | 1 | 2
  const traits = o.traits || [];
  const vibes = o.vibes || 'all';
  const sources = o.sources || '全部';
  const wuxingFilter = o.wuxingFilter || '不限';
  const baziInfo = o.bazi || bazi.analyzeBirthBazi('2025-05-16', 'mao');
  const count = o.count || 24;
  const surnamePy = pyOf(surname) || SURNAME_PY[surname] || 'lín';
  const surnameStrokes = strokesOf(surname) || 8;
  const surnameWx = wuxingOf(surname);
  const favWx = baziInfo.favorableWuxing || ['水', '木'];

  // 候选字筛选（真实条件）
  let pool = lib.CHARS.filter((c) => {
    if (gender !== 'all' && c.gender !== 'neutral' && c.gender !== gender) return false;
    if (vibes !== 'all' && !c.vibes.includes(vibes)) return false;
    if (sources !== '全部' && !(c.sources || []).some((s) => s.type === sources)) {
      // 来源筛选只在字有出处时生效；无出处字在「全部」以外不参与
      return false;
    }
    if (wuxingFilter !== '不限' && c.wx !== wuxingFilter) return false;
    // 避免与姓氏同字
    if (c.ch === surname) return false;
    return true;
  });

  // 候选字按相关性粗排（八字喜用命中 > 性格标签命中 > 热度）
  pool = pool.map((c) => {
    let rel = 0;
    if (favWx.includes(c.wx)) rel += 10;
    rel += (c.traits || []).filter((t) => traits.includes(t)).length * 3;
    rel += (c.vibes || []).filter((v) => v === vibes).length * 2;
    if (c.hot) rel += 1;
    return { c, rel };
  }).sort((a, b) => b.rel - a.rel).map((x) => x.c);

  // 组合（限制同字开头重复：首字按相关性取更多候选）
  let names = [];
  if (len === 1 || len === 'all') {
    names = names.concat(pool.slice(0, 80).map((c) => [c]));
  }
  if (len === 2 || len === 'all') {
    const top = pool.slice(0, 50);
    for (let i = 0; i < top.length && names.length < 800; i++) {
      for (let j = 0; j < top.length && names.length < 800; j++) {
        if (i === j) continue;
        names.push([top[i], top[j]]);
      }
    }
  }
  if (!names.length) {
    // 条件过窄时放宽
    names = pool.slice(0, 40).map((c) => [c]);
  }

  // 逐组合评分
  const scored = names.map((chars) => {
    const givenName = chars.map((c) => c.ch).join('');
    const pys = chars.map((c) => c.py);
    const wuge = calcWuge(surnameStrokes, chars.map((c) => c.strokes));
    const phon = phoneticScore(surnamePy, pys);
    const baziHits = chars.filter((c) => favWx.includes(c.wx)).length;
    const baziScore = Math.round((baziHits / chars.length) * 100);
    const traitHits = chars.reduce((s, c) => s + (c.traits || []).filter((t) => traits.includes(t)).length, 0);
    const traitScore = Math.min(100, 60 + traitHits * 13);
    const culture = chars.some((c) => (c.sources || []).length) ? 92 : 80;
    const allTraits = [];
    chars.forEach((c) => { (c.traits || []).forEach((t) => { if (!allTraits.includes(t)) allTraits.push(t); }); });
    const allVibes = [];
    chars.forEach((c) => { (c.vibes || []).forEach((v) => { if (!allVibes.includes(v)) allVibes.push(v); }); });
    const sourcesList = chars.filter((c) => (c.sources || []).length).map((c) => c.sources[0]);
    const dupInfo = estimateDuplicateRate(surname + givenName, SURNAME_RATIO[surname] || 0.5, { charFreq: CHAR_FREQ });
    const dupScore = dupInfo.isOfficial ? 70 : Math.max(80, Math.min(100, 100 - Math.max(0, dupInfo.perTenThousand - 0.5) * 6));

    // 综合分（五格 30% + 八字 25% + 音律 15% + 意蕴 15% + 性格 10% + 重名 5%）
    const total = Math.round(
      wuge.score * 0.30 + baziScore * 0.25 + phon * 0.15 + culture * 0.15 + traitScore * 0.10 + dupScore * 0.05
    );
    return { chars, givenName, wuge, phon, baziScore, traitScore, culture, total, allTraits, allVibes, sourcesList, dupInfo, dupScore };
  });

  scored.sort((a, b) => b.total - a.total || b.phon - a.phon);
  // 多样性：① 首字相同最多 2 个；② 「字数不限」时按 1:1 混排单字/双字名，避免全是双字名
  const diverse = [];
  const firstSeen = {};
  const lenSeen = { 1: 0, 2: 0 };
  const wantEachLen = len === 'all' ? Math.ceil(count / 2) : count;
  for (const s of scored) {
    const first = s.chars[0].ch;
    const n = s.chars.length;
    if (len === 'all' && lenSeen[n] >= wantEachLen) continue;
    firstSeen[first] = (firstSeen[first] || 0) + 1;
    if (firstSeen[first] <= 2) {
      diverse.push(s);
      lenSeen[n] = (lenSeen[n] || 0) + 1;
    }
    if (diverse.length >= count) break;
  }
  // 目标字数候选不足时，用剩余高分顺延补齐
  if (diverse.length < count) {
    for (const s of scored) {
      if (diverse.length >= count) break;
      if (diverse.indexOf(s) < 0) diverse.push(s);
    }
  }
  const top = diverse.slice(0, count);

  return top.map((s, idx) => {
    const item = s.chars.map((c) => ({
      char: c.ch, pinyin: c.py, strokes: c.strokes, wuxing: c.wx, meaning: c.meanings[0],
    }));
    const source = s.sourcesList[0];
    const quote = source ? source.quote : s.chars.map((c) => c.meanings[0]).join('；');
    const sourceTitle = source ? source.title : '综合取意 · 字书释义';
    const sourceType = source ? source.type : '综合';
    const totalStrokes = surnameStrokes + s.chars.reduce((x, c) => x + c.strokes, 0);
    return {
      id: `gen-${surname}-${s.givenName}-${idx}`,
      givenName: s.givenName,
      chars: item,
      gender,
      sourceType,
      quote,
      quoteHighlight: s.chars.map((c) => c.ch),
      sourceTitle,
      vibes: s.allVibes.slice(0, 3),
      traits: s.allTraits.slice(0, 3),
      score: s.total,
      radar: {
        yinlv: s.phon,
        zixing: s.wuge.score,
        yiyun: s.culture,
        wuxingScore: s.baziScore,
        shiyi: s.culture,
      },
      tonePattern: tonePatternText(surnamePy, s.chars.map((c) => c.py)),
      commentary: `${s.wuge.desc}；${s.baziScore >= 100 ? '名中' + s.chars.length + '字五行全部命中喜用神' + baziInfo.favorableWuxing.join('、') + '，与八字气场深度契合' : '八字契合度 ' + s.baziScore + ' 分，宜在喜用神' + baziInfo.favorableWuxing.join('、') + '方向继续优选'}；总笔画 ${totalStrokes} 画，${s.chars.map((c) => c.ch + c.strokes + '画').join('、')}，间架匀称。`,
      duplicateRate: s.dupInfo.text,
      dupIsEstimate: s.dupInfo.isEstimate,
      wuge: s.wuge.parts,
    };
  });
}

// ==================== 姓名评分（五维 + 五格，全真实数据） ====================
function evaluateName(fullNameInput, gender, birthDate, shichenId, desiredTraits) {
  const clean = (fullNameInput || '林疏影').trim().slice(0, 4);
  const surname = clean.slice(0, 1) || '林';
  const givenName = clean.slice(1) || '疏影';
  const givenChars = Array.from(givenName);
  const baziInfo = bazi.analyzeBirthBazi(birthDate, shichenId);
  const favWx = baziInfo.favorableWuxing;

  const surnamePy = pyOf(surname) || SURNAME_PY[surname] || 'lín';
  const surnameStrokes = strokesOf(surname) || 8;

  const charBreakdown = [surname].concat(givenChars).map((ch, idx) => {
    const info = lib.CHAR_MAP[ch] || lib.SURNAME_MAP[ch];
    const wx = wuxingOf(ch);
    const strokes = strokesOf(ch);
    const comment = idx === 0
      ? `姓氏「${ch}」${wx}${strokes}画，根基${favWx.includes(wx) ? '五行入喜用，' : ''}稳固。`
      : info
      ? `${info.meanings[0]}。五行属${wx}，${favWx.includes(wx) ? '命中喜用神' + favWx.join('、') + '，' : '不在喜用神' + favWx.join('、') + '之列，'}${strokes}画。`
      : `五行属${wx}（部首推演），笔画待考据。`;
    return { char: ch, wuxing: wx, strokes, comment };
  });

  const wuge = calcWuge(surnameStrokes, givenChars.map(strokesOf));
  const phon = phoneticScore(surnamePy, givenChars.map(pyOf));
  const baziHits = givenChars.filter((c) => favWx.includes(wuxingOf(c))).length;
  const baziScore = Math.round((baziHits / Math.max(givenChars.length, 1)) * 100);
  const culture = givenChars.some((c) => (lib.CHAR_MAP[c] || {}).sources && lib.CHAR_MAP[c].sources.length) ? 90 : 75;
  const traitHits = givenChars.reduce((s, c) => s + ((lib.CHAR_MAP[c] || {}).traits || []).filter((t) => desiredTraits.includes(t)).length, 0);
  const traitScore = Math.min(100, 60 + traitHits * 13);
  const dupInfo = estimateDuplicateRate(clean, SURNAME_RATIO[surname] || 0.5, { charFreq: CHAR_FREQ });

  const dimensions = {
    baziMatch: baziScore,
    phonetics: phon,
    structure: wuge.score,
    culturalDepth: culture,
    traitResonance: traitScore,
  };
  const totalScore = Math.round(
    dimensions.baziMatch * 0.25 + dimensions.phonetics * 0.2 + dimensions.structure * 0.2 +
    dimensions.culturalDepth * 0.2 + dimensions.traitResonance * 0.15
  );
  const inferredTraits = desiredTraits.length > 0 ? desiredTraits : ['独立清醒', '敏锐聪慧', '沉稳内敛'];
  const genderNote = gender === 'girl' ? '清丽脱俗而不失独立锋芒' : gender === 'boy' ? '温润君子而胸怀山河' : '刚柔并济、雅俗共赏';

  const gradeLabel = totalScore >= 90 ? '上上吉 · 五格昌顺' : totalScore >= 80 ? '大吉 · 数理安稳' : totalScore >= 70 ? '中吉 · 可再精进' : '平 · 建议优化';

  return {
    fullName: clean,
    surname,
    givenName,
    totalScore,
    gradeLabel,
    baziInfo,
    dimensions,
    inferredTraits,
    charBreakdown,
    wuge,
    dupInfo,
    overallVerdict: `「${clean}」音律${dimensions.phonetics >= 90 ? '平仄相协、朗朗上口' : '声调搭配一般'}；五格数理「${wuge.desc}」；八字${baziInfo.summary}；意蕴上${genderNote}，潜移默化强化「${inferredTraits.join('、')}」气场。${dupInfo.text}。`,
    signatureAdvice: `首字「${surname}」${surnameStrokes}画起势，${givenChars[0] ? '末字「' + givenChars[givenChars.length - 1] + '」' + strokesOf(givenChars[givenChars.length - 1]) + '画收锋' : ''}，宜采用「御玺一笔签」连笔挥毫。`,
  };
}

// ==================== 今日吉字 ====================
// 真实依据：当天干支 → 日主五行 → 喜用神 → 字库中属喜用五行的字中，优先有真实出典者
function getDailyAuspiciousChar(date) {
  const dt = date || new Date();
  const bz = bazi.analyzeBirthBazi(
    dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'),
    'mao'
  );
  const favWx = bz.favorableWuxing;
  const candidates = lib.CHARS.filter((c) => favWx.includes(c.wx) && (c.sources || []).length > 0 && lib.SURNAME_MAP[c.ch] === undefined);
  const pick = candidates[0] || lib.CHARS.filter((c) => favWx.includes(c.wx))[0] || lib.CHARS[0];
  const term = bazi.currentSolarTerm(dt);
  const ganzhiDay = bazi.todayGanzhiLabel(dt);
  return {
    char: pick.ch,
    pinyin: pick.py,
    wuxing: pick.wx,
    quote: (pick.sources && pick.sources[0]) ? pick.sources[0].quote : '',
    source: (pick.sources && pick.sources[0]) ? pick.sources[0].title : '字书通释',
    meaning: pick.meanings.join('；'),
    solarTerm: term + ' · 今日' + ganzhiDay,
    basis: '今日' + ganzhiDay + '，日主' + bazi.TG_WX[bazi.dayGanzhi(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()).tg] + '，喜用' + favWx.join('、') + '，故推「' + pick.ch + '」为今日吉字。',
  };
}

// ==================== 英文名匹配（真实规则：谐音阈值下调，优先意境/性格） ====================
const EN_DB = require('./englishNamesDb');
function generateEnglishNamesFromChinese(chineseNameInput, gender, traits) {
  const clean = (chineseNameInput || '林疏影').trim();
  const chars = Array.from(clean);
  const charPys = chars.map((c) => pyOf(c)).filter(Boolean);
  const charInfos = chars.map((c) => lib.CHAR_MAP[c] || lib.SURNAME_MAP[c] || null);
  const keywords = [];
  charInfos.forEach((info) => {
    if (info) {
      info.meanings.forEach((m) => {
        ['森林', '星辰', '清澈', '光明', '智慧', '勇敢', '温柔', '自由', '诗意', '守护', '高贵', '平和', '宁静', '坚定', '希望', '海洋', '火焰', '月光', '黎明', '胜利', '优雅', '聪慧', '独立', '豁达', '热情', '山水', '河流', '树木', '花草'].forEach((kw) => {
          if (m.indexOf(kw) >= 0 && !keywords.includes(kw)) keywords.push(kw);
        });
      });
    }
  });

  const results = EN_DB.NAMES.map((en) => {
    let phoneScore = 0;
    if (charPys.length) {
      const best = Math.max(...charPys.map((p) => {
        const ini = String(p);
        const match = phoneticSimilarity(p, en.name.toLowerCase());
        const iniMatch = ini.charAt(0) === en.initial.toLowerCase() ? 0.45 : 0;
        return Math.max(match, iniMatch);
      }));
      phoneScore = best;
    }
    const kwHits = en.keywords.filter((k) => keywords.includes(k)).length;
    const meaningScore = keywords.length ? kwHits / Math.max(keywords.length, 1) : 0;
    const traitHits = en.traits.filter((t) => traits.includes(t)).length;
    const traitScore = traits.length ? traitHits / Math.max(traits.length, 1) : 0.3;

    const impression = Math.round(55 + phoneScore * 18 + meaningScore * 18 + traitScore * 9);
    let matchType = '性格契合';
    if (kwHits > 0 && meaningScore >= 0.34) matchType = '意境同源';
    else if (traitHits > 0 && traitScore >= 0.34) matchType = '性格契合';
    else if (phoneScore >= 0.75) matchType = '谐音共鸣';
    return { en, phoneScore, kwHits, traitHits, impression, matchType };
  })
    .filter((r) => {
      if (gender !== 'all' && r.en.gender !== 'neutral' && r.en.gender !== gender) return false;
      return true;
    })
    .sort((a, b) => b.impression - a.impression)
    .slice(0, 8);

  return results.map((r) => {
    const kwHitNames = r.en.keywords.filter((k) => keywords.includes(k));
    return {
      id: 'en-' + r.en.name.toLowerCase(),
      englishName: r.en.name,
      ipa: r.en.ipa,
      gender: r.en.gender,
      matchType: r.matchType,
      origin: r.en.origin,
      meaning: r.en.meaning,
      chineseConnection: kwHitNames.length
        ? `中文名「${clean}」含${kwHitNames.join('、')}之意，与 ${r.en.name}（${r.en.keywords.join('·')}）意境同源。`
        : `中文名「${clean}」声韵与 ${r.en.name} 发音相近，读感流畅。`,
      traits: r.en.traits,
      impressionScore: r.impression,
    };
  });
}

// ==================== 预置参考名（仅演示用：分数/评语为编辑标注，字义/笔画/五行仍取真实字库） ====================
const REFERENCE_NAMES = {
  shuying: {
    id: 'shuying', givenName: '疏影', sourceType: '宋词',
    quote: '疏影横斜水清浅，暗香浮动月黄昏。', sourceTitle: '北宋 · 林逋《山园小梅》',
    vibes: ['清雅脱俗', '书香知性'], traits: ['独立清醒', '敏锐聪慧', '浪漫诗意'],
    score: 98, radar: { yinlv: 98, zixing: 95, yiyun: 99, wuxingScore: 96, shiyi: 100 },
    tonePattern: '阴平 · 上声（平仄相协，余音清越）',
    commentary: '取梅花清绝傲霜之姿，字形左右与左右结构相映，既有江南烟雨的婉约，又具独立高洁的书卷风骨。（参考演示名）',
  },
  yunqian: {
    id: 'yunqian', givenName: '云谦', sourceType: '论语周易',
    quote: '谦谦君子，用涉大川，吉。', sourceTitle: '《周易 · 谦卦》',
    vibes: ['温润如玉', '朗朗上口', '书香知性'], traits: ['沉稳内敛', '温润谦和', '豁达通透'],
    score: 97, radar: { yinlv: 97, zixing: 98, yiyun: 97, wuxingScore: 98, shiyi: 95 },
    tonePattern: '阳平 · 阴平（声调舒展，温厚清朗）',
    commentary: '「云」仅四画，极简灵动；「谦」十二画，端庄稳重。一繁一简之间尽显东方留白美学。（参考演示名）',
  },
  xinghe: {
    id: 'xinghe', givenName: '星河', sourceType: '唐诗',
    quote: '醉后不知天在水，满船清梦压星河。', sourceTitle: '元 · 唐温如《题龙阳县青草湖》',
    vibes: ['星河浪漫', '大气磅礴', '朗朗上口'], traits: ['热情自信', '浪漫诗意', '勇敢坚毅'],
    score: 96, radar: { yinlv: 98, zixing: 96, yiyun: 98, wuxingScore: 93, shiyi: 99 },
    tonePattern: '阴平 · 阳平（清越辽阔，富有画面感）',
    commentary: '水火既济之象，既有仰望星空的浪漫主义胸怀，又有长河奔流的笃定气魄，男女皆宜。（参考演示名）',
  },
  qingjia: {
    id: 'qingjia', givenName: '清嘉', sourceType: '诗经',
    quote: '尔殽既嘉，敬慎威仪，柔嘉维则。', sourceTitle: '《诗经 · 大雅 · 抑》',
    vibes: ['清雅脱俗', '温润如玉', '书香知性'], traits: ['温润谦和', '敏锐聪慧', '独立清醒'],
    score: 97, radar: { yinlv: 96, zixing: 95, yiyun: 98, wuxingScore: 99, shiyi: 97 },
    tonePattern: '阴平 · 阴平（清亮柔和，娓娓动听）',
    commentary: '清澈而嘉美，水生木相生，取《诗经》「柔嘉维则」的品德期许，既有江南风物的灵秀，又端庄大气。（参考演示名）',
  },
};
function buildReferenceName(id, surname) {
  const ref = REFERENCE_NAMES[id];
  if (!ref) return null;
  const chars = Array.from(ref.givenName).map((ch) => {
    const info = lib.CHAR_MAP[ch];
    return info
      ? { char: ch, pinyin: info.py, strokes: info.strokes, wuxing: info.wx, meaning: info.meanings[0] }
      : { char: ch, pinyin: '', strokes: 0, wuxing: '木', meaning: '' };
  });
  const dupInfo = estimateDuplicateRate((surname || '林') + ref.givenName, SURNAME_RATIO[surname] || 0.5, { charFreq: CHAR_FREQ });
  return { ...ref, chars, duplicateRate: dupInfo.text, dupIsEstimate: dupInfo.isEstimate };
}

module.exports = {
  SHULI_TABLE,
  calcWuge,
  shuliOf,
  phoneticScore,
  tonePatternText,
  generateNames,
  evaluateName,
  getDailyAuspiciousChar,
  generateEnglishNamesFromChinese,
  buildReferenceName,
  REFERENCE_NAMES,
  radicalWuxing,
  wuxingOf,
  strokesOf,
  pyOf,
};
