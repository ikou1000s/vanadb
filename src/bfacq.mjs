// 印章BF・ENM・宝箱の戦利品を、品の側から引く（2026-12-25）。品のページの入手方法と、一覧・検索結果の一言に使う
import fs from 'node:fs';
import path from 'node:path';
export function bfAcq({ ROOT, DATA, zoneJa }) {
  const J = f => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null), M = new Map(), add = (id, x) => { if (!M.has(id)) M.set(id, []); M.get(id).push(x); };
  for (const r of J(path.join(ROOT, 'src', 'sealbf.json')) || []) for (const id of r.loot) add(id, { k: '印章BF', t: r.ja, z: r.zone, h: `sealbf.html#o${r.orb}` });
  (J(path.join(ROOT, 'src', 'enm.json')) || []).forEach((g, i) => { for (const r of g.l) for (const id of r.loot) add(id, { k: 'ENM', t: r.ja, z: r.zone, h: `enm.html#g${i}` }); });
  for (const x of (J(path.join(DATA, 'treasure.json')) || {}).list || []) for (const id of x.loot) add(id, { k: '宝箱', t: zoneJa(x.z), z: x.t === 'CHEST' ? 'Treasure Chest' : 'Treasure Coffer', h: x.t === 'CHEST' ? 'chest.html#chest' : 'chest.html#coffer' });
  return {
    html: (id, { esc, BASE }) => { const l = M.get(id) || []; if (!l.length) return ''; const ks = [...new Set(l.map(x => x.k))];
      return `<h3>${ks.join('・')}で手に入る <span class="cnt">${l.length}か所</span></h3><ul class="acq">${l.slice(0, 12).map(x => `<li><b><a href="${BASE}${x.h}">${esc(x.k)}「${esc(x.t)}」</a></b> <span class="zn">${esc(x.z)}</span></li>`).join('')}${l.length > 12 ? `<li class="nl">ほか${l.length - 12}か所（${ks.map(k => `<a href="${BASE}${{ 印章BF: 'sealbf', ENM: 'enm', 宝箱: 'chest' }[k]}.html">${k}の一覧</a>`).join('・')}）</li>` : ''}</ul>`; },
    text: id => { const l = M.get(id) || []; return l.length ? `${l[0].k}「${l[0].t}」${l.length > 1 ? `ほか${l.length - 1}か所` : ''}` : ''; },
    size: M.size,
  };
}
