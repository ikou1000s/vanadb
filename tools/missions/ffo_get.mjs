// 用語辞典の記事を番号の一覧で控えに取る（クエストの進め方の元）。使い方：node tools/missions/ffo_get.mjs <{鍵:[番号,名]} の一覧.json> <出力.json>（控えはリポジトリに入れない）
// 決まり（https://wiki.ffo.jp/crawler.html）：1秒に1回まで・同時に読まない・search.cgi と wiki.cgi は使わない。途中で止めても続きから
import fs from 'node:fs';
const [, , inF, outF] = process.argv, L = JSON.parse(fs.readFileSync(inF, 'utf8')), out = fs.existsSync(outF) ? JSON.parse(fs.readFileSync(outF, 'utf8')) : {}, by = new Map(); let last = 0, n = 0;
for (const [id, [no, ja]] of Object.entries(L)) { if (out[id]) continue; if (by.has(no)) { out[id] = [no, ja, by.get(no)]; continue; }
  for (let t = 0; t < 3; t++) { await new Promise(z => setTimeout(z, Math.max(0, last + 1100 - Date.now()))); last = Date.now();
    const r = await fetch(`https://wiki.ffo.jp/html/${no}.html`, { headers: { 'User-Agent': 'gear-check/1.0' }, signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (r && r.status === 429) { const s = +r.headers.get('retry-after') || 60; if (s > 300) throw new Error('制限中 ' + s); await new Promise(z => setTimeout(z, s * 1000)); continue; }
    if (r && r.ok) { const h = await r.text(); out[id] = [no, ja, h]; by.set(no, h); break; } }
  if (++n % 25 === 0) { fs.writeFileSync(outF, JSON.stringify(out)); console.log(n); } }
fs.writeFileSync(outF, JSON.stringify(out)); console.log('済', Object.keys(out).length);
