// 入手方法がまだ無い品を、品の名前から作ったページ名の候補（大文字の付け方を変えた形）で FFXIclopedia（CC BY-SA 3.0）に直接問い合わせて引き直す（2026-12-15・Addness fc1958b6）
// fetch_search.mjs（検索の上位3件）で拾えなかった物向け。例：Immutable Boulder tincture → 「Immutable Boulder Tincture」、Harlequin head → 「Harlequin Head」。
// 吸い込みの歯止め：
//  - 候補は品自身の名前（enl・「◯◯ of」を外した名前・en）から作った物だけ。略した名前（Bkn. など）は使わない。転送（redirect）先は、その名前も品の名前と同じ（記号を外して）時だけ使う。
//  - 同じページに2品以上が当たった時は、どの品の事か決められないので使わない。
//  - 組み立て済みのページ（site/item/<品番>.html）に入手方法の節が既にある品は触らない（重なりと、敵の名前の取り違えを避ける・fetch_search の 62品と同じ扱い）。
// 使い方（ff11-db で）：node tools/obtain/fetch_alt.mjs [data/items.lua] [src/obtain.json]  （手で回す。毎日の組み立てでは回さない。先に node src/build.mjs で site を作っておく）
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const { readLua } = await import(pathToFileURL(process.cwd() + '/src/lua.mjs').href);

const [, , itemsF = 'data/items.lua', outF = 'src/obtain.json'] = process.argv;
const I = readLua(itemsF);
const O = JSON.parse(fs.readFileSync(outF, 'utf8'));
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const EMPTY = /^\[\["",\["(\{\{Information Needed\}\}|\[\[[a-z]{2}:[^\]]*\]\])"\]\]\]$/;
const bare = s => s.replace(/^(?:a |an )?[a-z]+(?: [a-z]+)? of (?:the )?(?=[a-z])/i, '');
const loose = s => String(s || '').toLowerCase().replace(/[^a-z0-9+\-]/g, '');
const isEq = x => x.category === 'Armor' || x.category === 'Weapon';
const hasSec = id => { try { return fs.readFileSync(`site/item/${id}.html`, 'utf8').includes('<h2>入手方法'); } catch { return true; } };
const list = [...I.values()].filter(x => x.ja && x.ja !== '.' && x.enl && x.category !== 'Gil' && !isEq(x) && (!O[x.id] || EMPTY.test(JSON.stringify(O[x.id]))) && !hasSec(x.id));
console.log('探す品', list.length);

const SMALL = new Set(['of', 'the', 'a', 'an', 'and', 'from', 'in', 'on', 'to']);
const cap = w => w ? w[0].toUpperCase() + w.slice(1) : w;
const tc = (s, small) => s.split(' ').map((w, i) => (small && i > 0 && SMALL.has(w.toLowerCase())) ? w.toLowerCase() : cap(w)).join(' ');
const cands = x => {
  const base = [...new Set([x.enl, bare(x.enl), x.en].filter(s => s && !/\.\s|\.$|\.\)/.test(s)))];
  const out = new Set(); for (const b of base) { out.add(cap(b)); out.add(tc(b, true)); out.add(tc(b, false)); }
  return [...out];
};
// ウィキの呼び名が決まった形で違う物（2026-12-15 に検索で確かめた形）。品の名前から機械的に作るので、記号を外した名前の一致は見ない
const special = x => {
  const r = [];
  let m;
  if ((m = /^E\. Tincture (\(.+\))$/.exec(x.en))) r.push(`Ergon Tincture ${m[1]}`);            // ソーマの雫：Ergon Tincture (IB)
  if ((m = /^(.+) gate glyph$/i.exec(x.enl))) r.push(`${tc(m[1], true)} Glyph`);              // 魔行符：Bastok Mines Glyph
  if ((m = /^(\w+ of \w+) card$/i.exec(x.enl))) r.push(`${tc(m[1], true)} (Card)`);           // カード：Ace of Cups (Card)
  if ((m = /^Tem\. ([NWEC]-F\d)$/.exec(x.en))) r.push(`Temenos ${m[1]}`);                     // テメナスの記録：Temenos N-F1
  return r;
};

