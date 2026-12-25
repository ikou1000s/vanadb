// 地図を買う値段 → src/mapshop.json（手で回す・2026-12-25・Addness fc1958b6）
// 使い方：node tools/mapshop/make.mjs <作業フォルダ>　作業フォルダに t/f.html（公式フォーラム 64013「2026.4.6 バージョンアップ情報」）と mg/記事番号.html・ffo_index.json（用語辞典「魔法の地図販売NPC」）
// 値段は公式の表。表に無い物（200ギルの4枚・デュナミス・アビセア・エスカ・アドゥリン）は用語辞典。形：{ 地図の番号: [店の記号, 値段, クエストでも(1)／宝箱でも(2)] }
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs'; import { tables } from '../nmlist/table.mjs';
const W = process.argv[2], I = JSON.parse(fs.readFileSync(W + '/ffo_index.json')), nf = s => s.normalize('NFKC').replace(/\s/g, ''), by = new Map(), out = {}, miss = [], diff = [];
for (const [id, k] of readLua('data/key_items.lua')) if (/Map/.test(k.category || '') && k.ja) by.set(nf(k.ja), id);
const off = new Map(); for (const t of tables(fs.readFileSync(W + '/t/f.html', 'utf8'))) if (/変更前/.test((t.rows[0] || []).flat().join()) && /地図/.test((t.rows[1] || []).flat().join())) for (const r of t.rows.slice(1)) off.set(nf(r[0][0]), +r[5][0].replace(/,/g, ''));
for (const t of tables(fs.readFileSync(`${W}/mg/${I['魔法の地図販売NPC']}.html`, 'utf8'))) {
  const H = (t.rows[0] || []).map(c => (c || []).join('')), c = H.indexOf('魔法の地図'); if (c < 0 || Object.keys(out).length > 120) continue; const pc = c + 1, unit = H[pc]; if (H.length < 5 && unit === 'ギル' && !/Lootblox/.test(t.rows.flat(2).join())) continue; // 変更前の表は使わない
  for (const r of t.rows.slice(1)) { const n = nf((r[c] || []).join('')), id = by.get(n); if (id == null) { miss.push(n); continue; } const who = (r[0] || []).join(' '), k = /Violitte/.test(who) ? 'S' : /Cyranda/.test(who) ? 'p' : /Sifa/.test(who) ? 'B' : /Lootblox/.test(who) ? 'D' : /Cruor/.test(who) ? 'C' : 'E', v = (r[pc] || []).join(''), p = /無料/.test(v) ? 0 : +v.replace(/,/g, ''), e = (r[pc + 1] || [])[0] || ''; if (k === 'p') continue;
    if (out[id]) continue; let g = p; if (k === 'S' && off.has(n)) { g = off.get(n); if (g !== p) diff.push(`${n} 公式${g} 辞典${p}`); off.delete(n); } else if (k === 'S') diff.push(`${n} 公式の表に無い 辞典${p}`); out[id] = [k, g, e === 'ク' ? 1 : e === '箱' ? 2 : 0]; }
}
fs.writeFileSync('src/mapshop.json', '{\n' + Object.entries(out).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n') + '\n}\n');
const cn = {}; for (const v of Object.values(out)) cn[v[0]] = (cn[v[0]] || 0) + 1; console.log('地図', cn, '番号が引けない', miss, '違い', diff, '公式にだけある', [...off.keys()]);
console.log('どこにも無い', [...by].filter(([n, id]) => !out[id]).map(x => x[0]).join('、'));
