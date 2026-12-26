// 英語名の頭の語が同じでも別の一式、という物を分ける（2026-12-27・Addness fc1958b6）
// 例：Dune＝Lv1の水着とLv62〜70の種族装備、Iron＝鋼鉄銃士隊・ラム・アイアン、White＝白ララブとホワイト。レベルの開きが15以上ある組だけ見る
// ①Lv1の衣装（ILなし）は、ほかがLv10以上なら別の組 ②日本語名の頭2文字が違い、それぞれ3部位以上ある物は別の組。3部位に足りない組は一式と呼ばない
const LV = e => e.it.item_level || e.it.level;
const abbr = j => /^[Ａ-Ｚ]{2}/.test(j); // ＡＧマスク（アギュトの略）は、いちばん大きい組と同じ物
export function splitSeries(s, slotOf) {
  const n = l => new Set(l.map(slotOf)).size, lvs = s.list.map(LV);
  if (Math.max(...lvs) - Math.min(...lvs) < 15) return n(s.list) >= 3 ? [s] : [];
  const isCos = e => !e.it.item_level && e.it.level === 1;
  const rest = s.list.filter(e => !isCos(e)), cos = s.list.filter(isCos);
  const parts = s.w !== 'Rusty' /* 錆びた装備は、Lv1とLv35で1つの組 */ && cos.length && rest.length && Math.min(...rest.map(LV)) >= 10 ? [rest, cos] : [s.list];
  const out = [];
  for (const l of parts) {
    const by = new Map();
    for (const e of l) { const k = abbr(e.it.ja) ? '' : e.it.ja.replace(/^真/, '').slice(0, 2); /* 真早乙女＝早乙女の+2 */ if (!by.has(k)) by.set(k, []); by.get(k).push(e); }
    const big = [...by].filter(([k, x]) => k && n(x) >= 3).sort((a, b) => b[1].length - a[1].length).map(x => x[1]);
    if (big.length < 2) { if (n(l) >= 3) out.push(l); continue; }
    // 3部位に足りない残りと略した名前は、いちばん大きい組に置く
    const used = new Set(big.flat()); big[0] = l.filter(e => big[0].includes(e) || !used.has(e));
    out.push(...big);
  }
  return out.map((list, i) => ({ ...s, list, no: i }));
}
export const seriesId = s => 's-' + s.w.toLowerCase() + (s.no ? '-' + (s.no + 1) : '');
