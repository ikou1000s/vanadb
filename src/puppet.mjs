// オートマトンの部品（data/puppet.json・src/fetch_puppet.mjs）のアイテムのページの節
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';

export const PUP_EL = ['火', '氷', '風', '土', '雷', '水', '光', '闇'];
export const PUP_SLOT = ['', 'ヘッド', 'フレーム', 'アタッチメント'];
const SC = { Light: '光', Darkness: '闇', Fusion: '核熱', Fragmentation: '分解', Distortion: '湾曲', Gravitation: '重力', Transfixion: '貫通', Compression: '収縮', Liquefaction: '溶解', Scission: '切断', Reverberation: '振動', Impaction: '衝撃', Detonation: '炸裂', Induration: '硬化' };

// オートマトンの技（data/automaton.json・src/fetch_automaton.mjs。名前と連携属性は data/monster_abilities.lua）
export function loadAutoSkills(DATA, items, esc, BASE, partIds) {
  const f = path.join(DATA, 'automaton.json');
  const none = { frames: new Map(), att: new Map(), heads: [], spCount: 0, table: () => '', frameHtml: () => '', attHtml: () => '', headHtml: () => '', spellHtml: () => '' };
  if (!fs.existsSync(f)) return none;
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  let mab = new Map(); try { mab = readLua(path.join(DATA, 'monster_abilities.lua')); } catch { }
  const nm = id => (mab.get(id) || {}).ja || (d.skills[id] || [])[2] || `#${id}`;
  const sc = id => { const m = mab.get(id) || {}; return [m.skillchain_a, m.skillchain_b, m.skillchain_c].filter(Boolean).map(x => SC[x] || x).join('・') || '—'; };
  const frames = new Map(Object.entries(d.frames).map(([k, v]) => [Number(k), v]));
  // アタッチメントの技 → 品番（英語名で合わせる。挑発はストロボとストロボII）
  const enOf = new Map(); for (const id of partIds) if (items.has(id)) enOf.set((items.get(id).en || '').toLowerCase(), id);
  const att = new Map();
  for (const [aid, key] of d.attachments || []) {
    for (const n of key === 'provoke' ? ['strobe', 'strobe ii'] : [key.replace(/_/g, ' ')]) {
      const id = enOf.get(n); if (id) att.set(id, [...(att.get(id) || []), aid]);
    }
  }
  const skillOf = fid => fid === 8226 ? '射撃' : '格闘';
  const sorted = fid => [...frames.get(fid)].sort((a, b) => d.skills[a][0] - d.skills[b][0] || a - b);
  const row = (fid, id) => { const [lv, dist] = d.skills[id]; return `<li><b>${esc(nm(id))}</b>　${skillOf(fid)}スキル ${lv ? `${lv}以上` : '最初から'}・連携属性 ${sc(id)}・届く距離 ${dist}</li>`; };
  const frameHtml = (fid, link = '') => frames.has(fid) ? `<h2>このフレームのオートマトンが使う技</h2><ul class="acq">${sorted(fid).map(id => row(fid, id)).join('')}</ul><p class="note">オートマトンはTPが1000以上たまると、${skillOf(fid)}スキルが届いている技から選んで使います（数値は元データの値・参考）。<a href="${BASE}items/automaton-ws.html">どのマニューバで出るか・連携の一覧</a>。${link}</p>` : '';
  const attHtml = id => att.has(id) ? `<p class="note">このアタッチメントを付けると、オートマトンが技「${att.get(id).map(a => esc(nm(a))).join('・')}」を使うようになります。</p>` : '';
  // ヘッドごとの魔法（d.spells＝[魔法, 必要なオートマトン魔法スキル, ヘッドのビット]。ヘッドの品番 8193〜8198 → ビット 0〜5）
  let spl = new Map(); try { spl = readLua(path.join(DATA, 'spells.lua')); } catch { }
  const spOf = hid => (d.spells || []).filter(([, , h]) => hid >= 8193 && hid <= 8198 && (h & (1 << (hid - 8193)))).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const spName = id => { const s = spl.get(id); return s ? `<a href="${BASE}spell/${id}.html">${esc(s.ja)}</a>` : `#${id}`; };
  const spRow = ([id, lv]) => `<li><b>${spName(id)}</b>　オートマトン魔法スキル ${lv ? `${lv}以上` : '最初から'}</li>`;
  const NOTE = 'オートマトンが使う魔法はヘッドで決まり、オートマトン魔法スキルが届いている物から、そのときの状況で選んで唱えます（数値は元データの値・参考）。';
  const headHtml = (hid, link = '') => { const l = spOf(hid); return l.length ? `<h2>このヘッドのオートマトンが使う魔法（${l.length}件）</h2><ul class="acq">${l.map(spRow).join('')}</ul><p class="note">${NOTE}${link}</p>` : ''; };
  const heads = [8193, 8194, 8195, 8196, 8197, 8198].filter(h => spOf(h).length);
  // 魔法のページ：この魔法を唱えるヘッド（オートマトン魔法スキルの値つき）
  const spellHtml = (sid, iname) => {
    const r = (d.spells || []).find(([id]) => id === sid); if (!r) return '';
    const hs = heads.filter(h => r[2] & (1 << (h - 8193))); if (!hs.length) return '';
    return `<h2>オートマトンも唱える</h2><p>${hs.map(h => `<a class="bd cat" href="${BASE}item/${h}.html">${esc(iname(h))}</a>`).join(' ')}</p><p class="note">このヘッドを付けたオートマトンは、オートマトン魔法スキルが ${r[1] ? `${r[1]}以上` : '最初から'} でこの魔法を唱えます（数値は元データの値・参考）。<a href="${BASE}items/automaton-element.html#sp">ヘッドごとのオートマトンの魔法</a>。</p>`;
  };
  const spTable = iname => heads.length ? `<h2 id="sp">ヘッドごとのオートマトンの魔法</h2><p class="lead">${NOTE}</p>`
    + heads.map(h => `<h3><a href="${BASE}item/${h}.html">${esc(iname(h))}</a> <span class="cnt">${spOf(h).length}件</span></h3><ul class="acq">${spOf(h).map(spRow).join('')}</ul>`).join('') : '';
  const table = iname => spTable(iname) + `<h2 id="ws">フレームごとのオートマトンの技</h2><p class="lead">オートマトンはTPが1000以上たまると、フレームごとに決まった技から、スキルが届いている物を選んで使います（射撃戦フレームは射撃スキル、ほかは格闘スキル）。汎用フレームと魔法戦フレームは同じ技です（数値は元データの値・参考）。<a href="${BASE}items/automaton-ws.html">どのマニューバで出るか・連携の一覧</a>。</p>`
    + [...frames.keys()].map(fid => `<h3><a href="${BASE}item/${fid}.html">${esc(iname(fid))}</a></h3><ul class="acq">${sorted(fid).map(id => row(fid, id)).join('')}</ul>`).join('');
  return { frames, att, heads, spCount: new Set((d.spells || []).map(x => x[0])).size, frameHtml, attHtml, headHtml, spellHtml, table };
}

