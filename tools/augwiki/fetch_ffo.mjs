// 用語辞典の装備の記事を引いて、本文を行ごとに置く（照合だけに使う・サイトには取り込まない・出力はリポジトリに入れない）
// 使い方：node tools/augwiki/fetch_ffo.mjs <品番の一覧.json> <出力.json>　一覧は [23768, …]。1つの記事へ直接飛んだ物だけを残す
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const [, , inF, outF] = process.argv, items = readLua('data/items.lua');
const out = fs.existsSync(outF) ? JSON.parse(fs.readFileSync(outF, 'utf8')) : {};
const url = ja => `https://wiki.ffo.jp/search.cgi?CCC=%E6%84%9B&Command=Search&qf=${encodeURIComponent(ja)}&order=match&ffotype=title&type=title`;
const lines = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<\/?(br|tr|td|th|p|div|li|h\d|table)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').split('\n').map(x => x.trim()).filter(Boolean);
const q = JSON.parse(fs.readFileSync(inF, 'utf8')).filter(id => !out[id]); const ng = [];
await Promise.all(Array.from({ length: 3 }, async () => {
  while (q.length) {
    const id = q.shift(), ja = (items.get(id) || {}).ja; if (!ja) continue;
    try {
      const get = n => fetch(url(n), { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) });
      let r = await get(ja); const nq = ja.replace(/(\+[12]|改)$/, '');
      if (!/\/html\/\d+/.test(r.url) && nq !== ja) r = await get(nq); // 「+1」「+2」の記事が無い物は、元の名前の記事にまとめて書いてある
      let h = await r.text(); const mv = /location\.replace\("(https:\/\/wiki\.ffo\.jp\/html\/\d+\.html)"/.exec(h); // 「自動的に遷移します」の記事は、行き先を読む
      if (mv) { r = await fetch(mv[1], { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) }); h = await r.text(); }
      const w = ((/<title>([^<]*)/i.exec(h) || [])[1] || '').trim();
      if (/\/html\/\d+/.test(r.url)) out[id] = { w, u: r.url, t: lines(h) }; else ng.push([id, ja, w, r.url.slice(0, 80)]);
    } catch (e) { ng.push([id, ja, e.message]); }
    await new Promise(z => setTimeout(z, 300));
  }
}));
fs.writeFileSync(outF, JSON.stringify(out)); console.log('取れた', Object.keys(out).length, '／引けなかった', ng.length); for (const n of ng.slice(0, 20)) console.log('  ', n.join(' '));
