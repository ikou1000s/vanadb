// 品のページに、一覧のページにだけ出ていた物を足す（2026-12-26・Addness 62ef583c）
// ・モグガーデンの種と肥料（元は src/moggarden.json と src/moggarden.mjs の FERT）・フェローの作戦書（元は src/fellow.mjs の「戦い方の種類」）・モンストロスの「◯◯の知識」（ゲーム内の説明文）
import fs from 'node:fs';
import { FERT } from './moggarden.mjs';
import { instinctList, WANT } from './instincts.mjs';
export function miscUse({ items, desc, hasPage, esc, BASE }) {
  const M = new Map(), nm = new Map(), a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, add = (id, h) => { if (id == null) return; if (!M.has(id)) M.set(id, ''); M.set(id, M.get(id) + h); };
  for (const [id, it] of items) if (it.ja && !nm.has(it.ja)) nm.set(it.ja, id);
  const il = id => { const n = esc((items.get(id) || {}).ja || ''); return n && hasPage(id) ? a(`item/${id}.html`, n) : n; };
  const G = JSON.parse(fs.readFileSync(new URL('./moggarden.json', import.meta.url), 'utf8')), cnt = { 種: 0, 肥料: 0, 作戦書: 0, 知識: 0 };
  for (const s of G.seed) { if (typeof s.id !== 'number') continue; cnt.種++; add(s.id, `<h2 id="moguse">使い道（モグガーデン）</h2><p>${a('moggarden.html#field', 'モグガーデンの畑')}に植えます。できるまで<b>${s.t}</b>${s.n > 1 ? `・${s.n}回とれる` : ''}${s.q ? `・1回に${s.q}個` : ''}。</p><p>とれる物：${s.get.map(il).filter(Boolean).join('・')}</p>`); }
  for (const [where, l] of Object.entries(FERT)) for (const [n, e, c] of l) { cnt.肥料++; if (!nm.has(n)) console.log('肥料：名前が無い', n); add(nm.get(n), `<h2 id="moguse">使い道（モグガーデン）</h2><p>${a('moggarden.html#fert', 'モグガーデンの肥料')}（${where}）：${e}。1つの場所に効くのは1種類だけで、採った時に効きます。</p><p>もらい方：${c}${/^同盟戦績/.test(c) ? '（西アドゥリン J-9 の Ceciliotte と交換）' : ''}</p>`); }
  for (const [n, s, t] of [['防戦', '鉄壁', '盾に加えて、ケアルも使う'], ['力戦', '猛攻', '攻撃に、ストアTPと命中の上昇が付く'], ['持久戦', '治癒', '減ったHPに合わせてケアルを選ぶ']]) { cnt.作戦書++; add(nm.get('作戦書：' + n), `<h2 id="feluse">使い道（フェロー）</h2><p>親密度65で、これを持ってランデブーポイントに行くと、フェローが戦い方「<b>${s}</b>」を覚えます（${t}）。</p><p>作戦書は、クエスト「カメレオンのまやかしを」で3つから1つ選べます。ほかの戦い方は${a('fellow.html#style', 'フェローの戦い方の種類')}に。</p>`); }
  const { G: IG, all } = instinctList({ items, desc }), rank = new Map();
  for (const [ja, re] of WANT) { const l = all.map(o => { const m = re.exec(o.fx); return m && o.cost < 255 ? [o, +m[1]] : null; }).filter(Boolean).sort((x, y) => y[1] - x[1] || x[0].cost - y[0].cost); if (l.length < 3) continue; for (const [o, v] of l) { if (!rank.has(o.id)) rank.set(o.id, []); rank.get(o.id).push(`${ja}+${v}：${l.length}件のうち${l.filter(x => x[1] > v).length + 1}番目に大きい`); } }
  for (const [b, l] of IG) for (const o of l) { cnt.知識++; const r = rank.get(o.id) || []; if (l.length < 2 && !r.length) continue;
    add(o.id, `<h2 id="inst">モンストロスで付ける知識</h2>${l.length > 1 ? `<ul class="acq">${l.map(x => `<li><b>${x.id === o.id ? esc(x.step || b) : a(`item/${x.id}.html`, esc(x.step || b))}</b> ${x.cost >= 255 ? '' : `コスト${x.cost} `}${esc(x.fx)}</li>`).join('')}</ul>` : ''}${r.length ? `<p>知識の中での大きさ — ${r.join('／')}</p>` : ''}<p class="note">効果とコストはゲーム内の説明文のとおりです。欲しい効果から探すなら${a('monstrosity-instincts.html', '知識の一覧')}。</p>`); }
  return { size: M.size, cnt, ids: [...M.keys()], html: id => M.get(id) || '' };
}
