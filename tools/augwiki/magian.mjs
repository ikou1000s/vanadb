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
{ const y = res[18979] && res[18979].r.find(z => z[0] === 1844); if (y && y[1] === 'Ｄ+8') y[1] = 'Ｄ+5'; else console.log('直す所が見つからない（辞典が直った？） 18979 1844'); } // アイムール：ほか2つの資料はＤ+5。同じ段のほかの11本は、辞典と元データが全部一致
// ゴーデンダッグとマッキラは、辞典の表の「前の試練」の列を試練の番号として読んでいたので、番号を付け直す（性能の文字 → 正しい番号）
for (const [id, no] of [[19380, { '隔-12': 719, '隔-24': 721, '隔-33': 722, '隔+40 時々2回攻撃': 723, 'Ｄ+21 隔+40 時々2回攻撃': 1603, 'Ｄ+1 隔+40 時々2回攻撃': 1605 }], [19455, { 'Ｄ+14 スカルブレイカー:ダメージ+10%': 1642, 'Ｄ+19 ジャッジメント:ダメージ+10%': 1643, 'Ｄ+22 ブラックヘイロー:ダメージ+10%': 1644 }]])
  for (const y of (res[id] || { r: [] }).r) if (no[y[1]]) { y[0] = no[y[1]]; y[2] = 1; } else console.log('番号を付け直せない', id, y.join(' '));
