// 合成レシピ：FFXIclopedia（CC BY-SA 3.0）の各アイテムのページの「Synthesis Recipes」の欄の {{Synthesis Recipe ...}} → src/wiki_synth.json
// LandSandBoat（data/synth.json）に無いレシピを足すため（src/wikisynth.mjs が読む）。手で回す（毎日の組み立てでは回さない）。
// 使い方：node tools/wikisynth/make.mjs            … ウィキから取り直す（Template:Synthesis_Recipe を使う全ページ・約9千ページ）
//        node tools/wikisynth/make.mjs <取った物.json> … 前に取ったページ（{題名: 本文}）から作り直す。ファイルがまだ無ければ、取った物をそこに控える
// 「Desynthesis Recipes」（合成分解）の欄は desynth に入れる（2026-12-25〜。元データに無い品だけ src/synthx.mjs が※付きで足す）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readLua } from '../../src/lua.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const items = readLua(path.join(ROOT, 'data', 'items.lua'));
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const API = 'https://ffxiclopedia.fandom.com/api.php?format=json&formatversion=2&action=query';
const wait = ms => new Promise(r => setTimeout(r, ms));

let pages;
if (process.argv[2] && fs.existsSync(process.argv[2])) pages = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
else {
  const titles = []; let cont = '';
  for (;;) { const j = await fetch(`${API}&list=embeddedin&eititle=Template:Synthesis_Recipe&einamespace=0&eilimit=500${cont}`, { headers: H }).then(r => r.json()); titles.push(...j.query.embeddedin.map(x => x.title)); if (!j.continue) break; cont = '&eicontinue=' + encodeURIComponent(j.continue.eicontinue); await wait(300); }
  pages = {};
  for (let i = 0; i < titles.length; i += 50) {
    let c = {};
    for (;;) {
      const j = await fetch(`${API}&prop=revisions&rvprop=content&rvslots=main&titles=` + encodeURIComponent(titles.slice(i, i + 50).join('|')) + Object.entries(c).map(([k, v]) => '&' + k + '=' + encodeURIComponent(v)).join(''), { headers: H }).then(r => r.json());
      for (const p of j.query.pages || []) if (p.revisions) pages[p.title] = p.revisions[0].slots.main.content;
      if (!j.continue) break; c = j.continue; await wait(250);
    }
    await wait(250);
  }
}

