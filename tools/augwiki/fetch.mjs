// 装備のオーグメント：FFXIclopedia（CC BY-SA 3.0）の装備ページの本文を取る（手で回す。毎日の組み立てでは回さない）
// 使い方：node tools/augwiki/fetch.mjs data/items.lua <本文の置き場.json>
// 全装備の英語名のページを50品ずつ・3本まで同時に読み、augment の語がある物だけ残す（1分ほど）
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const [, , itemsF = 'data/items.lua', outF] = process.argv;
if (!outF) throw new Error('本文の置き場（.json）を指定する');
const SMALL = new Set(['of', 'the', 'and', 'a', 'an', 'to', 'in', 'on', 'for', 'with']);
const title = s => s.split(' ').map((w, i) => (i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
const key = s => s.toLowerCase().replace(/_/g, ' ');
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const api = async q => {
  for (let t = 0; t < 4; t++) {
    try {
      const r = await fetch('https://ffxiclopedia.fandom.com/api.php?' + new URLSearchParams({ format: 'json', ...q }), { headers: H, signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.json();
    } catch { /* もう一度 */ }
    await new Promise(res => setTimeout(res, 2000 * (t + 1)));
  }
  throw new Error('読めなかった：' + JSON.stringify(q).slice(0, 120));
};
const byName = new Map();
for (const x of readLua(itemsF).values()) {
  if (!x.ja || x.ja === '.' || !(x.category === 'Armor' || x.category === 'Weapon')) continue;
  for (const n of [x.enl, x.en]) if (n) { const k = key(title(n)); if (!byName.has(k)) byName.set(k, new Set()); byName.get(k).add(x.id); }
}
const pool = async (list, n, f) => { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()); })); };
const want = [...new Set([...byName.keys()].map(k => title(k)))]; // 検索は1語100件で打ち切られるので使わず、全装備の名前を読む
const parts = []; for (let i = 0; i < want.length; i += 50) parts.push(want.slice(i, i + 50));
const out = {}; let pages = 0;
await pool(parts, 3, async p => {
  let cont = {};
  do { // 本文が大きいと何回かに分かれて返る
    const r = await api({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: p.join('|'), ...cont });
    const from = new Map(); for (const x of [...(r.query.normalized || []), ...(r.query.redirects || [])]) { if (!from.has(x.to)) from.set(x.to, []); from.get(x.to).push(x.from); }
    const names = t => { const l = [t]; for (let i = 0; i < l.length && l.length < 30; i++) for (const f of from.get(l[i]) || []) if (!l.includes(f)) l.push(f); return l; };
    for (const g of Object.values(r.query.pages)) {
      if (!g.revisions) continue; pages++;
      const text = g.revisions[0].slots.main['*']; if (!/augment/i.test(text)) continue;
      const ids = new Set(); for (const n of names(g.title)) for (const id of byName.get(key(n)) || []) ids.add(id);
      out[g.title] = { ids: [...ids], text };
    }
    cont = r.continue || null;
  } while (cont);
});
fs.writeFileSync(outF, JSON.stringify(out));
console.log('装備の名前', want.length, '／ページあり', pages, '／augment の語あり', Object.keys(out).length);
