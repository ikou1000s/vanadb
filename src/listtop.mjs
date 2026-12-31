import fs from 'node:fs';
import { statUrl } from './statpages.mjs';
// 一覧ページ（部位・武器の種類ごと）の上に出す「まとめ」（2026-12-17・Addness a4923878）
// 表だけのページでは「どれから見ればいいか」が分からないので、性能ごとの上位・スキルの段位・その武器のウェポンスキルを、手持ちのデータから作る。
// 数字は「ふだんの性能」だけ（潜在能力・アフターマスなどの条件付き、オーグメント、セット効果は入らない）。
const ARMOR = ['防', 'HP', 'MP', '命中', '攻', '飛命', '飛攻', '魔命', '魔攻', 'マジックバーストダメージ', '回避', '魔回避', 'ヘイスト%', 'ダブルアタック%', 'トリプルアタック%', 'クリティカルヒット%', 'ストアTP', 'ウェポンスキルのダメージ%', 'ファストキャスト%', 'ケアル回復量%', '被ダメージ%', '敵対心', 'リフレシュ', 'リジェネ', '移動速度%'];
const WEAPON = ['命中', '攻', '飛命', '飛攻', '魔命', '魔攻', '魔法ダメージ', 'ダブルアタック%', 'トリプルアタック%', 'クリティカルヒット%', 'ストアTP', 'ウェポンスキルのダメージ%', 'ファストキャスト%', 'ケアル回復量%', '被ダメージ%', 'リフレシュ'];
const LABEL = { 攻: '攻撃', 防: '防御力', 敵対心: '敵対心（下がる物）' };
const MIN = 5, TOP = 5, MAX_TIE = 8;
const RANKS = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'E', 'F', 'F-', 'G'];

