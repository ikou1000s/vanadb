// エアリキッド（Benjamien）の分を、用語辞典の最大の値と突き合わせる（確かめるだけ・取り込まない）
// 使い方：node tools/augwiki/check_air.mjs <src/augwiki.json> <品ごとの記事.json> <防具のまとめの記事.json>
import fs from 'node:fs';
import { statJa } from '../../src/augwiki.mjs';
import { readLua } from '../../src/lua.mjs';
const [A, F, S] = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), items = readLua('data/items.lua');
const n = s => s.normalize('NFKC').replace(/^DA\+/, 'ダブルアタック+').replace(/^スナップ\+/, 'スナップショット+').replace(/^被物理-/, '被物理ダメージ-').replace(/^被魔法-/, '被魔法ダメージ-').replace(/攻撃\+/, '攻+');
const key = l => l.map(n).sort().join(' '), SLOT = [['ヘッドギア', 'ハット', 'マスク'], ['メイル', 'ジュバ', 'ハーネス'], ['ガントレ', 'カフス', 'ミトン'], ['クウィス', 'ロップス', 'タイツ'], ['ブーツ', 'レギンス']];
const cells = (t, from) => { let i = t.findIndex((x, k) => k > from && /^15｜/.test(x)), s = ''; for (; i < t.length; i++) { s += t[i] + ' '; if (/980｜5980｜/.test(t[i])) break; } return s.split('｜').slice(1).map(x => x.trim()); };
let ok = 0; const odd = [], none = [];
for (const [id, w] of Object.entries(A)) {
  if (w.k !== 'air') continue;
  const ja = items.get(+id).ja, f = F[id], ref = {}, set = Object.keys(S).find(k => /装備$/.test(k) && ja.startsWith(k.replace('装備', '')));
  if (set) {
    const t = S[set].t, c = cells(t, t.findIndex(x => /^Rank｜Type:A/.test(x))); ref.A = c[0]; ref.B = c[1];
    const j = t.findIndex(x => /^Rank｜Type:C/.test(x)); ref.C = j < 0 ? c[2] : cells(t, j)[SLOT.findIndex(l => l.some(e => ja.endsWith(e)))];
  } else if (f) for (const p of 'ABC') { const i = f.t.indexOf('Type:' + p), v = i < 0 ? '' : f.t[i + 1]; if (v && !/^Type/.test(v)) ref[p] = v; }
  for (const [p, l] of w.p) {
    const mine = l.map(x => statJa(x)), r = (ref[p] || '').split(/\s+/).filter(x => /[+-]\d+%?$/.test(x));
    if (!r.length || /[+?-]( |$)/.test(ref[p])) none.push(`${id} ${ja} ${p}：${mine.join(' ')}${w.s ? '（辞典から）' : (w.w || '').includes(p) ? '（ウィキだけ）' : ''}`);
    else if (key(mine) === key(r)) ok++; else odd.push(`${id} ${ja} ${p}：こちら ${mine.join(' ')}／辞典 ${ref[p]}`);
  }
}
console.log('一致した型', ok, '／違い', odd.length, '／まとめの行に値が無い', none.length); for (const x of [...odd, '--', ...none]) console.log(x);
