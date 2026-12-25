// 称号を変えられる場所と料金・付く条件 → src/title_change.json（手で回す・2026-12-25・Addness fc1958b6）
// 使い方：node tools/titles/change.mjs <作業フォルダ>　作業フォルダに mg/記事番号.html（用語辞典の 称号/一覧 26902・27311・27312・33814）と t/◯◯.lua（公開データの、称号を変える人のファイル）・t/title.yaml
// 形：{ 称号の番号: [[場所の記号...], ギル, 付く条件（辞典の「関連事項」）] }。公開データの12か所と、場所・料金を突き合わせて食い違いを全部出す
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs'; import { tables } from '../nmlist/table.mjs';
const W = process.argv[2], T = [...readLua('data/titles.lua').values()].filter(t => t.id);
const nf = s => String(s).normalize('NFKC').replace(/[\s・'’"“”.!！?？\-‐－―ー&]/g, '').toLowerCase();
const byEn = new Map(), byJa = new Map(); for (const t of T) { const e = nf(t.en), j = nf(t.ja); byEn.set(e, byEn.has(e) ? null : t.id); byJa.set(j, byJa.has(j) ? null : t.id); }
// 場所の書き方 → 記号
const P = { サンドリア: 'S', バストゥーク: 'B', ウィンダス: 'W', ジュノ下層: 'J', ジュノ港: 'P', セルビナ: 's', マウラ: 'm', ラバオ: 'r', カザム: 'k', ノーグ: 'n', タブナジア: 't', タブナジア地下壕: 't', アトルガン白門: 'a', 北サンドリア: 'S', Chatnachoq: 'c', アトルガン: 'a', 白門: 'a', 西アドゥリン: 'd', アドゥリン: 'd', '過去サンドリア': 'x', '過去バストゥーク': 'y', '過去ウィンダス': 'z', '南サンドリア〔S〕': 'x', 'バストゥーク商業区〔S〕': 'y', 'ウィンダス水の区〔S〕': 'z' };
const G = { 現代三国: 'SBW', 三国: 'SBW', 過去三国: 'xyz' };
const badP = new Map(), noT = [], out = {}, clash = [];
for (const f of [27311, 27312, 33814, 26902]) for (const t of tables(fs.readFileSync(`${W}/mg/${f}.html`, 'utf8'))) {
  const j = c => (c || []).join('').replace(/注釈\d+/g, '').trim(); let H = null, G0 = '';
  for (const r of t.rows) {
    const c = r.map(j);
    if (c.includes('英名')) { H = Object.fromEntries(c.map((x, i) => [x, i]).reverse()); G0 = ''; continue; }
    if (!H) continue;
    const ja = c[H['名称'] ?? 0], en = c[H['英名']], head = c.every(x => x === c[0]) || !en; if (head) { G0 = c[0]; continue; }
    if (en === '英名' || ja === en) continue;
    const id = byJa.get(nf(ja)) ?? byEn.get(nf(en)); if (id == null) { noT.push(`${f} ${ja}｜${en}`); continue; }
    let pl = H['変更場所'] != null ? c[H['変更場所']] : (/変更[：:]([^）)]*)/.exec(G0 || t.h.join(' ')) || [])[1] || '';
    const ps = new Set(); for (const p of pl.normalize('NFKC').replace(/\([^)]*\)/g, '').replace(/〕(?=.)/g, '〕、').split(/[、,・\/]/).map(s => s.trim()).filter(Boolean)) { if (G[p]) [...G[p]].forEach(x => ps.add(x)); else if (P[p]) ps.add(P[p]); else if (!/^[-－—?？×]+$/.test(p)) badP.set(p, (badP.get(p) || 0) + 1); }
    const g = c[H['ギル']] || '', gil = /無料/.test(g) ? 0 : /^\d[\d,]*$/.test(g) ? +g.replace(/,/g, '') : null, how = H['関連事項'] != null ? c.slice(H['関連事項']).filter((x, i, a) => x && a.indexOf(x) === i).join(' ') : '';
    const o = out[id]; if (o) { if (gil != null && o[1] != null && o[1] !== gil) clash.push(`${ja} ${o[1]}/${gil}`); for (const p of ps) if (!o[0].includes(p)) o[0].push(p); if (o[1] == null) o[1] = gil; if (how && !o[2].includes(how)) o[2].push(how); } else out[id] = [[...ps], gil, how ? [how] : []];
  }
}
// 公開データ：人ごとの称号と料金
const tid = {}; for (const m of fs.readFileSync(W + '/t/title.yaml', 'utf8').matchAll(/^  ([a-z0-9_]+):\s+(\d+)/gm)) tid[m[1]] = +m[2];
const N = { 'Moozo-Koozo': 'S', Styi_Palneh: 'B', 'Burute-Sorute': 'W', Tuh_Almobankha: 'J', Zuah_Lepahnyu: 'P', 'Yulon-Polon': 's', Willah_Maratahya: 'm', 'Quntsu-Nointsu': 'n', 'Eron-Tomaron': 'k', Shupah_Mujuuk: 'r', 'Aligi-Kufongi': 't', 'Koyol-Futenol': 'a' }, L = {};
for (const [n, k] of Object.entries(N)) { const s = fs.readFileSync(`${W}/t/${n}.lua`, 'utf8'); for (const b of s.split(/cost\s*=\s*/).slice(1)) { const c = +/^\d+/.exec(b)[0]; for (const m of b.matchAll(/xi\.title\.([A-Z0-9_]+)/g)) { const id = tid[m[1].toLowerCase()]; if (!id) continue; (L[id] ||= {})[k] = c; } } }
// 3つ目：FFXIclopedia の称号の一覧（tools/titles/raw.json の _cat）の、変える人ごとの表。料金は行の結合で書いてある
const K = {}, WN = { 'Koyol-Futenol': 'a', 'Moozo-Koozo': 'S', 'Tamba-Namba': 'x', 'Burute-Sorute': 'W', 'Cattah Pamjah': 'z', 'Styi Palneh': 'B', 'Bhio Fehriata': 'y', 'Tuh Almobankha': 'J', 'Zuah Lepahnyu': 'P', 'Debadle-Levadle': 'd', 'Yulon-Polon': 's', 'Willah Maratahya': 'm', 'Quntsu-Nointsu': 'n', 'Eron-Tomaron': 'k', 'Shupah Mujuuk': 'r', 'Aligi-Kufongi': 't' };
for (const sec of JSON.parse(fs.readFileSync('tools/titles/raw.json', 'utf8'))._cat.split(/\n(?===[^=])/)) {
  const k = WN[(/^==[^\n]*\[\[([^\]]+)\]\]/.exec(sec) || [])[1]]; if (!k) continue; let g = null, left = 0;
  for (const row of sec.split(/\n\|-[^\n]*/).slice(1)) {
    const m = /^\s*\|\s*(?:\[\[)?([^\]|\n]+)/.exec(row), p = /(\d[\d,]*)\s*gil/i.exec(row); if (!m) continue;
    if (p) { g = +p[1].replace(',', ''); const i = row.lastIndexOf('rowspan', p.index); left = i >= 0 ? +(/\d+/.exec(row.slice(i)) || [1])[0] : 1; }
    if (left-- <= 0) continue; const id = byEn.get(nf(m[1])); if (id) (K[id] ||= {})[k] = g;
  }
}
const nm = id => T.find(t => t.id === +id)?.ja, LK = Object.values(N); let ok = 0, gd = [], pd = [], only = [];
for (const [id, l] of Object.entries(L)) { const o = out[id]; if (!o) { only.push(nm(id)); continue; } const a = Object.keys(l).sort().join(''), b = o[0].filter(x => LK.includes(x)).sort().join(''), gs = [...new Set(Object.values(l))]; if (a === b && gs.length === 1 && gs[0] === o[1]) ok++; else { if (a !== b) pd.push(`${nm(id)} 公開${a} 辞典${b}`); if (gs.length !== 1 || gs[0] !== o[1]) gd.push(`${nm(id)} 公開${gs} 辞典${o[1]}`); } }
// 料金は3つの多数決。割れたら出さない（null）
const g1 = o => { const v = [...new Set(Object.values(o || {}))]; return v.length === 1 ? v[0] : null; }; let maj = 0, jn = 0; const split = [], pw = [];
for (const [id, o] of Object.entries(out)) { const a = o[1], b = g1(L[id]), c = g1(K[id]), v = [a, b, c].filter(x => x != null); if (v.length < 2) continue; const best = v.find((x, i) => v.indexOf(x) !== i); if (best == null && a != null && b === a - 200 && o[0].join('') === 'J') { jn++; continue; } /* ジュノ下層だけ、公開データは全部200ギルずれている（3つとも値がある物は全部、辞典とウィキが一致） */ if (best == null) { split.push(nm(id) + ' 辞典' + a + ' 公開' + b + ' ウィキ' + c); o[1] = null; } else { maj++; if (a !== best) pw.push(nm(id) + ' ' + a + '→' + best); o[1] = best; } }
// 辞典に無い・場所の空いている物は、公開データの場所で足す（未実装と書いてある物は除く。ジュノ下層の料金は出さない）
let add = 0; for (const [id, l] of Object.entries(L)) { const o = out[id] ||= [[], null, []]; if (o[0].length || /未実装/.test(o[2].join(''))) continue; o[0] = Object.keys(l); o[1] = l.J ? null : g1(l); add++; } console.log('公開データの場所で足した', add);
const wp = Object.entries(K).filter(([id, k]) => out[id] && Object.keys(k).some(x => !out[id][0].includes(x))).map(([id, k]) => nm(id) + ' ウィキ' + Object.keys(k).join('') + ' 辞典' + out[id][0].join(''));
console.log('ジュノ下層の200ギルのずれ（辞典を使う）', jn, '料金：2つ以上で一致', maj, '辞典から直した', pw.length, pw, '割れた', split.length, split); console.log('ウィキの称号', Object.keys(K).length, '場所が違う', wp.length, wp.slice(0, 60));
const rev = Object.entries(out).filter(([id, o]) => o[0].some(x => LK.includes(x)) && !L[id]).map(([id, o]) => nm(id) + o[0].join(''));
console.log('辞典の称号', Object.keys(out).length, '/', T.length, '場所あり', Object.values(out).filter(o => o[0].length).length, '料金あり', Object.values(out).filter(o => o[1] != null).length);
console.log('読めない場所', [...badP]); console.log('番号の無い名前', noT.length, noT.slice(0, 40)); console.log('辞典の中の食い違い', clash);
console.log('公開データと一致', ok, '/', Object.keys(L).length); console.log('料金が違う', gd.length, gd.slice(0, 60)); console.log('場所が違う', pd.length, pd.slice(0, 60)); console.log('辞典に無い', only.length, only.slice(0, 30)); console.log('公開データに無い', rev.length, rev.slice(0, 60));
const miss = T.filter(t => !out[t.id]).map(t => t.ja); console.log('どちらの一覧にも無い', miss.length, miss.slice(0, 40).join('、'));
if (process.argv[3] === 'write') { fs.writeFileSync('src/title_change.json', '{\n' + Object.entries(out).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n'); fs.writeFileSync(W + '/lsbt.json', JSON.stringify(L)); }
