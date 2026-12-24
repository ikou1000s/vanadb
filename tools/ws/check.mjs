// WSのページの点検：ブログ記事164の計算機（控えの本文）と連携の決まり・属性・組み合わせが同じか、ページのリンク先があるか
import fs from 'node:fs'; import { RULES, pair } from '../../src/wspages.mjs';
let t = fs.readFileSync(process.argv[2], 'utf8').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const i = t.indexOf('[{"id":1,"n"'), e = t.indexOf('}],[[', i), ws = JSON.parse(t.slice(i, e + 2)), r0 = e + 3, rules = JSON.parse(t.slice(r0, t.indexOf(']],{', r0) + 2));
const S = l => l.map(x => x.join('>')).sort().join('|'); console.log('決まり', RULES.length, rules.length, S(RULES) === S(rules) ? '一致' : '違う');
const txt = s => s.replace(/<[^>]+>/g, ''); const own = new Map(); let bad = 0, link = 0, miss = new Set();
for (const w of ws) { const h = fs.readFileSync(`site/ws/${w.id}.html`, 'utf8'); const b = h.slice(h.indexOf('class="badges"'), h.indexOf('class="jobsrow"')); const p = [...b.matchAll(/class="sc [^"]*">([^<]*)/g)].map(m => m[1]); own.set(w.id, p); if (p.join() !== w.p.join() || !h.includes(`<h1>${w.n}</h1>`)) { bad++; console.log('違い', w.id, w.n, p.join(), '／', w.p.join()); } }
let pn = 0, pb = 0; for (const a of ws) { const h = fs.readFileSync(`site/ws/${a.id}.html`, 'utf8'), nx = a.p.length ? h.slice(h.indexOf('id="next"'), h.indexOf('id="prev"')) : '', pv = a.p.length ? h.slice(h.indexOf('id="prev"'), h.indexOf('1回目の連携の組み合わせ')) : '';
  for (const b of ws) { const q = (x, y) => { for (const m of x) for (const n of y) { const r = rules.find(z => z[0] === m && z[1] === n); if (r) return r[2]; } return ''; }; pn++; if (nx.includes(`/ws/${b.id}.html"`) !== !!q(a.p, b.p) || pv.includes(`/ws/${b.id}.html"`) !== !!q(b.p, a.p)) { pb++; if (pb < 8) console.log(a.n, b.n); } } }
console.log('WS', ws.length, '属性の違い', bad, '組み合わせ', pn, '違い', pb);
for (const f of fs.readdirSync('site/ws')) for (const m of fs.readFileSync('site/ws/' + f, 'utf8').matchAll(/href="\/([^"#?]*)/g)) { link++; if (m[1] && !fs.existsSync('site/' + m[1])) miss.add(m[1]); }
console.log('リンク', link, '切れ', [...miss]);
