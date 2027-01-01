// 宝箱（トレジャーチェスト・トレジャーカファー）のあるエリア・カギ・中身（LandSandBoat scripts/globals/treasure.lua・GPLv3）→ data/treasure.json（2026-12-25）
// 元には出やすさ・開ける成功率もあるが、遊んで確かめる物なので持ってこない
import { itemEnumText } from './fetch_itemnames.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DATA = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'data');
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
const get = async f => { for (let i = 0; ; i++) { try { const r = await fetch(RAW + f); if (!r.ok) throw new Error(`${f} ${r.status}`); return await r.text(); } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };
const enumOf = t => new Map([...t.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(\d+)\s*,/gm)].map(m => [m[1], +m[2]]));
// だいじなものの名前と番号は YAML（name: 番号）。名前は小文字
const item = enumOf(await itemEnumText()), ki = new Map([...(await get('data/enums/key_item.yaml')).matchAll(/^\s+([a-z0-9_]+):\s*(\d+)\s*$/gm)].map(m => [m[1].toUpperCase(), +m[2]]));
const key = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''), zid = new Map();
for (const m of (await get('sql/zone_settings.sql')).matchAll(/^INSERT INTO `zone_settings` VALUES \((\d+),'[^']*',\d+,'([^']+)'\)/gm)) zid.set(key(m[2]), +m[1]);
const src = await get('scripts/globals/treasure.lua');
const block = (t, from) => { const s = t.indexOf('{', from); let d = 0; for (let k = s; k < t.length; k++) { if (t[k] === '{') d++; else if (t[k] === '}' && --d === 0) return t.slice(s + 1, k); } return ''; };
const table = n => { const i = src.indexOf(`local ${n} =`); if (i < 0) throw new Error(`宝箱の元に ${n} が無い`); const b = block(src, i), o = new Map(); for (const m of b.matchAll(/\[\s*xi\.zone\.([A-Z0-9_]+)\s*\]\s*=/g)) o.set(m[1], block(b, m.index + m[0].length)); return o; };
const keys = table('keyTable'), maps = table('mapTable'), lvs = table('levelTable'), pos = table('posTable'), loot = table('lootTable');
const sub = (b, t) => { const i = (b || '').indexOf(`[treasureType.${t}]`); return i < 0 ? '' : block(b, i); };
const cell = (b, i, re) => { const m = re.exec(((b || '').split(',')[i] || '')); return m ? m[1] : ''; };
const out = [], miss = [];
for (const [z, kb] of keys) for (const [i, t] of ['CHEST', 'COFFER'].entries()) {
  const kn = cell(kb, i, /xi\.item\.([A-Z0-9_]+)/); if (!kn) continue;
  const id = zid.get(key(z)), kid = item.get(kn), mn = cell(maps.get(z), i, /xi\.keyItem\.([A-Z0-9_]+)/), lb = sub(loot.get(z), t);
  if (id == null || !kid) { miss.push(z + ' ' + kn); continue; }
  const names = [...new Set([...lb.matchAll(/\{\s*xi\.item\.([A-Z0-9_]+)/g)].map(m => m[1]))].filter(n => n !== 'NONE');
  for (const n of names) if (!item.get(n)) miss.push(n);
  if (mn && !ki.get(mn)) miss.push(mn);
  out.push({ z: id, t, key: kid, map: ki.get(mn) || 0, lv: +cell(lvs.get(z), i, /(\d+)/) || 0, spots: [...sub(pos.get(z), t).matchAll(/\{\s*-?[\d.]+\s*,/g)].length, loot: names.map(n => item.get(n)).filter(Boolean) });
}
if (out.length < 30) throw new Error('宝箱が少ない：' + out.length);
fs.writeFileSync(path.join(DATA, 'treasure.json'), JSON.stringify({ source: 'https://github.com/LandSandBoat/server (scripts/globals/treasure.lua)', license: 'GPL-3.0', list: out }));
console.log('宝箱', out.length, 'か所・中身', out.reduce((s, x) => s + x.loot.length, 0), '品', miss.length ? '番号が分からない名前 ' + miss.join('・') : '');