const section = s => {
  // 「==How to Obtain==」のほか、オートマトンの頭・体のように「=How to Obtain=」（下に ==Quest== など）の形もある
  const m = /^(=+)\s*How to Obtain\s*=+\s*$/mi.exec(s); if (!m) return null;
  const n = m[1].length;
  const rest = s.slice(m.index).split('\n').slice(1);
  const end = rest.findIndex(l => new RegExp('^={1,' + n + '}[^=]').test(l)); const body = (end < 0 ? rest : rest.slice(0, end));
  const secs = []; let cur = ['', []];
  for (let l of body) {
    l = l.replace(/<!--[\s\S]*?-->/g, '').replace(/\[\[Category:[^\]]*\]\]/g, '').replace(/\[\[ja:[^\]]*\]\]/g, '').trim();
    if (!l) continue;
    const h = /^==+\s*(.*?)\s*==+$/.exec(l);
    if (h) { if (cur[1].length || cur[0]) secs.push(cur); cur = [h[1], []]; continue; }
    if (/^\{\{AH\|/i.test(l)) continue;
    cur[1].push(l.slice(0, 400));
  }
  if (cur[1].length || cur[0]) secs.push(cur);
  return secs.length ? secs : null;
};
const get = async q => { for (let t = 0; t < 3; t++) { try { return await (await fetch('https://ffxiclopedia.fandom.com/api.php?' + new URLSearchParams({ ...q, format: 'json' }), { headers: H })).json(); } catch (e) { await new Promise(r => setTimeout(r, 3000)); } } return null; };

const uniqT = [...new Set(list.flatMap(x => [...cands(x), ...special(x)]))];
console.log('問い合わせるページ名', uniqT.length);
const found = new Map(); // 候補名 → [行き先の名前, 本文]
for (let i = 0; i < uniqT.length; i += 50) {
  const tt = uniqT.slice(i, i + 50);
  const r = await get({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: tt.join('|') });
  if (!r?.query) { console.log('読めなかった', i); continue; }
  const norm = new Map((r.query.normalized || []).map(n => [n.from, n.to]));
  const red = new Map((r.query.redirects || []).map(n => [n.from, n.to]));
  const byT = new Map(Object.values(r.query.pages).filter(p => p.revisions).map(p => [p.title, p.revisions[0].slots.main['*']]));
  for (const t of tt) { const n = norm.get(t) || t; const to = red.get(n) || n; if (byT.has(to)) found.set(t, [to, byT.get(to)]); }
  await new Promise(r => setTimeout(r, 400));
}
const pick = new Map(); // 品番 → [ページ名, 本文]
for (const x of list) {
  const keys = new Set([loose(x.en), loose(x.enl), loose(bare(x.enl))]);
  for (const t of cands(x)) { const f = found.get(t); if (f && keys.has(loose(f[0]))) { pick.set(x.id, f); break; } }
  if (!pick.has(x.id)) for (const t of special(x)) { const f = found.get(t); if (f && loose(f[0]) === loose(t)) { pick.set(x.id, f); break; } }
}
console.log('名前が合ったページ', pick.size);
const cnt = new Map(); for (const [t] of pick.values()) cnt.set(t, (cnt.get(t) || 0) + 1);
let added = 0;
for (const [id, [t, s]] of pick) {
  if (cnt.get(t) > 1) { console.log('同じページに2品以上・使わない', id, t); continue; }
  const sec = section(s); if (!sec || EMPTY.test(JSON.stringify(sec))) { console.log('入手の節なし', id, t); continue; }
  O[id] = sec; added++; console.log(id, I.get(id)?.ja, '←', t);
}
if (!process.env.DRY) fs.writeFileSync(outF, JSON.stringify(O));
console.log('足した入手方法', added, process.env.DRY ? '(試しのみ・書かない)' : '');

