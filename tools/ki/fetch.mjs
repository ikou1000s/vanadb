// だいじなものの入手方法：FFXIclopedia（CC BY-SA 3.0）の各だいじなもののページの本文を集める → tools/ki/raw.json（手元の控え。公開しない）
// 手で回す（毎日の組み立てでは回さない）。使い方：node tools/ki/fetch.mjs
// 次に node tools/ki/make.mjs で、分かる物だけを src/ki_obtain.json にする
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const K = readLua('data/key_items.lua');
const SMALL = new Set(['of', 'the', 'and', 'a', 'an', 'to', 'in', 'on', 'for', 'with']);
const title = s => s.replace(/\\"/g, '"').split(' ').map((w, i) => (i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
const list = [...K.values()].filter(x => x.ja && x.ja !== '.' && x.en && !/[|#<>\[\]{}]/.test(x.en));
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const out = {};
for (let i = 0; i < list.length; i += 50) {
  const part = list.slice(i, i + 50); const tt = part.map(x => title(x.en));
  let r;
  for (let tries = 0; tries < 3; tries++) {
    try { r = await (await fetch('https://ffxiclopedia.fandom.com/api.php?' + new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: [...new Set(tt)].join('|'), format: 'json' }), { headers: H })).json(); break; } catch (e) { await new Promise(res => setTimeout(res, 3000)); }
  }
  if (!r || !r.query) continue;
  const norm = new Map((r.query.normalized || []).map(n => [n.from, n.to])); const red = new Map((r.query.redirects || []).map(n => [n.from, n.to]));
  const byT = new Map(Object.values(r.query.pages).filter(p => p.revisions).map(p => [p.title, p.revisions[0].slots.main['*']]));
  part.forEach((x, k) => { let t = tt[k]; t = norm.get(t) || t; t = red.get(t) || t; const s = byT.get(t); if (s) out[x.id] = [t, s.slice(0, 6000)]; });
  if ((i / 50) % 10 === 0) console.log(i, '/', list.length, Object.keys(out).length);
  await new Promise(res => setTimeout(res, 400));
}
fs.writeFileSync('tools/ki/raw.json', JSON.stringify(out));
console.log('ページあり', Object.keys(out).length, '/', list.length);
