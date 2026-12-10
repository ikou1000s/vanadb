// 合成レシピ：LandSandBoat（data/synth.json）に、LSB に無いレシピを外のウィキ（src/wiki_synth.json・FFXIclopedia・CC BY-SA 3.0）から足した一覧
// 同じレシピ（できる物と素材の組み合わせが同じ）が LSB にあれば LSB の方を使う。足した物は wiki: true（表示側で※と出典）
import fs from 'node:fs';
import path from 'node:path';

const key = r => r.result + '|' + r.ings.map(([i, n]) => i + 'x' + n).sort().join('-');
let cache = null;
export function loadSynth(DATA, items) {
  if (cache) return cache;
  const f = path.join(DATA, 'synth.json');
  const lsb = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
  const wf = path.join(path.dirname(DATA), 'src', 'wiki_synth.json');
  const wiki = fs.existsSync(wf) ? (JSON.parse(fs.readFileSync(wf, 'utf8')).recipes || []) : [];
  const have = new Set(lsb.map(key));
  const add = [];
  for (const r of wiki) {
    const k = key(r); if (have.has(k)) continue; have.add(k);
    if (items && (!items.get(r.result) || r.ings.some(([i]) => !items.get(i)))) continue;
    add.push({ skills: r.skills, crystal: r.crystal, ings: r.ings, result: r.result, hq: r.hq, wiki: true });
  }
  cache = { synth: [...lsb, ...add], stats: { lsb: lsb.length, wiki: wiki.length, added: add.length } };
  return cache;
}

export const SYNTH_WIKI_NOTE = '※の付いたレシピは、元データ（LandSandBoat）に無いため外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の各アイテムのページから足した物です（主にスキル100を超える物・アドゥリン以後の素材）。スキルは目安です。';
