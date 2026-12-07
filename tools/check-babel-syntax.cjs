#!/usr/bin/env node
/**
 * 检查会导致 Babel 引入 @babel/runtime 的语法。
 *
 * 背景：微信开发者工具用 Babel 转译小程序 JS。某些语法特性会让 Babel 注入
 * @babel/runtime/helpers/* 依赖，而项目未安装该包，运行时直接抛：
 *   module '@babel/runtime/helpers/arrayWithHoles.js' is not defined
 * 整个模块加载失败（表现为画布/组件整块空白）。
 *
 * 已知触发语法：
 *   - 数组解构  const [a, b] = arr   /  ([a, b]) => {}
 *   - async/await（转成 regeneratorRuntime）
 *
 * 用法：node tools/check-babel-syntax.cjs
 * 建议在每次改动小程序代码后运行。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'miniprogram');

function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (f.endsWith('.js')) out.push(p);
  }
  return out;
}

const PATTERNS = [
  { name: '数组解构赋值', re: /(?:const|let|var)\s*\[[^\]]+\]\s*=/ },
  { name: '数组解构参数', re: /\(\s*\[[^\]]+\]\s*\)\s*=>/ },
  { name: '回调内数组解构', re: /\.(?:forEach|map|filter|reduce|some|every)\(\s*\(?\s*\[[^\]]+\]\s*\)?\s*=>/ },
  { name: '展开运算符', re: /\[\.\.\.[^\]]+\]/ },
  { name: 'async 函数', re: /\basync\s+(?:function|\()/ },
  { name: 'await 表达式', re: /\bawait\s+/ },
];

let total = 0;
const files = walk(ROOT);

for (const file of files) {
  const rel = path.relative(ROOT, file);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((ln, i) => {
    const t = ln.trim();
    // 跳过注释（避免误报文档里写的示例）
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
    for (const p of PATTERNS) {
      if (p.re.test(ln)) {
        if (total === 0) {
          console.log('发现会导致 Babel 注入 @babel/runtime 的语法：\n');
        }
        console.log(`  ${rel}:${i + 1}  [${p.name}]`);
        console.log(`      ${t.slice(0, 100)}`);
        total++;
      }
    }
  });
}

if (total === 0) {
  console.log(`✓ 检查通过（${files.length} 个文件，无危险语法）`);
  process.exit(0);
} else {
  console.log(`\n✗ 共 ${total} 处需要修复`);
  console.log('\n修复方法：');
  console.log('  数组解构  ([a, b]) => ...        →  function (pt) { const a = pt[0]; const b = pt[1]; ... }');
  console.log('  const [a, b] = arr               →  const a = arr[0]; const b = arr[1];');
  console.log('  async/await                      →  改为纯 Promise 链（.then / 递归）');
  process.exit(1);
}
