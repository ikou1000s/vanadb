// data/jobsets.json の抜けを埋める（リポジトリ直下で node tools/jobsets/fill.mjs）。英語名の略し方が違う強化版（ＴＨパンタロン+2 など）は make.mjs の名前合わせで拾えない。
// 強化版の番号は「部位×ジョブの順」に並ぶので、同じ部位・同じ段階のほかのジョブの番号から推し、items.lua の部位・ジョブ・「+N」が合う物だけを足す。2026-12-27 クロド
import fs from 'node:fs';
const lua = fs.readFileSync('data/items.lua', 'utf8'), F = 'data/jobsets.json', D = JSON.parse(fs.readFileSync(F, 'utf8')), I = new Map();
for (const m of lua.matchAll(/\[(\d+)\] = \{id=\d+,en="([^"]*)",ja="([^"]*)"([^}]*)\}/g)) { const n = k => +(new RegExp('(?:,|^)' + k + '=(\\d+)').exec(m[4]) || [0, 0])[1]; I.set(+m[1], { ja: m[3], s: n('slots'), j: n('jobs'), il: n('item_level'), lv: n('level'), r: n('races') }); }
const used = new Set(Object.values(D).flatMap(l => l.flatMap(r => [...r[2], ...r[4]].flatMap(([, v]) => v.map(x => x[1]))))), log = [];
for (const [k, L] of Object.entries(D)) for (const col of [2, 4]) {
  const vote = new Map(); // 部位|段階 → 番号-ジョブ → 票
  L.forEach((r, i) => r[col].forEach(([, v]) => { const s = I.get(v[0][1]).s; for (const [lab, id] of v) if (lab) { const q = s + '|' + lab, d = id - i; if (!vote.has(q)) vote.set(q, new Map()); vote.get(q).set(d, (vote.get(q).get(d) || 0) + 1); } }));
  L.forEach((r, i) => r[col].forEach(([n, v]) => { const s = I.get(v[0][1]).s; for (const lab of ['+1', '+2', '+3', '+4']) {
    if (v.some(x => x[0] === lab)) continue; const c = vote.get(s + '|' + lab); if (!c) continue;
    const [d, cnt] = [...c].sort((a, b) => b[1] - a[1])[0]; if (cnt < 4) continue;
    const id = d + i, x = I.get(id); if (!x || used.has(id) || x.s !== s || x.j !== (1 << (i + 1)) || !(x.ja.endsWith(lab) || (/改$|^[真極]/.test(x.ja)))) { log.push(`足さない ${k} ${i} ${n} ${lab} → ${id} ${x ? x.ja : '無い'}`); continue; }
    v.push([lab, id, x.il || x.lv]); v.sort((p, q) => p[0].localeCompare(q[0])); used.add(id); log.push(`足した ${n} ${lab} → ${id} ${x.ja}`);
  } }));
}
// 番号の並びで決まらない物：同じ部位・同じジョブだけ・同じ段階で、名前の終わりが同じ、まだどの一式にも入っていない品が1つだけの時に足す
for (const [k, L] of Object.entries(D)) for (const col of [2, 4]) L.forEach((r, i) => r[col].forEach(([n, v]) => { const b = I.get(v[0][1]), seen = new Set(L.flatMap(q => q[col].flatMap(([, w]) => w.map(x => x[0])))); for (const lab of ['+1', '+2', '+3', '+4']) { if (v.some(x => x[0] === lab) || !seen.has(lab)) continue;
  const c = [...I].filter(([id, x]) => !used.has(id) && x.s === b.s && x.j === b.j && x.r === b.r && ((/^[Ａ-Ｚ]{2}/.test(x.ja) && x.ja.endsWith(b.ja.slice(-2) + lab)) || (lab === '+1' && x.ja === b.ja + '改')) && Math.abs((x.il || 0) - (b.il || 0)) <= 10);
  if (c.length === 1) { v.push([lab, c[0][0], c[0][1].il || c[0][1].lv]); v.sort((p, q) => p[0].localeCompare(q[0])); used.add(c[0][0]); log.push('名前で足した ' + n + ' ' + lab + ' → ' + c[0][0] + ' ' + c[0][1].ja); } else log.push('残り ' + k + ' ' + i + ' ' + n + ' ' + lab + ' 候補' + c.map(x => x[1].ja).join('・')); } }));
if (process.argv[2] === 'write') fs.writeFileSync(F, JSON.stringify(D));
console.log(log.join('\n'));
