// NM：FFXIclopedia（CC BY-SA 3.0）の Category:Notorious Monsters の各ページ → src/wiki_nms.json
// LandSandBoat はアドゥリン以後のNMが薄い（2026-12-10 ボス「項目は全部載せる勢いに」）。組み立ての時に、LSB に無いNMだけを足す（src/wikiNms.mjs）。
// 量が多いので手で回す（たまに）。毎日の組み立てでは回さない。
// 使い方：node tools/nms/fetch.mjs src/wiki_nms.json   （CACHE=ファイル を付けると本文を控えて、2回目からは取り直さずに読み直す）
// 形：{ ページ名: { z: [エリア名(英語)...], d: [[エリア名, [落とす物の名前(英語)...]]...], s: Sortie なら1, k: [中身の分類(下の KINDS)...], e: 期間限定のイベントなら1, x: 今は出ない（削除済み）なら1, p: NMが呼び出す手下（ペット）なら1 } }
// 12/10 アドゥリン以前のエリアにも足すので、イベント・削除済み・手下を見分ける印（e・x・p）と、カテゴリから中身の分類（k）を足した
// 12/15 湧き方：sp（'force'・'time'・'lot'）・rt [下, 上]（秒）＝ tools/nms/spawn.mjs
// 12/15 NMの中身（LSB に無いNMの地図のページ用）：lv: { エリア名: [下, 上] }（表の Level の欄）、job: 'Warrior'、fam: 'Quadav'、ti: 倒すともらえる称号（英語）
import fs from 'node:fs';
import { spawnOf } from './spawn.mjs';

const [, , outF = 'src/wiki_nms.json'] = process.argv;
const API = 'https://ffxiclopedia.fandom.com/api.php?';
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const get = async q => { for (let i = 0; ; i++) { try { return await (await fetch(API + new URLSearchParams({ ...q, format: 'json' }), { headers: H })).json(); } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 3000 * (i + 1))); } } };

// 1. カテゴリの全ページ
const titles = []; let cont = {};
for (;;) {
  const r = await get({ action: 'query', list: 'categorymembers', cmtitle: 'Category:Notorious Monsters', cmlimit: '500', cmnamespace: '0', ...cont });
  for (const m of r.query.categorymembers) titles.push(m.title);
  if (!r.continue) break; cont = { cmcontinue: r.continue.cmcontinue };
}
console.log('カテゴリのページ', titles.length);

