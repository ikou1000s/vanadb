// 品のページの「使い道」：バトルフィールドやガリスンを始めるのに使う品（2026-12-26・Addness 62ef583c。一覧のページにだけ出ていた物）
// 元は src/sealbf.json（オーブ・印章）・src/garrison.mjs（渡す品）・src/enm.json（入場に要る品）。一覧のページ（sealbf.html・garrison.html・enm.html）と同じ
import fs from 'node:fs';
import path from 'node:path';
import { ZONES } from './garrison.mjs';
export function trigUse({ ROOT, items, esc, BASE, zoneLink }) {
  const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')), M = new Map(), nm = new Map(), a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, add = (id, h) => { if (id == null) return; if (!M.has(id)) M.set(id, []); M.get(id).push(h); };
  for (const [id, it] of items) if (it.ja && !nm.has(it.ja)) nm.set(it.ja, id);
  const nameOf = id => esc((items.get(id) || {}).ja || ''), G = new Map(), cap = c => (c ? `レベル${c}制限` : 'レベル制限なし');
  for (const r of J('sealbf.json')) { if (!G.has(r.orb)) G.set(r.orb, []); G.get(r.orb).push(r); }
  for (const [orb, l] of G) {
    add(orb, `<h3>入れる印章BF <span class="cnt">${l.length}か所・${cap(l[0].cap)}</span></h3><ul class="acq">${l.map(r => `<li><b>${a('sealbf.html#o' + orb, esc(r.ja))}</b> <span class="zn">${zoneLink(r.zone)}</span> <span class="nl">（${r.max}人まで・${r.min}分）</span></li>`).join('')}</ul><p class="note">入口でオーブをトレードして入ります。敵と戦利品は${a('sealbf.html#o' + orb, '印章BFの一覧')}に。</p>`);
    }
  for (const r of J('itembf.json')) if (r.orb) add(r.orb, `<h3>入れるバトルフィールド</h3><ul class="acq"><li><b>${a('sealbf.html#b-' + r.id, esc(r.ja))}</b> <span class="zn">${zoneLink(r.zone)}</span> <span class="nl">（${r.rule || `${r.max}人まで・${r.min}分・レベル制限なし`}）</span></li></ul><p class="note">${r.way ? '入り方：' + r.way + '。くわしくは' : 'リヴェーヌ岩塊群の中にある渦（Displacement）に渡して入ります。敵と戦利品は'}${a('sealbf.html#b-' + r.id, '印章BFの一覧の「印章を使わないBF」')}に。</p>`);
  const S = new Map(); for (const [orb, l] of G) { if (!S.has(l[0].seal)) S.set(l[0].seal, []); S.get(l[0].seal).push([l[0].n, orb, l]); }
  for (const [seal, l] of S) add(nm.get(seal), `<h3>交換できるオーブ <span class="cnt">${l.length}種類</span></h3><ul class="acq">${l.sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(([n, orb, b]) => `<li><b>${a(`item/${orb}.html`, nameOf(orb))}</b> ${n}個 <span class="nl">（${cap(b[0].cap)}・入れる印章BF ${b.length}か所）</span></li>`).join('')}</ul><p class="note">ジュノ港（H-8）の Shami に預けて交換します。オーブごとの行き先と戦利品は${a('sealbf.html', '印章BFの一覧')}に。</p>`);
  for (const [z, item, c, who, boss] of ZONES) add(nm.get(item), `<h3>ガリスンを始める</h3><ul class="acq"><li><b>${zoneLink(z)}</b> のアウトポストのガードに渡すと、${a('garrison.html#c' + c, 'ガリスン')}が始まる <span class="nl">（${cap(c)}・敵は${esc(who)}・最後のボスは ${esc(boss)}）</span></li></ul><p class="note">ガードと同じ所属国の人が渡します。戦利品と決まりは${a('garrison.html', 'ガリスンの一覧')}に。</p>`);
  J('enm.json').forEach((g, i) => { const hit = [...nm].filter(([n, id]) => n.length > 3 && ['Usable', 'General'].includes((items.get(id) || {}).category) && g.how.includes(n)); /* 「フロリドストーン」の中の「ストーン」（魔法の巻物）を拾わない */ for (const [n, id] of hit) if (!hit.some(([m]) => m !== n && m.includes(n))) add(id, `<h3>${a('enm.html#g' + i, esc(g.ja))}に入るまでに使う</h3><p>${esc(g.how)}</p>`); });
  return { size: M.size, ids: [...M.keys()], html: id => (M.has(id) ? `<h2 id="triguse">使い道（バトルフィールド・ガリスン）</h2>${M.get(id).join('')}` : '') };
}
