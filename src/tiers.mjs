// 装備の「段階違い」と「同じシリーズ」の組（2026-12-27 クロド・Addness fc1958b6）
// 強化版は日本語名も英語名も略した形になり、元の品と名前の頭が違う（エメチョコロネット → ＥＭコロネット+1、Souveran Schuhs → Souv. Schaller +1）。
// 名前だけで合わせると、元の品と強化版が互いのページに出ない。略さない英語名（enl）が「+N」のほかは同じ物を、同じ品の段階違いとしてまとめる
const cut = s => s.replace(/[+＋][0-9０-９]+$/, ''), mark = ja => /[+＋][0-9０-９]+$|改$|^[真極]/.test(ja);
const enlOf = it => String(it.enl || '').toLowerCase().trim(), enlCut = it => enlOf(it).replace(/\s*\+\d+$/, '');
export const tierOf = it => +((/\+(\d+)$/.exec(enlOf(it)) || [])[1] || 0);

// synth：国の支給品（王国従士制式盾 → 王国従士盾+1）は英語名も変わるので、合成の材料に元の品があり、「制式」「の」を抜いた名前が同じ物をつなぐ（傭兵の鉢巻 → 傭兵鉢巻+1）
export function tierGroups(equip, synth) {
  const up = new Map(), find = k => { while (up.has(k)) k = up.get(k); return k; }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) up.set(b, a); };
  const ja = e => 'j|' + cut(e.it.ja), byE = new Map(), by = new Map(equip.map(e => [e.id, e])), pairs = [];
  for (const e of equip) { const k = enlCut(e.it); if (!k) continue; const q = k + '|' + e.it.slots + '|' + (e.it.skill || 0); if (!byE.has(q)) byE.set(q, []); byE.get(q).push(e); }
  for (const l of byE.values()) for (const e of l) {
    if (!mark(e.it.ja) || !tierOf(e.it)) continue; // 名前にも英語名にも段階の印がある物だけ
    for (const o of l) if (tierOf(o.it) < tierOf(e.it) && (o.it.level > 1) === (e.it.level > 1) && (o.it.jobs & e.it.jobs) && ja(o) !== ja(e)) { join(ja(o), ja(e)); pairs.push([o.id, e.id]); }
  }
  for (const r of synth) for (const id of [r.result, ...r.hq]) { const e = by.get(id); if (!e || !mark(e.it.ja)) continue;
    for (const [i] of r.ings) { const o = by.get(i); if (o && o.it.slots === e.it.slots && o.it.ja !== cut(e.it.ja) && [o.it.ja.replace('制式', ''), o.it.ja.replace(/(傭兵|義勇兵|傭兵隊長)の/, '$1')].includes(cut(e.it.ja))) { join(ja(o), ja(e)); pairs.push([o.id, e.id]); } } }
  // 種族ごとの防具（カスタムチュニック → ＣＳチュニック+1。錬成で作る。FFXIclopedia「CS Tunic +1」の材料が Custom Tunic）：7品ずつ同じ並び
  [12654, 12761, 12871, 13015].forEach((b, n) => { for (let i = 0; i < 7; i++) { const o = by.get(b + i), e = by.get(24276 + n * 7 + i); if (o && e && o.it.slots === e.it.slots && o.it.races === e.it.races) { join(ja(o), ja(e)); pairs.push([o.id, e.id]); } } });
  return { baseOf: e => find(ja(e)), pairs };
}

// 同じシリーズ：短い英語名の頭の語（Souv. と Souveran）が分かれても、略さない英語名の頭の語・段階・ジョブ・レベルが同じで、部位が1つずつなら同じシリーズ
export function seriesMore(equip, catOf) {
  const m = new Map(), key = e => { const c = catOf.get(e.id), w = enlOf(e.it).split(/[ ']/)[0]; return c && c[3] === 'armor' && w.length >= 3 ? [w, tierOf(e.it), e.it.jobs, e.it.level, e.it.item_level || 0].join('|') : ''; };
  for (const e of equip) { const k = key(e); if (!k) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(e); }
  for (const [k, l] of m) { const s = new Set(l.map(e => catOf.get(e.id)[0] + '|' + (e.it.races || 0))); if (s.size !== l.length || new Set(l.map(e => catOf.get(e.id)[0])).size < 3) m.delete(k); }
  return e => m.get(key(e)) || [];
}
