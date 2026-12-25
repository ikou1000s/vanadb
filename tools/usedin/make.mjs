// 控え（fetch.mjs）→ src/usedin.json：品の番号 → { q: [[quest|mission, 一覧のキー, 行のid, 日本語名]], t: [試練でできる装備の番号], u: [強化でできる装備の番号], g: [[ギルド, 階級]] }
// 名前は、サイトにあるクエスト・ミッション・品の英語名とちょうど同じ物だけ。つながらない物は数えて捨てる（2026-12-25・Addness fc1958b6）
// 使い方：node tools/usedin/make.mjs <控え.json>
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs'; import { fixQuests } from '../../src/quest_fix.mjs';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), R = J(process.argv[2]), I = readLua('data/items.lua'), n = s => s.toLowerCase().replace(/[^a-z0-9+]/g, ''), Q = fixQuests(J('data/quests.json')), W = J('src/quests_wiki.json').areas;
const QM = new Map(), put = (en, v) => { const k = n(en || ''); if (!k) return; QM.set(k, QM.has(k) && (QM.get(k) || [])[2] !== v[2] ? null : v); }; // 同じ名前が2つある物は決められないので使わない
const seenQ = new Set(); for (const a of [...Q.quests, ...W]) for (const q of a.list) { const id = a.key + ':' + q.en; if (seenQ.has(n(q.en) + a.key)) continue; seenQ.add(n(q.en) + a.key); put(q.en, ['quest', a.key, id, q.ja]); } for (const g of Q.missions) for (const m of g.list) put(m.en, ['mission', g.key, g.key + ':' + m.no, m.ja]);
const IM = new Map(); for (const x of I.values()) if (['Armor', 'Weapon'].includes(x.category) && x.ja && x.ja !== '.') for (const k of new Set([n(x.en || ''), n(x.enl || '')])) if (k) IM.set(k, IM.has(k) && IM.get(k).ja !== x.ja ? { amb: 1, ja: '' } : IM.get(k) || x);
const link = s => { const m = /\[\[(?:([^|\]]*)\|)?([^\]]*)\]\]/.exec(s); return (m ? m[1] || m[2] : s).replace(/\{\{!\}\}.*$/, '').replace(/<[^>]+>/g, '').replace(/#.*$/, '').trim(); };
const GU = { Woodworking: '木工', Smithing: '鍛冶', Goldsmithing: '彫金', Clothcraft: '裁縫', Leathercraft: '革細工', Bonecraft: '骨細工', Alchemy: '錬金術', Cooking: '調理', Fishing: '釣り' }, out = {}, miss = {}, cnt = { q: 0, t: 0, u: 0, g: 0 }, ng = (k, v) => ((miss[k] = miss[k] || {})[v] = (miss[k][v] || 0) + 1);
for (const [id, s] of Object.entries(R)) { if (!s) continue; const o = { q: [], t: [], u: [], g: [] }, f = {};
  for (const m of s.matchAll(/^\s*\|\s*([a-z][a-z ]*?)\s*(\d*)\s*=\s*(.+?)\s*$/gmi)) { const k = m[1].toLowerCase(), v = m[3]; if (/^none\b/i.test(v)) continue;
    if (k === 'quest' || k === 'mission' || k === 'campaign op') { const e = link(v).replace(/\((San d'Oria|Bastok|Windurst)\)$/, (_, c) => `(${c[0]})`).replace(/\s*\((?:quest|mission|[A-Z][a-z]+(?: d'Oria)?|San d'Oria)\)$/i, ''), x = QM.get(n(e)); if (x) { if (!o.q.some(y => y[2] === x[2])) o.q.push(x); } else ng('クエスト', e); }
    else if (k === 'trial') { const e = link((v.match(/\[\[[^\]]*\]\]/g) || [v]).pop()), x = IM.get(n(e)); if (x && !x.amb) { if (!o.t.includes(x.id)) o.t.push(x.id); } else ng('試練', e); }
    else if (/^(relic armor upgrade|artifact armor upgrade|relic weapon)$/.test(k)) { const e = link(v), x = IM.get(n(e)); if (x && !x.amb) { if (!o.u.includes(x.id)) o.u.push(x.id); } else ng('強化', e); }
    else if (k === 'guild test item' || k === 'guild test rank') f[k.slice(11) + m[2]] = link(v); }
  for (const [k, v] of Object.entries(f)) if (k.startsWith('item') && GU[v]) o.g.push([GU[v], f['rank' + k.slice(4)] || '']);
  for (const k of Object.keys(o)) { if (!o[k].length) delete o[k]; else cnt[k] += o[k].length; } if (Object.keys(o).length) out[id] = o; }
fs.writeFileSync('src/usedin.json', '{\n' + Object.entries(out).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n') + '\n}\n'); console.log('品', Object.keys(out).length, JSON.stringify(cnt));
for (const [k, v] of Object.entries(miss)) { const l = Object.entries(v).sort((a, b) => b[1] - a[1]); console.log(k, 'つながらない', l.length, '種', l.reduce((s, x) => s + x[1], 0), '件：', l.slice(0, 45).map(x => x.join('×')).join('、')); }
