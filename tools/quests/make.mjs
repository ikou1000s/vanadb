// src/quests_wiki.json を作り直す（リポジトリ直下で node tools/quests/make.mjs）。2026-12-10 クロド
// クエストの一覧の元データ（Journal-FFXI-JP・data/quests.json）に無いクエストを、外のウィキ FFXIclopedia（CC BY-SA 3.0）の
// 区分（Category:◯◯ Quests）から足す。ページの頭の {{Quest …}} の欄（依頼する人・条件・報酬・くり返し・前のクエスト）がある物だけをクエストとみなす（NPCや一覧のページを除く）。
// 日本語名は FF11用語辞典（wiki.ffo.jp）を英語名で引き、記事の「記事名読み …/英語名」が同じ英語名の物だけを当てる。確かめられない物は英語のまま（ja=''）。
// 「Unlocking a Myth (Bard)」「Refuel and Replenish (Altepa)」のように後ろにジョブ・エリアの付く物は、前の部分を引いて、後ろをジョブ・エリアの日本語にする。
// 前に当てた日本語（src/quests_wiki.json）は引き直さない（用語辞典への問い合わせを減らす）。全部引き直す時は --fresh。
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';

const OUT = 'src/quests_wiki.json';
const zones = readLua('data/zones.lua');
// エリア名は英数字だけで照らす（ウィキの「Southern San d'Oria (S)」＝データの「Southern San d'Oria [S]」。12/10 ボス「子と父はサンドリアSのクエストじゃないかな」）
const zk = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const ZONE = new Map([...[...zones.values()].map(z => z.en), 'Mog Garden', 'Mog House'].filter(Boolean).map(e => [zk(e), e]));
const API = 'https://ffxiclopedia.fandom.com/api.php';
const H = { 'User-Agent': 'vanadb-fetch' }, UA = { 'User-Agent': 'Mozilla/5.0' };
// 区分（ウィキの区分 → このサイトの区分）。上から順に当て、2つの区分にある物は上の区分に置く
const AREAS = [
  ['Abyssea Quests', 'abyssea', 'アビセア'], ['Adoulin Quests', 'adoulin', 'アドゥリン'], ['Coalition Assignments', 'adoulin', 'アドゥリン'],
  ['Aht Urhgan Quests', 'whitegate', 'アトルガン'], ['Crystal War Quests', 'crystal', 'クリスタル大戦'], ['Jeuno Quests', 'jeuno', 'ジュノ'],
  ["San d'Oria Quests", 'sandoria', 'サンドリア'], ['Bastok Quests', 'bastok', 'バストゥーク'], ['Windurst Quests', 'windurst', 'ウィンダス'],
  ['Outlands Quests', 'outlands', '辺境'], ['Other Quests', 'other', 'その他の地域'],
];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const retry = async g => { for (let i = 0; ; i++) { try { return await g(); } catch (e) { if (i >= 3) throw e; await sleep(3000 * (i + 1)); } } };
const k = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const api = async p => retry(async () => (await fetch(API + '?' + new URLSearchParams({ format: 'json', ...p }), { headers: H })).json());

// ── 1. 区分ごとのページ名
const members = async c => { const all = []; let cont = {}; for (;;) { const j = await api({ action: 'query', list: 'categorymembers', cmtitle: 'Category:' + c, cmlimit: '500', cmnamespace: '0', ...cont }); all.push(...j.query.categorymembers.map(x => x.title)); if (!j.continue) return all; cont = j.continue; } };
const locked = new Set(await members('Locked Quests'));
const J = JSON.parse(fs.readFileSync('data/quests.json', 'utf8'));
const strip = t => t.replace(/\s*\((Quest|Jeuno|Abyssea)\)$/, '');
const have = new Set(J.quests.flatMap(a => a.list.map(q => k(strip(q.en))))); // 元データにも「Wild Card (Quest)」のような後ろ書きがある
const pick = new Map(); // ページ名 → [区分のキー, 区分の日本語]
for (const [c, key, ja] of AREAS) for (const t of await members(c)) if (!pick.has(t) && !have.has(k(strip(t)))) pick.set(t, [key, ja]);
console.log('Journal に無いページ', pick.size);

// ── 2. ページの頭の {{Quest}} の欄
const clean = s => (s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{KeyItem\}\}/gi, '').replace(/\{\{Location\|([^|}]+)\|([^|}]+)[^}]*\}\}/gi, '$1 ($2)')
  .replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/<br\s*\/?>/gi, ', ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/\s*,\s*(,\s*)+/g, ', ').replace(/^[\s,]+|[\s,]+$/g, '').trim();
