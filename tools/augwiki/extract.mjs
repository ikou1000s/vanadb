// 本文（fetch.mjs の出力）から、最大の値のオーグメントを抜き出して src/augwiki.json に置く（性能名は英語のまま。日本語は src/augwiki.mjs で付ける）
// 使い方：node tools/augwiki/extract.mjs <本文.json> [src/augwiki.json]
// 今はオデシー（Pilgrim Moogle・ランク30）の分だけ。1行ずつ残さず読めた装備だけを入れ、読めない字が残った装備は入れずに名前を出す
import fs from 'node:fs';
const [, , inF, outF = 'src/augwiki.json'] = process.argv;
const D = JSON.parse(fs.readFileSync(inF, 'utf8'));
export const section = s => {
  const l = s.split('\n'); const a = l.findIndex(x => /^==+\s*Augments?\s*==+\s*$/i.test(x)); if (a < 0) return null;
  const e = l.slice(a + 1).findIndex(x => /^==/.test(x)); return l.slice(a + 1, e < 0 ? undefined : a + 1 + e).join('\n');
};
const PET = /^(pet|avatar|automaton|wyvern|luopan)$/i;
// 1行 → [[対象, 性能, 値], …]。読めない字が残ったら null
export const line = raw => {
  const toks = [];
  let s = raw.replace(/^[*:#\s]+/, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  s = s.replace(/\{\{stat\|([^{}]*)\}\}(?:\s*:)?|'''\s*"?([^'"]+?)"?\s*'''\s*([+\-]\s*[\d.]+%?)/gi, (m, st, b, v) => {
    if (st === undefined) { toks.push([b.trim(), v.replace(/\s/g, '')]); return ''; }
    const p = st.split('|').filter(x => x !== '""').map(x => x.trim()); if (p.length > 2) return m;
    toks.push([p[0].replace(/^"([^"]+)"$/, '$1').replace(/:$/, ''), p[1] || '']); return '';
  });
  if (s.trim()) return null;
  const out = []; let who = '';
  for (const [n, v] of toks) { if (!v) { if (!PET.test(n)) return null; who = n.toLowerCase(); } else { if (!/^[+\-]?\d+(\.\d+)?%?$/.test(v)) return null; out.push([who, n, v]); } }
  return out.length ? out : null;
};
// ウィキの書き方が、ゲーム内の表記（FF11用語辞典のその装備の記事）と違う所だけ直す：[品番, ウィキの性能, 値, 直した性能, 値]
const FIX = [[22150, 'Attack', '+9', 'DMG', '+9'], [26218, 'Skillchain damage', '+5', 'Skillchain damage', '+5%']];
const out = {}, bad = [];
for (const [t, x] of Object.entries(D)) {
  const sec = section(x.text); if (!sec || !/\[\[Pilgrim Moogle\]\]/.test(sec)) continue;
  if (!/rank\s*\(?30\)?/i.test(sec)) { bad.push([t, 'ランク30の記載なし']); continue; }
  const body = sec.replace(/<section[^>]*>/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
  const paths = []; let cur = null, ng = '';
  for (const l of body) {
    if (/^This may be augmented by/.test(l) || /^\[\[(ja|Category):/i.test(l)) continue;
    const p = /^'''Path ([A-D]):?''':?$/.exec(l); if (p) { cur = [p[1], []]; paths.push(cur); continue; }
    const r = line(l); if (!r) { ng = l; break; }
    if (!cur) { cur = ['', []]; paths.push(cur); } cur[1].push(r);
  }
  const boss = /combat with \[\[([^\]|]+)/.exec(sec);
  if (ng || !paths.length || paths.some(p => !p[1].length)) { bad.push([t, ng || '値なし']); continue; }
  for (const id of x.ids) out[id] = { k: 'odyssey', boss: boss ? boss[1] : '', p: paths };
}
for (const [id, n, v, n2, v2] of FIX) { const t = out[id] && out[id].p.flatMap(p => p[1].flat()).find(x => x[1] === n && x[2] === v); if (t) { t[1] = n2; t[2] = v2; } else console.log('直す所が見つからない（ウィキが直った？）', id, n, v); }
fs.writeFileSync(outF, JSON.stringify(Object.fromEntries(Object.entries(out).sort((a, b) => a[0] - b[0]))) + '\n');
console.log('オデシー', Object.keys(out).length, '品／読めなかった', bad.length); for (const b of bad) console.log('  ', b.join('：'));
