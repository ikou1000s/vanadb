// 小さな組のオーグメント39品（追加シナリオの選べる防具9・胡蝶のイヤリング・アロイトニックの首10・「とある契約」の武器19）を、FF11用語辞典の装備ごとの記事から src/augrest.json にする
// 4. ウィキだけが根拠の物（misc＝箱・鍵・クエストで出る物の報告された幅、mgw＝メイジャンの試練の最後の試練）と、付く事だけ分かっていて値が分からない物（none）も入れる
// 使い方：node tools/augwiki/rest.mjs <fetch_ffo.mjs の出力.json> <fetch.mjs の出力（ウィキの本文）.json>
// g＝[見出し, 候補の並び]。値が書かれていない候補は「（値は未確認）」にする。首のうち4品は、最大（ランク15）が分からない所がある
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const F = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), items = readLua('data/items.lua'), out = {};
const body = i => F[i].t.slice(F[i].t.lastIndexOf('リンク') + 1), no = i => +/(\d+)\.html/.exec(F[i].u)[1];
const tidy = s => s.normalize('NFKC').replace(/^D(?=[+-])/, 'Ｄ').replace(/~\+/g, '〜+').replace(/~-/g, '〜-').replace(/~/g, '〜').replace(/効果アップ\(([+]\d+%)\)/, '$1').replace(/\(3秒毎に1回復\)/, '').replace('魔法攻撃力アップ', '魔攻').replace('魔法攻撃力', '魔攻').replace('魔法命中率', '魔命').replace(/\s+/g, ' ').trim();
const val = s => { const t = tidy(s).replace('?%ダウン', 'ダウン'); return /\d/.test(t) ? t : `${t.replace('+(%)', '+').replace('+)', ')+')}（値は未確認）`; }; // 「攻-」のような下がる性能もあるので、符号は残す
// 1. 追加シナリオの報酬：2つ選ぶ
for (const [ids, n, box] of [[[11313, 11314, 11315], 27, '石の見る夢'], [[11487, 11488, 11489], 27, '戦慄！モグ祭りの夜'], [[16369, 16370, 16371], 31, 'シャントット帝国の陰謀']]) for (const id of ids) {
  const x = body(id); if (!x.join('').includes(box)) throw new Error('シナリオが違う ' + id); const l = [];
  for (const y of x.slice(x.findIndex(z => /リストから任意選択/.test(z)) + 1)) { if (/一度に複数|一度破棄|^報酬取り直し|^考察/.test(y)) break; if (/[+-]\d/.test(y) || y === '攻+3 ペット:リジェネ') l.push(tidy(y.replace(/ペット:リジェネ$/, 'ペット:リジェネ+1'))); }
  if (l.length !== n) throw new Error('数が違う ' + id + ' ' + l.length); out[id] = { k: 'sel', box, no: no(id), g: [['', l]] };
}
{ const x = body(11697), a = x.indexOf('1つめのオーグメント'), b = x.indexOf('2つめのオーグメント'), l = x.slice(a + 1, b); if (l.length !== 8) throw new Error('耳の数が違う');
  const two = ['潜在能力:リゲイン（武器を抜いている時）', '潜在能力:リフレシュ（武器をしまって立っている時）', '時々自身のTPに比例した攻撃力修正+5%', 'TPボーナス+250', '絶対魔法命中+3%', 'クイックマジック+3%', 'カウンター+3', '全状態異常のレジスト効果アップ+5'];
  for (const y of two) if (!x.includes(y.replace(/（.*）/, ''))) throw new Error('耳の2つめが変わった ' + y); out[11697] = { k: 'sel', box: 'アルタナミッション', no: no(11697), g: [['1つめ', l.map(tidy)], ['2つめ', two]] }; }
