// 状態（強化・弱体）の一覧の「どうなるか」（2026-12-25・Addness fc1958b6）
// 上から順に使う：①手で書いた表 src/buff_fx.json（番号 → 文。元はFF11用語辞典）②状態異常のページと同じ文 ③同じ名前のアビリティの効果（src/abfx.json）④同じ名前の魔法の、ゲーム内の説明の「効果:」
import fs from 'node:fs'; import path from 'node:path'; import { readLua } from './lua.mjs'; import { CURE, NOCURE } from './status.mjs';
export function buffFx({ DATA, desc, BASE, esc, SITE }) {
  const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), HAND = J('./buff_fx.json'), ABFX = J('./abfx.json');
  const st = new Map(), ab = new Map(), sp = new Map(), ef = new Map();
  for (const [n, , , fx] of [...CURE, ...NOCURE]) for (const x of n.split('・')) st.set(x, fx);
  for (const a of readLua(path.join(DATA, 'job_abilities.lua')).values()) if (ABFX[a.id] && !/^BloodPact/.test(a.type) && !ab.has(a.ja)) ab.set(a.ja, ABFX[a.id]);
  for (const s of readLua(path.join(DATA, 'spells.lua')).values()) if (s.ja && !sp.has(s.ja) && fs.existsSync(path.join(SITE, 'spell', s.id + '.html'))) sp.set(s.ja, s.id);
  for (const d of desc.values()) { const t = String(d.ja || ''), n = t.match(/『([^』]+)』/), e = t.match(/効果[:：]([\s\S]+)$/); if (n && e && !ef.has(n[1])) ef.set(n[1], e[1].replace(/\s*\n\s*/g, '').replace(/[。\s]*要[:：]\s*忍び道具「[^」]+」。?/, '')); }
  return t => {
    const roll = /ロール$/.test(t.ja) && HAND[t.id] === undefined;
    const x = HAND[t.id] !== undefined ? HAND[t.id] : st.get(t.ja) || ab.get(t.ja) || ef.get(t.ja) || '';
    const link = sp.has(t.ja) ? `<a href="${BASE}spell/${sp.get(t.ja)}.html">${esc(t.ja)}（魔法）</a>` : st.has(t.ja) ? `<a href="${BASE}status.html#s-${encodeURIComponent([...CURE, ...NOCURE].find(r => r[0].split('・').includes(t.ja))[0].split('・')[0])}">治し方</a>` : roll ? `<a href="${BASE}rolls.html">出目ごとの効果</a>` : '';
    return [x && esc(x), link].filter(Boolean).join(' ');
  };
}
