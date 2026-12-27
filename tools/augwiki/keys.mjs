// 鍵の箱・NMなどで、はじめからオーグメントが付いて出る古い装備を src/augkeys.json にする（ウィキの「Potential Augments (max)」の表。CC BY-SA 3.0）
// 使い方：node tools/augwiki/keys.mjs <fetch.mjs の出力（ウィキの本文）.json>
// 性能名は src/augwiki.mjs で日本語にする。読めない行・日本語の名前が無い性能がある品は、その行だけ省いて m（省いた数）に残す。表が空の品は値なし（ページに「未確認」と出る）
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
import { statJa, unknown } from '../../src/augwiki.mjs';
const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), items = readLua('data/items.lua'), ki = new Map([...readLua('data/key_items.lua').values()].map(x => [(x.en || '').toLowerCase(), x.ja]));
const A = { strength: 'str', dexterity: 'dex', vitality: 'vit', agility: 'agi', intelligence: 'int', mind: 'mnd', charisma: 'chr', defense: 'def', 'magic attack bonus': 'mab', 'magic atk. bonus': 'mab', 'magic defense bonus': 'mdb', 'magic def. bonus': 'mdb', hhp: 'HP recovered while healing', hmp: 'MP recovered while healing', 'hp recovered while healing': 'HP recovered while healing', damage: 'dmg', 'crit. hit rate': 'Critical hit rate', 'critical hit rate': 'Critical hit rate', 'spell interruption rate down': 'Spell interruption rate down', 'spell interruption rate': 'Spell interruption rate down', 'physical damage taken': 'Physical damage taken', 'song spellcasting time': 'song spellcasting time', 'magical accuracy': 'Magic Accuracy', 'magic defense': 'mdb', 'breath dmg. taken': 'Breath damage taken', 'phys. dmg. taken': 'Physical damage taken', 'magic dmg. taken': 'Magic damage taken', 'crit. hit damage': 'Critical hit damage', 'weapon base damage': 'dmg', thunder: 'res:lightning', 'lightning resist': 'res:lightning', 'light resistance': 'res:light', 'enemy crit. hit rate': 'Enemy critical hit rate', 'resist petrified': 'Resist Petrify' };
const ZONE = { Vunkerl: 'ブンカール', Attohwa: 'アットワ', Konschtat: 'コンシュタット', Tahrongi: 'タロンギ', 'La Theine': 'ラテーヌ', Grauberg: 'グロウベルグ', Uleguerand: 'ウルガラン' };
for (const e of ['fire', 'ice', 'wind', 'earth', 'lightning', 'water', 'light', 'dark']) A[e] = 'res:' + e;
const plain = s => s.replace(/\{\{color\|[^{}]*\|([^{}|]*)\}\}/gi, '$1').replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '').replace(/\{\{resist\|(\w+)\|([^{}|]*)\}\}/gi, ' $1 $2 ').replace(/\{\{resist\|(\w+)\}\}/gi, ' $1 ').replace(/\{\{stat\|([^{}]*)\}\}/gi, (m, p) => ' ' + p.split('|').map(x => x.trim()).filter(x => x !== '""').join(' ') + ' ').replace(/\{\{KeyItem\}\}/gi, '').replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/<[^>]*>/g, '').replace(/'''?|["“”]/g, '').replace(/\s+/g, ' ').trim();
const clean = c => c.replace(/<\/?(span|font)[^>]*>/gi, '').replace(/\s+to\s+(?=[+-]?\d)/g, '~').replace(/(\{\{resist\|\w+\|[^{}|]*)\}\}\s*~\s*([+-]?\d+)/gi, '$1~$2}}').replace(/\+\s*~/g, '+').replace(/([+-])\s+(?=\d)/g, '$1').replace(/Enha\.\s*mag\. skill/gi, 'Enhancing Magic Skill').replace(/Spell Interruption Rate(\]\])?\s*-(\d+)%?(~-?\d+)?%/gi, 'Spell Interruption Rate Down$1 $2%').replace(/((?:\[\[)?Pet(?:\]\])?:\s*\[\[Accuracy\]\]) and\s+\[\[Pet\]\]:\s*(\[\[Ranged Accuracy\]\])\s*([+\-~\d]+)/gi, '$1 $3 $2 $3'); // 書き方の揺れ
const QN = { 16252: 'クエスト「邁進！滑落！千人落しの崖！！」', 13950: 'クエスト「天晶堂での取引II」' }, COL = { 'All-Rounder': 'オールラウンダー', Walloper: 'ウォロッパー', Barrager: 'バラージャー', Spellslinger: 'スペルスリンガー' }; // 表に見出しが無い品・列に分かれた表（モブリンセスト）の見出し
const one = raw => { // 1行 → [[対象, 性能, 値]…]。「+1~3」は大きい方
  let s = plain(clean(raw)), who = ''; const o = [];
  while (s) {
    let m = /^pet\s*:?\s*/i.exec(s); if (m) { who = 'pet'; s = s.slice(m[0].length); continue; }
    m = /^([A-Za-z][A-Za-z.' ]*?)\s*:?\s*([+-]?)\s*(\d+)(%?)(?:\s*[~-]\s*([+-]?)(\d+)(%?))?\s*(?=[A-Za-z,&/]|$)/.exec(s); if (!m) return null;
    const n = m[1].trim().toLowerCase(), v = (m[5] || m[2] || '+') + (m[6] ? (m[5] && m[2] && m[5] !== m[2] ? +m[6] : Math.max(+m[3], +m[6])) : m[3]) + (m[4] || m[7] || ''); o.push([who, A[n] || m[1].trim(), v]); s = s.slice(m[0].length).replace(/^[,&/]\s*/, '');
  }
  return o.length ? o : null;
};
const out = {}, bad = new Map(); let none = 0;
for (const [t, x] of Object.entries(D)) {
  const ms = [...x.text.matchAll(/^!.*Potential Augments[^\n]*\n([\s\S]*?)\|\}(?!\})/gim)]; if (!ms.length || !x.ids.length) continue; const g = []; let miss = 0;
  const rows = ms.flatMap(m => { const cols = /^!.*Spellslinger.*$/m.exec(m[1]); if (!cols) return m[1].split(/(?:^|\n)\|-[^\n]*\n?/); const n = Object.values(COL); return m[1].slice(cols.index + cols[0].length).replace(/\n\|-[^\n]*/g, '').split(/\n\|/).slice(1).map((c, i) => '| ' + n[i] + '\n' + c); });
  for (const b of rows) {
    let ls = b.split('\n'), st = ls.filter(l => /^\*/.test(l.trim())), br = 0;
    if (!st.length) { // 箇条書きでなく <br> や ; で並べた表（2026-12-27。それまで「表が空」と数えていた）
      const c = b.trim().split(/\n(?=\|)|\|\|/), t = clean(c[c.length - 1].replace(/^\|\s*(align="[^"]*"\s*\|)?/, '')); st = t.replace(/\n(?!\s*$)/g, ' ').split(/<br\s*\/?>|;/).map(z => '*' + z.trim()).filter(z => /\d/.test(z)); if (!st.length) continue; br = 1; ls = [c.length > 1 ? c[0] : '| ' + (QN[x.ids[0]] || ''), ...st];
    }
    const head = ls.slice(0, ls.findIndex(l => /^\*/.test(l.trim()))).map(l => plain(l.replace(/^\|\s*(align="[^"]*"\s*\|)?/, '').replace(/<br.*$/, ''))).filter(Boolean)[0] || '', ja = ki.get(head.toLowerCase()), l = [];
    for (const s of st) { const r = one(s.trim().replace(/^\*+\s*/, '')); const before = unknown.size; const j = r && r.map((y, i) => statJa(i && r[i - 1][0] === y[0] ? ['', ...y.slice(1)] : y)).join(' '); if (!r || unknown.size > before || /[a-z]{3}/i.test(j.replace(/HP|MP|TP|STR|DEX|VIT|AGI|INT|MND|CHR/g, ''))) { miss++; bad.set(plain(s), (bad.get(plain(s)) || 0) + 1); } else l.push(j); }
    const nm = z => z.replace(/[+-]?\d+%?/g, ''), num = z => +/\d+/.exec(z)[0];
    if (l.length && br && !head && g.length) { const p = g[g.length - 1][1]; for (const z of l) { const i = p.findIndex(y => nm(y) === nm(z)); if (i < 0) p.push(z); else if (num(z) > num(p[i])) p[i] = z; } } // 出た例が1行ずつ並ぶ表は、性能ごとの最大にまとめる
    else if (l.length) g.push([ja ? `「${ja}」` : head.replace(/^Abyssea - (.+)$/, (a, z) => 'アビセア-' + (ZONE[z] || z)).replace('Gold Sturdy Pyxis', '金色のSturdy Pyxis'), l]);
  }
  g.forEach((y, i) => { if (y[0] && g.findIndex(z => z[0] === y[0]) < i) y[0] += '（Dominion Tacticianと交換）'; });
  for (const id of x.ids) if (g.length) out[id] = { g, ...(miss ? { m: miss } : {}) }; else { out[id] = {}; none++; }
}
fs.writeFileSync('src/augkeys.json', JSON.stringify(out) + '\n');
console.log('値あり', Object.values(out).filter(x => x.g).length, '／値なし', none, '／省いた行', [...bad.values()].reduce((a, b) => a + b, 0)); console.log([...bad].sort((a, b) => b[1] - a[1]).slice(0, 70).map(x => x[0] + '×' + x[1]).join(' ｜ ')); console.log('見出し', [...new Set(Object.values(out).filter(x => x.g).flatMap(x => x.g.map(y => y[0])))].join('・'));
