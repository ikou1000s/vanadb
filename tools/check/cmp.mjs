// 前の版と今の組み立てを突き合わせる（読むだけ・並列に読むので速い）：node tools/check/cmp.mjs <前のsite> [今のsite]
// 版の番号（?v=）は除いて比べ、フォルダごとの数と例を出す
import fs from 'node:fs'; import path from 'node:path';
const [, , A, B = 'site'] = process.argv, t0 = Date.now(), list = d => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.relative(d, path.join(e.parentPath || e.path, e.name)).replace(/\\/g, '/'));
const a = new Set(list(A)), b = new Set(list(B)), all = [...new Set([...a, ...b])], n = s => s.replace(/\?v=[a-z0-9]+/g, ''), out = {}, add = (k, f) => { const g = k + ' ' + (f.includes('/') ? f.split('/')[0] + '/' : f); (out[g] = out[g] || []).push(f); };
let i = 0; const rd = (d, f) => fs.promises.readFile(path.join(d, f), 'utf8');
await Promise.all(Array.from({ length: 32 }, async () => { while (i < all.length) { const f = all[i++]; if (!a.has(f)) add('増えた', f); else if (!b.has(f)) add('消えた', f); else { const [x, y] = await Promise.all([rd(A, f), rd(B, f)]); if (x !== y && n(x) !== n(y)) add('変わった', f); } } }));
for (const [k, v] of Object.entries(out).sort((x, y) => y[1].length - x[1].length)) console.log(k, v.length, v.slice(0, 3).join(' ')); console.log('全', all.length, '秒', (Date.now() - t0) / 1000);
