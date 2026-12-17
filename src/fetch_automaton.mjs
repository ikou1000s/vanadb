// オートマトンの技（フレームごとのウェポンスキルと、アタッチメントで使う技）と、ヘッドごとの魔法
// （LandSandBoat data/pets.yaml・data/mob_skills.yaml・GPLv3）→ data/automaton.json
// 12/16 LandSandBoat が automaton_abilities.sql・automaton_spells.sql・mob_skill_lists の automaton_◯◯ を消して
// data/pets.yaml の「automaton:」に移した（24cbd1f「Move automaton skills to pet data, drop pet tables」）。12/18 の公開が guard で止まった → pets.yaml を読む。
//   weapon_skills:「  string_shredder_automaton: {skill_level: 324, frames: [valoredge]}」（skill_level が無ければ 0）
//   spells:「  cure_v: {skill_level: 207, heads: [soulsoother]}」
// 技の番号・届く距離は mob_skills.yaml（range が無ければ 7）。魔法の番号は Windower の spells.lua の英語名から（fetch.mjs が先に取る）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
const get = async f => { for (let i = 0; ; i++) { try { const r = await fetch(RAW + f); return r.ok ? await r.text() : ''; } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };

const FRAME = { harlequin: 8224, valoredge: 8225, sharpshot: 8226, stormwaker: 8227 };
// ヘッドのビット：automaton_controller.cpp の heads & (1 << (head - 1))。head はヘッドの品番 8193〜8198 の下4ビット（1〜6）
const HEAD = { harlequin: 1, valoredge: 2, sharpshot: 4, stormwaker: 8, soulsoother: 16, spiritreaver: 32 };
// アタッチメントで使う技（前の automaton_abilities.sql のうち、フレームの技・シールドバッシュ・遠隔攻撃を除いた物）
const ATT = ['provoke', 'shock_absorber', 'flashbulb', 'mana_converter', 'eraser', 'reactive_shield', 'economizer', 'replicator', 'heat_capacitor', 'barrage_turbine', 'disruptor', 'regulator'];

const [petsY, skillsY] = await Promise.all([get('data/pets.yaml'), get('data/mob_skills.yaml')]);
const skill = {};
for (const b of skillsY.split(/\n(?=  [A-Za-z0-9_]+:\s*$)/m)) {
  const k = /^  ([A-Za-z0-9_]+):\s*$/m.exec(b); const id = /^    id:\s*(\d+)\b/m.exec(b); if (!k || !id) continue;
  const v = f => (new RegExp('^    ' + f + ':\\s*(-?[\\d.]+|\\w+)\\s*$', 'm').exec(b) || [])[1];
  skill[k[1]] = { id: Number(id[1]), name: v('name') || k[1], range: Number(v('range') ?? 7) };
}
// pets.yaml の「  automaton:」の中の、4字下げの節（weapon_skills・spells）
const auto = (/\n  automaton:\s*\n([\s\S]*?)(?=\n  [a-z_]+:\s*\n|$)/.exec(petsY) || [])[1] || '';
const sect = name => (new RegExp('\\n    ' + name + ':\\s*\\n((?:      .*\\n?|\\s*\\n)*)').exec('\n' + auto) || [])[1] || '';
const entries = txt => [...txt.matchAll(/^      ([a-z0-9_]+):\s*\{(.*)\}\s*(?:#.*)?$/gm)].map(m => ({ key: m[1], body: m[2] }));
const num = (b, f) => Number((new RegExp(f + ':\\s*(\\d+)').exec(b) || [])[1] || 0);
const arr = (b, f) => ((new RegExp(f + ':\\s*\\[([^\\]]*)\\]').exec(b) || [])[1] || '').split(',').map(s => s.trim()).filter(Boolean);

const frames = {}, sk = {}; let bad = 0;
for (const { key, body } of entries(sect('weapon_skills'))) {
  const s = skill[key]; if (!s) { bad++; continue; }
  sk[s.id] = [num(body, 'skill_level'), s.range, s.name];
  for (const f of arr(body, 'frames')) { if (!FRAME[f]) { bad++; continue; } (frames[FRAME[f]] ||= []).push(s.id); }
}
const used = new Set(Object.values(frames).flat());
const att = ATT.map(n => skill[n + '_automaton']).filter(Boolean).map(s => [s.id, s.name]);
// 確かめ：白兵戦フレームにストリングシュレッダー（2743・技能324）、射撃戦フレームにアルキュバリスタ（1942）
const ok = (frames[8225] || []).includes(2743) && (sk[2743] || [])[0] === 324 && (frames[8226] || []).includes(1942) && [...used].every(id => sk[id]);

// 魔法：英語名 → 番号（spells.lua）
const spId = {};
const lua = fs.existsSync(path.join(DATA, 'spells.lua')) ? fs.readFileSync(path.join(DATA, 'spells.lua'), 'utf8') : '';
for (const m of lua.matchAll(/\{id=(\d+),en="([^"]+)"/g)) { const k = m[2].toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); if (!(k in spId)) spId[k] = Number(m[1]); }
const spells = []; let spBad = 0;
for (const { key, body } of entries(sect('spells'))) {
  const id = spId[key]; const h = arr(body, 'heads').reduce((a, x) => a | (HEAD[x] || 0), 0);
  if (!id || !h || arr(body, 'heads').some(x => !HEAD[x])) { spBad++; continue; }
  spells.push([id, num(body, 'skill_level'), h]);
}
// 確かめ：ケアル（1）は5つのヘッド（31）、ケアルV（5）は回復型ヘッドだけ（16）
const spOk = spells.some(([i, , h]) => i === 1 && h === 31) && spells.some(([i, , h]) => i === 5 && h === 16) && spells.length >= 40;
if (ok && !bad && att.length >= 8) fs.writeFileSync(path.join(DATA, 'automaton.json'), JSON.stringify({ source: 'https://github.com/LandSandBoat/server (data/pets.yaml, data/mob_skills.yaml)', license: 'GPL-3.0', frames, skills: sk, attachments: att, spells: spOk && !spBad ? spells : [] }));
console.log('オートマトンの技', used.size, '技', 'アタッチメントの技', att.length, '読めない行', bad, '確かめ', ok ? 'OK' : 'NG', '魔法', spells.length, '読めない行', spBad, '確かめ', spOk ? 'OK' : 'NG');
