// Windower Resources から最新のデータを取ってくる（週1で実行）
// 使い方: node src/fetch.mjs
import { failed, missing } from './net.mjs'; // 429 の時に待って取り直す
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// GitHub の API は鍵なしだと1時間60回まで。Actions では GITHUB_TOKEN を付けて回数制限に当たらないように
const GH = { 'User-Agent': 'ff11-db', ...(process.env.GITHUB_TOKEN ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN } : {}) };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const FILES = ['items', 'item_descriptions', 'jobs', 'slots', 'skills', 'key_items', 'spells', 'weapon_skills', 'job_abilities', 'zones', 'titles', 'mounts', 'merit_points', 'job_points', 'job_traits', 'monster_abilities', 'buffs', 'monstrosity', 'monster_skills', 'emotes'];
const RAW = 'https://raw.githubusercontent.com/Windower/Resources/master/resources_data/';

fs.mkdirSync(DATA, { recursive: true });
for (const f of FILES) {
  const r = await fetch(RAW + f + '.lua');
  if (!r.ok) throw new Error(`${f}.lua を取れない: ${r.status}`);
  const t = await r.text();
  if (t.length < 500) throw new Error(`${f}.lua が短すぎる`);
  fs.writeFileSync(path.join(DATA, f + '.lua'), t);
}
// いつのバージョンアップまで入っているか（最後の更新の日付と内容）
// api.github.com は接続待ちで切れることがあるので、3回まで待って取り直す（2026-11-28）
let c;
for (let i = 0; ; i++) { try { c = await fetch('https://api.github.com/repos/Windower/Resources/commits?per_page=100', { headers: GH }).then(r => r.json()); break; } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 3000 * (i + 1))); } }
const last = c[0].commit;
// 「November 10, 2026 FFXI Update」の形の物＝バージョンアップの取り込み
const vu = c.map(x => x.commit.message.split('\n')[0]).map(m => /^([A-Z][a-z]+) (\d{1,2}), (\d{4}) FFXI Update/.exec(m)).find(Boolean);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const jst = d => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
const asof = {
  date: jst(new Date(last.author.date)),
  note: vu ? `${vu[3]}/${MONTHS.indexOf(vu[1]) + 1}/${vu[2]} のバージョンアップまで` : '最新のバージョンアップ',
  fetched: jst(new Date()),
};
// 直近12回（約1年）のバージョンアップで増えたアイテム：取り込みの前後の items.lua を比べる（最新の回は今の items.lua と比べる）
const idsOf = t => new Set([...t.matchAll(/^\s*\[(\d+)\] = /gm)].map(m => Number(m[1])));
const itemsAt = sha => fetch(`https://raw.githubusercontent.com/Windower/Resources/${sha}/resources_data/items.lua`).then(r => (r.ok ? r.text() : ''));
const updates = [];
const vus = c.filter(x => /^[A-Z][a-z]+ \d{1,2}, \d{4} FFXI Update/.test(x.commit.message)).slice(0, 12);
let after = idsOf(fs.readFileSync(path.join(DATA, 'items.lua'), 'utf8'));
for (const v of vus) {
  const m = /^([A-Z][a-z]+) (\d{1,2}), (\d{4})/.exec(v.commit.message);
  const before = idsOf(await itemsAt(v.parents[0].sha));
  if (before.size < 1000) break;
  updates.push({ label: `${m[3]}/${MONTHS.indexOf(m[1]) + 1}/${m[2]}`, ids: [...after].filter(id => !before.has(id)) });
  after = before;
}
fs.writeFileSync(path.join(DATA, 'updates.json'), JSON.stringify(updates));
asof.updates = updates.map(u => `${u.label}:${u.ids.length}`).join(' ');
// 合成のレシピ（LandSandBoat・GPLv3 の synth_recipes。入手方法の参考）
const SKILL_JA = ['木工', '鍛冶', '彫金', '裁縫', '革細工', '骨細工', '錬金術', '調理'];
const sql = await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/sql/synth_recipes.sql').then(r => (r.ok ? r.text() : ''));
const synth = [], desynth = []; // q＝できる数（NQ・HQ1・HQ2・HQ3）、ki＝要るだいじなもの（合成の特殊技法）。分解は別のファイルへ
for (const m of sql.matchAll(/INSERT INTO `synth_recipes` VALUES \((.*)\);/g)) {
  const v = m[1].split(',');
  const sk = {}; SKILL_JA.forEach((ja, i) => { const n = Number(v[3 + i]); if (n) sk[ja] = n; });
  const ings = new Map(); for (let i = 13; i <= 20; i++) { const id = Number(v[i]); if (id) ings.set(id, (ings.get(id) || 0) + 1); }
  (Number(v[1]) ? desynth : synth).push({ skills: sk, crystal: Number(v[11]), ings: [...ings], result: Number(v[21]), hq: [Number(v[22]), Number(v[23]), Number(v[24])], q: [25, 26, 27, 28].map(i => Number(v[i])), ...(Number(v[2]) ? { ki: Number(v[2]) } : {}) });
}
if (synth.length > 1000) fs.writeFileSync(path.join(DATA, 'synth.json'), JSON.stringify(synth));
if (desynth.length > 100) fs.writeFileSync(path.join(DATA, 'desynth.json'), JSON.stringify(desynth));
asof.synth = synth.length;
fs.writeFileSync(path.join(DATA, 'asof.json'), JSON.stringify(asof, null, 1));
console.log('取り込み完了', asof);

