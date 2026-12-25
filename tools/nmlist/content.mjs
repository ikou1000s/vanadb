// コンテンツごとに出る敵（遠征軍・ナイズル島・ミミック・BFのボス・手下・カンパニエ・レイヴなど）→ src/nmcontent.json（2026-12-25・Addness fc1958b6）
// 使い方：node tools/nmlist/content.mjs <有志の公開データ（scripts/globals・battlefields・zones と data/zones だけでよい）のフォルダ>
// 照合：遠征軍のレベル制限は用語辞典 618 の13エリアと、ナイズル島の20の倍数の層は用語辞典 11114 の表と同じ
import fs from 'node:fs'; import path from 'node:path';
import { readLua } from '../../src/lua.mjs';
const L = process.argv[2], rd = p => fs.readFileSync(path.join(L, p), 'utf8'), mk = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, ''), Z = [...readLua('data/zones.lua').values()].filter(z => z.en);
const M = JSON.parse(fs.readFileSync('data/mobs.json', 'utf8')), W = JSON.parse(fs.readFileSync('src/wiki_nms.json', 'utf8'));
const strip = s => s.replace(/\s*\([^)]*\)\s*$/, ''), wk = new Map(); for (const [t, o] of Object.entries(W)) if (!wk.has(mk(strip(t)))) wk.set(mk(strip(t)), o);
const nms = new Map(), byZ = new Map(); for (const [z, l] of Object.entries(M.nms)) { byZ.set(+z, l); for (const n of l) nms.set(z + '|' + mk(n), n); }
const zoneOf = c => Z.find(z => mk(z.en) === mk(c)), out = new Map(), miss = {}, no = (k, x) => (miss[k] = miss[k] || new Set()).add(x);
// 表の中の名前（Shikaree_X_HW）→ 画面の名前（Shikaree X）。同じ敵を場面ごとに分けて書いてあるため
const disp = new Map(); for (const d of fs.readdirSync(path.join(L, 'data/zones'))) { const f = path.join(L, 'data/zones', d, 'mobs.yaml'), z = zoneOf(d); if (!z || !fs.existsSync(f)) continue; let k = ''; for (const s of fs.readFileSync(f, 'utf8').split('\n')) { if (s === 'spawns:') break; let m; if ((m = /^  ([A-Za-z0-9_'\-]+):\s*$/.exec(s))) k = m[1]; else if (k && (m = /^    display_name:\s*(.+?)\s*$/.exec(s))) disp.set(z.id + '|' + mk(k), m[1]); } }
const add = (z, n, o) => { let k = z + '|' + mk(n); if (!nms.has(k) && disp.has(k)) k = z + '|' + mk(disp.get(k)); const nm = nms.get(k); if (!nm) { no(o.t, z + ' ' + n); return; } const h = out.get(k); if (!h) out.set(k, { z: +z, en: nm, ...o }); else if (o.t === 'bf' && h.t === 'bf' && h.q[2] !== o.q[2]) h.more = 1; else if (o.k === 'nm' && h.k === 'nm' && !h.f.includes(o.f[0])) h.f.push(...o.f); };
// 1 遠征軍：獣人旗に触ると出る
{ const t = rd('scripts/globals/expeditionary_force.lua'), lv = {}; for (const m of t.matchAll(/\[xi\.zone\.(\w+)\s*\]\s*=\s*\{\s*killWeight\s*=\s*\d+,\s*levelCap\s*=\s*([\w.]+)/g)) lv[m[1]] = +m[2] || 0;
  if (Object.keys(lv).length !== 13) throw new Error('遠征軍のエリアが13でない'); for (const m of t.matchAll(/zones\[xi\.zone\.(\w+)\]\.mob\.(\w+)/g)) add(zoneOf(m[1]).id, m[2], { t: 'ef', lv: lv[m[1]] }); }
// 2 ナイズル島：番号の並びで、出る層を決める（floor_generation.lua の表と IDs.lua の先頭の名前）
{ const y = rd('data/zones/nyzul_isle/mobs.yaml'), sp = new Map(); for (const m of y.slice(y.indexOf('\nspawns:')).matchAll(/^  (\d{8}):[^\n]*\n((?:    .*\n)*)/gm)) sp.set(+m[1], (/(?:script|template):\s*(\S+)/.exec(m[2]) || [])[1] || '');
  const first = n => { for (const [i, t] of sp) if (t === n) return i; throw new Error('ナイズル島に無い ' + n); }, off = {}; for (const m of rd('scripts/zones/Nyzul_Isle/IDs.lua').matchAll(/(\w+_OFFSET)\s*=\s*GetFirstID\('(\w+)'\)/g)) if (/^(BOSS|LEADER|NM|SPECIFIED)_/.test(m[1])) off[m[1]] = first(m[2]);
  const run = (a, n, o) => { for (let i = a; i < a + n; i++) { const t = sp.get(i); if (t) add(77, t, { t: 'ny', ...o, ...(o.f ? { f: [...o.f] } : {}) }); else no('ny', '番号 ' + i); } };
  run(off.BOSS_OFFSET, 3, { k: 'boss', f: [20, 40] }); run(off.BOSS_OFFSET + 3, 3, { k: 'boss', f: [60, 80, 100] }); for (let s = 0; s < 5; s++) run(off.NM_OFFSET + s * 18, 18, { k: 'nm', f: [s * 20 + 1, s * 20 + 20] }); run(off.LEADER_OFFSET, 25, { k: 'head' }); { const a = first('Amanita'), b = first('Dvali_Jonah'); run(a, b - a + 1, { k: 'new' }); } // Amanita〜Dvali Jonah＝未開領域踏査指令（用語辞典 26165 の20層ごとのNMの表と照合）
  for (const n of ['Archaic Gear', 'Archaic Gears', 'Archaic Rampart']) add(77, n, { t: 'ny', k: 'gear' }); }
// 3 ミミック：宝箱（Treasure Coffer）の解錠の失敗。カギを落とすと確かめられるエリアだけ
for (const [zn, dr] of (W.Mimic || { d: [] }).d) if (dr.some(x => /Coffer Key$/.test(x))) { const z = zoneOf(zn); if (z) add(z.id, 'Mimic', { t: 'mi' }); }
// 4 ミッション・クエストのバトルフィールドの敵
{ const Q = JSON.parse(fs.readFileSync('data/quests.json', 'utf8')), T = new Map(); for (const k of ['missions', 'quests']) for (const a of Q[k]) for (const q of a.list) if (q.ja) T.set(k[0] + mk(q.en), [k === 'quests' ? 'quest' : 'mission', a.key, q.ja]);
  for (const [q, l] of [['Path of Darkness', ['Amnaf blu', 'Amnaf Psycheflayer', 'Imperial Gear', 'Imperial Gears']], ["Nashmeira's Plea", ['Alexander', 'Raubahn', 'Razfahd']]]) { const ti = T.get('m' + mk(q)); if (!ti) { no('bf題', q); continue; } for (const n of l) add(77, n, { t: 'bf', q: ti }); }
  for (const d of fs.readdirSync(path.join(L, 'scripts/battlefields'))) for (const f of fs.readdirSync(path.join(L, 'scripts/battlefields', d))) { if (!f.endsWith('.lua')) continue; const t = rd(`scripts/battlefields/${d}/${f}`).replace(/--[^\n]*/g, ''), z = (/zoneId\s*=\s*xi\.zone\.(\w+)/.exec(t) || [])[1], q = /\b(mission|quest)\s*=\s*xi\.(?:mission|quest)\.id\.\w+\.(\w+)/.exec(t); if (!z || !q) continue; const zo = zoneOf(z), ti = T.get(q[1][0] + mk(q[2])); if (!zo || !ti) { no('bf題', d + '/' + f + ' ' + q[2]); continue; }
    const g = t.slice(t.search(/content\.groups\s*=|addEssentialMobs|content:add/)); for (const m of g.matchAll(/mobs\s*=\s*\{([^}]*)\}|addEssentialMobs\(\s*\{([^}]*)\}|ID\.mob\.(\w+)/g)) for (const n of m[3] ? [m[3].replace(/_OFFSET$|_\d+$/, '')] : [...(m[1] || m[2]).matchAll(/'([^']+)'/g)].map(x => x[1])) add(zo.id, n, { t: 'bf', q: ti }); } }
// 5 手下：「◯◯'s △△」の◯◯が同じエリアのNMの物
for (const [z, l] of byZ) for (const n of l) { const m = /^(.+?)'?s[ _](.+)$/.exec(n); if (!m) continue; const o = l.find(x => x !== n && mk(x) === mk(m[1])) || l.find(x => x !== n && mk(x).startsWith(mk(m[1])) && /^\S+ of /.test(x) && mk(x.split(' ')[0]) === mk(m[1])); if (o) add(z, n, { t: 'pet', by: mk(o) === mk(m[1]) ? o : m[1] }); }
// 6 外のウィキの分類（カンパニエは過去のエリアだけ・サルベージは遺構だけ・レイヴ・メナスインスペクター）
for (const [z, l] of byZ) { const en = (Z.find(x => x.id === z) || {}).en || ''; for (const n of l) { const k = (wk.get(mk(strip(n))) || {}).k || []; if (k.includes('camp') && /\[S\]/.test(en)) add(z, n, { t: 'camp' }); else if (k.includes('salv') && !k.includes('quest') && z >= 73 && z <= 76) add(z, n, { t: 'salv' }); else if (k.includes('reive') && z >= 256) add(z, n, { t: 'reive' }); else if (k.includes('delve') && z >= 256) add(z, n, { t: 'delve' }); } }
const l = [...out.values()].sort((a, b) => a.z - b.z || a.en.localeCompare(b.en)); fs.writeFileSync('src/nmcontent.json', '[\n' + l.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
const c = {}; for (const x of l) c[x.t] = (c[x.t] || 0) + 1; console.log(l.length, c); for (const [k, s] of Object.entries(miss)) console.log('当たらない', k, s.size, [...s].slice(0, 14).join(' / '));
if (process.argv[3]) for (const x of l.filter(x => x.t === process.argv[3])) console.log((Z.find(z => z.id === x.z) || {}).ja, x.en, x.by || x.f || x.lv || (x.q || []).join('/'), x.k || '');
