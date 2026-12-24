// 装備の説明文に、WSの名前がどんな形で出るかを数える（読むだけ）
import { readLua } from '../../src/lua.mjs';
const d = readLua('data/item_descriptions.lua'), ws = readLua('data/weapon_skills.lua'), it = readLua('data/items.lua');
const names = [...ws.values()].filter(w => w.ja && w.ja !== '.');
const forms = {}, per = {};
for (const [id, x] of d) { const i = it.get(id); if (!i || !(i.category === 'Weapon' || i.category === 'Armor')) continue;
  for (const tk of String(x.ja || '').split(/[\s　]+/)) for (const w of names) { const k = tk.indexOf(w.ja); if (k < 0) continue;
    const f = tk.slice(0, k) + '◯' + tk.slice(k + w.ja.length).replace(/\d+/g, 'N'); if (w.ja.length < 3 && f !== '◯') { forms['短:' + f + w.ja] = (forms['短:' + f + w.ja] || 0) + 1; continue; }
    forms[f] = (forms[f] || 0) + 1; (per[w.ja] ||= []).push(i.ja); } }
console.log(Object.entries(forms).sort((a, b) => b[1] - a[1]).slice(0, 70).map(x => x.join(' ')).join('\n'));
console.log(names.length, Object.keys(per).length); for (const n of ['ルドラストーム', 'サベッジブレード', 'レデンサリュート', '瞬', '十二之太刀・照破', 'オシャラ']) console.log(n, (per[n] || []).join('/'));
