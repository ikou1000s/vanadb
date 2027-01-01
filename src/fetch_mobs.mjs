// ドロップ・ぬすむ（LandSandBoat data/zones/*/mobs.yaml・GPLv3）→ data/mobs.json
// アイテムは item_basic の名前（例 handful_of_pugil_scales）で結ぶ
import { itemNames } from './fetch_itemnames.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// GitHub の API は鍵なしだと1時間60回まで。Actions では GITHUB_TOKEN を付けて回数制限に当たらないように
const GH = { 'User-Agent': 'ff11-db', ...(process.env.GITHUB_TOKEN ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN } : {}) };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
// 通信が一時的に切れる（ECONNRESET）ことがあるので、3回まで待って取り直す（2026-11-28 の自動作成がこれで落ちた）
// 品物のSQLの表は 2026-12-31 に取得元から消えたので、消える直前の版に固定して読む（2027-01-01・くわしくは fetch_lsb.mjs）
const get = async f => { for (let i = 0; ; i++) { try { const r = await fetch((f === 'sql/item_basic.sql' ? RAW.replace('/base/', '/55e667649a9e7155bb7eb21b689066db4f236df3/') : RAW) + f); return r.ok ? await r.text() : ''; } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };

// item_basic の名前 → アイテムID
const basic = await get('sql/item_basic.sql');
const idByKey = new Map();
for (const m of basic.matchAll(/^INSERT INTO `item_basic` VALUES \((\d+),\d+,'((?:[^'\\]|\\.)*)'/gm)) idByKey.set(m[2].toLowerCase(), Number(m[1]));
// 2026-12-31 からドロップの品名は data/items.yaml のキーで書かれる（c47b81d）。item_basic と名前の違う品があるので、items.yaml を重ねる（2027-01-01。重ねないと66品のドロップが消える）
for (const [k, v] of await itemNames()) idByKey.set(k.toLowerCase(), v);

// エリアのフォルダ名 → エリア番号（zone_settings の名前と同じ）
const zoneIdByDir = new Map();
for (const m of (await get('sql/zone_settings.sql')).matchAll(/^INSERT INTO `zone_settings` VALUES \((\d+),'[^']*',\d+,'([^']+)'\)/gm)) zoneIdByDir.set(m[2].toLowerCase().replace(/[^a-z0-9]/g, ''), Number(m[1]));
// フォルダの一覧（api.github.com）も接続待ちで切れることがある（2026-11-28 run 46077948358）ので取り直す
let list = [];
for (let i = 0; i < 4; i++) { try { list = await fetch('https://api.github.com/repos/LandSandBoat/server/contents/data/zones', { headers: GH }).then(r => r.json()); break; } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 3000 * (i + 1))); } }
const zonesDirs = Array.isArray(list) ? list.filter(x => x.type === 'dir').map(x => x.name) : [];
// nms＝エリア番号 → NM（type に notorious）の名前の一覧。roe＝エミネンス・レコードの「Subjugation: ◯◯」（特定のNMを倒す記録）
const out = { drops: {}, steal: {}, nms: {}, roe: [], zones: 0, mobs: 0 };
const push = (map, id, v) => { (map[id] = map[id] || []).push(v); };

