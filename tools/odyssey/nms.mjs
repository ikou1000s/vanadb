// data/odyssey_nms.json を作り直す（リポジトリ直下で node tools/odyssey/nms.mjs）。2026-12-10 クロド
// オデシー「シェオル ジェール」のNM（Ngai・Bumba など）。LandSandBoat にも FFXIclopedia の Category:Notorious Monsters にも無いので、
// FFXIclopedia（CC BY-SA 3.0）のだいじなもの「Information on ◯◯」のページ（Category:Odyssey）から拾う：
//   「Defeat [[◯◯]] in [[Sheol: Gaol]]」＝倒すNM、notes の {{IIn|◯◯}}＝その記録で Pilgrim Moogle から買えるようになる品。
// 日本語名は、ゲームのデータ（data/key_items.lua）の同じだいじなもの（「ンガイの記録」）から。
// 形：{ nms: [[NMの名前(英語), だいじなものの番号, [買えるようになる品のアイテム番号...]]...] }
import fs from 'fs';
const API = 'https://ffxiclopedia.fandom.com/api.php?';
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const get = async q => (await fetch(API + new URLSearchParams({ ...q, format: 'json' }), { headers: H })).json();
const low = s => String(s || '').trim().toLowerCase();
const KI = new Map(), IT = new Map();
for (const m of fs.readFileSync('data/key_items.lua', 'utf8').matchAll(/\[(\d+)\] = \{id=\d+,en="([^"]*)"/g)) KI.set(low(m[2]), +m[1]);
for (const m of fs.readFileSync('data/items.lua', 'utf8').matchAll(/\[(\d+)\] = \{id=\d+,en="([^"]*)"(?:,enl="([^"]*)")?/g)) for (const k of [m[2], m[3]]) if (k && !IT.has(low(k))) IT.set(low(k), +m[1]);
const titles = (await get({ action: 'query', list: 'allpages', apprefix: 'Information on', aplimit: '500' })).query.allpages.map(x => x.title);
const r = await get({ action: 'query', prop: 'revisions|categories', rvprop: 'content', rvslots: 'main', cllimit: 'max', titles: titles.join('|') });
const out = [];
for (const p of Object.values(r.query.pages)) {
  if (!(p.categories || []).some(c => c.title === 'Category:Odyssey') || !p.revisions) continue;
  const src = p.revisions[0].slots.main['*'];
  const nm = (/Defeat \[\[([^\]|]+)/.exec(src) || [])[1]; if (!nm || !/Sheol: Gaol/.test(src)) continue;
  const ki = KI.get(low(p.title));
  const items = [...src.matchAll(/\{\{IIn\|([^|}]+)/g)].map(m => IT.get(low(m[1]))).filter(Boolean);
  out.push([nm.trim(), ki || 0, [...new Set(items)]]);
}
out.sort((a, b) => b[2].length - a[2].length || a[0].localeCompare(b[0]));
fs.writeFileSync('data/odyssey_nms.json', JSON.stringify({ nms: out }));
console.log('NM', out.length, out.map(x => x[0] + '(' + x[2].length + ')').join(' '));
