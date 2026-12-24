// ウェポンスキル1つずつのページ（ws/番号.html・2026-12-25・Addness fc1958b6）
// 一覧（ws/index.html）と同じ元データから：覚え方・修正・TP補正。ここで足すのは、連携の相手・スキルが届くレベル・性能の文に名前が出る装備・ブログの装備セット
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
const RANKS = ['A+', 'A', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'E', 'F'];
const RANK_KEY = { 格闘: 'hand_to_hand', 短剣: 'dagger', 片手剣: 'sword', 両手剣: 'great_sword', 片手斧: 'axe', 両手斧: 'great_axe', 両手鎌: 'scythe', 両手槍: 'polearm', 片手刀: 'katana', 両手刀: 'great_katana', 片手棍: 'club', 両手棍: 'staff', 弓術: 'archery', 射撃: 'marksmanship' };

// 先の第1属性から順に、後の属性を順に見て、最初に当たった組（記事164と同じ順）
export const pair = (a, b) => { for (const x of a) for (const y of b) { const r = RULES.find(z => z[0] === x && z[1] === y); if (r) return r[2]; } return ''; };

// 精霊魔法のページに出す「マジックバーストになる連携」。el＝属性の名前（火・氷・風・土・雷・水）
export function mbHtml(el, { SC_JA, esc, BASE, name }) {
  const l = ORDER.filter(r => MB[r].split('・').includes(el)); if (!l.length) return '';
  const en = new Map(Object.entries(SC_JA).map(([e, j]) => [j, e])), chip = p => `<span class="sc sc-${esc(en.get(p) || p)}">${esc(p)}</span>`;
  return `<h2 id="mb">マジックバーストになる連携</h2><p>${esc(name)}は${esc(el)}属性の精霊魔法です。次の連携が出た直後に当てると、マジックバースト（MB）になります。</p><div class="tbl simple2"><div class="r h"><div class="c-n">連携</div><div class="c-fx">作り方（先の技の属性 → 後の技の属性）</div></div>${l.map(r => `<div class="r"><div class="c-n">${chip(r)}<small>レベル${LVL[r] || 1}</small></div><div class="c-fx">${RULES.filter(z => z[2] === r).map(([a, b]) => `<span style="white-space:nowrap">${chip(a)} → ${chip(b)}</span>`).join('　')}</div></div>`).join('')}</div><p class="note">どの技がどの属性を持つかは <a href="${BASE}ws/index.html">ウェポンスキルの一覧</a> で、技ごとの相手はそれぞれのページで見られます。</p>`;
}

const FORM = /^((?:潜在能力|デュナミス|ソーティ):)?(.+?)(:ダメージ\+\d+%)?$/;
const usable = w => w.ja && w.ja !== '.';
// 装備の性能の文（ゲームの表記）に出るWSの名前を、そのWSのページへのリンクにする
export function wsLinker(DATA, BASE) {
  const by = new Map(); for (const w of readLua(path.join(DATA, 'weapon_skills.lua')).values()) if (usable(w) && !by.has(w.ja)) by.set(w.ja, w.id);
  return html => html.split(/(<br>|[\s　]+)/).map(t => { const m = FORM.exec(t); return m && by.has(m[2]) ? `${m[1] || ''}<a href="${BASE}ws/${by.get(m[2])}.html">${m[2]}</a>${m[3] || ''}` : t; }).join('');
}

export function writeWsPages(ctx) {
  const { wss, groups, items, desc, hasPage, ranks, blogUses, JOB_LIST, SC_JA, lsb, wsHow, wsTag, wsMod, wsTp, scCell, jobGrid, wsKey, write, head, foot, esc, BASE, ORIGIN, SITE_SHORT, crumb, ffo } = ctx;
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
    const jobs = JOB_LIST.filter(j => mask & (1 << j.id));
    const how = h[1] === 'メリポ' ? `メリットポイントで覚えます（${esc(k)}スキル ${h[0]}から）。` : h[1] === 'クエスト' ? `クエストで覚えます（${esc(k)}スキル ${h[0]}から）。` : h[0] ? `${esc(k)}スキルが ${h[0]} になると覚えます。`
      : h[1] === '武器で習得' ? '決まった武器でWSポイントを貯めて覚えます。' : h[1] ? 'このWSに対応した武器を持っている間だけ使えます。' : '覚え方は、元のデータに載っていません。';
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
    const sib = groups.get(k).filter(o => o !== w);
    const bare = !x && !(lsb.wsStat && lsb.wsStat[w.id]); if (bare) thin.push(`${ORIGIN}/ws/${w.id}.html`);
    write(`ws/${w.id}.html`, (bare ? s => s.replace('<head>', '<head>\n<meta name="robots" content="noindex,follow">') : s => s)(head(`${w.ja}（${k}のWS）｜修正・TP補正・連携の相手｜${SITE_SHORT}`, `FF11のウェポンスキル「${w.ja}」（${k}）。${p.length ? `連携属性は${p.join('・')}。` : ''}覚え方、使えるジョブ、修正項目、TP補正${p.length ? `と、連携になる技（次に撃つ技${next.length}件・先に撃つ技${prev.length}件）` : ''}。`, `${ORIGIN}/ws/${w.id}.html`)
      + `<main class="item">${crumb(`<a href="${BASE}ws/index.html">ウェポンスキル</a>`, `<a href="${BASE}ws/index.html#${wsKey(k)}">${esc(k)}</a>`, esc(w.ja))}
<section class="ihead"><div class="nm"><h1>${esc(w.ja)}</h1><small>${esc(w.en)}</small></div>
<div class="badges"><a class="bd cat" href="${BASE}ws/index.html#${wsKey(k)}">${esc(k)}のWS</a>${h[0] ? `<span class="bd">スキル ${h[0]}</span>` : ''}${wsTag(h)}${scCell(w)}</div>
<div class="jobsrow"><span class="lbl">使えるジョブ</span>${jobGrid(mask)}</div></section>
<div class="extl"><a href="${ffo(w.ja)}" rel="noopener" target="_blank">FF11用語辞典で見る</a><a href="https://www.bg-wiki.com/ffxi/${encodeURIComponent((w.en || '').replace(/ /g, '_'))}" rel="noopener" target="_blank">BG-Wiki（英語）</a></div>
${tbl('項目', '内容', [row('覚え方', how + (x && x[2] && h[0] ? 'メインジョブの時だけ使えます。' : '')), row('修正', `<span class="c-wm">${wsMod(w)}</span>`), row('TP補正<small>TP1000 / 2000 / 3000</small>', `<span class="c-tp">${wsTp(w)}</span>`), row('連携属性<small>先に書いた属性ほど優先</small>', p.length ? p.map(chip).join(' ') : 'なし')])}
${chain}
${gearHtml}${blog}${reach}
<h2 id="same">${esc(k)}のほかのウェポンスキル <span class="cnt">${sib.length}件</span></h2><p class="same">${sib.map(a).join('')}</p>
<p class="src">覚え方・使えるジョブ・修正・TP補正の数字は、有志が公開しているデータから。修正・TP補正の数字は目安です（資料によって少し違います）。「TPで変わる」とだけある所は、どれだけ変わるかがまだ分かっていません。数字の見方は <a href="${BASE}ws/index.html">ウェポンスキルの一覧</a>の下にあります。</p>
</main>` + foot));
  }
  if (RULES.length !== 29 || all.length < 200) throw new Error('WSのページの元データの数が違う');
  return { count: all.length, ...n, thin };
}