// クエスト・ミッションの一覧（Journal-FFXI-JP・GPL-3.0）
await import('./fetch_quests.mjs');

// 売値・Rare/Ex・釣り（LandSandBoat・GPLv3）
await import('./fetch_lsb.mjs');
// 錬成のレシピ（失敗しても止めない）
try { await import('./fetch_synergy.mjs'); } catch (e) { console.log('::warning::錬成の取り込みに失敗＝控えを使う', e.message); fs.copyFileSync(path.join(ROOT, 'src', 'synergy_base.json'), path.join(DATA, 'synergy.json')); }
await import('./fetch_aug.mjs');
// お店で買える物（失敗しても止めない）
try { await import('./fetch_shops.mjs'); } catch (e) { console.log('お店の取り込みに失敗', e.message); }
// HELM（収穫・発掘・伐採・採掘）で取れる物（失敗しても止めない）
try { await import('./fetch_helm.mjs'); } catch (e) { console.log('HELMの取り込みに失敗', e.message); }
// 宝箱のあるエリア・カギ・中身（失敗しても止めない。歯止めが見る）
try { await import('./fetch_treasure.mjs'); } catch (e) { console.log('宝箱の取り込みに失敗', e.message); }
// エリアの天候の出やすさ（失敗しても止めない）
try { await import('./fetch_weather.mjs'); } catch (e) { console.log('天候の取り込みに失敗', e.message); }
// 栽培（植木鉢）で取れる物（失敗しても止めない）
try { await import('./fetch_garden.mjs'); } catch (e) { console.log('栽培の取り込みに失敗', e.message); }
// ギルドポイント（ギルドに納品して貰える点数。失敗しても止めない）
try { await import('./fetch_guildpoints.mjs'); } catch (e) { console.log('ギルドポイントの取り込みに失敗', e.message); }
// 調度品の属性・ストレージ・モグハンス（失敗しても止めない）
try { await import('./fetch_furnishing.mjs'); } catch (e) { console.log('調度品の取り込みに失敗', e.message); }
// オートマトンのヘッド・フレーム・アタッチメントの属性の容量（失敗しても止めない）
try { await import('./fetch_puppet.mjs'); } catch (e) { console.log('オートマトンの部品の取り込みに失敗', e.message); }
// オートマトンの技（フレームごとの技・アタッチメントの技。失敗しても止めない）
try { await import('./fetch_automaton.mjs'); } catch (e) { console.log('オートマトンの技の取り込みに失敗', e.message); }
// ジョブポイントのギフト（使ったJPの合計で貰える効果。失敗しても止めない）
try { await import('./fetch_jpgifts.mjs'); } catch (e) { console.log('ジョブポイントのギフトの取り込みに失敗', e.message); }
// ぶんどるで盗んだ時に敵に付く弱体（失敗しても止めない）
try { await import('./fetch_despoil.mjs'); } catch (e) { console.log('ぶんどるの効果の取り込みに失敗', e.message); }

// ドロップ・ぬすむ（LandSandBoat・GPLv3）
await import('./fetch_mobs.mjs');

// 取得元に最後まで断られたファイルがあれば、ここで止める（公開しない＝前の日のサイトのまま）。取り込みの中で「失敗しても止めない」と流した分も、ここで拾う（2026-12-25）
if (missing.length) console.log(`置き場に無かったファイル ${missing.length}件（元の置き場が変わった疑いがあれば直す）：${[...new Set(missing)].slice(0, 40).join(' ／ ')}`);
if (failed.length) { console.log(`::error::取得元に断られて読めなかったファイル ${failed.length}件＝空のまま公開しないように止めた。時間をおいて作り直す：${[...new Set(failed)].slice(0, 20).join(' ／ ')}`); process.exit(1); }
