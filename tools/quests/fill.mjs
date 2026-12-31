// src/quests_fill.json を作る（リポジトリ直下で node tools/quests/fill.mjs）。2026-12-15 クロド（ボス「取り敢えず情報を増やしていく」）
// クエストの一覧の全クエスト（元データ data/quests.json と、外のウィキから足した src/quests_wiki.json）について、
// 外のウィキ FFXIclopedia（CC BY-SA 3.0）の各ページの頭の {{Quest …}} の欄から、事実だけを取る：
//   items＝持っていく・渡す物、title＝もらえる称号、next＝次のクエスト、
//   req・prereq・reward＝元データの欄が空の物だけ（元データにある欄は変えない）。手順の文（Walkthrough）は使わない。
// 形：{ source, license, made, q: { 英語名: { items, title, next, req, prereq, reward } } }（空の欄は書かない）
import fs from 'node:fs';

const OUT = 'src/quests_fill.json';
const API = 'https://ffxiclopedia.fandom.com/api.php';
const H = { 'User-Agent': 'vanadb-fetch' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const retry = async g => { for (let i = 0; ; i++) { try { return await g(); } catch (e) { if (i >= 3) throw e; await sleep(3000 * (i + 1)); } } };
const api = async p => retry(async () => (await fetch(API + '?' + new URLSearchParams({ format: 'json', ...p }), { headers: H })).json());
// tools/quests/make.mjs と同じ読み方
const clean = s => (s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{KeyItem\}\}/gi, '').replace(/\{\{Location\|([^|}]+)\|([^|}]+)[^}]*\}\}/gi, '$1 ($2)')
  .replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/<br\s*\/?>/gi, ', ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/\s*,\s*(,\s*)+/g, ', ').replace(/^[\s,]+|[\s,]+$/g, '').trim();
const field = (box, f) => { const m = new RegExp('\\|\\s*' + f + '\\s*=([\\s\\S]*?)(?=\\n\\s*\\|\\s*[a-z_ ]+\\s*=|\\n\\}\\})', 'i').exec(box); return m ? m[1] : ''; };
const list = s => clean(s.replace(/\n\s*\*+/g, ', ')).replace(/^None$/i, '');

const J = JSON.parse(fs.readFileSync('data/quests.json', 'utf8'));
const W = JSON.parse(fs.readFileSync('src/quests_wiki.json', 'utf8'));
const rows = [...J.quests.flatMap(a => a.list.map(q => [q, false])), ...W.areas.flatMap(a => a.list.map(q => [q, true]))];
const byTitle = new Map(); // ページ名の候補 → 行
for (const [q, w] of rows) for (const t of [q.en, `${q.en} (Quest)`]) if (!byTitle.has(t)) byTitle.set(t, [q, w]);
const out = {};
const titles = [...byTitle.keys()];
let got = 0;
for (let i = 0; i < titles.length; i += 50) {
  const part = titles.slice(i, i + 50);
  const j = await api({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: part.join('|') });
  const norm = new Map((j.query.normalized || []).map(x => [x.to, x.from]));
  const back = new Map(); for (const r of j.query.redirects || []) back.set(r.to, [...(back.get(r.to) || []), norm.get(r.from) || r.from]);
  for (const p of Object.values(j.query.pages || {})) {
    const w = p.revisions?.[0]?.slots?.main?.['*'] || ''; const at = w.search(/\{\{\s*Quest\s*\n/); if (at < 0) continue;
    const box = w.slice(at, w.indexOf('\n}}', at) + 3);
    for (const t of [...(back.get(p.title) || []), norm.get(p.title) || p.title]) {
      const hit = byTitle.get(t); if (!hit) continue;
      const [q, wiki] = hit; if (out[q.en]) continue;
      const f = {};
      const items = list(field(box, 'items')); if (items) f.items = items.slice(0, 1500);
      const title = list(field(box, 'title')); if (title) f.title = title.slice(0, 1500);
      const next = list(field(box, 'next')).replace(/^(Quest|Mission)s?:\s*,?\s*/i, ''); if (next) f.next = next.slice(0, 1500);
      if (!wiki) { // 元データの欄が空の物だけ補う（make.mjs と同じ形）
        const req = clean(field(box, 'requirements')).replace(/\bReputation\b/g, 'Fame').replace(/^None$/i, '').slice(0, 1500); if (!q.req && req) f.req = req;
        const pre = list(field(box, 'previous')).replace(/^(Quest|Mission)s?:\s*,?\s*/i, '').slice(0, 1500); if (!q.prereq && pre) f.prereq = pre;
        const rw = clean(field(box, 'reward').replace(/\{\{\{!\}\}[\s\S]*$/, '').replace(/''0 to 1 of the following:''/, '').replace(/\n\s*\*+/g, ', ')).replace(/^None$/i, '').slice(0, 1500); if (!q.reward && rw) f.reward = rw;
      }
      if (Object.keys(f).length) { out[q.en] = f; got++; }
    }
  }
  await sleep(300);
}
fs.writeFileSync(OUT, JSON.stringify({ source: 'https://ffxiclopedia.fandom.com/', license: 'CC BY-SA 3.0', made: new Date().toISOString().slice(0, 10), q: out }, null, 0).replace(/,"(?=[^"]+":\{)/g, ',\n"') + '\n');
const c = k => Object.values(out).filter(x => x[k]).length;
console.log('クエスト', rows.length, '件のうち', got, '件に足す欄あり：持っていく物', c('items'), '称号', c('title'), '次', c('next'), '条件', c('req'), '前提', c('prereq'), '報酬', c('reward'));
