// ワークスグリース（Heemo-Weemo）の分を、用語辞典の値と突き合わせる（確かめるだけ・取り込まない）
// 使い方：node tools/augwiki/check_hw.mjs <src/augwiki.json> <fetch_ffo.mjs で取った品ごとの記事.json>
// 品の記事の「以下のオーグメントを付与できる」の次の値か、胴の記事にある一式の表（品の名前〜次の品の名前の間で、値だけの所）を読む
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const [A, F] = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), items = readLua('data/items.lua');
const n = s => s.normalize('NFKC').replace(/\s+/g, ' ').trim(), AUG = /^[HM]P\+\d+( [HM]P\+\d+)?$/;
const all = Object.entries(A).filter(([, w]) => w.k === 'hw').map(([id]) => n(items.get(+id).ja)), set = {};
for (const f of Object.values(F)) { const t = f.t.map(n), i = t.lastIndexOf('オーグメント'); if (i < 0) continue; let cur = ''; for (const x of t.slice(i)) { if (/^(合計|関連項目)$/.test(x)) break; if (all.includes(x)) cur = x; else if (cur && AUG.test(x)) set[cur] = x; } }
let ok = 0, one = 0, tab = 0; const odd = [], none = [];
for (const [id, w] of Object.entries(A)) {
  if (w.k !== 'hw') continue;
  const ja = n(items.get(+id).ja), mine = w.p[0][1].map(x => x[1] + x[2]).join(' '), t = (F[id] || { t: [] }).t.map(n), i = t.findIndex(x => /以下のオーグメントを付与できる/.test(x)), own = i >= 0 && AUG.test(t[i + 1]) ? t[i + 1] : '';
  const refs = [own, set[ja]].filter(Boolean); if (own) one++; if (set[ja]) tab++;
  if (!refs.length) none.push(`${id} ${ja}：${mine}${w.w ? '（印あり）' : '（印なし・直す）'}`); else if (refs.every(r => r === mine)) { ok++; if (w.w) odd.push(`${id} ${ja}：辞典にあるのに印が付いている`); } else odd.push(`${id} ${ja}：こちら ${mine}／辞典 ${refs.join('・')}`);
}
console.log('一致', ok, '（品の記事', one, '・一式の表', tab, '）／違い', odd.length, '／辞典に値が無い', none.length); for (const x of [...odd, '--', ...none]) console.log(x);
