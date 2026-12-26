// AFの「+2」「+3」の素材の表（src/reforge.mjs）を、FFXIclopedia の各装備のページ（src/obtain.json）と突き合わせる：node tools/omen/check.mjs
// カードの枚数は、ウィキが2025年5月より前の数のままの物を「古い」と数える。素材の食い違いは1件ずつ出す
import fs from 'node:fs';
import { pieces, JOB, NMMAT, MAT3, C2, C3, SLOT } from '../../src/reforge.mjs';
const items = new Map(), en = new Map();
for (const m of fs.readFileSync('data/items.lua', 'utf8').matchAll(/\[(\d+)\] = \{id=\d+,en="((?:[^"\\]|\\.)*)",ja="([^"]*)"([^\n]*)/g)) { const enl = (/enl="((?:[^"\\]|\\.)*)"/.exec(m[4]) || [])[1] || '', it = { ja: m[3], slots: (/slots=(\d+)/.exec(m[4]) || [])[1], jobs: (/jobs=(\d+)/.exec(m[4]) || [])[1] }; items.set(+m[1], it); for (const k of [m[2], enl]) if (k) en.set(k.toLowerCase().replace(/[^a-z0-9]/g, ''), m[3]); }
const NICK = { joyousgreensmoss: 'ジョイアスの苔', syntheticfaulpieleather: 'フォルピの合成皮', cyancoral: 'シアンスキン', cypresslumber: 'ヒノキ材' };
const O = JSON.parse(fs.readFileSync('src/obtain.json', 'utf8')), P = pieces(items), J = '無戦モ白黒赤シナ暗獣詩狩侍忍竜召青コか踊学風剣';
const OLD = { 2: [8, 10, 7, 9, 6], 3: [40, 50, 35, 45, 30] }; let ok = 0, none = 0, old = 0, now = 0, bad = 0, badN = 0;
for (const [i, q] of P) { if (q.kind !== 'af') continue; const p = { ...q, job: J[q.job] }; const s = JSON.stringify(O[i] || ''); if (!/Paragon/.test(s)) { none++; continue; }
  const [, m2, k3] = JOB[p.job] || (() => { throw new Error('ジョブ ' + p.job); })(), want = p.st === 2 ? [m2, NMMAT[p.slot][0]] : [k3, ...MAT3[p.slot].map(x => x[0])];
  const got = [...s.matchAll(/\[\[([^\]|]*)/g)].map(m => m[1].replace(/\\/g, '')).filter(x => !/Paragon|Coelestrox|Escha Beads|Reforged|Reisenjima/i.test(x)).map(x => { const k = x.toLowerCase().replace(/[^a-z0-9]/g, ''); return NICK[k] || en.get(k) || x; }).filter(x => !/\+[123]$|改$|^真|^極/.test(x));
  const lack = want.filter(w => !got.includes(w)); if (lack.length) { bad++; console.log('食い違い', i, items.get(i).ja, p.job, SLOT[p.slot], '表', want.join('・'), '／ウィキ', got.join('・')); } else ok++;
  const n = +(/Paragon[^\]]*\]\]\)? ?x ?(\d+)/.exec(s) || [])[1]; if (n === (p.st === 2 ? C2 : C3)[p.slot]) now++; else if (n === OLD[p.st][p.slot]) old++; else { badN++; console.log('枚数', i, items.get(i).ja, n); } }
console.log({ 素材が一致: ok, 食い違い: bad, ウィキに素材が無い: none, 枚数が今の数: now, 枚数が古い: old, 枚数がどちらでもない: badN });
// レリック：破片2個・ジョブの素材・部位の素材・個数を、同じようにウィキと照らす。食い違い5件は、ウィキの書き間違い（獣の略し方2件・竜の両足が両脚の写し2件・青の両手の素材1件。同じジョブのほかの4部位はこちらの表と同じ）
import { REL, jk1 } from '../../src/reforge.mjs';
{ const c = { 一致: 0, 食い違い: 0, ウィキに素材が無い: 0, 個数が今の数: 0, 個数が古い: 0, 個数がどちらでもない: 0 };
  for (const [i, q] of P) { if (q.kind !== 'relic') continue; const s = (O[i] || []).flatMap(x => x[1]).join('\n'), j = J[q.job], r = REL[q.slot]; if (!/shard: /.test(s)) { c.ウィキに素材が無い++; continue; }
    const want = q.st === 2 ? [[r[0] + '：' + jk1(j), 2, 2], [JOB[j][1], 1, 1], [r[2], 1, 3]] : [[r[0] + '：' + jk1(j), 2, 3], [r[1] + '：' + jk1(j), 2, 3], [r[3], 2, 3]];
    const got = new Map([...s.matchAll(/\[\[([^\]|]*)(?:\|[^\]]*)?\]\](?:\s*x ?(\d+))?/g)].map(m => { const k = m[1].toLowerCase().replace(/[^a-z0-9]/g, ''); return [NICK[k] || en.get(k) || m[1], +m[2] || 1]; }));
    const lack = want.filter(w => !got.has(w[0])); if (lack.length) { c.食い違い++; console.log('レリックの食い違い', i, items.get(i).ja, '表', lack.map(w => w[0]).join('・'), '／ウィキ', [...got.keys()].join('・')); continue; } c.一致++;
    if (want.every(w => got.get(w[0]) === w[1])) c.個数が今の数++; else if (want.every(w => [w[1], w[2]].includes(got.get(w[0])))) c.個数が古い++; else { c.個数がどちらでもない++; console.log('レリックの個数', i, items.get(i).ja, want.map(w => w[0] + got.get(w[0])).join('・')); } }
  console.log('レリック', c); }
