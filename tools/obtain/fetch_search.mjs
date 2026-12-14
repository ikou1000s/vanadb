// 入手方法がまだ無い品（src/obtain.json に無い・中身が {{Information Needed}} だけ）を、FFXIclopedia（CC BY-SA 3.0）の検索で引き直す（2026-12-15・Addness fc1958b6）
// fetch.mjs は名前からページ名を作るので、ウィキのページ名が違う品（例 chunk of black jadeite → Black Jadeite が無かった頃・新しい品）を拾えない。
// 吸い込みの歯止め：検索の上位3件のうち、記号・空白・数え方の語（chunk of など）を外した名前が en・enl のどちらかと完全に一致する物だけ使う。
// 足した後：前から入手の節（ドロップ・お店など）があった品は外す（重なる上に、敵の名前 Ace of Coins が品の名前に訳されて出た・12/15）。今回は組み立ての前後で入手の節の有無を比べて 62品を外した。
// 使い方：node tools/obtain/fetch_search.mjs [data/items.lua] [src/obtain.json]  （手で回す。毎日の組み立てでは回さない）
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';

const [, , itemsF = 'data/items.lua', outF = 'src/obtain.json'] = process.argv;
const I = readLua(itemsF);
const O = JSON.parse(fs.readFileSync(outF, 'utf8'));
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const EMPTY = /^\[\["",\["(\{\{Information Needed\}\}|\[\[[a-z]{2}:[^\]]*\]\])"\]\]\]$/;
const bare = s => s.replace(/^(?:a |an )?[a-z]+(?: [a-z]+)? of (?=[a-z])/i, '');
const loose = s => String(s || '').toLowerCase().replace(/[^a-z0-9+\-]/g, ''); // ＋と−は残す（Saotome Sune-Ate -1 が +1 のページに当たった・12/15）
const isEq = x => x.category === 'Armor' || x.category === 'Weapon';
const list = [...I.values()].filter(x => x.ja && x.ja !== '.' && x.enl && x.category !== 'Gil' && !isEq(x) && (!O[x.id] || EMPTY.test(JSON.stringify(O[x.id]))));
const only = process.argv[4] ? new Set(process.argv[4].split(',').map(Number)) : null; // 品番を絞って試す時
const todo = only ? list.filter(x => only.has(x.id)) : list;
console.log('探す品', todo.length);

// fetch.mjs と同じ「How to Obtain」の切り出し
const section = s => {
  const a = s.search(/^==\s*How to Obtain\s*==\s*$/mi); if (a < 0) return null;
  const rest = s.slice(a).split('\n').slice(1);
  const end = rest.findIndex(l => /^==[^=]/.test(l)); const body = (end < 0 ? rest : rest.slice(0, end));
  const secs = []; let cur = ['', []];
  for (let l of body) {
    l = l.replace(/<!--[\s\S]*?-->/g, '').replace(/\[\[Category:[^\]]*\]\]/g, '').replace(/\[\[ja:[^\]]*\]\]/g, '').trim();
    if (!l) continue;
    const h = /^===+\s*(.*?)\s*===+$/.exec(l);
    if (h) { if (cur[1].length || cur[0]) secs.push(cur); cur = [h[1], []]; continue; }
    if (/^\{\{AH\|/i.test(l)) continue;
    cur[1].push(l.slice(0, 400));
  }
  if (cur[1].length || cur[0]) secs.push(cur);
  return secs.length ? secs : null;
};
const get = async q => { for (let t = 0; t < 3; t++) { try { return await (await fetch('https://ffxiclopedia.fandom.com/api.php?' + new URLSearchParams({ ...q, format: 'json' }), { headers: H })).json(); } catch (e) { await new Promise(r => setTimeout(r, 3000)); } } return null; };

const pick = new Map(); // 品番 → ページ名
for (const x of todo) {
  const j = await get({ action: 'query', list: 'search', srsearch: x.enl, srlimit: '3', srnamespace: '0' });
  const keys = new Set([loose(x.en), loose(x.enl), loose(bare(x.enl))]);
  const hit = (j?.query?.search || []).map(h => h.title).find(t => keys.has(loose(t)));
  if (hit) pick.set(x.id, hit);
  await new Promise(r => setTimeout(r, 300));
}
console.log('名前が合ったページ', pick.size);
// 同じページに2品以上が当たった時は、どの品の事か決められないので使わない
const cnt = new Map(); for (const t of pick.values()) cnt.set(t, (cnt.get(t) || 0) + 1);
for (const [id, t] of [...pick]) if (cnt.get(t) > 1) pick.delete(id);
const ids = [...pick.keys()]; let added = 0;
for (let i = 0; i < ids.length; i += 50) {
  const part = ids.slice(i, i + 50); const tt = part.map(id => pick.get(id));
  const r = await get({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: tt.join('|') });
  if (!r?.query) continue;
  const red = new Map((r.query.redirects || []).map(n => [n.from, n.to]));
  const byT = new Map(Object.values(r.query.pages).filter(p => p.revisions).map(p => [p.title, p.revisions[0].slots.main['*']]));
  part.forEach((id, k) => { const t = red.get(tt[k]) || tt[k]; const s = byT.get(t); if (!s) return; const sec = section(s); if (sec && !EMPTY.test(JSON.stringify(sec))) { O[id] = sec; added++; console.log(id, I.get(id)?.ja, '←', t); } });
  await new Promise(r => setTimeout(r, 400));
}
fs.writeFileSync(outF, JSON.stringify(O));
console.log('足した入手方法', added);
