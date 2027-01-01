// LandSandBoat（GPLv3）の表から：NPCへの売値・Rare/Ex/競売の印、釣り（魚・場所・エサ・竿）→ data/lsb.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/sql/';
// 通信が一時的に切れる（ECONNRESET）ことがあるので、3回まで待って取り直す（2026-11-28）
const retry = async g => { for (let i = 0; ; i++) { try { return await g(); } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };
// 2026-12-27 に LandSandBoat がモンスターとNPCのSQLの表を消した（1acf88c9「Drop the mob and NPC tables」）。使っていた2つは、消える直前の版（1ab73d1）に固定して読む（2026-12-28）
// 固定した後に増えた分：ふつうの敵の技の組は、data/zones/*/mobs.yaml から fetch_mobs.mjs が拾い、family.mjs が技の系統に足す
// 2026-12-31 に品物の表（item_basic など）も消えて data/items.yaml に移った（0da2bd0・ced2672）。同じように、消える直前の版（55e6676）に固定して読む（2027-01-01）。fetch_mobs・fetch_furnishing・fetch_puppet も同じ版
const M = '1ab73d14874e89c0573639bae2693ca9929ed0ea', I = '55e667649a9e7155bb7eb21b689066db4f236df3';
const LAST = { mob_pools: M, mob_resistances: M, item_basic: I, item_equipment: I, item_weapon: I, item_latents: I };
const get = async f => { const r = await retry(() => fetch((LAST[f] ? RAW.replace('/base/', `/${LAST[f]}/`) : RAW) + f + '.sql')); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.text(); };
// INSERT INTO `t` VALUES (...); の行を配列に（'…' と数値と @記号の式）
const rows = t => [...t.matchAll(/^INSERT INTO `\w+` VALUES \((.*)\);/gm)].map(m => {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < m[1].length; i++) {
    const c = m[1][i];
    if (q) { if (c === '\\') { cur += m[1][++i]; } else if (c === "'") q = false; else cur += c; }
    else if (c === "'") q = true;
    else if (c === ',') { out.push(cur.trim()); cur = ''; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
});

const out = { sell: {}, flags: {}, ah: {}, fish: [], rods: [] };
// 競売の分類のうち、合成の素材の分だけ（合成素材の一覧を職人ごとに分ける・2026-12-31）
const AH = { WOODWORKING: 'wood', SMITHING: 'smith', GOLDSMITHING: 'gold', CLOTHCRAFT: 'cloth', LEATHERCRAFT: 'leather', BONECRAFT: 'bone', ALCHEMY: 'alchemy', INGREDIENTS: 'cook', CURSED_ITEMS: 'cursed' };
for (const r of rows(await get('item_basic'))) {
  const id = Number(r[0]); const fl = r[7] || ''; const sell = Number(r[9]);
  if (sell > 0) out.sell[id] = sell;
  const ah = AH[(r[8] || '').replace('@', '')]; if (ah) out.ah[id] = ah;
  const f = (fl.includes('FLAG_RARE') ? 'R' : '') + (fl.includes('FLAG_EX') ? 'E' : '') + (fl.includes('FLAG_NOAUCTION') ? 'N' : '');
  if (f) out.flags[id] = f;
}
// 釣り
const fishRows = rows(await get('fishing_fish'));
const groups = new Map(); for (const [g, fish, rar] of rows(await get('fishing_group'))) { if (!groups.has(g)) groups.set(g, []); groups.get(g).push([Number(fish), Number(rar)]); }
const areaName = new Map(); for (const r of rows(await get('fishing_area'))) areaName.set(`${r[0]}:${r[1]}`, (r[2] || '').replace(/_/g, ' '));
const where = new Map();
for (const [z, a, g] of rows(await get('fishing_catch'))) for (const [fish] of groups.get(g) || []) {
  if (!where.has(fish)) where.set(fish, []);
  where.get(fish).push([Number(z), areaName.get(`${z}:${a}`) || '']);
}
const baits = new Map(); for (const [b, fish, p] of rows(await get('fishing_bait_affinity'))) { if (!baits.has(Number(fish))) baits.set(Number(fish), []); baits.get(Number(fish)).push([Number(b), Number(p)]); }
for (const r of fishRows) {
  const id = Number(r[0]);
  out.fish.push({ id, skill: Number(r[2]), size: Number(r[9]), water: Number(r[10]), where: where.get(id) || [], baits: (baits.get(id) || []).sort((a, b) => b[1] - a[1]) });
}
for (const r of rows(await get('fishing_rod'))) out.rods.push({ id: Number(r[0]), min: Number(r[5]), max: Number(r[6]) });
// 青魔法：セットポイント・特性の種類・連携属性（番号：1貫通 2収縮 3溶解 4切断 5振動 6炸裂 7硬化 8衝撃 9重力 10湾曲 11核熱 12分解 13光 14闇）
// 青魔法をセットすると上がる能力：魔法ID → [[modid, 値]]。modid 2 HP 5 MP 8 STR 9 DEX 10 VIT 11 AGI 12 INT 13 MND 14 CHR
// 2026-12-19 LSB が sql/blue_spell_list・blue_spell_mods・blue_traits を消し、data/spells.yaml の各魔法の blue_magic（set_points・trait・mods・skillchain）へ移した
// （8f032fd「Load blue magic from YAML, drop SQL tables」。12/22 の作成が404で止まった）。特性の種類（cat）は data/traits.yaml の特性の id をそのまま使う。
// 移した日に、旧SQLから作った160件と突き合わせ：特性28種の番号はすべて一致、違いはLSB側の直し14件（能力1・連携2・ポイント5ほか）、新しく載った魔法29件（ID 700〜）。
out.blue = {}; out.blueMods = {}; out.blueTraits = {}; // blueTraits：特性の種類 → [[1段に要るポイント, 特性ID]]
{
  const yaml = async f => retry(async () => { const r = await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/' + f); if (!r.ok) throw new Error(f + ': ' + r.status); return r.text(); });
  const SC = { transfixion: 1, compression: 2, liquefaction: 3, scission: 4, reverberation: 5, detonation: 6, induration: 7, impaction: 8, gravitation: 9, distortion: 10, fusion: 11, fragmentation: 12, light: 13, darkness: 14 };
  const MOD = { hp: 2, mp: 5, str: 8, dex: 9, vit: 10, agi: 11, int: 12, mnd: 13, chr: 14 };
  const traitId = {}; { let n = null; for (const l of (await yaml('traits.yaml')).split(/\r?\n/)) { let m; if ((m = l.match(/^  ([a-z0-9_]+):\s*$/))) n = m[1]; else if (n && (m = l.match(/^    id:\s*(\d+)/))) { traitId[n] = Number(m[1]); n = null; } } }
  let cur = null, inBlue = false;
  for (const l of (await yaml('spells.yaml')).split(/\r?\n/)) {
    let m;
    if ((m = l.match(/^  ([a-z0-9_]+):\s*$/))) { cur = { name: m[1] }; inBlue = false; continue; }
    if (!cur) continue;
    if ((m = l.match(/^    id:\s+(\d+)/))) { cur.id = Number(m[1]); continue; }
    if (/^    blue_magic:\s*$/.test(l)) { inBlue = true; out.blue[cur.id] = { sp: 0, cat: 0, sc: [] }; continue; }
    if (/^    \S/.test(l)) { inBlue = false; continue; }
    if (!inBlue) continue;
    const b = out.blue[cur.id];
    if ((m = l.match(/^      set_points:\s+(\d+)/))) b.sp = Number(m[1]);
    else if ((m = l.match(/^      trait:\s+([a-z0-9_]+)/))) { const t = traitId[m[1]]; if (!t) throw new Error('spells.yaml の青魔法の知らない特性 ' + m[1]); b.cat = t; out.blueTraits[t] = [[8, t]]; }
    else if ((m = l.match(/^      skillchain:\s+\[(.*)\]/))) b.sc = m[1].split(',').map(s => s.trim()).filter(Boolean).map(s => { if (!SC[s]) throw new Error('spells.yaml の知らない連携属性 ' + s); return SC[s]; });
    else if ((m = l.match(/^      mods:\s+\{(.*)\}/))) for (const kv of m[1].split(',')) { const [k, v] = kv.split(':').map(s => s.trim()); if (!(k in MOD)) throw new Error('spells.yaml の青魔法の知らない能力 ' + k); if (Number(v)) (out.blueMods[cur.id] ||= []).push([MOD[k], Number(v)]); }
  }
  // 歯止め：件数が大きく減った・ポイントが取れていない時は止める（形がまた変わったのを黙って通さない）
  const nb = Object.keys(out.blue).length, nsp = Object.values(out.blue).filter(b => b.sp > 0).length, nt = Object.keys(out.blueTraits).length;
  if (nb < 150 || nsp < nb * 0.9 || nt < 25 || Object.keys(out.blueMods).length < 100) throw new Error(`spells.yaml の青魔法が少ない：魔法 ${nb}・ポイントあり ${nsp}・特性 ${nt}・能力 ${Object.keys(out.blueMods).length}`);
}
// ギルドの納品（ギルド・アイテム・ランク・ポイント・上限・日替わりの型）
out.guild = rows(await get('guild_item_points')).map(r => r.slice(0, 6).map(Number));
// 装備の見た目（モデル番号）：[MId, 部位, ほかに覆う部位]
out.look = {};
for (const r of rows(await get('item_equipment'))) { const mid = Number(r[5]); if (mid > 0) out.look[Number(r[0])] = [mid, Number(r[8]), Number(r[9])]; }
// アビリティ：[ジョブ, 取得Lv, 再使用の秒, 取り方の印]（印：1メリポ 2アストラルフロー中 4メインのみ 8習得 16白のグリモア 32黒のグリモア 64呼び出し 128あやつる 256召喚獣 512オートマトン）
out.abil = {};
// 5つ目は再使用の番号（recastId）。チャージ制のアビリティ（abilities_charges）と結ぶ（2026-11-29）
// 2026-11-22 LSB が sql/abilities.sql と abilities_charges.sql を data/abilities.yaml に移した（d7d74fb「Move abilities to YAML」。12/14 の毎日の作成が404で止まった）。
// abilities: → ジョブ（war…mon・none）→ 名前 → id・level・recast・recast_id・add_type・charges.tiers。前の表と同じ形（[ジョブ, Lv, 再使用の秒, 取り方の印, 再使用の番号]）に直す
const AB_JOB = { none: 0, war: 1, mnk: 2, whm: 3, blm: 4, rdm: 5, thf: 6, pld: 7, drk: 8, bst: 9, brd: 10, rng: 11, sam: 12, nin: 13, drg: 14, smn: 15, blu: 16, cor: 17, pup: 18, dnc: 19, sch: 20, geo: 21, run: 22, mon: 23 };
const AB_ADD = { merit: 1, astral_flow: 2, main_only: 4, learned: 8, light_arts: 16, dark_arts: 32, jug_pet: 64, charm_pet: 128, avatar: 256, automaton: 512 };
const abYaml = await retry(async () => { const r = await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/abilities.yaml'); if (!r.ok) throw new Error('abilities.yaml: ' + r.status); return r.text(); });
const abChTmp = [];
{
  let inAb = false, job = null, cur = null;
  const flush = () => { if (cur && cur.id != null && job != null) { out.abil[cur.id] = [job, cur.level || 0, cur.recast || 0, cur.add || 0, cur.rid || 0]; for (const t of cur.tiers) abChTmp.push([cur.chRid || cur.rid || 0, job, t.level, t.max, t.time, t.merit ? 1 : 0]); } cur = null; };
  for (const l of abYaml.split(/\r?\n/)) {
    let m;
    if (/^\S/.test(l)) { flush(); inAb = /^abilities:\s*$/.test(l); job = null; continue; }
    if (!inAb) continue;
    if ((m = l.match(/^ {2}([a-z_]+):\s*$/))) { flush(); job = m[1] in AB_JOB ? AB_JOB[m[1]] : null; continue; }
    if ((m = l.match(/^ {4}([A-Za-z0-9_]+):\s*$/))) { flush(); cur = { tiers: [] }; continue; }
    if (!cur) continue;
    if ((m = l.match(/^ {6}(id|level|recast|recast_id):\s*(\d+)/))) { cur[m[1] === 'recast_id' ? 'rid' : m[1]] = Number(m[2]); continue; }
    if ((m = l.match(/^ {8}recast_id:\s*(\d+)/))) { cur.chRid = Number(m[1]); continue; } // charges の中の再使用の番号（クイックドロー 195・戦術魔道書 231 は本体と違う番号）
    if ((m = l.match(/^ {6}add_type:\s*\[(.*)\]/))) { cur.add = m[1].split(',').map(x => x.trim()).reduce((v, x) => { if (!(x in AB_ADD)) throw new Error('abilities.yaml の知らない add_type ' + x); return v | AB_ADD[x]; }, 0); continue; }
    if ((m = l.match(/^\s+- \{(.*)\}\s*$/))) { const t = {}; for (const kv of m[1].split(',')) { const [k, v] = kv.split(':').map(x => x.trim()); t[k] = /^\d+$/.test(v) ? Number(v) : v; } if (t.level != null && t.max != null) cur.tiers.push(t); }
  }
  flush();
}
if (Object.keys(out.abil).length < 500) throw new Error('abilities.yaml のアビリティが少ない ' + Object.keys(out.abil).length);
// チャージ制：abch[再使用の番号] = [[ジョブ, 取得Lv, 最大の回数, 1回たまる秒, 短くするメリポの番号], …]（Lvの低い順）
out.abch = {};
for (const [rid, ...c] of abChTmp) (out.abch[rid] ||= []).push(c); // 5つ目（メリポ）は有無だけ（1/0）
for (const k in out.abch) out.abch[k].sort((a, b) => a[1] - b[1]);
// ウェポンスキル：[必要スキル値, 使えるジョブ(ビット), メインのみ, 習得が要る]（data/weapon_skills.yaml）
{
  const JOBS = ['', 'war', 'mnk', 'whm', 'blm', 'rdm', 'thf', 'pld', 'drk', 'bst', 'brd', 'rng', 'sam', 'nin', 'drg', 'smn', 'blu', 'cor', 'pup', 'dnc', 'sch', 'geo', 'run'];
  const r = await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/weapon_skills.yaml'); if (!r.ok) throw new Error('weapon_skills.yaml: ' + r.status);
  out.ws = {}; let cur = null, on = false; const wsKeyId = {}; const wsAoe = new Set();
  for (const l of (await r.text()).split(/\r?\n/)) {
    if (/^weapon_skills:/.test(l)) { on = true; continue; }
    if (!on) continue;
    const k = l.match(/^  ([a-z0-9_]+):\s*$/); if (k) { cur = { lv: 0, jobs: 0, main: 0, un: 0, key: k[1] }; continue; }
    const m = cur && l.match(/^    ([a-z_]+):\s*(.*?)\s*(#.*)?$/); if (!m) continue;
    if (m[1] === 'id') { out.ws[Number(m[2])] = cur; wsKeyId[cur.key] = Number(m[2]); }
    else if (m[1] === 'level') cur.lv = Number(m[2]);
    else if (m[1] === 'jobs') cur.jobs = m[2].replace(/[[\]]/g, '').split(',').map(x => JOBS.indexOf(x.trim())).filter(x => x > 0).reduce((a, j) => a | (1 << j), 0);
    else if (m[1] === 'main_job_only') cur.main = m[2] === 'true' ? 1 : 0;
    else if (m[1] === 'unlock') cur.un = 1;
    else if (m[1] === 'aoe') wsAoe.add(cur.key);
  }
  for (const k of Object.keys(out.ws)) { const w = out.ws[k]; out.ws[k] = [w.lv, w.jobs, w.main, w.un]; }
  // WSの修正項目とTP補正（scripts/actions/weaponskills/<名前>.lua の params。アドゥリン以降の修正の中の値を外の値に重ねる）
  // out.wsStat[id] = { m: [[能力, 下, 上]], f: [fTP×3], c/a/k: [クリティカル/命中/攻撃力×3], d: 効果時間がTPで変わる, h: [回復×3] }
  // 2026-12-03 ボス「TPで変わらないと書いてるが基本全部変わる」で足した：ig 防御無視の割合×3、pr 追加効果の確率%×3、am アフターマス、
  // en 敵対心、dr 吸収量、r 範囲（1＝TPで広がる・2＝範囲攻撃だが広がるかの資料なし）
  // 範囲がTPで広がるのは FF11用語辞典に「TP:攻撃範囲修正」、FFXIclopedia に「radius varies with TP」とある物（2026-12-26 確認。LSBは半径を固定で持つ）
  const RADIUS_TP = new Set(['spinning_attack', 'circle_blade', 'fell_cleave', 'spinning_scythe']);
  const num = s => { s = s.trim(); if (/^-?[\d.]+$/.test(s)) return [Number(s), Number(s)];
    let m = s.match(/^(-?[\d.]+)\s*\+\s*\(?\s*player:getMerit\([^)]*\)\s*\*\s*([\d.]+)\s*\)?$/); if (m) return [Number(m[1]) + Number(m[2]), Number(m[1]) + 5 * Number(m[2])];
    m = s.match(/^\(?\s*player:getMerit\([^)]*\)\s*\*\s*([\d.]+)\s*\)?$/); if (m) return [Number(m[1]), 5 * Number(m[1])];
    return null; };
  const tbl = s => { const m = s.match(/^\{([^}]*)\}/); if (!m) return null; const v = m[1].split(',').map(x => Number(x.trim())).filter(x => !Number.isNaN(x)); return v.length === 3 ? v : null; };
  const parse = text => {
    const p = {};
    for (const m of text.matchAll(/params\.(\w+)\s*=\s*(\{[^}]*\}|.*?)(?=\s+params\.|\s*--|\s*$)/gm)) p[m[1]] = m[2];
    return p;
  };
  const files = Object.keys(wsKeyId);
  const texts = {};
  for (let i = 0; i < files.length; i += 20) await Promise.all(files.slice(i, i + 20).map(async f => {
    const r = await fetch(`https://raw.githubusercontent.com/LandSandBoat/server/base/scripts/actions/weaponskills/${f}.lua`);
    if (r.ok) texts[f] = await r.text();
  }));
  out.wsStat = {};
  for (const [f, text] of Object.entries(texts)) {
    const body = text.replace(/^\s*--.*$/gm, '');
    const a = body.search(/if xi\.settings\.main\.USE_ADOULIN_WEAPON_SKILL_CHANGES then/);
    let outer = body, inner = '';
    if (a >= 0) { const e = body.indexOf('\n    end', a); inner = body.slice(a, e < 0 ? undefined : e); outer = body.slice(0, a) + (e < 0 ? '' : body.slice(e)); }
    const p = { ...parse(outer), ...parse(inner) };
    const st = {};
    const mods = [];
    for (const s of ['str', 'dex', 'vit', 'agi', 'int', 'mnd', 'chr']) { const v = p[s + '_wsc'] && num(p[s + '_wsc']); if (v && v[1] > 0) mods.push([s.toUpperCase(), Math.round(v[0] * 100), Math.round(v[1] * 100)]); }
    if (mods.length) st.m = mods;
    if (p.ftpMod && tbl(p.ftpMod)) st.f = tbl(p.ftpMod);
    if (p.critVaries && tbl(p.critVaries)) st.c = tbl(p.critVaries);
    if (p.accVaries && tbl(p.accVaries)) st.a = tbl(p.accVaries);
    if (p.atkVaries && tbl(p.atkVaries)) st.k = tbl(p.atkVaries);
    if (/(duration|seconds)[^\n]*\btp\b/.test(body)) st.d = 1;
    if (p.ignoredDefense && tbl(p.ignoredDefense)) st.ig = tbl(p.ignoredDefense);
    const pr = body.match(/randomInt\(1,\s*100\)\s*<=\s*tp\s*\/\s*(\d+)/); if (pr) st.pr = [1, 2, 3].map(k => Math.min(100, Math.round(k * 1000 / Number(pr[1]))));
    if (/aftermath\.addStatusEffect\(player,\s*tp/.test(body)) st.am = 1;
    if (/enmityMult[^\n]*\btp\b/.test(body)) st.en = 1;
    if (/\bdrain\b[^\n]*\btp\b|startingAnchor\s*=\s*math\.floor\(tp/.test(body)) st.dr = 1;
    if (wsAoe.has(f)) st.r = RADIUS_TP.has(f) ? 1 : 2;
    const h = (inner.match(/fTP\(tp,\s*(\{[^}]*\})\)/) || outer.match(/fTP\(tp,\s*(\{[^}]*\})\)/) || [])[1];
    if (h && tbl(h)) st.h = tbl(h);
    if (p.multiHitfTP && /true/.test(p.multiHitfTP)) st.mh = 1;
    if (Object.keys(st).length) out.wsStat[wsKeyId[f]] = st;
  }
  console.log('WSの修正・TP', Object.keys(out.wsStat).length, '/', files.length, '（スクリプト', Object.keys(texts).length, '）');
}
// 状態の分け方：buffKind[id] = 1 強化 / 2 弱体（無い物は「そのほか」）。data/status_effects.yaml の flags と名前から
{
  const r = await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/status_effects.yaml'); if (!r.ok) throw new Error('status_effects.yaml: ' + r.status);
  const fx = {}; let cur = null, inFlags = false, on = false;
  for (const l of (await r.text()).split(/\r?\n/)) {
    if (/^status_effects:/.test(l)) { on = true; continue; }
    if (!on) continue;
    let m = l.match(/^  ([a-z0-9_]+):\s*$/); if (m) { cur = { key: m[1], flags: [] }; inFlags = false; continue; }
    if (!cur) continue;
    m = l.match(/^    ([a-z_]+):\s*(.*)$/); if (m) { inFlags = m[1] === 'flags'; if (m[1] === 'id') fx[Number(m[2])] = cur; continue; }
    m = l.match(/^      - ([a-z_]+)/); if (m && inFlags) cur.flags.push(m[1]);
  }
  const BAD = /down|slow|poison|paraly|blind|silence|sleep|charm|terror|stun|petrif|amnesia|bind|weight|gravity|plague|disease|curse|doom|bane|^dia$|^bio$|helix|addle|choke|burn|frost|rasp|shock|drown|^flash$|requiem|elegy|threnody|lullaby|nocturne|inundation|encumbrance|vertigo|muddle|virus|mute|weakness|intimidat|lethargy|bust|daze|^kaustra$|^inhibit_tp$|^doubt$|^taint$|^haunt$|^ullegores_gloom$|^hamanoha$|^dragon_breaker$|^arcane_crest$|^sepulcher$|^debilitation$|^gambit$|^rayke$/;
  const GOOD = /^negate_|^bar|_spikes$|maneuver|_favor$|finishing_move|_arts$|^addendum|^(ignis|gelus|flabra|tellus|sulpor|unda|lux|tenebrae)$|^(sprint|flurry|concentration|perfect_defense|migawari|afterglow|grace|transcendency|scarlet_delirium|building_flourish|commitment|dedication|lasting_emanation|ecliptic_attrition|dematerialize|colure_active|intervene|awaken|serpents_guile|resolved|black_sanctus|animated|emporoxs_gift|moogle_amplifier|fishy_intuition|artisanal_knowledge|prowess|odyllic_subterfuge|quickening|mazurka|bolters_roll|diabolic_eye|flashy_shot|impetus)$|^sublimation|aftermath|boost|_up$|_bonus/;
  out.buffKind = {};
  for (const [id, e] of Object.entries(fx)) {
    const k = e.key, f = e.flags;
    let c = 0;
    if (/^(geo|indi)_/.test(k)) c = BAD.test(k.replace(/^(geo|indi)_/, '')) ? 2 : 1;
    else if (GOOD.test(k)) c = 1;
    else if (BAD.test(k) || f.includes('erasable') || f.includes('waltzable') || f.includes('damage')) c = 2;
    else if (f.includes('dispelable') || f.includes('song') || f.includes('roll') || !f.includes('no_cancel')) c = 1;
    if (c) out.buffKind[id] = c;
  }
  console.log('状態の分け方', Object.keys(out.buffKind).length, '/', Object.keys(fx).length);
}
// ジョブごとのスキルの段位（data/skills.yaml の ranks）：ranks[スキル名][ジョブ番号] = 'A+' など
{
  const JOBS = ['', 'war', 'mnk', 'whm', 'blm', 'rdm', 'thf', 'pld', 'drk', 'bst', 'brd', 'rng', 'sam', 'nin', 'drg', 'smn', 'blu', 'cor', 'pup', 'dnc', 'sch', 'geo', 'run'];
  const r = await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/skills.yaml'); if (!r.ok) throw new Error('skills.yaml: ' + r.status);
  out.ranks = {};
  for (const l of (await r.text()).split(/\r?\n/)) {
    const m = l.match(/^    ([a-z_]+):\s*\{(.*)\}\s*$/); if (!m) continue;
    const o = {};
    for (const p of m[2].split(',')) { const [j, v] = p.split(':').map(x => x.trim()); const id = JOBS.indexOf(j); if (id > 0 && v) o[id] = v.replace('_plus', '+').replace('_minus', '-').toUpperCase(); }
    out.ranks[m[1]] = o;
  }
}
// ジョブ特性：[特性ID, ジョブ, Lv, ランク, メリポの番号]（同じ組は1つに）
{
  // 2026-11-26 に LSB が sql/traits.sql を data/traits.yaml に移した（Migrate traits to YAML）。
  // 特性ごとに id・merit（メリポの名前→ data/merits.yaml の id）・jobs（ジョブ → ランク: Lv か {level: Lv, content: …}）
  const JOBS = ['', 'war', 'mnk', 'whm', 'blm', 'rdm', 'thf', 'pld', 'drk', 'bst', 'brd', 'rng', 'sam', 'nin', 'drg', 'smn', 'blu', 'cor', 'pup', 'dnc', 'sch', 'geo', 'run'];
  const RAWB = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
  const txt = async f => { const r = await retry(() => fetch(RAWB + f)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.text(); };
  const meritId = {}; { let name = null; for (const l of (await txt('data/merits.yaml')).split(/\r?\n/)) { let m; if ((m = l.match(/^\s{8}([a-z0-9_]+):\s*$/))) name = m[1]; else if (name && (m = l.match(/^\s{10}id:\s*(0x[0-9a-fA-F]+|\d+)/))) { meritId[name] = Number(m[1]); name = null; } } }
  const seen = new Set(); out.traits = [];
  let tid = 0, merit = 0, mode = '', job = 0;
  for (const l of (await txt('data/traits.yaml')).split(/\r?\n/)) {
    let m;
    if ((m = l.match(/^  ([a-z0-9_]+):\s*$/))) { tid = 0; merit = 0; mode = ''; job = 0; continue; }
    if ((m = l.match(/^    id:\s*(\d+)/))) { tid = Number(m[1]); continue; }
    if ((m = l.match(/^    merit:\s*([a-z0-9_]+)/))) { merit = meritId[m[1]] || 0; if (!merit) throw new Error('メリポの番号が見つからない ' + m[1]); continue; }
    if ((m = l.match(/^    ([a-z_]+):\s*$/))) { mode = m[1]; continue; }
    if (mode !== 'jobs' || !tid) continue;
    if ((m = l.match(/^      ([a-z]{3}):\s*$/))) { job = JOBS.indexOf(m[1]); continue; }
    if (job > 0 && (m = l.match(/^        (\d+):\s*(?:(\d+)|\{\s*level:\s*(\d+))/))) {
      const rank = Number(m[1]), lv = Number(m[2] || m[3]);
      const k = [tid, job, lv, rank].join(':'); if (seen.has(k)) continue; seen.add(k);
      out.traits.push([tid, job, lv, rank, merit]);
    }
  }
  // トゥルーショット（104）は元の表に無いので足す（FF11用語辞典 20222・FFXIclopedia「True Shot」・2026-12-26）：狩人78・88・98、コルセア85・95
  if (!out.traits.some(t => t[0] === 104)) for (const [j, ...l] of [[11, 78, 88, 98], [17, 85, 95]]) l.forEach((lv, i) => out.traits.push([104, j, lv, i + 1, 0]));
  if (out.traits.length < 300) throw new Error('ジョブ特性が少なすぎる ' + out.traits.length);
}
// フェイスのジョブ：mob_pools の呼び出し用の型（小文字の名前）→ [メイン, サポート]
// 錬成：素材・フュエル（火氷風土雷水光闇）・できる物
out.synergy = rows(await get('synergy_recipes')).map(r => ({ fe: r.slice(7, 15).map(Number), ings: r.slice(15, 23).map(Number).filter(Boolean), result: Number(r[23]), hq: r.slice(24, 27).map(Number) }));
// エリア → 地方（コンクェストの地方。src/map/utils/zoneutils.cpp の GetCurrentRegion と data/enums/zone.yaml）
{
  const yml = await (await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/enums/zone.yaml')).text();
  const idOf = {}; for (const m of yml.matchAll(/^\s+([a-z0-9_]+):\s+(\d+)/gm)) idOf[m[1]] = Number(m[2]);
  const cpp = await (await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/src/map/utils/zoneutils.cpp')).text();
  const a = cpp.indexOf('auto GetCurrentRegion('); const body = cpp.slice(a, cpp.indexOf('\n}\n', a));
  const snake = s => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z])([A-Z][a-z])/g, '$1_$2').replace(/([a-zA-Z])(\d)/g, '$1_$2').toLowerCase();
  out.zoneRegion = {}; let pend = [];
  for (const l of body.split('\n')) {
    const c = /case xi::ZoneId::(\w+):/.exec(l); if (c) { pend.push(c[1]); continue; }
    const r = /return xi::Region::(\w+);/.exec(l); if (r) { for (const z of pend) { const id = idOf[snake(z)] ?? idOf[z.toLowerCase()]; if (id != null) out.zoneRegion[id] = r[1]; } pend = []; }
  }
}
const mobPools = rows(await get('mob_pools'));
// モンスターの技 → 使うモンスターの系統：技の組（mob_skill_lists）→ その組を持つモンスター（mob_pools の speciesid・skill_list_id）→ 系統（data/ecosystems.yaml）
try {
  const r = await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/ecosystems.yaml'); if (!r.ok) throw new Error('ecosystems.yaml: ' + r.status);
  const spFam = {}; out.famName = {}; out.famEco = {};
  let on = false, eco = '', fam = '', famId = 0;
  const ecoText = await r.text();
  for (const l of ecoText.split('\n')) {
    if (/^ecosystems:/.test(l)) { on = true; continue; } if (!on) continue;
    let m;
    if ((m = /^  (\w[\w-]*):\s*$/.exec(l))) eco = m[1];
    else if ((m = /^      (\w[\w-]*):\s*$/.exec(l))) fam = m[1];
    else if ((m = /^        id:\s*(\d+)/.exec(l))) { famId = Number(m[1]); out.famName[famId] = fam; out.famEco[famId] = eco; }
    else if ((m = /^            id:\s*(\d+)/.exec(l))) spFam[Number(m[1])] = famId;
  }
  // 12/8 LandSandBoat が sql/mob_skill_lists.sql を data/mob_skill_lists.yaml に移した（4b8270f）。組の中の技はキー名なので mob_skills.yaml で番号に引く（12/13）
  const yget = async f => { const r = await retry(() => fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/' + f)); if (!r.ok) throw new Error(f + ': ' + r.status); return r.text(); };
  const keyId = {}; for (const b of (await yget('mob_skills.yaml')).split(/\n(?=  [A-Za-z0-9_]+:\s*$)/m)) { const k = /^  ([A-Za-z0-9_]+):\s*$/m.exec(b), id = /^    id:\s*(\d+)\b/m.exec(b); if (k && id) keyId[k[1]] = Number(id[1]); }
  const lists = {}; let listMiss = 0;
  for (const b of (await yget('mob_skill_lists.yaml')).split(/\n(?=  [A-Za-z0-9_]+:\s*$)/m)) {
    const id = /^    id:\s*(\d+)\b/m.exec(b); if (!id) continue;
    for (const m of b.matchAll(/^      - ([A-Za-z0-9_]+)\s*(?:#.*)?$/gm)) { const sid = /^\d+$/.test(m[1]) ? Number(m[1]) : keyId[m[1]]; if (sid) (lists[Number(id[1])] ||= []).push(sid); else listMiss++; }
  }
  console.log('技の組', Object.keys(lists).length, '組', '引けない技', listMiss);
  if (Object.keys(lists).length < 400) throw new Error('mob_skill_lists.yaml の組が少ない ' + Object.keys(lists).length);
  const mf = {};
  for (const x of mobPools) { const f = spFam[Number(x[3])], L = Number(x[24]); if (f == null || !lists[L] || out.famName[f] === 'unclassified') continue; for (const s of lists[L]) (mf[s] ||= new Set()).add(f); }
  out.mabFam = Object.fromEntries(Object.entries(mf).map(([s, set]) => [s, [...set]]));
  console.log('モンスターの技の系統', Object.keys(out.mabFam).length, '件');
  // 系統ごとの耐性：famRes[系統] = [耐性の番号, その値の種の数, 系統の種の数]、mobRes[耐性の番号] = [名前, 31の数]
  // 31の数＝斬・突・格・打・魔法全般のダメージ（1万分率）、火〜闇のダメージ8（使っていない）、火〜闇の耐性ランク8、麻痺・バインド・静寂・スロウ・毒・睡眠（光）・睡眠（闇）・暗闇・スタン・重力の耐性ランク10
  // 2026-12-25：data/ecosystems.yaml の種（species）ごとの resists から読む。前の sql/mob_resistances.sql は更新が止まっていて、スタンと重力が全部0・約80系統が抜けていた
  try {
    const RE = ['fire', 'ice', 'wind', 'earth', 'thunder', 'water', 'light', 'dark'], RS = ['paralyze', 'bind', 'silence', 'slow', 'poison', 'light_sleep', 'dark_sleep', 'blind', 'stun', 'gravity'];
    const idOf = Object.fromEntries(Object.entries(out.famName).map(([i, k]) => [k, i])), cnt = {}; let on2 = false, f2 = '', o = null, blk = '';
    const flush = () => { if (o && o.rank_element && o.rank_status && idOf[f2] && f2 !== 'unclassified') { const p = o.dmg_physical || {}, v = [p.slashing || 0, p.piercing || 0, p.h2h || 0, p.blunt || 0, (o.dmg_magic || {}).all || 0, 0, 0, 0, 0, 0, 0, 0, 0, ...RE.map(e => o.rank_element[e]), ...RS.map(e => o.rank_status[e])], k = v.join(','), c = (cnt[f2] ||= {}); c[k] = (c[k] || 0) + 1; } o = null; blk = ''; };
    for (const l of ecoText.split(/\r?\n/)) { let m; if (/^ecosystems:/.test(l)) { on2 = true; continue; } if (!on2) continue;
      if ((m = /^      (\w[\w-]*):\s*$/.exec(l))) { flush(); f2 = m[1]; } else if ((m = /^          (\w[\w-]*):\s*$/.exec(l))) { flush(); o = {}; }
      else if (o && (m = /^                (\w+):\s*$/.exec(l))) blk = m[1]; else if (o && blk && (m = /^                  (\w+):\s*(-?\d+)/.exec(l))) (o[blk] ||= {})[m[1]] = Number(m[2]); }
    flush();
    out.famRes = {}; out.mobRes = {};
    for (const [f, c] of Object.entries(cnt)) { const [k, n] = Object.entries(c).sort((x, y) => y[1] - x[1])[0]; out.famRes[idOf[f]] = [f, n, Object.values(c).reduce((x, y) => x + y, 0)]; out.mobRes[f] = [f, ...k.split(',').map(Number)]; }
    // 格（h2h）：ecosystems.yaml は省いている系統が多い。前の表（mob_resistances）と斬・突・打が3つとも同じ系統だけ、前の表の格を使う（スケルトン×1.25 など。2026-12-25）
    try { const old = {}; for (const r of rows(await get('mob_resistances'))) { const k = String(r[1]).toLowerCase().replace(/[^a-z0-9]+/g, '_'); if (!(k in old)) old[k] = r.slice(2, 6).map(Number); } out.mobResH2h = 0;
      for (const v of Object.values(out.mobRes)) { const o3 = old[v[0]]; if (!v[3] && o3 && o3[2] && o3[0] === v[1] && o3[1] === v[2] && o3[3] === v[4]) { v[3] = o3[2]; out.mobResH2h++; } } console.log('耐性の格を前の表から補った系統', out.mobResH2h); } catch (e) { console.log('::warning::耐性の格の補いを飛ばした：' + e.message); }
    const bad = Object.values(out.mobRes).filter(v => v.length !== 32 || v.slice(1).some(Number.isNaN)).length;
    console.log('系統ごとの耐性', Object.keys(out.famRes).length, '系統', bad ? `読めない行 ${bad}` : '読めない行 0');
    if (bad) { delete out.famRes; delete out.mobRes; }
  } catch (e) { console.log('耐性の取り込みに失敗（耐性の表は出さない）', e.message); }
} catch (e) { console.log('系統の取り込みに失敗（技の系統は出さない）', e.message); }
// 称号の分け方：ゲームの中で称号を変えるNPC（場所）ごとの組。2か所以上に出る組（HNMの討伐）は hnm
try {
  const y = await (await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/enums/title.yaml')).text();
  const tid = {}; for (const m of y.matchAll(/^  ([a-z0-9_]+):\s+(\d+)/gm)) tid[m[1]] = Number(m[2]);
  const NPC = [['Southern_San_dOria/npcs/Moozo-Koozo', 'sandoria'], ['Port_Bastok/npcs/Styi_Palneh', 'bastok'], ['Windurst_Walls/npcs/Burute-Sorute', 'windurst'],
    ['Lower_Jeuno/npcs/Tuh_Almobankha', 'jeuno'], ['Port_Jeuno/npcs/Zuah_Lepahnyu', 'portjeuno'], ['Kazham/npcs/Eron-Tomaron', 'outpost'], ['Norg/npcs/Quntsu-Nointsu', 'outpost'],
    ['Rabao/npcs/Shupah_Mujuuk', 'outpost'], ['Mhaura/npcs/Willah_Maratahya', 'outpost'], ['Selbina/npcs/Yulon-Polon', 'outpost'],
    ['Tavnazian_Safehold/npcs/Aligi-Kufongi', 'cop'], ['Aht_Urhgan_Whitegate/npcs/Koyol-Futenol', 'toau']];
  const where = {}; // 称号 → 出てくる場所の数
  const first = {};
  for (const [p, key] of NPC) {
    const r = await fetch(`https://raw.githubusercontent.com/LandSandBoat/server/base/scripts/zones/${p}.lua`); if (!r.ok) throw new Error(p + ': ' + r.status);
    for (const m of (await r.text()).matchAll(/xi\.title\.([A-Z0-9_]+)/g)) { const id = tid[m[1].toLowerCase()]; if (id == null) continue; (where[id] ||= new Set()).add(p); if (!(id in first)) first[id] = key; }
  }
  out.titleGroup = {}; for (const id in first) out.titleGroup[id] = where[id].size >= 2 ? 'hnm' : first[id];
  console.log('称号の組', Object.keys(out.titleGroup).length);
  // 変えるNPCに出ない称号：アルタナ・アドゥリン・星唄のクエスト／ミッションの中で付く物を、その組に（2026-11-28）
  try {
    const GH = { 'User-Agent': 'ff11-db', ...(process.env.GITHUB_TOKEN ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN } : {}) };
    // api.github.com は接続待ちで切れることがあるので、3回まで待って取り直す（2026-11-28）
    let tree;
    for (let k = 0; ; k++) { try { tree = await (await fetch('https://api.github.com/repos/LandSandBoat/server/git/trees/base?recursive=1', { headers: GH })).json(); break; } catch (e) { if (k >= 3) throw e; await new Promise(s => setTimeout(s, 3000 * (k + 1))); } }
    const SRC = [['scripts/missions/wotg/', 'wotg'], ['scripts/quests/crystalWar/', 'wotg'], ['scripts/missions/soa/', 'soa'], ['scripts/quests/adoulin/', 'soa'], ['scripts/missions/rov/', 'rov']];
    const files = (tree.tree || []).filter(x => x.type === 'blob' && x.path.endsWith('.lua')).map(x => [x.path, (SRC.find(([p]) => x.path.startsWith(p)) || [])[1]]).filter(x => x[1]);
    if (!files.length) throw new Error('ファイル一覧が取れない');
    const src = {}; let i = 0;
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (i < files.length) {
        const [p, key] = files[i++]; const r = await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/' + p); if (!r.ok) continue;
        for (const m of (await r.text()).matchAll(/xi\.title\.([A-Z0-9_]+)/g)) { const id = tid[m[1].toLowerCase()]; if (id != null && !(id in out.titleGroup) && !(id in src)) src[id] = key; }
      }
    }));
    Object.assign(out.titleGroup, src);
    console.log('称号の組（クエスト・ミッションから）', Object.keys(src).length, '件・', files.length, 'ファイル');
  } catch (e) { console.log('クエスト・ミッションからの称号の組は取れず（名前の型で分ける）', e.message); }
} catch (e) { console.log('称号の組の取り込みに失敗（分けずに出す）', e.message); }
// 獣使いの呼び出しペット（sql/pet_list.sql・2026-11-29）：pets[ペットの番号] = [名前, 最低Lv, 最高Lv, 呼べる秒, 攻撃の種類（1突 2斬 3打 4格）]
// 壺（矢弾の欄に付ける物）は sql/item_weapon.sql の skill 0・subskill＝ペットの番号（scripts/globals/job_utils/beastmaster.lua の getValidJugPetID で確かめた）→ jug[品番] = ペットの番号
try {
  out.pets = {};
  // 12/16 LandSandBoat が sql/pet_list.sql を消して data/pets.yaml（type: jug_pet の組の pets:）に移した（24cbd1f）。12/18 の公開が guard で止まった → YAML を読む。
  // 1件：「      sheep_familiar:」の下に id・name・min_level・max_level（無ければ99）・duration・damage_type。前の pet_list.sql と98件とも一致を確かめた（12/18）
  const pr = await retry(() => fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/pets.yaml')); if (!pr.ok) throw new Error(`pets.yaml: ${pr.status}`);
  const DT = { piercing: 1, slashing: 2, blunt: 3, hand_to_hand: 4, h2h: 4 };
  for (const g of (await pr.text()).split(/\n(?=  [a-z0-9_]+:\s*\n)/)) {
    if (!/^    type:\s*jug_pet\b/m.test(g)) continue;
    for (const b of g.split(/\n(?=      [a-z0-9_]+:\s*\n)/)) {
      const v = f => (new RegExp('^        ' + f + ':\\s*(\\S+)', 'm').exec(b) || [])[1];
      const id = v('id'), t = Number(v('duration') || 0); if (!id || !t) continue;
      out.pets[Number(id)] = [String(v('name')), Number(v('min_level')), Number(v('max_level') ?? 99), t, DT[v('damage_type')] ?? 0];
    }
  }
  out.jug = {};
  for (const r of rows(await get('item_weapon'))) { const it = Number(r[0]), sk = Number(r[2]), sub = Number(r[3]); if (sk === 0 && out.pets[sub]) out.jug[it] = sub; }
  const noJug = Object.keys(out.pets).filter(p => !Object.values(out.jug).includes(Number(p))).length;
  console.log('呼び出しペット', Object.keys(out.pets).length, '壺', Object.keys(out.jug).length, '壺の無いペット', noJug);
  if (!Object.keys(out.jug).length) { delete out.pets; delete out.jug; }
} catch (e) { console.log('呼び出しペットの取り込みに失敗（ペットの表は出さない）', e.message); delete out.pets; delete out.jug; }
// 潜在能力などの効く条件（sql/item_latents.sql・2026-12-01）：latent[品番] = [[条件の番号, [値…]]]。効果の中身はゲームの説明文に任せ、条件だけを持つ（番号の意味は src/latent.mjs）
try {
  const lt = {};
  for (const r of rows(await get('item_latents'))) {
    const it = Number(r[0]), lid = Number(r[3]), p = Number(r[4]);
    const a = (lt[it] ||= []); let e = a.find(x => x[0] === lid); if (!e) a.push((e = [lid, []]));
    if (!e[1].includes(p)) e[1].push(p);
  }
  for (const a of Object.values(lt)) for (const e of a) e[1].sort((x, y) => x - y);
  console.log('潜在能力の条件', Object.keys(lt).length, '品');
  if (Object.keys(lt).length > 300) out.latent = lt;
} catch (e) { console.log('潜在能力の取り込みに失敗（条件は出さない）', e.message); }
// フェイス：data/trusts.yaml（以前は mob_pools にあった。移った後、350件の無関係な行が残って件数の歯止めに掛からず、全員のジョブが「—」になっていた。2026-12-25）
// trustJob[鍵] = [メイン, サポート]（none は 0）・trustUse[鍵] = { sp: [[魔法の鍵, 使い始めるLv]], ws: [技の鍵] }
out.trustJob = {}; out.trustUse = {};
{
  const JN = ['none', 'war', 'mnk', 'whm', 'blm', 'rdm', 'thf', 'pld', 'drk', 'bst', 'brd', 'rng', 'sam', 'nin', 'drg', 'smn', 'blu', 'cor', 'pup', 'dnc', 'sch', 'geo', 'run'];
  const y = await retry(async () => { const r = await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/data/trusts.yaml'); if (!r.ok) throw new Error('trusts.yaml: ' + r.status); return r.text(); });
  let k = null, sec = ''; for (const l of y.split(/\r?\n/)) { let m;
    if ((m = l.match(/^  ([a-z0-9_]+):\s*$/))) { k = m[1]; sec = ''; out.trustUse[k] = { sp: [], ws: [] }; continue; } if (!k) continue;
    if ((m = l.match(/^    ([a-z_]+):/))) { sec = m[1]; continue; }
    if (sec === 'spells' && (m = l.match(/^      ([a-z0-9_]+):\s*\{(?:.*?min_level:\s*(\d+))?/))) out.trustUse[k].sp.push([m[1], Number(m[2] || 1)]);
    else if (sec === 'skills' && (m = l.match(/^      - ([a-z0-9_]+)/))) out.trustUse[k].ws.push(m[1]);
    else if (sec === 'attributes' && (m = l.match(/^      jobs:\s*\[(\w+),\s*(\w+)\]/))) { const a = [JN.indexOf(m[1]), JN.indexOf(m[2])]; if (a[0] < 0 || a[1] < 0) throw new Error('trusts.yaml の知らないジョブ ' + l); out.trustJob[k] = a; } }
  const nj = Object.keys(out.trustJob).length, ns = Object.values(out.trustUse).filter(x => x.sp.length || x.ws.length).length; if (nj < 100 || ns < 80) throw new Error(`trusts.yaml のフェイスが少ない：ジョブ ${nj}・技か魔法 ${ns}`);
}
console.log('アビリティ', Object.keys(out.abil).length, 'WS', Object.keys(out.ws).length);
fs.writeFileSync(path.join(DATA, 'lsb.json'), JSON.stringify(out));
console.log('見た目', Object.keys(out.look).length);
console.log('青魔法', Object.keys(out.blue).length, 'ギルド納品', out.guild.length);
console.log('売値', Object.keys(out.sell).length, '印', Object.keys(out.flags).length, '魚', out.fish.length, '竿', out.rods.length);
