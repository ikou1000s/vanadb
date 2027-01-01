// 合成レシピ：LandSandBoat（data/synth.json）に、LSB に無いレシピを外のウィキ（src/wiki_synth.json・FFXIclopedia・CC BY-SA 3.0）から足した一覧
// 同じレシピ（できる物と素材の組み合わせが同じ）が LSB にあれば LSB の方を使う。足した物は wiki: true（表示側で※と出典）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';

const key = r => r.result + '|' + r.ings.map(([i, n]) => i + 'x' + n).sort().join('-');
// 付けた後の番号 → 品の番号
export function attachTwin(items) {
  const g = new Map(), m = new Map(); if (!items) return m;
  for (const it of items.values()) if (it.category === 'General' && it.ja) { const k = it.ja + '|' + String(it.enl || it.en).toLowerCase(); g.set(k, g.has(k) ? 0 : it.id); }
  for (const it of items.values()) if (it.category === 'Automaton' && it.ja) { const id = g.get(it.ja + '|' + String(it.enl || it.en).toLowerCase()); if (id) m.set(it.id, id); }
  return m;
}
let cache = null;
export function loadSynth(DATA, items) {
  if (cache) return cache;
  const f = path.join(DATA, 'synth.json');
  const lsb = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
  const wf = path.join(path.dirname(DATA), 'src', 'wiki_synth.json');
  const wiki = fs.existsSync(wf) ? (JSON.parse(fs.readFileSync(wf, 'utf8')).recipes || []) : [];
  // オートマトンのアタッチメントは、持ち歩く品（General）と付けた後（Automaton）が同じ名前で番号が2つある。ウィキの分は付けた後の番号で引かれ、同じレシピが2件ずつ並んでいた（2026-12-27）。品の番号にそろえる
  const twin = attachTwin(items), tw = i => twin.get(i) || i;
  for (const r of wiki) { r.result = tw(r.result); r.hq = r.hq.map(tw); r.ings = r.ings.map(([i, n]) => [tw(i), n]); }
  // 要る特殊技法（だいじなもの）の英語名 → 番号。ウィキのつづり違いもつなぐ
  const ki = new Map(); for (const k of readLua(path.join(DATA, 'key_items.lua')).values()) if (k.en) ki.set(k.en.toLowerCase(), k.id);
  const TYPO = { 'bolt maker': 'boltmaker', iatochemistry: 'iatrochemistry', tritruration: 'trituration' }, kiOf = t => (t ? ki.get(TYPO[t] || t) || 0 : 0);
  // できる数を2つの資料で見比べる。HQの方が少ないなど、元データが明らかにおかしい物はウィキの数にし、食い違う物は alt（ウィキの数）を残してページに書く（2026-12-25）
  const wby = new Map(); for (const r of wiki) if (!wby.has(key(r))) wby.set(key(r), r);
  const fill = w => { let p = w.yield; return [p, ...(w.hqy || [0, 0, 0]).map(x => (p = x || p))]; };
  for (const r of lsb) { const w = wby.get(key(r)), q = r.q; if (!w || !q) continue; const f = fill(w), same = r.hq.every(h => h === r.result), bad = q.some(x => !(x > 0 && x < 100)) || (same && q.slice(1).some(x => x < q[0])); if (bad) { r.q = f; continue; } const g = [w.yield, ...(w.hqy || [0, 0, 0])]; if (g.some((x, i) => x && x !== q[i])) r.alt = f; }
  const have = new Set(lsb.map(key));
  const add = [];
  for (const r of wiki) {
    if (r.result === 6468 && !r.ings.some(([i]) => i === 1652)) continue; // 特上スシ：2015年12月にライスビネガーが増える前の古いレシピ（公式の告知 49424・2027-01-01）
    const k = key(r); if (have.has(k)) continue; have.add(k);
    if (items && (!items.get(r.result) || r.ings.some(([i]) => !items.get(i)))) continue;
    add.push({ skills: r.skills, crystal: r.crystal, ings: r.ings, result: r.result, hq: r.hq, q: r.hqy ? fill(r) : [r.yield || 1, null, null, null], ...(kiOf(r.tool) ? { ki: kiOf(r.tool) } : {}), wiki: true });
  }
  // 元データの中で、素材とできる物が同じ2件（ナーガン）は、スキルの分からない（255）数が少ない方だけ残す（2026-12-27）
  const unk = r => Object.values(r.skills).filter(v => v >= 200).length, ck = r => key(r) + '|' + r.crystal, best = new Map();
  for (const r of lsb) { const o = best.get(ck(r)); if (!o || unk(r) < unk(o)) best.set(ck(r), r); }
  cache = { synth: [...best.values(), ...add], stats: { lsb: lsb.length, wiki: wiki.length, added: add.length } };
  return cache;
}

export const SYNTH_WIKI_NOTE = '※の付いたレシピは、元データに無いため外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の各アイテムのページから足した物です（主にスキル100を超える物・アドゥリン以後の素材）。スキルは目安です。';
