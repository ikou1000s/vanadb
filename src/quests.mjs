// クエスト・ミッションのチェックリスト（data/quests.json＝Journal-FFXI-JP・GPL-3.0 から名前・場所・NPC・条件・報酬だけ）
import { assaultParts } from './assault.mjs';
import { fixQuests, JA_FIX } from './quest_fix.mjs';
import { WHOLE, PART, CELLS } from './quest_req.mjs'; import { campaign } from './campaign.mjs'; import { MITEMS } from './mission_items.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';

export function writeQuests(ctx) {
  const { items, JOB_LIST, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile } = ctx;
  const file = path.join(DATA, 'quests.json');
  if (!fs.existsSync(file)) return { home: '', urls: [], counts: { quests: 0, missions: 0 } };
  const Q = fixQuests(JSON.parse(fs.readFileSync(file, 'utf8')));
  fs.mkdirSync(path.join(SITE, 'data'), { recursive: true }); fs.copyFileSync(file, path.join(SITE, 'data', 'quests.json')); // GPL-3.0：使った形のデータも公開する
  // 元データに無いクエスト（ジュノ・アビセア・アドゥリンなど）を外のウィキ FFXIclopedia（CC BY-SA 3.0）から足す（src/quests_wiki.json・tools/quests/make.mjs が作る。12/10 ボス「項目は全部載せる勢いに」）。
  // 元データにある名前は足さない。区分が元データに無い物（アビセア・アドゥリン）は後ろに足す。足した分の行には※と出典の注記
  const wfile = path.join(path.dirname(DATA), 'src', 'quests_wiki.json');
  const W = fs.existsSync(wfile) ? JSON.parse(fs.readFileSync(wfile, 'utf8')) : { areas: [] };
  if (W.areas.length) fs.copyFileSync(wfile, path.join(SITE, 'data', 'quests_wiki.json')); // CC BY-SA 3.0：足した分のデータも公開する
  const qk = s => (s || '').replace(/\s*\((Quest|Jeuno|Abyssea)\)$/, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  // 元データの「Weight of Your Limits」は、外のウィキの「The Weight of Your Limits」と同じクエスト（日本語名・相手・場所が同じ）。条件のあるウィキの方だけ残す（2026-12-26）
  if (W.areas.some(x => x.list.some(q => q.en === 'The Weight of Your Limits'))) for (const a of Q.quests) a.list = a.list.filter(q => q.en !== 'Weight of Your Limits');
  const seen = new Set(Q.quests.flatMap(a => a.list.map(q => qk(q.en))));
  for (const wa of W.areas) {
    let a = Q.quests.find(x => x.key === wa.key);
    if (!a) { a = { key: wa.key, ja: wa.ja, list: [] }; Q.quests.push(a); }
    for (const q of wa.list) if (!seen.has(qk(q.en))) { seen.add(qk(q.en)); a.list.push({ ...q, wiki: true }); }
  }
  // どちらの元にも無いクエスト（用語辞典 37915）：セイレーンの召喚契約
  { const a = Q.quests.find(x => x.key === 'adoulin'); if (a && !seen.has(qk('The Silent Forest'))) a.list.push({ en: 'The Silent Forest', ja: '静かなる森', ffo: 37915, npc: 'Levil', zone: 'Western Adoulin', loc: '(E-8)', req: 'アドゥリンミッション「若き指導者」と、星唄ミッション第3章「すべてが星の唄となる」を終えて、フェイス「アシェラ」を覚えていること', prereq: '', reward: "Ability to summon Siren or, Ligeia Scythe or, Ligeia Ring or, Ligeia Sash or, 10,000 bayld", rep: true }); }
  fixQuests({ quests: Q.quests }); { const have = new Set(Q.quests.flatMap(a => a.list.map(x => a.key + '|' + x.en))), no = Object.keys(JA_FIX).filter(k => !have.has(k)); if (no.length) console.log('題名の直し：見つからないクエスト', no.join('、')); }
  // 各クエストの欄を外のウィキ（FFXIclopedia の {{Quest}} の欄）から補う（src/quests_fill.json・tools/quests/fill.mjs。12/15 ボス「取り敢えず情報を増やしていく」）：
  // 持っていく物・もらえる称号・次のクエストと、元データで空だった条件・前提・報酬。補った欄には※
  const ffile = path.join(path.dirname(DATA), 'src', 'quests_fill.json');
  const F = fs.existsSync(ffile) ? JSON.parse(fs.readFileSync(ffile, 'utf8')).q : {};
  if (Object.keys(F).length) fs.copyFileSync(ffile, path.join(SITE, 'data', 'quests_fill.json')); // CC BY-SA 3.0：補った分のデータも公開する
  // 「Ripe starfruit」は、英語名が同じで日本語名の違うだいじなものが2つある（1143＝モグ祭りの夜の「熟れた」、1591＝アビセアの「新鮮な」）。このクエストのは後の方（用語辞典 20629・2026-12-27）
  if ((F['His Box, His Beloved'] || {}).items === 'Ripe starfruit') F['His Box, His Beloved'].items = 'Ripe starfruit (Abyssea)';
  for (const a of Q.quests) for (const q of a.list) { const x = F[q.en]; if (!x) continue; q.fill = {};
    for (const k of ['req', 'prereq', 'reward']) if (!q[k] && x[k]) { q[k] = x[k]; q.fill[k] = 1; }
    for (const k of ['items', 'title', 'next']) if (x[k]) q[k] = x[k]; }
  // 一覧に座標が無い時は、進め方（src/quest_steps.json）の最初に話す所の座標で補う（依頼する人とエリアが同じ物だけ。2026-12-26）
  { const sF = path.join(path.dirname(DATA), 'src', 'quest_steps.json'), zF = path.join(DATA, 'zones.lua'); if (fs.existsSync(sF) && fs.existsSync(zF)) { const ST0 = JSON.parse(fs.readFileSync(sF, 'utf8')), zk = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, ''), zE = new Map([...readLua(zF).values()].map(z => [z.id, zk(z.en)]));
    for (const a of Q.quests) for (const q of a.list) { if (/[A-P]-\d/.test(q.loc || '') || !q.npc || !q.zone) continue; const t = ST0[a.key + ':' + q.en], h = t && t.s.find(x => x[2] && x[3] === q.npc && zE.get(+x[1]) === zk(q.zone)); if (h) q.loc = ((q.loc || '') + ` (${h[2]})`).trim(); } } }
  // 名声の条件が今の値と違う・抜けているクエストを直す（元データと外のウィキには緩和の前の値などが残っている）。数は FF11用語辞典の地域ごとの一覧（ジュノ 25170・サンドリア 23789・バストゥーク 25131・ウィンダス 25169 ほか）と
  // 個別の記事の両方を見て、個別の記事に名声ランクがはっきり書いてある物だけ（12/19）。元の文の「Fame 4」の数だけを替え、ほかの条件は残す。無い物は後ろに足す
  const REQ_FIX = { 'ゴブリンのかばん5': 3, 'ヨバクリのかばん1': 3, 'ヨバクリのかばん2': 3, 'ヨバクリのかばん3': 3, 'ヨバクリのかばん4': 4, 'ゴウツバクリのかばん': 4,
    '天晶堂入会': 3, 'やさしいカカシ': 4, 'アンチーク・コレクター': 3, 'タルットカード収集': 3, 'マイ占い玉を作ろう！': 3, '署名を集めろ': 4,
    '見習い登用試験2': 2, '総長講話会': 1, '北の地の秘法': 5, '魔法屋のチラシ': 1, '幸せのさじ加減': 4, '11人目の真実': 2, '決別': 3,
    '星降る丘': 1, 'スターオニオンズ危機一髪': 4, 'ヤクソク': 7, '天からの贈り物': 2, '死神のまなざし': 3, '港の落とし物': 1, '腹が減ったはただの建前': 2,
    '夜に隠れて': 3, 'じじいへの差し入れ': 3, '火の試練・改': 2, '水の試練・改': 2, '風の試練・改': 2 }; // 2026-12-31（用語辞典 5201・29078・6092・5418・11429）
  const FIX_QAREA = { '火の試練・改': 'Kazham', '水の試練・改': 'Norg', '風の試練・改': 'Rabao' };
  const FIX_AREA = { sandoria: "San d'Oria", bastok: 'Bastok', windurst: 'Windurst', jeuno: 'Jeuno', adoulin: 'Adoulin' };
  // 受ける場所の誤り（用語辞典 10167・1000 は商業区。2026-12-20）
  for (const a of Q.quests) for (const q of a.list) if (q.ja === '力と覚悟') { q.zone = 'Bastok Markets'; q.loc = 'Bastok Markets (F-9)'; }
  // 座標の誤り（用語辞典 30520・BG-wiki とも K-7。2026-12-20）
  for (const a of Q.quests) for (const q of a.list) if (q.ja === '新魔法フェイス（バストゥーク）') q.loc = 'Port Bastok (K-7)';
  const fixLeft = new Set(Object.keys(REQ_FIX));
  for (const a of Q.quests) for (const q of a.list) { const r = REQ_FIX[q.ja]; if (!r || a.key === 'abyssea') continue; fixLeft.delete(q.ja);
    q.req = /Fame\s*:?\s*[\d?]/.test(q.req || '') ? q.req.replace(/Fame\s*:?\s*[\d?]/, `Fame ${r}`) : [q.req, `${FIX_QAREA[q.ja] || FIX_AREA[a.key] || ''} Fame ${r}`.trim()].filter(Boolean).join(', '); }
  if (fixLeft.size) console.log('名声の条件の直し：見つからないクエスト', [...fixLeft].join('、'));
  const urls = [];
  const write = (rel, html) => { const f = path.join(SITE, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); urls.push(`${ORIGIN}/${rel}`); };
  const crumb = (...p) => `<p class="crumb"><a href="${BASE}">トップ</a>${p.map(x => ` › ${x}`).join('')}</p>`;
  const ffo = ja => `https://wiki.ffo.jp/search.cgi?CCC=%E6%84%9B&amp;Command=Search&amp;qf=${encodeURIComponent(ja)}&amp;order=match&amp;ffotype=title&amp;type=title`;
  // 英語名 → 日本語（エリア・アイテム・ジョブ・クエスト）
  const zones = fs.existsSync(path.join(DATA, 'zones.lua')) ? readLua(path.join(DATA, 'zones.lua')) : new Map();
  const zkey = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const zoneJa = new Map([...zones.values()].filter(z => z.en && z.ja).map(z => [zkey(z.en), z.ja]));
  zoneJa.set(zkey('Other Locations'), 'そのほかの場所'); zoneJa.set(zkey('Mog House'), 'モグハウス'); zoneJa.set(zkey('Multi-Nation'), '各国');
  const itemByEn = new Map();
  for (const [id, it] of items) if (it.en && it.ja && it.ja !== '.' && it.category !== 'Gil') { const k = it.en.toLowerCase(); if (!itemByEn.has(k)) itemByEn.set(k, id); }
  for (const [id, it] of items) if (it.enl && it.ja && it.ja !== '.' && it.category !== 'Gil') { const k = it.enl.toLowerCase(); if (!itemByEn.has(k)) itemByEn.set(k, id); }
  // 長い英語名（enl）から量の言葉（piece of・set of・chunk of など）と「fishing」を外した名前でも引く（12/15・Mahogany Lumber→マホガニー材、Chocobo Blinkers→チョコボブリンカー、Broken Mithran Rod→折れたミスラ式釣竿）。名前が2つの品に当たる物は使わない
  const itemByShort = new Map(), shortDup = new Set();
  for (const [id, it] of items) if (it.enl && it.ja && it.ja !== '.' && it.category !== 'Gil') {
    const l = it.enl.toLowerCase(), s1 = l.replace(/^[a-z]+ of (?=.)/, '');
    for (const k of new Set([s1, s1.replace(/ fishing rod/, ' rod'), l.replace(/ fishing rod/, ' rod')])) if (k !== l && !itemByEn.has(k)) { if (itemByShort.has(k) && itemByShort.get(k) !== id) shortDup.add(k); else itemByShort.set(k, id); }
  }
  for (const k of shortDup) itemByShort.delete(k);
  const itemOf1 = k => itemByEn.get(k) || itemByShort.get(k);
  const itemOf = x => { const k = x.toLowerCase().trim(); return itemOf1(k) || itemOf1(k.replace(/s$/, '')) || itemOf1(k.replace(/es$/, '')); };
  const titles = fs.existsSync(path.join(DATA, 'titles.lua')) ? readLua(path.join(DATA, 'titles.lua')) : new Map();
  // だいじなもの（持っていく物の欄。英語名で日本語に）
  const kis = fs.existsSync(path.join(DATA, 'key_items.lua')) ? readLua(path.join(DATA, 'key_items.lua')) : new Map();
  const kiByEn = new Map(); for (const k of kis.values()) if (k.en && k.ja) { const kk = zkey(k.en); if (!kiByEn.has(kk)) kiByEn.set(kk, k.ja); }
  if (kis.get(1591)) kiByEn.set(zkey('Ripe starfruit (Abyssea)'), kis.get(1591).ja);
  const titleByEn = new Map(); for (const t of titles.values()) if (t.en && t.ja && t.id) { const k = zkey(t.en); if (!titleByEn.has(k)) titleByEn.set(k, t); }
  // クエスト・ミッションで手に入る、だいじなもの・称号（2026-12-23 ボス「クエストとミッションの一覧にも入手方法を」）。
  // だいじなもの・称号の入手方法の表（src/ki_obtain.json・src/title_obtain.json＝FFXIclopedia の各ページのクエスト・ミッションの欄）を逆に引く
  const gkey = n => zkey(String(n).replace(/\s*\((mission|quest)\)\s*$/i, '').replace(/^.*\bmission \d+(-\d+)?:\s*/i, '').replace(/^(the|a|an) /i, ''));
  const gotOf = (file, val) => { const m = new Map(); const f = path.join(DATA, '..', 'src', file); if (!fs.existsSync(f)) return m;
    for (const [id, o] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) { const v = val(Number(id)); if (!v) continue; for (const n of [...o[0], ...o[1]]) { const k = gkey(n); if (!k) continue; if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(v)) m.get(k).push(v); } }
    return m; };
  const kiGot = gotOf('ki_obtain.json', id => (kis.get(id) || {}).ja ? esc(kis.get(id).ja) : '');
  const tiGot = gotOf('title_obtain.json', id => { const t = titles.get(id); return t && t.ja ? `<a href="${BASE}titles.html#r-${t.id}">${esc(t.ja)}</a>` : ''; });
  const some = (l, n = 4) => l.slice(0, n).join('・') + (l.length > n ? ` ほか${l.length - n}件` : '');
  const gotKi = en => { const l = kiGot.get(gkey(en)); return l ? some(l) : ''; };
  const gotTi = en => { const l = tiGot.get(gkey(en)); return l ? some(l) : ''; };
  const gotNote = '<p class="note">「だいじなもの」と、◆の付いた「称号」は、FFXIclopedia（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Key_Items" rel="noopener" target="_blank">Category:Key Items</a>・<a href="https://ffxiclopedia.fandom.com/wiki/Category:Titles" rel="noopener" target="_blank">Category:Titles</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の各ページにある、クエスト・ミッションの欄から逆に引いた物です（途中で手に入り、後で無くなる物も含みます。分かる物だけ）。この部分は同じ CC BY-SA 3.0 で使えます。</p>';
  const jobByEns = new Map(JOB_LIST.map(j => [j.ens, j.ja]));
  const jobByEn = new Map(JOB_LIST.map(j => [j.en.toLowerCase(), j.ja]));
  const questJa = new Map(Q.quests.flatMap(a => a.list.map(q => [q.en, q.ja])));
  const zoneTxt = z => zoneJa.get(zkey(z)) || z;
  const locTxt = (zone, loc) => { const g = /\(([A-Z]-\d+)\)/.exec(loc || ''); return esc(zoneTxt(zone)) + (g ? ` <span class="grid">${g[1]}</span>` : ''); };
  // 国名（外のウィキの行は「Jeuno Fame 4」の形）
  const NATION = [["San d'Oria", 'サンドリア'], ['Bastok', 'バストゥーク'], ['Windurst', 'ウィンダス'], ['Jeuno', 'ジュノ'], ['Adoulin', 'アドゥリン'], ['Aht Urhgan', 'アトルガン']];
  const reqTxt0 = r => esc(NATION.reduce((t, [e, j]) => t.replace(new RegExp(e + '(?= Fame)', 'g'), j), r)).replace(/Lv\.?\s?(\d+)\+/g, 'Lv$1以上').replace(/\b([A-Z]{3})\b/g, (m, c) => jobByEns.get(c) || m).replace(/Fame/g, '名声').replace(/Rank/g, 'ランク');
  // 条件の欄を「,」ごとに見て、決まった型だけ日本語にする（2026-12-25）。型に当たらない語は前のまま（reqTxt0）
  const SKILL_JA = new Map(); if (fs.existsSync(path.join(DATA, 'skills.lua'))) for (const s of readLua(path.join(DATA, 'skills.lua')).values()) if (s.en && s.ja) SKILL_JA.set(zkey(s.en), s.ja);
  const CITY = [...NATION, ['Selbina/Rabao', 'セルビナ・ラバオ'], ['Rabao/Selbina', 'セルビナ・ラバオ'], ['Selbina', 'セルビナ'], ['Rabao', 'ラバオ'], ['Kazham', 'カザム'], ['Norg', 'ノーグ'], ['Tenshodo', '天晶堂'], ['Bastok/Windurst', 'バストゥーク・ウィンダス'], ['home nation', '所属国']];
  const city = s => (CITY.find(([e]) => e.toLowerCase() === s.trim().toLowerCase()) || [])[1] || (jaOnlyName(zoneTxt(s.trim())) ? zoneTxt(s.trim()) : '');
  const jaOnlyName = s => /[ぁ-んァ-ヶ一-龠]/.test(s);
  const EXP = new Map(Object.entries({ 'wings of the goddess': 'アルタナの神兵', 'treasures of aht urhgan': 'アトルガンの秘宝', 'chains of promathia': 'プロマシアの呪縛', 'rise of zilart': 'ジラートの幻影', 'rise of the zilart': 'ジラートの幻影', 'seekers of adoulin': 'アドゥリンの魔境', 'vision of abyssea': '禁断の地アビセア' }));
  const COAL = ['', 'ルーキー', 'スタッフ', 'パートナー', 'アドバイザー', 'アーティスト', 'チーフ', 'マイスター', 'レジェンド'];
  const COAL_EN = { probationer: 2, disciple: 3, contributor: 4, contributer: 4, partner: 5, advisor: 6, magnate: 7, legend: 8 };
  const msName = n => { const k = zkey(n); const qn = qByZ.get(k); return qn ? qLink(qn) : msByZ.has(k) ? `<a href="${BASE}mission/${msByZ.get(k)[0]}.html">${esc(msByZ.get(k)[1])}</a>` : ''; };
  const named = t => t.replace(/\{([^}]+)\}/g, (_, n) => { if (n.startsWith('T:')) { const t = titleByEn.get(zkey(n.slice(2))); if (t) return `<a href="${BASE}titles.html#r-${t.id}">${esc(t.ja)}</a>`; } const h = msName(n) || findItem(n); if (h) return h; const sp = spellByEn.get(zkey(n)) , ws = wsByEn.get(zkey(n)); if (sp) return `<a href="${BASE}spell/${sp.id}.html">${esc(sp.ja)}</a>`; if (ws) return `<a href="${BASE}ws/${ws.id}.html">${esc(ws.ja)}</a>`; if (!namedMiss.has(n)) { namedMiss.add(n); console.log('クエスト欄の訳：名前が引けない', n); } return `「${esc(n)}」`; });
  const namedMiss = new Set();
  const cell = r => { const w = CELLS.find(([k]) => String(r || '').startsWith(k)); return w ? named(w[1]) : null; }; // 欄の全体を書き直した訳（src/quest_req.mjs の CELLS）
  const reqOne = x => { let m, h; x = x.trim();
    if (PART[x.toLowerCase()] !== undefined) return named(PART[x.toLowerCase()]);
    if (/^"[^"]+"$/.test(x) && (h = findItem(x))) return h; if ((m = /^(Pioneer's Badge) ("[^"]+")$/i.exec(x)) && findItem(m[2])) return findItem(m[1]) + '・' + findItem(m[2]);
    if ((m = /^or (.+)$/i.exec(x))) { const o = reqOne(m[1]); return o ? 'または' + o : ''; }
    if ((m = /^complete (two|three) of the following quests:$/i.exec(x))) return `次のうち${{ two: 2, three: 3 }[m[1].toLowerCase()]}つをクリア：`;
    const jb = s => jobByEn.get(s.trim().toLowerCase()) || jobByEns.get(s.trim());
    if ((m = /^(?:job |main job )?(?:level|lv\.?) ?(\d+)(\+?)(?: (?:on current job|minimum|or higher))?$/i.exec(x))) return `Lv${m[1]}以上`;
    if ((m = /^(?:level|lv\.?) ?(\d+)\+? (.+)$/i.exec(x)) && jb(m[2])) return `${jb(m[2])}Lv${m[1]}以上`;
    if ((m = /^(.+?) (?:(?:level|lv\.?) ?)?(\d+)\+?(?: minimum)?$/i.exec(x)) && jb(m[1])) return `${jb(m[1])}Lv${m[2]}以上`;
    if ((m = /^(.+?) skill (\d+)\+?(?: minimum)?$/i.exec(x)) && SKILL_JA.has(zkey(m[1]))) return `${SKILL_JA.get(zkey(m[1])).replace(/スキル$/, '')}スキル${m[2]}以上`;
    if ((m = /^(?:adventuring fellow|npc) level (\d+) minimum$/i.exec(x))) return `フェローのLv${m[1]}以上`;
    if ((m = /^level (\d+) in any craft$/i.exec(x))) return `どれかの合成スキルが${m[1]}以上`;
    if ((m = /^level cap:? (\d+)$/i.exec(x))) return `レベル制限${m[1]}`;
    if ((m = /^(?:level (\d+) fame|fame (?:level )?(\d+)\+?)$/i.exec(x))) return `名声 ${m[1] || m[2]}`;
    if ((m = /^fame (\d+) \((.+)\)$/i.exec(x)) && city(m[2])) return `${esc(city(m[2]))} 名声 ${m[1]}`;
    if ((m = /^(.+?) fame(?: rank)?:? (\d+)$/i.exec(x)) && city(m[1])) return `${esc(city(m[1]))} 名声 ${m[2]}`;
    if ((m = /^(.+?) fame:? \? \(>(\d)\)$/i.exec(x)) && city(m[1])) return `${esc(city(m[1]))} 名声 ${+m[2] + 1}以上（正確な値は不明）`;
    if ((m = /^(.+?) fame:?(?: \?)?$/i.exec(x)) && city(m[1])) return `${esc(city(m[1]))}の名声（要る値は不明）`;
    if ((m = /^(.+?) rank:? (\d+)$/i.exec(x)) && city(m[1])) return `${esc(city(m[1]))}のランク${m[2]}`;
    if ((m = /^rank (\d+) in home nation$/i.exec(x))) return `所属国のランク${m[1]}`;
    if (/^sufficient rank points$/i.test(x)) return 'ランクポイントが足りていること';
    if (/^area under beastmen control$/i.test(x)) return 'その地域が獣人支配の時';
    if ((m = /^region must be under (san d'oria|bastok|windurst) control$/i.exec(x))) return `その地域が${city(m[1])}支配の時`;
    if ((m = /^(\d)-(\d) imprimaturs?$/i.exec(x))) return `コールチケット${m[1]}〜${m[2]}枚`;
    if ((m = /^(?:(inventor|scout)'?s'? )?coalition rank (\d) ?: ?([a-z]+)(?: rank)?$/i.exec(x)) && COAL_EN[m[3].toLowerCase()] === +m[2]) return `${m[1] ? (/^inv/i.test(m[1]) ? 'インベンター・' : 'スカウト・') : ''}ワークスの評価「${COAL[+m[2]]}」`;
    if ((m = /^(.+?)(?: (?:expansion|required))$/i.exec(x)) && EXP.has(m[1].toLowerCase())) return EXP.get(m[1].toLowerCase());
    if (EXP.has(x.toLowerCase())) return EXP.get(x.toLowerCase());
    if ((m = /^(\d)-(\d) party members$/i.exec(x))) return `${m[1]}〜${m[2]}人`;
    if (/^traverser stone in inventory when checking cavernous maw$/i.test(x) && findItem('Traverser stone')) return `${findItem('Traverser stone')}を持って禁断の口を調べる`;
    if ((m = /^(.+?) not active$/i.exec(x)) && (h = msName(m[1]))) return h + 'を受けていないこと';
    if ((m = /^(.+?) active$/i.exec(x)) && (h = msName(m[1]))) return h + 'を受けている間';
    if ((m = /^flagged automatically after (?:completing )?(?:vw op\. #\d+: )?(.+)$/i.exec(x)) && (h = msName(m[1]))) return h + 'の後に自動で始まる';
    if ((m = /^(?:complete (.+?)(?: once)?\.?|(.+?) (?:completed?))$/i.exec(x)) && (h = msName((m[1] || m[2]).replace(/^.*?mission \d+(?:-\d+)?:? /i, '')))) return h + 'をクリア';
    if ((m = /^must be on the (.+?) mission\.$/i.exec(x)) && (h = msName(m[1]))) return h + 'の途中';
    if ((m = /^complete (.+?) and be on mission (.+)$/i.exec(x)) && msName(m[1]) && msName(m[2])) return msName(m[1]) + 'をクリアし、' + msName(m[2]) + 'の途中';
    if (/^no other wsnm quest active$/i.test(x)) return 'ほかのWSNMのクエストを受けていないこと';
    if (/^legend rank in all coalitions$/i.test(x)) return 'すべてのワークスの評価が「レジェンド」';
    if ((m = /^complete (\d+) separate (?:roe quests )?objectives in records of eminence$/i.exec(x))) return `エミネンス・レコードの目標を${m[1]}個達成`;
    if ((m = /^mission (\d+-\d+)$/i.exec(x))) return `ミッション${m[1]}`;
    if ((m = /^(.+?) or (.+?) (?:level |lv\.?)(\d+)(?:\+| minimum)?$/i.exec(x) || (m = /^level (\d+)\+? (.+?) or (.+)$/i.exec(x)) && [0, m[2], m[3], m[1]]) && jb(m[1]) && jb(m[2])) return `${jb(m[1])}か${jb(m[2])}がLv${m[3]}以上`;
    if (/^the following areas under allied control:$/i.test(x)) return '次のエリアが連合軍支配の時：';
    if (/^all areas from one nation's base to the throne room \(s\) under allied control$/i.test(x)) return '三国のどれか1つの拠点から、王の間〔Ｓ〕まで続くエリアの全部が、連合軍支配の時';
    if ((m = /^(.+?) under allied control \(any nation\)$/i.exec(x)) && jaOnlyName(zoneTxt(m[1]))) return esc(zoneTxt(m[1])) + 'が連合軍支配の時';
    if ((m = /^(?:abyssea - )?.+$/i.exec(x)) && /^(.+?)( access)?$/i.test(x)) { const z = x.replace(/^access to | access$/gi, ''); if (jaOnlyName(zoneTxt(z))) return esc(zoneTxt(z)) + (z !== x ? 'に入れること' : ''); }
    if ((h = msName(x.replace(/^(?:.*?mission(?: [\d-]+)?|zm\d+|pm[\d-]+): /i, '')))) return h;
    if (/[\s']/.test(x) && (h = findItem(x))) return h;
    return ''; };
  const reqTxt = r => { const w = WHOLE.find(([k]) => String(r).startsWith(k)); if (w) return named(w[1]); const l = String(r).replace(/Adieu, Lilisette/g, 'Adieu Lilisette').split(/\s*,\s*(?![0-9]{3})/).filter(Boolean); const o = l.map(reqOne); return l.map((x, i) => o[i] || reqTxt0(x)).join('・').replace(/・?または・?/g, 'または').replace(/：・/g, '：'); };
  // 桁区切りのカンマ（3,000 gil）で割れないよう、先に外す（12/15。前は「3・000ギル」と出ていた）
  const nocomma = s => (s || '').replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
  const fmtN = n => Number(n).toLocaleString('en-US');
  const POINTS = [[/gil/i, 'ギル'], [/cruor/i, 'クルオ'], [/bayld/i, 'ベヤルド'], [/experience points?/i, '経験値']];
  const pointsTxt = x => { // 「1000 gil」「100-200 gil」「400 Cruor」→ 数＋日本語の単位
    for (const [re, ja] of POINTS) { const m = new RegExp('^(\\d+)(?:\\s*(?:-|~|to)\\s*(\\d+))?\\s*' + re.source + '$', 'i').exec(x); if (m) return fmtN(m[1]) + (m[2] ? '〜' + fmtN(m[2]) : '') + ja; }
    return '';
  };
  // ウィキの報酬・持っていく物の欄に残る英語を、決まった型だけ日本語にする（2026-12-25）。名前はFF11用語辞典で確かめた物だけ：
  // Imprimatur＝コールチケット 28576／Dominion Notes＝ドミニオン札 22253／Resistance Credits＝抵抗軍戦績 21479／Adventuring Fellow＝フェロー 772・親密度 10980／Mog Safe＝モグ金庫 557／Inventory＝かばん 556
  // 返す値：日本語／''＝出さない（「下を見る」など、このサイトでは意味の無い語）／null＝型に当たらない
  const spellByEn = new Map(), wsByEn = new Map();
  for (const [f, m] of [['spells.lua', spellByEn], ['weapon_skills.lua', wsByEn]]) if (fs.existsSync(path.join(DATA, f))) for (const s of readLua(path.join(DATA, f)).values()) if (s.en && s.ja && s.ja !== '.' && !m.has(zkey(s.en))) m.set(zkey(s.en), s);
  const UNIT_EN = [['(?:total )?(?:exp(?:erience)?(?: points?)?|xp)', '経験値'], ['limit points?', 'リミットポイント'], ['(?:stored )?merit points?', 'メリットポイント'], ['cruor', 'クルオ'], ['bayld', 'ベヤルド'], ['high-purity bayld', '高純度ベヤルド'], ['g(?:il)?', 'ギル'], ['dominion notes?', 'ドミニオン札'], ['resistance credits?', '抵抗軍戦績'], ['imperial standing(?: points?)?', '皇国軍戦績'], ['conquest points?', '個人戦績'], ['sparks(?: of eminence)?', 'スパークス']];
  const unitJa = u => { const hit = UNIT_EN.find(([re]) => new RegExp('^' + re + '$', 'i').test(u.trim())); return hit ? hit[1] : ''; };
  const DROP = /^(?:none|no|n\/a|possibly fame|\(?see (?:below|items|rewards|walkthrough|items required for individual objectives below)\.?\)?|varies;? see .*|random \(see below\)|\?+)$/i;
  const NQ = v => (/^\?+$/.test(v) ? '？' : fmtN(v));
  // 元の表は長い欄を120・160・200字で切ってある（tools/quests）。切れた最後の語（「Mavi Seal: Fe」など）は出さず「ほか」にする
  const uncut = (s, n) => { const t = s || ''; if (t.length !== n || !t.includes(',')) return [t, '']; return [t.slice(0, t.lastIndexOf(',')), '・ほか']; };
  const enTxt = x0 => {
    const x = x0.trim(); let m;
    if (/^(?:strengthens the bonds between you|your adventuring fellow\.|based on dominion ?%?|\(average \d+ - \d+ total gil\)|with the chance of nothing\.|multiple rewards|or|several options)$/i.test(x)) return ''; // 文の切れ端
    if (/^depending on "performance"$/i.test(x)) return '出来ぐあいで変わる';
    if ((m = /^(.+?) quest:$/i.exec(x)) && msName(m[1])) return msName(m[1]) + '：';
    if ((m = /^(.+?) summoning spell( or)?$/i.exec(x))) { const s = spellByEn.get(zkey(m[1])); if (s && s.type === 'SummonerPact') return `<a href="${BASE}spell/${s.id}.html">${esc(s.ja)}</a>${m[2] ? 'または' : ''}`; }
    if ((m = /^the avatar (\w+) \(usable by (\d+)\+ summoner(?: \(only while under the effects of astral flow\))?\)$/i.exec(x))) { const s = spellByEn.get(zkey(m[1])); if (s && s.type === 'SummonerPact') return `<a href="${BASE}spell/${s.id}.html">${esc(s.ja)}</a>（召喚士Lv${m[2]}以上）`; }
    if ((m = /^(.+?) \(((?:head|body|hands|legs|feet)|(?!iii)[a-z]{3})\)$/i.exec(x)) && findItem(m[1])) return findItem(m[1]);
    if ((m = /^grants the weaponskill (.+)$/i.exec(x)) && wsByEn.get(zkey(m[1]))) { const s = wsByEn.get(zkey(m[1])); return `<a href="${BASE}ws/${s.id}.html">${esc(s.ja)}</a>を覚える`; }
    if (/^\d{5} high-purity bayld$/i.test(x)) return '高純度ベヤルド'; // 5桁の数はウィキの書き方の崩れ（品番が混ざった物）
    if (DROP.test(x)) return '';
    if (/^(?:title|rewards:|next:|required:|notable:|completion:|concurrent:|branching off:)$/i.test(x)) return '';
    if (/^(?:random chance of|chance of|with possibly|with possibly one of the following|possibly one of|zero to one of|(?:0|zero) (?:or|to) (?:1|one) of the following|0-1 of the following) ?:?$/i.test(x)) return '次のうち1つが出ることも：';
    if ((m = /^any (one|two|three) of the following:$|^any (one|two|three) of:$/i.exec(x))) return '次のうち' + ({ one: 1, two: 2, three: 3 })[(m[1] || m[2]).toLowerCase()] + 'つ：';
    if (/^seal drop:$/i.test(x)) return '型紙：';
    if (/^chance of no seal:?$|^no seal\.$/i.test(x)) return '型紙なし';
    if (/^0 or 1 of any leg seals$/i.test(x) || /^(?:chance of obtaining a seal \(legs\)|possible legs seal\.)$/i.test(x)) return '脚の型紙が1つ出ることも';
    if ((m = /^(?:level (?:cap|limit)(?: (?:raised|increase) to)? (\d+)|raises level limit to (\d+)|level (\d+) cap)$/i.exec(x))) return `レベルの上限が${m[1] || m[2] || m[3]}になる`;
    if ((m = /^limit points (\d+) bayld$/i.exec(x))) return `リミットポイント・${fmtN(m[1])}ベヤルド`;
    if ((m = /^(?:the )?ability to (?:summon|become an?) (.+?)( or)?$/i.exec(x)) || (m = /^the avatar (.+?)( or)$/i.exec(x)) || (m = /^the (\w+) job()$/i.exec(x))) { const s = spellByEn.get(zkey(m[1])), j = jobByEn.get(m[1].toLowerCase()), or = m[2] ? 'または' : ''; if (s && s.type === 'SummonerPact') return `<a href="${BASE}spell/${s.id}.html">${esc(s.ja)}</a>${or}`; if (j) return esc(j) + 'になれる' + or; }
    if (/^(?:unlock support job|support jobs unlocked)$/i.test(x)) return 'サポートジョブが使える';
    if (/^mog house exit$/i.test(x)) return 'モグハウスの出口が増える';
    if (/^records of eminence unlocked$/i.test(x)) return 'エミネンス・レコードが使える';
    if ((m = /^up to ([\d]+) ([a-z ]+?)(?: \(see walkthrough\))?$/i.exec(x)) && unitJa(m[2])) return `${unitJa(m[2])}（${fmtN(m[1])}まで）`;
    if ((m = /^varying amount of cruor \(up to (\d+)\)$/i.exec(x))) return `クルオ（${fmtN(m[1])}まで）`;
    if ((m = /^varying amount of (\d+)-(\d+) cruor$/i.exec(x)) || (m = /^cruor (\d+)-(\d+)(?: \(\d+%\))?$/i.exec(x))) return `${fmtN(m[1])}〜${fmtN(m[2])}クルオ`;
    if ((m = /^(?:repeat |subsequent completions: )(\d+) cruor$/i.exec(x)) || (m = /^(\d+) cruor (?:\(on repeat\)|for each additional run)$/i.exec(x))) return `${fmtN(m[1])}クルオ（2回目から）`;
    if ((m = /^(?:first time completion: )?(\d+) cruor(?: (?:upon|on) first completion| \(first completion\))?\|?$/i.exec(x)) && /first|\|/i.test(x)) return `${fmtN(m[1])}クルオ${/first/i.test(x) ? '（初回）' : ''}`;
    if ((m = /^(\d+) cruor(?: \((\d+)(?: cruor)? (?:on repeats?(?: completions)?|for repeat|after repeating|for each completion after the first)\)|; repeat: (\d+) cruor\.)$/i.exec(x))) return `${fmtN(m[1])}クルオ（2回目からは${fmtN(m[2] || m[3])}）`;
    if ((m = /^for (\d): (\d+) cruor$/i.exec(x))) return `${m[1]}つなら${fmtN(m[2])}クルオ`;
    if ((m = /^(\d+)(?:g| gil)? or (\d+) ?(g|gil|bayld)$/i.exec(x))) return `${fmtN(m[1])}または${fmtN(m[2])}${unitJa(m[3])}`;
    if ((m = /^(\d+)g? ?per (moat carp|forest carp)$/i.exec(x)) && findItem(m[2])) return `${findItem(m[2])}1匹につき${fmtN(m[1])}ギル`;
    if ((m = /^(\d) imprimaturs?: (\d+) experience$/i.exec(x))) return `コールチケット${m[1]}枚：経験値${fmtN(m[2])}`;
    if ((m = /^(moat carp) and\/or (forest carp) x(\d+)$/i.exec(x)) && findItem(m[1]) && findItem(m[2])) return `${findItem(m[1])}か${findItem(m[2])}を合わせて×${fmtN(m[3])}`;
    if (wsByEn.has(zkey(x)) && wsByEn.get(zkey(x)).en.length > 4) { const s = wsByEn.get(zkey(x)); return `<a href="${BASE}ws/${s.id}.html">${esc(s.ja)}</a>（ウェポンスキル）`; }
    if ((m = /^(.+?)\s+\(?(?:first time|first completion|on first completion\.?|upon first completion|repeats?|if repeated|if not owned)\)$/i.exec(x)) || (m = /^(.+?)()\s*\((?:optional|choice|key item|scroll)\)$/i.exec(x))) { const h = findItem(m[1]); if (h) return h + (/if not owned/i.test(x) ? '（持っていない時）' : /repeat/i.test(x) ? '（2回目から）' : /first/i.test(x) ? '（初回）' : /\(optional\)$/i.test(x) ? '（任意）' : ''); }
    if ((m = /^(.+?) or$/i.exec(x))) { const h = findItem(m[1]) || pointsTxt(m[1].replace(/^(\d+)g$/, '$1 gil')); if (h) return h + 'または'; }
    if (/^title: /i.test(x)) { const t = titleByEn.get(zkey(x.slice(7))); if (t) return `称号：${esc(t.ja)}`; }
    if (/^varies$|^various$/i.test(x)) return 'その時で変わる';
    if (/^choice of:$/i.test(x) || /^(?:choice of )?one of the following ?:$/i.test(x)) return '次のうち1つ：';
    if (/^random$/i.test(x)) return 'どれか1つ';
    if (/^no seal:?$/i.test(x)) return '型紙なし';
    if ((m = /^(\d) imprimaturs?: (?:([\d?]+)(?: ?~ ?([\d?]+))? )?exp \+ (?:([\d?]+)(?: ?~ ?([\d?]+))? )?bayld$/i.exec(x))) return `コールチケット${m[1]}枚：経験値${m[2] ? NQ(m[2]) : ''}${m[3] ? '〜' + NQ(m[3]) : ''}＋ベヤルド${m[4] ? NQ(m[4]) : ''}${m[5] ? '〜' + NQ(m[5]) : ''}`;
    if ((m = /^varying amount of ([a-z ]+)$/i.exec(x)) && unitJa(m[1])) return unitJa(m[1]) + '（量はその時で変わる）';
    if ((m = /^([a-z]+) varies$/i.exec(x)) && unitJa(m[1])) return unitJa(m[1]) + '（量はその時で変わる）';
    if ((m = /^varying amount of cruor depending on the martello you refuel$/i.exec(x))) return 'クルオ（量は、補給するマルテロで変わる）';
    if (unitJa(x) && !/^(?:g|gil|exp|xp)$/i.test(x)) return unitJa(x);
    if ((m = /^(\d+)(?:\s*(?:-|~|to)\s*(\d+))?\s*([a-z][a-z -]*?)(?:\s*\((?:(?:upon )?repeats?|for repeats)\)| for repeats)?$/i.exec(x)) && unitJa(m[3])) return `${fmtN(m[1])}${m[2] ? '〜' + fmtN(m[2]) : ''}${unitJa(m[3])}${/repeat/i.test(x) ? '（2回目から）' : ''}`;
    if ((m = /^(\d+) cruor \((\d+) repeat\)$/i.exec(x))) return `${fmtN(m[1])}クルオ（2回目からは${fmtN(m[2])}）`;
    if ((m = /^raises level cap to (\d+)$/i.exec(x))) return `レベルの上限が${m[1]}になる`;
    if ((m = /^raises adventuring fellow level cap to (\d+)$/i.exec(x))) return `フェローのレベルの上限が${m[1]}になる`;
    if ((m = /^\(?increases max adventuring fellow bond from (\d+) to (\d+)\)?\.?$/i.exec(x))) return `フェローとの親密度の上限が${m[1]}→${m[2]}になる`;
    if ((m = /^inventory (\d+)$/i.exec(x))) return `かばんの容量が${m[1]}になる`;
    if ((m = /^mog safe capacity (\d+)$/i.exec(x))) return `モグ金庫の容量が${m[1]}になる`;
    if ((m = /^any (\d+) (mining|logging|harvesting) items$/i.exec(x))) return `${{ mining: '採掘', logging: '伐採', harvesting: '採集' }[m[2].toLowerCase()]}で取れる品をどれでも${m[1]}個`;
    if ((m = /^(san d'oria|bastok|windurst|jeuno):$/i.exec(x))) return ({ "san d'oria": 'サンドリア', bastok: 'バストゥーク', windurst: 'ウィンダス', jeuno: 'ジュノ' })[m[1].toLowerCase()] + '：';
    if ((m = /^trust: (.+)$/i.exec(x))) { const s = spellByEn.get(zkey(m[1])); if (s && s.type === 'Trust') return `<a href="${BASE}spell/${s.id}.html">フェイス：${esc(s.ja)}</a>`; }
    if ((m = /^(?:the avatar )?(\w[\w' -]*?)(?: \(avatar\)(?: unlock)?)?$/i.exec(x)) && /avatar/i.test(x)) { const s = spellByEn.get(zkey(m[1])); if (s && s.type === 'SummonerPact') return `<a href="${BASE}spell/${s.id}.html">${esc(s.ja)}</a>`; }
    if ((m = /^(?:the weapon skill )?(.+?)(?: weapon skill| \(weapon skill\))?$/i.exec(x)) && /weapon skill/i.test(x)) { const s = wsByEn.get(zkey(m[1])); if (s) return `<a href="${BASE}ws/${s.id}.html">${esc(s.ja)}</a>を覚える`; }
    if ((m = /^(.+? seal: (?:head|body|hands|legs|feet))\s*\(?[A-Z]{3}\)?$/i.exec(x))) { const h = findItem(m[1]); if (h) return h; }
    return null;
  };
  const rewardTxt = r0 => { const c0 = cell(r0); if (c0 !== null) return c0; const [r, tail] = uncut(r0, 200); const out = nocomma(r).split(/\s*(?:,|\/| and )\s*/).filter(Boolean).map(x => {
    const id = itemByEn.get(x.toLowerCase().replace(/^\d+x?\s+/, ''));
    const qn = /^(\d{1,3})x?\s+/.exec(x); // 「3x 〜」の数も出す（前は落ちていた・2026-12-31）
    if (id) return `<a href="${BASE}item/${id}.html">${esc(items.get(id).ja)}</a>${qn && +qn[1] > 1 ? '×' + qn[1] : ''}`;
    const job = /^(.+?) job$/i.exec(x); if (job && jobByEn.get(job[1].toLowerCase())) return `${esc(jobByEn.get(job[1].toLowerCase()))}になれる`;
    const pt = pointsTxt(x); if (pt) return pt;
    const w = ITEM_WORD.get(x.toLowerCase()); if (w) return w;
    const kim = /^(.+?)\s*\(key item\)$/i.exec(x), ki = kim && kiByEn.get(zkey(kim[1])); if (ki) return `${esc(ki)}<small class="ki">（だいじなもの）</small>`;
    const pk = PART[x.trim().toLowerCase()]; if (pk !== undefined) return named(pk);
    const e = enTxt(x); if (e !== null) return e;
    return itemOne(x);
  }).filter(Boolean).join('・').replace(/：・/g, '：').replace(/・?または・/g, 'または').replace(/[：]$/, ''); return out ? out + tail : ''; };
  const questKey = new Map(Q.quests.flatMap(a => a.list.map(q => [q.en, a.key])));
  // 前提・次の欄の名前を、クエスト→ミッション→だいじなものの順に引く。「Aht Urhgan Mission 48: ◯◯」「◯◯ (Genkai)」のような飾りは外す
  const qByZ = new Map(), msByZ = new Map(); for (const n of questKey.keys()) { const k = zkey(n); if (k && !qByZ.has(k)) qByZ.set(k, n); }
  for (const a of Q.missions) for (const m of a.list) { const k = zkey(m.en); if (k && m.ja && !msByZ.has(k)) msByZ.set(k, [a.key, m.ja]); }
  const qFind = x => { for (const v of [x, x.replace(/\|$/, ''), x.replace(/\s*\([^)]*\)$/, ''), x.replace(/^.*?(?:Quest|Mission(?: [\d-]+)?|Op\. #\d+):\s*/i, ''), x.replace(/^\*/, ''), x.replace(/^VW Op\. #0*(\d+)/i, (_, n) => 'VW Op. No. ' + n.padStart(3, '0'))]) { const k = zkey(v); if (qByZ.has(k)) return qLink(qByZ.get(k)); if (msByZ.has(k)) return `<a href="${BASE}mission/${msByZ.get(k)[0]}.html">${esc(msByZ.get(k)[1])}</a>`; } return ''; };
  const qOne = x => { if (questKey.has(x)) return qLink(x); if (PART[x.trim().toLowerCase()] !== undefined) return named(PART[x.trim().toLowerCase()]); const n = NATION.find(([e]) => x === e + ':'); if (n) return n[1] + '：'; const f = qFind(x); if (f) return f; const an = /^(.+?),? and(?: (.+))?$/.exec(x); if (an && qFind(an[1]) && (!an[2] || qFind(an[2]))) return qFind(an[1]) + (an[2] ? '・' + qFind(an[2]) : ''); const g = /^(.+) Fame (\d+)$/.exec(x); if (g) return reqTxt(x); return /^(?:none|no|\?+)$/i.test(x) ? '' : ((/^(.+?) quest:$/i.test(x) && enTxt(x)) || (/\s/.test(x) && findItem(x)) || qLink(x)); };
  // 名前の中に「,」がある物（The Good, the Bad, the Clement）は、つないだ形で先に引く
  const qList = p => { if (questKey.has((p || '').trim())) return [qLink(p.trim())]; /* 「,」と記号だけが違う2つのクエスト（Curses, Foiled Again! と …Again!?）を取り違えない・2026-12-27 */ const l = (p || '').split(/\s*(?:,|\/)\s*/).filter(Boolean), out = []; for (let i = 0; i < l.length;) { let n = 1; for (let k = Math.min(4, l.length - i); k > 1; k--) if (qByZ.has(zkey(l.slice(i, i + k).join(''))) || msByZ.has(zkey(l.slice(i, i + k).join('')))) { n = k; break; } out.push(n > 1 ? qFind(l.slice(i, i + n).join(' ')) : qOne(l[i])); i += n; } return out.filter(Boolean); };
  const qLink = x => questKey.has(x) ? `<a href="${BASE}quest/${questKey.get(x)}.html#r-${encodeURIComponent(questKey.get(x) + ':' + x)}">${esc(questJa.get(x) || x)}</a>` : `<span class="en">${esc(x)}</span>`;
  const prereqTxt = p => { const c0 = cell(p); if (c0 !== null) return c0; const [t, tail] = uncut(p, 120); return [...new Set(qList(t))].join('・').replace(/：・/g, '：') + tail; };
  // 次のクエスト：ウィキの「次」と、ほかのクエストの前提にこのクエストがある物
  const nextOf = new Map();
  for (const a of Q.quests) for (const q of a.list) for (const p of (q.prereq || '').split(/\s*(?:,|\/)\s*/).filter(x => questKey.has(x))) { if (!nextOf.has(p)) nextOf.set(p, new Set()); nextOf.get(p).add(q.en); }
  const nextTxt = q => { const [t, tail] = uncut(q.next, 160); const l0 = qList(t), l = new Set([...l0, ...[...(nextOf.get(q.en) || [])].filter(n => n !== q.en).map(qLink).filter(h => !l0.some(x => x.includes(h)))]); /* 「A and B」を1つにつないだ中にある物を、もう一度並べない（2026-12-27） */ return [...l].slice(0, 6).join('・').replace(/：・/g, '：').replace(/・?または・/g, 'または') + tail; };
  // 持っていく物の欄：ウィキの書き方の飾り（Several・12x・(Optional)・(Key Item)・〜 or）を外して品・だいじなものに当てる（12/15・英語のまま残っていた約200語を減らす）
  const ITEM_WORD = new Map(Object.entries({ 'or': 'または', 'and/or': 'または両方', 'optional:': '任意：', 'optional portion:': '任意：', 'first time:': '初回：', 'first time only:': '初回だけ：',
    'repeat:': '2回目から：', 'repeats:': '2回目から：', 'repeat only:': '2回目から：', 'when repeating:': '2回目から：', 'always:': '毎回：', 'required:': '必須：', 'recommended:': 'あると良い：',
    'one of the following:': '次のうち1つ：', 'any one of the following:': '次のうち1つ：', 'one of the following (varies):': '次のうち1つ（その時で変わる）：', 'at least one of the following:': '次のうち1つ以上：',
    'success:': '成功：', 'failure:': '失敗：', 'possibly one of the following:': '次のうち1つが出ることも：', '0 to 1 of the following:': '次のうち0〜1つ：', '0 to 1 of:': '次のうち0〜1つ：', 'one of:': '次のうち1つ：', 'first iteration:': '初回：', 'further iterations:': '2回目から：', 'part i:': 'その1：', 'part ii:': 'その2：', 'at least one member:': '1人以上：', 'everyone repeating the fight:': '2回目からの全員：' }));
  const UNIT = '(?:pinch|chunk|sheet|piece|bottle|handful|slice|pot|flask|spool|lump|bag|cup|bowl|jar|vial|clump|square|set|pair|loaf|strip|bunch|bundle|stack|roll|block)(?:e?s)?\\s+of\\s+';
  const NOTE = [[/\s*\((?:optional)\)$/i, '（任意）'], [/\s*\((?:one (?:alliance )?member only)\)$/i, '（1人だけ）'],
    [/\s*\((?:obtainable after receiving quest|received from npc|received in quest|given at end of quest)\)$/i, '（クエスト中にもらえる）'],
    [/\s*\(with a pickaxe\)$/i, '（つるはしで）'], [/\s*\(with a hatchet\)$/i, '（手斧で）'], [/\s*\(with a sickle\)$/i, '（鎌で）']];
  const findItem = name => { // 品 → だいじなもの の順。複数形も見る
    const k = name.trim().replace(/\s*\(card\)$/i, ''); const id = itemOf(k) || itemOf(k.replace(/ies$/i, 'y'));
    if (id) return `<a href="${BASE}item/${id}.html">${esc(items.get(id).ja)}</a>`;
    const ki = kiByEn.get(zkey(k.replace(/\s*\((?:key item|card)\)$/i, '').replace(/^key item:\s*/i, '')));
    return ki ? `${esc(ki)}<small class="ki">（だいじなもの）</small>` : '';
  };
  const itemOne = x0 => {
    let x = x0.trim(), note = '', n = ''; if (PART[x.toLowerCase()] !== undefined) return named(PART[x.toLowerCase()]);
    const w = ITEM_WORD.get(x.toLowerCase()) || pointsTxt(x); if (w) return esc(w);
    const e0 = enTxt(x); if (e0 !== null) return e0;
    for (const [re, ja] of NOTE) if (re.test(x)) { x = x.replace(re, ''); note += ja; }
    const pt = note && pointsTxt(x); if (pt) return esc(pt) + note;
    let m;
    if ((m = /^(.+?)\s*\((?:x?(\d+)|minimum of (\d+))\)$/i.exec(x))) { x = m[1]; n = m[2] ? `×${m[2]}` : `×${m[3]}以上`; }
    else if ((m = /^(.+?)\s*\((\d+)\s*(?:-|to)\s*(\d+)\)$/i.exec(x))) { x = m[1]; n = `×${m[2]}〜${m[3]}`; }
    else if ((m = /^(.+?)\s*x\s*(\d+)$/i.exec(x))) { x = m[1]; n = `×${m[2]}`; }
    else if ((m = new RegExp('^(\\d{1,4})\\s*x?\\s+(?:' + UNIT + ')?(.+)$', 'i').exec(x))) { x = m[2]; n = `×${m[1]}`; } // 5桁以上はウィキの書き方の崩れ（13099 High-purity Bayld）なので数にしない
    else if ((m = new RegExp('^several\\s+(?:' + UNIT + ')?(.+)$', 'i').exec(x))) { x = m[1]; n = '（いくつか）'; }
    const hit = findItem(x);
    if (hit) return hit + n + note;
    const alt = x.split(/\s+or\s+/i); // 「A or B」
    if (alt.length > 1) { const hs = alt.map(findItem); if (hs.every(Boolean)) return hs.join('または') + n + note; }
    return `<span class="en">${esc(x0.trim())}</span>`;
  };
  const itemsTxt = r0 => { const c0 = cell(r0); if (c0 !== null) return c0; const [r, tail] = uncut(r0, 200); // 「A or」「or B」の続きは「または」でつなぐ
    const parts = nocomma(r).split(/\s*,\s*/).filter(Boolean);
    let out = '';
    parts.forEach((p, i) => {
      const orNext = /\s+(?:or|and\/or)$/i.exec(p), orPrev = /^or\s+/i.test(p);
      const body = p.replace(/\s+(?:or|and\/or)$/i, '').replace(/^or\s+/i, '');
      if (i) out += orPrev ? 'または' : (/：$/.test(out) ? '' : '・');
      out += body ? itemOne(body) : '';
      if (orNext && i < parts.length - 1) { out += orNext[0].trim().toLowerCase() === 'or' ? 'または' : 'または両方'; parts[i + 1] = parts[i + 1].replace(/^or\s+/i, ''); out += '\u0000'; }
    });
    return out.replace(/\u0000・/g, '').replace(/\u0000/g, '').replace(/^・|(?<=・)・+/g, '').replace(/・$/, '').replace(/・?または・/g, 'または') + tail;
  };
  const titleTxt = r => cell(r) ?? (r || '').split(/\s*,\s*/).filter(Boolean).map(x => { const t = titleByEn.get(zkey(x)) || titleByEn.get(zkey(x.replace(/\s*\([^)]*\)$/, ''))); return t ? `<a href="${BASE}titles.html#r-${t.id}">${esc(t.ja)}</a>` : `<span class="en">${esc(x)}</span>`; }).join('・');
  const fm = (q, k) => q.fill && q.fill[k] ? '<sup class="nl" title="外のウィキから補った欄">※</sup>' : '';

  // 進め方（src/mission_steps.json＝tools/missions/steps_check.mjs。用語辞典の記事から場所・座標・相手・動作だけを順に取り出し、元の記事と外のウィキに出てくるかを機械で確かめた物。2026-12-25）
  const stF = path.join(DATA, '..', 'src', 'mission_steps.json'), ST = fs.existsSync(stF) ? JSON.parse(fs.readFileSync(stF, 'utf8')) : {};
  const zMap = new Set(Object.values(JSON.parse(fs.readFileSync(path.join(DATA, '..', 'src', 'maps.json'), 'utf8'))).map(v => +v[1])), zPage = id => zMap.has(+id); const ALIAS = { roz: 'ジラートミッション', cop: 'プロマシアミッション', toau: 'アトルガンミッション', wotg: 'アルタナミッション', adoulin: 'アドゥリンミッション', rov: '星唄ミッション', tvr: 'エンブリオミッション' };
  // （）の品は「この手でもらう」の意味。前の手で手に入れた品を渡す・見せる・持って行く手は、src/quest_step_fix.json の直し方で書く（2026-12-26・1件ずつ用語辞典で確かめた）
  const SFIX = JSON.parse(fs.readFileSync(path.join(DATA, '..', 'src', 'quest_step_fix.json'), 'utf8'));
  const fixHow = (kind, key, st) => { const f = (SFIX[kind] || {})[key], m = new Map(); if (f) for (const [i, a, it, how] of f.steps) { const y = st && st.s[i - 1]; if (y && y[4] === a && y[5] === it) m.set(i - 1, how); else console.log('進め方の直し：元の手が変わったので当てない', key, i, it); } return m; };
  const stepLi = ([z, id, g, w, a, it], how) => { const pl = z ? (id && zPage(id) ? `<a href="${BASE}maps/${id}.html">${esc(z)}</a>` : esc(z)) + (g ? ` <span class="grid">${g}</span>` : '') : (g ? `<span class="grid">${g}</span>` : ''), W = w ? `<b>${esc(w)}</b>` : '', I = it ? esc(it).replace(/^(\d+)G$/, (m, n) => (+n).toLocaleString('en-US') + 'ギル') : '';
    const v = a === 't' ? (W ? W + 'と話す' : '話す') : a === 'x' ? (W ? W + 'を調べる' : '調べる') : a === 'g' ? (W ? W + 'に' : '') + (I ? I + 'を渡す' : '渡す') : a === 'p' ? I + 'を置く' : a === 'k' ? (W ? W + 'を倒す' : '敵を倒す') : a === 'b' ? (W ? W + '（ここで戦う）' : '戦う') : a === 'e' ? (W ? W + 'の所でイベント' : pl ? (g ? 'の所へ行くとイベント' : 'に入るとイベント') : 'イベント') : W && !how ? 'へ行く（' + W + 'の所）' : 'へ行く';
    const pre = { 持: 'を持って、', 装: 'を装備して、', 使: 'を使って、' }[how], go = pre && a === 'm', v2 = go ? I + pre + (pl ? pl + v : '先へ進む') : pre ? I + pre + v : how === '渡' ? W + 'に' + I + 'を渡す' : v;
    return `<li>${go ? '' : pl}${pl && !go && !/^(に入る|へ行く|の所へ)/.test(v2) ? '：' : ''}${v2}${I && how === '始' ? `（「${I}」が始まる）` : I && !how && a !== 'g' && a !== 'p' ? `（${I}）` : ''}</li>`; };
  const stepsOf = (t, kind, key) => t && t.s.length ? `<ol class="stp">${(h => t.s.map((y, i) => stepLi(y, h.get(i))).join(''))(fixHow(kind, key, t))}</ol>${t.c ? `<small class="stc">${esc(t.c)}</small>` : ''}` : '';
  const steps = (key, x) => stepsOf(ST[key + ':' + x.no], 'mission', key + ':' + x.no);
  // クエストの進め方（src/quest_steps.json。同じ作り方。鍵は「区分:英語名」）。一覧が長くなるので、押すと開く形
  const qsF = path.join(DATA, '..', 'src', 'quest_steps.json'), QST = fs.existsSync(qsF) ? JSON.parse(fs.readFileSync(qsF, 'utf8')) : {};
  for (const [kind, T] of [['quest', QST], ['mission', ST]]) for (const k of Object.keys(SFIX[kind] || {})) if (!T[k]) console.log('進め方の直し：その進め方が無い', kind, k);
  const qSteps = (key, q) => { const t = QST[key + ':' + q.en], h = stepsOf(t, 'quest', key + ':' + q.en); return h ? `<div class="c-st"><details><summary>進め方（${t.s.length}手）</summary>${h}</details></div>` : ''; };

  const jaItem = new Map(); for (const [id, it] of items) if (it.ja && it.ja !== '.' && it.category !== 'Gil' && !jaItem.has(it.ja)) jaItem.set(it.ja, id);
  { const kF = path.join(DATA, 'key_items.lua'); if (fs.existsSync(kF)) for (const k of readLua(kF).values()) if (k.ja && !jaItem.has(k.ja.replace(/^★/, ''))) jaItem.set(k.ja.replace(/^★/, ''), 0); }
  // 進め方で「渡す」品のうち、文 t0（欄に出ている字）に無い物。前の手で手に入る品は除く（クエストの「持っていく物」用。ミッションの「使う物」は途中の品も入れるので all を付ける）
  const jaLink = n => jaItem.get(n) ? `<a href="${BASE}item/${jaItem.get(n)}.html">${esc(n)}</a>` : esc(n) + '<small class="ki">（だいじなもの）</small>';
  const giveMore = (st, t0, all) => { const got = new Set(), out = []; for (const y of (st ? st.s : [])) { if (!y[5]) continue; for (const n of y[5].split('・')) { if (y[4] !== 'g') got.add(n); else if (jaItem.has(n) && (all || (jaItem.get(n) && !got.has(n))) && !t0.includes(n) && !out.includes(n)) out.push(n); } } return out.map(jaLink); };
  // クエストの補いは、手順を1件ずつ見て決めた物だけ出す（2026-12-26。自動だけだと、途中でもらう品や、どれか1つでよい品まで並んだ）
  // true＝手順の「渡す」品をそのまま足す／文＝この文にする（{品名}はリンク）／''＝足さない。表に無い物は出さず、組み立ての時に知らせる
  const oneOf = (...w) => w.map(x => '{' + x + '}').join('か');
  const GIVE = { "sandoria:A Sentry's Peril": '', 'sandoria:Waters of the Cheval': '', 'sandoria:The Pickpocket': '', 'windurst:All at Sea': '', 'windurst:Water Way to Go!': '', 'whitegate:Rat Race': '',
    'bastok:Wish Upon a Star': true, 'jeuno:Scattered Into Shadow': true, 'windurst:Rock Racketeer': true, "other:Fisherman's Heart": true, 'outlands:Fish Favors the Bold': '自分で釣った伝説魚5種（{マツヤ}・{シンリュウノツカイ}・{ゴライアスホーン}・{コウリュウ}・{ナミニャミ}）・{恵比寿釣竿}', 'outlands:Thanks for All the Fish': true, 'adoulin:The Ygnas Directive 3': true, 'adoulin:No Laughing Matter': '{炎のクリスタル}×3・{オリーブオイル}・{シナモン}',
    'bastok:Synergistic Support': '{スライムオイル}（「錬成指南」をクリア済みなら不要）', 'jeuno:The Road to Aht Urhgan': '下級の場合は{ガガンボの腹虫}・{陸ガニのふんどし}・{呪われたサレコウベ}・{野兎の尻尾}・{ダルメルの唾液}・{血染めの衣}（代わりに中級か上級の品、またはギルでもよい）',
    'other:In the Name of Science': '属性チップと、' + oneOf('銀の帯', 'ゴルゲット', 'シルバーピアス') + 'のどれか1つ', 'other:Monstrosity': oneOf('野兎の毛皮', 'トカゲの尻尾', 'マンドラゴラの双葉') + 'のどれか1つ',
    'other:Glittering Gals': '',
    "whitegate:Totoroon's Treasure Hunt": '', // 条件の欄に、果物と道具の決まりが書いてある
    'other:A Generous General?': '{野牛の毛皮}・{大羊のなめし革}・10,000ギル・{ゴブリンコイフ}（途中でもらうゴブリン頭巾シートで作る）', 'other:An Understanding Overlord?': '{野牛の毛皮}・{雄羊のなめし革}・10,000ギル・{オークヘルム}（途中でもらうオーク冑シートで作る）', 'other:An Affable Adamantking?': '{ブガードのなめし革}・{海亀の甲羅}・10,000ギル・{クゥダフバルバト}（途中でもらうクゥダフ冑パーツで作る）' };
  const giveOf = (k, st, t0) => { const add = giveMore(st, t0); if (!add.length) return []; let g = GIVE[k];
    if (g === undefined && /^jeuno:The Gobbiebag Part /.test(k)) g = true;
    if (g === undefined && /^jeuno:Borghertz's .+ Hands$/.test(k)) return [add.join('・') + '（シーフのツール開けでもよい）・1,000ギル（初めての時だけ）']; // 15ジョブとも、宝箱のカギ1つ（2026-12-26）
    if (g === undefined && /^other:Kupofried's .+ Moogle Magic$/.test(k)) return [add.join('か') + (add.length > 1 ? 'のどちらか1つ' : '') + '（エンピリアンウェポンはLv90以上、コイン武器はLv99）'];
    if (g === undefined) { console.log('クエストの持っていく物：見て決めていない補い', k, add.map(x => x.replace(/<[^>]*>/g, '')).join('・')); return []; }
    return g === true ? add : g ? [g.replace(/\{([^}]+)\}/g, (m, n) => { if (!jaItem.has(n)) console.log('持っていく物の補い：品名が無い', n); return jaItem.has(n) ? jaLink(n) : esc(n); })] : []; };
  // 外のウィキの「持っていく物」に無いが、クエストの中で要る品（用語辞典と照らした・2026-12-26・Addness 62ef583c。根拠は1件ずつ家PC _work/usedin-check/result.tsv の「抜け」）
  const PLUS = { 'other:In the Name of Science': '器官を決まった数（渡す品で変わる：{ルミニアン組織}・{フワボ器官}・{ゾミト器官}・{アーン器官}・{ペミデ器官}・{ヨヴラ器官}・{ユブヒ器官}）', 'jeuno:The Flying Machine of Eld': '{グリーンチップ}・{インフィニティコア}',
    'bastok:A Test of True Love': '箱を開けるカギ（{廃城の箱のカギ}・{海蛇の箱のカギ}・{オンゾゾの箱のカギ}）', 'sandoria:Spice Gals': '{巨大な鱗}（リヴェーヌ岩塊群のワープで使う）', 'whitegate:An Imperial Heist': '{灯されたランプ}（エインヘリヤルに入る時に1人1個）', 'abyssea:Smoke over the Coast': '{大羊の肉}（焚き火で焼く）',
    'outlands:Greetings to the Guardian': '2回目は{ワイルドメロン}、3回目は{ワイルドパイン}（3回で一巡）', 'other:Glittering Gals': '育てた{トロピカルカクタス}を渡す（買った物でもよい）', 'adoulin:Procure: Foret de Hennetiel': '{草刈鎌}（収穫で使う）', 'adoulin:Procure: Ceizak Battlegrounds': '{まさかり}（伐採で使う）' };
  const plus = k => PLUS[k] ? [PLUS[k].replace(/\{([^}]+)\}/g, (m, n) => { if (!jaItem.has(n)) console.log('持っていく物の足し：品名が無い', n); return jaItem.has(n) ? jaLink(n) : esc(n); })] : [];
  const bring = (key, q) => { const h = q.items ? itemsTxt(q.items) : '', add = giveOf(key + ':' + q.en, QST[key + ':' + q.en], h.replace(/<[^>]*>/g, '')).concat(plus(key + ':' + q.en)); return h || add.length ? `<div class="pre">持っていく物：${h ? h + '<sup class="nl" title="外のウィキから">※</sup>' : ''}${h && add.length ? '・' : ''}${add.join('・')}</div>` : ''; };
  const stNote = '<p class="note">番号の付いた「進め方」は、FF11用語辞典（<a href="https://wiki.ffo.jp/" rel="noopener" target="_blank">wiki.ffo.jp</a>）の各ミッションの記事から、必ず行く場所・座標・相手だけを順に並べた物です。寄り道や細かい注意は「見る」の先の記事にあります。ゲームの中では確かめていないので、違う所があれば教えてください。</p>';
  const qstNote = stNote.replace('番号の付いた「進め方」', '「進め方」').replace('各ミッションの記事', '各クエストの記事');

  // ── クエスト（エリアごと・ゾーンの帯・チェック欄）
  const qTotal = Q.quests.reduce((a, b) => a + b.list.length, 0);
  const qNav = cur => `<nav class="catnav"><div><span class="lbl">クエスト</span>${Q.quests.map(a => a.key === cur ? `<b>${esc(a.ja)}</b>` : `<a href="${BASE}quest/${a.key}.html">${esc(a.ja)}</a>`).join('')}<a href="${BASE}mission/index.html">ミッション</a></div></nav>`;
  const ffoQ = q => q.ffo ? `https://wiki.ffo.jp/html/${q.ffo}.html` : ffo(q.ja || q.en);
  const wikiNote = n => n ? `<p class="note">※の付いたクエスト（${n}件）は、元データに無いので、外のウィキ（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Quests" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の区分から足した物です。日本語名は、FF11用語辞典の記事で英語名が合うことを確かめた物だけで、確かめられない物は英語のままです。場所・依頼する人は最初に受ける所の1つだけです。この部分は同じ CC BY-SA 3.0 で使えます（<a href="${BASE}data/quests_wiki.json">データ</a>）。</p>` : '';
  const fillNote = n => n ? `<p class="note">※の付いた「持っていく物」「称号」と、※の付いた条件・前提・報酬（${n}件のクエスト）は、外のウィキ（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Quests" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の各クエストの欄から補った物です（英語のままの物は、日本語名を確かめられなかった物）。この部分は同じ CC BY-SA 3.0 で使えます（<a href="${BASE}data/quests_fill.json">データ</a>）。「次」には、ほかのクエストの前提に名前がある物も入れています。</p>` : '';
  const credit = `<p class="note">一覧の元データ：有志が公開しているデータ（GPL-3.0・<a href="${BASE}data/quests.json">このサイトで使った形のデータ</a>）。名前・場所・依頼する人・条件・報酬だけを使い、そのデータの手順の文は載せていません。名声の条件のうち、「FF11用語辞典」の記事と違っていた${Object.keys(REQ_FIX).length}件は、記事の値に直しています。手順や細かい条件は、各クエストの「用語辞典」から見てください。</p>`;
  for (const a of Q.quests) {
    const byZone = new Map();
    for (const q of a.list) { const z = zoneTxt(q.zone) || 'そのほか'; if (!byZone.has(z)) byZone.set(z, []); byZone.get(z).push(q); }
    if (byZone.has('そのほか')) { const o = byZone.get('そのほか'); byZone.delete('そのほか'); byZone.set('そのほか', o); } // 場所の分からない物は最後に
    const qN = a.list.filter(q => qSteps(a.key, q)).length;
    write(`quest/${a.key}.html`, head(`${a.ja}のクエスト一覧（${a.list.length}件）｜${qN ? '進め方・場所・報酬' : 'チェックリスト'}｜${SITE_SHORT}`,
      `FF11 ${a.ja}のクエスト${a.list.length}件を、場所ごとに一覧。依頼する人・条件・報酬${qN ? 'と、行く場所・話す相手の順番' : ''}つきで、やった物にチェックを付けて、やり忘れを確認できます。`, `${ORIGIN}/quest/${a.key}.html`)
      + `<main class="wide">${crumb(`<a href="${BASE}quest/index.html">クエスト</a>`, esc(a.ja))}<h1>${esc(a.ja)}のクエスト <span class="cnt">${a.list.length}件</span></h1>
<p class="lead">やったクエストにチェックを付けると、「まだの物だけ」で残りが分かります（チェックはこのブラウザに残ります）。</p>${qNav(a.key)}
<nav class="bands">${[...byZone].map(([z, l]) => `<a href="#${encodeURIComponent(z)}" data-band="${esc(z)}">${esc(z)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="tbl quests" data-ck="qs"><div class="r h"><div class="c-n">クエスト</div><div class="c-loc">場所</div><div class="c-npc">依頼する人</div><div class="c-req">条件・前提</div><div class="c-rw">報酬</div><div class="c-x">用語辞典</div></div>
${[...byZone].map(([z, l]) => `<div class="band" id="${esc(z)}" data-band="${esc(z)}">${esc(z)} <span>${l.length}件</span></div>` + l.map(q => `<div class="r" data-id="${esc(a.key + ':' + q.en)}"><div class="c-n"><b>${esc(q.ja || q.en)}</b>${q.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : ''}${q.rep ? ` <span class="tag rep">${q.af ? 'AFの取り直しで可' : 'くり返し可'}</span>` : ''}${q.locked ? ' <span class="tag nm">受けられない事あり</span>' : ''}${q.ja ? `<small>${esc(q.en)}</small>` : ''}</div><div class="c-loc">${locTxt(q.zone, q.loc)}</div><div class="c-npc">${String(esc(q.npc)).replace(/^\(unnamed\)$/, '<span class="nl">—</span>')}</div><div class="c-req">${q.req ? reqTxt(q.req) + fm(q, 'req') : ''}${q.prereq ? `<div class="pre">前提：${prereqTxt(q.prereq)}${fm(q, 'prereq')}</div>` : ''}${bring(a.key, q)}${nextTxt(q) ? `<div class="pre">次：${nextTxt(q)}</div>` : ''}${!q.req && !prereqTxt(q.prereq) && !bring(a.key, q) && !nextTxt(q) ? '<span class="nl">—</span>' : ''}</div><div class="c-rw">${q.reward && rewardTxt(q.reward) ? rewardTxt(q.reward) + fm(q, 'reward') : ''}${q.title ? `<div class="pre">称号：${titleTxt(q.title)}<sup class="nl" title="外のウィキから">※</sup></div>` : gotTi(q.en) ? `<div class="pre">称号：${gotTi(q.en)}<sup class="nl" title="外のウィキから">◆</sup></div>` : ''}${gotKi(q.en) ? `<div class="pre">だいじなもの：${gotKi(q.en)}</div>` : ''}${!q.reward && !q.title && !gotTi(q.en) && !gotKi(q.en) ? '<span class="nl">—</span>' : ''}</div><div class="c-x"><a href="${ffoQ(q)}" rel="noopener" target="_blank">見る</a></div>${qSteps(a.key, q)}</div>`).join('')).join('')}</div>${qN ? qstNote : ''}
<p class="note">続きのクエストが発生しない時は、前のクエストを終えた後に一度エリアを替えてから、もう一度話してみてください。エリアを替えないと次を受けられないクエストがいくつもあります。</p>${a.list.some(q => q.af) ? `<p class="note">「AFの取り直しで可」：アーティファクトのクエストは、そのジョブの6部位を全部手に入れた後、<a href="${BASE}maps/245.html">ジュノ下層</a>（H-9・魔法屋の中）の Vingijard に10,000ギルを払うと、もう一度受けられます。前の装備は、捨てるか預けておきます。</p>` : ''}${a.list.some(q => !q.wiki) ? credit : ''}${wikiNote(a.list.filter(q => q.wiki).length)}${fillNote(a.list.filter(q => q.fill).length)}${a.list.some(q => gotKi(q.en) || (!q.title && gotTi(q.en))) ? gotNote : ''}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  }

  // ── ミッション（ストーリーごと・チェック欄）
  const mTotal = Q.missions.reduce((a, b) => a + b.list.length, 0);
  const mNav = cur => `<nav class="catnav"><div><span class="lbl">ミッション</span>${Q.missions.map(m => m.key === cur ? `<b>${esc(m.ja)}</b>` : `<a href="${BASE}mission/${m.key}.html">${esc(m.ja)}</a>`).join('')}</div></nav>`;
  // ミッションの、受ける相手・場所・条件・報酬・称号（src/missions_fill.json＝tools/missions で FFXIclopedia の各ミッションの箱の欄から集めた物）。
  // 日本語にできた部分だけ出す（英語の文が残る部分は出さない）。受ける相手（NPC名）は英語のまま
  const mfF = path.join(DATA, '..', 'src', 'missions_fill.json'); const MF = fs.existsSync(mfF) ? JSON.parse(fs.readFileSync(mfF, 'utf8')) : {};
  const jaOnly = h => !/[A-Za-z]{3}/.test(h.replace(/<[^>]*>/g, '').replace(/Lv\d+/g, ''));
  const parts = (r, f) => String(r).split(/\s*,\s*(?![0-9]{3})/).filter(Boolean).map(f).filter(h => h && jaOnly(h));
  const isStage = k => k === 'assault' || k === 'campaign';
  const msFill = (key, x) => { const f = MF[key + ':' + x.no]; if (!f) return '';
    const p = [];
    if (f.npc) { const z = f.zone || f.loc ? locTxt(f.zone || String(f.loc).replace(/\s*\([A-Z]-\d+\)\s*$/, ''), f.loc) : ''; p.push('<b>受ける</b>' + esc(f.npc) + (z && jaOnly(z.replace(/<span class="grid">.*?<\/span>/, '')) ? `（${z}）` : '')); }
    if (f.req) { const l = parts(f.req, reqTxt); if (l.length) p.push(`<b>${key === 'assault' ? 'すすめのレベル' : '条件'}</b>` + l.join('・').replace(/・?または・?/g, 'または').replace(/：・/g, '：').replace(/^または/, '')); }
    if (key === 'assault') { const a = []; if (f.area && jaOnly(esc(zoneTxt(f.area)))) a.push(esc(zoneTxt(f.area))); if (f.members) a.push(esc(f.members) + '人'); if (/^\d+$/.test(f.time || '')) a.push('制限時間' + f.time + '分'); if (a.length) p.push('<b>作戦</b>' + a.join('・')); }
    if (!isStage(key)) { let h = MITEMS[key + ':' + x.no] !== undefined ? named(MITEMS[key + ':' + x.no]) : f.items ? itemsTxt(f.items) : '';
      if (h && !jaOnly(h)) { console.log('ミッションの持っていく物：訳が無い', key + ':' + x.no, f.items); h = ''; }
      // 進め方で「渡す」品のうち、欄に無い物を足す（2026-12-26。魔晶石のミッションの「クァールの肉」などが外のウィキの欄に抜けていた）
      h = [h, ...giveMore(ST[key + ':' + x.no], h.replace(/<[^>]*>/g, ''), true)].filter(Boolean).join('・');
      if (h) p.push('<b>使う物</b>' + h.replace(/ x ?(\d+)/g, '×$1')); }
    const rw = []; if (f.reward) { const am = /^([\d,]+(?:-[\d,]+)?) Assault Points$/.exec(f.reward); if (am) rw.push('作戦戦績 ' + am[1]); else { const dep = /^Depending on actions:,\s*/i.test(f.reward), l = parts(f.reward.replace(/^Depending on actions:,\s*/i, ''), rewardTxt); if (dep && l.length) l[l.length - 1] += '（選んだ行動による）'; rw.push(...l); } }
    if (rw.length) p.push('<b>報酬</b>' + rw.join('・').replace(/・?または・?/g, 'または').replace(/：・/g, '：'));
    if (f.title) { const l = parts(f.title, titleTxt); if (l.length) p.push('<b>称号</b>' + l.join('・')); }
    return p.map(h => `<small class="acq1 mf">${h}</small>`).join(''); };
  const mfNote = '<p class="note">「受ける」「条件」「作戦」「使う物」「報酬」と、「称号」の欄は、FFXIclopedia（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Missions" rel="noopener" target="_blank">Category:Missions</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の各ミッションの欄を元に、日本語にできた部分だけを出した物です（受ける相手の名前は英語のまま。「使う物」には、途中でもらう物も入っています。欄が空のミッションには出ません）。この部分は同じ CC BY-SA 3.0 で使えます。今のゲームと違う所があり得ます。</p>';
  const msGot = (x, noTi) => { const p = []; if (!noTi && gotTi(x.en)) p.push('称号 ' + gotTi(x.en)); if (gotKi(x.en)) p.push('だいじなもの ' + gotKi(x.en)); return p.length ? `<small class="acq1"><b>手に入る</b>${p.join('／')}</small>` : ''; };
  const AS = assaultParts({ ROOT: path.join(DATA, '..'), DATA, SITE, items, hasPage: () => true, esc, BASE });
  const CP = campaign({ ROOT: path.join(DATA, '..'), DATA, readLua, esc });
  // どこで始まるか（2026-12-30）：各ページの頭と、ミッションの一覧の「始め方」の表に同じ文を出す。元：このサイトの各ミッションの進め方と、FF11用語辞典・BG-Wiki
  const la = (h, t) => `<a href="${BASE}${h}">${t}</a>`, nat = c => `${c}に所属している時に、街にいるガードと話して受けます。進めると国のランクが上がります。`;
  const START = {
    sandy: nat('サンドリア'), bastok: nat('バストゥーク'), windurst: nat('ウィンダス'),
    roz: `所属国のミッションで闇の王を倒した後、${la('maps/252.html', 'ノーグ')}に入ると始まります。`,
    cop: `${la('maps/184.html', 'デルクフの塔下層')}（クフィム島から入る）に入ると始まります。続きは、${la('maps/244.html', 'ジュノ上層')}に入った時です。`,
    toau: `先に、アトルガンへ渡るための「渡航免状」を取ります（${la('travel.html#toau', '取り方')}）。着いたら、${la('maps/50.html', 'アトルガン白門')}（I-10）の Naja Salaheem と話します。`,
    wotg: `ロランベリー耕地（H-6）・バタリア丘陵（H-5）・ソロムグ原野（K-9）の「${la('travel.html#maw', '禁断の口')}」のどれかを調べると、過去へ飛んで始まります。続きへ進むには、過去の三国のクエスト「${la('quest/crystal.html#r-crystal%3AClaws%20of%20the%20Griffon', 'オーク軍団掃討作戦')}」「${la('quest/crystal.html#r-crystal%3AFires%20of%20Discontent', '静かなる警鐘')}」「${la('quest/crystal.html#r-crystal%3AThe%20Tigress%20Strikes', '禍つ闇、襲来')}」のどれか1つを終えます。`,
    adoulin: `${la('maps/245.html', 'ジュノ下層')}（H-7）の Darcia と話して「ロゼッタ石」をもらいます。最初のイベントを後回しにした人は、話す前に「Tales' Beginning」で見ておきます（${la('mission/index.html#start', '理由')}）。`,
    rov: `レベル3以上で、三国のモグハウスの隣のエリアに入ると始まります。続きは、${la('maps/248.html', 'セルビナ')}か${la('maps/249.html', 'マウラ')}に入った時です。進めると${la('trust.html#slots', 'フェイスを呼べる数')}が増えます。`,
    tvr: `星唄ミッションを全部終えると始められます。${la('maps/234.html', 'バストゥーク鉱山区')}から${la('maps/172.html', 'ツェールン鉱山')}へ、歩いて入ります。アトルガンの秘宝とプロマシアの呪縛も、先に終えておくと安心です（途中で必要とする資料と、すすめるだけの資料があります）。`,
  };
  // 蝕世のエンブリオの後日談（公式の告知 2023年7月・threads/60934。2027-01-01）
  const zl = (id, n) => fs.existsSync(path.join(SITE, 'maps', id + '.html')) || zPage(id) ? la('maps/' + id + '.html', n) : n;
  const TVR_AFTER = `<h2 id="after" data-a="蝕世のエンブリオの後日談・後日談・エンディングの後">後日談</h2><p>エンディングまで終えた後、次の7人と話すと、それぞれの後日談を見られます。終わった時の報酬を受け取っていない人は、受け取ってからです。</p><ul>${[[11, 'ムバルポロス旧市街', 'K-10', 'Tarnotik'], [153, 'ボヤーダ樹', 'F-4', 'Mandragora Warden'], [196, 'グスゲン鉱山', 'H-7', 'Hedrov'], [234, 'バストゥーク鉱山区', 'J-7', 'Gumbah'], [233, 'ドラギーユ城', 'I-9', 'Halver'], [239, 'ウィンダス石の区', 'K-7', 'Shantotto'], [247, 'ラバオ', 'G-6', 'Dancing Wolf（クエスト「誰そ彼そ」も終えていること）']].map(([id, z, p, n]) => `<li>${zl(id, z)}（${p}）：${n}</li>`).join('')}</ul><p class="note">後日談は、<a href="https://forum.square-enix.com/ffxi/threads/60934" rel="noopener" target="_blank">公式の告知</a>（2023年7月）が元です。</p>`;
  for (const m of Q.missions) {
    const isA = m.key === 'assault', isC = m.key === 'campaign', fill = x => (isA ? AS.row(x.no, msFill(m.key, x)) : (isC ? CP.row(x.no) : '') + msFill(m.key, x));
    const stN = m.list.filter(x => steps(m.key, x)).length, hj = stN ? 'の進め方と一覧' : isC && CP.n ? 'の任務一覧' : /ミッション$/.test(m.ja) ? 'の一覧' : 'のミッション一覧', al = ALIAS[m.key] ? `（${ALIAS[m.key]}）` : '';
    write(`mission/${m.key}.html`, head(`${m.ja}${al}${hj}（${m.list.length}件）｜${stN ? '行く場所と座標・報酬' : isC && CP.n ? 'やる事・人数・報酬・勲章' : 'チェックリスト'}｜${SITE_SHORT}`,
      `FF11「${m.ja}」${al}の${m.list.length}件を順番に一覧。${stN ? '行く場所と座標、話す相手、倒す敵、報酬を1つずつ。' : isC && CP.n ? 'やる事、人数、経験値と連合軍戦績、必要な勲章を1つずつ。' : ''}進めた物にチェックを付けて、どこまで進んだか確認できます。`, `${ORIGIN}/mission/${m.key}.html`)
      + `<main class="wide">${crumb(`<a href="${BASE}mission/index.html">ミッション</a>`, esc(m.ja))}<h1>${esc(m.ja)}${stN ? 'の進め方と一覧' : ''} <span class="cnt">${m.list.length}件</span></h1>${mNav(m.key)}${START[m.key] ? `<p class="lead"><b>始め方：</b>${START[m.key]}</p>` : ''}${isA ? AS.top : isC ? CP.top : ''}
<div class="tbl missions" data-ck="ms"><div class="r h"><div class="c-no">番号</div><div class="c-n">ミッション</div><div class="c-x">用語辞典</div></div>
${m.list.map((x, i) => `<div class="r" data-id="${esc(m.key + ':' + x.no)}"><div class="c-no">${i + 1}</div><div class="c-n"><b>${esc(x.ja || x.en)}</b><small>${esc(x.en)}</small>${steps(m.key, x)}${fill(x)}${msGot(x, msFill(m.key, x).includes('<b>称号</b>'))}</div><div class="c-x"><a href="${(ST[m.key + ':' + x.no] || {}).n ? `https://wiki.ffo.jp/html/${ST[m.key + ':' + x.no].n}.html` : ffo(x.ja || x.en)}" rel="noopener" target="_blank">見る</a></div></div>`).join('')}</div>
${m.key === 'tvr' ? TVR_AFTER : ''}${stN ? stNote : ''}${credit}${isA ? AS.note : isC ? CP.note : ''}${m.list.some(x => msFill(m.key, x)) ? (isA ? mfNote.replace('「条件」', '「すすめのレベル」') : mfNote) : ''}${m.list.some(x => msGot(x)) ? gotNote.replace('◆の付いた「称号」', '「称号」') : ''}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  }
  write('mission/index.html', head(`ミッションの一覧（${mTotal}件）｜ストーリーごとのチェックリスト｜${SITE_SHORT}`, `FF11のミッション${mTotal}件をストーリーごとに。三国ミッションから星唄・蝕世のエンブリオまで、行く場所と座標、話す相手、倒す敵、報酬を順番に。`, `${ORIGIN}/mission/index.html`)
    + `<main class="wide">${crumb('ミッション')}<h1>ミッション <span class="cnt">${mTotal}件</span></h1><p class="lead">どこで始まるか、どの順番で進めるかは <a href="#start">ミッションの始め方と、進める順番</a> へ。</p><div class="tiles">${Q.missions.map(m => tile(`${BASE}mission/${m.key}.html`, m.ja, m.list.length, m.ja[0], 'ms')).join('')}</div>
<h2 id="start" data-a="ミッションの始め方・ミッションの順番・ミッションを進める順番・ストーリーの順番・メインストーリー・ミッションの受け方・どのミッションから・ミッションの続き・ミッション 続き">ミッションの始め方と、進める順番</h2>
<p>最初は、所属している国のミッションと、${la('mission/rov.html', '星唄')}を進めます。星唄は、途中でほかのミッションを決まった所まで進める必要があるので、止まったら、そこで要るミッションを進めて戻ります。${la('mission/tvr.html', '蝕世のエンブリオ')}は、星唄を全部終えてからです。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">ミッション</div><div class="c-fx">始め方</div></div><div class="r"><div class="c-n"><b>三国のミッション</b></div><div class="c-fx">所属している国の街にいるガードと話して受けます。進めると国のランクが上がります。（${la('mission/sandy.html', 'サンドリア')}・${la('mission/bastok.html', 'バストゥーク')}・${la('mission/windurst.html', 'ウィンダス')}）</div></div>${['rov', 'roz', 'cop', 'toau', 'wotg', 'adoulin', 'tvr'].map(k => { const m = Q.missions.find(x => x.key === k); return `<div class="r"><div class="c-n"><a href="${BASE}mission/${k}.html">${esc(m.ja)}</a></div><div class="c-fx">${START[k]}</div></div>`; }).join('')}</div>
<h3>最初のイベントを後回しにした時</h3>
<p>次の物語は、最初のイベントを見るかどうかを選べます。見ない方を選ぶと、話は進みません。</p>
<ul><li>ジラートの幻影・プロマシアの呪縛・アドゥリンの魔境・ヴァナ・ディールの星唄</li><li>石の見る夢・シャントット帝国の陰謀・禁断の地アビセア</li></ul>
<p>後から始める時は、各地にある「Tales' Beginning」を調べます（プロマシアの呪縛は、始まるエリアにあります）。</p>
<p>アドゥリンの魔境を後回しにしたまま、Darcia に開拓者を志願するか「アドゥリン渡航免状」を買うか、星唄の「流るる血」で「ロゼッタ石」をもらうと、Tales' Beginning では見られなくなります。その時は「記憶のウタイビト」で見ます。</p>
<p class="note">公式の告知（2023年7月）が元です。</p>
<h2 id="rank" data-a="国のランク・国ランク・ミッションランク・ランクポイント・ランク上げ・ランクの上げ方・国ランクの上げ方・ランク10・クリスタルを渡す・クリスタルの寄進">国のランクの上げ方</h2>
<ul><li>国のランクは、決まったミッションを終えると上がります。どれで上がるかは、三国のミッションのページの「報酬」に「ランク2」「ランク3」のように書いてあります。</li>
<li>ランクポイントが足りないと受けられないミッションがあります。ポイントを満タンにしただけでは、ランクは上がりません。</li>
<li>ポイントをためるには、自分の国の門の脇に立っているガードに、クリスタルをトレードします（ミッションを受ける相手とは別の人です）。ランク1の間は受け取ってもらえません。</li>
<li>光と闇のクリスタルは、ほかの属性の倍たまります。満タンを超えた分は、個人戦績になります。</li>
<li>2015年5月14日のバージョンアップで、もらえるポイントが増え、前より少ないクリスタルでたまるようになりました。</li></ul>
<p class="note">「FF11用語辞典」の ランクポイント の記事を元にまとめました。何個で満タンになるかは、資料に数が無いので載せていません。</p>${credit}</main>` + foot);
  write('quest/index.html', head(`クエストの一覧（${qTotal}件）｜エリアごとのチェックリスト｜${SITE_SHORT}`, `FF11のクエスト${qTotal}件をエリアごとに。やり忘れの確認に。`, `${ORIGIN}/quest/index.html`)
    + `<main class="wide">${crumb('クエスト')}<h1>クエスト <span class="cnt">${qTotal}件</span></h1><div class="tiles">${Q.quests.map(a => tile(`${BASE}quest/${a.key}.html`, a.ja, a.list.length, a.ja[0], 'qs')).join('')}${tile(`${BASE}mission/index.html`, 'ミッション', mTotal, '任', 'ms')}</div><p class="same"><a href="${BASE}subquest.html">クエストの一覧に出ない頼まれごと（パス・扉のカギ・獣人の財宝・海図）</a><a href="${BASE}fame.html">名声の上げ方と名声ランク（確認NPC・名声が要るクエスト）</a></p>${credit}${wikiNote(Q.quests.reduce((n, a) => n + a.list.filter(q => q.wiki).length, 0))}</main>` + foot);

  const home = `<section class="box" id="quest"><h2>ミッション・クエスト（チェックリスト）<a class="all" href="${BASE}mission/index.html">ミッションの一覧へ</a><a class="all" href="${BASE}quest/index.html">クエストの一覧へ</a></h2>
<p class="note" style="margin:0 0 10px">やった物にチェックを付けて、やり忘れ・取り忘れを確認できます（チェックはこのブラウザに残ります）。</p>
<h3 class="tsub">ミッション（${mTotal}件）</h3><div class="tiles">${Q.missions.map(m => tile(`${BASE}mission/${m.key}.html`, m.ja, m.list.length, m.ja[0], 'ms')).join('')}</div>
<h3 class="tsub">クエスト（${qTotal}件）</h3><div class="tiles">${Q.quests.map(a => tile(`${BASE}quest/${a.key}.html`, a.ja, a.list.length, a.ja[0], 'qs')).join('')}</div></section>`;
  return { home, urls, quests: Q.quests, counts: { quests: qTotal, missions: mTotal } };
}
