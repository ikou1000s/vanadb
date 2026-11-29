// オートマトンの技（フレームごとのウェポンスキルと、アタッチメントで使う技）
// （LandSandBoat sql/mob_skill_lists.sql・sql/mob_skills.sql・sql/automaton_abilities.sql・GPLv3）→ data/automaton.json
// フレームごとの技は mob_skill_lists の Automaton_◯◯（コメントで消された行は使わない）。
// 使えるようになる技能は mob_skills の mob_skill_param（src/map/ai/controllers/automaton_controller.cpp で
// 射撃戦フレームは射撃スキル、ほかは格闘スキルと比べる）。届く距離は mob_skill_distance。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
const get = async f => { for (let i = 0; ; i++) { try { const r = await fetch(RAW + f); return r.ok ? await r.text() : ''; } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };

// フレームの名前 → フレームの品番
const FRAME = { Harlequin: 8224, Valoredge: 8225, Sharpshot: 8226, Stormwaker: 8227 };

const [lists, skills, abil] = await Promise.all([get('sql/mob_skill_lists.sql'), get('sql/mob_skills.sql'), get('sql/automaton_abilities.sql')]);
const frames = {}; let bad = 0;
for (const m of lists.matchAll(/^INSERT INTO `mob_skill_lists` VALUES \('Automaton_(\w+)',\d+,(\d+)\);/gm)) {
  const f = FRAME[m[1]]; if (!f) { bad++; continue; }
  (frames[f] ||= []).push(Number(m[2]));
}
const used = new Set(Object.values(frames).flat());
const sk = {};
for (const m of skills.matchAll(/^INSERT INTO `mob_skills` VALUES \((\d+),\d+,'(\w+)',\d+,[\d.]+,([\d.]+),\d+,\d+,\d+,\d+,(-?\d+),/gm)) {
  const id = Number(m[1]); if (!used.has(id)) continue;
  sk[id] = [Number(m[4]), Number(m[3]), m[2]];
}
// アタッチメントで使う技（フレームの技でない物）
const att = [];
for (const m of abil.matchAll(/^INSERT INTO `automaton_abilities` VALUES \((\d+),'(\w+)',(\d+),(\d+)\);/gm)) {
  const id = Number(m[1]); if (used.has(id) || m[2] === 'shield_bash' || m[2] === 'ranged_attack') continue;
  att.push([id, m[2]]);
}
// 確かめ：白兵戦フレームにストリングシュレッダー（2743・技能324）、射撃戦フレームにアルキュバリスタ（1942）
const ok = (frames[8225] || []).includes(2743) && (sk[2743] || [])[0] === 324 && (frames[8226] || []).includes(1942) && [...used].every(id => sk[id]);
// ヘッドごとの魔法（sql/automaton_spells.sql：魔法・必要なオートマトン魔法スキル・使えるヘッドのビット）
// ビットは automaton_controller.cpp の heads & (1 << (head - 1))。head はヘッドの品番 8193〜8198 の下4ビット（1〜6）
const spTxt = await get('sql/automaton_spells.sql');
const spells = []; let spBad = 0;
for (const line of spTxt.split('\n').filter(l => l.startsWith('INSERT INTO `automaton_spells`'))) {
  const m = line.match(/^INSERT INTO `automaton_spells` VALUES \((\d+),(\d+),(\d+),\d+,\d+,\d+\);/);
  if (!m || !Number(m[3])) { spBad++; continue; }
  spells.push([Number(m[1]), Number(m[2]), Number(m[3])]);
}
// 確かめ：ケアル（1）は5つのヘッド（31）、ケアルV（5）は回復型ヘッドだけ（16）
const spOk = spells.some(([i, , h]) => i === 1 && h === 31) && spells.some(([i, , h]) => i === 5 && h === 16) && spells.length >= 40;
if (ok && !bad && att.length >= 8) fs.writeFileSync(path.join(DATA, 'automaton.json'), JSON.stringify({ source: 'https://github.com/LandSandBoat/server (sql/mob_skill_lists.sql, sql/mob_skills.sql, sql/automaton_abilities.sql, sql/automaton_spells.sql)', license: 'GPL-3.0', frames, skills: sk, attachments: att, spells: spOk && !spBad ? spells : [] }));
console.log('オートマトンの技', used.size, '技', 'アタッチメントの技', att.length, '読めない行', bad, '確かめ', ok ? 'OK' : 'NG', '魔法', spells.length, '読めない行', spBad, '確かめ', spOk ? 'OK' : 'NG');
