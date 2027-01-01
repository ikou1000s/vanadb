// ウェポンスキル1つずつのページ（ws/番号.html・2026-12-25・Addness fc1958b6）
// 一覧（ws/index.html）と同じ元データから：覚え方・修正・TP補正。ここで足すのは、連携の相手・スキルが届くレベル・性能の文に名前が出る装備・ブログの装備セット
import { EMPY_WS } from './echoes.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';

// 連携の決まり29通り：[先のWSの属性, 後のWSの属性, 出来る連携]。ブログの記事164（連携の計算機）と同じ表
export const RULES = `溶解切断切断 溶解衝撃核熱 硬化衝撃衝撃 硬化収縮収縮 硬化振動分解 炸裂切断切断 炸裂収縮重力 切断溶解溶解 切断炸裂炸裂 切断振動振動 衝撃溶解溶解 衝撃炸裂炸裂 振動硬化硬化 振動衝撃衝撃 貫通振動振動 貫通収縮収縮 貫通切断湾曲 収縮炸裂炸裂 収縮貫通貫通 核熱重力重力 核熱分解光 重力分解分解 重力湾曲闇 分解湾曲湾曲 分解核熱光 湾曲核熱核熱 湾曲重力闇 光光光 闇闇闇`
  .split(' ').map(s => (s.length === 3 ? [...s] : s.length === 5 ? [s.slice(0, 2), s.slice(2, 4), s.slice(4)] : [s.slice(0, 2), s.slice(2, 4), s.slice(4, 6)]));
const MB = { 溶解: '火', 硬化: '氷', 炸裂: '風', 切断: '土', 衝撃: '雷', 振動: '水', 貫通: '光', 収縮: '闇', 核熱: '火・光', 分解: '風・雷', 湾曲: '氷・水', 重力: '土・闇', 光: '火・風・雷・光', 闇: '氷・土・水・闇' };
const LVL = { 光: 3, 闇: 3, 核熱: 2, 分解: 2, 湾曲: 2, 重力: 2 };
const ORDER = ['光', '闇', '核熱', '分解', '湾曲', '重力', '溶解', '硬化', '炸裂', '切断', '衝撃', '振動', '貫通', '収縮'];
// イオニックウェポンのアフターマス中だけ先頭に加わる属性（記事164と同じ）
const AM = { 四神円舞: '光', エクゼンテレター: '光', レクイエスカット: '闇', レゾルーション: '光', ルイネーター: '闇', アップヒーバル: '光', エントロピー: '闇', スターダイバー: '闇', 瞬: '光', '十二之太刀・照破': '光', レルムレイザー: '光', シャッターソウル: '闇', エイペクスアロー: '光', ラストスタンド: '光' };
const ERGON_WS = { エクズデーション: '古の棍', デミディエーション: '先の剣' };
const RANKS = ['A+', 'A', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'E', 'F'];
const RANK_KEY = { 格闘: 'hand_to_hand', 短剣: 'dagger', 片手剣: 'sword', 両手剣: 'great_sword', 片手斧: 'axe', 両手斧: 'great_axe', 両手鎌: 'scythe', 両手槍: 'polearm', 片手刀: 'katana', 両手刀: 'great_katana', 片手棍: 'club', 両手棍: 'staff', 弓術: 'archery', 射撃: 'marksmanship' };

// 先の第1属性から順に、後の属性を順に見て、最初に当たった組（記事164と同じ順）
export const pair = (a, b) => { for (const x of a) for (const y of b) { const r = RULES.find(z => z[0] === x && z[1] === y); if (r) return r[2]; } return ''; };

