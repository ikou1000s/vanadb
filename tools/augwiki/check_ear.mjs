// ジョブピアスの分を、用語辞典の「ランク／オーグメント」の表（NQ・+1・+2）と1つずつ突き合わせる（確かめるだけ・取り込まない）
// 使い方：node tools/augwiki/check_ear.mjs <src/augwiki.json か 抜き出し前の一覧.json> <辞典の本文.json>
import fs from 'node:fs';
import { statJa } from '../../src/augwiki.mjs';
import { readLua } from '../../src/lua.mjs';
const [, , aF, fF] = process.argv, A = JSON.parse(fs.readFileSync(aF, 'utf8')), F = JSON.parse(fs.readFileSync(fF, 'utf8')), items = readLua('data/items.lua');
const n = s => s.normalize('NFKC').replace(/[\s%]/g, '');
const fix = s => s.replace(/〜/g, '~').replace(/ー(?=\d)/g, '-').replace(/(命中)(?=\d)/g, '$1+').replace(/%~/g, '~'); // 辞典の記号のゆれをそろえる
let ok = 0; const odd = [];
for (const [id, a] of Object.entries(A)) {
  if (a.k !== 'ear') continue;
  const ja = items.get(+id).ja, base = F[id] || F[String(id - a.q)]; if (!base) { odd.push(id + ' ' + ja + ' 記事なし'); continue; } // 真春日・真服部は、春日・服部の記事にまとめてある
  const t = base.t.map(x => x.normalize('NFKC')), h = t.findIndex((x, i) => x === 'ランク' && /オーグメント/.test(t[i + 1] || '')), i = h < 0 ? -1 : t.findIndex((x, j) => j > h && x === ['NQ', '+1', '+2'][a.q]);
  if (i < 0) { odd.push(id + ' ' + ja + ' 表なし ' + base.u); continue; }
  let who = ''; const dic = fix(t[i + 1]).replace(/^右耳:\s*/, '').replace(/([+\-])\d+~(\d+)/g, '$1$2').split(/\s+/).map(x => { const m = /^(ペット:|召喚獣:|オートマトン:|飛竜:|羅盤:)(.*)$/.exec(x); if (m) { who = m[1]; x = m[2]; } return x && n(who + x); }).filter(Boolean).sort();
  const my = a.p[0][1].flat().map(x => n(statJa(x))).sort();
  if (dic.join() === my.join()) ok++; else odd.push(`${id} ${ja}｜こちら ${my.filter(x => !dic.includes(x)).join(' ') || '—'}｜辞典 ${dic.filter(x => !my.includes(x)).join(' ') || '—'}｜${t[i + 1]}`);
}
console.log('一致', ok, '／違い・照合できない', odd.length); for (const o of odd) console.log(' ', o);
