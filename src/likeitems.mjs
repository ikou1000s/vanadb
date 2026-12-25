// 食事・調度品のページの「似た物と比べる」（2026-12-25・Addness fc1958b6）。新しい元データは無く、ページに出ている効果どうしを並べるだけ
//  食事：いちばん目立つ効果（％の物を先に、次に数字の大きい物）が同じ食事を、その効果の大きい順で前後10品
//  調度品：モグハンスの効果が同じ調度品を、属性値の大きい順で12品
const PRI = ['攻', '飛攻', '命中', '飛命', '魔攻', '魔命', '防', 'HP', 'MP', 'STR', 'DEX', 'VIT', 'AGI', 'INT', 'MND', 'CHR'];
export function likeItems({ foodById, furn, mogJa, EL, iname, items, ilink, esc, BASE }) {
  const all = [...foodById].map(([id, f]) => ({ id, s: f.s })), tx = s => Object.entries(s).map(([k, a]) => `${esc(k.replace(/%$/, ''))}${a[0] > 0 ? '+' : ''}${a[0]}${/%$/.test(k) ? '%' : ''}${a[1] != null ? `（最大${a[1]}）` : ''}`).join('・');
  const rank = k => { const b = k.replace(/%$/, ''), i = PRI.indexOf(b); return (/%$/.test(k) ? 0 : 100) + (i < 0 ? 50 : i); };
  const mainOf = s => Object.keys(s).filter(k => s[k][0] > 0).sort((a, b) => rank(a) - rank(b))[0];
  const row = (l, b, me) => `<div class="r"><div class="c-n">${me ? `<b>${l}</b><small>この品</small>` : l}</div><div class="c-fx">${b}</div></div>`;
  const food = id => { const f = foodById.get(id), k = f && mainOf(f.s); if (!k) return ''; const val = o => [o.s[k][0], o.s[k][1] || 0];
    const seen = new Set(), l = all.filter(o => o.s[k] && o.s[k][0] > 0).sort((a, b) => { const x = val(a), y = val(b); return y[0] - x[0] || y[1] - x[1] || a.id - b.id; }).filter(o => { const n = iname(o.id) + tx(o.s); if (o.id !== id && (seen.has(n) || iname(o.id) === iname(id))) return false; seen.add(n); return true; });
    if (l.length < 3) return ''; const i = l.findIndex(o => o.id === id), st = Math.max(0, Math.min(i - 5, l.length - 11)), part = l.slice(st, st + 11), nm = esc(k.replace(/%$/, '')) + (/%$/.test(k) ? '（％）' : '');
    return `<h2 id="like">「${nm}」が上がるほかの食事 <span class="cnt">${l.length}品中 ${i + 1}番目</span></h2><div class="tbl simple2"><div class="r h"><div class="c-n">名前</div><div class="c-fx">効果</div></div>${part.map(o => row(o.id === id ? esc(iname(o.id)) : ilink(o.id), tx(o.s), o.id === id)).join('')}</div><p class="note">${nm}の大きい順で、この品の前後です。全部を見る時は <a href="${BASE}food.html?stat=${encodeURIComponent(k)}">食事の効果で探す</a>。</p>`; };
  const furnL = new Map(); for (const [id, v] of furn.by) { const e = mogJa(v.mog); if (!e || !items.has(id)) continue; if (!furnL.has(e)) furnL.set(e, []); furnL.get(e).push({ id, v }); } for (const l of furnL.values()) l.sort((a, b) => b.v.aura - a.v.aura || b.v.storage - a.v.storage || a.id - b.id);
  const fur = id => { const v = furn.by.get(id), e = v && mogJa(v.mog), l = (e && furnL.get(e)) || []; if (l.length < 3) return ''; const i = l.findIndex(o => o.id === id); let part = l.slice(0, 12); if (i >= 12) part = [...l.slice(0, 11), l[i]];
    return `<h2 id="like">同じモグハンスの調度品 <span class="cnt">${l.length}品中 ${i + 1}番目</span></h2><p>「${esc(e)}」の元になる調度品を、属性値の大きい順に並べています。</p><div class="tbl simple2"><div class="r h"><div class="c-n">名前</div><div class="c-fx">属性値・ストレージ・大きさ</div></div>${part.map(o => row(o.id === id ? esc(iname(o.id)) : ilink(o.id), `${EL[o.v.el] || ''}${o.v.aura}・ストレージ+${o.v.storage}・${o.v.x}×${o.v.y}マス`, o.id === id)).join('')}</div>`; };
  return { food, fur };
}
