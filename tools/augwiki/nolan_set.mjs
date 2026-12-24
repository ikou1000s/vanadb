// ノーグの Nolan で強化する免罪装備のうち、ウィキに値が無い101品のランク15の値を、FF11用語辞典の「◯◯装備」の記事（11本）から src/augnolan.json にする
// 使い方：node tools/augwiki/nolan_set.mjs <{"アマリク装備":{u,t:[本文の行]}…}.json>　（u＝記事のURL。本文の行は fetch_ffo.mjs と同じ作り）
// 記事には表が4つある（NQの Type A〜C・NQの Type D・HQの Type A〜C・HQの Type D）。A〜Cは5部位で共通、Dは頭・胴・両手・両脚・両足の順に3つずつ
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
import { lineJa } from '../../src/augwiki.mjs';
const F = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), items = readLua('data/items.lua'), W = JSON.parse(fs.readFileSync('src/augwiki.json', 'utf8'));
const SET = { エミチョ: /^(エミチョ|ＥＭ)/, 龍王: /^龍王/, アデマ: /^アデマ/, アマリク: /^(アマリク|ＡＭ)/, ケカス: /^ケカス/, ルストラ: /^ルストラ/, スヴレン: /^(スヴレン|ＳＶ)/, アゴシ: /^アゴシ/, 羅王: /^羅王/, アポジ: /^(アポジ|ＡＰ)/, カマイン: /^カマイン/ };
const PART = { 16: 0, 32: 1, 64: 2, 128: 3, 256: 4 };
const tidy = s => s.normalize('NFKC').replace(/^FC\+/, 'ファストキャスト+').replace(/^DA\+/, 'ダブルアタック+').replace(/^詠唱中断率-(\d+)%$/, '詠唱中断率$1%ダウン').replace(/((?:ファストキャスト|ダブルアタック|クリティカルヒット|ヘイスト)\+\d+)%$/, '$1'); // ％の有無は記事の中でもゆれる。ゲームの表記に合わせて外す
const tab = {};
for (const k of Object.keys(SET)) {
  const x = F[k + '装備'], t = x.t.map(y => y.normalize('NFKC')), r = [];
  for (let i = t.indexOf('アーケイン・グリプト'); i < t.length; i++) if (t[i] === '15') { const l = []; for (let j = i + 1; j < t.length && /([+-]\d+%?|\d+%ダウン)$/.test(t[j]); j++) l.push(tidy(t[j])); if (l.length) r.push(l); }
  if (r.map(l => l.length).join() !== '9,15,9,15' || !t.join('|').includes('頭|胴|両手|両脚|両足')) throw new Error(k + ' の表の形が違う ' + r.map(l => l.length));
  tab[k] = { no: +/(\d+)\.html/.exec(x.u)[1], r };
}
const ODD = [26672, 26844, 27024, 27376, 27380]; // BG-wiki と101品を比べて、Type D の値が違った5品（12/25）。ページにその旨を書く
const three = (l, i) => l.slice(i * 3, i * 3 + 3), out = {}; let same = 0; const odd = [];
for (const [id, it] of items) {
  const k = Object.keys(SET).find(k => SET[k].test(it.ja)); if (!k || !(id in W ? /^nolan/.test(W[id].k) : [25616, 26853, 27376].includes(id))) continue;
  const p = PART[it.slots], hq = /\+1$|改$/.test(it.ja) ? 2 : 0; if (p === undefined) throw new Error('部位 ' + id + ' ' + it.slots);
  const [abc, d] = [tab[k].r[hq], tab[k].r[hq + 1]], g = [['A', three(abc, 0)], ['B', three(abc, 1)], ['C', three(abc, 2)], ['D', three(d, p)]];
  if ((W[id] || {}).k === 'nolan') { const n = s => s.replace(/%/g, ''), w = W[id].p.map(([t, l]) => t + l.map(x => n(lineJa([x]))).sort().join('|')).join('/'), m = g.map(([t, l]) => t + l.map(n).sort().join('|')).join('/'); w === m ? same++ : odd.push(id + ' ' + it.ja + '\n  ウィキ ' + w + '\n  辞典　 ' + m); continue; } // ウィキにある品は確かめるだけ
  out[id] = { no: tab[k].no, p: g, ...(ODD.includes(id) ? { odd: 1 } : {}) };
}
fs.writeFileSync('src/augnolan.json', JSON.stringify(out) + '\n'); console.log('載せる', Object.keys(out).length, '／ウィキにもある品で一致', same, '／違い', odd.length); for (const x of odd) console.log(x);
