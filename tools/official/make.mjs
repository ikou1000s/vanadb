// 公式のバージョンアップ情報（フォーラム）にある交換品 → src/official.json（手で回す・2026-12-25・Addness fc1958b6）
// 使い方：node tools/official/make.mjs <of.json>　of.json は告知の表を全部抜き出した物（[{d:日付, pre:直前の文, rows:[[セル]]}]）
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs';
const A = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), I = readLua('data/items.lua'), nf = s => String(s).normalize('NFKC').replace(/\s/g, ''), by = new Map(), out = {}, miss = [];
for (const [id, x] of I) if (x.ja && !by.has(nf(x.ja))) by.set(nf(x.ja), id);
const add = (n, k, v, d, note = '') => { const id = by.get(nf(n)); if (id == null) { miss.push(n); return; } (out[id] ||= []).push([k, v, d, note]); };
const num = s => +String(s).replace(/[,ギル]/g, '');
for (const t of A) { const h = t.rows[0].join('|');
  if (/^アイテム名\|必要ポイント\|備考/.test(h)) for (const r of t.rows.slice(1)) add(r[0], 'kou', num(r[1]), t.d, /毎月50個/.test(r[2]) ? '毎月50個まで' : /中尉以上/.test(r[2]) ? '傭兵階級が中尉以上' : /リアセンブル/.test(r[2]) ? 'だいじなもの「リアセンブル」が要る。分解で幻珠になる' : /ワープ/.test(r[2]) ? 'アシュタリフ号の前へワープできる' : '');
  if (/^交換アイテム\|変更前\|変更後/.test(h)) for (const r of t.rows.slice(1)) add(r[0], 'frag', num(r[2]), t.d);
  if (/^交換アイテム\|必要個数/.test(h)) for (const r of t.rows.slice(1)) add(r[0], 'frag', num(r[1]), t.d); }
add('ゴブリンシチュー880', 'shop', 150000, '2025.9.10');
fs.writeFileSync('src/official.json', '{\n' + Object.entries(out).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n') + '\n}\n'); console.log('品', Object.keys(out).length, '番号が引けない', miss.join('、') || 'なし', Object.values(out).flat().reduce((a, x) => (a[x[0]] = (a[x[0]] || 0) + 1, a), {}));
