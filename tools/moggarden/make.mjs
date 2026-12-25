// モグガーデンのモンスター飼育84種 → src/mogmon.json（手で回す・2026-12-25・Addness fc1958b6）
// 使い方：node tools/moggarden/make.mjs <作業フォルダ>
// 作業フォルダに置く物：ffo_index.json（用語辞典の索引）・mg/記事番号.html（用語辞典「モンスター飼育(ランク1〜7)」「チャチャルンの応援:◯◯」。1秒に1回で読む）・wk.json（FFXIclopedia「Monster Rearing/◯◯」の本文。{題: 本文}）
// 値は用語辞典、照らす相手は FFXIclopedia。食い違いは全部画面に出す
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs'; import { tables } from '../nmlist/table.mjs';
const W = process.argv[2], I = JSON.parse(fs.readFileSync(W + '/ffo_index.json')), K = JSON.parse(fs.readFileSync(W + '/wk.json')), items = readLua('data/items.lua'), KI = readLua('data/key_items.lua');
const page = k => { const f = `${W}/mg/${I[k]}.html`; return I[k] && fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; };
const cl = c => (c || []).filter(s => !/^注釈|という報告|^☆から|^時間経過のみ|^2015年/.test(s)).join('').replace(/注釈\d+|\/.*?は低い。\//g, '').replace(/\s/g, '');
const jaId = new Map(), enId = new Map(); for (const [id, x] of items) { if (x.ja && !jaId.has(x.ja)) jaId.set(x.ja, id); for (const e of [x.en, x.enl]) if (e && !enId.has(e.toLowerCase())) enId.set(e.toLowerCase(), id); }
const nf = s => s.normalize('NFKC'), jaN = new Map([...jaId].map(([k, v]) => [nf(k), v])), miss = new Set(), id = n => { const i = jaN.get(nf(n)); if (i == null) miss.add(n); return i; };
const M = new Map(), CAT = ['根菜系', '種・果物系', '草系', '液体系', '水産物系', '肉系', 'クリスタル系'];
for (let r = 1; r <= 7; r++) for (const t of tables(page(`モンスター飼育(ランク${r})`))) {
  const h = (t.rows[0] || []).flat().join();
  if (/なでる/.test(h)) for (const x of t.rows.slice(1)) M.set(cl(x[1]), { rank: r, fam: cl(x[0]), ja: cl(x[1]), touch: x.slice(2, 7).map(cl), from: [], like: {} });
}
for (let r = 1; r <= 7; r++) for (const t of tables(page(`モンスター飼育(ランク${r})`))) {
  const h = (t.rows[0] || []).flat().join();
  if (/1回目/.test(h)) for (const x of t.rows.slice(2)) { const c = x.map(cl); let p = c[1]; for (let i = 3; i < c.length; i += 5) { if (!c[i]) { continue; } const m = M.get(c[i]); if (!m) { console.log('育て方の名前が無い', r, c[i]); continue; } const st = (/[★☆・]+/.exec(c[i + 1 + 1]) || [''])[0], f = { p, food: /^[×-]?$/.test(c[i + 1]) ? 0 : id(c[i + 1]), st, d: +(/約(\d+)日/.exec(c[i + 3]) || [])[1] || 0 }; if (!m.from.some(y => y.p === p)) m.from.push(f); p = c[i]; } }
  if (/餌＼モンスター/.test(h)) { const nm = t.rows[1].map(cl); for (const x of t.rows.slice(2)) if (CAT.includes(cl(x[0]))) nm.forEach((n, i) => { if (i && M.has(n)) M.get(n).like[cl(x[0])] = cl(x[i]); else if (i) console.log('好みの名前が無い', r, n); }); }
  if (/採取/.test(h) && /命を絶つ/.test(h)) for (const x of t.rows.slice(1)) { const m = M.get(cl(x[1])); if (!m) { console.log('採取の名前が無い', cl(x[1])); continue; } const L = c => [...new Set((c || []).filter(s => !/^注釈|低い/.test(s)).join('、').replace(/注釈\d+/g, '').split(/[、,]/).map(s => s.trim()).filter(Boolean).map(id).filter(v => v != null))]; m.loot = L(x[2]); m.kill = L(x[3]); }
}
// 応援
const strip = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/(p|div|li|tr)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
const EN = { 'G. Fol. Treant': 'Green Foliage Treant', 'R. Fol. Treant': 'Red Foliage Treant' }, W2 = new Map(Object.entries(K).map(([k, v]) => [k.replace('Monster Rearing/', '').toLowerCase(), v]));
let ok = { p: 0, food: 0, touch: 0, cheer: 0 }, ng = [];
for (const m of M.values()) {
  const ki = [...KI].find(([, x]) => x.ja === 'チャチャルンの応援：' + m.ja); if (!ki) { console.log('だいじなものが無い', m.ja); continue; }
  m.ki = ki[0]; const e0 = ki[1].en.replace('Cheer: ', ''); m.en = EN[e0] || e0;
  const l = strip(page('チャチャルンの応援:' + m.ja)), a = l.findIndex(s => /^応援効果/.test(s)), b = l.findIndex((s, i) => i > a && /に対応した/.test(s));
  m.cheer = a < 0 ? [] : l.slice(a + 1, b < 0 ? a + 8 : b).map(s => s.replace(/^・/, '').replace(/注釈\s*\d+/g, '')).filter(Boolean); if (!m.cheer.length) console.log('応援の効果が読めない', m.ja);
  const w = W2.get(m.en.toLowerCase()); if (!w) { ng.push([m.ja, 'ウィキに無い ' + m.en]); continue; }
  const g = k => ((new RegExp('\\| *' + k + ' *=([\\s\\S]*?)(?=\\n\\||\\n\\}\\})').exec(w) || [])[1] || '').trim(), it = s => { const q = s.toLowerCase().replace(/\[\[|\]\]/g, '').replace(/\|.*/, ''), v = enId.get(q); if (v != null || !q) return v; const e = [...enId].find(([k]) => k.endsWith(' ' + q) || k.replace('grt. ', 'great ') === q); return e && e[1]; };
  const T = { Pet: 0, Poke: 1, Hit: 2, Slap: 2, Yell: 3, Shout: 3, Scold: 4, Angry: 4, 'Get angry': 4 }, wt = g('interactions').split(/<br ?\/?>|,/).map(s => s.replace(/\[|\]/g, '').trim()).filter(Boolean);
  const wf = [g('from item'), g('from item 2nd')].filter(Boolean).map(it), wp = g('from').toLowerCase();
  const names = m.from.map(f => ([...KI.values()].find(x => x.ja === 'チャチャルンの応援：' + f.p) || {}).en?.replace('Cheer: ', '').toLowerCase());
  if (!m.from.length ? !wp : names.some(n => wp.includes(n) || (EN[n] || '').toLowerCase() === wp)) ok.p++; else ng.push([m.ja, '前の姿', m.from.map(f => f.p).join(), g('from')]);
  if (m.from.every(f => !f.food ? !wf.filter(x => x != null).length : wf.includes(f.food))) ok.food++; else ng.push([m.ja, '餌', m.from.map(f => (items.get(f.food) || {}).ja || 'なし').join(), g('from item') + '/' + g('from item 2nd')]);
  const best = m.touch.map((v, i) => (v === '◎' ? i : -1)).filter(i => i >= 0), wn = wt.map(s => T[s] ?? s); if (best.every(i => wn.includes(i)) && (best.length || wn.length < 5)) ok.touch++; else ng.push([m.ja, '触り方', m.touch.join(''), g('interactions')]);
  const num = s => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number).sort((a, b) => a - b).join(), cw = g('cheer effects').replace(/<div[^>]*>/g, '').replace(/&nbsp;/g, ''), uniq = s => [...new Set(num(s).split(','))].join(); if (uniq(m.cheer.filter(s => !/^※/.test(s)).join(' ').replace(/×110%/g, '10')) === uniq(cw.replace(/Average Item Level over 100 only/, ''))) ok.cheer++; else ng.push([m.ja, '応援', m.cheer.join('／'), cw.replace(/\s+/g, ' ')]);
  const s = it(g('moogle shop')); if (g('moogle shop')) { if (s == null) ng.push([m.ja, '売る品が引けない', g('moogle shop')]); else m.shop = s; }
  const wl = [...g('collect').matchAll(/\{\{IIn\|([^}|]+)/g)].map(x => it(x[1])).filter(x => x != null); m.both = m.loot.filter(x => wl.includes(x)).length; m.wl = wl.length;
}
console.log(M.size, '種　一致：前の姿', ok.p, '餌', ok.food, '触り方', ok.touch, '応援の数字', ok.cheer, '採れる品', [...M.values()].reduce((s, m) => s + (m.both || 0), 0), '/', [...M.values()].reduce((s, m) => s + m.loot.length, 0));
for (const x of ng) console.log('食い違い', x.join(' | ').slice(0, 330)); if (miss.size) console.log('品名が引けない', [...miss].join('、'));
for (const m of M.values()) { delete m.both; delete m.wl; }
fs.writeFileSync('src/mogmon.json', '[\n' + [...M.values()].map(m => JSON.stringify(m)).join(',\n') + '\n]\n');
