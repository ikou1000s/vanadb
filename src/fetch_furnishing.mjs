// 調度品（モグハウスに置く家具）の属性・属性値・ストレージの増え方・モグハンス・置き方・大きさ
// （LandSandBoat data/items.yaml・GPLv3）→ data/furnishing.json
// 1行＝品番・名前・ストレージ＋・モグハンス番号・属性（1火〜8闇）・属性値・置き方（0床 1台 2壁 3台の上）・横・奥・高さ
// 属性・置き方の名前と番号の組は fetch_itemnames.mjs（前のSQLの表と全品が一致・2027-01-01）
// モグハンスの番号の意味は src/map/items/item_furnishing.h の MOGHANCEMENT_TYPE（512〜542）
import { itemTable } from './fetch_itemnames.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
const get = async f => { for (let i = 0; ; i++) { try { const r = await fetch(RAW + f); return r.ok ? await r.text() : ''; } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };

// モグハンスの番号の意味（ヘッダーから読む。読めた番号だけ使う）
const h = await get('src/map/items/item_furnishing.h');
const mog = {};
for (const m of h.matchAll(/\b((?:MEGA_)?MOG(?:HANCEMENT|LIFICATION)_\w+)\s*=\s*(\d+)/g)) mog[m[2]] = m[1];
// items.yaml のモグハンスの名前 → 番号は、だいじなものの番号の表から引く（ヘッダーとは、つづりの違う名前が7つある）
const num = Object.fromEntries([...(await get('data/enums/key_item.yaml')).matchAll(/^\s+(\w+):\s*(\d+)/gm)].map(m => [m[1], Number(m[2])])); let bad = 0;
const list = (await itemTable()).furn.map(r => { const v = [...r]; v[2] = r[2] ? num[r[2]] : 0; if (v[2] === undefined) { bad++; console.log('番号の分からないモグハンス', r[2]); v[2] = 0; } return v; }).sort((a, b) => a[0] - b[0]);
if (list.length > 200 && !bad) fs.writeFileSync(path.join(DATA, 'furnishing.json'), JSON.stringify({ source: 'https://github.com/LandSandBoat/server (data/items.yaml, src/map/items/item_furnishing.h)', license: 'GPL-3.0', cols: ['item', 'storage', 'moghancement', 'element', 'aura', 'placement', 'x', 'y', 'height'], mog, list }));
console.log('調度品', list.length, '品', '読めない行', bad, 'モグハンス', Object.keys(mog).length, '種');
