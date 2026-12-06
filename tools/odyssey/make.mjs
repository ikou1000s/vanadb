// data/odyssey.json を作り直す（リポジトリ直下で node tools/odyssey/make.mjs）。2026-12-07 クロド
// FF11用語辞典「シェオル ジェール」(38137) の記事から、「◯◯装束」のシリーズ名（防具）と、リンクの文字のうち data/items.lua の武器・防具の名前（武器・アクセサリー）を拾う。
import fs from 'fs';
const UA = { 'User-Agent': 'Mozilla/5.0' };
const lua = fs.readFileSync('data/items.lua', 'utf8');
const I = new Map(), SLOT = new Map();
for (const m of lua.matchAll(/\[(\d+)\] = \{id=\d+,en="([^"]*)",ja="([^"]*)"([^}]*)\}/g)) {
  if (!/category="(Weapon|Armor)"/.test(m[4])) continue;
  const a = I.get(m[3]) || []; a.push(+m[1]); I.set(m[3], a); SLOT.set(m[3], +(/slots=(\d+)/.exec(m[4]) || [0, 0])[1]);
}
const p = await (await fetch('https://wiki.ffo.jp/html/38137.html', { headers: UA })).text();
const links = [...new Set([...p.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map(m => m[1].trim()))];
const sets = links.filter(n => /^.+装束$/.test(n)).map(n => n.replace(/装束$/, ''));
const gear = links.filter(n => I.has(n));
const gs = new Set(gear), SL = [16, 32, 64, 128, 256];
const out = { sets: sets.map(p => [p, [...I.keys()].filter(n => n.startsWith(p) && !gs.has(n) && SL.includes(SLOT.get(n))).sort((a, b) => SL.indexOf(SLOT.get(a)) - SL.indexOf(SLOT.get(b))).map(n => [n, I.get(n)])]), gear: gear.map(n => [n, I.get(n)]) };
fs.writeFileSync('data/odyssey.json', JSON.stringify(out));
console.log('sets', out.sets.map(s => s[0] + s[1].length).join(' '), 'gear', out.gear.length);
