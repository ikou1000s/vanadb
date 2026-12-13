// 英語名→品IDの引き当て（2026-12-13 Addness e42f5108 ②）
// 以前は en・enl・「〜 of 」を外した名前を1回の繰り返しで入れ、先に入った物が勝っていた。
// そのため「Sacrifice」が魔法の巻物でなく「一殺多生の証（Mark of Sacrifice）」に、「Poison」が「呪符キット：毒」に吸い込まれた。
// → まず全品の en・enl を入れ、「〜 of 」外しは、その名前を作る品が1つだけで、まだ誰も持っていない時だけ足す。
export function enIndex(items, norm = s => String(s || '').trim().toLowerCase()) {
  const idx = new Map();
  // 正式名（en）を先に全部入れ、長い名前（enl）は後から空いている所だけ（12/13 夜：
  // 「Spae. Gloves +4」の enl「spaekona's gloves」が、en が「Spaekona's Gloves」のスピコナグローブに勝っていた）。
  for (const it of items.values()) if (it.en && !idx.has(norm(it.en))) idx.set(norm(it.en), it.id);
  for (const it of items.values()) if (it.enl && !idx.has(norm(it.enl))) idx.set(norm(it.enl), it.id);
  const ofKeys = new Map();
  for (const it of items.values()) { const s = (it.enl || '').replace(/^[a-z]+(?: [a-z]+)? of /, ''); if (!s || s === it.enl) continue; const k = norm(s); if (!ofKeys.has(k)) ofKeys.set(k, new Set()); ofKeys.get(k).add(it.id); }
  for (const [k, ids] of ofKeys) if (ids.size === 1 && !idx.has(k)) idx.set(k, [...ids][0]);
  return idx;
}
