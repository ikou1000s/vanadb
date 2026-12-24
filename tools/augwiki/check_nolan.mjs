// Nolan の分を、用語辞典のランク15（最大）の段と1つずつ突き合わせる（確かめるだけ・取り込まない）
// 使い方：node tools/augwiki/check_nolan.mjs <src/augwiki.json> <辞典の本文.json>　防具はシリーズの記事（鍵 set:◯◯装束）の表で見る（A〜Cは共通・Dは部位ごと）
import fs from 'node:fs';
import { statJa } from '../../src/augwiki.mjs';
import { readLua } from '../../src/lua.mjs';
const [, , aF, fF] = process.argv, A = JSON.parse(fs.readFileSync(aF, 'utf8')), F = JSON.parse(fs.readFileSync(fF, 'utf8'));
const items = readLua('data/items.lua');
const n = s => s.normalize('NFKC').replace(/[\s"「」]/g, '');
const loose = s => s.replace(/%$/, '').replace(/^攻撃/, '攻').replace(/^FC\+/, 'ファストキャスト+').replace(/^DA\+/, 'ダブルアタック+'); // 記事の書き方のゆれ
const diff = (a, b) => { const r = b.map(loose), x = []; for (const m of a) { const i = r.indexOf(loose(m)); if (i < 0) x.push(m); else r.splice(i, 1); } return [x, r]; }; // 並びは問わない
const isStat = x => /([+\-]\d+%?|\d+%ダウン)$/.test(x) && !/[。【]/.test(x);
// 「15」の段ごとの並び（表が2つある記事は2つ返る）
const tops = t => { const r = []; const a = t.findIndex(x => /^アーケイン・グリプト$/.test(x)); if (a < 0) return r;
  t = t.map(x => x.replace(/％/g, '%').replace(/＋/g, '+')); for (let i = a; i < t.length; i++) if (t[i] === '15') { const l = []; let k = i + 1; while (k < t.length && isStat(t[k])) l.push(...t[k++].split(/\s+(?=[^\s])/)); if (l.length) r.push(l.map(n)); } return r; };
let ok = 0; const odd = [], none = [];
for (const [id, a] of Object.entries(A)) {
  if (a.k !== 'nolan') continue;
  const mine = a.p.map(p => p[1].map(x => n(statJa(x)))), ja = items.get(+id).ja, full = items.get(+id).jal || ja, f = F[id];
  let d, src = f && f.w.replace('/FF11用語辞典', '');
  const t = f ? tops(f.t) : [];
  if (t.length) { const g = t.flat(); let p = 0; const e = mine.map(l => diff(l, g.slice(p, p += l.length))); d = e.some(x => x[0].length) ? [e.flatMap((x, i) => x[0].map(y => 'ABCD'[i] + ':' + y)), e.flatMap((x, i) => x[1].map(y => 'ABCD'[i] + ':' + y))] : [[], g.slice(p)]; } // 型ごとに比べる
  else {
    const m = f && /【([^】]*(?:装束|装備))】/.exec(f.t.find(x => /詳細は/.test(x)) || ''), nm = m ? m[1] : ((/^(アデマ|ケカス|アマリク)/.exec(full) || [])[1] || '') + '装備', s = F['set:' + nm], u = s ? tops(s.t) : [];
    if (u.length < 2) { none.push([id, ja, nm, '表 ' + u.length]); continue; } src = nm;
    const [abc, D] = u.length >= 4 && /\+1$/.test(ja) ? u.slice(2) : u; // 免罪装備は NQ と +1 で表が別
    let best = null; for (let i = 0; i + mine[3].length <= D.length; i++) { const e = diff(mine[3], D.slice(i, i + mine[3].length)); if (!best || e[0].length < best[0].length) best = e; }
    let p = 0; const e = mine.slice(0, 3).map(l => diff(l, abc.slice(p, p += l.length))), g = [e.flatMap(x => x[0]), [...e.flatMap(x => x[1]), ...abc.slice(p)]]; d = [[...g[0], ...best[0].map(x => 'D:' + x)], [...g[1], ...best[1].map(x => 'D:' + x)]];
  }
  if (!d[0].length && !d[1].length) ok++; else odd.push(`${id} ${ja}（${src}）こちらだけ：${d[0].join(' ') || 'なし'}　辞典だけ：${d[1].join(' ') || 'なし'}`);
}
console.log('ランク15で全部一致', ok, '／違いあり', odd.length, '／照合できない', none.length); for (const o of odd) console.log(o); for (const o of none) console.log('照合できない', o.join(' '));
