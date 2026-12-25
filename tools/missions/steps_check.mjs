// ミッションの進め方（記事を読んで作った下書き）を、元の記事と外のウィキで機械で確かめて src/mission_steps.json にする
// 使い方：node tools/missions/steps_check.mjs [--quests] <用語辞典の本文.json（{鍵:[番号,名,本文]}）> <ウィキの本文.json（{鍵:文}）> <下書き.json…>
// ・エリア・座標・相手・品が元の記事の文に無い手は、その欄を空にする（手ごと意味が無くなれば外す）。エリアは data/zones.lua の日本語名だけ
// ・ウィキの同じミッションの記事に、エリアの英語名・座標・英字の相手が出てくるかも数える。座標が食い違う所（ウィキに座標があるのに、その座標が無い）は座標だけ外す
// 形：{ "組のkey:no": { n: 用語辞典の記事番号, s: [[エリア名, エリア番号, 座標, 相手, 動作, 品], …], c: 枝の説明 } }
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs'; import { fixQuests } from '../../src/quest_fix.mjs';
const QU = process.argv.includes('--quests'), [aF, bF, ...dF] = process.argv.slice(2).filter(x => x !== '--quests'), J = f => JSON.parse(fs.readFileSync(f, 'utf8')), A = J(aF), B = J(bF), D = Object.assign({}, ...dF.map(J));
const nz = s => String(s || '').normalize('NFKC').replace(/[〔\[（(]S[〕\]）)]/g, '〔S〕').replace(/\s+/g, '').replace(/[’`]/g, "'"), k = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const Z = new Map(); for (const [id, z] of readLua('data/zones.lua')) if (z.ja && z.ja !== 'unknown' && !Z.has(nz(z.ja))) Z.set(nz(z.ja), [id, z.en, z.ja]);
const out = {}, st = { 手: 0, 外した手: 0, エリア不明: 0, エリア文に無し: 0, 座標文に無し: 0, 相手文に無し: 0, 品文に無し: 0, ウィキとエリア一致: 0, ウィキにエリア無し: 0, ウィキと座標一致: 0, 座標食い違い: 0, ウィキと相手一致: 0, ウィキに相手無し: 0 }, log = [];
// 同じエリア・同じ相手・同じ座標が、ほかのミッションでウィキと一致していれば、その座標は確かとみなす
const sure = new Set(); for (const [id, d] of Object.entries(D)) { const wg = new Set((B[id] || '').match(/\b[A-Z]-\d{1,2}\b/g) || []); for (const [z, g, n] of d.s || []) if (z && n && wg.has(g)) sure.add(nz(z) + g + n); }
for (const [id, d] of Object.entries(D)) { const a = A[id]; if (!a) { log.push(id + ' 記事が無い'); continue; } const t = nz(a[2] + a[1]), w = B[id] || '', wk = k(w), wg = new Set((w.match(/\b[A-Z]-\d{1,2}\b/g) || [])), s = [];
  for (let [z, g, n, v, it] of d.s || []) { st.手++; z = nz(z); const zo = z; z = z.replace(/^バス(?=鉱山区|商業区|港)/, 'バストゥーク').replace(/^サンド港$/, 'サンドリア港').replace(/^ウィン(?=[石水森]の区|港)/, 'ウィンダス'); if (z !== zo && !t.includes(zo)) z = zo; n = String(n || '').replace(/^[＿_\s?？]+$/, ''); let zi = z ? Z.get(z) : null;
    if (z && !zi && t.includes(z)) { st.エリア不明++; zi = [0, null, z]; log.push(`${id} エリアの表に無い名前（文にはある・リンク無しで出す） ${z}`); } else if (z && !zi) { st.エリア不明++; log.push(`${id} エリア不明 ${z}`); } else if (z && !t.includes(z) && !t.includes(zo) && !(/^アビセア-/.test(z) && nz(a[1]).includes(z.slice(5) + '編')) && !t.includes(z.replace('〔S〕', '')) && !t.includes(z.replace(/^(ウィンダス|バストゥーク)/, ''))) { st.エリア文に無し++; log.push(`${id} 文に無いエリア ${z}`); zi = null; }
    if (g && (!/^[A-Z]-\d{1,2}$/.test(g) || !t.includes(g))) { st.座標文に無し++; log.push(`${id} 文に無い座標 ${g}`); g = ''; }
    const parts = String(n || '').split('・'); if (n && !t.includes(nz(n)) && !parts.every(p => t.includes(nz(p)))) { st.相手文に無し++; log.push(`${id} 文に無い相手 ${n}`); n = ''; }
    if (it && !String(it).split('・').every(p => t.includes(nz(p))) && !t.includes(nz(it))) { st.品文に無し++; log.push(`${id} 文に無い品 ${it}`); it = ''; }
    if (w) { if (zi && zi[1]) { if (wk.includes(k(zi[1]))) st.ウィキとエリア一致++; else { st.ウィキにエリア無し++; log.push(`${id} ウィキに無いエリア ${zi[2]}`); } } if (g && wg.size) { if (wg.has(g) || sure.has(z + g + n)) st.ウィキと座標一致++; else { st.座標食い違い++; log.push(`${id} 座標がウィキに無い ${zi ? zi[2] : ''} ${g} ${n}｜ウィキ ${[...wg].join(' ')}`); g = ''; } } if (/^[A-Za-z]/.test(n || '')) { if (wk.includes(k(n))) st.ウィキと相手一致++; else { st.ウィキに相手無し++; log.push(`${id} ウィキに無い相手 ${n}`); } } }
    if (!zi && !n && !(v === 'k' && it) || !'txgkbem'.includes(v || 'm') || (v === 'e' || v === 'm') && !zi) { st.外した手++; log.push(`${id} 外した手 ${[z, g, n, v, it].join('/')}`); continue; }
    if (zi && nz(n) === nz(zi[2])) n = ''; const pv = s[s.length - 1]; if (pv && pv[0] === (zi ? zi[2] : '') && pv[2] === (g || '') && pv[3] === (n || '') && pv[4] === (v || 'm')) { if (it) pv[5] = it; continue; } // 同じ所を続けて調べる手は1つに
    s.push([zi ? zi[2] : '', zi ? zi[0] : 0, g || '', n || '', v || 'm', it || '']); }
  out[id] = { n: a[0], s, ...(d.c ? { c: d.c } : {}) }; }
// クエストの依頼する人の座標は、一覧の「場所」の欄（data/quests.json＋src/quest_loc.json の直し・src/quests_wiki.json）と同じにする
if (QU) { const NP = new Map(); for (const a of [...fixQuests(J('data/quests.json')).quests, ...J('src/quests_wiki.json').areas]) for (const q of a.list) NP.set(a.key + ':' + q.en, [k(q.npc), (/([A-Z]-\d+)/.exec(q.loc || '') || [])[1], q.zone]); let ch = 0;
  for (const [id, o] of Object.entries(out)) { const p = NP.get(id); if (!p || !p[0] || !p[1]) continue; for (const x of o.s) if (k(x[3]) === p[0] && x[2] !== p[1] && (Z.get(nz(x[0])) || [])[1] === p[2]) { log.push(`${id} 依頼する人の座標を場所の欄に合わせた ${x[3]} ${x[2] || '空'}→${p[1]}`); x[2] = p[1]; ch++; } } console.log('依頼する人の座標を合わせた', ch); }
for (const [id, a] of Object.entries(A)) if (!out[id]) out[id] = { n: a[0], s: [] };
fs.writeFileSync(QU ? 'src/quest_steps.json' : 'src/mission_steps.json', '{' + Object.entries(out).map(([i, v]) => JSON.stringify(i) + ':' + JSON.stringify(v)).join(',\n') + '}\n');
console.log(Object.keys(D).length, '件・手のある物', Object.values(out).filter(x => x.s.length).length, JSON.stringify(st)); fs.writeFileSync(aF.replace(/[^\\/]+$/, 'ms_check.log'), log.join('\n'));