export function loadPuppet(DATA) {
  const f = path.join(DATA, 'puppet.json');
  const by = new Map();
  if (!fs.existsSync(f)) return { by, html: () => '' };
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const [id, slot, ...el] of d.list || []) by.set(id, { slot, el });
  const html = (id, link = '') => {
    const v = by.get(id); if (!v) return '';
    const used = v.el.map((n, i) => [PUP_EL[i], n]).filter(([, n]) => n);
    if (v.slot === 3) {
      if (!used.length) return '';
      return `<h2>オートマトンに付けると</h2><ul class="acq"><li>アタッチメント・属性 <b>${used.map(([e, n]) => `${e}（容量 ${n}）`).join('・')}</b></li>`
        + `<li>${used.map(([e]) => e).join('・')}のマニューバを使うと、このアタッチメントの効果が強まります</li></ul>`
        + `<p class="note">付けるには、ヘッドとフレームで決まるその属性の容量に、空きが ${used.map(([, n]) => n).join('・')} 以上要ります。${link}</p>`;
    }
    if (!used.length) return '';
    return `<h2>オートマトンの${PUP_SLOT[v.slot]}の属性の容量</h2><ul class="stats">${used.map(([e, n]) => `<li>${e} <b>${n}</b></li>`).join('')}</ul>`
      + `<p class="note">ヘッドとフレームの容量で、付けられるアタッチメントの属性と数が決まります（数値は元データの値・参考）。${link}</p>`;
  };
  return { by, html };
}
