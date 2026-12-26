// 品のページの「クエスト・ミッションで渡す品」：進め方（src/quest_steps.json・src/mission_steps.json）の「渡す」の手を品の名前で逆に引く（2026-12-25・Addness fc1958b6）
// 同じ名前の品が2つ以上ある物は、どちらか決められないので出さない
import fs from 'node:fs'; import path from 'node:path'; import { fixQuests } from './quest_fix.mjs'; import { questMark } from './questinfo.mjs';
export function questUse({ ROOT, items, esc, BASE }) {
  const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), by = new Map(), use = new Map(); for (const [id, x] of items) if (x.ja) by.set(x.ja, by.has(x.ja) ? null : id);
  const Q = fixQuests(J('data/quests.json')), W = fs.existsSync(path.join(ROOT, 'src', 'quests_wiki.json')) ? J('src/quests_wiki.json').areas : [], add = (st, key, id, ja, kind) => { if (!st || !ja) return; for (const [z, , g, w, a, it] of st.s) if (a === 'g' && it) for (const n of [it, ...it.split('・')]) { const i = by.get(n); if (!i) continue; if (!use.has(i)) use.set(i, []); const l = use.get(i); if (!l.some(x => x.k === key && x.id === id)) l.push({ k: key, id, ja, kind, w: w || '', z: z || '', g: g || '' }); } };
  const QS = J('src/quest_steps.json'), MS = J('src/mission_steps.json');
  for (const a of [...Q.quests, ...W]) for (const q of a.list) add(QS[a.key + ':' + q.en], a.key, a.key + ':' + q.en, q.ja, 'quest'); for (const g of Q.missions) for (const m of g.list) add(MS[g.key + ':' + m.no], g.key, g.key + ':' + m.no, m.ja, 'mission');
  const html = id => { const l = use.get(id); if (!l) return ''; const wear = ['Weapon', 'Armor'].includes((items.get(id) || {}).category), li = x => `<li><b><a href="${BASE}${x.kind}/${x.k}.html#r-${encodeURIComponent(x.id)}">${esc(x.ja)}</a></b>${x.w || x.z ? ` <span class="nl">（${[x.z ? esc(x.z) + (x.g ? ' ' + x.g : '') : '', x.w ? esc(x.w) : ''].filter(Boolean).join('の')}に渡す）</span>` : ''}${x.kind === 'quest' && !wear ? questMark(x.id, 'rw') : ''}</li>`;
    return `<h2 id="quse">クエスト・ミッションで渡す品 <span class="cnt">${l.length}件</span></h2><ul class="acq">${l.slice(0, 12).map(li).join('')}</ul>${l.length > 12 ? `<details><summary>残りの${l.length - 12}件も見る</summary><ul class="acq">${l.slice(12).map(li).join('')}</ul></details>` : ''}`; };
  return { html, size: use.size, has: (id, q) => (use.get(id) || []).some(x => x.id === q) };
}
