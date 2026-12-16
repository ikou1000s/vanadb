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
// イオニック（34909）は「武器種｜素体｜証｜欠片｜イオニックウェポン」と「武器種｜ジョブ｜素体｜イオニックウェポン｜ウェポンスキル」の2つの表から。盾・楽器も入れる（2026-12-16 クロド）
{
  const byJa = (file, cat) => { const m = new Map(); for (const x of fs.readFileSync('data/' + file, 'utf8').matchAll(/\[(\d+)\] = \{id=\d+,en="(?:[^"\\]|\\.)*",ja="([^"]*)"([^\n]*)/g)) { if (cat && !cat.test(x[3])) continue; const a = m.get(x[2]) || []; a.push(+x[1]); m.set(x[2], a); } return m; };
  const G = byJa('items.lua', /category="(Weapon|Armor)"/), I = byJa('items.lua', /category="(?!Weapon|Armor)/), WS = byJa('weapon_skills.lua');
  const h = (await (await fetch('https://wiki.ffo.jp/html/34909.html', { headers: UA })).text()).replace(/<script[\s\S]*?<\/script>/g, '');
  const rows = [...h.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(m => [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(c => c[1].replace(/<[^>]+>/g, '').trim()));
  const wsOf = new Map(rows.filter(r => r.length === 5 && G.has(r[3])).map(r => [r[3], r[4]]));
  const one = (m, n) => { if (!m.has(n)) throw new Error('データに無い名前：' + n); return [n, m.get(n)[0]]; };
  res.aeonic = rows.filter(r => r.length === 5 && G.has(r[4])).map(r => [r[4], G.get(r[4]), [one(I, r[2]), one(I, r[3])], WS.has(wsOf.get(r[4])) ? one(WS, wsOf.get(r[4])) : null]);
  if (res.aeonic.length !== 16) throw new Error('イオニックが16種でない：' + res.aeonic.length);
}
fs.writeFileSync('data/rema.json', JSON.stringify(res));
for (const k in res) console.log(k, res[k].length);
