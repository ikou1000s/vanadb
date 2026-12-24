// ノーグの Oseem が醴泉島（ギアスフェット）の装備39品に付けるオーグメントの上限の表を、FF11用語辞典から読んで src/augoseem.json を作る
// 使い方：node tools/augwiki/fetch_oseem.mjs　（記事を1つだけ読む。毎日の自動作成では動かさない）
// 元は「秘術（報告用）」（38917）。防具25品・武器14品で、それぞれ共通の表。装備ごとの記事には値が無い
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const items = readLua('data/items.lua'), SRC = 'https://wiki.ffo.jp/html/38917.html';
const un = s => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const r = await fetch(SRC, { headers: { 'User-Agent': 'gear-check/1.0' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status);
const t = un((await r.text()).replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<\/?(br|tr|p|div|li|h\d|table)\b[^>]*>/gi, '\n').replace(/<\/t[dh]>/gi, '｜').replace(/<[^>]+>/g, '')).split('\n').map(x => x.trim()).filter(Boolean);
const id = n => { const it = [...items.values()].find(x => x.ja === n); if (!it) throw new Error('品番が無い ' + n); return it.id; };
const ARMOR = [[25640, 25716, 27138, 25840, 27494], [25641, 25717, 27139, 25841, 27495], [25642, 25718, 27140, 25842, 27496], [25643, 25719, 27141, 25843, 27497], [25644, 25720, 27142, 25844, 27498]], HEAD = ['オディシア', 'バロラス', 'ヘルクリア', 'マーリン', 'カイロン'];
ARMOR.forEach((l, i) => l.forEach(n => { if (!items.get(n).ja.startsWith(HEAD[i])) throw new Error('名前が違う ' + n + items.get(n).ja); }));
// 2＝両手武器・1＝片手武器・0＝辞典の「片手武器／両手武器」のどちらか分からない物（格闘・弓・射撃）
const HAND = { スキンフレア: 1, コラーダ: 1, デゲールバラグ: 1, 金糸雀: 1, ガーダ: 1, ザルフィカール: 2, アガノーシェ: 2, オブズチャイン: 2, 冷艶鋸: 2, 鵜丸: 2, グリオアヴァール: 2, カンデムア: 0, テルア: 0, ハリデー: 0 };
const names = /^対象：(カンデムア.*)$/.exec(t.find(x => /^対象：カンデムア/.test(x)))[1].split('、');
if (names.length !== 14 || names.some(n => !(n in HAND))) throw new Error('武器の並びが変わった ' + names);
const cut = t.map((x, i) => (/^付与性能｜/.test(x) ? i : -1)).filter(i => i >= 0); if (cut.length !== 2) throw new Error('表が2つでない');
// [組, 表示, 秘術だけか, 片手1/両手2] にする。「命中&攻」は一緒に付く1つの候補
const GRP = [[/^ペット:/, 'ペット'], [/^(STR|VIT|DEX|AGI|INT|MND|CHR)/, 'ステータス'], [/^(Ｄ|命中|攻|飛命|飛攻|魔命|魔攻|防)/, '武器のＤ・命中・攻・防'], [/契約|召喚獣|ブラッド|リペアー/, 'ペット'], [/ケアル|^魔法ダメージ|魔法効果|マジック|ドレイン|リフレシュ|ファストキャスト|コンサーブMP|詠唱|ファランクス/, '魔法・回復'], [/./, '特殊な性能']];
const table = from => {
  const o = [];
  for (const l of t.slice(from + 1)) {
    const m = /^(.+?)｜\s*(-?\d+)｜?$/.exec(l); if (!m) break;
    const dm = /秘術専用/.test(m[1]) ? 1 : 0, h = /両手武器/.test(m[1]) ? 2 : /片手武器/.test(m[1]) ? 1 : 0, v = m[2]; let n = m[1].replace(/（[^）]*）/g, '');
    // 辞典の「ペット:命中&飛攻」は、英語の資料（BG-wiki）では命中と飛命の組。「攻&飛攻」が別にあるので書き間違いとみて直す
    if (n === 'ペット:命中&飛攻') n = 'ペット:命中&飛命';
    const pet = n.startsWith('ペット:') ? 'ペット:' : '', b = n.slice(pet.length);
    const s = b === '詠唱中断率ダウン' ? `詠唱中断率${v}%ダウン` : b.split('&').map(y => (/[+\-]$/.test(y) ? y + v : v[0] === '-' ? y + v : `${y}+${v}`)).join(' ');
    o.push([GRP.find(g => g[0].test(n))[1], pet + s, dm, h, n]);
  }
  return o;
};
const [a, w] = cut.map(table);
fs.writeFileSync('src/augoseem.json', JSON.stringify({ src: SRC, armor: ARMOR.flat(), weapon: names.map(n => [id(n), HAND[n]]), a, w }) + '\n');
console.log('防具', ARMOR.flat().length, '品', a.length, '種類／武器', names.length, '品', w.length, '種類'); for (const x of [a, w]) for (const g of new Set(x.map(y => y[0]))) console.log(g, x.filter(y => y[0] === g).map(y => y[1] + (y[2] ? '★' : '') + (y[3] || '')).join('｜'));
