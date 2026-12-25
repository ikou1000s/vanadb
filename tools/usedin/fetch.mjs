// 品の「使い道」の元：FFXIclopedia（CC BY-SA 3.0）の各アイテムのページの「Other Uses」→ 控え（公開しない）。手で回す
// 使い方：node tools/usedin/fetch.mjs <控え.json>（約3分・途中から続けられる）→ node tools/usedin/make.mjs <控え.json> で src/usedin.json（2026-12-25・Addness fc1958b6）
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs';
const F = process.argv[2], I = readLua('data/items.lua'), SMALL = new Set(['of', 'the', 'and', 'a', 'an', 'to', 'in', 'on', 'for', 'with']), H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const title = s => s.split(' ').map((w, i) => (i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' '), bare = s => s.replace(/^(?:a |an )?[a-z]+(?: [a-z]+)? of (?=[a-z])/, '');
const out = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {}; // 番号 → 節の文（ページはあるが節が無い物は ''）
const sec = s => { const m = /^==\s*Other Uses\s*==\s*$([\s\S]*?)(?=^==[^=]|(?![\s\S]))/mi.exec(s); return m ? m[1].replace(/<!--[\s\S]*?-->/g, '').trim().slice(0, 4000) : ''; };
for (const name of [x => title(x.enl), x => title(bare(x.enl)), x => title(x.en || '')]) {
  const list = [...I.values()].filter(x => x.ja && x.ja !== '.' && x.enl && !['Gil', 'Armor', 'Weapon'].includes(x.category) && !(x.id in out) && name(x)); let hit = 0;
  for (let i = 0; i < list.length; i += 50) { const part = list.slice(i, i + 50); let r;
    for (let t = 0; t < 4 && !(r && r.query); t++) { try { const q = await fetch('https://ffxiclopedia.fandom.com/api.php?' + new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: [...new Set(part.map(name))].join('|'), format: 'json' }), { headers: H, signal: AbortSignal.timeout(30000) }); r = q.ok ? await q.json() : null; } catch { r = null; } if (!(r && r.query)) await new Promise(z => setTimeout(z, 4000 * (t + 1))); }
    if (!(r && r.query)) throw new Error('読めない：' + i); // 断られた分を「無い」と数えない
    const nm = new Map((r.query.normalized || []).map(n => [n.from, n.to])), rd = new Map((r.query.redirects || []).map(n => [n.from, n.to])), by = new Map(Object.values(r.query.pages).filter(p => p.revisions).map(p => [p.title, p.revisions[0].slots.main['*']]));
    for (const x of part) { let t = name(x); t = nm.get(t) || t; t = rd.get(t) || t; if (by.has(t)) { out[x.id] = sec(by.get(t)); hit++; } }
    if (i % 500 === 0) { fs.writeFileSync(F, JSON.stringify(out)); console.log(i, '/', list.length, hit); } await new Promise(z => setTimeout(z, 300)); }
  fs.writeFileSync(F, JSON.stringify(out)); console.log('回', list.length, '見つかった', hit);
}
const v = Object.values(out); console.log('ページ', v.length, '節あり', v.filter(Boolean).length);
