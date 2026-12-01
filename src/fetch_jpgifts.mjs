// ジョブポイントのギフト（そのジョブで使ったJPの合計で貰える効果）
// （LandSandBoat data/job_points.yaml・GPLv3。11月までは sql/job_point_gifts.sql）→ data/jpgifts.json
// 1件＝ジョブ番号・使ったJPの合計・見出し（説明の文を小文字にした物）・値
// 効果の番号はジョブによって意味が違う物がある（990・991 など）ので、説明の文を見出しに使う
// LSB は届いた段を全部足す（src/map/job_points.cpp の RefreshGiftMods。Lv99の時だけ）が、
// 足すとキャパシティポイント+320%などになり本体と合うか分からないので、ページは段ごとの値だけ出す
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
const get = async f => { for (let i = 0; ; i++) { try { const r = await fetch(RAW + f); return r.ok ? await r.text() : ''; } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };

export const giftKey = d => d.replace(/^[A-Z]{3}_/, '').replace(/^Superior \d+$/, 'Superior').replace(/"/g, '').replace(/\.$/, '').trim().toLowerCase();

// 2026-12 に元が sql/job_point_gifts.sql から data/job_points.yaml（ジョブ → gifts → 使ったJP → mods: 効果名: 値 # 説明）に移った（12/1 常駐：本番で0件になっていたのを直した）
// 説明の文は前の SQL と言い回しが違う所があり、攻撃・飛攻などは同じ説明になったので、その5つは効果名から前の見出しにする
const JOBS = ['war', 'mnk', 'whm', 'blm', 'rdm', 'thf', 'pld', 'drk', 'bst', 'brd', 'rng', 'sam', 'nin', 'drg', 'smn', 'blu', 'cor', 'pup', 'dnc', 'sch', 'geo', 'run'];
const MOD = { att: 'attack bonus', ratt: 'ranged attack bonus', acc: 'accuracy bonus', racc: 'ranged accuracy bonus', one_hour_recast: '1 hour delay' };
const src = await get('data/job_points.yaml');
const list = []; let bad = 0, job = 0, jp = 0, inGifts = false;
for (const line of src.split(/\r?\n/)) {
  let m;
  if ((m = /^  ([a-z]{3}):\s*$/.exec(line))) { job = JOBS.indexOf(m[1]) + 1; inGifts = false; if (!job) bad++; continue; }
  if (/^    gifts:\s*$/.test(line)) { inGifts = true; continue; }
  if (/^    \S/.test(line)) { inGifts = false; continue; }
  if (!inGifts) continue;
  if ((m = /^      (\d+):\s*$/.exec(line))) { jp = Number(m[1]); continue; }
  if ((m = /^          (\w+):\s*(-?\d+)\s*#\s*(.+?)\s*$/.exec(line))) {
    if (job < 1 || jp < 1 || jp > 2100) { bad++; continue; }
    list.push([job, jp, MOD[m[1]] || giftKey(m[3]), Number(m[2])]);
  }
}list.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const jobs = new Set(list.map(x => x[0]));
// 確かめ：戦士は5JPで防御+10、2100JPでスペリオル5段目
const ok = list.some(x => x[0] === 1 && x[1] === 5 && x[2] === 'physical defense bonus' && x[3] === 10)
  && list.filter(x => x[0] === 1 && x[2] === 'superior').length === 5;
if (ok && jobs.size === 22 && list.length > 1000 && !bad) fs.writeFileSync(path.join(DATA, 'jpgifts.json'), JSON.stringify({ source: 'https://github.com/LandSandBoat/server (data/job_points.yaml, src/map/job_points.cpp)', license: 'GPL-3.0', cols: ['job', 'jp', 'key', 'value'], list }));
console.log('ジョブポイントのギフト', list.length, '件', jobs.size, 'ジョブ', '読めない行', bad, '確かめ', ok ? 'OK' : 'NG');