export function listTop({ key, ja, kind, list, JOB_LIST, esc, BASE, qs, LOWER_BETTER, ranks, wsList, skillId, hasStat, baseOf }) {
  const jobsOf = mask => {
    const l = JOB_LIST.filter(j => mask & (1 << j.id));
    return l.length >= 22 ? '全ジョブ' : l.length > 6 ? `${l.length}ジョブ` : l.map(j => j.jas).join('');
  };
  // 大きい順（被ダメージなどは小さい順）。同じ装備の「＋1・＋2…」は、いちばん良い1つだけ。同じ値は並べて出す
  const rank = (get, low) => {
    const all = list.map(e => [e, get(e)]).filter(([, v]) => v != null && (low ? v < 0 : v > 0));
    if (all.length < MIN) return null;
    all.sort((a, b) => (low ? a[1] - b[1] : b[1] - a[1]) || (b[0].it.item_level || 0) - (a[0].it.item_level || 0) || b[0].it.level - a[0].it.level || b[0].id - a[0].id);
    const seen = new Set(), uniq = [];
    for (const r of all) { const n = baseOf(r[0]); if (!seen.has(n)) { seen.add(n); uniq.push(r); } }
    const line = uniq.length > TOP ? uniq[TOP - 1][1] : null;
    const shown = line == null ? uniq : uniq.filter(([, v]) => (low ? v <= line : v >= line));
    return { n: all.length, rows: shown.slice(0, MAX_TIE), rest: Math.max(0, shown.length - MAX_TIE), line };
  };
  const row = (label, r, pct, link) => `<tr><th>${link ? `<a href="${link}">${esc(label)}</a>` : esc(label)}<small>${r.n}件</small></th><td>${r.rows.map(([e, v]) => `<span class="lt"><a href="${BASE}item/${e.id}.html">${esc(e.it.ja)}</a> <b>${pct == null ? v : (v > 0 ? '+' : '') + v + pct}</b><small>${e.it.item_level ? 'IL' + e.it.item_level : 'Lv' + e.it.level}・${esc(jobsOf(e.it.jobs || 0))}</small></span>`).join('')}${r.rest ? `<span class="lt rest">同じ値がほか${r.rest}件</span>` : ''}</td></tr>`;
  const rows = [];
  let up = '';
  if (kind !== 'armor' && key !== 'ammo') { // 矢弾は矢・弾・獣使いの汁が混ざり、汁の D は別の意味の数字なので出さない
    const d = rank(e => e.it.damage || null, false);
    if (d) rows.push(row('D値', d, null, ''));
  }
  if (kind === 'armor') { const u = rank(e => e.st.main['敵対心'], false); if (u) up = row('敵対心（上がる物）', u, '', `${BASE}stat/enmity-up.html#${key}`); }
  for (const k of kind === 'armor' ? ARMOR : WEAPON) {
    if (k === '敵対心' && up) rows.push(up);
    if (!hasStat(k)) continue;
    const low = LOWER_BETTER.test(k);
    const r = rank(e => e.st.main[k], low);
    if (r) rows.push(row(LABEL[k] || k.replace(/%$/, ''), r, k === '防' ? null : k.endsWith('%') ? '%' : '', (u => (u ? `${BASE}${u}#${kind === 'armor' ? key : 'weapon'}` : `${BASE}search.html?${qs({ cat: key, stat: k })}`))(statUrl(k, LOWER_BETTER.test(k) ? -1 : 1))));
  }
  const top = rows.length ? `<h2 id="top">性能ごとの上位</h2>
<p class="note">${esc(ja)}の${list.length.toLocaleString()}件を、性能ごとに良い順で5つ（同じ値は並べて）出しています。名前の下は、ILかLvと、装備できるジョブです。「+1」「+2」のような強化違いは、いちばん良い1つだけです。条件付きの性能（潜在能力・アフターマスなど）、オーグメント、セット効果は入っていません。性能の名前を押すと、全部を並べて見られます。</p>
<div class="tw"><table class="lttop">${rows.join('')}</table></div>` : '';
  let sk = '';
  if (ranks) {
    const by = new Map();
    for (const j of JOB_LIST) { const r = ranks[j.id]; if (r) { if (!by.has(r)) by.set(r, []); by.get(r).push(j); } }
    const pos = r => { const i = RANKS.indexOf(r); return i < 0 ? 99 : i; };
    const l = [...by].sort((a, b) => pos(a[0]) - pos(b[0]));
    if (l.length) sk += `<h2 id="rank">${esc(ja)}スキルの段位</h2><p class="note">段位が高いほどスキルの上限が高く、命中や攻撃が伸びます。ここに無いジョブは、${esc(ja)}のスキルを持っていません。段位ごとの上限の値は <a href="${BASE}skill.html">スキルの上限とスキル上げ</a> にあります。</p><table class="lttop">${l.map(([r, js]) => `<tr><th>${esc(r)}</th><td>${js.map(j => `<a href="${BASE}job/${j.ens.toLowerCase()}.html">${esc(j.ja)}</a>`).join('・')}</td></tr>`).join('')}</table>`;
  }
  if (wsList && wsList.length) sk += `<h2 id="ws">${esc(ja)}のウェポンスキル <span class="cnt">${wsList.length}件</span></h2><p>${wsList.map(w => `<a href="${BASE}ws/${w.id}.html">${esc(w.ja)}</a>`).join('・')}</p><p class="note">覚えるスキル値・使えるジョブ・修正・TP補正・連携属性は <a href="${BASE}ws/index.html#ws-${skillId}">ウェポンスキルの一覧（${esc(ja)}）</a> にあります。</p>`;
  return { top, sk, nav: [
    top && '<a href="#top">性能ごとの上位</a>', sk.includes('id="rank"') && '<a href="#rank">スキルの段位</a>', sk.includes('id="ws"') && '<a href="#ws">ウェポンスキル</a>', '<a href="#all">全部の一覧</a>'].filter(Boolean).join('') };
}

