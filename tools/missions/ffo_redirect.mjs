// 控えの中の「別の記事へ自動的に遷移」だけの記事を、行き先の番号に直した一覧にする → ffo_get.mjs でもう1度取る。使い方：node tools/missions/ffo_redirect.mjs <控え.json> … <出力の一覧.json>（2026-12-25）
import fs from 'node:fs'; const a = process.argv.slice(2), outF = a.pop(), out = {}, n = {};
for (const f of a) for (const [k, [, ja, h]] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) { if (!/自動的に遷移/.test(h)) continue; const m = /location\.replace\("https:\/\/wiki\.ffo\.jp\/html\/(\d+)\.html"\)/.exec(h); if (m) out[k] = [+m[1], ja]; n[f] = (n[f] || 0) + 1; }
fs.writeFileSync(outF, JSON.stringify(out)); console.log('転送だけの記事', n, '行き先の分かった物', Object.keys(out).length);
