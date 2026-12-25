// 免罪符（アブジュレーション）の対応表 → src/abjuration.json（[免罪符, 呪われた品, 祟られた品（HQ）, 装備, 装備（HQ）] の番号）
// 元：LandSandBoat scripts/globals/abjurations.lua・scripts/enum/item.lua（GPLv3）。ゲーム内の説明文「『◯◯』の解呪に必要」で照らす
// 使い方：node tools/abjuration/make.mjs（2026-12-25・Addness fc1958b6）
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs';
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/scripts/', get = async f => { const r = await fetch(RAW + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r.text(); };
const [L, E] = await Promise.all([get('globals/abjurations.lua'), get('enum/item.lua')]), en = new Map([...E.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(\d+)/gm)].map(m => [m[1], +m[2]]));
const I = readLua('data/items.lua'), D = readLua('data/item_descriptions.lua'), ja = id => (I.get(id) || {}).ja || '?', ds = id => ((D.get(id) || {}).ja || '').replace(/\s/g, '');
const ids = [...L.replace(/--.*$/gm, '').matchAll(/xi\.item\.([A-Z0-9_]+)/g)].map(m => { if (!en.has(m[1])) throw new Error('番号が無い ' + m[1]); return en.get(m[1]); });
if (ids.length % 5) throw new Error('5つずつの組になっていない'); const out = []; for (let i = 0; i < ids.length; i += 5) out.push(ids.slice(i, i + 5));
let ok = 0; const ng = []; for (const r of out) { const m = /『(.+?)』/.exec(ds(r[0])); (m && m[1] === ja(r[1]).replace(/\s/g, '')) ? ok++ : ng.push([r.map(ja).join(' / '), ds(r[0])].join(' … ')); }
console.log(`${out.length}組。説明文と一致 ${ok}・合わない ${ng.length}`); for (const x of ng) console.log('  ', x);
const seen = {}; for (const r of out) { if (seen[r[0]]) console.log('同じ免罪符が2回', ja(r[0]), ja(r[1])); seen[r[0]] = 1; }
fs.writeFileSync('src/abjuration.json', '[\n' + out.map(r => JSON.stringify(r)).join(',\n') + '\n]\n'); console.log(out.map(r => r.map(ja).join(' → ')).join('\n'));