// ジョブのページに出す「部位ごとの上位」（2026-12-18・Addness a4923878）
// そのジョブが装備できる防具を、役割の性能（ROLE の先頭3つ）ごとに良い順で3つ。表の件数だけでは「どれを付ければいいか」が分からないため。
export function jobTop({ baseOf, j, cats, stats, esc, BASE, qs, LOWER_BETTER }) {
  const N = 3;
  const pick = (list, k) => {
    const low = LOWER_BETTER.test(k);
    const all = list.map(e => [e, e.st.main[k]]).filter(([, v]) => v != null && (low ? v < 0 : v > 0));
    all.sort((a, b) => (low ? a[1] - b[1] : b[1] - a[1]) || (b[0].it.item_level || 0) - (a[0].it.item_level || 0) || b[0].it.level - a[0].it.level || b[0].id - a[0].id);
    const seen = new Set(), out = [];
    for (const r of all) { const n = baseOf(r[0]); if (!seen.has(n)) { seen.add(n); out.push(r); } if (out.length >= N) break; }
    return out;
  };
  const use = stats.slice(0, 3);
  const rows = cats.filter(([c]) => c[3] === 'armor').map(([[key, ja], l]) => {
    const cells = use.map(k => {
      const r = pick(l, k);
      if (!r.length) return `<!--at|${j.id}|${key}|${k}|-->`; // 装備そのものには無いが、オーグメントなら付く部位（jobTopAug が入れる）
      const pct = k.endsWith('%') ? '%' : '';
      return `<div class="jt"><a class="k" href="${BASE}search.html?${qs({ job: j.id, cat: key, stat: k })}">${esc(k.replace(/%$/, ''))}</a>${r.map(([e, v]) => `<span class="lt"><a href="${BASE}item/${e.id}.html">${esc(e.it.ja)}</a> <b>${(v > 0 ? '+' : '') + v + pct}</b><small>${e.it.item_level ? 'IL' + e.it.item_level : 'Lv' + e.it.level}</small></span>`).join('')}<!--at|${j.id}|${key}|${k}|${r[0][1]}--></div>`;
    }).join('');
    return cells.replace(/<!--.*?-->/g, '') ? `<tr><th><a href="${BASE}list/${key}.html?job=${j.id}">${esc(ja)}</a></th><td>${cells}</td></tr>` : '';
  }).filter(Boolean);
  if (!rows.length) return '';
  return `<h2 id="jb-top">部位ごとの上位 <span class="cnt">${use.map(k => esc(k.replace(/%$/, ''))).join('・')}</span></h2>
<p class="note">${esc(j.ja)}が装備できる防具を、部位ごとに、${use.map(k => esc(k.replace(/%$/, ''))).join('・')}の良い順で3つずつ出しています（被ダメージ・敵対心は下がる量の大きい順）。「+1」「+2」のような強化違いは、いちばん良い1つだけです。「オーグメント込み」は、オーグメントの最大の値を足すと、その3つより良くなる装備です（いちばん良い1つ）。条件付きの性能・セット効果は入っていません。性能の名前を押すと、その部位の全部を並べて見られます。</p>
<div class="tw"><table class="lttop">${rows.join('')}</table></div>`;
}

// 上の表に「オーグメント込み」の1つを足す（2026-12-31）。オーグメントの集計（augstat.mjs の best＝性能 → 品番 → 最大の値）はジョブのページより後に出来るので、書き出したページを直す
export function jobTopAug({ best, files, equipById, catOf, esc, BASE, qs, LOWER_BETTER }) {
  let n = 0;
  for (const f of files) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/<!--at\|(\d+)\|(\w+)\|([^|]*)\|([^|]*)-->/g, (_, jid, key, k, top) => {
    const low = LOWER_BETTER.test(k), sg = low ? -1 : 1, bare = k.replace(/%$/, ''), m = best.get(/^敵対心$/.test(k) ? k + (low ? '-' : '+') : best.has(k) ? k : bare); if (!m) return '';
    let b = null; for (const [id, v] of m) { const e = equipById.get(+id); if (!e || (catOf.get(e.id) || [])[0] !== key || !((e.it.jobs || 0) & (1 << +jid))) continue; const t = v + (e.st.main[k] || 0), c = [t * sg, e.it.item_level || 0, e.it.level, e.id]; if (!b || cmp(c, b.c) > 0) b = { e, t, c }; }
    if (!b || b.c[0] <= (top === '' ? 0 : +top * sg)) return ''; n++;
    const s = `<span class="lt"><a href="${BASE}item/${b.e.id}.html">${esc(b.e.it.ja)}</a> <b>${(b.t > 0 ? '+' : '') + b.t + (/%$/.test(k) ? '%' : '')}</b><small>オーグメント込み</small></span>`;
    return top === '' ? `<div class="jt"><a class="k" href="${BASE}search.html?${qs({ job: jid, cat: key, stat: k })}">${esc(bare)}</a>${s}</div>` : s;
  }));
  return n;
}
const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
