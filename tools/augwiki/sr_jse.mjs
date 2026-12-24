// シニスターレインの報酬36品と、Detrovio（幻光結晶）で付けるジョブのマント22品のオーグメントを、FF11用語辞典の品ごとの記事から読んで src/augffo.json を作る
// 使い方：node tools/augwiki/sr_jse.mjs <fetch_ffo.mjs の出力.json …（いくつでも）> <fetch.mjs の出力（ウィキの本文）.json>
// 最後のウィキの本文は照合だけに使う（候補ごとの最大の数字の組が同じか）。ウィキに値が無い物は n、違う物は下の d に書いてページに出す
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const a = process.argv.slice(2), W = JSON.parse(fs.readFileSync(a.pop(), 'utf8')), F = Object.assign({}, ...a.map(f => JSON.parse(fs.readFileSync(f, 'utf8')))), items = readLua('data/items.lua');
const SR = [20517, 20595, 20596, 20705, 20706, 20796, 20844, 20891, 20936, 21026, 21088, 21089, 21148, 21214, 21697, 25603, 25630, 25631, 25705, 26972, 26973, 27135, 27136, 27137, 27295, 27321, 27322, 27323, 27491, 27492, 27493, 27764, 27910, 28049, 28191, 28330], JSE = Array.from({ length: 22 }, (_, i) => 28617 + i);
const max = s => s.replace(/([+\-])(\d+)[～~](\d+)/g, (m, g, x, y) => g + y).replace(/アップ(?=[+\-])/, '');
const wiki = id => { const x = Object.values(W).find(y => y.ids.includes(id)), m = x && (/^==+\s*(Augments?|Augmentation)\s*==+\s*$/im.exec(x.text) || /Possible Augments|Potential Augments|via \[\[Detrovio\]\]/.exec(x.text)); return m ? x.text.slice(m.index + m[0].length).split(/^==/m)[0].split('\n').filter(l => /^\*/.test(l)).map(l => +(/(\d+)\D*$/.exec(l.replace(/<ref[\s\S]*/, '')) || [])[1]).filter(Boolean).sort((p, q) => p - q).join() : ''; };
const out = {}, odd = [], none = [];
const put = (id, k, l) => {
  if (l.length < 3 || l.some(x => !/^\S.*[+\-]\d+%?$/.test(x))) throw new Error('読めない ' + id + JSON.stringify(l));
  const v = l.flatMap(x => [...x.matchAll(/[+\-](\d+)/g)].map(m => +m[1])).sort((p, q) => p - q).join(), w = wiki(id); out[id] = { k, no: +/(\d+)\.html/.exec(F[id].u)[1], l };
  if (!w) { out[id].n = 1; none.push(id); } else if (w !== v && w !== l.map(x => +/(\d+)%?$/.exec(x)[1]).sort((p, q) => p - q).join()) odd.push([id, items.get(id).ja, 'ウィキ ' + w, '辞典 ' + v]);
};
for (const id of SR) {
  const t = F[id].t; if (!/シニスターレイン/.test(t.join(''))) throw new Error('別の記事 ' + id);
  let i = t.findIndex(x => /確認されている最高値/.test(x)); i = t.indexOf('数値', i) + 1; const l = [];
  for (; /^[+\-]\d+%?$/.test(t[i + 1] || ''); i += 2) l.push(/、/.test(t[i]) ? t[i].split('、').map(x => x + t[i + 1]).join(' ') : t[i].replace(/^D値$/, 'Ｄ') + t[i + 1]);
  put(id, 'sr', l);
}
for (const id of JSE) {
  const t = F[id].t, i = t.findIndex(x => /^オーグメントは以下/.test(x)); let e = t.findIndex((x, k) => k > i && /^(変遷|名称について|関連項目|不具合について)/.test(x)), s = t.slice(i + 1, e);
  const nm = s.filter(x => /[+\-]$/.test(x)), vl = s.filter(x => /^\d+[～~]\d+%?$/.test(x)); // 表が「名前の列／数字の列」に分かれて読める記事（アプドラフトマント）
  put(id, 'jse', nm.length && nm.length === vl.length ? nm.map((x, k) => max(x + vl[k])) : s.filter(x => /[+\-]\d+[～~]\d+%?$/.test(x)).flatMap(x => (/^STR\S+ DEX/.test(x) ? x.split(' ') : [x])).map(max));
}
if (out[28049]) out[28049].d = '魔攻+15 は、英語の資料（FFXIclopedia）では魔命+15 と書かれています。'; // 数字は同じで性能の名前だけ違う（2026-12-25 確認）
if (out[28630]) out[28630].d = 'ペット:被ダメージは、英語の資料（FFXIclopedia）では-4%と書かれています。';
fs.writeFileSync('src/augffo.json', JSON.stringify(out) + '\n');
console.log('シニスターレイン', SR.length, '品／ジョブのマント', JSE.length, '品／ウィキに節が無い', none.join(), '／数字が違う', odd.length); for (const x of odd) console.log('  ', x.join(' ')); for (const [id, x] of Object.entries(out)) console.log(id, items.get(+id).ja, x.l.join('｜'));
