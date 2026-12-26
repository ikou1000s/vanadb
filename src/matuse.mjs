// 品のページの「使い道（この素材で作れる物）」：できる物ごとに、要る合成スキル・クリスタル・この素材の数・いっしょに使う素材（2026-12-25・Addness fc1958b6）
// 24品までは1品ずつ、それより多い物はギルドごとにスキルの低い順。元は data/synth.json（作り方と同じ）
const LIMIT = 24;
export function matUse({ synth, iname, ilink, esc, BASE, hasPage, gear = () => '' }) { // gear(装備の番号)：部位・Lv・ジョブと性能の1行。できる物が6品までのページだけ（2026-12-26）
  const by = new Map(); for (const r of synth) for (const [i] of r.ings) { if (!by.has(i)) by.set(i, new Map()); const m = by.get(i); if (!m.has(r.result)) m.set(r.result, []); m.get(r.result).push(r); }
  const known = v => v > 0 && v < 200, num = v => (known(v) ? v : '?'); // 255・0 は、要るスキルが元のデータで分かっていない印
  const sk = r => Object.entries(r.skills).sort((a, b) => b[1] - a[1]), top = r => sk(r)[0] || ['スキルなし', 0];
  return (id, uses) => {
    const m = by.get(id); if (!m || !uses.length) return '';
    // 同じ品に作り方が何通りもある時は、要るスキルがいちばん低い物
    const l = uses.map(x => { const rs = (m.get(x) || []).slice().sort((a, b) => top(a)[1] - top(b)[1]); return rs.length ? { x, r: rs[0], n: rs.length } : null; }).filter(Boolean);
    const g = new Map(); for (const o of l) { const k = top(o.r)[0]; if (!g.has(k)) g.set(k, []); g.get(k).push(o); }
    const gs = [...g].sort((a, b) => b[1].length - a[1].length); for (const [, a] of gs) a.sort((p, q) => top(p.r)[1] - top(q.r)[1] || p.x - q.x);
    const lead = `<p>${gs.map(([k, a]) => { const ks = a.map(o => top(o.r)[1]).filter(known), lo = Math.min(...ks), hi = Math.max(...ks); return `<b>${esc(k)}</b> ${a.length}品${ks.length ? `（スキル${lo === hi ? lo : `${lo}〜${hi}`}）` : ''}`; }).join('・')}</p>`;
    const h = `<h2 id="mat">使い道（この素材で作れる物 ${uses.length}品）</h2>`;
    if (l.length > LIMIT) return h + lead + gs.map(([k, a]) => `<h3>${esc(k)} <span class="cnt">${a.length}品</span></h3><p class="same">${a.map(o => (hasPage(o.x) ? `<a href="${BASE}item/${o.x}.html">${esc(iname(o.x))} <small>${num(top(o.r)[1])}</small></a>` : `<b>${esc(iname(o.x))}</b>`)).join('')}</p>`).join('') + '<p class="note">数字は要る合成スキルの目安です。作り方が何通りもある物は、いちばん低い物を出しています。「?」は、要るスキルが分かっていない物です。</p>';
    const row = o => { const r = o.r, me = r.ings.find(([i]) => i === id), rest = r.ings.filter(([i]) => i !== id); return `<div class="r"><div class="c-n">${ilink(o.x)}<small>${sk(r).map(([k, v]) => `${esc(k)}${num(v)}`).join('・') || 'スキルなし'}</small></div><div class="c-fx">${esc(iname(r.crystal))}・この素材 ×${me ? me[1] : 1}${rest.length ? `<br>いっしょに使う物：${rest.map(([i, n]) => ilink(i) + (n > 1 ? ` ×${n}` : '')).join('、')}` : ''}${o.n > 1 ? `<br><span class="nl">ほかに${o.n - 1}通りの作り方</span>` : ''}${uses.length <= 6 ? gear(o.x) : ''}</div></div>`; };
    return h + lead + `<div class="tbl simple2"><div class="r h"><div class="c-n">できる物（合成スキル）</div><div class="c-fx">材料</div></div>${gs.flatMap(([, a]) => a).map(row).join('')}</div>`;
  };
}
