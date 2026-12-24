// サイト全体の出力の控え（前後比較用）：node tools/augwiki/hash.mjs 出力.json ／ 比べる：node tools/augwiki/hash.mjs 前.json 後.json
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const [, , a, b] = process.argv;
if (b) {
  const x = JSON.parse(fs.readFileSync(a)), y = JSON.parse(fs.readFileSync(b)); const g = new Map(); const put = (k, f) => { const d = k + ' ' + (f.includes('/') ? f.split('/')[0] + '/' : f); if (!g.has(d)) g.set(d, []); g.get(d).push(f); };
  for (const f of new Set([...Object.keys(x), ...Object.keys(y)])) if (!(f in y)) put('消えた', f); else if (!(f in x)) put('増えた', f); else if (x[f] !== y[f]) put('変わった', f);
  console.log('前', Object.keys(x).length, '後', Object.keys(y).length); for (const [k, l] of g) console.log(k, l.length, l.slice(0, 6).join(' '));
} else {
  const out = {}; const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else out[path.relative('site', p).replace(/\\/g, '/')] = createHash('md5').update(/\.(html|xml)$/.test(e.name) ? fs.readFileSync(p, 'utf8').replace(/\?v=[\w.-]+/g, '') : fs.readFileSync(p)).digest('hex'); } };
  walk('site'); fs.writeFileSync(a, JSON.stringify(out)); console.log(Object.keys(out).length, 'ファイル');
}
