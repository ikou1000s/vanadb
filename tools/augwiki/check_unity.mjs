// ユニティの分を、用語辞典のランク15（最大）の段と1つずつ突き合わせる（確かめるだけ・取り込まない）
// 使い方：node tools/augwiki/check_unity.mjs <src/augwiki.json> <辞典の本文.json>
import fs from 'node:fs';
import { statJa } from '../../src/augwiki.mjs';
import { readLua } from '../../src/lua.mjs';
const [, , aF, fF] = process.argv, A = JSON.parse(fs.readFileSync(aF, 'utf8')), F = JSON.parse(fs.readFileSync(fF, 'utf8')), items = readLua('data/items.lua');
const n = s => s.normalize('NFKC').replace(/ALL BP/g, 'ALLBP').replace(/[「」"]/g, '');
const loose = s => s.replace(/%$/, '').replace(/^攻撃/, '攻');
const MAT = { 4086: '鱗', 4087: '皮', 4088: '羽' };
let ok = 0; const odd = [], none = [], cond = {}, pct = [];
for (const [id, a] of Object.entries(A)) {
  if (a.k !== 'unity') continue;
  const ja = items.get(+id).ja, f = F[id]; if (!f) { none.push(id + ' ' + ja + ' 記事なし'); continue; }
  const t = f.t.map(n), h = t.findIndex((x, i) => /^Rank$/i.test(x) && /追加性能|オーグメント/.test(t[i + 1] || '')), i = h < 0 ? -1 : t.findIndex((x, k) => k > h && /^(Rank)?15$/i.test(x));
  if (i < 0) { none.push(id + ' ' + ja + ' 15の段なし ' + f.u); continue; }
  const rows = []; for (let k = i + 1; k < t.length && /^\[\d\]/.test(t[k]); k++) rows.push(t[k].replace(/^\[\d\]/, '').trim());
  const m = (/色褪せた(.)/.exec(t.join('')) || [])[1]; if (m !== MAT[a.m]) odd.push(id + ' ' + ja + ' 素材が違う：' + m);
  const c = (/シェオル\s*(.)の出口/.exec(t.join('')) || [])[1]; const ck = MAT[a.m] + '→' + c; cond[ck] = (cond[ck] || 0) + 1;
  const mine = a.p[0][1].map(l => { let who = ''; return l.map(x => { const s = n(statJa(x)); return s; }); }).flat();
  const dic = rows.flatMap(r => { let who = ''; return r.split(/\s+/).filter(Boolean).map(x => { const w = /^(ペット|召喚獣|飛竜|オートマトン|羅盤):(.*)$/.exec(x); if (w) { who = w[1] + ':'; return w[2] ? x : null; } const g = /^((?:[A-Z]{3}\/)+[A-Z]{3})([+\-]\d+)$/.exec(x); return g ? g[1].split('/').map(y => who + y + g[2]) : who + x; }).flat().filter(Boolean); });
  const r = dic.map(loose), miss = []; for (const x of mine) { const k = r.indexOf(loose(x)); if (k < 0) miss.push(x); else { if (dic.length && dic.filter(y => loose(y) === loose(x)).every(y => y !== x)) pct.push(x); r.splice(k, 1); } }
  if (!miss.length && !r.length) ok++; else odd.push(id + ' ' + ja + ' こちらだけ：' + (miss.join(' ') || 'なし') + '　辞典だけ：' + (r.join(' ') || 'なし'));
}
console.log('ランク15で全部一致', ok, '／違いあり', odd.length, '／照合できない', none.length); for (const o of [...odd, ...none]) console.log(' ', o);
console.log('素材と条件', cond, '／％の有無だけ違う', [...new Set(pct)].join(' '));