// マジックバースト（MB）になる魔法か。元はFF11用語辞典「マジックバースト」の一覧（1074）と「ブルーバースト」（3242）。一覧に無い魔法は、なるかどうか確かめていないので null
// 返す値：dmg＝ダメージの魔法／weak＝弱体・吸収・歌（当たりやすくなる）／blue＝魔法系の青魔法（ブルーバーストかアジュールローが要る）
const MB_WEAK = /^(スロウ|パライズ|サイレス|アドル|グラビデ|ポイズン|ポイゾガ|スリプル|スリプガ|ブライン|ブレイク|ブレクガ|バインド|ディストラ|フラズル|イナンデーション|フラッシュ|アブゾ|スタン$|哀車の術|呪縛の術|捕縄の術|暗闇の術|毒盛の術|幽林の術|魔物のララバイ|魔物達のララバイ|魔法のフィナーレ|(戦場|修羅)のエレジー|恋情のノクターン|[炎氷風土雷水光闇]のスレノディ)/;
const MB_DMG = /^(バニシュ|ホーリー|ディア(II|III|ガ)?$|バイオ|ドレイン|アスピル|デス$|メルトン$|[火氷風土雷水]遁の術|魔物のレクイエム)/;
export function mbKind(s, skillJa, blue) {
  if (!(s.element >= 0 && s.element <= 7) || !((s.targets || 0) & 32) || s.unlearnable) return null;
  if (s.type === 'BlueMagic') return blue && blue.sc && blue.sc.length ? null : 'blue';
  if (skillJa === '精霊魔法' || MB_DMG.test(s.ja)) return 'dmg';
  return MB_WEAK.test(s.ja) ? 'weak' : null;
}
const mbChip = (SC_JA, esc) => { const en = new Map(Object.entries(SC_JA).map(([e, j]) => [j, e])); return p => `<span class="sc sc-${esc(en.get(p) || p)}">${esc(p)}</span>`; };
const recipes = (r, chip) => RULES.filter(z => z[2] === r).map(([a, b]) => `<span style="white-space:nowrap">${chip(a)} → ${chip(b)}</span>`).join('　');
const lv = r => LVL[r] || 1;
// 魔法のページに出す「マジックバーストになる連携」。el＝属性の名前
export function mbHtml(el, kind, { SC_JA, esc, BASE, name, what }) {
  const l = ORDER.filter(r => MB[r].split('・').includes(el)); if (!l.length) return '';
  const chip = mbChip(SC_JA, esc);
  const more = kind === 'blue' ? '青魔法は、先に<b>ブルーバースト</b>か<b>アジュールロー</b>を使っておかないと、連携に合わせてもマジックバーストになりません。ブレスの青魔法は、当たりやすくなるだけでダメージは増えません。'
    : kind === 'weak' ? 'マジックバーストにすると敵に当たりやすくなります（弱体の効き目そのものは強くなりません）。' : '';
  return `<h2 id="mb">マジックバーストになる連携</h2><p>${esc(name)}は${esc(el)}属性の${esc(what)}です。次の連携が出た直後に当てると、マジックバースト（MB）になります。${more}</p><div class="tbl simple2"><div class="r h"><div class="c-n">連携</div><div class="c-fx">作り方（先の技の属性 → 後の技の属性）</div></div>${l.map(r => `<div class="r"><div class="c-n">${chip(r)}<small>レベル${lv(r)}</small></div><div class="c-fx">${recipes(r, chip)}</div></div>`).join('')}</div><p class="note">どの連携でどの魔法がMBになるかは <a href="${BASE}mb.html">連携とマジックバーストの早見表</a>、どの技がどの属性を持つかは <a href="${BASE}ws/index.html">ウェポンスキルの一覧</a> で見られます。</p>`;
}
// 連携とマジックバーストの早見表 → mb.html。spells＝[魔法, 種類(dmg/weak/blue), 属性の名前, 魔法の分類の名前]
export function writeMbPage({ spells, SC_JA, esc, BASE, ORIGIN, SITE_SHORT, head, foot, write, crumb }) {
  const chip = mbChip(SC_JA, esc), EL = ['火', '氷', '風', '土', '雷', '水', '光', '闇'], a = s => `<a href="${BASE}spell/${s.id}.html">${esc(s.ja)}</a>`;
  const seen = new Set(), list = spells.filter(([s]) => !seen.has(s.ja) && seen.add(s.ja)), cats = [...new Set(list.map(x => x[3]))].sort((x, y) => (y === '精霊魔法') - (x === '精霊魔法'));
  if (list.length < 250) throw new Error('MBになる魔法が少なすぎる：' + list.length);
  const cell = el => cats.map(c => [c, list.filter(x => x[2] === el && x[3] === c)]).filter(x => x[1].length).map(([c, l]) => { const h = l.map(x => a(x[0])).join('・'); return l.length > 12 && c !== '精霊魔法' ? `<details class="abmore"><summary>${esc(c)}（${l.length}件）を見る</summary>${h}</details>` : `<b>${esc(c)}</b>　${h}`; }).join('<br>').replace(/<\/details><br>/g, '</details>');
  write('mb.html', head(`連携表とマジックバーストの早見表｜連携の作り方29通りとMBになる魔法｜${SITE_SHORT}`, `FF11の連携表。連携14種類の作り方29通りと、マジックバースト（MB）になる属性、その属性の魔法${list.length}件（精霊・神聖・暗黒・弱体・忍術・歌・青魔法）を一覧で。`, `${ORIGIN}/mb.html`)
    + `<main class="wide">${crumb('連携とマジックバーストの早見表')}<h1>連携表とマジックバーストの早見表</h1>
<p class="lead">どの属性の技を、どの順で撃つと何の連携になるかの表です。連携が出た直後に、その連携に合う属性の魔法を当てるとマジックバースト（MB）になり、ダメージが増えて、敵にも当たりやすくなります。</p>
<h2 id="chain">連携の作り方と、MBになる属性 <span class="cnt">29通り</span></h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">連携</div><div class="c-fx">MBになる属性と、作り方（先の技の属性 → 後の技の属性）</div></div>${ORDER.map(r => `<div class="r"><div class="c-n">${chip(r)}<small>レベル${lv(r)}</small></div><div class="c-fx"><b>MB：${MB[r].split('・').map(e => `<a href="#el-${EL.indexOf(e)}">${e}</a>`).join('・')}</b><br>${recipes(r, chip)}</div></div>`).join('')}</div>
<p class="note">どの技がどの属性を持つかは <a href="${BASE}ws/index.html">ウェポンスキルの一覧</a> で、技ごとに次の相手・前の相手を見られます。</p>
<h2 id="spell">属性ごとの、MBになる魔法 <span class="cnt">${list.length}件</span></h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">属性</div><div class="c-fx">合う連携と、その属性の魔法</div></div>${EL.map((e, i) => `<div class="r" id="el-${i}"><div class="c-n"><b>${e}</b></div><div class="c-fx">${ORDER.filter(r => MB[r].split('・').includes(e)).map(chip).join(' ')}<br>${cell(e)}</div></div>`).join('')}</div>
<ul class="note"><li>弱体や歌は、MBにすると当たりやすくなります。効き目そのものは強くなりません。</li><li>青魔法は、先にブルーバースト（青魔道士Lv25）かアジュールローを使っておかないとMBになりません。物理の青魔法は入れていません。ブレスの青魔法は、当たりやすくなるだけでダメージは増えません。</li><li>スレノディの属性は、名前の属性と違います（炎のスレノディは水属性）。</li><li>ここに無い敵向けの魔法（ディスペル・リポーズ・ジオ◯◯など）は、MBになるかを確かめられていないので載せていません。</li></ul>
<p class="src">連携の決まりと魔法の属性はゲームのデータと有志の公開データから、MBになる魔法の種類は <a href="https://wiki.ffo.jp/html/1074.html" rel="noopener" target="_blank">FF11用語辞典「マジックバースト」</a> で確かめました。</p>
</main>` + foot);
  return list.length;
}