// 2. アロイトニック（ランク15・Type A〜C から1つ）。表の並びが記事ごとに違うので、読んだ値を下に書き、その数字が記事にある事を確かめる
const T = { A: 'HP+35', un: '（最大の値は未確認）' };
for (const [id, a, b, c] of [
  [28390, 'HP+15', 'MP+15', 'HP+8 MP+7'], [28391, 'HP+15', 'MP+15', 'HP+8 MP+7'], [28392, 'HP+15', 'MP+15', 'HP+8 MP+7'], [28393, 'HP+15', 'MP+15', 'HP+8 MP+7'],
  [28394, 'HP+35 MP+35', 'HP+35 回避+8 防御+10', 'HP+35 魔防+4'], [28396, 'HP+35 命中+8', 'HP+35 回避+8', 'HP+35 STR+3 DEX+3'], [28399, 'MP+40 INT+3 MND+3', 'MP+40 魔命+3 CHR+3', 'MP+40 ペット:魔攻+5 ペット:魔命+5'],
  [28398, 'MP・魔命' + T.un, 'MP・魔攻' + T.un, '魔命+3 魔攻+3 MP+20'], [28397, 'HP・飛命' + T.un, 'HP・飛攻' + T.un, 'HP・ペット:命中' + T.un], [28395, 'HP・攻' + T.un, 'HP' + T.un, 'HP' + T.un],
]) {
  const x = body(id); if (id > 28393) { for (const y of [a, b, c].join(' ').split(' ')) if (/\d/.test(y) && !x.includes(y)) throw new Error('記事に無い ' + id + y); } else if (!/ A HP\+ 1 .* 15 B MP\+ 1 .* 15 C HP\+ .* 8 MP\+ .* 7 7/.test(' ' + x.join(' '))) throw new Error('表が変わった ' + id);
  out[id] = { k: 'tor', no: no(id), g: [['Type A', a], ['Type B', b], ['Type C', c]].map(([t, s]) => [t, s.includes('（') ? [s] : s.replace('防御', '防').split(' ')]) };
}
// 3. クエスト「とある契約」：報告された幅
for (const id of Object.keys(F).map(Number)) {
  const x = body(id), k = x.findIndex(y => /確認されているオーグメントは以下の表/.test(y)); if (k < 0 || !/とある契約/.test(x.join(''))) continue; const l = [];
  for (const y of x.slice(k + 1)) { if (/。|売却|合成レシピ|^注釈|として|場合|ため|報告|値を|^[^:]*、/.test(y)) break; l.push(val(y)); }
  if (l.length < 4) throw new Error('候補が少ない ' + id + l); out[id] = { k: 'con', no: no(id), g: [['', l]] };
}
if (out[18452]) { const l = out[18452].g[0][1], i = l.findIndex(y => /^ストアTP/.test(y)); if (!/最大で\+16になる破格のストアTP/.test(body(18452).join(''))) throw new Error('竜胆丸の文が変わった'); l[i] = 'ストアTP（最大+16）'; }
// 4. ウィキの値（日本語に直した物）。書いた数字がウィキの本文にある事だけ確かめる
const W = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), wt = id => Object.values(W).find(x => x.ids.includes(id)).text;
const M = [
  [11930, 'クエストの報酬', '被ブレスダメージ-2%｜被魔法ダメージ-1〜2%｜HP+6〜10｜レジストチャーム+1〜3｜ストアTP+4'], [12941, '', 'CHR+1〜6｜レジストブライン+1〜4｜レジストポイズン+1〜（最大は未確認）｜ペット:ヘイスト+1〜4｜よびだす使用間隔-2〜10｜ペット:防+2〜10｜ペット:モクシャ+1〜7'],
  [13641, 'クエスト「アビセアの鷹」の報酬（2回目から）', '忍具の知識+1〜3｜回避+2〜5｜レジストスロウ+1〜2｜レジストパライズ+1〜2｜詠唱中断率1〜7%ダウン'], [15938, '', 'INT+1〜6｜MND+1〜6｜CHR+1〜6｜魔命+1〜2（最大は未確認）｜詠唱中断率ダウン（最大は未確認）｜敵対心+1〜3（最大は未確認）'],
  [15937, '天晶堂のTreasure Coffer', 'ヘイスト+1〜5｜STR+1〜3｜DEX+1〜3｜モクシャ+1〜5｜回避+1〜5｜命中-1〜10'], [16254, '天晶堂のTreasure Coffer', 'CHR+1〜4｜レジストサイレス+1〜2｜耐光-1〜12｜契約の履行使用間隔-1〜2｜ペット:魔攻+1〜2｜HP-1〜5'],
  [16288, '天晶堂のTreasure Coffer', 'STR+1〜2｜DEX+1〜5｜ストアTP+1〜3｜ペット:クリティカルヒット+1〜2%｜命中-1〜4'], [27596, 'ヴェルクの箱', 'キャパシティポイント+10〜50%（必ず付く）｜HP+11〜30｜MP+12〜30｜防+1〜15｜命中+1〜5｜攻+1〜4｜飛命+1〜5｜飛攻+1〜5｜魔攻+1〜5｜STR+1〜3｜DEX+1〜2｜INT+1〜2｜CHR+1〜2｜VIT・AGI・MND（最大は未確認）'],
];
for (const [id, b, s] of M) { const t = wt(id); for (const m of s.matchAll(/\d+/g)) if (!t.includes(m[0])) throw new Error('ウィキに無い数字 ' + id + ' ' + m[0]); out[id] = { k: 'misc', box: b, g: [['', s.split('｜')]] }; }
{ const t = wt(16372), a = 'HP+1〜（最大は未確認）｜耐光+10〜20｜耐闇-10〜20｜レジストチャーム+1〜4｜モクシャ+1〜（最大は未確認）｜ヒーリングHP+1〜4', b = 'CHR+1〜10｜耐光+5〜20｜ヒーリングHP+1〜4｜ヒーリングMP+1〜4｜リフレシュ+1'; if (!/Brygid/.test(t)) throw new Error('16372'); out[16372] = { k: 'misc', box: '', g: [['天晶堂のTreasure Coffer', a.split('｜')], ['クエスト「ブリジッドのファッションチェックIII」', b.split('｜')]] }; } // 耐闇の符号は用語辞典（耐闇-）に合わせた
{ const t = wt(13091); if (!/Amber Key[\s\S]*Water\|\+6[\s\S]*Azure Key[\s\S]*Ranged Attack\]\] \+1~5/.test(t)) throw new Error('13091'); out[13091] = { k: 'misc', box: '', g: [['「黄玉のカギ」で出た物', 'STR+1〜3｜攻+1〜7｜飛攻+1〜7｜ストアTP+1〜2｜命中+1〜4｜耐水+6'.split('｜')], ["「青玉のカギ」で出た物", '飛攻+1〜5｜DEX+1'.split('｜')]] }; }
const G = [[19453, '1604:Ｄに+21 時々2回攻撃|1606:時々2-3回攻撃|1607:Ｄに+32 ダブルアタック+7%'], [19513, '2161:ウェポンスキルのダメージ+10%|2162:ストアTP+13'], [19591, '2568:Ｄに+5 ウェポンスキルのダメージ+10%|2569:TPボーナス+1000|2570:Ｄに+5 ストアTP+15'], [19689, '3001:Ｄに+5 ウェポンスキルのダメージ+10%|3002:TPボーナス+1000|3003:Ｄに+5 ストアTP+15'],
  [19571, '2440:Ｄに+7 ウェポンスキルのダメージ+10%|2441:TPボーナス+1000|2442:Ｄに+7 ストアTP+13'], [19669, '2873:Ｄに+7 ウェポンスキルのダメージ+10%|2874:TPボーナス+1000|2875:Ｄに+7 ストアTP+13'], [19709, '3090:Ｄに+2 ウェポンスキルのダメージ+10%|3091:TPボーナス+1000|3092:Ｄに+2 ストアTP+15'], [18573, '2709:弦楽器スキル+4'],
  [20544, '3644:Ｄに+11 攻+5'], [21187, '3688:Ｄに+5'], [21234, '3692:飛攻+5'], ...[[20631, 3648], [20821, 3660], [20732, 3652], [20769, 3656], [20912, 3668], [20867, 3648], [21001, 3676], [20959, 3672], [21121, 3684], [21048, 3680]].map(([i, n]) => [i, n + ':攻+5'])];
