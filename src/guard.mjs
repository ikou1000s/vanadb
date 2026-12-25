// 取り込みの後・組み立ての前の歯止め（2026-12-01 常駐）
// 各取り込みは、元の形が変わって読めない時にデータを書かずに進む。そのまま組み立てると、その節だけ黙って消えたサイトが公開される
// （11/30 の traits・12/1 のジョブポイントのギフトで実際に起きた）。
// LandSandBoat（元の形が変わったらコードを直す必要がある物）が欠けたら、ここで止めて公開しない＝前の日のサイトがそのまま残り、
// GitHub の作成記録が失敗になって気づける。外のウィキ（錬成）は一時的な失敗が多いので、警告だけにして止めない。
import fs from 'node:fs';
import path from 'node:path';
import { counts } from './guard_count.mjs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');

// [ファイル, 何のデータか, 止めるか]
const NEED = [
  ['items.lua', 'アイテム（Windower）', true],
  ['lsb.json', '売値・釣り・特性など（LSB）', true],
  ['mobs.json', 'ドロップ・ぬすむ（LSB）', true],
  ['quests.json', 'クエスト', true],
  ['synth.json', '合成', true],
  ['desynth.json', '合成分解', true],
  ['aug.json', 'オーグメント（LSB）', true],
  ['shops.json', 'お店（LSB）', true],
  ['helm.json', '採集（LSB）', true],
  ['treasure.json', '宝箱（LSB）', true],
  ['weather.json', '天候（LSB）', true],
  ['garden.json', '栽培（LSB）', true],
  ['guildpoints.json', 'ギルドポイント（LSB）', true],
  ['furnishing.json', '調度品（LSB）', true],
  ['puppet.json', 'オートマトンの部品（LSB）', true],
  ['automaton.json', 'オートマトンの技（LSB）', true],
  ['jpgifts.json', 'ジョブポイントのギフト（LSB）', true],
  ['despoil.json', 'ぶんどるの効果（LSB）', true],
  ['synergy.json', '錬成（FFXIclopedia）', false],
];

// lsb.json の中の節（取り込みの中で try で飛ばされる物）。12/12 に技の組が YAML に移って「モンスターの技の系統」「系統ごとの耐性」が黙って消えかけた（12/13）
const LSB_KEYS = [['mabFam', 'モンスターの技の系統（LSB）', 500], ['famRes', '系統ごとの耐性（LSB）', 150]];
const lsbMiss = [];
try { const o = JSON.parse(fs.readFileSync(path.join(DATA, 'lsb.json'), 'utf8')); for (const [k, what, min] of LSB_KEYS) if (Object.keys(o[k] || {}).length < min) lsbMiss.push([`lsb.json の ${k}`, what, true]); } catch {}
try { const o = JSON.parse(fs.readFileSync(path.join(DATA, 'mobs.json'), 'utf8')); if (Object.keys(o.fams || {}).length < 120 || Object.values(o.nmInfo || {}).filter(x => x.lv).length < 2000) lsbMiss.push(['mobs.json の fams・レベル', 'ふつうの敵とNMのレベル（LSB）', true]); } catch {}
// mobs.json の中の NMの中身（nmInfo。12/15 足した。元の data/mob_skill_lists.yaml などが読めないと空になる）
try { const o = JSON.parse(fs.readFileSync(path.join(DATA, 'mobs.json'), 'utf8')); if (Object.keys(o.nmInfo || {}).length < 2000) lsbMiss.push(['mobs.json の nmInfo', 'NMの中身（レベル・湧き方・技）（LSB）', true]); } catch (e) { /* mobs.json が無い時は下の NEED で止まる */ }
// 全部の節の数を基準（src/guard_base.json）と比べ、6割を切ったら止める（2026-12-25）。取れなかったファイルを空文字で読み進める取り込みがあり、節の一部だけ消えても「データはある」と数えていた
try { const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'guard_base.json'), 'utf8')), now = counts(DATA); for (const [f, ks] of Object.entries(base)) for (const [k, n] of Object.entries(ks)) { const m = (now[f] || {})[k] || 0; if (now[f] && m < n * 0.6) lsbMiss.push([`${f} の ${k}`, `${k}（いつもの ${n} に対して ${m}）`, true]); } } catch (e) { console.log('::warning::歯止めの基準が読めない：' + e.message); }
const miss = NEED.filter(([f]) => !fs.existsSync(path.join(DATA, f)) || fs.statSync(path.join(DATA, f)).size < 100).concat(lsbMiss);
for (const [f, what, stop] of miss) console.log(`${stop ? '::error::' : '::warning::'}取り込めなかったデータ：${what}（data/${f}）`);
const stops = miss.filter(x => x[2]);
if (stops.length) {
  console.log(`止めた：${stops.length}件のデータが欠けている＝公開すると節が消えるので、前の日のサイトのまま残す。上の取り込みの記録（「◯◯の取り込みに失敗」「確かめNG」）を見て、元の置き場・形の変化に合わせて直す。`);
  process.exit(1);
}
console.log(`歯止め：データ ${NEED.length - miss.length}/${NEED.length} 件そろった${miss.length ? '（警告のみ：' + miss.map(x => x[1]).join('・') + '）' : ''}`);
