// オートマトンのアタッチメントの「マニューバの数ごとの効果」→ src/pup_fx.json。手で回す（毎日の組み立てでは回さない）
// 使い方：node tools/pupfx/make.mjs <控えの置き場所>（automaton.lua と pup_raw.json。無ければ取ってくる。約5秒）（2026-12-25・Addness fc1958b6）
// 値の元：LandSandBoat（GPL-3.0）の scripts/globals/automaton.lua。同じ値が FFXIclopedia（CC BY-SA 3.0）の表にもあるかを照らし、違う物は w に外のウィキの値を残す
import fs from 'node:fs'; import path from 'node:path'; import { readLua } from '../../src/lua.mjs';
const DIR = process.argv[2], L = path.join(DIR, 'automaton.lua'), R = path.join(DIR, 'pup_raw.json'), I = readLua('data/items.lua'), H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
if (!fs.existsSync(L)) { const r = await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/scripts/globals/automaton.lua', { headers: H }); if (!r.ok) throw new Error('automaton.lua ' + r.status); fs.writeFileSync(L, await r.text()); }
const items = [...I.values()].filter(x => x.category === 'Automaton' && x.ja && x.ja !== '.');
if (!fs.existsSync(R)) { const out = {}, t = [...new Set(items.map(x => x.en))]; for (let i = 0; i < t.length; i += 50) { const j = await fetch('https://ffxiclopedia.fandom.com/api.php?' + new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: t.slice(i, i + 50).join('|'), format: 'json' }), { headers: H }).then(r => r.json()); for (const p of Object.values(j.query.pages)) if (p.revisions) out[p.title] = { t: p.revisions[0].slots.main['*'] }; await new Promise(z => setTimeout(z, 300)); } fs.writeFileSync(R, JSON.stringify(out)); }
const lua = fs.readFileSync(L, 'utf8'), raw = JSON.parse(fs.readFileSync(R, 'utf8'));
const p = s => v => (v === 0 ? 'なし' : `${v > 0 ? '+' : '−'}${Math.abs(v)}${s}`), m = s => v => (v === 0 ? 'なし' : `−${Math.abs(v)}${s}`), d = (n, f) => v => f(v / n);
// 能力の名前 → [日本語, 値の書き方]。書いていない物は出さない（意味がはっきりしない物）
const MOD = { EVA: ['回避', p('')], ACC: ['命中', p('')], RACC: ['飛命', p('')], ATTP: ['攻撃力', p('%')], RATTP: ['飛攻', p('%')], MATT: ['魔法攻撃力', p('')], MACC: ['魔法命中率', p('')], MDEF: ['魔法防御力', p('')], ENMITY: ['敵対心', p('')], STORETP: ['ストアTP', p('')], DMGPHYS: ['受ける物理ダメージ', d(100, p('%'))], CRITHITRATE: ['クリティカルヒット率', p('%')], DOUBLE_ATTACK: ['ダブルアタック', p('%')], COUNTER: ['カウンター', p('%')], HASTE_MAGIC: ['ヘイスト', d(100, p('%'))], CURE_POTENCY: ['ケアル回復量', p('%')], MAGIC_DAMAGE: ['魔法ダメージ', p('')], MAGIC_BURST_BONUS_UNCAPPED: ['マジックバーストのダメージ', p('%')], SKILLCHAINBONUS: ['連携ダメージ', p('%')], OCCULT_ACUMEN: ['オカルトアキュメン（魔法で得るTP）', p('')], CONSERVE_MP: ['コンサーブMP', p('')], MP_COST_REDUCTION: ['魔法の消費MP', m('%')], FASTCAST: ['魔法の詠唱時間', m('%')], AUTO_MAGIC_COOLDOWN: ['次の魔法までの間隔', m('秒')], AUTO_RANGED_DELAY: ['遠隔攻撃の間隔', m('秒')], AUTO_RANGED_DAMAGEP: ['遠隔攻撃のダメージ', p('%')], MAIN_DMG_RATING: ['武器のD値（近接・遠隔）', p('')], DOUBLE_SHOT_RATE: ['ダブルショットの発動率', v => v + '%'], STATUSRES: ['状態異常への耐性', p('')], SHIELDBLOCKRATE: ['盾の発動率', p('%')], AUTO_SHIELD_BASH_DELAY: ['シールドバッシュの間隔', m('秒')], AUTO_STEAM_JACKET_REDUCTION: ['続けて受けた同じ属性の魔法のダメージ', m('%')], AUTO_PERFORMANCE_BOOST: ['ほかのアタッチメントの効果', p('%')], COMBAT_SKILLUP_RATE: ['スキルの上がりやすさ', p('%')], AUTO_ANALYZER: ['同じ特殊技のダメージを抑える回数', v => v + '回'], AUTO_EQUALIZER: ['ダメージの軽減（受けたダメージ÷最大HP に掛ける割合）', v => v + '%'] };
const num = s => { const x = /-?\d+(?:\.\d+)?/.exec(String(s).replace(/−/g, '-').replace(/,/g, '')); return x ? Math.abs(Number(x[0])) : null; };
const strip = s => s.replace(/\[https?:[^\]]*\]/g, '').replace(/\{\{Information Needed\}\}/gi, '').replace(/\{\{[^}|]*\|([^}]*)\}\}/g, '$1').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/<[^>]*>/g, ' ').replace(/''+/g, '').trim();
// ウィキの表：見出しが Maneuvers の表の4行（0〜3）を、列ごとの値にする
const wikiTab = t => { const pre = t.split(/^==\s*Other Uses/m)[0]; for (const b of pre.matchAll(/\{\|[\s\S]*?\n\|\}/g)) { if (!/^!.*Maneuver/m.test(b[0])) continue; const rows = b[0].split(/^\|-.*$/m).slice(1).map(r => r.split('\n').filter(l => /^\|(?!\})/.test(l)).flatMap(l => l.slice(1).split('||')).map(strip)).filter(r => /x\s*[0-3]$/.test(r[0] || '')); if (rows.length === 4) return rows.map(r => r.slice(1)); } return null; };
const wk = new Map(Object.entries(raw).map(([k, v]) => [k.toLowerCase(), wikiTab(v.t)])), out = {}; let same = 0, diff = [], only = [], drop = new Set();
const by = new Map(items.map(x => [x.en.toLowerCase().replace(/ /g, '_'), x.en.toLowerCase()]));
for (const blk of lua.split('attachmentModifiers =')[1].split('\n}\n')[0].matchAll(/\['([^'\s]+)\s*'\s*\]\s*=\s*\{([\s\S]*?)\},\n(?=\s*(?:\['|$))/g)) {
  const en = by.get(blk[1]) || blk[1].replace(/_/g, ' '), rows = []; let of = false;
  for (const x of (blk[2] + '}').matchAll(/xi\.mod\.(\w+)\s*,\s*values = \{([^}]*)\}\s*,\s*opticFiber = (\w+)/g)) { const v = x[2].split(',').map(s => Number(s.trim())), M = MOD[x[1]]; if (x[2].includes('nil')) continue; if (!M) { drop.add(x[1]); continue; } if (x[3] === 'true') of = true; rows.push({ k: x[1], l: M[0], v: v.map(M[1]), n: v.map(y => Math.abs(M[1] === MOD.DMGPHYS[1] || M[1] === MOD.HASTE_MAGIC[1] ? y / 100 : y)) }); }
  // 命中と飛命、攻撃力と飛攻が同じ値なら1つにまとめる
  for (const [a, b, l] of [['ACC', 'RACC', '命中・飛命'], ['ATTP', 'RATTP', '攻撃力・飛攻']]) { const p1 = rows.find(r => r.k === a), p2 = rows.find(r => r.k === b); if (p1 && p2 && p1.v.join() === p2.v.join()) { p1.l = l; rows.splice(rows.indexOf(p2), 1); } }
  if (!rows.length) continue;
  const w = wk.get(en), o = { r: rows.map(r => [r.l, ...r.v]), of };
  if (w) { const g = w.map(r => num(r[0])), ok = rows.some(r => r.n.every((x, i) => g[i] === null || g[i] === x)) && g.some(x => x !== null); if (ok) { same++; o.ok = 1; } else { if (!/^barrier/.test(en) && w.every(r => /\d/.test(r[0]))) o.w = w.map(r => r[0].replace(/seconds?/g, '秒').replace(/PDT/g, '%').replace(/^\(Damage Taken \/ Automaton Max HP\) \* /, '×').replace(/ %/g, '%').replace(/-/g, '−')); diff.push(`${en}｜${rows.map(r => r.l + r.v.join('/')).join('；')} ⇔ ${w.map(r => r.join(',')).join(' / ')}`); } } else only.push(en);
  out[en] = o;
}
// リジェネ・リフレシュ（基本の回復＋最大値の割合）と、最大HP・MPの伸び（フレームごとに割る数が違う）
const FR = { HARLEQUIN: '汎用', VALOREDGE: '白兵戦', SHARPSHOT: '射撃戦', STORMWAKER: '魔法戦' };
for (const [sec, l, st, bk] of [['repairKit', 'リジェネ（3秒ごと）', 'HP', 'hpBoost'], ['manaTank', 'リフレシュ（3秒ごと）', 'MP', 'mpBoost']]) {
  const s = lua.split(`xi.automaton.${sec} =`)[1].split('\n}\n')[0], dv = [...s.matchAll(/frame\.(\w+)\s*\]\s*=\s*(\d+)/g)].map(x => [FR[x[1]], +x[2]]);
  for (const x of s.matchAll(new RegExp(`\\['([^'\\s]+)\\s*'\\s*\\]\\s*=\\s*\\{[^{]*${bk} = (\\d+), \\w+ = \\{([^}]*)\\}, \\w+ = \\{([^}]*)\\}`, 'g'))) { const en = by.get(x[1]), b = x[3].split(',').map(Number), q = x[4].split(',').map(Number), w = wk.get(en); const v = b.map((n, i) => (n ? `${n}＋最大${st}の${q[i]}%` : 'なし')); const g = w && w.map(r => (/(\d+)\s*\+\s*([\d.]+)%/.exec(r[0]) || []).slice(1).map(Number)); const ok = g && b.every((n, i) => !n || (g[i][0] === n && Math.abs(g[i][1] - q[i]) < 1e-9)); out[en] = { r: [[l, ...v]], of: true, max: `最大${st}　` + dv.map(([f, n]) => `${f}フレーム +${Math.round(+x[2] / n * 1000) / 10}%`).join('・'), ...(ok ? { ok: 1 } : w ? { w: w.map(r => r[0]) } : {}) }; if (ok) same++; else diff.push(en + '｜' + v.join('/') + ' ⇔ ' + (w || []).map(r => r[0]).join(' / ')); }
}
// ウィキの値の書き方をそろえる（詠唱時間は「0.2 seconds」と書いてあるが割合と同じ値なので、食い違いに数えない）
delete out['mana booster'].w; for (const o of Object.values(out)) if (o.w) o.w = o.w.map(x => (/^No /.test(x) ? 'なし' : /^×0\.(\d\d)$/.test(x) ? `${+x.slice(3)}%` : x.replace(/ 秒/g, '秒').replace(/^(\d+) \+ /, '$1＋')));
// 元データの値に意味がはっきりする名前が無く、外のウィキの表から手で写した物（x: 1）
const HAND = { 'shock absorber': [['ストンスキンの量', 'なし', '200＋格闘か射撃のスキル×0.2', '200＋同×0.4', '200＋同×0.75']], 'shock absorber ii': [['ストンスキンの量', 'なし', '200＋格闘か射撃のスキル×0.4', '200＋同×0.75', '200＋同×1.0']], 'shock absorber iii': [['ストンスキンの量', 'なし', '200＋格闘か射撃のスキル×0.6', '200＋同×1.0', '200＋同×1.4']], heatsink: [['負荷の減り方（3秒ごと）', '−2', '−4', '−5', '−6']], replicator: [['分身の数', '使わない', '2枚', '3枚', '4枚']], hammermill: [['シールドバッシュに付くスロウ', 'なし', '約12%', '約19%', '約25%']], 'barrage turbine': [['乱れ撃ちの本数', '0', '3', '4', '5']], 'mana converter': [['使うMPの目安', '使わない', 'MP 40%未満', 'MP 60%未満', 'MP 65%未満']], eraser: [['消す状態異常の数', '使わない', '1つ', '2つ', '3つ']] };
for (const [k, r] of Object.entries(HAND)) if (!out[k]) out[k] = { r, x: 1 };
// 点検で直した物（2026-12-25。FF11用語辞典 12225・23698・5329、マナチャネラーは FFXIclopedia）：レプリケーターとバラージタービンは改定後の値、マナチャネラーは間隔が長くなる向き、マナコンバーターは69%
if (out.replicator) out.replicator.r = [['分身の数', '使わない', '3枚', '7枚', '10枚']];
if (out['barrage turbine']) Object.assign(out['barrage turbine'], { r: [['乱れ撃ちの本数', '0', '4', '6', '9']], w: ['0', '3', '4', '5'] });
if (out['mana converter']) out['mana converter'].r = [['使うMPの目安', '使わない', 'MP 40%未満', 'MP 60%未満', 'MP 69%未満']];
for (const k of ['mana channeler', 'mana channeler ii']) for (const x of (out[k] || { r: [] }).r) if (/次の魔法までの間隔/.test(x[0])) for (let i = 1; i < x.length; i++) x[i] = x[i].replace('−', '+');
fs.writeFileSync('src/pup_fx.json', JSON.stringify(out, null, 0).replace(/\},"/g, '},\n"'));
console.log('部品', Object.keys(out).length, 'ウィキと一致', same, '違う', diff.length, 'ウィキに表なし', only.length, only.join('、'), '出さない能力', [...drop].join(' ')); console.log(diff.join('\n'));
const miss = [...wk].filter(([k, v]) => v && !out[k]); console.log('ウィキだけに表がある', miss.length); for (const [k, v] of miss) console.log(k, '｜', v.map(r => r.join(',')).join(' / '));
