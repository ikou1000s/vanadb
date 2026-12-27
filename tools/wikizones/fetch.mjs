// エリアごとのお店（商人のNPC）とHELM（伐採・収穫・採掘・発掘）の場所：FFXIclopedia（CC BY-SA 3.0）のエリアのページ → src/wiki_zones.json
// LandSandBoat に無いアドゥリン以後・アビセアのお店・HELMを足すため（src/wikiacq.mjs が読む）。手で回す（毎日の組み立てでは回さない）。
// 使い方：node tools/wikizones/fetch.mjs            … ウィキから取り直して src/wiki_zones.json を作る
//        node tools/wikizones/fetch.mjs <取った物.json> … 前に取ったページ（{題名: 本文}）から作り直す
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readLua } from '../../src/lua.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const zones = readLua(path.join(ROOT, 'data', 'zones.lua'));
const items = readLua(path.join(ROOT, 'data', 'items.lua'));
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const TYPES = { logging: 'LOGGING', harvesting: 'HARVESTING', mining: 'MINING', excavation: 'EXCAVATION' };
const wikiTitle = z => z.en.replace(/\[([USD])\]$/, '($1)').trim();
const list = [...zones.values()].filter(z => z.en && z.ja && z.ja !== 'unknown');

let pages;
if (process.argv[2]) pages = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
else {
  pages = {};
  const titles = list.flatMap(z => ['', ...Object.keys(TYPES).map(t => '/' + t)].map(s => wikiTitle(z) + s));
  for (let i = 0; i < titles.length; i += 50) {
    const b = titles.slice(i, i + 50); let cont = {};
    for (;;) {
      const u = 'https://ffxiclopedia.fandom.com/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&redirects=1&titles=' + encodeURIComponent(b.join('|')) + Object.entries(cont).map(([k, v]) => '&' + k + '=' + encodeURIComponent(v)).join('');
      const j = await fetch(u, { headers: H }).then(r => r.json());
      const rd = new Map((j.query.redirects || []).map(r => [r.to, r.from])), nm = new Map((j.query.normalized || []).map(r => [r.to, r.from]));
      for (const p of j.query.pages || []) { if (p.missing || !p.revisions) continue; let k = p.title; k = rd.get(k) || k; k = nm.get(k) || k; pages[k] = p.revisions[0].slots.main.content; }
      if (!j.continue) break; cont = j.continue; await new Promise(r => setTimeout(r, 300));
    }
    await new Promise(r => setTimeout(r, 300));
  }
}

const itemBy = new Map(); for (const it of items.values()) for (const k of [it.en, it.enl]) if (k && it.category !== 'Gil' && !itemBy.has(k.toLowerCase())) itemBy.set(k.toLowerCase(), it.id);
// 見出しのひな形だけがあり、実際は採集できない場所（用語辞典 28084・29114 と、エリアのページの「HELM=None」・2026-12-27）
const NO_HELM = new Set(['LOGGING|15', 'LOGGING|268', 'LOGGING|272', 'HARVESTING|272']);
const helm = {}, merchants = [];
const done = new Set(); // 同じ英語名のエリア（航路の昼と海賊の回など）は先の番号だけに
for (const z of list) {
  const p = pages[wikiTitle(z)]; if (!p || done.has(wikiTitle(z))) continue; done.add(wikiTitle(z));
  // HELM：エリアのページの「{{Zone Section Header|logging}}」や「Logging Point」の記載 ＝ その種類の採集ポイントがある
  const types = new Set();
  for (const m of p.matchAll(/Zone Section Header\|\s*(logging|harvesting|mining|excavation)/gi)) types.add(TYPES[m[1].toLowerCase()]);
  for (const m of p.matchAll(/\b(Logging|Harvesting|Mining|Excavation) Points?\b/g)) types.add(TYPES[m[1].toLowerCase()]);
  for (const [t, T] of Object.entries(TYPES)) {
    const sub = pages[wikiTitle(z) + '/' + t];
    const ids = [];
    // 下のページの {{DropTable|...|items = 名前 (回数), ...}} か、表の [[品]]
    if (sub) { types.add(T); for (const m of [...sub.matchAll(/^\s*([A-Za-z][^(\n,]*?)\s*\(\d+\)\s*,?\s*$/gm), ...sub.matchAll(/\[\[([^\]|#:]+)(?:\|[^\]]*)?\]\]/g)]) { const id = itemBy.get(m[1].trim().toLowerCase()); if (id && !ids.includes(id)) ids.push(id); } }
    if (types.has(T) && !NO_HELM.has(T + '|' + z.id)) helm[T + '|' + z.id] = ids;
  }
  // お店：「NPCs Found Here」の {{TableNPCLine | Name= [[NPC]] | Coordinates= ...pos=K-7... | Type= [[Standard Merchant]] }}
  for (const m of p.matchAll(/\{\{TableNPCLine([^\n]*)/g)) {
    const ty = ((/Type\s*=\s*(.*)$/.exec(m[1]) || [])[1] || '').replace(/\}\}\s*$/, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').trim();
    if (!/merchant|vendor/i.test(ty)) continue;
    const nm = /Name\s*=\s*\[\[([^\]|]+)(?:\|([^\]]+))?/.exec(m[1]); if (!nm) continue;
    const npc = (nm[2] || nm[1]).replace(/\s*\([^)]*\)\s*$/, '').trim();
    const pos = (/pos\s*=\s*([A-L]-\d{1,2})/i.exec(m[1]) || [])[1] || '';
    merchants.push([z.id, npc, ty, pos]);
  }
}
const out = { source: 'https://ffxiclopedia.fandom.com/ (エリアのページ)', license: 'CC BY-SA 3.0', fetched: new Date().toISOString().slice(0, 10), helm, merchants };
fs.writeFileSync(path.join(ROOT, 'src', 'wiki_zones.json'), JSON.stringify(out));
console.log('ページ', Object.keys(pages).length, 'HELMの場所', Object.keys(helm).length, '品あり', Object.values(helm).filter(l => l.length).length, '商人', merchants.length);