// 番号の誤記と抜けの手直し（2026-12-31）。辞典の装備の記事と、武器種ごとの試練の記事（杖の氷・土・水・闇は装備の記事）とウィキを番号で照らし、2つがそろって別の番号・値だった所だけ
// 番号の付け直し：[品番, 性能に含む文字, 今の番号, 正しい番号]（辞典の装備の記事が、前の段の品やほかの品の番号のままだった）
for (const [id, k, a, b] of [
  [18923, 'ペット:魔回避', 1691, 1693], [19668, '魔法命中率ダウン', 2862, 2872],
  [19488, ':防御力ダウン', 2108, 2008], [19488, '魔法防御力ダウン', 2111, 2011], [19488, '魔法命中率ダウン', 2114, 2014],
  [19653, 'ウェポンスキル', 2304, 2737], [19653, 'TPボーナス', 2305, 2738], [19653, 'ストアTP', 2306, 2739],
  ...[2749, 2752, 2755, 2758, 2761, 2764, 2767].map((a, i) => [19869, 'ペット:', a, 3212 + i * 3]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [19877, '追加効果', 3256 + i * 2, 3241 + i * 2]),
]) { const y = res[id] && res[id].r.find(z => z[0] === a && z[1].includes(k)); if (y) { y[0] = b; y[2] = 1; } else console.log('番号を付け直せない（辞典が直った？）', id, a, b); }
for (const [id, tr, a, b] of [[19869, 3215, '命中+15 飛命+16', '命中+16 飛命+16'], [19331, 1160, '飛命+12', '飛命+8']]) { const y = res[id] && res[id].r.find(z => z[0] === tr); if (y && y[1].includes(a)) { y[1] = y[1].replace(a, b); y[2] = 1; } else console.log('直す所が見つからない（辞典が直った？）', id, tr); }
// 抜けていた品と段。Ｄと隔は、ゲーム内の説明文の元の値に足し分を足した合計。途中の段（ゴーデンダッグ 719〜723、マッキラ 1642・1643）は載せない
for (const [id, no, r] of [
  [19380, 19671, [[1603, 'Ｄ50 隔340 時々2回攻撃'], [1605, 'Ｄ30 隔340 時々2回攻撃']]],
  [19453, 20713, [[1604, 'Ｄ51 隔340 時々2回攻撃'], [1606, 'Ｄ30 隔340 時々2-3回攻撃'], [1607, 'Ｄ62 隔340 ダブルアタック+7']]],
  [19455, 20490, [[1644, 'Ｄ54 隔288 ブラックヘイロー:ダメージ+10%'], [1645, 'Ｄ53 隔288 ストアTP+8']]],
  [19513, 20490, [[2161, 'Ｄ56 隔288 ウェポンスキル:ダメージ+10%'], [2162, 'Ｄ56 隔288 ストアTP+13']]],
  [19591, 20490, [[2568, 'Ｄ61 隔288 ウェポンスキル:ダメージ+10%'], [2569, 'Ｄ56 隔288 TPボーナス+1000'], [2570, 'Ｄ61 隔288 ストアTP+15']]],
  [19689, 20490, [[3001, 'Ｄ64 隔288 ウェポンスキル:ダメージ+10%'], [3002, 'Ｄ59 隔288 TPボーナス+1000'], [3003, 'Ｄ64 隔288 ストアTP+15']]],
  [19533, 20554, [[2247, 'Ｄ49 隔600 ウェポンスキル:ダメージ+10%'], [2248, 'Ｄ49 隔600 ストアTP+13']]],
  [19611, 20554, [[2657, 'Ｄ51 隔600 ウェポンスキル:ダメージ+10%'], [2658, 'Ｄ49 隔600 TPボーナス+1000'], [2659, 'Ｄ51 隔600 ストアTP+15']]],
  [19709, 20554, [[3090, 'Ｄ53 隔600 ウェポンスキル:ダメージ+10%'], [3091, 'Ｄ51 隔600 TPボーナス+1000'], [3092, 'Ｄ53 隔600 ストアTP+15']]],
  [19571, 20553, [[2440, 'Ｄ111 隔488 ウェポンスキル:ダメージ+10%'], [2441, 'Ｄ104 隔488 TPボーナス+1000'], [2442, 'Ｄ111 隔488 ストアTP+13']]],
  [19669, 20553, [[2873, 'Ｄ117 隔488 ウェポンスキル:ダメージ+10%'], [2874, 'Ｄ110 隔488 TPボーナス+1000'], [2875, 'Ｄ117 隔488 ストアTP+13']]],
  [19896, 25758, [[3365, 'Ｄ110 隔507 時々2回攻撃'], [3366, 'Ｄ59 隔507 時々2-4回攻撃'], [3367, 'Ｄ132 隔507 ダブルアタック+9']]],
  ...[['ファイア', 19915, 25781, 3475], ['アイス', 19918, 25784, 3500], ['ウィンド', 19921, 25787, 3481], ['アース', 19924, 25790, 3506], ['サンダー', 19927, 25793, 3487], ['ウォータ', 19930, 25796, 3512], ['ライト', 19933, 25799, 3493], ['ダーク', 19937, 25803, 3518]].flatMap(([e, i, n, t]) => { const a = e + 'アフィニティ:'; return [[i, n, [[t, `Ｄ57 隔366 ${a}魔法命中+6 ${a}魔法ダメージ+1 ${a}再詠唱時間-14%`]]], [i + 1, n + 1, [[t + 1, `Ｄ57 隔366 ${a}召喚獣維持費-7 ${a}契約の履行使用間隔-12`]]]]; }),
  [19935, 25801, [[3495, 'Ｄ57 隔366 ケアル回復量+24%']]],
]) res[id] = { no, r: r.map(y => [...y, 1]) };
if (res[19418]) for (const [tr, s] of [[1107, '回避率'], [1111, '命中率'], [1115, '魔法回避率'], [1119, '魔法攻撃力'], [1123, '防御力'], [1127, '魔法防御力'], [1131, '魔法命中率']]) if (!res[19418].r.some(y => y[0] === tr)) res[19418].r.push([tr, `Ｄ39 隔195 追加効果:${s}ダウン+15`, 1]); // キーラ：1103 だけ入っていた
for (const id of IDS) if (!res[id]) none.push(id + ' ' + items.get(id).ja);
fs.writeFileSync('src/augmagian.json', JSON.stringify(res) + '\n');
console.log('品', Object.keys(res).length, '／道すじ', Object.values(res).reduce((a, x) => a + x.r.length, 0), '／ウィキと同じ', same, '・番号が無い', unk, '・違う', bad.length, '／表が無い品', none.length);
for (const [id, x] of Object.entries(res)) for (const y of x.r) if (y[2] === 2) console.log('  違う', id, items.get(+id).ja, y[0], y[1], '／ウィキ', (wiki[y[0]] || []).find(z => z[0] === +id)[1]); console.log('  表の形が違う', skip.join('、')); console.log('  表が無い', none.join('、').slice(0, 1500));