for (const [id, s] of G) { const t = wt(id), g = s.split('|').map(x => { const [n, v] = x.split(':'), l = t.split('\n').find(y => y.includes('Trial ' + n)); if (!l) throw new Error('試練が無い ' + id + ' ' + n); for (const m of v.replace(/Ｄに/, '').matchAll(/\d+/g)) if (!l.replace('twice', '2').includes(m[0])) throw new Error('数字が違う ' + id + ' ' + v + ' ' + l); return ['試練' + n, v.split(' ')]; }); out[id] = { k: 'mgw', g }; }
// 付く事だけ分かっていて、値がどちらの資料にも無い物
for (const [t, x] of Object.entries(W)) { const m = /^==+\s*Augments?\s*==+\s*$/im.exec(x.text); if (!m) continue; const s = x.text.slice(m.index + m[0].length).split(/^==/m)[0].trim(); if (/^\{\{Information Needed\}\}$/i.test(s)) for (const id of x.ids) if (!out[id]) out[id] = { k: 'none' }; }
for (const id of [13206, 15932, 20630, 20826, 19381, 20824, 20530, 20616, 21404, 26735, 26894]) if (!out[id]) out[id] = { k: 'none' };
const c = k => Object.values(out).filter(x => x.k === k).length; if (c('con') !== 19 || c('tor') !== 10 || c('sel') !== 10) throw new Error('数 ' + c('con') + c('tor') + c('sel'));
fs.writeFileSync('src/augrest.json', JSON.stringify(out) + '\n'); console.log('ウィキの値', c('misc'), '・試練', c('mgw'), '・値が分からない', c('none')); for (const [id, x] of Object.entries(out)) if (x.g) console.log(id, items.get(+id).ja, x.k, x.g.map(([t, l]) => t + l.join('｜')).join(' ／ '));
