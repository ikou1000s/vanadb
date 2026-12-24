// 用語辞典の装備の記事を読んで、本文を行ごとに置く（照合用。出力はリポジトリに入れない）
// 使い方：node tools/augwiki/fetch_ffo.mjs <品番の一覧.json> <出力.json> [索引の控え.json]　一覧は [23768, …]
// 用語辞典の決まり（https://wiki.ffo.jp/crawler.html・robots.txt）を守る：search.cgi と wiki.cgi は使わない／1秒に1回まで／同時に読まない。名前は五十音の索引から引く（索引は最初の1回だけ約90秒・控えを30日使う）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from '../../src/lua.mjs';
const [, , inF, outF, idxF = path.join(path.dirname(outF), 'ffo_index.json')] = process.argv, items = readLua('data/items.lua');
const BASE = 'https://wiki.ffo.jp/html/'; let last = 0;
const get = async u => {
  for (let t = 0; t < 3; t++) {
    await new Promise(z => setTimeout(z, Math.max(0, last + 1100 - Date.now()))); last = Date.now();
    const r = await fetch(u, { headers: { 'User-Agent': 'gear-check/1.0' }, signal: AbortSignal.timeout(20000) });
    if (r.status === 429) { const s = +r.headers.get('retry-after') || 60; if (s > 300) throw new Error('アクセス制限中（' + s + '秒）。時間をおく'); console.log('429：' + s + '秒待つ'); await new Promise(z => setTimeout(z, s * 1000)); continue; }
    if (!r.ok) throw new Error(r.status + ' ' + u); return r.text();
  }
  throw new Error('読めなかった ' + u);
};
const un = s => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const lines = h => un(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<\/?(br|tr|td|th|p|div|li|h\d|table)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')).split('\n').map(x => x.trim()).filter(Boolean);
const key = s => s.normalize('NFKC').trim();
let idx = fs.existsSync(idxF) && Date.now() - fs.statSync(idxF).mtimeMs < 30 * 864e5 ? JSON.parse(fs.readFileSync(idxF, 'utf8')) : null;
if (!idx) {
  idx = {}; const top = await get(BASE + 'index_top.html');
  for (const p of new Set([...top.matchAll(/href="(index_\d+\.html)"/g)].map(m => m[1]))) for (const m of (await get(BASE + p)).matchAll(/href="\.\/(\d+)\.html"[^>]*>([^<]+)/g)) idx[key(un(m[2]))] = +m[1];
  fs.writeFileSync(idxF, JSON.stringify(idx)); console.log('索引', Object.keys(idx).length, '記事');
}
const out = fs.existsSync(outF) ? JSON.parse(fs.readFileSync(outF, 'utf8')) : {}, page = new Map(), ng = [];
for (const id of JSON.parse(fs.readFileSync(inF, 'utf8'))) {
  const ja = (items.get(id) || {}).ja; if (out[id] || !ja) continue;
  const n = idx[key(ja)] || idx[key(ja.replace(/(\+[12]|改)$/, ''))]; // 「+1」「+2」の記事が無い物は、元の名前の記事にまとめて書いてある
  if (!n) { ng.push([id, ja, '索引に無い']); continue; }
  try {
    let u = BASE + n + '.html', h = page.get(u) || await get(u); page.set(u, h);
    const mv = /location\.replace\("(https:\/\/wiki\.ffo\.jp\/html\/\d+\.html)"/.exec(h); if (mv) { u = mv[1]; h = page.get(u) || await get(u); page.set(u, h); } // 「自動的に遷移します」の記事は、行き先を読む
    out[id] = { w: un((/<title>([^<]*)/i.exec(h) || [])[1] || '').trim(), u, t: lines(h) };
  } catch (e) { ng.push([id, ja, e.message]); }
}
fs.writeFileSync(outF, JSON.stringify(out)); console.log('取れた', Object.keys(out).length, '／引けなかった', ng.length); for (const x of ng.slice(0, 20)) console.log('  ', x.join(' '));
