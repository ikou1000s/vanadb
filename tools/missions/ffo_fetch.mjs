// ミッションの「行く所」の元：用語辞典の各ミッションの記事（html）を控えに置く。使い方：node tools/missions/ffo_fetch.mjs <索引 ffo_index.json> <出力.json>（控えはリポジトリに入れない）
// 索引は tools/augwiki/fetch_ffo.mjs が作る物。決まり（https://wiki.ffo.jp/crawler.html）：search.cgi・wiki.cgi は使わない／1秒に1回まで／同時に読まない。途中で止めても続きから
import fs from 'node:fs';
const [, , idxF, outF] = process.argv, I = JSON.parse(fs.readFileSync(idxF, 'utf8')), key = s => s.normalize('NFKC').trim();
import { fixQuests } from '../../src/quest_fix.mjs';
const Q = fixQuests(JSON.parse(fs.readFileSync('data/quests.json', 'utf8'))), out = fs.existsSync(outF) ? JSON.parse(fs.readFileSync(outF, 'utf8')) : {}; let last = 0, n = 0;
const norm = new Map(Object.entries(I).map(([k, v]) => [k.replace(/[\s・！!？?～〜~…．.「」『』＜＞<>()（）]/g, ''), v]));
for (const g of Q.missions) if (!['assault', 'campaign'].includes(g.key)) for (const m of g.list) {
  const id = g.key + ':' + m.no; if (out[id] || !m.ja) continue;
  const no = I[key(m.ja)] || norm.get(key(m.ja).replace(/[\s・！!？?～〜~…．.「」『』＜＞<>()（）]/g, '')); if (!no) { console.log('記事なし', id, m.ja); continue; }
  for (let t = 0; t < 3; t++) { await new Promise(z => setTimeout(z, Math.max(0, last + 1100 - Date.now()))); last = Date.now();
    const r = await fetch(`https://wiki.ffo.jp/html/${no}.html`, { headers: { 'User-Agent': 'gear-check/1.0' }, signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (r && r.status === 429) { const s = +r.headers.get('retry-after') || 60; if (s > 300) throw new Error('制限中 ' + s); await new Promise(z => setTimeout(z, s * 1000)); continue; }
    if (r && r.ok) { out[id] = [no, m.ja, await r.text()]; break; } }
  if (++n % 25 === 0) { fs.writeFileSync(outF, JSON.stringify(out)); console.log(n); }
}
fs.writeFileSync(outF, JSON.stringify(out)); console.log('済', Object.keys(out).length);
