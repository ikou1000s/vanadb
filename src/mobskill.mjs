// モンスターの技の「どうなるか」：用語辞典の表（src/mobskill_ffo.json・名前ごと）を先に、無ければ有志の公開データ（src/mobskill_fx.json・番号ごと）、それも無ければ手で書いた文（src/mobskill_hand.json・名前ごと）。2026-12-25・Addness fc1958b6
// 同じ名前の技が2つ以上ある時は、系統（ふつうの敵）が使う番号だけ用語辞典の方を使う（NM専用の別物に、ふつうの敵の説明を付けないため）
//  それでも空の時：①日本語と英語の両方が同じ名前の技が別の番号にあり、その説明が1通りならそれ ②プレイヤーのアビリティと日本語・英語とも同じ名前なら、その効果（src/abfx.json）。どちらも文の頭か終わりに、そうと分かる言葉を付ける
import fs from 'node:fs'; import { readLua } from './lua.mjs';
export function mobSkillFx(mab, mabFam) {
  const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), F = J('./mobskill_ffo.json'), L = J('./mobskill_fx.json'), H = J('./mobskill_hand.json'), n = new Map(), out = {};
  for (const t of mab) if (t.ja) n.set(t.ja, (n.get(t.ja) || 0) + 1);
  for (const t of mab) { const f = F[t.ja] && (n.get(t.ja) === 1 || !L[t.id] || (mabFam && mabFam[t.id])) ? F[t.ja] : ''; const x = f || L[t.id] || H[t.ja] || ''; if (x) out[t.id] = x; }
  for (const k in out) out[k] = [...new Set(out[k].split('。'))].filter((x, i, l) => !l.some((y, j) => j < i && y.endsWith('に' + x))).join('。'); // 「自分の周りに魅了。魅了」のような二重を1つに
  const key = t => t.ja + '|' + String(t.en || '').toLowerCase(), same = new Map(), AF = J('./abfx.json'), ab = new Map();
  for (const t of mab) if (t.ja && out[t.id] === '自分に' + t.ja) delete out[t.id]; // 「自分に百烈拳」は名前の言い直しなので、下のアビリティの効果に任せる
  for (const t of mab) if (t.ja && out[t.id]) { const k = key(t); if (!same.has(k)) same.set(k, new Set()); same.get(k).add(out[t.id]); }
  for (const a of readLua(new URL('../data/job_abilities.lua', import.meta.url)).values()) if (AF[a.id]) ab.set(key(a), AF[a.id]);
  for (const t of mab) { if (!t.ja || out[t.id]) continue; const k = key(t), q = same.get(k); if (q && q.size === 1) out[t.id] = [...q][0] + '（同じ名前の技の説明）'; else if (!q && ab.has(k)) out[t.id] = 'アビリティと同じ名前。プレイヤーが使うと：' + ab.get(k); }
  return out;
}
