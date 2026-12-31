// 印章BF・ENM・宝箱の戦利品を、品の側から引く（2026-12-25）。品のページの入手方法と、一覧・検索結果の一言に使う
import { more20 } from './morelist.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { LOOT, ZONES } from './garrison.mjs';
import { nmAcq } from './nmlists.mjs';
import { abysseaAcq } from './abyssea.mjs';
import { vwAcq } from './voidwatch.mjs';
export function bfAcq({ ROOT, DATA, zoneJa }) {
  const J = f => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null), M = new Map(), add = (id, x) => { if (!M.has(id)) M.set(id, []); M.get(id).push(x); };
  for (const r of J(path.join(ROOT, 'src', 'sealbf.json')) || []) for (const id of r.loot) add(id, { k: '印章BF', t: r.ja, z: r.zone, h: `sealbf.html#o${r.orb}` });
  for (const r of J(path.join(ROOT, 'src', 'isnm.json')) || []) for (const id of r.loot) add(id, { k: '皇国軍戦績BF', t: r.ja, z: r.zone, h: `sealbf.html#k${r.ki}` });
  for (const r of J(path.join(ROOT, 'src', 'itembf.json')) || []) for (const id of r.loot) add(id, { k: 'バトルフィールド', t: r.ja, z: r.zone, h: `sealbf.html#b-${r.id}` });
  (J(path.join(ROOT, 'src', 'enm.json')) || []).forEach((g, i) => { for (const r of g.l) for (const id of r.loot) add(id, { k: 'ENM', t: r.ja, z: r.zone, h: `enm.html#g${i}` }); });
  for (const x of (J(path.join(DATA, 'treasure.json')) || {}).list || []) for (const id of x.loot) add(id, { k: '宝箱', t: zoneJa(x.z), z: x.t === 'CHEST' ? 'Treasure Chest' : 'Treasure Coffer', h: x.t === 'CHEST' ? 'chest.html#chest' : 'chest.html#coffer' });
  for (const [c, l] of Object.entries(LOOT)) for (const id of l) add(id, { k: 'ガリスン', t: +c ? `レベル${c}制限` : 'レベル制限なし', z: ZONES.filter(z => z[2] === +c).map(z => z[0]).join('・'), h: `garrison.html#c${c}` });
  nmAcq(ROOT, add); abysseaAcq(ROOT, add, zoneJa); vwAcq(ROOT, add); // ウォンテッド・ギアスフェット・上位バトルフィールド
  return {
    covers: (id, names) => { const s = new Set((M.get(id) || []).filter(x => ['ギアスフェット', 'アビセアNM', 'ヴォイドウォッチ'].includes(x.k)).map(x => x.t)); return names.length > 0 && names.every(n => s.has(n)); }, // 一言が「◯◯のドロップ・ギアスフェット「◯◯」」と二重になるのを避ける
    html: (id, { esc, BASE }) => { const l = M.get(id) || []; if (!l.length) return ''; const ks = [...new Set(l.map(x => x.k))];
      return `<h3>${ks.join('・')}で手に入る <span class="cnt">${l.length}か所</span></h3>${more20(l.map(x => `<li><b><a href="${BASE}${x.h}">${esc(x.k)}「${esc(x.t)}」</a></b> <span class="zn">${esc(x.z)}</span></li>`), 12, 'か所', 'acq')}${l.length > 12 ? `<p class="note">${ks.map(k => `<a href="${BASE}${{ 印章BF: 'sealbf', バトルフィールド: 'sealbf', 皇国軍戦績BF: 'sealbf', ENM: 'enm', 宝箱: 'chest', ガリスン: 'garrison', ウォンテッド: 'wanted', ギアスフェット: 'geas', 上位バトルフィールド: 'hightier', アビセアNM: 'abyssea-nm', ヴォイドウォッチ: 'voidwatch-nm' }[k]}.html">${k}の一覧</a>`).join('・')}</p>` : ''}`; },
    text: id => { const l = M.get(id) || []; return l.length ? `${l[0].k}「${l[0].t}」${l.length > 1 ? `ほか${l.length - 1}か所` : ''}` : ''; },
    size: M.size,
  };
}
