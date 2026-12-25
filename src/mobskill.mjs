// モンスターの技の「どうなるか」：用語辞典の表（src/mobskill_ffo.json・名前ごと）を先に、無ければ有志の公開データ（src/mobskill_fx.json・番号ごと）、それも無ければ手で書いた文（src/mobskill_hand.json・名前ごと）。2026-12-25・Addness fc1958b6
// 同じ名前の技が2つ以上ある時は、系統（ふつうの敵）が使う番号だけ用語辞典の方を使う（NM専用の別物に、ふつうの敵の説明を付けないため）
import fs from 'node:fs';
export function mobSkillFx(mab, mabFam) {
  const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), F = J('./mobskill_ffo.json'), L = J('./mobskill_fx.json'), H = J('./mobskill_hand.json'), n = new Map(), out = {};
  for (const t of mab) if (t.ja) n.set(t.ja, (n.get(t.ja) || 0) + 1);
  for (const t of mab) { const f = F[t.ja] && (n.get(t.ja) === 1 || !L[t.id] || (mabFam && mabFam[t.id])) ? F[t.ja] : ''; const x = f || L[t.id] || H[t.ja] || ''; if (x) out[t.id] = x; }
  return out;
}
