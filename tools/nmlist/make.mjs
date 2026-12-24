// ウォンテッドNM・ギアスフェットNMの一覧の元を作る → src/wanted.json・src/geas.json
// 使い方：node tools/nmlist/make.mjs <用語辞典の記事 32285.html・34625.html・35677.html を置いたフォルダ>
// 元：FF11用語辞典の表（名前・場所・数値・品の名前だけ。文章は使わない）。品の名前はゲームのデータの番号に直し、外のウィキ（src/wiki_nms.json）の戦利品・レベルと照らす
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from '../../src/lua.mjs';
import { tables } from './table.mjs';
const D = process.argv[2], items = [...readLua('data/items.lua').values()], kis = [...readLua('data/key_items.lua').values()], W = JSON.parse(fs.readFileSync('src/wiki_nms.json', 'utf8'));
const nk = s => String(s).normalize('NFKC').replace(/[\s・]/g, ''), low = s => String(s || '').toLowerCase();
const byJa = new Map(), byEn = new Map(); for (const it of items) if (it.ja && it.ja !== '.') { if (!byJa.has(nk(it.ja))) byJa.set(nk(it.ja), it); if (it.jal && !byJa.has(nk(it.jal))) byJa.set(nk(it.jal), it); for (const k of [it.en, it.enl]) if (k && !byEn.has(low(k))) byEn.set(low(k), it); }
const ki = new Map(); for (const k of kis) if (k.ja && !ki.has(nk(k.ja))) ki.set(nk(k.ja), k.id);
const miss = [], it = n => { const x = byJa.get(nk(n)); if (!x) miss.push(n); return x ? x.id : n; };
const wd = (en, z) => { const w = W[en]; if (!w) return null; return { lv: w.lv, ids: new Set((w.d || []).flatMap(([zn, l]) => (!z || zn === z ? l : [])).map(n => (byEn.get(low(n)) || {}).id).filter(Boolean)) }; };
const rep = { lvOk: 0, lvNg: [], both: 0, only: [], extra: [] };
const cmp = (en, ids, lv, z) => { const w = wd(en, z); if (!w) return rep.only.push(en + '：ウィキに無い'); if (lv && w.lv) { const a = Object.values(w.lv).flat(); if (a.includes(lv)) rep.lvOk++; else rep.lvNg.push(en + ' ' + lv + '／' + a); } if (!w.ids.size) return; const no = ids.filter(i => typeof i === 'number' && !w.ids.has(i)), ex = [...w.ids].filter(i => !ids.includes(i)); rep.both += ids.length - no.length; if (no.length) rep.only.push(en + '：' + no.map(i => items.find(x => x.id === i).ja).join('・')); if (ex.length) rep.extra.push(en + '：' + ex.map(i => items.find(x => x.id === i).ja).join('・')); };
// ウォンテッド
const wanted = [];
tables(fs.readFileSync(path.join(D, '32285.html'), 'utf8')).slice(0, 3).forEach((t, g) => { for (const r of t.rows) { if (!/^討伐:/.test(r[0][0] || '')) continue;
  const en = r[0][0].replace(/^討伐:|\(UC\)$/g, ''), flat = r[1].join(''), zone = flat.replace(/(MAP)?[\[(（].*$/, '').trim(), pos = [], n = s => +s.join('') || 0; let map = 0;
  for (const m of flat.matchAll(/\[(\d)\]|\(([A-P])-(\d+)\)/g)) { if (m[1]) map = +m[1]; else pos.push([map, m[2] + '-' + m[3]]); }
  const gear = r[9].map(it), box = it(r[8].join('')), be = (items.find(x => x.id === box) || {}).en || '', pre = be.replace(/ Coffer$/, ' ').toLowerCase();
  const MAT = { 'Sleepy Mabel': 8978, Abyssdiver: 8981, 'Sybaritic Samantha': 9027, Camahueto: 9051, 'Garbage Gel': 9092, 'Volatile Cluster': 9096, 'Borealis Shadow': 9060 }; // 箱の英語名が略してあって引けない物（日本語の名前で確かめた）
  const mat = MAT[en] ? [MAT[en]] : pre.trim() ? items.filter(x => low(x.en).startsWith(pre) && x.id !== box && !gear.includes(x.id) && x.category === 'General').map(x => x.id) : [];
  wanted.push({ g: g + 1, en, zone, pos, fam: r[2].join(''), cl: n(r[3]), cost: n(r[4]), spk: n(r[5]), exp: n(r[6]), cap: n(r[7]), box, mat, gear }); cmp(en, gear, n(r[3])); } });
// ギアスフェット
const GR = [['エスカ-ジ・タ', 119], ['エスカ-ジ・タ', 125], ['エスカ-ジ・タ', 135], ['エスカ-ル・オン', 119], ['エスカ-ル・オン', 125], ['エスカ-ル・オン', 135], ['エスカ-ル・オン', 140, '四神'], ['エスカ-ル・オン', 0, '四神と至徳の上'], ['エスカ-ル・オン', 140, 'アークエンジェル'], ['醴泉島', 129], ['醴泉島', 135], ['醴泉島', 145], ['醴泉島', 0]];
const ZE = { 'エスカ-ジ・タ': "Escha - Zi'Tah", 'エスカ-ル・オン': "Escha - Ru'Aun", 醴泉島: 'Reisenjima' }, geas = [];
const T = tables(fs.readFileSync(path.join(D, '34625.html'), 'utf8')).filter(t => /ギアスNM/.test((t.rows[0][0] || []).join(''))); if (T.length !== GR.length) throw new Error('表の数 ' + T.length);
T.forEach((t, g) => { const kinN = r => r[1].join('');
  for (const r of t.rows.slice(1)) { const [en, fam] = [r[0][0], r[0].slice(1).join('')], any = /何れか/.test(r[2][0] || ''), need = r[2].slice(any ? 1 : 0).map(s => { const m = /^(.*?)×(\d+)$/.exec(s); return m ? [it(m[1]), +m[2]] : [it(s), 1]; });
    const loot = [], steal = [], title = []; for (const l of r[4]) { const t = /^称号：?「(.+)」$/.exec(l); if (t) { title.push(t[1]); continue; } for (const s of l.split('、')) { const m = /^(.*)（ぬすむ）$/.exec(s); if (m) steal.push(it(m[1])); else if (s) loot.push(it(s)); } }
    const k = ki.get(nk(kinN(r))); if (k == null) miss.push('だいじなもの ' + kinN(r)); const x = { g, en, fam, ki: k ?? kinN(r), any: any ? 1 : 0, need, vor: r[3].join('').replace(/\s/g, ''), loot, steal, title, com: r[5].filter(s => !/偏り/.test(s)).flatMap(s => s.split('、')).map(it) }; geas.push(x); cmp(en, loot, 0, ZE[GR[g][0]]); } });
// 「+1」の品と、強化に要る数の確かめ：外のウィキの文の数（3・30・50）が、レベルの帯ごとにそろうか（そろえば、数はページの表に帯の決まりとして出す）
{ const O = JSON.parse(fs.readFileSync('src/obtain.json', 'utf8')), byId = new Map(items.map(x => [x.id, x])), c = {};
  for (const r of wanted) r.up = r.gear.map(g => { const b = byId.get(g), h = items.find(x => x.ja === b.ja + '+1' || x.ja === b.ja + '改'); if (!h) return 0; const s = JSON.stringify(O[h.id] || ''), i = s.search(/upgrade/i), t = i < 0 ? '' : s.slice(i, i + 420).replace(/10,?000|5,?000|1,?000/g, ''), k = r.cl + '：' + ((/(?<![+\d])(3|30|50)(?!\d)/.exec(t) || [])[1] || '不明'); c[k] = (c[k] || 0) + 1; return h.id; }); console.log('強化の数', c); }
// ワープ先（用語辞典「ウォンテッドエリアへ移動」）
{ const w = new Map(); for (const t of tables(fs.readFileSync(path.join(D, '35677.html'), 'utf8'))) for (const r of t.rows) if (r.length >= 6 && /^[A-P]-\d+$/.test((r[2] || []).join(''))) for (const n of r[3]) w.set(n, [+(/MAP\[(\d)\]/.exec(r[5].join('')) || [])[1] || 0, r[2].join('')]);
  for (const r of wanted) { r.warp = w.get(r.en) || null; if (!r.warp) console.log('ワープ先が無い', r.en); } }
fs.writeFileSync('src/wanted.json', '[\n' + wanted.map(x => JSON.stringify(x)).join(',\n') + '\n]\n'); fs.writeFileSync('src/geas.json', JSON.stringify({ GR, l: 0 }).replace('"l":0', '"l":[\n' + geas.map(x => JSON.stringify(x)).join(',\n') + '\n]') + '\n');
console.log('ウォンテッド', wanted.length, '強化素材なし', wanted.filter(x => !x.mat.length).map(x => x.en), '位置が3つでない', wanted.filter(x => x.pos.length !== 3).map(x => x.en), '／ギアス', geas.length); console.log('番号に直せない', [...new Set(miss)]); console.log(JSON.stringify(rep, null, 1));
