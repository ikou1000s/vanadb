// 錬成（免罪符の断片・四神の印章の欠片）の分を、用語辞典の錬成レシピの素材・性能の一覧と突き合わせる（確かめるだけ・取り込まない）
// 使い方：node tools/augwiki/check_syn.mjs <src/augwiki.json か 抜き出しの出力.json> <辞典の本文.json>
// 辞典は、元の装備と上位の装備（ゼニスミトンと+1など）を1つの記事にまとめて「性能+1～+6」と書く。どちらの値かは分からないので、記事の値は2品を合わせた大きい方と比べる
import fs from 'node:fs';
import { statJa } from '../../src/augwiki.mjs';
import { readLua } from '../../src/lua.mjs';
const [, , aF, fF] = process.argv, A = JSON.parse(fs.readFileSync(aF, 'utf8')), F = JSON.parse(fs.readFileSync(fF, 'utf8')), items = readLua('data/items.lua');
const by = new Map(); for (const [id, a] of Object.entries(A)) if (a.k === 'syn' && F[id]) { const u = F[id].u; if (!by.has(u)) by.set(u, []); by.get(u).push([id, a]); }
const nk = s => s.replace('魔法回避', '魔回避').replace('魔法命中率', '魔命').replace('魔法攻撃力', '魔攻').replace('攻撃', '攻').replace('射撃スキル', '射撃スキル');
let same = 0, noVal = 0; const mat = [], over = [], under = [], extra = [];
for (const [u, l] of by) {
  const t = F[l[0][0]].t.map(x => x.normalize('NFKC').replace(/～/g, '~')), names = l.map(([id]) => items.get(+id).ja).join('・');
  for (const [id, a] of l) if (a.m && !t.some(x => x.replace(/\s/g, '').includes('+' + items.get(a.m).ja))) mat.push(`${id} ${items.get(+id).ja}：こちら ${items.get(a.m).ja}／辞典 ${t.find(x => /(断片|欠片)$/.test(x))}`);
  const mine = new Map(); for (const [, a] of l) for (const [, c] of a.p) for (const x of c.flat()) { const m = /^(.*?)([+\-])(\d+)(%?)$/.exec(statJa(x)); if (m) mine.set(m[1], Math.max(mine.get(m[1]) || 0, +m[3])); }
  const from = t.findIndex(x => /HQでしか付かない/.test(x)), dic = new Map();
  for (const x of l[0][1].m ? t.slice(from + 1, from + 25) : t) { const m = /^((?:ペット:)?[^+\-\s「」、。]{1,16})([+\-])\d*%?(?:~[+\-]?(\d+)%?)?/.exec(x); if (!m) continue; const v = Math.max(+(/[+\-](\d+)/.exec(x) || [, 0])[1], +(m[3] || (/~(\d+)/.exec(x) || [])[1] || 0)); if (v) dic.set(nk(m[1]), v); }
  if (!dic.size) { noVal++; continue; }
  for (const [n, v] of dic) { const w = mine.get(n); if (w === undefined) extra.push(`${names} ${n}${v}`); else if (w === v) same++; else (w > v ? over : under).push(`${l.map(x => x[0]).join()} ${names} ${n}：こちら ${w}／辞典 ${v}`); }
}
console.log('記事', by.size, '／値の一覧が無い記事', noVal, '／値が一致', same); for (const [n, l] of [['素材が違う', mat], ['辞典の方が大きい', under], ['こちらの方が大きい', over], ['辞典にだけある', extra]]) { console.log(n, l.length); for (const x of l) console.log('  ', x); }
