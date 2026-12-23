// ミッションの受ける所・条件・報酬・称号：FFXIclopedia（CC BY-SA 3.0）の各ミッションのページの頭の情報の箱を集める → tools/missions/raw.json（手元の控え。公開しない）
// 手で回す（毎日の組み立てでは回さない）。使い方：node tools/missions/fetch.mjs
// 次に node tools/missions/make.mjs で、取れた欄だけを src/missions_fill.json にする
// ・ミッションのページとみなすのは、頭に {{Mission}}・{{Assault Mission}}（アサルト）・{{Campaign Ops}}（カンパニエ）の箱があるページだけ（アビセアの組だけは、ウィキでクエスト扱いなので {{Quest}} の箱）
//   （同じ名前のクエスト・地名・曖昧さ回避のページは拾わない）。
// ・名前の当て方：1) 英語名そのまま と「英語名 (Mission)」（転送も追う） 2) 当たらない物は、その組のウィキの区分（Category:San d'Oria Missions など。下の CAT）の
//   （国のミッションは「英語名 (San d'Oria)」、カンパニエは「… (S)」を「… (San d'Oria)」にした題、アビセアは「英語名 (Quest)」も）
//   ページ名から、前書き（「Aht Urhgan Mission 2: 」など）・後ろ書き（「(Mission)」など）を外して英数字だけで照らす。
// ・どちらの当て方でも、ページがその組の区分に入っている時だけ採る。
// ・控えに置くのは、ページの頭から最初の見出し（== Walkthrough == など）の前まで＝箱の所だけ。手順・攻略の文は取らない。
// 形：{ "組のkey:no": [ページ名, 箱の種類（Mission／Assault Mission／Campaign Ops／Quest）, 頭の文] }
import fs from 'node:fs';
const Q = JSON.parse(fs.readFileSync('data/quests.json', 'utf8'));
const list = Q.missions.flatMap(g => g.list.filter(m => m.en && !/[|#<>\[\]{}]/.test(m.en)).map(m => ({ id: g.key + ':' + m.no, key: g.key, en: m.en })));
const API = 'https://ffxiclopedia.fandom.com/api.php';
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const sleep = ms => new Promise(res => setTimeout(res, ms));
const api = async p => { for (let tries = 0; tries < 3; tries++) { try { return await (await fetch(API + '?' + new URLSearchParams({ format: 'json', ...p }), { headers: H })).json(); } catch (e) { await sleep(3000); } } return null; };
const BOX = /\{\{\s*(Mission|Assault Mission|Campaign Ops|Quest)\s*[\n|]/i;
const KIND = { mission: 'Mission', 'assault mission': 'Assault Mission', 'campaign ops': 'Campaign Ops', quest: 'Quest' };
// 組ごとに、合うはずの箱の種類（アサルトの名前で本編のミッションを拾わない、など）
// アビセアの組は、ウィキではクエストの扱い（Category:Abyssea Quests・{{Quest}} の箱）なので、この組だけ {{Quest}} を採る
const want = key => (key === 'assault' ? 'Assault Mission' : key === 'campaign' ? 'Campaign Ops' : key === 'abyssea' ? 'Quest' : 'Mission');
const head = w => { const at = w.search(BOX); if (at < 0) return null; const cut = w.slice(at).search(/\n=+[^=\n]+=+[ \t]*\n/); return [KIND[BOX.exec(w)[1].toLowerCase()], w.slice(0, cut < 0 ? at + 4000 : at + cut).slice(0, 6000)]; };
// 組ごとのウィキの区分。ページがその区分に入っている時だけ採る（別の組の同じ名前のミッションを拾わない。例：モグ祭りの組の名前でシャントット帝国のページ）
const CAT = { sandy: "San d'Oria Missions", bastok: 'Bastok Missions', windurst: 'Windurst Missions', roz: 'Rise of the Zilart Missions', cop: 'Chains of Promathia Missions', toau: 'Treasures of Aht Urhgan Missions',
  wotg: 'Wings of the Goddess Missions', acp: 'A Crystalline Prophecy Missions', mkd: "A Moogle Kupo d'Etat Missions", asa: 'A Shantotto Ascension Missions', abyssea: 'Abyssea Quests', adoulin: 'Seekers of Adoulin Missions',
  rov: "Rhapsodies of Vana'diel Missions", tvr: 'The Voracious Resurgence Missions', assault: 'Assault Missions', campaign: 'Campaign Operations' };
const members = async c => { const all = []; let cont = {}; for (;;) { const j = await api({ action: 'query', list: 'categorymembers', cmtitle: 'Category:' + c, cmlimit: '500', cmnamespace: '0', ...cont }); if (!j || !j.query) return all; all.push(...j.query.categorymembers.map(x => x.title)); if (!j.continue) return all; cont = j.continue; await sleep(400); } };
const inCat = {}; for (const g of Q.missions) { inCat[g.key] = new Set(CAT[g.key] ? await members(CAT[g.key]) : []); await sleep(400); }
// どの組の区分にも入っていないが、大もとの区分 Category:Missions にはあるページ（2つの組にまたがる「The Last Verse」など）は採る
const anyCat = new Set(Object.values(inCat).flatMap(x => [...x])); const top = new Set(await members('Missions'));
const okCat = (key, t) => inCat[key].has(t) || (key !== 'abyssea' && !anyCat.has(t) && top.has(t));
const out = {};
// ページ名の組 → 本文。名前50件ずつ
const pages = async titles => {
  const got = new Map(); // 頼んだ名前 → [ページ名, 本文]
  for (let i = 0; i < titles.length; i += 50) {
    const part = titles.slice(i, i + 50);
    const r = await api({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: part.join('|') });
    if (!r || !r.query) continue;
    const norm = new Map((r.query.normalized || []).map(n => [n.from, n.to])); const red = new Map((r.query.redirects || []).map(n => [n.from, n.to]));
    const byT = new Map(Object.values(r.query.pages).filter(p => p.revisions).map(p => [p.title, p.revisions[0].slots.main['*']]));
    for (const t0 of part) { let t = norm.get(t0) || t0; t = red.get(t) || t; const s = byT.get(t); if (s) got.set(t0, [t, s]); }
    if ((i / 50) % 5 === 0) console.log(i, '/', titles.length);
    await sleep(400);
  }
  return got;
};
const take = (m, hit) => { if (!hit || out[m.id]) return; const h = head(hit[1]); if (h && h[0] === want(m.key) && okCat(m.key, hit[0])) out[m.id] = [hit[0], h[0], h[1]]; };
// ── 1. 英語名そのまま・「英語名 (Mission)」
// 国のミッションは「Magicite (San d'Oria)」、カンパニエは「Smokescreen II (S)」→「Smokescreen II (San d'Oria)」の題もある
const NAT = { sandy: "San d'Oria", bastok: 'Bastok', windurst: 'Windurst', S: "San d'Oria", B: 'Bastok', W: 'Windurst' };
const cand = m => { const c = /^(.*) \(([SBW])\)$/.exec(m.en);
  return m.key === 'campaign' ? [m.en, ...(c ? [`${c[1]} (${NAT[c[2]]})`] : [])] : [m.en, `${m.en} (Mission)`, ...(NAT[m.key] ? [`${m.en} (${NAT[m.key]})`] : []), ...(m.key === 'abyssea' ? [`${m.en} (Quest)`] : [])]; };
const g1 = await pages([...new Set(list.flatMap(cand))]);
for (const m of list) for (const t of cand(m)) take(m, g1.get(t));
console.log('1回目', Object.keys(out).length, '/', list.length);
// ── 2. 当たらない物は、区分のページ名から探す
const k = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
const strip = t => t.replace(/^[A-Za-z' ]*Mission \d+(?:-\d+)*\s*[:\-]\s*/, '').replace(/\s*\((?:Mission|Assault|Campaign|[A-Za-z' ]+ Mission)\)$/, '');
const rest = list.filter(m => !out[m.id]);
if (rest.length) {
  const byK = {}; // 組 → 英数字だけの名前 → ページ名（2つ以上のページが同じ名前になる物は使わない）
  for (const g of Q.missions) { const b = byK[g.key] = new Map(); for (const t of inCat[g.key]) for (const kk of new Set([k(t), k(strip(t))])) b.set(kk, b.has(kk) && b.get(kk) !== t ? '' : t); }
  const pick = new Map(rest.map(m => [m, byK[m.key].get(k(m.en)) || '']).filter(x => x[1]));
  const g2 = await pages([...new Set(pick.values())]);
  for (const [m, t] of pick) take(m, g2.get(t));
}
fs.writeFileSync('tools/missions/raw.json', JSON.stringify(out));
console.log('ページあり', Object.keys(out).length, '/', list.length);
for (const g of Q.missions) console.log(' ', g.key, g.list.filter(m => out[g.key + ':' + m.no]).length, '/', g.list.length);
const miss = list.filter(m => !out[m.id]); if (miss.length) console.log('ページ無し：', miss.map(m => m.id + ' ' + m.en).join(' / '));
