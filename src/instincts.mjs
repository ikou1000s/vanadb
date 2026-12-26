// モンストロスの「◯◯の知識」（インスティンクト）の一覧（monstrosity-instincts.html・2026-12-25・Addness fc1958b6）。効果とコストは、ゲーム内の説明文を組み立ての時に読む
import fs from 'node:fs'; import path from 'node:path';
export const WANT = [['ヘイスト', /(?:^|\s)ヘイスト\+(\d+)%/], ['攻', /(?:^|\s)攻\+(\d+)(?!\d*%)/], ['命中', /(?:^|\s)命中\+(\d+)(?!\d*%)/], ['STR', /(?:^|\s)STR\+(\d+)/], ['DEX', /(?:^|\s)DEX\+(\d+)/], ['VIT', /(?:^|\s)VIT\+(\d+)/], ['INT', /(?:^|\s)INT\+(\d+)/], ['HP（%）', /(?:^|\s)HP\+(\d+)%/], ['防', /(?:^|\s)防\+(\d+)(?!\d*%)/], ['回避', /(?:^|\s)回避\+(\d+)(?!\d*%)/], ['ダブルアタック', /(?:^|\s)ダブルアタック\+(\d+)%/], ['トリプルアタック', /(?:^|\s)トリプルアタック\+(\d+)%/], ['ストアTP', /(?:^|\s)ストアTP\+(\d+)/], ['リジェネ', /(?:^|\s)リジェネ\+(\d+)/], ['リフレシュ', /(?:^|\s)リフレシュ\+(\d+)/], ['リゲイン', /(?:^|\s)リゲイン\+(\d+)/], ['被ダメージを減らす', /(?:^|\s)被ダメージ-(\d+)%/], ['被物理ダメージを減らす', /(?:^|\s)被物理ダメージ-(\d+)%/]];
export function instinctList({ items, desc }) {
  const G = new Map(), all = [];
  for (const [id, it] of items) { const m = /^(.+の知識)(I{1,3}|IV|V)?$/.exec(it.ja || ''); if (!m) continue; const d = String((desc.get(id) || {}).ja || '').replace(/\s+/g, ' ').trim(), c = /Cost:(\d+)/.exec(d); if (!c) continue;
    const o = { id, base: m[1], step: m[2] || '', cost: +c[1], fx: d.replace(/\s*Cost:\d+/, '').trim() }; all.push(o); if (!G.has(o.base)) G.set(o.base, []); G.get(o.base).push(o); }
  for (const l of G.values()) l.sort((x, y) => x.cost - y.cost || x.id - y.id);
  return { G, all };
}
export function writeInstincts({ items, desc, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT }) {
  const { G, all } = instinctList({ items, desc });
  const lk = (o, t) => `<a href="${BASE}item/${o.id}.html">${esc(t)}</a>`, cost = o => (o.cost >= 255 ? '<span class="nl">コスト255（説明に効果の記載なし）</span>' : `<span class="nl">コスト${o.cost}</span>`);
  const single = [], multi = []; for (const [b, l] of G) { l.sort((x, y) => x.cost - y.cost || x.id - y.id); (l.length > 1 ? multi : single).push([b, l]); }
  multi.sort((a, b) => a[0].localeCompare(b[0], 'ja')); single.sort((a, b) => a[1][0].id - b[1][0].id);
  const tbl = L => `<div class="tbl simple2"><div class="r h"><div class="c-n">名前</div><div class="c-fx">コストと効果（ゲーム内の表記）</div></div>${L.map(([b, l]) => `<div class="r"><div class="c-n"><b>${l.length > 1 ? esc(b) : lk(l[0], b)}</b></div><div class="c-fx">${l.map(o => `${l.length > 1 ? lk(o, o.step || o.base) + ' ' : ''}${cost(o)} ${esc(o.fx)}`).join('<br>')}</div></div>`).join('')}</div>`;
  const top = WANT.map(([ja, re]) => { const l = all.map(o => { const m = re.exec(o.fx); return m && o.cost < 255 ? [o, +m[1]] : null; }).filter(Boolean).sort((a, b) => b[1] - a[1] || a[0].cost - b[0].cost); return [ja, l]; }).filter(x => x[1].length >= 3);
  const rel = 'monstrosity-instincts.html', n = all.length;
  fs.writeFileSync(path.join(SITE, rel), head(`モンストロスの知識（インスティンクト）の一覧（${n}件）｜効果とコスト｜${SITE_SHORT}`, `FF11のモンストロスで付ける「◯◯の知識」${n}件の一覧。種族ごとの効果とコスト、${top.slice(0, 5).map(x => x[0]).join('・')}など欲しい効果ごとの上位。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}monstrosity.html">モンストロス</a> › 知識</p><h1>モンストロスの知識（インスティンクト）の一覧 <span class="cnt">${n}件</span></h1><p class="lead">モンストロスで付ける「◯◯の知識」の、効果とコストをまとめました。効果とコストは、ゲーム内の説明文のとおりです。</p>
<nav class="catnav"><div><span class="lbl">引き方</span><a href="#top">欲しい効果から</a><a href="#kind">I〜IIIのある物</a><a href="#one">1つだけの物</a></div></nav>
<h2 id="top">欲しい効果から探す</h2><p>それぞれ、効果の大きい順に上から5件です。同じ大きさなら、コストの低い方を先に並べています。</p><div class="tbl simple2"><div class="r h"><div class="c-n">効果</div><div class="c-fx">知識（大きい順）</div></div>${top.map(([ja, l]) => `<div class="r"><div class="c-n"><b>${esc(ja)}</b><small>${l.length}件</small></div><div class="c-fx">${l.slice(0, 5).map(([o, v]) => `${lk(o, o.base + o.step)} <b>${v}</b> ${cost(o)}`).join('<br>')}</div></div>`).join('')}</div>
<h2 id="kind">I〜IIIのある物 <span class="cnt">${multi.length}組</span></h2>${tbl(multi)}<h2 id="one">1つだけの物 <span class="cnt">${single.length}件</span></h2>${tbl(single)}
<p class="same"><a href="${BASE}monstrosity.html">モンストロスの種族とTP技</a></p></main>` + foot);
  return { url: `${ORIGIN}/${rel}`, count: n, multi: multi.length, single: single.length, top: top.length };
}
