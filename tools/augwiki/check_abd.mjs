// 錬成（アブダルスコア）の分を、用語辞典の錬成レシピの NQ・HQ の値と1つずつ突き合わせる（確かめるだけ・取り込まない）
// 使い方：node tools/augwiki/check_abd.mjs <src/augwiki.json か 抜き出し前の一覧.json> <辞典の本文.json>
// 辞典の書き方：「装備名 + アブダルスコア[×3]」の次に「NQ：装備名×1個（値）」「HQ：…（値）」
import fs from 'node:fs';
import { statJa } from '../../src/augwiki.mjs';
import { readLua } from '../../src/lua.mjs';
const [, , aF, fF] = process.argv, A = JSON.parse(fs.readFileSync(aF, 'utf8')), F = JSON.parse(fs.readFileSync(fF, 'utf8')), items = readLua('data/items.lua');
const n = s => s.normalize('NFKC').replace(/[「」"\s]/g, '');
const loose = s => n(s).replace(/%$/, '');
let ok = 0; const odd = [], none = [];
for (const [id, a] of Object.entries(A)) {
  if (a.k !== 'abd') continue;
  const ja = items.get(+id).ja, f = F[id]; if (!f) { none.push(id + ' ' + ja + ' 記事なし'); continue; }
  const t = f.t.map(x => x.normalize('NFKC')), i = t.findIndex(x => x.replace(/\s/g, '').startsWith(n(ja) + '+アブダルスコア'));
  if (i < 0) { none.push(id + ' ' + ja + ' レシピの行なし ' + f.u); continue; }
  const cnt = +(/×(\d)/.exec(t[i]) || [, 1])[1], val = k => { const l = t.slice(i + 1, i + 4).find(x => x.startsWith(k + ':')); return l ? (/\(([^()]*)\)\s*$/.exec(l) || [, ''])[1] : ''; };
  const nq = val('NQ'), hq = val('HQ'), mine = a.p[0][1].flat().length === 1 ? statJa(a.p[0][1][0][0]) : a.p[0][1].map(l => l.map(statJa).join(' ')).join(' ');
  const best = /[+\-]\d/.test(hq) ? hq : nq;
  const line = `${id} ${ja}｜こちら ${mine}｜辞典 NQ ${nq || '—'}／HQ ${hq || '—'}｜スコア×${cnt}（こちら×${a.n}）`;
  if (/[+\-]\d/.test(best) && loose(best) === loose(mine) && cnt === a.n) ok++; else odd.push(line);
}
console.log('辞典の一番良い値と一致', ok, '／違い・値なし', odd.length, '／照合できない', none.length); for (const o of [...odd, ...none]) console.log(' ', o);
