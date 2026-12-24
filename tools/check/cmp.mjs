// 前の組み立てと今の組み立てを突き合わせる（読むだけ・並列に読むので約5秒）。写しは作らず、中身の指紋だけを残す
// 組み立てる前：node tools/check/cmp.mjs save <指紋.json>　組み立てた後：node tools/check/cmp.mjs <指紋.json か 前のsiteのフォルダ> [今のsite]
// 版の番号（?v=）は除いて比べ、フォルダごとの数と例を出す
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const t0 = Date.now(), list = d => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.relative(d, path.join(e.parentPath || e.path, e.name)).replace(/\\/g, '/'));
const print = async d => { const l = list(d), o = {}; let i = 0; await Promise.all(Array.from({ length: 32 }, async () => { while (i < l.length) { const f = l[i++]; o[f] = createHash('sha1').update((await fs.promises.readFile(path.join(d, f), 'latin1')).replace(/\?v=[a-z0-9]+/g, ''), 'latin1').digest('hex'); } })); return o; };
const [, , A, B = 'site'] = process.argv;
if (A === 'save') { const o = await print('site'); fs.writeFileSync(B, JSON.stringify(o)); console.log('指紋', Object.keys(o).length, '秒', (Date.now() - t0) / 1000); process.exit(); }
const [a, b] = await Promise.all([fs.statSync(A).isDirectory() ? print(A) : JSON.parse(fs.readFileSync(A, 'utf8')), print(B)]), out = {}, add = (k, f) => { const g = k + ' ' + (f.includes('/') ? f.split('/')[0] + '/' : f); (out[g] = out[g] || []).push(f); };
for (const f of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[f] !== b[f]) add(!a[f] ? '増えた' : !b[f] ? '消えた' : '変わった', f);
for (const [k, v] of Object.entries(out).sort((x, y) => y[1].length - x[1].length)) console.log(k, v.length, v.slice(0, 3).join(' '));
console.log('違い', Object.values(out).flat().length, '／全', Object.keys(b).length, '秒', (Date.now() - t0) / 1000);
