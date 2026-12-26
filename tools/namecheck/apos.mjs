// 敵の名前で「'」が抜けている物を、外のウィキと用語辞典の記事名から直す表 → src/mob_apos.json（2026-12-25・Addness fc1958b6）
// 元の公開データは「'」を落として書いている（Zadha → Za'Dha）。「'」のほかが1字も違わない物だけを入れる
// 使い方：node tools/namecheck/apos.mjs <用語辞典の索引の控え ffo_index.json（tools/augwiki/fetch_ffo.mjs が作る）>
import fs from 'node:fs';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), M = J('data/mobs.json'), names = new Set(Object.values(M.nms).flat());
for (const l of [...Object.values(M.drops), ...Object.values(M.steal)]) for (const x of l) names.add(x[0]);
for (const f of Object.values(M.fams || {})) for (const l of Object.values(f)) for (const x of l) names.add(x[0]);
const st = s => s.replace(/\s*\([^)]*\)\s*$/, '').replace(/[’`]/g, "'").trim(), T = new Map();
for (const t of [...Object.keys(J('src/wiki_nms.json')), ...Object.keys(J(process.argv[2])).filter(k => /^[\x20-\x7e’]+$/.test(k))].map(st)) if (t.includes("'") && !T.has(t.replace(/'/g, ''))) T.set(t.replace(/'/g, ''), t);
const out = {}; for (const n of names) if (!n.includes("'") && T.has(n)) out[n] = T.get(n);
for (const x of J('src/nmcontent.json')) if (x.t === 'pet' && !out[x.en] && x.en.startsWith(x.by + 's ')) out[x.en] = x.by + "'s " + x.en.slice(x.by.length + 2); // 手下（Muuts Sacrifice → Muut's Sacrifice）
Object.assign(out, { 'Demons Elemental': "Demon's Elemental", 'Friars Lantern': "Friar's Lantern", 'Friars Lantern Grow': "Friar's Lantern", 'Will-o-the-Wisp': "Will-o'-the-Wisp", 'Will-o-the-Wykes': "Will-o'-the-Wykes" }); // 索引に無い4つ（FFXIclopedia の記事名・2026-12-27）
for (const [k, v] of Object.entries(J('src/mob_apos.json'))) if (!(k in out)) out[k] = v; // 手で足した物（印章BFの名前など）を消さない（2026-12-27）
const s = Object.fromEntries(Object.entries(out).sort((a, b) => a[0].localeCompare(b[0]))); fs.writeFileSync('src/mob_apos.json', JSON.stringify(s, null, 1) + '\n'); console.log('直す名前', Object.keys(s).length, '／', names.size);
