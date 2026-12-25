// 合成職人の盾（エスカッション）→ src/escutcheon.json（手で回す・2026-12-25・Addness fc1958b6）
// 使い方：node tools/escutcheon/make.mjs <作業フォルダ>　作業フォルダに ffo_index.json と mg/記事番号.html（用語辞典の エスカッション・合成(目標)・クロモリ板・職人ポイント）
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs'; import { tables } from '../nmlist/table.mjs';
const W = process.argv[2], I = JSON.parse(fs.readFileSync(W + '/ffo_index.json')), items = readLua('data/items.lua'), T = k => tables(fs.readFileSync(`${W}/mg/${I[k]}.html`, 'utf8'));
const nf = s => s.normalize('NFKC').replace(/\s/g, ''), jn = new Map(); for (const [id, x] of items) if (x.ja && !jn.has(nf(x.ja))) jn.set(nf(x.ja), id);
const miss = [], id = n => { const i = jn.get(nf(n)); if (i == null) miss.push(n); return i ?? n; }, C = ['木工', '鍛冶', '彫金', '裁縫', '革細工', '骨細工', '錬金術', '調理'], out = Object.fromEntries(C.map(c => [c, { shield: [], roe: [], gm: [] }]));
const j = c => (c || []).filter(s => !/^注釈/.test(s)).join('').replace(/注釈\d+/g, '');
for (const t of T('エスカッション')) if (/第1段階/.test((t.rows[0] || []).flat().join())) for (const r of t.rows) { const c = j(r[0]); if (out[c]) out[c].shield = r.slice(1, 6).map(x => id(j(x))); }
for (const t of T('合成(目標)')) { const c = C[['木', '鍛', '彫', '裁', '革', '骨', '錬', '調'].findIndex(k => t.rows.flat(2).join().includes('チタンフレーム：' + k))]; if (!c) continue; for (const r of t.rows) { const m = /課題(\d)/.exec(j(r[0])); if (!m) continue; const x = /「([^」]+)」/.exec(j(r[1])); out[c].roe[+m[1] - 1] = [id(x[1]), +j(r[2]), /HQはカウントされない/.test(j(r[1])) ? 1 : 0]; } }
for (const t of T('クロモリ板')) if (/グループ/.test((t.rows[0] || []).flat().join())) for (const r of t.rows.slice(1)) { const c = j(r[0]); if (!out[c]) continue; out[c].gm.push([j(r[2]), j(r[3]) === '○' ? 1 : 0, j(r[4]).split('、').map(s => { const m = /^(.*?)(\d+)個$/.exec(s); if (!m) { miss.push('個数 ' + s); return null; } return [id(m[1]), +m[2]]; }).filter(Boolean)]); }
fs.writeFileSync('src/escutcheon.json', '{\n' + C.map(c => JSON.stringify(c) + ':' + JSON.stringify(out[c])).join(',\n') + '\n}\n');
for (const c of C) console.log(c, out[c].shield.length, out[c].roe.length, out[c].gm.map(g => g[2].length).join('/')); console.log('引けない品', miss.join('、') || 'なし');
