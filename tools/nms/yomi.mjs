// NMの読み（カタカナ）を作る：src/nm_yomi.json { 英語名: 読み }。2026-12-17 クロド（Addness fc1958b6）
// FF11用語辞典の索引ページ（/html/index_N.html）で英語名と同じ題の記事を探し、記事の「記事名読み」（例 しむるぐ/Simurgh）だけを控える。
// 使い方（リポジトリ直下で）：node tools/nms/yomi.mjs <作業フォルダ> [最大件数]
//   作業フォルダに索引 i*.html を先に置く。記事は p/番号.txt に要る所だけ控え、途中で止めても続きから。
// 相手の決まり（https://wiki.ffo.jp/crawler.html）：1秒に1回まで・同時に1本・検索と wiki.cgi は使わない。429 が出たら止まる。
import fs from 'node:fs';
import path from 'node:path';
const DIR = process.argv[2], MAX = +(process.argv[3] || 1e9), OUT = 'src/nm_yomi.json';
const un = s => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
const key = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const mn = n => n.replace(/\s(war|mnk|whm|blm|rdm|thf|pld|drk|bst|brd|rng|sam|nin|drg|smn|blu|cor|pup|dnc|sch|geo|run)$/i, '');
const T = new Map();
for (const f of fs.readdirSync(DIR).filter(f => /^i\d+\.html$/.test(f)))
  for (const m of fs.readFileSync(path.join(DIR, f), 'utf8').matchAll(/href="\.\/(\d+)\.html">([^<]+)<\/a>/g)) {
    const t = un(m[2]); if (/[ぁ-んァ-ヶ一-龠]/.test(t)) continue; const k = key(t); if (!k) continue;
    if (!T.has(k)) T.set(k, []); T.get(k).push([+m[1], t]);
  }
const M = JSON.parse(fs.readFileSync('data/mobs.json', 'utf8'));
const roe = new Set((M.roe || []).map(r => mn(r[1]))), drop = new Set(Object.values(M.drops).flatMap(l => l.map(x => mn(x[0]))));
const nm = new Set([...roe, ...Object.values(M.nms).flatMap(l => l.map(mn))]);
// エミネンスに載る物・落とす物がある物から先に
const names = [...nm].filter(n => T.has(key(n))).sort((a, b) => (roe.has(b) - roe.has(a)) || (drop.has(b) - drop.has(a)) || a.localeCompare(b));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = {}; let got = 0, left = 0, stop = false, bad = [];
const save = () => fs.writeFileSync(OUT, JSON.stringify(Object.fromEntries(Object.entries(out).sort((a, b) => a[0] < b[0] ? -1 : 1)), null, 0).replace(/","/g, '",\n"') + '\n');
for (const n of names) {
  const c = T.get(key(n)), [id] = c.find(x => x[1] === n) || c[0];
  const f = path.join(DIR, 'p', id + '.txt');
  if (!fs.existsSync(f)) {
    if (stop || got >= MAX) { left++; continue; }
    const r = await fetch(`https://wiki.ffo.jp/html/${id}.html`, { headers: { 'User-Agent': 'index-reader/1.0' } }).catch(() => null);
    if (!r || r.status === 429) { console.log('止めた', r && r.status, r && r.headers.get('retry-after')); stop = true; left++; continue; }
    if (r.ok) {
      const L = (await r.text()).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '\n').split('\n').map(s => un(s)).filter(Boolean);
      const i = L.indexOf('記事名読み');
      fs.writeFileSync(f, i < 0 ? '' : L.slice(Math.max(0, i - 8), i + 2).join('\n'));
    } else fs.writeFileSync(f, '');
    got++; await sleep(1200);
    if (got % 100 === 0) console.log(new Date().toLocaleTimeString('ja-JP'), got);
  }
  const L = fs.readFileSync(f, 'utf8').split('\n'), i = L.indexOf('記事名読み');
  if (i < 0) { bad.push([n, id, '読み無し']); continue; }
  if (!L.slice(0, i).some(s => /NM|モンスター|NPC/.test(s))) { bad.push([n, id, L.slice(0, i).join('/')]); continue; }
  const y = L[i + 1].split('/')[0].trim().replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/ウ[゛ﾞ゙]/g, 'ヴ').replace(/\?$/, '？').replace(/[\s　]+/g, ' '); // 「？」は辞典の側で読みが確かでない印なので残す
  if (!/^[ァ-ヶー・＝\s　？0-9０-９A-Za-z\-'.!?]+$/.test(y) || !/[ァ-ヶ]/.test(y)) { bad.push([n, id, y]); continue; }
  out[n] = y;
}
save();
console.log('読み', Object.keys(out).length, '件／候補', names.length, '件・残り', left, '件・今回', got, '件・外した', bad.length, '件');
fs.writeFileSync(path.join(DIR, 'bad.json'), JSON.stringify(bad, null, 0));
