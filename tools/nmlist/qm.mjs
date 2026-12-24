// 「???」に品を渡すと出るNM（アビセア以外の全エリア）→ src/qmpop.json
// 使い方：node tools/nmlist/qm.mjs <有志の公開データの scripts/zones/*/npcs/qm*.lua をまとめた qmall.json と enum_item.lua のフォルダ>
import fs from 'node:fs'; import path from 'node:path';
import { readLua } from '../../src/lua.mjs';
const L = process.argv[2], items = readLua('data/items.lua'), Z = [...readLua('data/zones.lua').values()], mk = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, ''), EI = new Map([...fs.readFileSync(path.join(L, 'enum_item.lua'), 'utf8').matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(\d+)/gm)].map(m => [m[1], +m[2]]));
const M = JSON.parse(fs.readFileSync('data/mobs.json', 'utf8')), nms = new Map(); for (const [z, l] of Object.entries(M.nms)) for (const n of l) nms.set(z + '|' + mk(n), n);
const out = new Map(), skip = { エリア不明: [], NMの一覧に無い: [], 品が無い: [] };
for (const { p, t } of JSON.parse(fs.readFileSync(path.join(L, 'qmall.json'), 'utf8'))) { const d = p.split('/')[2], z = Z.find(z => mk(z.en) === mk(d)); const a = t.indexOf('entity.onTrade'); if (a < 0) continue; const e = t.indexOf('\nend', a), b = t.slice(a, e < 0 ? undefined : e).replace(/--[^\n]*/g, '').replace(/messageSpecial\([^)]*\)/g, ''); if (!/popFromQM|SpawnMob/.test(b)) continue; if (!z) { skip.エリア不明.push(d); continue; }
  const quest = /Quest|Mission|CharVar|getLocalVar\('[a-z]*[qm]/i.test(b); let g = [], done = 0; // 品の条件 → 出すNM の順に並んでいる
  for (const m of b.matchAll(/\{\s*xi\.item\.(\w+)\s*,\s*(\d+)\s*\}|(?:hasItemQty|tradeHasExactly|tradeHasOnly)?\(?\s*xi\.item\.(\w+)(?:\s*,\s*(\d+)\s*\))?|(?:popFromQM\([^;{]*?(\{[^}]*\}|ID\.mob\.\w+)|SpawnMob\(\s*(ID\.mob\.\w+))/g)) {
    if (m[1] || m[3]) { if (done) { g = []; done = 0; } const id = EI.get(m[1] || m[3]), q = +(m[2] || m[4] || 1); if (id && !g.some(x => x[0] === id)) g.push([id, q]); else if (id && !m[2] && !m[4]) g.find(x => x[0] === id)[1]++; continue; }
    done = 1; if (!g.length) { skip.品が無い.push(d + ' ' + (m[5] || m[6])); continue; } for (const n of (m[5] || m[6]).matchAll(/ID\.mob\.(\w+)/g)) { const k = z.id + '|' + mk(n[1].replace(/_OFFSET$|_\d+$/, '')), nm = nms.get(k); if (!nm) { skip.NMの一覧に無い.push(d + ' ' + n[1]); continue; } if (!out.has(k)) out.set(k, { z: z.id, en: nm, it: g.map(x => [...x]), ...(quest ? { quest: 1 } : {}) }); } } }
// 手で直す物（処理の文を読んで確かめた）：どちらか1つでよい物、別の書き方の麒麟、クエストの途中だけの物は外す
const id = n => { const x = EI.get(n); if (!x) throw new Error(n); return x; }, by = n => [...out.values()].find(x => x.en === n);
for (const [n, note] of [['Golden-Tongued Culberry', ''], ['Edacious Opo-opo', 'ワイルドパママの方が出やすい']]) Object.assign(by(n), { or: 1, ...(note ? { note } : {}) });
{ const x = by('Ixaern mnk'); x.it = [[id('HIGH_QUALITY_AERN_ORGAN'), 1]]; x.note = '3個まで。多いほど品を落としやすい'; }
{ const k = [...nms].find(([k, n]) => n === 'Kirin' && Z.find(z => z.id === +k.split('|')[0]).en.includes('Shrine')); out.set(k[0], { z: +k[0].split('|')[0], en: 'Kirin', it: ['GENBU', 'BYAKKO', 'SEIRYU', 'SUZAKU'].map(s => [id('SEAL_OF_' + s), 1]) }); }
for (const [k, x] of [...out]) if (x.quest) out.delete(k);
const l = [...out.values()].sort((a, b) => a.z - b.z || a.en.localeCompare(b.en)); fs.writeFileSync('src/qmpop.json', '[\n' + l.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log('組', l.length, 'クエスト中', l.filter(x => x.quest).length, JSON.stringify(skip)); if (process.argv[3]) for (const x of l) console.log(x.z, (Z.find(z => z.id === x.z) || {}).ja, x.en, '←', x.it.map(([i, q]) => ((items.get(i) || {}).ja || '？' + i) + (q > 1 ? '×' + q : '')).join('・'), x.quest ? '〔クエスト〕' : '');
