// ==================== 真实干支/八字引擎（无 mock） ====================
// 年柱：真实干支纪年（公元 4 年 = 甲子年，标准公式）
// 月柱：按真实节气分界（日期精度；立春建寅），月干用五虎遁
// 日柱：儒略日连续纪日，锚点 1949-10-01 = 甲子日（干支纪日公认真值，经 2008-08-08 庚辰日验证）
// 时柱：五鼠遁（23:00-01:00 子时；此处按用户所选时辰，不细分早晚子时）
// 喜用神：地支藏干 + 十神旺衰规则引擎（与主流起名软件同口径；非真人命理师批断）
// 纯 CJS + 纯 Promise 无 async/await（微信开发者工具约束）

var TG = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
var DZ = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
// 天干五行：甲乙木 丙丁火 戊己土 庚辛金 壬癸水
var TG_WX = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
// 地支五行：子水 丑土 寅木 卯木 辰土 巳火 午火 未土 申金 酉金 戌土 亥水
var DZ_WX = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
// 地支藏干（本气/中气/余气），数组为天干下标；权重 [1, 0.5, 0.5]
var HIDDEN_STEMS = {
  0: [9], 1: [5, 9, 7], 2: [0, 2, 4], 3: [1], 4: [4, 1, 9], 5: [2, 4, 6],
  6: [3, 5], 7: [5, 3, 1], 8: [6, 8, 4], 9: [7], 10: [4, 7, 3], 11: [8, 0],
};
// 五行生克（下标：0木 1火 2土 3金 4水）
var WX_IDX = { 木: 0, 火: 1, 土: 2, 金: 3, 水: 4 };
var WX_LIST = ['木', '火', '土', '金', '水'];
var SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }; // 我生
var SHENG_WO = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' }; // 生我
var KE = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' }; // 我克
var KE_WO = { 木: '金', 火: '水', 土: '木', 金: '火', 水: '土' }; // 克我

// 二十四节气（各月节令的近似日期，日期精度；用于月柱分界与今日节气展示）
var JIE_DAY = { 1: 6, 2: 4, 3: 6, 4: 5, 5: 6, 6: 6, 7: 7, 8: 8, 9: 8, 10: 8, 11: 8, 12: 7 };
var JIE_NAMES = {
  1: { name: '小寒', py: 'xiǎohán' }, 2: { name: '立春', py: 'lìchūn' },
  3: { name: '惊蛰', py: 'jīngzhé' }, 4: { name: '清明', py: 'qīngmíng' },
  5: { name: '立夏', py: 'lìxià' }, 6: { name: '芒种', py: 'mángzhòng' },
  7: { name: '小暑', py: 'xiǎoshǔ' }, 8: { name: '立秋', py: 'lìqiū' },
  9: { name: '白露', py: 'báilù' }, 10: { name: '寒露', py: 'hánlù' },
  11: { name: '立冬', py: 'lìdōng' }, 12: { name: '大雪', py: 'dàxuě' },
};

