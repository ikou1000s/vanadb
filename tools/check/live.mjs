// 本番のページと手元の組み立てを照らす（版の番号は除く）： node tools/check/live.mjs chest.html maps/147.html …
import fs from 'node:fs'; const n = s => s.replace(/\?v=[a-z0-9]+/g, '').replace(/\r\n/g, '\n'); let bad = 0;
for (const p of process.argv.slice(2)) { const r = await fetch(`https://vanadb.com/${p}?x=${Math.random()}`), t = n(await r.text()), l = n(fs.readFileSync('site/' + p, 'utf8')); if (r.ok && t === l) console.log(p, '一致', l.length); else { bad++; let i = 0; while (t[i] === l[i] && i < l.length) i++; console.log(p, '違う', r.status, t.length, l.length, '本番', JSON.stringify(t.slice(i, i + 80)), '手元', JSON.stringify(l.slice(i, i + 80))); } }
process.exitCode = bad ? 1 : 0;
