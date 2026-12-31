// メイジャンの試練で強化する武器と首（data/aug.json に無い物）の、試練の道すじごとの仕上がりを src/augmagian.json にする
// 使い方：node tools/augwiki/magian.mjs <fetch_ffo.mjs の出力.json> <fetch.mjs の出力（ウィキの本文）.json> <品番の一覧.json>
// 性能は、用語辞典の装備の記事の「ルート／性能」の表（Ｄと隔は、付いた後の合計）。道すじの最後の試練だけを残す。ウィキの同じ番号の試練の数字と突き合わせ、c に残す（1＝同じ・0＝ウィキに番号が無い・2＝違う。2 はページに印を出す）。同じ番号が2回出る所（辞典の書き間違い）は、ウィキと違う方を捨てる
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const [F, W, IDS] = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), items = readLua('data/items.lua'), n = s => s.normalize('NFKC').trim();
const byJa = new Map(); for (const x of items.values()) if (x.category === 'Weapon' || x.category === 'Armor') { const k = n(x.ja); if (!byJa.has(k)) byJa.set(k, x.id); }
const wiki = {}; for (const x of Object.values(W)) for (const l of x.text.split('\n')) { // 試練の番号 → [品番, 数字]（Ｄ・隔・アフィニティの割合の書き方が違う所は見ない）
  const m = /\[\[Trial (\d+)[^\]]*\]\]:?(?:''')?:?\s*(.*)$/.exec(l); if (!m) continue;
  const s = m[2].replace(/<ref[\s\S]*/, '').replace(/\{\{(?:stat|resist)\|([^{}]*)\}\}/gi, (a, p) => ' ' + p.split('|').join(' ') + ' ').replace(/'''|"/g, '').replace(/\btwice\b|double damage/gi, '2').replace(/(?<!Magic )\b(DMG|Damage|Delay)\s*[+-]\s*\d+\b(?!%)/gi, '');
  for (const id of x.ids) (wiki[m[1]] = wiki[m[1]] || []).push([id, (s.match(/\d+/g) || []).map(Number).sort((a, b) => a - b).join()]);
}
const BAD = new Set([19453, 19513, 19591, 19689]); // マッキラとナブートの記事は表の形が違い、段を取り違えるので使わない
const out = {}, bad = [], none = []; let same = 0, unk = 0; const seen = new Set();
for (const f of Object.values(F)) {
  if (seen.has(f.u)) continue; seen.add(f.u);
  const t = f.t.slice(f.t.lastIndexOf('リンク') + 1), no = +/(\d+)\.html/.exec(f.u)[1]; let cur = 0;
  for (let i = 0; i < t.length; i++) {
    const id = byJa.get(n(t[i])); if (id && (i < 5 || /^(\d+年|Rare|Ex|メイジャンの試練で|装備Lv|Ｄ|D\d)/.test(t[i + 1] || ''))) { cur = id; continue; }
    if (!/^\d{1,4}→?$/.test(n(t[i])) && !/^(\d{1,4}→)+\s*\d{1,4}$/.test(n(t[i]).replace(/\s/g, ''))) continue;
    let k = i, last = 0; for (; k < t.length && /^(\d{1,4}→?)+$/.test(n(t[k]).replace(/\s/g, '')); k++) last = +n(t[k]).replace(/\s/g, '').split('→').filter(Boolean).pop();
    const l = []; for (; k < t.length && l.length < 6 && !/^(\d{1,4}→?)+$/.test(n(t[k]).replace(/\s/g, '')) && !byJa.has(n(t[k])) && !/。|^\[|第\d+回|\(D\d/.test(n(t[k])) && /[+\-]\d|\d回|^[ＤD]|隔|時々|倍|アフィニティ/.test(t[k]); k++) l.push(t[k]);
    if (l.length && cur && last > 0) { const s = n(l.join(' ')).replace(/^D(?=\+?\d)/, 'Ｄ').replace(/\s+/g, ' '); const g = /^(Ｄ\+\d+) .*類(に|を)/.exec(s), o = (out[cur] = out[cur] || { no, r: [] }); if (g) o.r = o.r.filter(y => !y[2]); o.r.push(g ? [last, g[1], 1] : [last, s]); } // ミシックの武器は、段ごとの「Ｄ+2 ◯◯類に200回…」の最後の段だけ
    i = Math.max(i, k - 1);
  }
}
// 首など、表が無く「試練 No.4429…オーグメント「命中+3 回避+3」がつく」と文で書いてある物
for (const id of IDS) if (!out[id] && F[id]) { const x = F[id].t.join(' '), m = /試練\s*No\.\s*(\d+)/.exec(x), g = /オーグメント「([^」]+)」|「([^」]+[+\-]\d+)」のオーグメント/.exec(x); if (m && g) out[id] = { no: +/(\d+)\.html/.exec(F[id].u)[1], r: [[+m[1], n(g[1] || g[2])]] }; }
const want = new Set(IDS), res = {}, skip = [];
for (const [id, x] of Object.entries(out)) {
  if (!want.has(+id) || BAD.has(+id)) continue; const r = [];
  for (const [tr, s] of x.r) {
    const w = (wiki[tr] || []).find(y => y[0] === +id), v = (s.replace(/^Ｄ\+?\d+\s*/, '').replace(/隔\s*\+?-?\d+/, '').match(/\d+/g) || []).map(Number).sort((a, b) => a - b).join();
    if (!w) { unk++; r.push([tr, s, 0]); } else if (w[1] === v) { same++; r.push([tr, s, 1]); } else if (x.r.filter(y => y[0] === tr).length > 1) bad.push(['捨てた', id, items.get(+id).ja, tr, s].join(' ')); else { r.push([tr, s, 2]); bad.push([id, items.get(+id).ja, tr, s, 'ウィキ ' + w[1]].join(' ')); }
  }
  // 途中の段まで1行ずつ書いてある記事（イングリムなど）は、道すじの最後が分からないので使わない
  const no2 = r.filter(y => y[2] === 2 && !/アフィニティ/.test(y[1])).length; if (x.r.some(y => /☆/.test(y[1])) || (no2 > 2 && no2 > r.length * 0.25)) { skip.push(items.get(+id).ja); continue; }
  if (r.length) res[id] = { no: x.no, r };
}
{ const y = res[19885] && res[19885].r.find(z => z[0] === 3310); if (y && / MP\+10 /.test(y[1])) { y[1] = y[1].replace('MP+10 ', 'MP+100 '); y[2] = 1; } else console.log('直す所が見つからない（辞典が直った？）3310'); } // 辞典の MP+10 は書き間違い（前の段とほかの武器は 100、ウィキも 100）
{ const y = res[19941] && res[19941].r.find(z => z[0] === 3526); if (y && /^Ｄ108 /.test(y[1])) y[1] = y[1].replace('Ｄ108 ', 'Ｄ98 '); else console.log('直す所が見つからない（辞典が直った？）3526'); } // ジムノジプス：辞典の Ｄ108 は書き間違い（元のＤ44＋試練3526の Ｄ+54＝98。ウィキの2ページと英語の別の資料が +54）
// 下の4つは、辞典の武器種ごとの試練の記事（元の値＋足し分）とウィキの同じ番号の試練がそろって別の値だった所（2026-12-31 に照らした）。[品番, 試練番号の並び, 今の文字, 直した文字]
for (const [id, trs, a, b] of [
  [18922, [1652], '隔425', '隔412'], // ヤントック：足し分は無い。隔412 は元から（前の段のダンダー 399＋13 を二重に足した書き間違い）
  [19527, [2223], 'Ｄ86', 'Ｄ88'], // コンドル+1：39＋49
  [19897, [3370, 3373, 3376, 3379, 3382, 3385, 3388, 3391], '隔480', '隔492'], // ナーフヴァルル：480＋12（前の段も +12）
  [19947, [3554], '隔660', '隔600'], // アタクトス：足し分は無い（前の段も同じ）
]) for (const tr of trs) { const y = res[id] && res[id].r.find(z => z[0] === tr); if (y && y[1].includes(a + ' ')) y[1] = y[1].replace(a + ' ', b + ' '); else console.log('直す所が見つからない（辞典が直った？）', id, tr); }
// ゴーデンダッグとマッキラは、辞典の表の「前の試練」の列を試練の番号として読んでいたので、番号を付け直す（性能の文字 → 正しい番号）
for (const [id, no] of [[19380, { '隔-12': 719, '隔-24': 721, '隔-33': 722, '隔+40 時々2回攻撃': 723, 'Ｄ+21 隔+40 時々2回攻撃': 1603, 'Ｄ+1 隔+40 時々2回攻撃': 1605 }], [19455, { 'Ｄ+14 スカルブレイカー:ダメージ+10%': 1642, 'Ｄ+19 ジャッジメント:ダメージ+10%': 1643, 'Ｄ+22 ブラックヘイロー:ダメージ+10%': 1644 }]])
  for (const y of (res[id] || { r: [] }).r) if (no[y[1]]) { y[0] = no[y[1]]; y[2] = 1; } else console.log('番号を付け直せない', id, y.join(' '));
for (const id of IDS) if (!res[id]) none.push(id + ' ' + items.get(id).ja);
fs.writeFileSync('src/augmagian.json', JSON.stringify(res) + '\n');
console.log('品', Object.keys(res).length, '／道すじ', Object.values(res).reduce((a, x) => a + x.r.length, 0), '／ウィキと同じ', same, '・番号が無い', unk, '・違う', bad.length, '／表が無い品', none.length);
for (const [id, x] of Object.entries(res)) for (const y of x.r) if (y[2] === 2) console.log('  違う', id, items.get(+id).ja, y[0], y[1], '／ウィキ', (wiki[y[0]] || []).find(z => z[0] === +id)[1]); console.log('  表の形が違う', skip.join('、')); console.log('  表が無い', none.join('、').slice(0, 1500));