if (process.argv[2] && !fs.existsSync(process.argv[2])) fs.writeFileSync(process.argv[2], JSON.stringify(pages));
const low = s => String(s || '').trim().toLowerCase();
// 英語名（略した物）・長い名前（「bag of San d'Orian flour」）・数え方を外した長い名前（「San d'Orian flour」）で引く
const bare = s => s.replace(/^(?:a |an )?(?:[a-z]+ ){0,2}of (?=[a-z])/, '');
const byName = new Map(); for (const it of items.values()) for (const k of [it.en, it.enl, it.enl && bare(low(it.enl))]) if (k && it.category !== 'Gil' && !byName.has(low(k))) byName.set(low(k), it.id);
const idOf = n => { const k = low(String(n).replace(/\[\[|\]\]/g, '').replace(/\|.*$/, '').replace(/&#0?39;/g, "'")); return byName.get(k) || byName.get(k.replace(/^the /, '')) || 0; };
const CRAFT_JA = { woodworking: '木工', smithing: '鍛冶', goldsmithing: '彫金', clothcraft: '裁縫', leathercraft: '革細工', bonecraft: '骨細工', alchemy: '錬金術', cooking: '調理' };
const CRYSTAL = { fire: 4096, ice: 4097, wind: 4098, earth: 4099, lightning: 4100, water: 4101, light: 4102, dark: 4103 };

const out = [], de = [], miss = new Map(); let tpl = 0, deBad = 0;
for (const [title, text] of Object.entries(pages)) {
  // 「==Synthesis Recipes==」の欄だけ（次の == 見出しまで）
  const secs = text.split(/^==([^=\n].*?)==\s*$/m);
  for (let s = 1; s < secs.length; s += 2) {
    // 合成分解：品1つ → NQ・HQ1〜3。数・品とも、書いていない段は前の段と同じ（ウィキのひな形 Template:Synthesis Recipe と同じ決まり。2026-12-26に直した）
    if (/desynthesis recipe/i.test(secs[s])) for (const m of secs[s + 1].matchAll(/\{\{\s*Synthesis Recipe\s*\n([\s\S]*?)(?:\n\}\}|(?<=\d)\}\}(?=\s*\n))/g)) {
      const f = {}; for (const l of m[1].split('\n')) { const x = /^\s*\|\s*([^=]+?)\s*=\s*(.*?)\s*$/.exec(l); if (x) f[low(x[1])] = x[2]; }
      if (low(f.craft) === 'synergy' || !f.result) continue;
      const skills = {}; for (const [c, v] of [[f.craft, f.cap], [f.subcraft, f['subcraft cap']], [f['subcraft 2'], f['subcraft 2 cap']], [f['subcraft 3'], f['subcraft 3 cap']]]) { const ja = CRAFT_JA[low(c)], n = parseInt((/\d+/.exec(String(v || '')) || [])[0], 10); if (ja) skills[ja] = n || 255; }
      const src = f.ingredient && !/^this$|pagename/i.test(f.ingredient) ? idOf(f.ingredient) : idOf(title), crystal = CRYSTAL[low(f.crystal).replace(/ crystal$/, '')] || 0, K = ['', 'hq ', 'hq 2 ', 'hq 3 '];
      let p = 0, y = 1, bad = !src || !crystal || !Object.keys(skills).length || f['ingredient 2']; const ids = [], q = [];
      for (const k of K) { const t = f[k + 'result'], n = parseInt(f[k + 'yield'] || '0', 10) || 0; if (t) { const id = idOf(t); if (!id) bad = true; p = id; } if (n) y = n; ids.push(p); q.push(y); }
      if (bad) { deBad++; continue; }
      const r = { skills, crystal, ings: [[src, 1]], result: ids[0], hq: ids.slice(1), q }, j = JSON.stringify(r); if (!de.some(x => JSON.stringify(x) === j)) de.push(r);
    }
    if (!/synthesis recipe/i.test(secs[s]) || /desynth/i.test(secs[s])) continue;
    for (const m of secs[s + 1].matchAll(/\{\{\s*Synthesis Recipe\s*\n([\s\S]*?)\n\}\}/g)) {
      tpl++;
      const f = {}; for (const l of m[1].split('\n')) { const x = /^\s*\|\s*([^=]+?)\s*=\s*(.*?)\s*$/.exec(l); if (x) f[low(x[1])] = x[2]; }
      const skills = {};
      for (const [c, v] of [[f.craft, f.cap], [f.subcraft, f['subcraft cap']], [f['subcraft 2'], f['subcraft 2 cap']], [f['subcraft 3'], f['subcraft 3 cap']]]) { const ja = CRAFT_JA[low(c)]; const n = parseInt((/\d+/.exec(String(v || '')) || [])[0], 10); if (ja) skills[ja] = n || 0; } // 「114 - 119」などは低い方。スキルの分からない物は 0（表示は「?」）
      const result = idOf(!f.result || /^this$|pagename/i.test(f.result) ? title : f.result), crystal = CRYSTAL[low(f.crystal).replace(/ crystal$/, '')] || idOf(String(f.crystal || '').replace(/ crystal$/i, '') + ' crystal') || 0; // パイアクリスタルなど（HQのクリスタル）も
      const ings = new Map(); let bad = '';
      for (let i = 1; i <= 12; i++) { const k = i === 1 ? 'ingredient' : 'ingredient ' + i; if (!f[k]) continue; const id = idOf(f[k]); if (!id) { bad = f[k]; break; } const q = parseInt(f[k + ' quantity'] || '1', 10) || 1; ings.set(id, (ings.get(id) || 0) + q); }
      const hq = [1, 2, 3].map(i => f[(i === 1 ? 'hq' : 'hq ' + i) + ' result'] ? idOf(f[(i === 1 ? 'hq' : 'hq ' + i) + ' result']) : 0);
      if (!result) bad = bad || 'result:' + (f.result || title);
      if (low(f.craft) === 'synergy') continue; // 錬成は別（data/synergy.json）
      if (bad || !crystal || !Object.keys(skills).length || !ings.size) { const k = bad || (!crystal ? 'crystal:' + f.crystal : !ings.size ? 'no ingredients' : 'craft:' + f.craft); miss.set(k, (miss.get(k) || 0) + 1); continue; }
      // 合成キット・セット（中身の素材を書いたページ）と、自分を素材にするスキル不明の物（指輪の名入れなど）は合成のレシピではないので除く
      if (/\b(set|kit) \d+$/i.test((items.get(result) || {}).en || '') || (ings.has(result) && !Object.values(skills).some(Boolean))) continue;
      // hqy＝HQ1〜3の数（0 は「書いていない」）、tool＝要るだいじなもの（合成の特殊技法）の英語名
      const hqy = [1, 2, 3].map(i => parseInt(f[(i === 1 ? 'hq' : 'hq ' + i) + ' yield'] || '0', 10) || 0), tool = low(f['crafting tool']).replace(/\[\[|\]\]/g, '');
      out.push({ skills, crystal, ings: [...ings], result, hq, yield: parseInt(f.yield || '1', 10) || 1, ...(hqy.some(Boolean) ? { hqy } : {}), ...(tool ? { tool } : {}) });
    }
  }
}
fs.writeFileSync(path.join(ROOT, 'src', 'wiki_synth.json'), JSON.stringify({ source: 'https://ffxiclopedia.fandom.com/ (各アイテムのページの Synthesis Recipes)', license: 'CC BY-SA 3.0', fetched: new Date().toISOString().slice(0, 10), recipes: out, desynth: de }));
console.log('合成分解', de.length, '読めない', deBad);
console.log('ページ', Object.keys(pages).length, '合成の型', tpl, '読めた', out.length, '読めない', [...miss.values()].reduce((a, b) => a + b, 0));
console.log([...miss].sort((a, b) => b[1] - a[1]).slice(0, 15));
