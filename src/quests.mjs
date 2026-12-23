// クエスト・ミッションのチェックリスト（data/quests.json＝Journal-FFXI-JP・GPL-3.0 から名前・場所・NPC・条件・報酬だけ）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';

export function writeQuests(ctx) {
  const { items, JOB_LIST, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile } = ctx;
  const file = path.join(DATA, 'quests.json');
  if (!fs.existsSync(file)) return { home: '', urls: [], counts: { quests: 0, missions: 0 } };
  const Q = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.mkdirSync(path.join(SITE, 'data'), { recursive: true }); fs.copyFileSync(file, path.join(SITE, 'data', 'quests.json')); // GPL-3.0：使った形のデータも公開する
  // 元データに無いクエスト（ジュノ・アビセア・アドゥリンなど）を外のウィキ FFXIclopedia（CC BY-SA 3.0）から足す（src/quests_wiki.json・tools/quests/make.mjs が作る。12/10 ボス「項目は全部載せる勢いに」）。
  // 元データにある名前は足さない。区分が元データに無い物（アビセア・アドゥリン）は後ろに足す。足した分の行には※と出典の注記
  const wfile = path.join(path.dirname(DATA), 'src', 'quests_wiki.json');
  const W = fs.existsSync(wfile) ? JSON.parse(fs.readFileSync(wfile, 'utf8')) : { areas: [] };
  if (W.areas.length) fs.copyFileSync(wfile, path.join(SITE, 'data', 'quests_wiki.json')); // CC BY-SA 3.0：足した分のデータも公開する
  const qk = s => (s || '').replace(/\s*\((Quest|Jeuno|Abyssea)\)$/, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const seen = new Set(Q.quests.flatMap(a => a.list.map(q => qk(q.en))));
  for (const wa of W.areas) {
    let a = Q.quests.find(x => x.key === wa.key);
    if (!a) { a = { key: wa.key, ja: wa.ja, list: [] }; Q.quests.push(a); }
    for (const q of wa.list) if (!seen.has(qk(q.en))) { seen.add(qk(q.en)); a.list.push({ ...q, wiki: true }); }
  }
  // 各クエストの欄を外のウィキ（FFXIclopedia の {{Quest}} の欄）から補う（src/quests_fill.json・tools/quests/fill.mjs。12/15 ボス「取り敢えず情報を増やしていく」）：
  // 持っていく物・もらえる称号・次のクエストと、元データで空だった条件・前提・報酬。補った欄には※
  const ffile = path.join(path.dirname(DATA), 'src', 'quests_fill.json');
  const F = fs.existsSync(ffile) ? JSON.parse(fs.readFileSync(ffile, 'utf8')).q : {};
  if (Object.keys(F).length) fs.copyFileSync(ffile, path.join(SITE, 'data', 'quests_fill.json')); // CC BY-SA 3.0：補った分のデータも公開する
  for (const a of Q.quests) for (const q of a.list) { const x = F[q.en]; if (!x) continue; q.fill = {};
    for (const k of ['req', 'prereq', 'reward']) if (!q[k] && x[k]) { q[k] = x[k]; q.fill[k] = 1; }
    for (const k of ['items', 'title', 'next']) if (x[k]) q[k] = x[k]; }
  // 名声の条件が今の値と違う・抜けているクエストを直す（元データと外のウィキには緩和の前の値などが残っている）。数は FF11用語辞典の地域ごとの一覧（ジュノ 25170・サンドリア 23789・バストゥーク 25131・ウィンダス 25169 ほか）と
  // 個別の記事の両方を見て、個別の記事に名声ランクがはっきり書いてある物だけ（12/19）。元の文の「Fame 4」の数だけを替え、ほかの条件は残す。無い物は後ろに足す
  const REQ_FIX = { 'ゴブリンのかばん5': 3, 'ヨバクリのかばん1': 3, 'ヨバクリのかばん2': 3, 'ヨバクリのかばん3': 3, 'ヨバクリのかばん4': 4, 'ゴウツバクリのかばん': 4,
    '天晶堂入会': 3, 'やさしいカカシ': 4, 'アンチーク・コレクター': 3, 'タルットカード収集': 3, 'マイ占い玉を作ろう！': 3, '署名を集めろ': 4,
    '見習い登用試験2': 2, '総長講話会': 1, '北の地の秘法': 5, '魔法屋のチラシ': 1, '幸せのさじ加減': 4, '11人目の真実': 2, '決別': 3,
    '星降る丘': 1, 'スターオニオンズ危機一髪': 4, 'ヤクソク': 7, '天からの贈り物': 2, '死神のまなざし': 3, '港の落とし物': 1, '腹が減ったはただの建前': 2 };
  const FIX_AREA = { sandoria: "San d'Oria", bastok: 'Bastok', windurst: 'Windurst', jeuno: 'Jeuno', adoulin: 'Adoulin' };
  // 受ける場所の誤り（用語辞典 10167・1000 は商業区。2026-12-20）
  for (const a of Q.quests) for (const q of a.list) if (q.ja === '力と覚悟') { q.zone = 'Bastok Markets'; q.loc = 'Bastok Markets (F-9)'; }
  // 座標の誤り（用語辞典 30520・BG-wiki とも K-7。2026-12-20）
  for (const a of Q.quests) for (const q of a.list) if (q.ja === '新魔法フェイス（バストゥーク）') q.loc = 'Port Bastok (K-7)';
  const fixLeft = new Set(Object.keys(REQ_FIX));
  for (const a of Q.quests) for (const q of a.list) { const r = REQ_FIX[q.ja]; if (!r || a.key === 'abyssea') continue; fixLeft.delete(q.ja);
    q.req = /Fame\s*:?\s*[\d?]/.test(q.req || '') ? q.req.replace(/Fame\s*:?\s*[\d?]/, `Fame ${r}`) : [q.req, `${FIX_AREA[a.key] || ''} Fame ${r}`.trim()].filter(Boolean).join(', '); }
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
  const reqTxt = r => esc(NATION.reduce((t, [e, j]) => t.replace(new RegExp(e + '(?= Fame)', 'g'), j), r)).replace(/Lv\.?\s?(\d+)\+/g, 'Lv$1以上').replace(/\b([A-Z]{3})\b/g, (m, c) => jobByEns.get(c) || m).replace(/Fame/g, '名声').replace(/Rank/g, 'ランク');
  // 桁区切りのカンマ（3,000 gil）で割れないよう、先に外す（12/15。前は「3・000ギル」と出ていた）
  const nocomma = s => (s || '').replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
  const fmtN = n => Number(n).toLocaleString('en-US');
  const POINTS = [[/gil/i, 'ギル'], [/cruor/i, 'クルオ'], [/bayld/i, 'ベヤルド'], [/experience points?/i, '経験値']];
  const pointsTxt = x => { // 「1000 gil」「100-200 gil」「400 Cruor」→ 数＋日本語の単位
    for (const [re, ja] of POINTS) { const m = new RegExp('^(\\d+)(?:\\s*(?:-|~|to)\\s*(\\d+))?\\s*' + re.source + '$', 'i').exec(x); if (m) return fmtN(m[1]) + (m[2] ? '〜' + fmtN(m[2]) : '') + ja; }
    return '';
  };
  const rewardTxt = r => nocomma(r).split(/\s*(?:,|\/| and )\s*/).filter(Boolean).map(x => {
    const id = itemByEn.get(x.toLowerCase().replace(/^\d+x?\s+/, ''));
    if (id) return `<a href="${BASE}item/${id}.html">${esc(items.get(id).ja)}</a>`;
    const job = /^(.+?) job$/i.exec(x); if (job && jobByEn.get(job[1].toLowerCase())) return `${esc(jobByEn.get(job[1].toLowerCase()))}になれる`;
    const pt = pointsTxt(x); if (pt) return pt;
    const w = ITEM_WORD.get(x.toLowerCase()); if (w) return w;
    const kim = /^(.+?)\s*\(key item\)$/i.exec(x), ki = kim && kiByEn.get(zkey(kim[1])); if (ki) return `${esc(ki)}<small class="ki">（だいじなもの）</small>`;
    return `<span class="en">${esc(x)}</span>`;
  }).join('・').replace(/：・/g, '：');
  const questKey = new Map(Q.quests.flatMap(a => a.list.map(q => [q.en, a.key])));
  const qLink = x => questKey.has(x) ? `<a href="${BASE}quest/${questKey.get(x)}.html#r-${encodeURIComponent(questKey.get(x) + ':' + x)}">${esc(questJa.get(x) || x)}</a>` : `<span class="en">${esc(x)}</span>`;
  const prereqTxt = p => (p || '').split(/\s*(?:,|\/)\s*/).filter(Boolean).map(qLink).join('・');
  // 次のクエスト：ウィキの「次」と、ほかのクエストの前提にこのクエストがある物
  const nextOf = new Map();
  for (const a of Q.quests) for (const q of a.list) for (const p of (q.prereq || '').split(/\s*(?:,|\/)\s*/).filter(x => questKey.has(x))) { if (!nextOf.has(p)) nextOf.set(p, new Set()); nextOf.get(p).add(q.en); }
  const nextTxt = q => { const l = new Set([...(q.next || '').split(/\s*,\s*/).filter(Boolean), ...(nextOf.get(q.en) || [])]); l.delete(q.en); return [...l].slice(0, 6).map(qLink).join('・'); };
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
    let x = x0.trim(), note = '', n = '';
    const w = ITEM_WORD.get(x.toLowerCase()) || pointsTxt(x); if (w) return esc(w);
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
  const itemsTxt = r => { // 「A or」「or B」の続きは「または」でつなぐ
    const parts = nocomma(r).split(/\s*,\s*/).filter(Boolean);
    let out = '';
    parts.forEach((p, i) => {
      const orNext = /\s+(?:or|and\/or)$/i.exec(p), orPrev = /^or\s+/i.test(p);
      const body = p.replace(/\s+(?:or|and\/or)$/i, '').replace(/^or\s+/i, '');
      if (i) out += orPrev ? 'または' : (/：$/.test(out) ? '' : '・');
      out += body ? itemOne(body) : '';
      if (orNext && i < parts.length - 1) { out += orNext[0].trim().toLowerCase() === 'or' ? 'または' : 'または両方'; parts[i + 1] = parts[i + 1].replace(/^or\s+/i, ''); out += '\u0000'; }
    });
    return out.replace(/\u0000・/g, '').replace(/\u0000/g, '');
  };
  const titleTxt = r => (r || '').split(/\s*,\s*/).filter(Boolean).map(x => { const t = titleByEn.get(zkey(x)); return t ? `<a href="${BASE}titles.html#r-${t.id}">${esc(t.ja)}</a>` : `<span class="en">${esc(x)}</span>`; }).join('・');
  const fm = (q, k) => q.fill && q.fill[k] ? '<sup class="nl" title="外のウィキから補った欄">※</sup>' : '';

  // ── クエスト（エリアごと・ゾーンの帯・チェック欄）
  const qTotal = Q.quests.reduce((a, b) => a + b.list.length, 0);
  const qNav = cur => `<nav class="catnav"><div><span class="lbl">クエスト</span>${Q.quests.map(a => a.key === cur ? `<b>${esc(a.ja)}</b>` : `<a href="${BASE}quest/${a.key}.html">${esc(a.ja)}</a>`).join('')}<a href="${BASE}mission/index.html">ミッション</a></div></nav>`;
  const ffoQ = q => q.ffo ? `https://wiki.ffo.jp/html/${q.ffo}.html` : ffo(q.ja || q.en);
  const wikiNote = n => n ? `<p class="note">※の付いたクエスト（${n}件）は、元データに無いので、外のウィキ（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Quests" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の区分から足した物です。日本語名は、FF11用語辞典の記事で英語名が合うことを確かめた物だけで、確かめられない物は英語のままです。場所・依頼する人は最初に受ける所の1つだけです。この部分は同じ CC BY-SA 3.0 で使えます（<a href="${BASE}data/quests_wiki.json">データ</a>）。</p>` : '';
  const fillNote = n => n ? `<p class="note">※の付いた「持っていく物」「称号」と、※の付いた条件・前提・報酬（${n}件のクエスト）は、外のウィキ（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Quests" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の各クエストの欄から補った物です（英語のままの物は、日本語名を確かめられなかった物）。この部分は同じ CC BY-SA 3.0 で使えます（<a href="${BASE}data/quests_fill.json">データ</a>）。「次」には、ほかのクエストの前提に名前がある物も入れています。</p>` : '';
  const credit = `<p class="note">一覧の元データ：有志が公開しているデータ（GPL-3.0・<a href="${BASE}data/quests.json">このサイトで使った形のデータ</a>）。名前・場所・依頼する人・条件・報酬だけを使い、手順の文は載せていません。名声の条件のうち、「FF11用語辞典」の記事と違っていた${Object.keys(REQ_FIX).length}件は、記事の値に直しています。手順や細かい条件は、各クエストの「用語辞典」から見てください。</p>`;
  for (const a of Q.quests) {
    const byZone = new Map();
    for (const q of a.list) { const z = zoneTxt(q.zone) || 'そのほか'; if (!byZone.has(z)) byZone.set(z, []); byZone.get(z).push(q); }
    if (byZone.has('そのほか')) { const o = byZone.get('そのほか'); byZone.delete('そのほか'); byZone.set('そのほか', o); } // 場所の分からない物は最後に
    write(`quest/${a.key}.html`, head(`${a.ja}のクエスト一覧（${a.list.length}件）｜チェックリスト｜${SITE_SHORT}`,
      `FF11 ${a.ja}のクエスト${a.list.length}件を、場所ごとに一覧。依頼する人・条件・報酬つきで、やった物にチェックを付けて、やり忘れを確認できます。`, `${ORIGIN}/quest/${a.key}.html`)
      + `<main class="wide">${crumb(`<a href="${BASE}quest/index.html">クエスト</a>`, esc(a.ja))}<h1>${esc(a.ja)}のクエスト <span class="cnt">${a.list.length}件</span></h1>
<p class="lead">やったクエストにチェックを付けると、「まだの物だけ」で残りが分かります（チェックはこのブラウザに残ります）。</p>${qNav(a.key)}
<nav class="bands">${[...byZone].map(([z, l]) => `<a href="#${encodeURIComponent(z)}" data-band="${esc(z)}">${esc(z)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="tbl quests" data-ck="qs"><div class="r h"><div class="c-n">クエスト</div><div class="c-loc">場所</div><div class="c-npc">依頼する人</div><div class="c-req">条件・前提</div><div class="c-rw">報酬</div><div class="c-x">用語辞典</div></div>
${[...byZone].map(([z, l]) => `<div class="band" id="${esc(z)}" data-band="${esc(z)}">${esc(z)} <span>${l.length}件</span></div>` + l.map(q => `<div class="r" data-id="${esc(a.key + ':' + q.en)}"><div class="c-n"><b>${esc(q.ja || q.en)}</b>${q.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : ''}${q.rep ? ' <span class="tag rep">くり返し可</span>' : ''}${q.locked ? ' <span class="tag nm">受けられない事あり</span>' : ''}${q.ja ? `<small>${esc(q.en)}</small>` : ''}</div><div class="c-loc">${locTxt(q.zone, q.loc)}</div><div class="c-npc">${esc(q.npc)}</div><div class="c-req">${q.req ? reqTxt(q.req) + fm(q, 'req') : ''}${q.prereq ? `<div class="pre">前提：${prereqTxt(q.prereq)}${fm(q, 'prereq')}</div>` : ''}${q.items ? `<div class="pre">持っていく物：${itemsTxt(q.items)}<sup class="nl" title="外のウィキから">※</sup></div>` : ''}${nextTxt(q) ? `<div class="pre">次：${nextTxt(q)}</div>` : ''}${!q.req && !q.prereq && !q.items && !nextTxt(q) ? '<span class="nl">—</span>' : ''}</div><div class="c-rw">${q.reward ? rewardTxt(q.reward) + fm(q, 'reward') : ''}${q.title ? `<div class="pre">称号：${titleTxt(q.title)}<sup class="nl" title="外のウィキから">※</sup></div>` : gotTi(q.en) ? `<div class="pre">称号：${gotTi(q.en)}<sup class="nl" title="外のウィキから">◆</sup></div>` : ''}${gotKi(q.en) ? `<div class="pre">だいじなもの：${gotKi(q.en)}</div>` : ''}${!q.reward && !q.title && !gotTi(q.en) && !gotKi(q.en) ? '<span class="nl">—</span>' : ''}</div><div class="c-x"><a href="${ffoQ(q)}" rel="noopener" target="_blank">見る</a></div></div>`).join('')).join('')}</div>
${a.list.some(q => !q.wiki) ? credit : ''}${wikiNote(a.list.filter(q => q.wiki).length)}${fillNote(a.list.filter(q => q.fill).length)}${a.list.some(q => gotKi(q.en) || (!q.title && gotTi(q.en))) ? gotNote : ''}</main><script src="${BASE}list.js?v=${VER}"></script>` + foot);
  }

  // ── ミッション（ストーリーごと・チェック欄）
  const mTotal = Q.missions.reduce((a, b) => a + b.list.length, 0);
  const mNav = cur => `<nav class="catnav"><div><span class="lbl">ミッション</span>${Q.missions.map(m => m.key === cur ? `<b>${esc(m.ja)}</b>` : `<a href="${BASE}mission/${m.key}.html">${esc(m.ja)}</a>`).join('')}</div></nav>`;
  // ミッションの、受ける相手・場所・条件・報酬・称号（src/missions_fill.json＝tools/missions で FFXIclopedia の各ミッションの箱の欄から集めた物）。
  // 日本語にできた部分だけ出す（英語の文が残る部分は出さない）。受ける相手（NPC名）は英語のまま
  const mfF = path.join(DATA, '..', 'src', 'missions_fill.json'); const MF = fs.existsSync(mfF) ? JSON.parse(fs.readFileSync(mfF, 'utf8')) : {};
  const jaOnly = h => !/[A-Za-z]{3}/.test(h.replace(/<[^>]*>/g, '').replace(/Lv\d+/g, ''));
  const parts = (r, f) => String(r).split(/\s*,\s*(?![0-9]{3})/).filter(Boolean).map(f).filter(h => h && jaOnly(h));
  const msFill = (key, x) => { const f = MF[key + ':' + x.no]; if (!f) return '';
    const p = [];
    if (f.npc) { const z = f.zone || f.loc ? locTxt(f.zone || String(f.loc).replace(/\s*\([A-Z]-\d+\)\s*$/, ''), f.loc) : ''; p.push('<b>受ける</b>' + esc(f.npc) + (z && jaOnly(z.replace(/<span class="grid">.*?<\/span>/, '')) ? `（${z}）` : '')); }
    if (f.req) { const l = parts(f.req, reqTxt); if (l.length) p.push('<b>条件</b>' + l.join('・')); }
    if (key === 'assault') { const a = []; if (f.area && jaOnly(esc(zoneTxt(f.area)))) a.push(esc(zoneTxt(f.area))); if (f.members) a.push(esc(f.members) + '人'); if (/^\d+$/.test(f.time || '')) a.push('制限時間' + f.time + '分'); if (a.length) p.push('<b>作戦</b>' + a.join('・')); }
    const rw = []; if (f.reward) { const am = /^([\d,]+(?:-[\d,]+)?) Assault Points$/.exec(f.reward); if (am) rw.push('作戦戦績 ' + am[1]); else rw.push(...parts(f.reward, rewardTxt)); }
    if (rw.length) p.push('<b>報酬</b>' + rw.join('・'));
    if (f.title) { const l = parts(f.title, titleTxt); if (l.length) p.push('<b>称号</b>' + l.join('・')); }
    return p.map(h => `<small class="acq1 mf">${h}</small>`).join(''); };
  const mfNote = '<p class="note">「受ける」「条件」「作戦」「報酬」と、「称号」の欄は、FFXIclopedia（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Missions" rel="noopener" target="_blank">Category:Missions</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の各ミッションの欄を元に、日本語にできた部分だけを出した物です（受ける相手の名前は英語のまま。欄が空のミッションには出ません）。この部分は同じ CC BY-SA 3.0 で使えます。今のゲームと違う所があり得ます。</p>';
  const msGot = (x, noTi) => { const p = []; if (!noTi && gotTi(x.en)) p.push('称号 ' + gotTi(x.en)); if (gotKi(x.en)) p.push('だいじなもの ' + gotKi(x.en)); return p.length ? `<small class="acq1"><b>手に入る</b>${p.join('／')}</small>` : ''; };
  for (const m of Q.missions) {
    write(`mission/${m.key}.html`, head(`${m.ja}のミッション一覧（${m.list.length}件）｜チェックリスト｜${SITE_SHORT}`,
      `FF11「${m.ja}」のミッション${m.list.length}件を順番に一覧。進めた物にチェックを付けて、どこまで進んだか確認できます。`, `${ORIGIN}/mission/${m.key}.html`)
      + `<main class="wide">${crumb(`<a href="${BASE}mission/index.html">ミッション</a>`, esc(m.ja))}<h1>${esc(m.ja)} <span class="cnt">${m.list.length}件</span></h1>${mNav(m.key)}
<div class="tbl missions" data-ck="ms"><div class="r h"><div class="c-no">番号</div><div class="c-n">ミッション</div><div class="c-x">用語辞典</div></div>
${m.list.map((x, i) => `<div class="r" data-id="${esc(m.key + ':' + x.no)}"><div class="c-no">${i + 1}</div><div class="c-n"><b>${esc(x.ja || x.en)}</b><small>${esc(x.en)}</small>${msFill(m.key, x)}${msGot(x, msFill(m.key, x).includes('<b>称号</b>'))}</div><div class="c-x"><a href="${ffo(x.ja || x.en)}" rel="noopener" target="_blank">見る</a></div></div>`).join('')}</div>
${credit}${m.list.some(x => msFill(m.key, x)) ? mfNote : ''}${m.list.some(x => msGot(x)) ? gotNote.replace('◆の付いた「称号」', '「称号」') : ''}</main><script src="${BASE}list.js?v=${VER}"></script>` + foot);
  }
  write('mission/index.html', head(`ミッションの一覧（${mTotal}件）｜ストーリーごとのチェックリスト｜${SITE_SHORT}`, `FF11のミッション${mTotal}件をストーリーごとに。`, `${ORIGIN}/mission/index.html`)
    + `<main class="wide">${crumb('ミッション')}<h1>ミッション <span class="cnt">${mTotal}件</span></h1><div class="tiles">${Q.missions.map(m => tile(`${BASE}mission/${m.key}.html`, m.ja, m.list.length, m.ja[0], 'ms')).join('')}</div>${credit}</main>` + foot);
  write('quest/index.html', head(`クエストの一覧（${qTotal}件）｜エリアごとのチェックリスト｜${SITE_SHORT}`, `FF11のクエスト${qTotal}件をエリアごとに。やり忘れの確認に。`, `${ORIGIN}/quest/index.html`)
    + `<main class="wide">${crumb('クエスト')}<h1>クエスト <span class="cnt">${qTotal}件</span></h1><div class="tiles">${Q.quests.map(a => tile(`${BASE}quest/${a.key}.html`, a.ja, a.list.length, a.ja[0], 'qs')).join('')}${tile(`${BASE}mission/index.html`, 'ミッション', mTotal, '任', 'ms')}</div><p class="same"><a href="${BASE}fame.html">名声の上げ方と名声ランク（確認NPC・名声が要るクエスト）</a></p>${credit}${wikiNote(Q.quests.reduce((n, a) => n + a.list.filter(q => q.wiki).length, 0))}</main>` + foot);

  const home = `<section class="box" id="quest"><h2>ミッション・クエスト（チェックリスト）<a class="all" href="${BASE}mission/index.html">ミッションの一覧へ</a><a class="all" href="${BASE}quest/index.html">クエストの一覧へ</a></h2>
<p class="note" style="margin:0 0 10px">やった物にチェックを付けて、やり忘れ・取り忘れを確認できます（チェックはこのブラウザに残ります）。</p>
<h3 class="tsub">ミッション（${mTotal}件）</h3><div class="tiles">${Q.missions.map(m => tile(`${BASE}mission/${m.key}.html`, m.ja, m.list.length, m.ja[0], 'ms')).join('')}</div>
<h3 class="tsub">クエスト（${qTotal}件）</h3><div class="tiles">${Q.quests.map(a => tile(`${BASE}quest/${a.key}.html`, a.ja, a.list.length, a.ja[0], 'qs')).join('')}</div></section>`;
  return { home, urls, quests: Q.quests, counts: { quests: qTotal, missions: mTotal } };
}