const FORM = /^((?:潜在能力|デュナミス|ソーティ):)?(.+?)(:ダメージ\+\d+%)?$/;
const usable = w => w.ja && w.ja !== '.';
// 装備の性能の文（ゲームの表記）に出るWSの名前を、そのWSのページへのリンクにする
export function wsLinker(DATA, BASE) {
  const by = new Map(); for (const w of readLua(path.join(DATA, 'weapon_skills.lua')).values()) if (usable(w) && !by.has(w.ja)) by.set(w.ja, w.id);
  return html => html.split(/(<br>|[\s　]+)/).map(t => { const m = FORM.exec(t); return m && by.has(m[2]) ? `${m[1] || ''}<a href="${BASE}ws/${by.get(m[2])}.html">${m[2]}</a>${m[3] || ''}` : t; }).join('');
}

export function writeWsPages(ctx) {
  const { wss, groups, items, desc, hasPage, ranks, blogUses, JOB_LIST, SC_JA, lsb, wsHow, wsTag, wsMod, wsTp, scCell, jobGrid, wsKey, write, head, foot, esc, BASE, ORIGIN, SITE_SHORT, crumb, ffo, trustUsers = () => '', listed } = ctx;
  const CAPS = JSON.parse(fs.readFileSync(new URL('./skill_caps.json', import.meta.url), 'utf8'));
  const all = [...groups.values()].flat(), kind = new Map(); for (const [k, l] of groups) for (const w of l) kind.set(w.id, k);
  const props = new Map(all.map(w => [w.id, [w.skillchain_a, w.skillchain_b, w.skillchain_c].filter(Boolean).map(x => SC_JA[x] || x)]));
  for (const [id, p] of props) for (const x of p) if (!ORDER.includes(x)) throw new Error(`WS ${id} の連携属性が分からない：${x}`);
  const scEn = new Map(Object.entries(SC_JA).map(([e, j]) => [j, e]));
  const chip = p => `<span class="sc sc-${esc(scEn.get(p) || p)}">${esc(p)}</span>`;
  const a = w => `<a href="${BASE}ws/${w.id}.html">${esc(w.ja)}</a>`;

  // 性能の文に名前が出る装備
  const byJa = new Map(); for (const w of all) if (!byJa.has(w.ja)) byJa.set(w.ja, w.id);
  const gear = new Map();
  for (const [id, d] of desc) {
    if (!hasPage(id) || !['Weapon', 'Armor'].includes((items.get(id) || {}).category)) continue;
    for (const t of String(d.ja || '').split(/[\s　]+/)) { const m = FORM.exec(t); if (!m || !byJa.has(m[2])) continue; const k = byJa.get(m[2]); if (!gear.has(k)) gear.set(k, []); gear.get(k).push([id, (m[1] || '') + (m[3] ? 'ダメージ' + m[3].slice(5) : '')]); }
  }
  // ブログの装備セットのうち、セットの名前にWSの名前が入っている物
  const sets = new Map(); for (const us of (blogUses || new Map()).values()) for (const u of us) sets.set(u.key, u);
  const n = { gear: gear.size, blog: 0 };

  const NOTE = JSON.parse(fs.readFileSync(new URL('./ws_tp.json', import.meta.url), 'utf8'))._note; // 公式の告知から足す注記（2027-01-01）
  for (const ja of [...NOTE.all14, ...NOTE.all19]) if (!byJa.has(ja)) throw new Error('全段のWSの名前が無い：' + ja);
  const row = (l, b) => `<div class="r"><div class="c-n">${l}</div><div class="c-fx">${b}</div></div>`;
  const tbl = (x, y, rows, cls = 'simple2') => `<div class="tbl ${cls}"><div class="r h"><div class="c-n">${x}</div><div class="c-fx">${y}</div></div>${rows.join('')}</div>`;
  const chainTbl = list => { // [相手のWS, 出来る連携]
    const g = new Map(); for (const [w, r] of list) { if (!g.has(r)) g.set(r, new Map()); const k = kind.get(w.id); if (!g.get(r).has(k)) g.get(r).set(k, []); g.get(r).get(k).push(w); }
    const make = rs => tbl('出来る連携（MBの属性）', '相手のウェポンスキル', rs.map(r => row(`${chip(r)}<small>MB：${MB[r]}</small>`, [...g.get(r)].map(([k, l]) => `<b>${esc(k)}</b>　${l.map(a).join('・')}`).join('<br>'))));
    const hi = ORDER.filter(r => g.has(r) && LVL[r]), lo = ORDER.filter(r => g.has(r) && !LVL[r]), cnt = rs => rs.reduce((s, r) => s + [...g.get(r).values()].reduce((x, l) => x + l.length, 0), 0);
    return (hi.length ? make(hi) : '') + (lo.length ? (hi.length ? `<details class="abmore"><summary>レベル1の連携になる相手 <span class="cnt">${cnt(lo)}件</span></summary>${make(lo)}</details>` : make(lo)) : '');
  };

  const thin = []; // 覚え方も修正も分からない技（NPCなどの技）は、検索に載せない
  for (const w of all) {
    const k = kind.get(w.id), h = wsHow(w), x = lsb.ws && lsb.ws[w.id], p = props.get(w.id), mask = x ? x[1] : 0;
    // 専用武器の技は元のデータにジョブが無い → 性能に「技の名前」がそのまま書かれた武器を装備できるジョブを出す（2026-12-26。51ページで「—」だった）
    const wMask = mask ? 0 : (gear.get(w.id) || []).reduce((s, [id, t]) => { const it = items.get(id); return it.category === 'Weapon' && !/ダメージ/.test(t) ? s | (it.jobs || 0) : s; }, 0);
    const jobs = JOB_LIST.filter(j => mask & (1 << j.id));
    const how = h[1] === 'メリポ' ? `クエスト「契約と覚悟、武の道程」を終えた後、メリットポイントで覚えます（Lv96から）。使うには${esc(k)}スキルが ${h[0]} 以上要ります。` : h[1] === 'クエスト' ? `クエストで覚えます（${esc(k)}スキル ${h[0]}から）。もらった武器に<a href="${BASE}ws/index.html#wspoint">WSポイント</a>を300ためて進めます。` : h[0] ? `${esc(k)}スキルが ${h[0]} になると覚えます。`
      : h[1] === '武器で習得' && EMPY_WS.has(w.ja) ? `エンピリアンウェポン（Lv90以上）かコイン武器（Lv99）を使い、クエスト<a href="${BASE}echoes.html#ws">「クポフリートの秘術」</a>で覚えます。` : h[1] === '武器で習得' ? (ERGON_WS[w.ja] ? `クエスト「${ERGON_WS[w.ja]}」で覚えます（Lv99から）。もらった武器に<a href="${BASE}ws/index.html#wspoint">WSポイント</a>を300ためて進めます。` : `クエスト「神器」で覚えます（Lv75から）。ナイズル島で手に入る鎮魂武器に<a href="${BASE}ws/index.html#wspoint">WSポイント</a>を250ためて進めます。`) : h[1] ? 'このWSに対応した武器を持っている間だけ使えます。' : '覚え方は、元のデータに載っていません。';
    // 技の名前が性能に書かれた武器を装備している間は、覚えていなくても使える（用語辞典：サベッジブレード384・SPWS358・EVWS361・固有WS3096。2026-12-31）
    const own = h[1] && how.includes('覚えます') && (gear.get(w.id) || []).some(([id, t]) => !t && items.get(id).category === 'Weapon') ? `性能に「${esc(w.ja)}」と<a href="#gear">書かれている武器</a>を${/弓術|射撃/.test(k) ? '遠隔武器の欄' : 'メイン'}に装備している間は、覚えていなくても使えます。` : '';
    // スキルの上限が、必要な値に届くレベル
    let reach = '';
    const rk = ranks && ranks[RANK_KEY[k]];
    if (h[0] && rk && jobs.length) {
      const l = jobs.map(j => { const r = rk[j.id], c = RANKS.indexOf(r); if (c < 0) return null; const lv = CAPS.findIndex(q => q[c] >= h[0]) + 1; return [j, r, lv, CAPS[98][c]]; }).filter(Boolean).sort((q, z) => (q[2] || 100) - (z[2] || 100) || z[3] - q[3] || q[0].id - z[0].id);
      if (l.length) reach = `<h2 id="skill">${esc(k)}スキルが ${h[0]} に届くレベル</h2>${tbl('ジョブ（スキルのランク）', '届くレベル', l.map(([j, r, lv, top]) => row(`<a href="${BASE}job/${j.ens.toLowerCase()}.html">${esc(j.ja)}</a>（${r}）`, lv ? `<b>Lv${lv}</b>` : `レベル99の上限は ${top}（あと ${h[0] - top}）`)))}<p class="note">スキルを上限まで上げた時の、いちばん早いレベルです。上限はメリットポイントやマスターレベルでも上がります。くわしくは <a href="${BASE}skill.html">スキルの上限とスキル上げ</a>。</p>`;
    }
    // 連携
    const next = [], prev = [];
    if (p.length) for (const o of all) { const q = props.get(o.id); if (!q.length) continue; const r1 = pair(p, q), r2 = pair(q, p); if (r1) next.push([o, r1]); if (r2) prev.push([o, r2]); }
    const am = AM[w.ja], hi = l => l.filter(z => LVL[z[1]]).length;
    const chain = p.length ? `<h2 id="next">${esc(w.ja)}の次に撃つと連携になる技 <span class="cnt">${next.length}件</span></h2>${next.length ? chainTbl(next) : '<p>ありません。</p>'}
<h2 id="prev">${esc(w.ja)}で締めると連携になる技 <span class="cnt">${prev.length}件</span></h2><p>先に下の技を撃ち、続けて${esc(w.ja)}を撃つと連携になります。</p>${prev.length ? chainTbl(prev) : '<p>ありません。</p>'}
<p class="note">1回目の連携の組み合わせです。連携が出た後は、出来た連携の属性だけが次の技に引き継がれます。どの属性で連携するかは、先の技の1つ目の属性から順に、後の技の属性と合う物を探して決まります。3つ以上つなぐ時は、<a href="https://ff11ikou.blog.fc2.com/blog-entry-164.html">連携の計算機（ブログ）</a>で調べられます。</p>${am ? `<p class="note"><a href="${BASE}rema.html">イオニックウェポン</a>のアフターマス中は、${esc(w.ja)}の属性の先頭に「${am}」が加わります。上の表は、加わらない時の組み合わせです。</p>` : ''}`
      : `<h2 id="next">連携</h2><p>${esc(w.ja)}には連携属性がありません。ほかの技とつないでも連携になりません。</p>`;
    // 装備
    const gl = gear.get(w.id) || [], gm = new Map();
    for (const [id, t] of gl) { const it = items.get(id), key = it.ja; if (!gm.has(key)) gm.set(key, []); gm.get(key).push([it, t]); }
    const gearHtml = gl.length ? `<h2 id="gear">性能に「${esc(w.ja)}」と書かれている装備 <span class="cnt">${gl.length}品</span></h2>${tbl('名前', '段階（性能の文での書かれ方）', [...gm].map(([ja, l]) => row(esc(ja), l.sort((q, z) => q[0].level - z[0].level || (q[0].item_level || 0) - (z[0].item_level || 0) || q[0].id - z[0].id).map(([it, t]) => `<a style="white-space:nowrap" href="${BASE}item/${it.id}.html">${it.item_level ? 'IL' + it.item_level : 'Lv' + it.level}${it.damage ? '・D' + it.damage : ''}</a>${t ? `（${esc(t)}）` : ''}`).join('　'))))}` : '';
    // ブログ
    const bl = w.ja.length >= 4 ? [...sets.values()].filter(u => u.set.includes(w.ja)) : []; if (bl.length) n.blog++;
    const blog = bl.length ? `<h2 id="set">ブログの装備セット</h2><p class="same">${bl.map(u => `<a href="${u.url}">${esc(u.job)}：${esc(u.set)}</a>`).join('')}</p>` : '';
    const sib = groups.get(k).filter(o => o !== w && o.ja !== w.ja && (!listed || listed.has(o.id)));
    const tpc = wsTp(w), unk = [...tpc.matchAll(/<i>([^<]*)<\/i>(?:確率が)?TPで(?:変わる|延びる|増える|広がる)/g)].map(m => m[1]).filter(k => k !== 'アフターマス').map(k => `「${k}」`).join('');
    const bare = !x && !(lsb.wsStat && lsb.wsStat[w.id]); if (bare) thin.push(`${ORIGIN}/ws/${w.id}.html`);
    write(`ws/${w.id}.html`, (bare ? s => s.replace('<head>', '<head>\n<meta name="robots" content="noindex,follow">') : s => s)(head(`${w.ja}（${k}のWS）｜修正・TP補正・連携の相手｜${SITE_SHORT}`, `FF11のウェポンスキル「${w.ja}」（${k}）。${p.length ? `連携属性は${p.join('・')}。` : ''}覚え方、使えるジョブ、修正項目、TP補正${p.length ? `と、連携になる技（次に撃つ技${next.length}件・先に撃つ技${prev.length}件）` : ''}。`, `${ORIGIN}/ws/${w.id}.html`)
      + `<main class="item">${crumb(`<a href="${BASE}ws/index.html">ウェポンスキル</a>`, `<a href="${BASE}ws/index.html#${wsKey(k)}">${esc(k)}</a>`, esc(w.ja))}
<section class="ihead"><div class="nm"><h1>${esc(w.ja)}</h1><small>${esc(w.en)}</small></div>
<div class="badges"><a class="bd cat" href="${BASE}ws/index.html#${wsKey(k)}">${esc(k)}のWS</a>${h[0] ? `<span class="bd">スキル ${h[0]}</span>` : ''}${wsTag(h)}${scCell(w)}</div>
<div class="jobsrow"><span class="lbl">${wMask ? '対応する武器を装備できるジョブ' : '使えるジョブ'}</span>${jobGrid(mask || wMask)}</div></section>
<div class="extl"><a href="${ffo(w.ja)}" rel="noopener" target="_blank">FF11用語辞典で見る</a><a href="https://www.bg-wiki.com/ffxi/${encodeURIComponent((w.en || '').replace(/ /g, '_'))}" rel="noopener" target="_blank">BG-Wiki（英語）</a></div>
${tbl('項目', '内容', [row('覚え方', how + (x && x[2] && h[0] ? 'メインジョブの時だけ使えます。' : '') + own), row('修正', `<span class="c-wm">${wsMod(w)}</span>${NOTE.mod[w.id] ? `<br>${NOTE.mod[w.id]}` : ''}`), row('TP補正<small>TP1000 / 2000 / 3000</small>', `<span class="c-tp">${wsTp(w)}</span>`), ...(NOTE.all19.includes(w.ja) ? [row('2発目以降', '2019年10月のバージョンアップから、1発目だけに効いていたTPのダメージ補正や一部の装備の上乗せが、全部の攻撃に効きます。')] : NOTE.all14.includes(w.ja) ? [row('2発目以降', '2014年12月のバージョンアップから、1発目だけに効いていたボーナスの一部が、全部の攻撃に効きます（どのボーナスかは公式に書かれていません）。')] : []), row('連携属性<small>先に書いた属性ほど優先</small>', p.length ? p.map(chip).join(' ') : 'なし')])}
${chain}
${gearHtml}${trustUsers(w)}${blog}${reach}
<h2 id="same">${esc(k)}のほかのウェポンスキル <span class="cnt">${sib.length}件</span></h2><p class="same">${sib.map(a).join('')}</p>
<p class="src">覚え方・使えるジョブ・修正・TP補正の数字は、有志が公開しているデータから。修正・TP補正の数字は目安です（資料によって少し違います）。${unk ? `${unk}は、TPで変わる事だけが分かっていて、どれだけ変わるかの数字はまだ載せられていません。` : ''}${/アフターマス/.test(tpc) ? `アフターマスの中身は、武器のページの「アフターマスの中身」にあります。` : ''}数字の見方は <a href="${BASE}ws/index.html">ウェポンスキルの一覧</a>の下にあります。</p>
</main>` + foot));
  }
  if (RULES.length !== 29 || all.length < 200) throw new Error('WSのページの元データの数が違う');
  return { count: all.length, ...n, thin };
}