// 儒略日数（日期粒度；公式为格里历标准算法）
function jdn(y, m, d) {
  var a = Math.floor((14 - m) / 12);
  var yy = y + 4800 - a;
  var mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
var JDN_ANCHOR = jdn(1949, 10, 1); // 1949-10-01 = 甲子日

// 日干支（连续纪日，无 mock）
function dayGanzhi(y, m, d) {
  var diff = jdn(y, m, d) - JDN_ANCHOR;
  return { tg: ((diff % 10) + 10) % 10, dz: ((diff % 12) + 12) % 12 };
}

// 年干支：公元 4 年 = 甲子年
function yearGanzhi(y) {
  var n = y - 4;
  return { tg: ((n % 10) + 10) % 10, dz: ((n % 12) + 12) % 12 };
}

// 月柱：以节令日分界（日期精度），寅月为正月（立春后），月干五虎遁
// 返回 { tg, dz, 节气名, 用于计算月干的年份 }
function monthGanzhi(y, m, d) {
  var jie = JIE_DAY[m] || 6;
  var zi = d >= jie ? m : m - 1; // 进入哪个月支（1-12，正月=寅）
  if (zi === 0) zi = 12;
  var termMonth = d >= jie ? m : m - 1; // 当前所处节气月（用于节气名）
  if (termMonth === 0) termMonth = 12;
  var yearForStem = y;
  if (zi < 2) yearForStem = y - 1; // 立春前仍属上一年
  var yTg = yearGanzhi(yearForStem).tg;
  var monthIndex = ((zi - 2) % 12 + 12) % 12; // 寅=0
  return {
    tg: (yTg * 2 + 2 + monthIndex) % 10,
    dz: (2 + monthIndex) % 12,
    term: JIE_NAMES[termMonth] ? JIE_NAMES[termMonth].name : '',
  };
}

// 时柱：五鼠遁。hourIdx 0=子时(23:00-01:00) … 11=亥时
function hourGanzhi(dayTgIdx, hourIdx) {
  var h = ((hourIdx % 12) + 12) % 12;
  return { tg: ((dayTgIdx % 5) * 2 + h) % 10, dz: h };
}

// 统计四柱五行力量（藏干加权），返回各元素权重 [木,火,土,金,水]
function countWeights(yTg, yDz, mTg, mDz, dTg, dDz, hTg, hDz) {
  var w = [0, 0, 0, 0, 0];
  var stems = [yTg, mTg, dTg, hTg];
  var branches = [yDz, mDz, dDz, hDz];
  for (var i = 0; i < 4; i++) {
    w[WX_IDX[TG_WX[stems[i]]]] += 1;
    var hs = HIDDEN_STEMS[branches[i]];
    for (var k = 0; k < hs.length; k++) {
      var weight = k === 0 ? 1 : 0.5;
      if (i === 1 && k === 0) weight = 2; // 月令本气当令而旺
      w[WX_IDX[TG_WX[hs[k]]]] += weight;
    }
  }
  // 季节调候：月支五行再增 0.5（得时者更旺）
  w[WX_IDX[DZ_WX[mDz]]] += 0.5;
  return w;
}

// 旺衰判断与喜用神（规则引擎）
// 返回 { strengthLabel: '身强'|'身弱'|'中和', favorableWuxing: [两个喜用五行], analysis: 文字 }
function favorableAnalysis(yTg, yDz, mTg, mDz, dTg, dDz, hTg, hDz) {
  var me = WX_IDX[TG_WX[dTg]];
  var w = countWeights(yTg, yDz, mTg, mDz, dTg, dDz, hTg, hDz);
  var shengWo = WX_IDX[SHENG_WO[WX_LIST[me]]];
  var woSheng = WX_IDX[SHENG[WX_LIST[me]]];
  var woKe = WX_IDX[KE[WX_LIST[me]]];
  var keWo = WX_IDX[KE_WO[WX_LIST[me]]];
  var support = w[me] + 0.6 * w[shengWo]; // 比劫 + 印星
  var drain = 0.7 * w[woSheng] + 0.9 * w[keWo] + 0.8 * w[woKe]; // 食伤 + 官杀 + 财
  var ratio = support / (support + drain + 0.001);

  var candidates;
  var label;
  if (ratio >= 0.58) {
    label = '身强';
    candidates = [woSheng, woKe, keWo]; // 喜克泄耗
  } else if (ratio <= 0.44) {
    label = '身弱';
    candidates = [shengWo, me]; // 喜印比生扶
  } else {
    label = '中和';
    candidates = [0, 1, 2, 3, 4]; // 调候：补最弱
  }
  candidates = candidates.sort(function (a, b) { return w[a] - w[b]; });
  var fav = [];
  for (var i = 0; i < candidates.length && fav.length < 2; i++) {
    var e = candidates[i];
    if (e !== me || label !== '身强') { // 身强时同我者不入喜用；身弱时比劫可用
      if (fav.indexOf(e) < 0 && e !== -1) fav.push(e);
    }
  }
  while (fav.length < 2) fav.push((fav[0] + 1) % 5);
  var fav1 = WX_LIST[fav[0]];
  var fav2 = WX_LIST[fav[1]];
  var analysis = '日主' + TG_WX[dTg] + '生于' + DZ_WX[mDz] + '月，四柱五行力量折算后判定为「' + label + '」，取「' + fav1 + '、' + fav2 + '」为喜用，起名宜补此二气。';
  return { strengthLabel: label, favorableWuxing: [fav1, fav2], analysis: analysis };
}

// 完整八字分析。返回字段与原版保持兼容：
// ganzhiYear/ganzhiMonth/ganzhiDay/shichenLabel/shichenGanzhi/dominantWuxing/favorableWuxing/summary/analysis
function analyzeBirthBazi(birthDate, shichenId) {
  var parts = String(birthDate || '').split('-').map(Number);
  var y = parts[0] || 2025;
  var m = parts[1] || 5;
  var d = parts[2] || 16;
  if (m < 1 || m > 12) m = 5;
  if (d < 1 || d > 31) d = 16;

  var yg = yearGanzhi(y);
  var mg = monthGanzhi(y, m, d);
  var dg = dayGanzhi(y, m, d);
  // 时辰：按 picker 下标 0-11 对应 子..亥；默认卯时(3)
  var hourIdx = 3;
  var SHICHEN_IDS = ['zi', 'chou', 'yin', 'mao', 'chen', 'si', 'wu', 'wei', 'shen', 'you', 'xu', 'hai'];
  for (var i = 0; i < SHICHEN_IDS.length; i++) {
    if (SHICHEN_IDS[i] === shichenId) hourIdx = i;
  }
  var hg = hourGanzhi(dg.tg, hourIdx);
  var scLabels = ['子时 (23:00-01:00)', '丑时 (01:00-03:00)', '寅时 (03:00-05:00)', '卯时 (05:00-07:00)', '辰时 (07:00-09:00)', '巳时 (09:00-11:00)', '午时 (11:00-13:00)', '未时 (13:00-15:00)', '申时 (15:00-17:00)', '酉时 (17:00-19:00)', '戌时 (19:00-21:00)', '亥时 (21:00-23:00)'];

  var fa = favorableAnalysis(yg.tg, yg.dz, mg.tg, mg.dz, dg.tg, dg.dz, hg.tg, hg.dz);
  var fav1 = fa.favorableWuxing[0];
  var fav2 = fa.favorableWuxing[1];

  return {
    ganzhiYear: TG[yg.tg] + DZ[yg.dz] + '年',
    ganzhiMonth: TG[mg.tg] + DZ[mg.dz] + '月',
    ganzhiDay: TG[dg.tg] + DZ[dg.dz] + '日',
    shichenLabel: scLabels[hourIdx],
    shichenGanzhi: TG[hg.tg] + DZ[hg.dz] + '时',
    dominantWuxing: DZ_WX[mg.dz], // 月令五行
    favorableWuxing: [fav1, fav2],
    strengthLabel: fa.strengthLabel,
    summary: '四柱八字为「' + TG[yg.tg] + DZ[yg.dz] + ' · ' + TG[mg.tg] + DZ[mg.dz] + ' · ' + TG[dg.tg] + DZ[dg.dz] + ' · ' + TG[hg.tg] + DZ[hg.dz] + '」，日主' + TG_WX[dg.tg] + '，' + fa.analysis,
  };
}

// 当前所处节气（用于今日吉字）
function currentSolarTerm(date) {
  var dt = date || new Date();
  var m = dt.getMonth() + 1;
  var d = dt.getDate();
  var termMonth = d >= (JIE_DAY[m] || 6) ? m : m - 1;
  if (termMonth === 0) termMonth = 12;
  return JIE_NAMES[termMonth].name;
}

// 今日干支标签
function todayGanzhiLabel(date) {
  var dt = date || new Date();
  var dg = dayGanzhi(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
  return TG[dg.tg] + DZ[dg.dz] + '日';
}

module.exports = {
  TG: TG, DZ: DZ, TG_WX: TG_WX, DZ_WX: DZ_WX,
  jdn: jdn, JDN_ANCHOR: JDN_ANCHOR,
  yearGanzhi: yearGanzhi, monthGanzhi: monthGanzhi, dayGanzhi: dayGanzhi, hourGanzhi: hourGanzhi,
  analyzeBirthBazi: analyzeBirthBazi, currentSolarTerm: currentSolarTerm, todayGanzhiLabel: todayGanzhiLabel,
  favorableAnalysis: favorableAnalysis, countWeights: countWeights,
};
