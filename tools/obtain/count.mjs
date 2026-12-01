import { toTpl } from './tpl.mjs'; import fs from 'node:fs';
const o = JSON.parse(fs.readFileSync('obtain.json')); const tpl = new Map(); let lines = 0;
const tr = {}; for (const f of ['tr1.json', 'tr2.json', 'tr3.json', 'tr4.json', 'tr5.json', 'tr6.json']) if (fs.existsSync(f)) for (const [e, j] of JSON.parse(fs.readFileSync(f))) tr[e] = j;
for (const secs of Object.values(o)) for (const [h, ls] of secs) for (let l of ls) { if (/^[*#:]*\s*(\{\||\||!)/.test(l) || /^\{\{|\}\}$|^<\/?[a-z]/i.test(l)) continue; const [t] = toTpl(l); if (!/[a-z]{3}/i.test(t.replace(/\{[NTJD]\d+\}/g, ''))) continue; lines++; tpl.set(t, (tpl.get(t) || 0) + 1); }
const ts = [...tpl].sort((a, b) => b[1] - a[1]); let hit = 0; for (const [t, n] of ts) if (tr[t]) hit += n;
console.log('行', lines, '型', ts.length, '訳あり', hit, Math.round(hit / lines * 100) + '%', '訳の数', Object.keys(tr).length);
const rest = ts.filter(([t]) => !tr[t]); fs.writeFileSync('rest.json', JSON.stringify(rest.map(([t, n]) => [t, n])));
const a = Number(process.argv[2] || 0), b = Number(process.argv[3] || 0); rest.slice(a, b).forEach(([t, n], i) => console.log((a + i) + '\t' + n + '\t' + t.slice(0, 150)));
