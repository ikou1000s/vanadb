// 本番のページと手元の組み立てを照らす（版の番号は除く。同時に6本まで）： node tools/check/live.mjs chest.html maps/147.html …
import fs from 'node:fs'; const n = s => s.replace(/\?v=[a-z0-9]+/g, '').replace(/\r\n/g, '\n'); let bad = 0;
const ps = process.argv.slice(2), res = []; let at = 0;
const one = async i => { const p = ps[i]; try { const r = await fetch(`https://vanadb.com/${p}?x=${Math.random()}`), t = n(await r.text()), l = n(fs.readFileSync('site/' + p, 'utf8')); if (r.ok && t === l) res[i] = `${p} 一致 ${l.length}`; else { bad++; let j = 0; while (t[j] === l[j] && j < l.length) j++; res[i] = `${p} 違う ${r.status} ${t.length} ${l.length} 本番 ${JSON.stringify(t.slice(j, j + 80))} 手元 ${JSON.stringify(l.slice(j, j + 80))}`; } } catch (e) { bad++; res[i] = `${p} 読めない ${e.message}`; } };
await Promise.all(Array.from({ length: 6 }, async () => { while (at < ps.length) await one(at++); }));
console.log(res.join('\n')); process.exitCode = bad ? 1 : 0;