// NMの詳しい中身（2026-12-15 ボス「取り敢えず情報を増やしていく」）：nmInfo['エリア番号|名前'] = {
//   lv: [最低, 最高]（spawns の level）, fam: 系統のキー（ecosystems.yaml の family）, job: [メイン, サポ], ag: アクティブ, lk: リンク, td: 見破る（true_detection）,
//   im: [効かない弱体], ti: 倒すともらえる称号のキー, sk: [技の番号]（skills か skill_list）, sp: [魔法の番号]（spells か spell_list のうちレベルの合う物）,
//   how: 'lot'（PHの抽選）| 'scr'（条件・呼び出し）| 'wea'（天候）| 'night'（夜）, ph: [PHの名前], ch: 抽選の%, cd: 次の抽選までの秒, re: 湧き直しの秒 }
// 湧き直しの秒は、抽選でも条件でもないNMで15分以上の物だけ（300秒は型の決まった値なので出さない）
const yget = async f => (await get('data/' + f)) || ''; // 取れない時は空（下の nmOk で nmInfo を空に）
const blocks = t => t.split(/\n(?=  [A-Za-z0-9_'\-]+:\s*$)/m);
const skillId = {}; for (const b of blocks(await yget('mob_skills.yaml'))) { const k = /^  ([A-Za-z0-9_]+):\s*$/m.exec(b), id = /^    id:\s*(\d+)\b/m.exec(b); if (k && id) skillId[k[1]] = Number(id[1]); }
const skillLists = {}; for (const b of blocks(await yget('mob_skill_lists.yaml'))) { const k = /^  ([A-Za-z0-9_]+):\s*$/m.exec(b); if (!k) continue; skillLists[k[1]] = [...b.matchAll(/^      - ([A-Za-z0-9_]+)/gm)].map(m => /^\d+$/.test(m[1]) ? Number(m[1]) : skillId[m[1]]).filter(Boolean); }
const spellId = {}; for (const b of blocks(await yget('spells.yaml'))) { const k = /^  ([A-Za-z0-9_]+):\s*$/m.exec(b), id = /^    id:\s*(\d+)\b/m.exec(b); if (k && id) spellId[k[1]] = Number(id[1]); }
const spellLists = {}; for (const b of blocks(await yget('mob_spell_lists.yaml'))) { const k = /^  ([A-Za-z0-9_]+):\s*$/m.exec(b); if (!k || /^default_/.test(k[1])) continue; spellLists[k[1]] = [...b.matchAll(/^      (?:- )?([a-z0-9_]+)(?::\s*\{([^}]*)\})?\s*(?:#.*)?$/gm)].map(m => { const g = s => Number((new RegExp(s + ':\\s*(\\d+)').exec(m[2] || '') || [])[1] || 0); return [spellId[m[1]], g('min_level'), g('max_level')]; }).filter(x => x[0]); }
// 種（species）→ 系統（family）
const famOfSp = {}; { let fam = '', inSp = false; for (const l of (await yget('ecosystems.yaml')).split('\n')) { let m; if ((m = /^      ([a-z0-9_]+):\s*$/.exec(l))) { fam = m[1]; inSp = false; } else if (/^        species:\s*$/.test(l)) inSp = true; else if (inSp && (m = /^          ([a-z0-9_]+):\s*$/.exec(l))) famOfSp[m[1]] = fam; } }
// 元が読めない時は nmInfo を空にして進む（ドロップは出す）。src/guard.mjs が nmInfo の数を見て止める
const nmOk = Object.keys(skillLists).length >= 400 && Object.keys(spellId).length >= 500 && Object.keys(famOfSp).length >= 300;
if (!nmOk) console.log(`NMの中身の元（技の組${Object.keys(skillLists).length}・魔法${Object.keys(spellId).length}・種${Object.keys(famOfSp).length}）が少ない`);
out.nmInfo = {};
const arr = s => (s || '').replace(/[[\]]/g, '').split(',').map(x => x.trim()).filter(Boolean);
// ふつうの敵（NM・催し・戦闘用のエリアだけの敵を除く）：fams[系統][エリア番号] = [[名前, 最低Lv, 最高Lv, 技の組の名前], …]。famSk＝技の組の名前 → 技の番号（mob/◯◯.html と青魔法のページ用・2026-12-25）
out.fams = {}; out.famSk = {};
// 離れた群に分ける（間が10より空いたら別の群）
const lvGroups = l => l.slice().sort((a, b) => a[0] - b[0]).reduce((g, [lo, hi]) => { const p = g[g.length - 1]; if (p && lo - p[1] <= 10) p[1] = Math.max(p[1], hi); else g.push([lo, hi]); return g; }, []);
function famsOf(tp, zid, allLv, segLv, cnt) {
  const segs = new Map();
  for (const b of blocks(tp)) {
    const k = /^  ([A-Za-z0-9_'\-]+):\s*$/m.exec(b); if (!k || !allLv[k[1]]) continue; const one = re => (re.exec(b) || [])[1];
    if (/^    type:.*(notorious|event|battlefield|fished|pet)/m.test(b)) continue;
    if (/^        type:.*scripted/m.test(b)) continue; // カンパニエ・呼び出し・ペットなど、いつもはいない敵
    const fam = famOfSp[one(/^    species:\s*(\S+)/m)]; if (!fam || fam === 'unclassified') continue;
    const name = (one(/^    display_name:\s*(.+)$/m) || k[1]).trim().replace(/_/g, ' '), sl = one(/^    skill_list:\s*(\S+)/m) || '', l = allLv[k[1]];
    // 性質（5つ目・足し算）：1＝自分から襲う 2＝リンクする 4＝見破る 8＝天候・夜などの時だけ湧く。同じ名前で混ざっている時は 16＝襲わない物もいる（2026-12-25）
    const ag = /^        aggressive:\s*true/m.test(b), be = (ag ? 1 : 16) | (/^        links:\s*true/m.test(b) ? 2 : 0) | (/^\s+true_detection:\s*true/m.test(b) ? 4 : 0) | (/^        type:\s*\[[^\]]*(fog|night|weather|evening|elemental)/m.test(b) ? 8 : 0);
    if (sl && skillLists[sl] && skillLists[sl].length) out.famSk[sl] = skillLists[sl];
    const z = ((out.fams[fam] = out.fams[fam] || {})[zid] = out.fams[fam][zid] || []), h = z.find(x => x[0] === name);
    if (h) { if (l[1]) { h[1] = h[2] ? Math.min(h[1], l[0]) : l[0]; h[2] = Math.max(h[2], l[1]); } h[4] = ((h[4] | be) & ~8) | (h[4] & be & 8); } else z.push([name, l[0], l[1], out.famSk[sl] ? sl : '', be]);
    const o = h || z[z.length - 1]; if (!segs.has(o)) segs.set(o, []); segs.get(o).push(...(segLv[k[1]] || [])); o[5] = 0; o[6] = (o[6] || 0) + (cnt[k[1]] || 0);
  }
  // 同じ名前でも低い群と高い群に離れている時は、6つ目に群ごとの [最低Lv, 最高Lv] を並べる（無ければ0）。7つ目は湧く数。1つの幅にすると「Lv12〜85」のように、いないレベルまで含んで見える（2026-12-27）
  for (const [o, l] of segs) { const g = lvGroups(l); if (g.length > 1) o[5] = g; }
}
function nmInfoOf(my, zid) {
  const [tp, rest = ''] = my.split(/\nspawns:\s*\n/);
  const [sp, slots = ''] = rest.split(/\nslots:\s*\n/);
  const tmpl = {}; // テンプレートのキー → NMの中身
  for (const b of blocks(tp)) {
    const k = /^  ([A-Za-z0-9_'\-]+):\s*$/m.exec(b); if (!k || !/^    type:.*notorious/m.test(b)) continue;
    const one = re => (re.exec(b) || [])[1];
    const o = { name: (one(/^    display_name:\s*(.+)$/m) || k[1]).trim().replace(/_/g, ' ') };
    const spc = one(/^    species:\s*(\S+)/m); if (spc && famOfSp[spc] && famOfSp[spc] !== 'unclassified') o.fam = famOfSp[spc];
    const job = arr(one(/^      jobs:\s*(\[[^\]]*\])/m)); if (job.length) o.job = job;
    if (/^        aggressive:\s*true/m.test(b)) o.ag = 1;
    if (/^        links:\s*true/m.test(b)) o.lk = 1;
    if (/^        true_detection:\s*true/m.test(b)) o.td = 1;
    const im = arr(one(/^        immune_status:\s*(\[[^\]]*\])/m)); if (im.length) o.im = im;
    const ti = one(/^    title:\s*(\S+)/m); if (ti) o.ti = ti;
    const skB = /^    skills:\s*\n((?:      - .*\n?)+)/m.exec(b);
    const sk = skB ? [...skB[1].matchAll(/- ([A-Za-z0-9_]+)/g)].map(m => skillId[m[1]]).filter(Boolean) : skillLists[one(/^    skill_list:\s*(\S+)/m)] || [];
    if (sk.length) o.sk = [...new Set(sk)];
    const spB = /^    spells:\s*\n((?:      - .*\n?)+)/m.exec(b);
    o._sp = spB ? [...spB[1].matchAll(/- ([a-z0-9_]+)/g)].map(m => [spellId[m[1]], 0, 0]).filter(x => x[0]) : [...(spellLists[one(/^    spell_list:\s*(\S+)/m)] || [])]; // 写しを使う（下で空にするので、元の組のままだと同じ組のほかのNMの魔法まで消える。2026-12-25 直し）
    o._spl = !spB;
    const ty = one(/^        type:\s*(\[[^\]]*\])/m) || '';
    o.how = /lottery/.test(ty) ? 'lot' : /weather/.test(ty) ? 'wea' : /at_night/.test(ty) ? 'night' : /scripted/.test(ty) ? 'scr' : '';
    const re = Number(one(/^        respawn:\s*(\d+)/m) || 0); if (re >= 900) o.re = re;
    tmpl[k[1]] = o;
  }
  // 湧く場所ごとのテンプレートとレベル（template と level の間に script・at・region などの行が挟まるので、かたまりごとに読む。2026-12-25 直し：前は挟まる物のレベルを落としていた）
  const spawnT = {}, lv = {};
  const allLv = {}; // ふつうの敵も含めたテンプレートごとのレベル
  const segLv = {}; // 湧く場所ごとのレベルの組（離れた群を分けて出すのに使う・2026-12-27）
  const cnt = {}; // 湧く数（店に売ると高い物の「同じエリアに3体以上」に使う・2026-12-27）
  for (const bl of ('\n' + sp).split(/\n(?=  \d+:\s*(?:\n|$))/)) {
    const id = (/^\s*(\d+):/.exec(bl) || [])[1], t = (/^    template:\s*(\S+)/m.exec(bl) || [])[1]; if (!id || !t) continue;
    spawnT[id] = t; cnt[t] = (cnt[t] || 0) + 1; const l0 = /^    level:\s*\[(\d+),\s*(\d+)\]/m.exec(bl); if (!l0) continue;
    if (+l0[2] <= 1) { allLv[t] = allLv[t] || [0, 0]; continue; } // 「1〜1」は仮の値なので、レベルは出さない（いる事だけ）
    const l = allLv[t] && allLv[t][1] ? allLv[t] : [999, 0]; allLv[t] = [Math.min(l[0], +l0[1]), Math.max(l[1], +l0[2])]; (segLv[t] = segLv[t] || []).push([+l0[1], +l0[2]]); if (tmpl[t]) lv[t] = allLv[t];
  }
  famsOf(tp, zid, allLv, segLv, cnt);
  if (!Object.keys(tmpl).length) return;
  // 抽選（slots の組。NMの行に chance・cooldown、ほかの行がPH）
  const lot = {};
  for (const g of ('\n' + slots).split(/\n  - members:\s*\n/)) {
    const mem = [...g.matchAll(/^      (\d+):\s*\{([^}]*)\}/gm)].map(m => [m[1], m[2]]);
    for (const [id, opt] of mem) {
      const t = spawnT[id]; if (!tmpl[t]) continue;
      const ch = Number((/chance:\s*(\d+)/.exec(opt) || [])[1] || 0); if (!ch) continue;
      const cd = Number((/cooldown:\s*(\d+)/.exec(opt) || [])[1] || 0);
      const l = lot[t] || (lot[t] = { ch, cd, ph: new Set() });
      for (const [i] of mem) if (i !== id && spawnT[i] && !tmpl[spawnT[i]]) l.ph.add(spawnT[i].replace(/_/g, ' '));
    }
  }
  for (const [t, o] of Object.entries(tmpl)) {
    const { name, _sp, _spl, ...v } = o;
    if (lv[t]) v.lv = lv[t];
    if (_spl && !v.lv) _sp.length = 0; // 組（spell_list）の魔法はレベルで変わるので、レベルの分からないNMには出さない
    const lo = (v.lv || [0])[0], hi = (v.lv || [0, 999])[1];
    const spl = [...new Set(_sp.filter(([, a, b]) => (!a || a <= hi) && (!b || b >= lo)).map(([id]) => id))]; if (spl.length) v.sp = spl;
    if (lot[t]) { v.how = 'lot'; v.ch = lot[t].ch; if (lot[t].cd) v.cd = lot[t].cd; if (lot[t].ph.size) v.ph = [...lot[t].ph]; delete v.re; }
    if (v.how === 'scr') delete v.re;
    if (!v.how) delete v.how;
    const key = zid + '|' + name; if (!out.nmInfo[key]) out.nmInfo[key] = v;
  }
}

async function doZone(z) {
  const my = await get(`data/zones/${z}/mobs.yaml`);
  const zid = zoneIdByDir.get(z.toLowerCase().replace(/[^a-z0-9]/g, ''));
  if (!my || zid == null) return;
  out.zones++;
  let mob = null, nm = false, inDrops = false, chance = '';
  for (const line of my.split('\n')) {
    let m;
    if ((m = /^  ([A-Za-z0-9_'\-]+):\s*$/.exec(line))) { mob = m[1].replace(/_/g, ' '); nm = false; inDrops = false; out.mobs++; continue; }
    if (!mob) continue;
    if ((m = /^    display_name:\s*(.+)$/.exec(line))) { mob = m[1].trim().replace(/_/g, ' '); continue; }
    if (/^    type:.*notorious/.test(line)) { nm = true; const l = (out.nms[zid] = out.nms[zid] || []); if (!l.includes(mob)) l.push(mob); continue; }
    if (/^      drops:\s*$/.test(line)) { inDrops = true; continue; }
    if ((m = /^        - chance:\s*(\w+)/.exec(line))) { chance = m[1]; continue; }
    if (inDrops && (m = /^          item:\s*(\S+)/.exec(line))) { const id = idByKey.get(m[1].toLowerCase()); if (id) push(out.drops, id, [mob, zid, chance, nm ? 1 : 0]); continue; }
    if ((m = /^      steal:\s*(\S+)/.exec(line))) { inDrops = false; const id = idByKey.get(m[1].toLowerCase()); if (id) push(out.steal, id, [mob, zid]); continue; }
    if (/^      \w/.test(line) && !/^      drops:/.test(line)) inDrops = false;
  }
  nmInfoOf(my, zid);
}
for (let i = 0; i < zonesDirs.length; i += 12) await Promise.all(zonesDirs.slice(i, i + 12).map(doZone));
// 同じ（モンスター・エリア）の重複をまとめる
for (const k of Object.keys(out.drops)) { const seen = new Set(); out.drops[k] = out.drops[k].filter(v => { const s = v[0] + '|' + v[1]; if (seen.has(s)) return false; seen.add(s); return true; }); }
// エミネンス・レコード（scripts/globals/roe_records.lua）の「Subjugation: ◯◯」＝そのNMを倒すと達成。
// [記録の番号, NMの名前, [エリア番号], スパーク, 経験値, [アイテムID], ユニティなら1]。エリアは倒す相手の番号（mobID）の中の区切り（(id >> 12) & 0xFFF）から
const roe = await get('scripts/globals/roe_records.lua');
for (const m of roe.matchAll(/\[(\d+)\]\s*=\s*\{\s*--\s*Subjugation:\s*([^\r\n]+)\r?\n([\s\S]*?)\n    \},/g)) {
  const body = m[3];
  const ids = [...((body.match(/mobID\s*=\s*set\s*\{([^}]*)\}/) || [])[1] || '').matchAll(/\d+/g)].map(x => Number(x[0]));
  // 注記つきの名前（「Jailer of Prudence is handled in mob script」）は名前だけに。番号が無い時は、NMの一覧で同じ名前のいるエリア
  // 「Rambukk (UC)」の (UC) はユニティ（Unity Concord）の記録の印。名前から外して、最後の要素に 1 を入れる
  const raw = m[2].trim().replace(/\s+is handled in .*$/i, '');
  const uc = /\s*\(UC\)\s*$/.test(raw) ? 1 : 0, name = raw.replace(/\s*\(UC\)\s*$/, '');
  let zids = [...new Set(ids.map(id => (id >> 12) & 0xFFF))];
  if (!zids.length) zids = Object.keys(out.nms).filter(z => out.nms[z].includes(name)).map(Number);
  const rw = (body.match(/reward\s*=\s*\{([^\n]*)\}/) || [])[1] || '';
  const num = k => Number((rw.match(new RegExp(k + '\\s*=\\s*(\\d+)')) || [])[1] || 0);
  const items = [...rw.matchAll(/xi\.item\.([A-Z0-9_]+)/g)].map(x => idByKey.get(x[1].toLowerCase())).filter(Boolean);
  out.roe.push([Number(m[1]), name, zids, num('sparks'), num('exp'), items, uc]);
}
// 並びを固定する：エリアを同時に読むので、足した順は毎回変わる。そのままだと、同じ中身でも毎日「変わったページ」になる（2026-12-25）
const byKey = o => Object.fromEntries(Object.entries(o).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
out.nmInfo = byKey(out.nmInfo); out.famSk = byKey(out.famSk); out.fams = byKey(out.fams);
for (const k of Object.keys(out.fams)) { out.fams[k] = byKey(out.fams[k]); for (const l of Object.values(out.fams[k])) l.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)); }
fs.writeFileSync(path.join(DATA, 'mobs.json'), JSON.stringify(out));
console.log('エリア', out.zones, 'モンスター', out.mobs, 'ドロップのあるアイテム', Object.keys(out.drops).length, 'ぬすむ', Object.keys(out.steal).length, 'NM', Object.values(out.nms).reduce((a, l) => a + l.length, 0), 'エミネンスのNM討伐', out.roe.length);
