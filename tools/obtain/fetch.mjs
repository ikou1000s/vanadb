// 装備の入手方法：FFXIclopedia（CC BY-SA 3.0）の各アイテムのページの「How to Obtain」→ src/obtain.json
// 量が多いので手で回す（週に1回くらい）。毎日の組み立てでは回さない。
// 使い方：node tools/obtain/fetch.mjs data/items.lua src/obtain.json
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';

const [, , itemsF = 'data/items.lua', outF = 'src/obtain.json', which = 'equip'] = process.argv; // which：equip（装備）・items（装備以外）・all
const I = readLua(itemsF);
const SMALL = new Set(['of', 'the', 'and', 'a', 'an', 'to', 'in', 'on', 'for', 'with']);
const title = s => s.split(' ').map((w, i) => (i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
const isEq = x => x.category === 'Armor' || x.category === 'Weapon';
// 数え方（piece of・handful of など）を外した名前（装備以外のアイテム向け）。retry の時はこちらで探す
const bare = s => s.replace(/^(?:a |an )?[a-z]+(?: [a-z]+)? of (?=[a-z])/, '');
const retry = process.argv[5] === 'retry'; // 前の回で見つからなかった物だけを、数え方を外した名前で探し直す
const list = [...I.values()].filter(x => x.ja && x.ja !== '.' && x.enl && x.category !== 'Gil' && (which === 'all' || (which === 'equip') === isEq(x)));
const prev = fs.existsSync(outF) ? JSON.parse(fs.readFileSync(outF, 'utf8')) : {}; // 前の分に足す（同じ品番は新しい方）
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const out = which === 'all' ? {} : prev;
if (retry) for (let k = list.length - 1; k >= 0; k--) if (out[list[k].id] || bare(list[k].enl) === list[k].enl) list.splice(k, 1);
// short：前の回で見つからなかった物だけを、短い英語名（en。例 Cipher: Zeid・Storage Slip・Kupon A-AF+3）で探し直す（2026-12-12）
const short = process.argv[5] === 'short';
if (short) for (let k = list.length - 1; k >= 0; k--) if (out[list[k].id] || !list[k].en || title(list[k].en) === title(list[k].enl)) list.splice(k, 1);
const nameOf = x => (short ? x.en : title(retry ? bare(x.enl) : x.enl));
let done = 0;
// 「How to Obtain」の節を [見出し, [行...]] に分ける（見出しの前の行は見出し '' に）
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
    if (/^\{\{AH\|/i.test(l)) continue; // 競売の可否はサイトで別に出している
    cur[1].push(l.slice(0, 400));
  }
  if (cur[1].length || cur[0]) secs.push(cur);
  return secs.length ? secs : null;
};
for (let i = 0; i < list.length; i += 50) {
  const part = list.slice(i, i + 50); const tt = part.map(nameOf);
  let r;
  for (let tries = 0; tries < 3; tries++) {
    try { r = await (await fetch('https://ffxiclopedia.fandom.com/api.php?' + new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: tt.join('|'), format: 'json' }), { headers: H })).json(); break; } catch (e) { await new Promise(res => setTimeout(res, 3000)); }
  }
  if (!r || !r.query) continue;
  const norm = new Map((r.query.normalized || []).map(n => [n.from, n.to])); const red = new Map((r.query.redirects || []).map(n => [n.from, n.to]));
  const byT = new Map(Object.values(r.query.pages).filter(p => p.revisions).map(p => [p.title, p.revisions[0].slots.main['*']]));
  part.forEach((x, k) => { let t = tt[k]; t = norm.get(t) || t; t = red.get(t) || t; const s = byT.get(t); if (!s) return; const sec = section(s); if (sec) out[x.id] = sec; });
  done += part.length;
  if (done % 1000 < 50) console.log(done, '/', list.length, Object.keys(out).length);
  await new Promise(res => setTimeout(res, 400));
}
fs.writeFileSync(outF, JSON.stringify(out));
console.log('入手方法', Object.keys(out).length, '/', list.length);
