// 小さな組のオーグメント39品（追加シナリオの選べる防具9・胡蝶のイヤリング・アロイトニックの首10・「とある契約」の武器19）を、FF11用語辞典の装備ごとの記事から src/augrest.json にする
// 使い方：node tools/augwiki/rest.mjs <fetch_ffo.mjs の出力.json>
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
const c = k => Object.values(out).filter(x => x.k === k).length; if (c('con') !== 19 || c('tor') !== 10 || c('sel') !== 10) throw new Error('数 ' + c('con') + c('tor') + c('sel'));
fs.writeFileSync('src/augrest.json', JSON.stringify(out) + '\n'); for (const [id, x] of Object.entries(out)) console.log(id, items.get(+id).ja, x.k, x.g.map(([t, l]) => t + l.join('｜')).join(' ／ '));
