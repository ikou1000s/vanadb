// data/rema.json を作り直す（リポジトリ直下で node tools/rema/make.mjs）。2026-12-07 クロド
// FF11用語辞典の レリックウェポン(21312)・ミシック(15876)・エンピリアン(19964)・エルゴン(31288)・プライム(38554) の記事のリンクの文字を、data/items.lua の武器の名前と突き合わせる。
// レリックは記事の先頭の75個（15系統×5段階・最後がギャッラルホルン）だけ。後ろは素材などの名前。
import fs from 'fs';
const UA = { 'User-Agent': 'Mozilla/5.0' };
const lua = fs.readFileSync('data/items.lua', 'utf8');
const W = new Map();
for (const m of lua.matchAll(/\[(\d+)\] = \{id=\d+,en="([^"]*)",ja="([^"]*)"[^}]*category="Weapon"[^}]*\}/g)) { const a = W.get(m[3]) || []; a.push(+m[1]); W.set(m[3], a); }
const res = {};
for (const [k, id] of [['relic', 21312], ['mythic', 15876], ['empyrean', 19964], ['ergon', 31288], ['prime', 38554]]) {
  const p = await (await fetch('https://wiki.ffo.jp/html/' + id + '.html', { headers: UA })).text();
  const body = p.replace(/<script[\s\S]*?<\/script>/g, '');
  const names = [...new Set([...body.matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map(m => m[1].trim()))].filter(n => W.has(n));
  res[k] = names.map(n => [n, W.get(n)]);
}
res.relic = res.relic.slice(0, 75);
if (res.relic[74][0] !== 'ギャッラルホルン') throw new Error('レリックの並びが変わった：' + res.relic[74][0]);
fs.writeFileSync('data/rema.json', JSON.stringify(res));
for (const k in res) console.log(k, res[k].length);