const field = (box, f) => { const m = new RegExp('\\|\\s*' + f + '\\s*=([\\s\\S]*?)(?=\\n\\s*\\|\\s*[a-z_ ]+\\s*=|\\n\\}\\})', 'i').exec(box); return m ? m[1] : ''; };
const facts = new Map();
const titles = [...pick.keys()];
for (let i = 0; i < titles.length; i += 50) {
  const j = await api({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: titles.slice(i, i + 50).join('|') });
  const back = new Map(); for (const r of j.query.redirects || []) back.set(r.to, [...(back.get(r.to) || []), r.from]); // 2つの名前が1つのページに転送される物も（The Rivalry・The Competition）
  for (const p of Object.values(j.query.pages)) {
    const w = p.revisions?.[0]?.slots?.main?.['*'] || '';
    const put = f => { for (const t of [...(back.get(p.title) || []), p.title]) if (pick.has(t)) facts.set(t, { ...f }); };
    // 欄の形が違うクエスト：神器（Unlocking a Myth）・かばん拡張（The Gobbiebag）・クポフリートの秘術（Kupofried's ～ Moogle Magic）
    let t = /\{\{UnlockingMyth\|([^|}]*)\|([^|}]*)\|([^|}]*)\|([^|}]*)\}\}/.exec(w);
    if (t) { put({ npc: 'Zalsuhm', zone: 'Lower Jeuno', loc: '(H-9)', req: `${t[4]} Lv75`, prereq: '', reward: t[2], rep: false }); continue; }
    if (/\{\{Gobbiebag Quest/.test(w)) { const g = f => clean((new RegExp('\\|' + f + '=([^\\n]*)').exec(w) || [])[1]); put({ npc: 'Bluffnix', zone: 'Lower Jeuno', loc: '', req: g('reputation') ? `Jeuno Fame ${g('reputation')}` : '', prereq: g('previous quest'), reward: g('slots') ? `Inventory ${g('slots')}` : '', rep: false }); continue; }
    t = /\{\{MogWS\s*\|\s*WS\s*=\s*([^\n|]*)/.exec(w);
    if (t) { put({ npc: 'Kupofried', zone: 'Mog House', loc: '', req: '', prereq: '', reward: t[1].trim(), rep: false }); continue; }
    const at = w.search(/\{\{\s*Quest\s*\n/);
    if (at < 0) continue; // NPC・一覧のページ
    const box = w.slice(at, w.indexOf('\n}}', at) + 3);
    // 依頼する人と場所：最初の1つ（<br> や * の前）の中のリンクのうち、エリアの名前（data/zones.lua）の物を場所、そうでない最初の物を人に
    const first = field(box, 'startnpc').split(/<br\s*\/?>|\n\s*\*|''or''/i)[0];
    const links = [...first.matchAll(/\{\{Location\|([^|}]+)|\[\[([^\]|]+)/gi)].map(m => (m[1] || m[2]).trim());
    const zone = ZONE.get(zk(links.find(l => ZONE.has(zk(l))) || '')) || '', npc = (links.find(l => !ZONE.has(zk(l)) && !/^(File|Image):/i.test(l)) || '').replace(/\s*\((S|A|U\d?)\)$/, '');
    const grid = /\b([A-Z]-\d{1,2})\b/.exec(first);
    let reward = field(box, 'reward').replace(/\{\{\{!\}\}[\s\S]*$/, '').replace(/''0 to 1 of the following:''/, '').replace(/\n\s*\*+/g, ', ');
    const rep = /^\s*yes/i.test(clean(field(box, 'repeatable')));
    put({
      npc: npc.slice(0, 60), zone, loc: grid ? `(${grid[1]})` : '',
      req: clean(field(box, 'requirements')).replace(/\bReputation\b/g, 'Fame').replace(/^None$/i, '').slice(0, 1500),
      prereq: clean(field(box, 'previous').replace(/\n\s*\*+/g, ', ')).replace(/^(Quest|Mission)s?:\s*,?\s*/i, '').replace(/^None$/i, '').slice(0, 1500),
      reward: clean(reward).replace(/^None$/i, '').slice(0, 1500), rep,
    });
  }
  await sleep(300);
}
console.log('クエストのページ', facts.size, '（除いたページ）', titles.filter(t => !facts.has(t)).join(' | '));

// ── 3. 日本語名（用語辞典の記事名読みで確かめる）
const prev = !process.argv.includes('--fresh') && fs.existsSync(OUT) ? new Map(JSON.parse(fs.readFileSync(OUT, 'utf8')).areas.flatMap(a => a.list.map(q => [q.en, q]))) : new Map();
const jobs = readLua('data/jobs.lua');
const zoneJa = s => { const z = [...zones.values()].find(z => z.en === 'Abyssea - ' + s) || [...zones.values()].find(z => z.en === s); return z?.ja || ''; };
const jobJa = s => [...jobs.values()].find(j => j.en === s)?.ja || '';
const memo = new Map();
const article = async id => {
  const h = await retry(async () => (await fetch(`https://wiki.ffo.jp/html/${id}.html`, { headers: UA })).text()); await sleep(250);
  const yomi = (/id="offcanvasYomi"[\s\S]*?offcanvas-body[^>]*>\s*([^<]*)/.exec(h) || [])[1] || '';
  const t = ((/<h1 class="title">([^<]*)/.exec(h) || [])[1] || '').trim();
  return { t, en: yomi.split('/').slice(1).map(s => k(s.replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&'))) };
};
const ffo = async (en, q = en) => { // q＝検索する語（英語で埋もれる物は日本語の候補で引き、記事名読みの英語名で確かめる）
  const mk = q + '\t' + en;
  if (memo.has(mk)) return memo.get(mk);
  let res = null;
  const r = await retry(() => fetch('https://wiki.ffo.jp/search.cgi?' + new URLSearchParams({ CCC: '愛', Command: 'Search', qf: q, order: 'match', ffotype: 'title', type: 'title' }), { headers: UA, redirect: 'manual' })); await sleep(250);
  const ids = r.status === 302 ? [/html\/(\d+)\.html/.exec(r.headers.get('location') || '')?.[1]] : [...(await r.text()).matchAll(/href="https:\/\/wiki\.ffo\.jp\/html\/(\d+)\.html"/g)].map(m => m[1]);
  // 同じ読みの記事が2つ（「アビセアの覇者」と「アビセアの覇者（クエスト）」など）なら、（クエスト）の付く方
  const hits = [];
  for (const id of [...new Set(ids.filter(Boolean))].slice(0, 6)) { const a = await article(id); if (a.en.includes(k(en))) hits.push({ id: +id, t: a.t }); }
  const h = hits.find(x => /クエスト/.test(x.t)) || hits[0];
  if (h) res = { ja: h.t.replace(/\s*[（(]クエスト[)）]$/, ''), ffo: h.id };
  memo.set(mk, res);
  return res;
};
// 名前が決まった形の物（どれも用語辞典の記事の中身で確かめた物。12/10）
// ・ワークスコール（Coalition Assignments）「Gather: Ceizak Battlegrounds」＝区分の記事（素材調達＝記事名読み「そざいちょうたつ/Gather」）の中の「素材調達：ケイザック古戦場」の形
// ・ドミニオンオプス＝記事 22607 の「ドミニオンオプス No.X～○○編」の形（○○編の記事 23525〜23527 の記事名読み Dominion Op （Altepa） など）
// ・かばん拡張＝記事 1546 の表（1〜5＝ゴブリンのかばん1〜5、6〜9＝ヨバクリのかばん1〜4、10＝ゴウツバクリのかばん）
// ・クポフリートの秘術＝記事 30062 の表「クポフリートの秘術＜片手剣＞（Kupofried's Sword Moogle Magic）」
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const DOM = { Altepa: 'アルテパ', Grauberg: 'グロウベルグ', Uleguerand: 'ウルガラン' };
const kupo = new Map();
{ const h = (await (await fetch('https://wiki.ffo.jp/html/30062.html', { headers: UA })).text()).replace(/<[^>]+>/g, ' ').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ');
  for (const m of h.matchAll(/クポフリートの秘術 ＜ ([^＞]+?) ＞ \( (Kupofried ?'s [A-Za-z0-9 -]+? Moogle Magic)\)/g)) kupo.set(k(m[2]), `クポフリートの秘術＜${m[1].trim()}＞`); }
// ワークスコールの13区分の日本語の候補（記事 28108「ワークスコール一覧」の表。数とワークスが英語の区分と合う）。当てるのは記事名読みで英語名を確かめてから
// 必ず日本語の候補から先に引く。英語から引くと Clear が「クリア」、Survey が「アンケート」の記事（一般の言葉）に当たる（2026-12-26まで17件が誤っていた）
const VERB = { Procure: '資材調達', Clear: '進路確保', Preserve: '治安維持', Patrol: '巡回警備', Provide: '拠点物資', Deliver: '資材宅配', Support: '戦線物資', Survey: '地脈調査', Analyze: '素材探究', Gather: '素材調達', Recover: '物品捜索', Research: '生態研究', Boost: '開拓応援' };
const special = async en => {
  let m = /^(Analyze|Boost|Clear|Deliver|Gather|Patrol|Preserve|Procure|Provide|Recover|Research|Support|Survey): (.+)$/.exec(en);
  if (m) { const v = await ffo(m[1], VERB[m[1]]) || await ffo(m[1]), z = [...zones.values()].find(z => z.en === m[2])?.ja; return v && z ? { ja: `${v.ja.replace(/[（(][^）)]*[）)]$/, '')}：${z}`, ffo: v.ffo } : null; } // 記事名「治安維持（ワークスコール）」の後ろ書きは外す
  m = /^Dominion Op (\d+) \((\w+)\)$/.exec(en);
  if (m && DOM[m[2]]) return { ja: `ドミニオンオプス No.${+m[1]}～${DOM[m[2]]}編`, ffo: 22607 };
  m = /^The Gobbiebag Part ([IVX]+)$/.exec(en);
  if (m) { const i = ROMAN.indexOf(m[1]) + 1; if (i > 0) return { ja: i <= 5 ? `ゴブリンのかばん${i}` : i <= 9 ? `ヨバクリのかばん${i - 5}` : 'ゴウツバクリのかばん', ffo: 1546 }; }
  const ke = k(en.replace('H2H', 'Hand-to-Hand')); // ウィキは H2H、用語辞典は Hand-to-Hand
  if (kupo.has(ke)) return { ja: kupo.get(ke), ffo: 30062 };
  // 記事 2750「意地・根性」（記事名読み いじ/こんじょう/The Rivalry/The Competition。意地の依頼者はギャリッジョ、根性はジューレ）
  if (en === 'The Rivalry') return { ja: '意地', ffo: 2750, npc: 'Gallijaux' };
  if (en === 'The Competition') return { ja: '根性', ffo: 2750, npc: 'Joulet' };
  return null;
};
const out = new Map();
let n = 0;
for (const [title, [key, aja]] of pick) {
  const f = facts.get(title); if (!f) continue;
  const en = strip(title);
  let ja = '', id = 0;
  const p = prev.get(en);
  const sp = await special(en);
  if (en === 'The Kind Cardian') f.zone = 'Lower Jeuno'; // ウィキのクエストのページだけが上層。人物のページと用語辞典は下層
  if (en === 'In the Land of the Blind') f.loc = '(J-7)'; // 公式の告知（2015年9月）と用語辞典は J-7、ウィキは J-8
  if (sp) { ja = sp.ja; id = sp.ffo; if (sp.npc) f.npc = sp.npc; }
  else if (p && p.ja) { ja = p.ja; id = p.ffo || 0; }
  else {
    const m = /^(.*?) \(([^)]+)\)$/.exec(en);
    const hit = await ffo(en) || (m && await ffo(m[1]));
    if (hit) {
      const sfx = m && !(await ffo(en)) ? (jobJa(m[2]) || zoneJa(m[2])) : '';
      if (!m || (await ffo(en)) || sfx) { ja = hit.ja + (sfx ? `（${sfx}）` : ''); id = hit.ffo; }
    }
  }
  if (!out.has(key)) out.set(key, { key, ja: aja, list: [] });
  out.get(key).list.push({ en, ja, ffo: id, ...f, ...(locked.has(title) ? { locked: true } : {}) });
  if (++n % 25 === 0) console.log(n, '件', en, '→', ja || '（英語のまま）');
}
// 手で足したクエスト（hand:1。エミネンス・レコードクエスト2の7件など、ウィキのクエストの区分に無い物）は残す
if (fs.existsSync(OUT)) for (const a of JSON.parse(fs.readFileSync(OUT, 'utf8')).areas) for (const q of a.list) if (q.hand && out.has(a.key) && !out.get(a.key).list.some(x => x.en === q.en)) out.get(a.key).list.push(q);
const areas = [...out.values()];
fs.writeFileSync(OUT, JSON.stringify({ source: 'https://ffxiclopedia.fandom.com/', license: 'CC BY-SA 3.0', made: new Date().toISOString().slice(0, 10), areas }, null, 0).replace(/\{"en"/g, '\n{"en"') + '\n');
console.log(areas.map(a => `${a.ja}${a.list.length}（日本語${a.list.filter(q => q.ja).length}）`).join(' '));
