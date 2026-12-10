// NM：FFXIclopedia（CC BY-SA 3.0）の Category:Notorious Monsters の各ページ → src/wiki_nms.json
// LandSandBoat はアドゥリン以後のNMが薄い（2026-12-10 ボス「項目は全部載せる勢いに」）。組み立ての時に、LSB に無いNMだけを足す（src/wikiNms.mjs）。
// 量が多いので手で回す（たまに）。毎日の組み立てでは回さない。
// 使い方：node tools/nms/fetch.mjs src/wiki_nms.json   （CACHE=ファイル を付けると本文を控えて、2回目からは取り直さずに読み直す）
// 形：{ ページ名: { z: [エリア名(英語)...], d: [[エリア名, [落とす物の名前(英語)...]]...], s: Sortie なら1 } }
import fs from 'node:fs';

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
function parse(src) {
  const out = { z: [], d: [] };
  for (const t of tables(src)) {
    const rows = t.rows.filter(r => r.length);
    const hi = rows.findIndex(r => plain(r[0] || '') === 'zone' && r.some(c => /^(drops?|treasure|level)$/.test(plain(c))));
    if (hi < 0) continue;
    const di = rows[hi].findIndex(c => /^(drops?|treasure)$/.test(plain(c)));
    for (const r of rows.slice(hi + 1)) {
      const z = links(r[0] || '')[0] || ((/\{\{\s*Location\s*\|\s*([^|}]+)/i.exec(r[0] || '') || [])[1] || '').trim(); if (!z) continue;
      if (!out.z.includes(z)) out.z.push(z);
      out.d.push([z, [...new Set(di >= 0 && r[di] ? links(r[di]) : [])]]);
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
const out = {};
// s：Sortie のNM（ウィキは Delve と同じ「Outer Ra'Kaznar (U)」と書くので、組み立ての時に〔Ｕ２〕へ分ける）
for (const t of titles) if (raw[t] != null) { out[t] = parse(raw[t]); if (/\[\[Sortie[\]|#]/.test(raw[t])) out[t].s = 1; }
fs.writeFileSync(outF, JSON.stringify(out));
console.log('NMのページ', Object.keys(out).length, 'エリアの読めた物', Object.values(out).filter(x => x.z.length).length);
