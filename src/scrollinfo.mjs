// 巻物・楽譜などのページに、覚える魔法の中身（覚えるジョブとLv・MP・詠唱・再詠唱・効果時間・同じ系統）を出す（2026-12-25・Addness fc1958b6）
import fs from 'node:fs'; import path from 'node:path';
export function scrollInfo({ ROOT, spells, scrollOf, JOB_LIST, ELEMENT_JA, esc, BASE }) {
  const f = path.join(ROOT, 'src', 'spell_dur.json'), DUR = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}, J = new Map(JOB_LIST.map(j => [j.id, j]));
  const lv = s => [...String(s.levels || '').matchAll(/\[(\d+)\]\s*=\s*(\d+)/g)].map(m => [J.get(+m[1]), +m[2]]).filter(x => x[0]).sort((a, b) => a[1] - b[1]);
  const base = s => String(s.en || '').trim().replace(/:\s*(Ichi|Ni|San)$/i, '').replace(/\s+(I{1,3}|IV|VI?|V)$/i, ''), min = s => Math.min(...lv(s).map(x => x[1]), 9999), tm = v => (v % 60 ? (v > 60 ? `${Math.floor(v / 60)}分${v % 60}秒` : `${v}秒`) : `${v / 60}分`);
  const fam = new Map(); for (const s of spells.values()) { if (!s.ja || s.type === 'Trust' || s.id === 363 || s.id === 364) continue; /* 363・364＝スリプガ・スリプガIIの覚えられない番号 */ const k = s.type + '|' + base(s); if (!fam.has(k)) fam.set(k, []); fam.get(k).push(s); }
  return s => { const l = lv(s), hi = l.filter(x => x[1] > 99), lo = l.filter(x => x[1] <= 99), li = [];
    if (lo.length) li.push(`<li>覚えるジョブとLv：${lo.map(([j, v]) => `<b>${esc(j.ja)}</b> ${v}`).join('・')}</li>`);
    if (hi.length) li.push(`<li>ジョブポイントで覚える：${hi.map(([j, v]) => `<b>${esc(j.ja)}</b>（${v}ポイント）`).join('・')}</li>`);
    li.push(`<li>${s.mp_cost ? `消費MP <b>${s.mp_cost}</b>・` : ''}詠唱 <b>${s.cast_time}秒</b>・再詠唱 <b>${s.recast}秒</b>${ELEMENT_JA[s.element] && s.element < 8 ? `・属性 <b>${ELEMENT_JA[s.element]}</b>` : ''}${DUR[s.id] ? `・基本の効果時間 <b>${tm(DUR[s.id])}</b>` : ''}</li>`);
    const o = fam.get(s.type + '|' + base(s)).filter(x => x !== s && lv(x).length).sort((a, b) => min(a) - min(b) || a.id - b.id);
    if (o.length) li.push(`<li>同じ系統の魔法：${o.map(x => `<a href="${BASE}spell/${x.id}.html">${esc(x.ja)}</a>${scrollOf(x) ? `（<a href="${BASE}item/${scrollOf(x)}.html">巻物</a>）` : ''}`).join('・')}</li>`);
    return `<ul class="acq">${li.join('')}</ul>`; };
}
