// 用語辞典の段階表と突き合わせる（確かめるだけ・取り込まない）。ランク30の段があれば同じ値か、無ければ最後の段より小さくなっていないかを見る
// 使い方：node tools/augwiki/check_ffo.mjs <辞典の本文.json>
import fs from 'node:fs';
import { lineJa } from '../../src/augwiki.mjs';
const A = JSON.parse(fs.readFileSync('src/augwiki.json', 'utf8')), F = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const n = s => s.normalize('NFKC').replace(/ALL BP/g, 'ALLBP').replace('STR/VIT+5', 'STR+5 VIT+5').replace('INT/MND+5', 'INT+5 MND+5').replace(/[\s:]/g, '').replace(/ー/g, 'ー');
const num = s => [...s.matchAll(/([+\-]?\d+)(?=%|$|[^\d])/g)].map(m => Math.abs(+m[1]));
const name = s => n(s).replace(/[+\-]?\d+%?/g, '#');
let same = 0, grow = 0; const odd = [];
for (const [id, a] of Object.entries(A)) {
  const f = F[id]; if (!f) { odd.push([id, '辞典の記事なし']); continue; }
  const i = f.t.findIndex(x => /^Rank$/.test(x)), e = f.t.findIndex((x, k) => k > i && /^(関連項目|コメント)/.test(x)); const t = i < 0 ? [] : f.t.slice(i, e < 0 ? undefined : e);
  // 段ごとに [番号]性能 を集める
  const rows = []; for (const x of t) { const m = /^(\d+)?\s*\[(\d)\]\]?(.*)$/.exec(x); if (m) { if (m[1]) rows.push([+m[1], []]); if (rows.length) rows.at(-1)[1].push([+m[2], m[3]]); } else if (/^\d+$/.test(x)) rows.push([+x, []]); }
  if (!rows.length) { odd.push([id, f.w, '段階表なし']); continue; }
  const [rank, last] = rows.at(-1); const mine = a.p.flatMap(p => p[1].map(lineJa));
  const lines = last.map(x => x[1]).filter(x => x && !/^[-―]$/.test(x));
  const miss = lines.filter(l => { const c = mine.filter(m => name(m) === name(l)); return !c.length || !c.some(m => rank === 30 ? n(m) === n(l) : num(m).every((v, k) => v >= num(l)[k])); });
  if (!miss.length && lines.length) { rank === 30 ? same++ : grow++; } else odd.push([id, f.w, 'ランク' + rank, '辞典：' + miss.join('｜'), 'こちら：' + mine.join('｜')]);
}
console.log('ランク30で全部一致', same, '／途中の段と矛盾なし', grow, '／要確認', odd.length); for (const o of odd) console.log(o.join('  '));
