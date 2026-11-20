// 合并 hanziLib.part1-4.js → miniprogram/utils/hanziLib.js（按字去重，保留首个），并做一致性校验
// 用法（项目根目录）: node tools/genHanziLib.cjs
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dir = __dirname;
const outDir = path.join(root, 'miniprogram', 'utils');
const parts = ['hanziLib.part1.js', 'hanziLib.part2.js', 'hanziLib.part3.js', 'hanziLib.part4.js']
  .map((f) => require(path.join(dir, f)));

const WX_SET = ['木', '火', '土', '金', '水'];
const GENDER_SET = ['boy', 'girl', 'neutral'];
const VIBE_SET = ['清雅脱俗', '大气磅礴', '温润如玉', '书香知性', '朗朗上口', '星河浪漫'];
const TRAIT_SET = ['勇敢坚毅', '热情自信', '独立清醒', '沉稳内敛', '敏锐聪慧', '豁达通透', '温润谦和', '浪漫诗意'];
const SOURCE_SET = ['诗经', '楚辞', '唐诗', '宋词', '论语周易'];

let errors = [];
let dupChars = [];

// 姓氏
const surnames = parts[0].SURNAMES || [];
{
  const seen = new Set();
  surnames.forEach((s, i) => {
    if (seen.has(s.ch)) errors.push(`姓氏重复: ${s.ch}`);
    seen.add(s.ch);
    if (!s.py || !/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+$/.test(s.py)) errors.push(`姓氏拼音异常: ${JSON.stringify(s)}`);
    if (!s.strokes || s.strokes <= 0) errors.push(`姓氏笔画异常: ${s.ch}`);
    if (!WX_SET.includes(s.wx)) errors.push(`姓氏五行异常: ${s.ch}=${s.wx}`);
  });
}

// 名字用字：合并 + 去重
const merged = [];
{
  const seen = new Set();
  for (const p of parts) {
    for (const c of p.CHARS || []) {
      if (seen.has(c.ch)) {
        dupChars.push(c.ch);
        continue;
      }
      seen.add(c.ch);
      merged.push(c);
    }
  }
}
merged.forEach((c) => {
  if (!c.py || !/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+$/.test(c.py)) errors.push(`拼音异常: ${JSON.stringify({ ch: c.ch, py: c.py })}`);
  if (!c.strokes || c.strokes <= 0) errors.push(`笔画异常: ${c.ch}=${c.strokes}`);
  if (!WX_SET.includes(c.wx)) errors.push(`五行异常: ${c.ch}=${c.wx}`);
  if (!GENDER_SET.includes(c.gender)) errors.push(`性别异常: ${c.ch}=${c.gender}`);
  (c.vibes || []).forEach((v) => { if (!VIBE_SET.includes(v)) errors.push(`vibe异常: ${c.ch}=${v}`); });
  (c.traits || []).forEach((t) => { if (!TRAIT_SET.includes(t)) errors.push(`trait异常: ${c.ch}=${t}`); });
  (c.sources || []).forEach((s) => { if (!SOURCE_SET.includes(s.type)) errors.push(`source type异常: ${c.ch}=${s.type}`); });
  if (typeof c.hot !== 'boolean') errors.push(`hot字段异常: ${c.ch}`);
});

// 构建索引
const CHAR_MAP = {};
merged.forEach((c) => { CHAR_MAP[c.ch] = c; });
const SURNAME_MAP = {};
surnames.forEach((s) => { SURNAME_MAP[s.ch] = s; });

const out = `// 本文件由 genHanziLib.cjs 自动生成，勿手改；源头在 hanziLib.part1-4.js
// 真实姓名学字库：拼音声调/笔画数/五行/字义/典籍出处均按通行字书整理
module.exports = {
  SURNAMES: ${JSON.stringify(surnames, null, 1)},
  CHARS: ${JSON.stringify(merged, null, 1)},
  CHAR_MAP: ${JSON.stringify(CHAR_MAP, null, 1)},
  SURNAME_MAP: ${JSON.stringify(SURNAME_MAP, null, 1)},
};
`;

fs.writeFileSync(path.join(outDir, 'hanziLib.js'), out, 'utf8');

console.log('surnames:', surnames.length);
console.log('chars merged:', merged.length);
console.log('duplicates removed:', dupChars.join(' ') || '(none)');
if (errors.length) {
  console.log('ERRORS (' + errors.length + '):');
  errors.slice(0, 40).forEach((e) => console.log(' -', e));
} else {
  console.log('consistency: all ok');
}
