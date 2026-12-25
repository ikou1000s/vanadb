// 公式の告知にある交換品（ビシージの皇国軍功績・O.フラッグメントなど）→ 品のページの「交換で手に入る」（2026-12-25・Addness fc1958b6）
// 元：src/official.json（tools/official/make.mjs）
import fs from 'node:fs';
import path from 'node:path';
let D = null;
const load = ROOT => D || (D = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'official.json'), 'utf8')));
const Z = (BASE, id, n) => `<span class="zn"><a href="${BASE}maps/${id}.html">${n}</a></span>`;
export const officialHtml = (id, { ROOT, esc, BASE }) => { const l = load(ROOT)[id]; if (!l) return '';
  const w = { kou: v => `<b>皇国軍功績 ${v.toLocaleString()}</b> ${Z(BASE, 50, 'アトルガン白門')}（I-8）の Asrahd ほか`, frag: v => `<b>O.フラッグメント ${v.toLocaleString()}個</b> ${Z(BASE, 257, '東アドゥリン')}（G-8）の Oston`, shop: v => `<b>${v.toLocaleString()}ギル</b> ${Z(BASE, 245, 'ジュノ下層')}（H-10）の Pawkrix（いつでも買える）` };
  return `<h3>交換・購入で手に入る <span class="cnt">公式の告知から</span></h3><ul class="acq">${l.map(([k, v, d, n]) => `<li>${w[k](v)}${n ? ` <span class="nl">（${esc(n)}）</span>` : ''} <span class="nl">${esc(d)}の告知</span></li>`).join('')}</ul>`; };
export const officialShort = (id, ROOT) => { const l = load(ROOT)[id]; if (!l) return ''; const [k, v] = l[0]; return k === 'kou' ? `皇国軍功績${v.toLocaleString()}と交換` : k === 'frag' ? `O.フラッグメント${v}個と交換` : `お店（${v.toLocaleString()}ギル）`; };
