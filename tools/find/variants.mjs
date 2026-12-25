// サイト内検索の点検（読むだけ・約40秒）：node tools/find/variants.mjs
// 全部の名前を打ちかえて（ひらがな・記号なし・小さい字を大きく・ヴ→ブ・長音なし・ローマ数字→数字）、0件になる物を数える
import fs from 'fs';
const src = fs.readFileSync('src/find.js', 'utf8');
const body = src.slice(src.indexOf('(() => {') + 8, src.indexOf('  // ── 検索窓'));
const f = new Function(body + '\nreturn {prep,norm,loose,search,set:d=>{data=d}};')();
const a = JSON.parse(fs.readFileSync('site/find.json')), b = JSON.parse(fs.readFileSync('site/find-x.json'));
f.prep(a); f.prep(b); a.kinds = b.kinds; a.rows = a.rows.concat(b.rows); f.set(a);
const up = c => String.fromCharCode(c.charCodeAt(0) + 1);
const T = {
  ひらがな: s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)),
  記号なし: s => s.replace(/[^\p{L}\p{N}ー]/gu, ''),
  小さい字を大きく: s => s.replace(/[ァィゥェォャュョッ]/g, up),
  ヴをブ: s => s.replace(/ヴァ/g, 'バ').replace(/ヴィ/g, 'ビ').replace(/ヴェ/g, 'ベ').replace(/ヴォ/g, 'ボ').replace(/ヴ/g, 'ブ'),
  長音なし: s => s.replace(/ー/g, ''),
  ローマ数字: s => s.replace(/(?<![A-Za-z])(IV|V|III|II|VI)$/, x => ({ II: 2, III: 3, IV: 4, V: 5, VI: 6 })[x]),
};
const by = new Map(); for (const r of a.rows) { r.L = [r.k, r.e, r.y].map(f.loose); if (!by.has(r[2])) by.set(r[2], []); by.get(r[2]).push(r); }
for (const [n, t] of Object.entries(T)) {
  let tried = 0; const rest = [], zero = [];
  for (const [name, rs] of by) {
    const q = t(name).trim(); if (!q || q === name) continue; tried++;
    const w = q.split(/[\s　]+/).map(f.norm).filter(Boolean), l = w.map(f.loose);
    // 自分の行に当たる物は0件にならないので、本物の検索（1語 約30ミリ秒）は残りだけにかける
    if (w.length && rs.some(r => w.every(x => r.k.includes(x) || r.e.includes(x) || (r.y && r.y.includes(x))))) continue;
    if (l.length && l.every(Boolean) && l.some(x => (x.length > 2 && /[ァ-ヶ]/.test(x)) || (x.length > 3 && /[一-龠]/.test(x))) && rs.some(r => l.every(x => r.L.some(y => y.includes(x))))) continue;
    rest.push([name, q]);
  }
  for (const [name, q] of rest) if (!f.search(q).length) zero.push(name + ' → ' + q);
  console.log(`${n}: 試した${tried} 0件${zero.length} 例 ${zero.slice(0, 5).join(' / ')}`);
}