// 2. 各ページの本文から、表（Zone・Level・Drops…の見出しの表）の行を読む。
// 落とす物は Drops（Sortie などは Treasure）の欄。エリアは [[ ]] か {{Location|…}}。見出しは「! Zone || Level」の1行の形と、「'''Zone'''」のセルが縦に並ぶ形がある
const clean = s => s.replace(/_/g, ' ').trim();
// [[ ]]・{{ }} の外にある区切りで分ける
const splitTop = (l, sep) => { const out = []; let d = 0, st = 0; for (let i = 0; i < l.length; i++) { const t = l.slice(i, i + 2); if (t === '[[' || t === '{{') { d++; i++; continue; } if (t === ']]' || t === '}}') { d--; i++; continue; } if (l.startsWith(sep, i) && d <= 0) { out.push(l.slice(st, i)); st = i + sep.length; i += sep.length - 1; } } out.push(l.slice(st)); return out; };
// 「style="…"| 中身」の属性を外す
const unattr = c => { const p = splitTop(c, '|'); return p.length > 1 && /=/.test(p[0]) && !/[[{]/.test(p[0]) ? p.slice(1).join('|') : c; };
function tables(src) {
  const T = [], stack = [];
  for (const raw of src.split('\n')) {
    const l = raw.trim(), t = stack[stack.length - 1];
    if (l.startsWith('{|')) { const n = { rows: [[]] }; stack.push(n); T.push(n); continue; }
    if (!t) continue;
    if (l.startsWith('|}')) { stack.pop(); continue; }
    if (l.startsWith('|-')) { t.rows.push([]); continue; }
    if (l.startsWith('|+')) continue;
    const row = t.rows[t.rows.length - 1];
    if (l.startsWith('!') || l.startsWith('|')) {
      for (const c of splitTop(l.slice(1), l.startsWith('!') ? '!!' : '||').flatMap(x => splitTop(x, '||'))) row.push(unattr(c));
    } else if (row.length) row[row.length - 1] += '\n' + raw;
  }
  return T;
}
const plain = c => c.replace(/'''?/g, '').replace(/<[^>]*>/g, '').trim().toLowerCase();
const links = c => [...c.matchAll(/\[\[\s*([^\]|#]+)/g)].map(m => clean(m[1])).filter(n => !/^:?(File|Image|Category):/i.test(n));
// Level の欄：「85」「85-87」「85~87」。{{question}}・??? だけ・数字が1〜160の外は読まない
function level(c) {
  const t = c.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '').replace(/\{\{[^}]*\}\}/g, '').replace(/<[^>]*>/g, ' ');
  const m = /(?:^|[^\d.])(\d{1,3})(?:\s*[-~–—]\s*(\d{1,3}))?(?![\d.%])/.exec(t); if (!m) return null;
  const a = +m[1], b = m[2] ? +m[2] : a; return a >= 1 && b >= a && b <= 160 ? [a, b] : null;
}
// 上の囲み（'''Job:''' [[Warrior]]・'''Family:''' [[Quadav]]・Title Granted: ◯◯）
function head(src) {
  const o = {}, one = re => { const m = re.exec(src); if (!m) return ''; const v = m[1].replace(/<!--[\s\S]*?-->/g, ''); const l = /\[\[\s*([^\]]+)\]\]/.exec(v); return (l ? l[1].split('|').pop() : v.replace(/\{\{[^}]*\}\}|''+/g, '')).trim(); };
  const j = one(/'''Job:'''\s*([^\n<]*)/); if (j && !/^:?category:/i.test(j)) o.job = j;
  const f = one(/'''Family:'''\s*([^\n<]*)/) || one(/^\|\s*family\s*=\s*([^\n<]*)/im); /* 後ろは {{Infobox Monster}} の形（2026-12-31）。同じ型の job は、BG Wiki とそろう物だけを src/nm_fill.json で足すので、ここでは読まない */ if (f) o.fam = f.replace(/^:?Category:/i, '');
  // 「Title Granted: ◯◯」と「==Title Granted==」の次の行の形がある。後ろの「(エリア名)」は外す
  const t = /Title (?:Granted|Obtained)[\s:'=]*\n?[\s*:]*([^\n<{]+)/i.exec(src); if (t) { const v = t[1].replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?|=/g, '').replace(/\s*\([^)]*\)\s*$/, '').trim(); if (/[a-z]/i.test(v) && v.length < 60) o.ti = v; }
  return o;
}
function parse(src) {
  const out = { z: [], d: [] };
  for (const t of tables(src)) {
    const rows = t.rows.filter(r => r.length);
    const hi = rows.findIndex(r => plain(r[0] || '') === 'zone' && r.some(c => /^(drops?|treasure|level)$/.test(plain(c))));
    if (hi < 0) continue;
    const di = rows[hi].findIndex(c => /^(drops?|treasure)$/.test(plain(c)));
    const li = rows[hi].findIndex(c => plain(c) === 'level');
    for (const r of rows.slice(hi + 1)) {
      const z = links(r[0] || '')[0] || ((/\{\{\s*Location\s*\|\s*([^|}]+)/i.exec(r[0] || '') || [])[1] || '').trim(); if (!z) continue;
      if (!out.z.includes(z)) out.z.push(z);
      out.d.push([z, [...new Set(di >= 0 && r[di] ? links(r[di]) : [])]]);
      const lv = li >= 0 ? level(r[li] || '') : null; if (lv && !(out.lv = out.lv || {})[z]) out.lv[z] = lv;
    }
    if (out.z.length) break;
  }
  return out;
}
const CACHE = process.env.CACHE; const raw = CACHE && fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
const need = titles.filter(t => !(t in raw));
for (let i = 0; i < need.length; i += 50) {
  const part = need.slice(i, i + 50);
  const r = await get({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: part.join('|') });
  for (const p of Object.values((r.query || {}).pages || {})) if (p.revisions) raw[p.title] = p.revisions[0].slots.main['*'];
  if (i % 500 === 0) console.log(i, '/', need.length);
  await new Promise(s => setTimeout(s, 400));
}
if (CACHE) fs.writeFileSync(CACHE, JSON.stringify(raw));
// 3. 各ページのカテゴリ（テンプレートが付ける物も入るように API で）
const cats = {};
for (let i = 0; i < titles.length; i += 50) {
  const part = titles.slice(i, i + 50); let cc = {};
  for (;;) {
    const r = await get({ action: 'query', prop: 'categories', cllimit: 'max', titles: part.join('|'), ...cc });
    const norm = new Map(((r.query || {}).normalized || []).map(x => [x.to, x.from]));
    for (const p of Object.values((r.query || {}).pages || {})) { const t = norm.get(p.title) || p.title; cats[t] = cats[t] || []; for (const c of p.categories || []) cats[t].push(c.title.replace(/^Category:/, '')); }
    if (!r.continue) break; cc = r.continue;
  }
  await new Promise(s => setTimeout(s, 300));
}
// 中身の分類：カテゴリ → 印（src/wikiNms.mjs で日本語の札にする）
const KINDS = { 'Dynamis': 'dyn', 'Campaign Battles': 'camp', 'Salvage': 'salv', 'Einherjar': 'einh', 'Meeble Burrows': 'meeb', 'Voidwatch Notorious Monsters': 'vw', 'Abyssea': 'aby', 'Unity Wanted NMs': 'unity', 'Quest Notorious Monsters': 'quest', 'Mission Notorious Monsters': 'mis', 'Fields of Valor Notorious Monsters': 'fov', 'Reive': 'reive', 'Legion': 'legion', 'Skirmish': 'skir', 'Delve': 'delve' };
// 期間限定のイベント（季節のイベント・コラボ・キャンペーン）だけで出るNM：そのエリアに普段はいないので足さない
const EVENT = /Special Events?\b|Seasonal Event|Harvest Festival|Harvest Moon Event|Starlight Celebration|Egg Hunt|Sunbreeze|Dragon Quest|Adventurer Appreciation Campaign|Crystal War Revisited|Vana'versary|Mysterious Gigantic|Blitz Buffalo|Blazing Buffaloes|Heroines' Holdfast|A Feast Most Dire|Moogle Treasure Camp/i;
// 今のゲームでは出ない（削除済み）
const REMOVED = /no longer spawns|\[\[Removed Content|Removed from the game|has been removed from the game/i;
const out = {};
// s：Sortie のNM（ウィキは Delve と同じ「Outer Ra'Kaznar (U)」と書くので、組み立ての時に〔Ｕ２〕へ分ける）
for (const t of titles) if (raw[t] != null) {
  const o = out[t] = { ...parse(raw[t]), ...head(raw[t]) }, c = cats[t] || [];
  if (/\[\[Sortie[\]|#]/.test(raw[t])) o.s = 1;
  Object.assign(o, spawnOf(raw[t])); if (!o.sp && c.some(x => /^Forced Spawn/i.test(x))) o.sp = 'force';
  const k = [...new Set(c.map(x => KINDS[x]).filter(Boolean))]; if (k.length) o.k = k;
  if (EVENT.test(raw[t])) o.e = 1;
  if (REMOVED.test(raw[t]) || c.includes('Removed Content')) o.x = 1;
  // NMが呼び出す手下（アバター・ワイバーンなど）
  if (c.includes('Monster Pets') || c.includes('Pet Wyverns') || /'s (Avatar|Wyvern|Elemental|Vouivre|Wynav|Shard)$/i.test(t)) o.p = 1;
}
fs.writeFileSync(outF, JSON.stringify(out));
console.log('NMのページ', Object.keys(out).length, 'エリアの読めた物', Object.values(out).filter(x => x.z.length).length);
