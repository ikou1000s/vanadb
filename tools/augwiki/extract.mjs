// 本文（fetch.mjs の出力）から、最大の値のオーグメントを抜き出して src/augwiki.json に置く（性能名は英語のまま。日本語は src/augwiki.mjs で付ける）
// 使い方：node tools/augwiki/extract.mjs <本文.json> [src/augwiki.json]
// 今はオデシー（Pilgrim Moogle・ランク30）の分だけ。1行ずつ残さず読めた装備だけを入れ、読めない字が残った装備は入れずに名前を出す
import fs from 'node:fs';
const [, , inF, outF = 'src/augwiki.json'] = process.argv;
const D = JSON.parse(fs.readFileSync(inF, 'utf8'));
export const section = s => {
  const l = s.split('\n'); const a = l.findIndex(x => /^==+\s*Augments?\s*==+\s*$/i.test(x)); if (a < 0) return null;
  const e = l.slice(a + 1).findIndex(x => /^==/.test(x)); return l.slice(a + 1, e < 0 ? undefined : a + 1 + e).join('\n');
};
const PET = /^(pet|avatar|automaton|wyvern|luopan)$/i;
// 1行 → [[対象, 性能, 値], …]。読めない字が残ったら null
export const line = raw => {
  const toks = [];
  let s = raw.replace(/^[*:#\s]+/, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  s = s.replace(/\{\{stat\|([^{}]*)\}\}(?:\s*:)?|'''\s*"?([^'"]+?)"?\s*'''\s*([+\-]\s*[\d.]+%?)/gi, (m, st, b, v) => {
    if (st === undefined) { toks.push([b.trim(), v.replace(/\s/g, '')]); return ''; }
    const p = st.split('|').filter(x => x !== '""').map(x => x.trim()); if (p.length > 2) return m;
    toks.push([p[0].replace(/^"([^"]+)"$/, '$1').replace(/:$/, ''), p[1] || '']); return '';
  });
  if (s.trim()) return null;
  const out = []; let who = '';
  for (const [n, v] of toks) { if (!v) { if (!PET.test(n)) return null; who = n.toLowerCase(); } else { if (!/^[+\-]?\d+(\.\d+)?%?$/.test(v)) return null; out.push([who, n, v]); } }
  return out.length ? out : null;
};
// ウィキの書き方が、ゲーム内の表記（FF11用語辞典のその装備の記事）と違う所だけ直す：[品番, ウィキの性能, 値, 直した性能, 値]
const FIX = [[22150, 'Attack', '+9', 'DMG', '+9'], [26218, 'Skillchain damage', '+5', 'Skillchain damage', '+5%']];
const out = {}, bad = [];
for (const [t, x] of Object.entries(D)) {
  const sec = section(x.text); if (!sec || !/\[\[Pilgrim Moogle\]\]/.test(sec)) continue;
  if (!/rank\s*\(?30\)?/i.test(sec)) { bad.push([t, 'ランク30の記載なし']); continue; }
  const body = sec.replace(/<section[^>]*>/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
  const paths = []; let cur = null, ng = '';
  for (const l of body) {
    if (/^This may be augmented by/.test(l) || /^\[\[(ja|Category):/i.test(l)) continue;
    const p = /^'''Path ([A-D]):?''':?$/.exec(l); if (p) { cur = [p[1], []]; paths.push(cur); continue; }
    const r = line(l); if (!r) { ng = l; break; }
    if (!cur) { cur = ['', []]; paths.push(cur); } cur[1].push(r);
  }
  const boss = /combat with \[\[([^\]|]+)/.exec(sec);
  if (ng || !paths.length || paths.some(p => !p[1].length)) { bad.push([t, ng || '値なし']); continue; }
  for (const id of x.ids) out[id] = { k: 'odyssey', boss: boss ? boss[1] : '', p: paths };
}
// ---- ノーグの Nolan（グレーリキッド・Type A〜D から1つ・ランク15）----
// 書き方が2つ（「*Path A: {{stat|…}}」と、表の「|A: |STR+10 ACC+20」）あるので、飾りを外して「名前＋数字」の並びにしてから読む
const SHORT = { atk: 'Attack', acc: 'Accuracy', ratk: 'Ranged Attack', racc: 'Ranged Accuracy', macc: 'Magic Accuracy', eva: 'Evasion', meva: 'Magic Evasion', da: 'Double Attack', ta: 'Triple Attack', stp: 'Store TP', pdt: 'Physical damage taken', mdt: 'Magic damage taken', dt: 'Damage taken', 'dmg taken': 'Damage taken', 'crit hit': 'Critical hit rate',
  'spell interruption': 'Spell interruption rate down', 'spell interruption rate': 'Spell interruption rate down', 'string skill': 'String Instrument skill', 'cure casting time': 'Cure spellcasting time' };
export const plain = raw => {
  let s = raw.replace(/<br\s*\/?>/gi, ' ').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  s = s.replace(/\{\{stat\|([^{}]*)\}\}/gi, (m, st) => ` ${st.split('|').map(x => x.trim()).filter(x => x !== '""').join(' ')} `).replace(/'''|"/g, '').replace(/\s+/g, ' ').trim();
  const out = []; let who = '', m;
  while (s) {
    if ((m = /^(pet|avatar|automaton|auto|wyvern)\b\s*:?\s*(?=[A-Za-z])/i.exec(s))) { who = m[1].toLowerCase().replace(/^auto$/, 'automaton'); s = s.slice(m[0].length); continue; }
    if (!(m = /^([A-Za-z][A-Za-z .]*?)\s*([+\-]?)\s*(\d+%?)\s*/.exec(s))) return null;
    out.push([who, SHORT[m[1].toLowerCase()] || m[1], (m[2] || '+') + m[3]]); s = s.slice(m[0].length);
  }
  return out.length ? out : null;
};
let nolan = 0; const noVal = [];
for (const [t, x] of Object.entries(D)) {
  const sec = section(x.text); if (!sec || !/\[\[Nolan/.test(sec) || !x.ids.length) continue;
  const flat = sec.replace(/'''/g, ''), hit = [...flat.matchAll(/^(?:\*\s*(?:Path|Type)\s*:?\s*([A-D])\s*:?|\|\s*([A-D]):\s*\n\|)\s*(.+(?:\n(?![*|]).+)*)$/gm)];
  if (!/[+\-]\d/.test(sec.replace(/\[\[[^\]]*\]\]|\{\{Location[^}]*\}\}/g, ''))) { noVal.push(...x.ids); continue; }
  const paths = hit.map(m => [m[1] || m[2], plain(m[3])]);
  if (paths.map(p => p[0]).join('') !== 'ABCD' || paths.some(p => !p[1])) { bad.push([t, 'Nolan', JSON.stringify(hit.filter((m, i) => !paths[i][1]).map(m => m[3])).slice(0, 200) + paths.map(p => p[0]).join('')]); continue; }
  for (const id of x.ids) { if (out[id]) { bad.push([t, id + ' が二重']); continue; } out[id] = { k: 'nolan', p: paths }; nolan++; }
}
// 用語辞典のランク15の段と違った所（check_nolan.mjs で出した物）。ゲームの表記を写している辞典の値に合わせ、f:1 を付けてページにも書く
const NFIX = [
  [[20519], 'B', '|Accuracy|+10', ['|Accuracy|+15']], [[20520], 'C', 'pet|Attack|+15', ['pet|Attack|+25']], [[20520], 'D', 'pet|Magic Accuracy|+25', ['pet|Accuracy|+25']],
  [[20524], 'B', '|Store TP|+5', ['|Store TP|+3']], [[20524], 'D', '|All Automaton Skills|+20', ['|Automaton melee skill|+20', '|Automaton ranged skill|+20', '|Automaton magic skill|+20']],
  [[20598, 20700], 'B', '|Accuracy|+15', ['|Accuracy|+10']], [[20599], 'C', '|DMG|+15', ['|MP|+60']], [[20797], 'D', 'pet|mab|+20', ['pet|mab|+15']], [[20895], 'D', '|Attack|+15', ['|mab|+15']],
  [[20937], 'A', '|Attack|+15', ['|Attack|+20']], [[20937], 'C', '|Attack|+15', ['|Attack|+20']], [[20937], 'D', '|Attack|+15', ['|Attack|+20']],
  [[20939], 'D', 'pet|Store TP|+5', ['|Store TP|+5']], [[21084], 'A', '|MP|+15', ['|MP|+80']], [[21085], 'D', 'pet|Fast Cast|+5', ['|Fast Cast|+5']], [[21149], 'C', 'pet|mab|+30', ['pet|mab|+20']],
  [[21273], 'A', '|Ranged Accuracy|+15', ['|Ranged Accuracy|+25']], [[21273], 'D', '|Store TP|+7', ['|Store TP|+5']], [[26791], 'D', '|STR|+9', ['|STR|+10']],
  [[26793, 26949, 27099, 27284, 27459], 'A', '|Accuracy|+10', ['|Accuracy|+15']], [[27102], 'D', '|Blood Boon|+5', ['|Blood Boon|+4']],
  [[27284], 'D', '|Attack|+20', ['|Attack|+25']], [[27284], 'D', '|Ranged Attack|+25', ['|Ranged Attack|+20']],
];
for (const w of Object.values(out)) if (w.k === 'nolan') for (const [, l] of w.p) for (const x of l) if (/^(fast cast|double attack|critical hit rate)$/i.test(x[1])) x[2] = x[2].replace('%', ''); // ゲームの表記では％が付かない
for (const [ids, p, a, b] of NFIX) for (const id of ids) {
  const l = ((out[id] || { p: [] }).p.find(x => x[0] === p) || [])[1], i = l ? l.findIndex(x => x.join('|') === a) : -1;
  if (i < 0) { console.log('直す所が見つからない（ウィキが直った？）', id, p, a); continue; }
  l.splice(i, 1, ...b.map(x => x.split('|'))); out[id].f = 1;
}
for (const id of noVal) if (!out[id]) out[id] = { k: 'nolan0' }; // 値の記載が無い装備：強化できる事だけを書く
// ---- ユニティ・コンコードの NPC（色褪せた鱗・皮・羽・ランク15）---- 書いてある性能が全部付く
const ALL7 = ['str', 'dex', 'agi', 'vit', 'int', 'mnd', 'chr'].sort().join();
const uline = raw => {
  const s = raw.replace(/^\*\s*/, '').replace(/\{\{stat\|Attributes\|display = All Attributes\|/i, '{{stat|All Attributes|').replace(/Avatar perpetuation cost/i, 'Perpetuation cost').replace(/(All)'''\s*\{\{stat\|Attributes/i, "$1''' {{stat|Attributes")
    .replace(/'''((?:\[\[\w{3}\]\]\/?)+)'''\s*([+\-]\d+)/g, (m, n, v) => n.replace(/[[\]]/g, '').split('/').map(x => `{{stat|${x}|${v}}}`).join(' ')).replace(/:(?='''|\s*[+\-])/g, '').replace(/\}\}\s*:/g, '}}');
  const l = plain(s); if (!l) return null;
  for (const x of l) { if (/^perpetuation cost$/i.test(x[1])) { x[0] = ''; x[1] = 'Avatar perpetuation cost'; } if (/^haste$/i.test(x[1])) x[2] = x[2].replace('%', ''); } // ゲームの表記では「召喚獣:」も％も付かない
  const same = l.length === 7 && l.every(x => x[0] === l[0][0] && x[2] === l[0][2]) && l.map(x => x[1].toLowerCase()).sort().join() === ALL7;
  return same ? [[l[0][0], 'All Attributes', l[0][2]]] : l; // 7つ全部が同じ値なら、ゲームの表記どおり ALLBP にまとめる
};
let unity = 0;
for (const [t, x] of Object.entries(D)) {
  const sec = section(x.text); if (!sec || !/\[\[Unity Concord NPC\]\]/.test(sec) || !x.ids.length) continue;
  const mat = (/\[\[Lustreless (Scale|Hide|Wing)\]\]/.exec(sec) || [])[1], ls = sec.split('\n').map(l => l.trim()).filter(l => l && !/^This may be augmented using .*(Accolades fee|Max rank augments)/.test(l) && !/^Max rank augments/.test(l) && !/^\[\[(ja|Category):/i.test(l));
  const r = ls.map(uline), i = r.findIndex(l => !l);
  if (!mat || !ls.length || i >= 0) { bad.push([t, 'ユニティ', ls[i] || '値なし']); continue; }
  for (const id of x.ids) { if (out[id]) { bad.push([t, id + ' が二重']); continue; } out[id] = { k: 'unity', m: { Scale: 4086, Hide: 4087, Wing: 4088 }[mat], p: [['', r]] }; unity++; }
}
// 用語辞典のランク15の段と違った所（check_unity.mjs で出した物）。Nolan と同じく辞典の値に合わせ、f:1 を付けてページにも書く
for (const [id, a, v] of [[25856, '|Accuracy|+40', '+60'], [25856, '|Triple Attack|+4%', '+3%'], [26785, '|All Attributes|+30', '+10'], [27996, '|Magic Evasion|+90', '+80']]) {
  const x = out[id] && out[id].p[0][1].flat().find(y => y.join('|') === a);
  if (x) { x[2] = v; out[id].f = 1; } else console.log('直す所が見つからない（ウィキが直った？）', id, a);
}
console.log('ユニティ', unity, '品');
// ---- ジュノ港の Oboro ---- g：ws＝WSのダメージが付く武器（ランク15）／dd＝ダイバージェンスのジョブ専用武器（Type A〜C）／neck＝同じ首／esc＝素材で強化する2品。r＝最大ランク・m＝メインウェポンに装備した時だけ
const WS = /^(Shijin Spiral|Exenterator|Requiescat|Upheaval|Stardiver|Entropy|Blade: Shun|Tachi: Shoha|Realmrazer|Shattersoul|Resolution|Ruinator):?\s*damage$/i;
const oline = raw => {
  let s = raw.replace(/\{\{Information Needed\}\}/gi, '??').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\{\{stat\|([^{}]*)\}\}/gi, (m, st) => ' ' + st.split('|').map(x => x.trim()).filter(x => x !== '""').join(' ') + ' ').replace(/'''|"|,/g, '').replace(/\s+/g, ' ').trim();
  const out = []; let who = '', m;
  while (s) {
    if ((m = /^(pet|automaton|luopan)\s*:?\s+(?!duration)/i.exec(s))) { who = m[1].toLowerCase(); s = s.slice(m[0].length); continue; }
    if (!(m = /^([A-Za-z][A-Za-z .:-]*?)\s*([+\-]?)\s*(\d+%?|\?\?%?)\s*/.exec(s))) return null;
    let n = m[1], v = /\?/.test(m[3]) ? '?' : (m[2] || '+') + m[3]; const w = WS.exec(n); if (w) n = 'ws:' + w[1]; if (/^dmg$/i.test(n)) who = '';
    if (/^(haste|fast cast)$/i.test(n)) v = v.replace('%', ''); out.push([who, n, v]); s = s.slice(m[0].length);
  }
  return out.length ? out : null;
};
const MAIN = new Set([20594, 20695, 20977, 21082, 21753, 21526, 21575, 21576, 21577, 21578, 21581, 21625, 21626, 21627, 21628, 21629, 21630, 21631, 21632, 21633, 22038]); // ウィキか用語辞典に「メインウェポンに装備した時だけ」とある物
let obo = 0; const obo0 = [];
for (const [t, x] of Object.entries(D)) {
  const sec = section(x.text); if (!sec || !/Oboro/.test(sec) || !x.ids.length || out[x.ids[0]]) continue;
  const b = sec.split('\n').map(l => l.trim()).filter(l => /^\*/.test(l) && /[+\-]\s*(\d|\?\?)/.test(l.replace(/\[\[[^\]]*\]\]/g, '')));
  if (!b.length) { obo0.push(...x.ids); continue; }
  const paths = [], neck = x.ids[0] >= 25400 && x.ids[0] < 25600; let ng = '';
  for (const l of b) {
    const p = /^\*+\s*'''Type\s*:?\s*([A-C])\s*:?'''\s*[-:]?\s*(.*)$/.exec(l), r = oline(p ? p[2] : l.replace(/^\*+\s*/, '').replace(/^'''Main Weapon Only:'''/, '').replace(/^\[\d\]\s*/, '')); if (!r) { ng = l; break; }
    if (p) paths.push([p[1], [r]]); else { if (!paths.length) paths.push(['', []]); paths[0][1].push(r); }
  }
  if (ng) { bad.push([t, 'Oboro', ng]); continue; }
  const g = paths[0][0] ? 'dd' : neck ? 'neck' : [20535, 20720].includes(x.ids[0]) ? 'esc' : 'ws', rk = /\((?:Rank |R)?(15|20|25)\)|R(15|20|25)\b/.exec(sec);
  for (const id of x.ids) { out[id] = { k: 'oboro', g, r: neck ? (/\+2$/.test(t) ? 25 : /\+1$/.test(t) ? 20 : 15) : rk ? +(rk[1] || rk[2]) : 15, ...(MAIN.has(id) ? { m: 1 } : {}), p: paths }; obo++; }
}
// 用語辞典の段の表と違った所（check_oboro.mjs で出した物）：[品番たち, 型, 今の値, 直した値（null は消す）]。辞典の値に合わせて f:1 を付ける
const OFIX = [
  [[20515, 20695, 21753], '', '|Ranged Accuracy|+30', '|Magic Accuracy|+30'], [[20843, 20890, 20935, 20977, 21025], '', '|Ranged Accuracy|+30', '|Accuracy|+30'], [[20535], '', 'pet|Accuracy|+20', 'pet|Accuracy|+70'],
  [[22038], 'A', '|DMG|+11', '|DMG|+8'], [[22038], 'B', '|DMG|+11', '|DMG|+8'], [[22038], 'C', '|Magic Burst damage|+10', '|Magic Burst damage II|+10'],
  [[22091], 'C', '|Manawell|+15%', '|Mana Wall|+15%'], [[22092], 'C', '|Manawell|+20%', '|Mana Wall|+20%'], [[22093], 'C', '|Manawell|+25%', '|Mana Wall|+25%'],
  ...[[22147, 30], [22148, 40], [22149, 50]].flatMap(([id, v]) => [[[id], 'A', `|Chance of double damage|+${v}%`, `|Ranged double damage|+${v}%`], [[id], 'B', `|Chance of follow-up attack|+${v}%`, `|Ranged follow-up attack|+${v}%`]]),
  [[22148], 'A', '|Store TP|+40', '|Store TP|+20'], [[22148], 'B', '|Subtle Blow II|+40', '|Subtle Blow II|+20'],
  // ウィキが「+??」で、辞典に値がある物
  [[21577], 'C', '|Song Effects: Double Attack|?', '|Song Effects: Double Attack|+3%'], [[21628], 'C', '|Refresh|?', '|Refresh|+2'], [[21629], 'C', '|Refresh|?', '|Refresh|+3'],
  [[22147], 'C', '|Additional ammo damage|?', '|Additional ammo damage|+200%'], [[22147], 'C', '|Additional Ammo Accuracy|?', '|Additional Ammo Accuracy|+100'], [[22148], 'C', '|Additional ammo damage|?', '|Additional ammo damage|+250%'], [[22148], 'C', '|Additional Ammo Accuracy|?', '|Additional Ammo Accuracy|+125'],
];
for (const id of [21578, 21630]) out[id].r = 25; // ウィキの書き間違い（+2相当の品は25まで）
for (const [ids, p, a, b2] of OFIX) for (const id of ids) {
  const ls = ((out[id] || { p: [] }).p.find(q => q[0] === p) || [])[1] || [], l = ls.find(q => q.some(y => y.join('|') === a));
  if (!l) { console.log('直す所が見つからない（ウィキが直った？）', id, p, a); continue; }
  const i = l.findIndex(y => y.join('|') === a); if (b2) l[i] = b2.split('|'); else l.splice(i, 1); out[id].f = 1;
}
const NECK = JSON.parse(fs.readFileSync(new URL('./ffo_necks.json', import.meta.url), 'utf8')); // ウィキに値が無い首48品は、FF11用語辞典の値（ボス 12/24「載せてよい」。転載・改変・引用は自由、載せた文も同じ扱いにする条件。ページに出典を出す）
for (const id of obo0) if (!out[id]) out[id] = NECK[id] ? { k: 'oboro', g: 'neck', r: NECK[id].r, s: [NECK[id].w, NECK[id].u], p: [['', NECK[id].l]] } : { k: 'oboro0' };
console.log('Oboro 値あり', obo, '品／値の記載なし', obo0.length, '品');
console.log('Nolan 値あり', nolan, '品／値の記載なし', noVal.length, '品');
// ---- 西アドゥリンの Divainy-Gamainy（スカーミッシュの白霊石・緑霊石・黒霊石）---- 値はランダム。幅「+1~31」は大きい方（小さい方が良い性能は良い方の端）だけを取る
// p：[[組, [候補…]]]。組は all＝必ず付く／one＝どれか1つ／opt＝付かないか、どれか1つ／opt2＝0〜2個／hq＝+1・+2の石の時だけ候補に入る。m＝石の品番
const STONE = { Ghastly: 3954, Verdigris: 4033, Wailing: 3951 };
const dval = v => { const m = /^([+\-]?)\s*(\d+)(?:~(\d+))?(%?)$/.exec(v.trim()); return m ? (m[1] || '+') + (m[3] || m[2]) + m[4] : '?'; };
const dline = raw => {
  let s = raw.replace(/^\*+\s*/, '').replace(/'''\[\[[^\]|]*\|"Cure" spellcasting time\]\]'''\s*-\s*([\d~%]+)/, '{{stat|Cure spellcasting time|-$1}}').trim();
  const out = []; let who = '', m;
  while (s) {
    if (!(m = /^\{\{stat\|([^{}]*)\}\}\s*:?\s*/i.exec(s))) return null;
    const p = m[1].split('|').map(x => x.trim()).filter(x => x !== '""'); s = s.slice(m[0].length);
    if (p.length === 1) { if (!PET.test(p[0])) return null; who = p[0].toLowerCase(); continue; }
    const n = p.slice(0, -1).join(' ').replace(/^"([^"]+)"/, '$1'); out.push([who, SHORT[n.toLowerCase()] || n, dval(p[p.length - 1])]);
  }
  return out.length ? out : null;
};
const GRP = [[/^(guaranteed)\s*:?$/i, 'all'], [/^(plus|and)?\s*one of\s*:?$/i, 'one'], [/^(0 or 1 of|(and )?a chance at one of)\s*:?$/i, 'opt'], [/^0 to 2 of\s*:?$/i, 'opt2'], [/^HQ Stones only\s*:?$/i, 'hq']];
let dg = 0; const dg0 = [];
for (const [t, x] of Object.entries(D)) {
  const sec = section(x.text); if (!sec || !/Divainy/.test(sec) || !x.ids.length || out[x.ids[0]]) continue;
  const st = (/\[\[(Ghastly|Verdigris|Wailing) Stone\]\]/.exec(sec) || [])[1];
  if (!/\{\{stat\|[^{}]*\d/.test(sec)) { dg0.push([x.ids, STONE[st] || 0]); continue; }
  const groups = []; let cur = null, ng = st ? '' : '石の名前が無い';
  for (const l0 of sec.replace(/<br\s*\/?>/gi, '').split('\n').map(l => l.trim()).filter(Boolean)) {
    if (ng) break;
    const h = l0.replace(/^:/, '').replace(/'''/g, '').trim(), g = GRP.find(([re]) => re.test(h));
    if (g) { cur = [g[1], []]; groups.push(cur); continue; }
    if (!/^\*/.test(l0) || !/\{\{stat\||^\*'''\[\[/.test(l0)) continue; // 説明の文
    const hq = /''\+1\/\+2 stones only''\s*$/.test(l0), r = dline(l0.replace(/''\+1\/\+2 stones only''\s*$/, '').trim()); if (!r) { ng = l0; break; }
    if (!cur) { cur = ['all', []]; groups.push(cur); }
    if (hq) { let q = groups[groups.length - 1]; if (q[0] !== 'hq') { q = ['hq', []]; groups.push(q); } q[1].push(r); } else { if (groups[groups.length - 1] !== cur) { ng = l0; break; } cur[1].push(r); }
  }
  if (ng || !groups.length || groups.some(g => !g[1].length)) { bad.push([t, 'Divainy', ng || '値なし']); continue; }
  for (const g of groups) if (g[0] === 'one' && g[1].length === 1) g[0] = 'all'; // 候補が1つだけの「どれか1つ」は、必ず付く
  for (const id of x.ids) { out[id] = { k: 'divainy', m: STONE[st], p: groups }; dg++; }
}
for (const [ids, m] of dg0) for (const id of ids) if (!out[id]) out[id] = { k: 'divainy0', ...(m ? { m } : {}) };
console.log('Divainy-Gamainy 値あり', dg, '品／値の記載なし', dg0.flatMap(x => x[0]).length, '品');
// ---- 錬成でアブダルスコアを合わせて付ける装備（ヴォイドウォッチの防具。付く性能は1つで決まっている）---- 幅「+5~6」は大きい方（HQの値）を取る。n＝アブダルスコアの数
let abd = 0;
for (const [t, x] of Object.entries(D)) {
  const sec = section(x.text); if (!sec || !/\[\[Abdhaljs's Honor\]\]/.test(sec) || !/synerg/i.test(sec) || !x.ids.length || out[x.ids[0]]) continue;
  const ls = sec.split('\n').map(l => l.trim()).filter(l => /^\*/.test(l)).map(l => l.replace(/'''"\[\[[^\]|]*\|Refresh\]\]"'''\s*([+\-][\d~]+)/, '{{stat|Refresh|$1}}'));
  const r = ls.map(dline);
  if (ls.length !== 1 || !r[0] || r[0].some(y => y[2] === '?')) { bad.push([t, '錬成（アブダルスコア）', ls[r.findIndex(y => !y)] || '値なし']); continue; }
  for (const y of r[0]) if (/^haste$/i.test(y[1])) y[2] = y[2].replace('%', ''); // ゲームの表記では％が付かない
  for (const id of x.ids) { out[id] = { k: 'abd', n: +(/using (\d) \[\[Abdhaljs/.exec(sec) || [, 1])[1], p: [['', r]] }; abd++; }
}
// 用語辞典の錬成レシピと突き合わせた結果（check_abd.mjs）：元の装備（ラブン・パエアンなど）はアブダルスコア3個、強い方（フギン・イアソ・改など）は1個。イアソタイツの「ヘイスト-4」はウィキの書き間違い
for (const id of [10400, 10404, 10538, 10565, 10569, 10635, 11873, 11877]) if (out[id] && out[id].k === 'abd') out[id].n = 3;
{ const y = out[10574] && out[10574].p[0][1][0][0]; if (y && y.join('|') === '|haste|-4') { y[2] = '+4'; out[10574].f = 1; } else console.log('直す所が見つからない（ウィキが直った？）', 10574); }
for (const id of [10400, 10401, 10535, 10538, 10565, 10566, 10569, 10635, 11873, 11874, 11877]) if (out[id] && out[id].k === 'abd') out[id].w = 1; // 辞典に値が無く（「?」か空欄）、ウィキだけが根拠
console.log('錬成（アブダルスコア）', abd, '品');
// ---- 錬成で免罪符の断片・四神の印章の欠片を合わせて付ける装備 ---- どれが付くか・値はランダム。ウィキも用語辞典も「報告された値の一覧」なので、報告の中で一番大きい値を取る
// 組：hq＝結果がHQなら必ず付く／etc＝ほかの候補／com＝どの欠片でも付く候補（麒麟の2品）／数字＝その欠片の時だけの候補。m＝合わせる素材の品番。lk＝元データに中身の分からない候補がある
const MAT = { 'Genbu Scrap': 3275, 'Suzaku Scrap': 3276, 'Seiryu Scrap': 3277, 'Byakko Scrap': 3278, 'Neptunal Tatter': 3279, 'Martial Tatter': 3280, 'Earthen Tatter': 3281, 'Dryadic Tatter': 3282, 'Aquarian Tatter': 3283, 'Wyrmal Tatter': 3284, 'Phantasmal Tatter': 3285, 'Hadean Tatter': 3286 };
const SYN = { 'cure cast time': 'Cure spellcasting time', 'magic attack bonus': 'mab', 'magic defense': 'mdb', 'mag. evasion': 'Magic Evasion', 'auto refresh': 'Refresh', agility: 'AGI', mind: 'MND', 'crit. hit dmg': 'Critical hit damage', 'crit. hit rate': 'Critical hit rate', 'sklchn.dmg': 'Skillchain damage', 'magic burst dmg.': 'Magic Burst damage', mdt: 'Magic damage taken',
  'rng.acc.': 'Ranged Accuracy', 'any primary stat': 'Any Primary Stat', 'various primary statistics': 'Any Primary Stat', 'elemental resist': 'Any Elemental Resist', 'various elemental resistances': 'Any Elemental Resist', 'resist status ailment': 'Any Status Resist', 'various status ailment resistances': 'Any Status Resist', 'spell interruption rate': 'Spell interruption rate down' };
const NOPCT = /^(haste|fast cast|critical hit rate|dual wield|magic evasion)$/i; // ゲームの表記では％が付かない
const sval = v => { // 「+1~8」「~7」「+3~+4」「-1 - 5」「+1%~4%」→ 一番大きい値
  const m = /^~?\s*([+\-]?)\s*~?\s*(\d+)(%?)(?:\s*[~\-]\s*\+?\s*(\d+))?(%?)$/.exec(v.trim());
  return m ? (m[1] || '+') + Math.max(+m[2], +(m[4] || 0)) + (m[3] || m[5]) : null;
};
const syn1 = raw => { // 1行 → [[対象, 性能, 値], …]。読めなければ null
  let s = raw.replace(/\{\{Information Needed\}\}/gi, '?').replace(/\{\{(?:Resist|Element)[| ](\w+)(?:\|([^{}]*))?\}\}/gi, ' Res:$1 $2').replace(/\{\{stat\|([^{}]*)\}\}/gi, (m, x) => ' ' + x.split('|').map(y => y.trim()).filter(y => y !== '""').join(' ') + ' ')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/''+|"/g, '').replace(/^[*\s]+/, '').replace(/\bHP or MP (.*)$/i, 'HP $1 , MP $1').replace(/Racc & Ratk (.*)$/i, 'Ranged Accuracy $1 , Ranged Attack $1').replace(/ Rng\.Acc\./, ' , Rng.Acc.').replace(/\bLight Resist(ance)?\b/i, 'Res:Light').replace(/\bWind Resistance\b/i, 'Res:Wind').replace(/\bDown\b/i, '').replace(/\s+/g, ' ').trim();
  const out = []; let who = ''; const pm = /^pet\s*:?\s+(.*)$/i.exec(s); if (pm) { who = 'pet'; s = pm[1]; }
  for (const part of s.split(' , ')) {
    const m = /^([A-Za-z][A-Za-z:. ]*?)\s*((?:[~+\-]|\d).*)?$/.exec(part.trim()); if (!m) return null;
    const n = SYN[m[1].toLowerCase()] || m[1]; let v = m[2] === undefined || /\?/.test(m[2]) ? '?' : sval(m[2]); if (!v) return null;
    if (NOPCT.test(n)) v = v.replace('%', '');
    out.push([who, n, v]);
  }
  return out;
};
let syn = 0;
for (const [t, x] of Object.entries(D)) {
  const sec = section(x.text); if (!sec || !/synergy/i.test(sec) || !/(Scrap|Tatter)\]\]/.test(sec) || !x.ids.length || out[x.ids[0]]) continue;
  const mats = [...new Set([...sec.matchAll(/\[\[(\w+ (?:Scrap|Tatter))\]\]/g)].map(m => MAT[m[1]]))], kirin = mats.length > 1, p = []; let ng = '', lk = 0, cur = null;
  if (mats.some(m => !m)) ng = '素材が分からない';
  if (!kirin) {
    const h = /additional augment slots and (.*?)\.? Other documented/.exec(sec), l = h && syn1(h[1].replace(/\{\{stat\|mab\|\+1~3$/, '{{stat|mab|+1~3}}')); // バルキリーヘルムの所は、ウィキの閉じ忘れ
    if (!l) ng = ng || 'HQの性能：' + (h ? h[1] : ''); else p.push(['hq', [l]]);
    cur = ['etc', []];
  }
  for (const l0 of sec.split('\n').map(l => l.trim())) {
    if (ng) break;
    const g = /^'''(Shared|\w+ Scrap)( Augments)?:'''$/.exec(l0); if (g) { cur = [g[1] === 'Shared' ? 'com' : MAT[g[1]], []]; p.push(cur); continue; }
    if (!/^\*./.test(l0) || !cur) continue;
    if (/Various secondary statistics/.test(l0)) { lk = 1; continue; } // 何の性能か書かれていない
    const l = syn1(l0); if (!l) { ng = l0; break; }
    if (l.length === 2 && l[0][1] === 'HP') cur[1].push([l[0]], [l[1]]); else cur[1].push(l);
  }
  if (!kirin && cur[1].length) p.push(cur);
  if (ng) { bad.push([t, '錬成（断片・欠片）', ng]); continue; }
  for (const id of x.ids) { out[id] = { k: 'syn', m: kirin ? 0 : mats[0], ...(lk ? { lk } : {}), p }; syn++; }
}
// 用語辞典の錬成レシピの一覧（check_syn.mjs で突き合わせ）。1品だけの記事は、大きい方の値に合わせて f:1。元の装備と上位の装備をまとめた記事は、どちらの値か分からないので d に分けて置く
out[12690].m = 3277; // 青龍篭手の素材は、ウィキは玄武印章の欠片だが、用語辞典のレシピは青龍印章の欠片（合わせる属性力も風）
const STATS = /^(str|dex|vit|agi|int|mnd|chr)$/i;
for (const [id, l] of [
  [12296, ['HP|+39', 'MP|+58', 'Attack|+8', 'mab|+7', 'Magic Accuracy|+7', 'Accuracy|+8', 'Any Primary Stat|+7', 'Any Elemental Resist|+9', 'Any Status Resist|+6']],
  [12690, ['Attack|+6', 'Accuracy|+6', 'HP|+11', 'Magic Evasion|+3']], [12818, ['STR|+6', 'DEX|+6', 'Resist Silence|+2']], [17659, ['Accuracy|+8']], [18198, ['Any Elemental Resist|+6', 'Resist Virus|+4']],
]) {
  const g = out[id].p.find(x => x[0] === 'etc')[1]; out[id].f = 1;
  for (const [n, v] of l.map(x => x.split('|'))) {
    const any = n === 'Any Primary Stat' ? STATS : n === 'Any Elemental Resist' ? /^res:/i : n === 'Any Status Resist' ? /^resist /i : null;
    if (any) for (let i = g.length - 1; i >= 0; i--) if (any.test(g[i][0][1]) && +g[i][0][2] <= +v) g.splice(i, 1); // 「どれか」にまとまる分は重ねて書かない
    const x = g.find(y => !y[0][0] && y[0][1].toLowerCase() === n.toLowerCase()); if (!x) g.push([['', n, v]]); else if (Math.abs(parseInt(x[0][2])) < Math.abs(parseInt(v))) x[0][2] = v; else console.log('辞典の方が大きくない（ウィキが直った？）', id, n);
  }
}
for (const [no, a] of Object.entries(JSON.parse(fs.readFileSync(new URL('./ffo_syn.json', import.meta.url), 'utf8')))) if (a.ids) for (const id of a.ids) out[id].d = [a.n, `https://wiki.ffo.jp/html/${no}.html`, a.l];
console.log('錬成（断片・欠片）', syn, '品');
// ---- ジョブピアス（ソーティ）---- 右耳に着けた時だけ働く。書いてある性能が全部付き、値だけが幅の中で決まる。q＝0（NQ）／1（+1）／2（+2）
let ear = 0;
for (const [t, x] of Object.entries(D)) {
  const sec = section(x.text); if (!sec || !/only work when worn on the right ear/.test(sec) || !x.ids.length || out[x.ids[0]]) continue;
  const ls = sec.split('\n').map(l => l.trim()).filter(l => /^\*/.test(l)), r = ls.map(dline), i = r.findIndex(l => !l || l.some(y => y[2] === '?'));
  if (!ls.length || i >= 0) { bad.push([t, 'ジョブピアス', ls[i] || '値なし']); continue; }
  for (const id of x.ids) { out[id] = { k: 'ear', q: +(/\+([12])$/.exec(t) || [, 0])[1], p: [['', r]] }; ear++; }
}
// 用語辞典の表と違った所（check_ear.mjs で出した物）：[品番, 今の値（null は足すだけ）, 直した値]。辞典の値に合わせて f:1、元の値は o に残してページに書く。ペルタスピアス+2 は辞典が小さい方の値だけなので、ウィキの幅のまま
for (const [id, a, b] of [
  [25427, null, '|Magic Accuracy|+15'], [25428, null, '|Magic Accuracy|+20'], [25428, '|mnd|+15', '|dex|+15'], [25440, '|Enmity|-8', '|Enmity|-10'], [25536, '|Enmity|-8', '|Enmity|-10'],
  [25463, '|Weapon Skill Damage|+4%', '|Weapon Skill Damage|+3%'], [25464, '|Accuracy|+15', '|Accuracy|+20'], [25464, '|Magic Accuracy|+15', '|Magic Accuracy|+20'], [25488, '|Accuracy|+15', '|Accuracy|+20'], [25488, '|Magic Accuracy|+15', '|Magic Accuracy|+20'],
  [25506, 'pet|Store TP|+15', 'pet|Store TP|+10'], [25518, '|Double Attack|+8%', '|Critical hit rate|+8%'], [25542, '|Magic Accuracy|+15', '|Magic Accuracy|+20'],
]) {
  const w = out[id], l = w && w.p[0][1], y = a && l && l.flat().find(z => z.join('|').toLowerCase() === a.toLowerCase());
  if (!l || (a && !y)) { console.log('直す所が見つからない（ウィキが直った？）', id, a); continue; }
  w.f = 1; if (a) { (w.o = w.o || []).push([...y]); y.splice(0, 3, ...b.split('|')); } else l[0].push(b.split('|'));
}
console.log('ジョブピアス', ear, '品');
// ---- 西アドゥリンの Benjamien（エアリキッド・Type A〜C から1つ・ランク15）---- w＝用語辞典に最大の値が無く、ウィキだけが根拠の型。s＝用語辞典だけが根拠（[記事名, URL]）
let air = 0;
const OWN = /^(str|dex|vit|agi|int|mnd|chr|physical damage taken)$/i; // 「ペット:」の後ろに並んでいても、装備した人に付く性能（用語辞典の表で確かめた）
for (const [t, x] of Object.entries(D)) {
  const sec = section(x.text); if (!sec || !/\[\[Benjamien\]\]/.test(sec) || !x.ids.length || out[x.ids[0]]) continue;
  const hit = [...sec.matchAll(/^\*(?:''')?(?:Type|Path) ([ABC])\s*:?\s*(?:''')?:?\s*(.*)$/gm)];
  const paths = hit.map(m => {
    let r = m[2].replace(/\{\{(Information Needed|Verification)\}\}/g, '').trim(); if (x.ids[0] === 21288) r = m[1] === 'A' ? r.replace('|Ranged |', '|Ranged Accuracy|') : r.replace('|Ranged |', '|Ranged Accuracy|').replace('|Ranged |', '|Ranged Attack|'); // ウィキの書き落とし（用語辞典で確かめた）
    const q = r.replace(/\+\?\?|-\?\?%?/g, '+999'), l = r ? plain(q) : [];
    return [m[1], l && l.map(([w, n, v]) => [OWN.test(n) ? '' : w, n, v === '+999' ? '?' : /^double attack$/i.test(n) ? v.replace('%', '') : v])];
  });
  if (paths.map(p => p[0]).join('') !== 'ABC' || paths.some(p => !p[1])) { bad.push([t, 'Benjamien', JSON.stringify(hit.map(m => m[2])).slice(0, 200)]); continue; }
  for (const id of x.ids) { out[id] = { k: 'air', p: paths }; air++; }
}
// 用語辞典にしか値が無い物と、ウィキと違った物（check_air.mjs で出した物）。[品番, 型, 性能の並び]。辞典の値に合わせて f:1
const al = s2 => s2 ? s2.split(' / ').map(y => y.split('|')) : [];
for (const [id, p, l] of [
  [20536, 'C', '|Attack|+15 / |DEX|+7 / |Store TP|+7'], [21177, 'C', '|DEX|? / |Accuracy|?'], [27724, 'C', '|Attack|+15 / |STR|+12 / |Store TP|+3'],
  ...[27870, 28158, 28295].map(id => [id, 'B', '|Accuracy|+15 / |STR|+7 / |Physical damage taken|-3%']),
]) { const q = out[id] && out[id].k === 'air' && out[id].p.find(y => y[0] === p); if (!q) { console.log('直す所が見つからない（ウィキが直った？）', id, p); continue; } q[1] = al(l); out[id].f = 1; }
for (const [id, n, no, a, b, c] of [ // ウィキに節か値が無い5品：用語辞典の表の値（転載・改変・引用が自由な文章）
  [20813, 'エムシガー', 30994, '', '|Accuracy|+10 / |DEX|+7 / |DMG|+3', '|Attack|? / |Accuracy|? / pet|Attack|?'], [20949, 'クマロ', 31000, '|Attack|+15 / |STR|+12 / |DMG|+5', '|Accuracy|? / |DEX|?', '|Attack|? / pet|Attack|?'],
  [21040, '燭台切光忠', 31003, '|Attack|+15 / |STR|+12 / |DMG|+5', '|Accuracy|+15 / |DEX|+12 / |DMG|+5', '|Attack|+15 / |Store TP|+10 / |Magic damage taken|-3%'],
  [28016, 'カークソ装備', 31195, '|Attack|+15 / |Evasion|+15 / |Double Attack|+2', '|Accuracy|+15 / |STR|+7 / |Physical damage taken|-3%', '|Ranged Attack|+15 / |Store TP|+3 / |Snapshot|+3'],
  [28059, 'ボクワス装備', 28873, '|Magic Accuracy|+13 / |MND|+10 / |INT|+10', '|mab|+13 / |INT|+10 / |MND|+10', '|Accuracy|+15 / |Attack|+10 / |DEX|+10'],
]) { if (!out[id]) air++; else if (out[id].k !== 'air' || out[id].p.some(q => q[1].length)) console.log('ウィキに値が入った？', id); out[id] = { k: 'air', s: [n, `https://wiki.ffo.jp/html/${no}.html`], p: [['A', al(a)], ['B', al(b)], ['C', al(c)]] }; }
for (const [id, w] of [[20763, 'A'], [20906, 'AC'], [20862, 'AB'], [21276, 'A'], [28663, 'B'], [28649, 'B'], [28157, 'C'], [28296, 'C']]) out[id].w = w;
console.log('エアリキッド', air, '品');
// ---- 西アドゥリンの Heemo-Weemo（ワークスグリース・決まった値が1つ付くだけ）---- w＝用語辞典の一式の表に値が無く、ウィキだけが根拠（check_hw.mjs で出した10品）
let hw = 0;
for (const [t, x] of Object.entries(D)) {
  if (!/\[\[Heemo-Weemo\]\]/.test(x.text) || !x.ids.length || out[x.ids[0]]) continue;
  const L = x.text.split('\n'), i = L.findIndex(l => /\[\[Heemo-Weemo\]\]/.test(l)), m = /augmented with (.*?) by \[\[Heemo-Weemo\]\]/.exec(L[i]);
  const src = m ? m[1] : /^\*\{\{stat\|/.test(L[i + 1] || '') ? L[i + 1] : '', v = [...src.matchAll(/\{\{stat\|([hm]p)\|(\+\d+)\}\}|\[\[([HM]P)\]\] (\+\d+)/gi)].map(y => ['', (y[1] || y[3]).toUpperCase(), y[2] || y[4]]);
  if (!v.length || src.replace(/\{\{stat\|[hm]p\|\+\d+\}\}|\[\[[HM]P\]\] \+\d+|and|[*\s]/gi, '')) { bad.push([t, 'Heemo-Weemo', src || L[i]]); continue; }
  for (const id of x.ids) { out[id] = { k: 'hw', p: [['', v]] }; if (/^(Karieyh|Thurandaut) .*\+1$/.test(t)) out[id].w = '1'; hw++; }
}
console.log('ワークスグリース', hw, '品');
// ---- アビセアの討伐証と交換する防具（Dominion Tactician・候補から1〜3つ）---- 幅のうち一番大きい値だけを残す。w: 1＝用語辞典に値が無い／2＝用語辞典にあるのは一部だけ。f＝用語辞典の方が大きい・ウィキに無い性能を足した
const A={'breath dmg. taken':'Breath damage taken','magic atk. bonus':'mab','mag.atk.bns.':'mab','mag. evasion':'Magic Evasion','magic def. bonus':'mdb',hmp:'MP recovered while healing',hhp:'HP recovered while healing','increases critical hit damage':'Critical hit damage','enhances dual wield effect':'Dual Wield','summoning magic skill':'Summoning magic skill','store tp':'Store TP'};
const cand=raw=>{let s=raw.replace(/^[*\s]+/,'').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/\{\{Resist\|(\w+)\|([+-]\d+)\}\}/gi,'res:$1 $2').replace(/\{\{stat\|([^{}]*)\}\}/gi,(m,p)=>' '+p.split('|').filter(x=>x!=='""').join(' ')+' ').replace(/'''|"/g,'').replace(/\s+/g,' ').trim();
 const out=[];let who='',m;while(s){if((m=/^pet\b\s*:?\s*/i.exec(s))){who='pet';s=s.slice(m[0].length);continue}
 if(!(m=/^([A-Za-z][A-Za-z:.\/ ]*?)\s*([+-]?)\s*(\d+)(%?)(?:\s*([~-])\s*(?:([+-]?)(\d+))?(%?))?\s*(?=[A-Za-z]|$)/.exec(s)))return null;
 const open=m[5]&&!m[7],a=+m[3],b=m[7]?+m[7]:a,g=m[2]||'+',h=m[6]||g,v=open?'?':(b>=a?h+b:g+a)+(m[4]||m[8]?'%':'');for(const n of m[1].split('/')){const k=n.trim();out.push([who,A[k.toLowerCase()]||k,v])}s=s.slice(m[0].length)}return out.length?out:null};
let dom = 0;
for (const [t, x] of Object.entries(D)) {
  if (!/Battle Troph/.test(x.text) || !/Dominion Tactician/.test(x.text)) continue;
  const m = /===Augments===\n([\s\S]*?)\n==/.exec(x.text), l = m ? m[1].split('\n').filter(y => /^\*/.test(y)).map(cand) : [], b = /Battle Trophy: (\d)/.exec(x.text);
  if (!l.length || !b || l.some(y => !y)) { bad.push([t, 'Dominion Tactician']); continue; }
  for (const id of x.ids) { out[id] = { k: 'dom', b: +b[1], w: '1', p: [['', l]] }; dom++; }
}
for (const [id, add] of Object.entries({ // 用語辞典の記事に書かれた幅の最大。同じ性能の行は置き換え、無い性能は足す
  11794: '|Attack|+4 / |Subtle Blow|+3 / |res:dark|+2', 11795: '|Evasion|+2 / |HP|-11,|MP|+11 / |Conserve MP|+3', 11796: '', 11797: '|HP|-14,|MP|+14 / |Enmity|-3 / |Summoning magic skill|+5 / pet|DEF|+6',
  11834: '|Double Attack|+6', 11837: '|Attack|+3 / |HP|+12 / |Spell interruption rate down|+3% / |Subtle Blow|+3 / |Ranged Accuracy|+3', 11839: '|VIT|+5 / |CHR|+5 / |Subtle Blow|+4', 11840: '', 11841: '',
  11842: '|Enmity|-3 / |Magic Evasion|+2 / |MP recovered while healing|+2', 11892: '|HP|+7', 11895: '|Healing magic skill|+6 / |Enmity|-5 / |HP recovered while healing|+1 / |Magic Evasion|+1 / |Magic Accuracy|+3', 11939: '', 11943: '|Subtle Blow|+3 / |STR|-3,|VIT|-3', 11944: '|Magic Accuracy|+6 / |Enmity|-6',
})) {
  const w = out[id]; if (!w || w.k !== 'dom') { console.log('直す所が見つからない（ウィキが直った？）', id); continue; }
  if (/^(11834|11841|11892|11939)$/.test(id)) w.w = '2'; else delete w.w; if (add) w.f = 1;
  for (const c of add ? add.split(' / ') : []) { const l = c.split(',').map(y => y.split('|')), q = w.p[0][1], i = q.findIndex(y => y[0][0] === l[0][0] && y[0][1].toLowerCase() === l[0][1].toLowerCase()); if (i < 0) q.push(l); else q[i] = l; }
}
console.log('討伐証の防具', dom, '品');
for (const [id, n, v, n2, v2] of FIX) { const t = out[id] && out[id].p.flatMap(p => p[1].flat()).find(x => x[1] === n && x[2] === v); if (t) { t[1] = n2; t[2] = v2; } else console.log('直す所が見つからない（ウィキが直った？）', id, n, v); }
fs.writeFileSync(outF, JSON.stringify(Object.fromEntries(Object.entries(out).sort((a, b) => a[0] - b[0]))) + '\n');
console.log('オデシー', Object.values(out).filter(x => x.k === 'odyssey').length, '品／読めなかった', bad.length); for (const b of bad) console.log('  ', b.join('：'));
