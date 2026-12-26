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
