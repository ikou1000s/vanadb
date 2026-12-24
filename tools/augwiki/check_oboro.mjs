// Oboro の分を、用語辞典の同じランクの段と1つずつ突き合わせる（確かめるだけ・取り込まない）
// 使い方：node tools/augwiki/check_oboro.mjs <src/augwiki.json> <辞典の本文.json>
import fs from 'node:fs';
import { statJa } from '../../src/augwiki.mjs';
import { readLua } from '../../src/lua.mjs';
const [, , aF, fF] = process.argv, A = JSON.parse(fs.readFileSync(aF, 'utf8')), F = JSON.parse(fs.readFileSync(fF, 'utf8')), items = readLua('data/items.lua');
const n = s => s.normalize('NFKC').replace(/ALL BP/g, 'ALLBP').replace(/[「」"]/g, '');
const loose = s => s.replace(/%$/, '').replace(/のダメージ/g, 'ダメージ').replace(/確率(\d)/, '確率+$1').replace(/回復(\d)/, '回復+$1').replace(/^D(\+?\d)/, 'D$1');
const BASE = { 21575: 21573, 22099: 22097 }; // 同じ武器の元の名前の記事を見る
let ok = 0; const odd = [], none = [], gap = [];
for (const [id, a] of Object.entries(A)) {
  if (a.k !== 'oboro') continue;
  const ja = items.get(+id).ja, f = F[BASE[id] || id]; if (!f) { none.push(id + ' ' + ja + ' 記事なし'); continue; }
  const t = f.t.map(n), h = t.findIndex((x, i) => /^Rank$/i.test(x) && /Type|オーグメント/.test(t[i + 1] || '')), i = h < 0 ? -1 : t.findIndex((x, k) => k > h && x === String(a.r));
  if (i < 0) { none.push(id + ' ' + ja + ' ' + a.r + 'の段なし ' + f.u); continue; }
  const cells = []; for (let k = i + 1; k < t.length && (/^\[\d\]/.test(t[k]) || t[k] === 'メインウェポン:'); k++) { if (t[k] === 'メインウェポン:') continue; if (/^\[1\]/.test(t[k])) cells.push([]); cells[cells.length - 1].push(...t[k].replace(/^\[\d\]/, '').trim().split(/\s+(?=\S)/)); }
  const bad = [];
  if (cells.length !== a.p.length) bad.push('型の数 ' + a.p.length + '/' + cells.length);
  a.p.forEach(([ty, ls], c) => {
    const r = (cells[c] || []).map(loose), miss = [];
    for (const x of ls.flat()) { const s = loose(n(statJa(x))); if (x[2] === '?') { const nm = s.replace(/\(値は未確認\)$/, ''), k = r.findIndex(y => y.replace(/[+\-]\d*%?$/, '') === nm); gap.push(id + ' ' + ja + ' ' + ty + ' ' + nm + ' 辞典：' + (k < 0 ? '段に無い' : r[k])); if (k >= 0) r.splice(k, 1); continue; } const k = r.indexOf(s); if (k < 0) miss.push(s); else r.splice(k, 1); }
    if (miss.length || r.length) bad.push((ty || '-') + ' こちらだけ：' + (miss.join(' ') || 'なし') + '　辞典だけ：' + (r.join(' ') || 'なし'));
  });
  if (bad.length) odd.push(id + ' ' + ja + '（ランク' + a.r + '） ' + bad.join(' ／ ')); else ok++;
}
console.log('全部一致', ok, '／違いあり', odd.length, '／照合できない', none.length); for (const o of [...odd, ...none]) console.log(' ', o);
console.log('値が無い所', gap.length); for (const g of gap) console.log(' ', g);
