// シーフの「ぶんどる」で盗んだ時に敵に付く弱体
// （LandSandBoat sql/despoil_effects.sql・GPLv3）→ data/despoil.json
// 1行＝品番・状態の番号。効き方はサーバーのコード（scripts/globals/job_utils/thief.lua の useDespoil）で、
// 盗めた品がこの表にあれば、その弱体が敵に付く
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
const get = async f => { for (let i = 0; ; i++) { try { const r = await fetch(RAW + f); return r.ok ? await r.text() : ''; } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };

// 状態の番号 → 日本語（FF11の状態の番号。元のファイルの注記と照らした）
const EFFECT = { 13: 'スロウ', 146: '命中率ダウン', 147: '攻撃力ダウン', 149: '防御力ダウン', 167: '魔法防御力ダウン', 175: '魔法攻撃力ダウン' };
const NOTE = { 13: /Slow/i, 146: /Accuracy Down/i, 147: /Attack Down/i, 149: /Defense Down/i, 167: /Magic Defense Down/i, 175: /Magic Attack Down/i };

const src = await get('sql/despoil_effects.sql');
const list = []; let bad = 0;
for (const m of src.matchAll(/^INSERT INTO `despoil_effects` VALUES \((\d+),(\d+)\);\s*(?:--\s*(.*))?$/gm)) {
  const e = Number(m[2]);
  // 知らない番号・注記と合わない行は入れない
  if (!EFFECT[e] || (m[3] && !NOTE[e].test(m[3]))) { bad++; continue; }
  list.push([Number(m[1]), e, EFFECT[e]]);
}
list.sort((a, b) => a[0] - b[0]);
if (list.length >= 5) fs.writeFileSync(path.join(DATA, 'despoil.json'), JSON.stringify({ source: 'https://github.com/LandSandBoat/server (sql/despoil_effects.sql, scripts/globals/job_utils/thief.lua)', license: 'GPL-3.0', cols: ['item', 'effect', 'ja'], list }));
console.log('ぶんどるの効果', list.length, '品', '読めない行', bad);
