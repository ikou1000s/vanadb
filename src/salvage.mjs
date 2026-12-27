// サルベージ・サルベージII → salvage.html（2026-12-28・Addness fc1958b6）
// 元：用語辞典 6979・8105・8104・5898・8106・27701〜27704・8993・3778・12655・27634・27697・14444・15376・15859・16067・15695・15068・13301〜13303。照合は FFXIclopedia「Salvage」「Salvage II」と、遺構ごとの8記事、「Remnants Permit」「Pathos of Alzadaal」。
//     BG Wiki は使っていない。割れた所・片方だけの所は、その場所に書く。真輝管の中身と落とす敵は salvage-cells.html、装備の性能は gear/salvage.html に置き、ここには写さない。
import fs from 'node:fs'; import path from 'node:path'; import { fitTables } from './fittable.mjs';
const S = t => `<span class="nl">（${t}）</span>`, JI = S('用語辞典だけが元'), EN = S('英語の資料だけが元');
const PART = ['頭', '胴', '両手', '両脚', '両足'];
// 旧の装備（用語辞典 14444）：仕上がり → [Lv15, Lv25, Lv35]。部位は PART の順
const OLD = [
  ['アレス', '戦・ナ・暗・竜', ['アレスマスク/エニュオマスク/フォボスマスク/ダイモスマスク', 'アレスキュイラス/エニュオプレート/フォボスキュイラス/ダイモスキュイラス', 'アレスガントレット/エニュオガントレ/フォボスガントレ/ダイモスガントレ', 'アレスフランチャー/エニュオクウィス/フォボスクウィス/ダイモスクウィス', 'アレスソルレット/エニュオレギンス/フォボスサバトン/ダイモスレギンス']],
  ['スカディ', 'シ・獣・狩・コ', ['スカディバイザー/ニョルドマスク/フレイマスク/フレイヤマスク', 'スカディクウィリ/ニョルドジャーキン/フレイジャーキン/フレイヤジャーキン', 'スカディバズバンド/ニョルドグローブ/フレイグローブ/フレイヤグローブ', 'スカディショウス/ニョルドトラウザ/フレイトラウザ/フレイヤトラウザ', 'スカディジャンボー/ニョルドレデルセン/フレイレデルセン/フレイヤレデルセン']],
  ['薄金', 'モ・侍・忍・か', ['薄金総面/星数鉢巻/月数陣鉢/日数兜', '薄金腹巻/星数の衣/月数闘着/日数腹当', '薄金篭手/星数の手甲/月数篭手/日数篭手', '薄金膝甲/星数の袴/月数佩楯/日数の袴', '薄金脛当/星数の脚絆/月数脛当/日数脛当']],
  ['マルドゥク', '白・詩・召', ['マルドゥクティアラ/アヌティアラ/エアティアラ/エンリルティアラ', 'マルドゥクジュバ/アヌダブレット/エアダブレット/エンリルガンビスン', 'マルドゥクダスタナ/アヌゲージ/エアダスタナ/エンリルコッルク', 'マルドゥクシャルワ/アヌブレー/エアブレー/エンリルブレエット', 'マルドゥククラッコ/アヌゲートル/エアクラッコー/エンリルガンビエラ']],
  ['モリガン', '黒・赤・青', ['モリガンコロナル/ネヴァンクラウン/バーブクラウン/マッハクラウン', 'モリガンローブ/ネヴァンローブ/バーブローブ/マッハコート', 'モリガンカフス/ネヴァンカフス/バーブカフス/マッハカフス', 'モリガンスロップス/ネヴァンスロップス/バーブスロップス/マッハスロップス', 'モリガンピガッシュ/ネヴァンサボ/バーブピガッシュ/マッハピガッシュ']],
].map(([n, j, l]) => [n, j, l.map(x => x.split('/'))]);
// 遺構ごとの落とす物（2つの資料で一致）：[層, 相手, Lv, 品]。バフラウのボスの品は、用語辞典には一覧が無く FFXIclopedia が元（ほかの3つの遺構に無い残りの7品とぴったり合う）
const DROP = {
  zh: [['1', 'Poroggo Madame', 15, 'ニョルドマスク・アヌブレー・星数の脚絆・エニュオガントレ・ネヴァンカフス', 'どれか'], ['2', 'Jakko', 15, 'ニョルドジャーキン', '必ず'], ['3 北', 'Poroggo Madame', 15, 'エニュオガントレ・ネヴァンカフス', '全部必ず'], ['4 北', 'Poroggo Madame', 15, 'ニョルドマスク・アヌブレー・星数の脚絆', '全部必ず'], ['5 北', 'Poroggo Madame', 35, '日数篭手・エンリルガンビスン・フレイヤトラウザ', ''], ['6', 'Poroggo Madame', 35, 'エンリルティアラ・ダイモスレギンス・マッハピガッシュ', ''], ['7', 'Battleclad Chariot', 25, '月数陣鉢・月数闘着・フレイグローブ・フォボスクウィス・バーブスロップス・エアクラッコー', '2つ']],
  ar: [['2・5', 'Qiqirn Astrologer', 35, 'ダイモスキュイラス', ''], ['2', 'Princess Pudding', 15, '星数の衣', '必ず'], ['3・4・6', 'Qiqirn Treasure Hunter', 35, 'マッハコート', ''], ['4 南', 'Psycheflayer（大きい1体）', 35, 'マッハクラウン', ''], ['4 北', 'Deviate Bhoot（大きい1体）', 35, 'ダイモスマスク', ''], ['4〜6', 'ギアの仲間', 15, 'エニュオクウィス・ニョルドグローブ・星数鉢巻・アヌゲートル・ネヴァンスロップス', 'まれ'], ['5', 'Archaic Chariot', 35, '日数の袴・エンリルコッルク・フレイヤレデルセン', ''], ['7', 'Armored Chariot', 25, 'フォボスサバトン・フレイトラウザ・月数篭手・エアティアラ・エアダブレット・バーブピガッシュ', '2つ']],
  bh: [['どこでも', 'ふつうの敵', 15, 'エニュオレギンス・ニョルドトラウザ・星数の手甲・アヌティアラ・ネヴァンサボ', 'まれ'], ['1', 'Gate Widow', 35, 'エンリルブレエット・マッハカフス', ''], ['2', 'Skirmish Pephredo', 35, '日数脛当・フレイヤマスク', ''], ['3', 'Zebra Zachary', 35, 'ダイモスガントレ・フレイヤマスク', ''], ['3', 'Demented Jalaawa', 15, 'アヌダブレット', '必ず'], ['4', 'Peryton', 35, 'エンリルブレエット・フレイヤジャーキン', ''], ['5', 'Long-Bowed Chariot', 25, 'フォボスマスク・フォボスキュイラス・フレイレデルセン・月数佩楯・エアダスタナ・バーブクラウン・バーブローブ', '2つ']],
  si: [['1 西', 'Hammerblow Majanun', 35, '日数兜', ''], ['2 北西', 'Dekka', 15, 'ニョルドレデルセン', '必ず'], ['2 北西', 'Dekka', 35, 'エンリルガンビエラ', ''], ['2 南東', 'Powderkeg Yanadahn', 15, '星数の袴', '必ず'], ['2 南東', 'Powderkeg Yanadahn', 35, 'マッハスロップス', ''], ['3 北', 'Gyroscopic Gear', 15, 'アヌゲージ', '必ず'], ['3 北', 'Gyroscopic Gear', 35, 'フレイヤグローブ', ''], ['3 北', 'Don Poroggo', 15, 'エニュオプレート・ネヴァンローブ', '全部必ず'], ['3 東', 'Gyroscopic Gears', 15, 'エニュオマスク', '必ず'], ['3 東', 'Gyroscopic Gears', 35, 'ダイモスクウィス', ''], ['4 東', 'Citadel Chelonian', 15, 'ネヴァンクラウン', '必ず'], ['4 東', 'Citadel Chelonian', 35, '日数腹当', ''], ['5', 'Long-Armed Chariot', 25, 'フォボスガントレ・フレイマスク・フレイジャーキン・月数脛当・エアブレー・バーブカフス', '2つ']],
};
const AREA = { zh: ['ゼオルム遺構', 73, 7], ar: ['アラパゴ遺構', 74, 7], bh: ['バフラウ遺構', 75, 5], si: ['銀海遺構', 76, 5] }, KEYS = Object.keys(AREA);
// 新（-II）：色の図案 → [新しい装備, 打ち直し, 45装備（部位の順）]。ボスの45装備（用語辞典の一覧）。MORE2＝FFXIclopedia だけにある品、ONLY2＝用語辞典だけにある品
const PLAN = [['赤', 'ケール', 'アレス', 'アテーマスク・アテーキュイラス・アテーガントレット・アテーフランチャー・アテーソルレット', '戦・ナ・暗・竜'], ['青', 'シギュン', 'スカディ', 'イジマスク・イジジャーキン・イジグローブ・イジトラウザ・イジレデルセン', 'シ・獣・狩・コ・踊・剣'], ['黄', '沢瀉', '薄金', '源太兜・源太腹当・源太篭手・源太の袴・源太脛当', 'モ・侍・忍・か'], ['緑', 'ナブー', 'マルドゥク', 'ナムルーティアラ・ナムルージュバ・ナムルーダスタナ・ナムルーシャルワ・ナムルークラッコ', '白・詩・召'], ['紫', 'フェア', 'モリガン', 'ネイトクラウン・ネイトコート・ネイトカフス・ネイトスロップス・ネイトピガッシュ', '黒・赤・青・学・風']];
const NEED = [['新しい装備', [10, 15, 12, 12, 10], 'アトルガン霊銀貨', 15], ['旧の装備の打ち直し', [40, 50, 45, 45, 40], 'アトルガン黄金貨', 15]];
const L45 = {
  zh: 'アテーマスク・アテーガントレット・アテーフランチャー・イジジャーキン・イジトラウザ・イジレデルセン・源太兜・ナムルージュバ・ナムルークラッコ・ネイトカフス',
  ar: 'アテーキュイラス・イジマスク・イジグローブ・源太篭手・源太の袴・源太脛当・ナムルーティアラ・ネイトコート・ネイトスロップス・ネイトピガッシュ',
  bh: 'アテーマスク・アテーガントレット・アテーフランチャー・アテーソルレット・イジマスク・イジジャーキン・イジレデルセン・源太腹当・ナムルーダスタナ・ナムルーシャルワ・ナムルークラッコ・ネイトクラウン・ネイトコート・ネイトカフス・ネイトスロップス',
  si: 'アテーキュイラス・アテーソルレット・イジグローブ・イジトラウザ・源太兜・源太腹当・源太篭手・源太の袴・源太脛当・ナムルーティアラ・ナムルージュバ・ナムルーダスタナ・ナムルーシャルワ・ネイトクラウン・ネイトピガッシュ',
}, MORE2 = { zh: '源太篭手', si: 'ネイトスロップス' }, ONLY2 = { si: '源太脛当' };
// 図案を落とすNM：[層, NM, 色（必ず）, 色（出ないこともある）, 出し方]。色は2つの資料で一致（違う所は出し方の欄に書く）
const NM2 = {
  zh: [['1', 'Poroggo Comtesse', '赤', '', '4つの区画のどれか1つで、敵を全部倒す'], ['2', 'Archaic Gear', '青', '', '着いた部屋の敵を全部倒す。中央への扉を開ける前に倒します' + EN], ['3 東か西', 'Archaic Gears', '赤', '青', '2つ目の部屋の門が呼ぶ。東と西のどちらか1回だけ'], ['3 北', 'Poroggo Comtesse', '赤', '青', '北のワープの扉を開ける。南の扉は閉まる'], ['3 南', 'Archaic Gear', '青', '赤', '南のワープの扉を開ける。北の扉は閉まる'], ['5 北', 'Mamool Ja Antiquary', '青', '', '行き止まりの部屋の門が呼ぶ'], ['5 南', 'Mamool Ja Backstabber', '赤', '', '行き止まりの部屋の門が呼ぶ'], ['5', 'Battleclad Chariot', '赤', '青', '途中の Archaic Chariot を3体とも倒す']],
  ar: [['1', 'Chigoe Stinger', '青', '', '4つの区画のどれか1つの通路に、初めからいる。その区画の敵を全部倒すと、戦えるようになる'], ['2', 'Archaic Gear', '赤', '', '着いた部屋の Lamia と Merrow を倒し、通路に出るギア4体を倒す。中央のワープの部屋に出る'], ['3 東', 'Acrolith', '青', '赤', '東の小部屋3つのどれかに、初めからいる'], ['3 北', 'Archaic Gear', '赤', '青', '大部屋のギアを倒す。北のワープの部屋に出る'], ['3 南', 'Chigoe Stinger', '青', '赤', '大部屋のギアを倒す。南のワープの部屋に出る。北のギアとは、どちらか片方だけ'], ['4', 'Acrolith', '青', '赤', '小部屋の Acrolith を2体とも倒す'], ['4 北', 'Lamia Spoliator', '赤', '', '西の大部屋の Lamia Dartist と Lamia Fatedealer を、2体ずつ全部倒す'], ['4 南', 'Qutrub Devourer', '青', '', '南の大部屋の Qutrub のうち、片手剣を持つ4体（暗黒騎士）を倒す']],
  bh: [['1 東', 'Throat Tearer Tregotroq', '黄', '', '北の長い部屋の Moblin Armsman を、決まった時間の中で倒す'], ['1 西', 'Silent Smotherer Silak', '緑', '', '北の長い部屋の Moblin Poniardman を、決まった時間の中で倒す'], ['1', 'Smouldering Dahak', '黄', '緑', 'ワープの前の Dahak を倒してから、ワープの部屋の扉を開ける'], ['2 中央', 'Troll Occultist', '黄', '緑', '東か西の扉を開ける'], ['2 北東', 'Troll Spellbinder', '緑', '', '通路の Troll Cameist を先に倒してから、東の扉、北東の扉を開ける。英語の資料では、黄が出ることもある'], ['2 南東', 'Troll Pugilist', '緑', '黄', '同じく、Troll Stoneworker を先に倒す'], ['2 北西', 'Troll Guardian', '黄', '', '同じく、Troll Gemologist を先に倒す。英語の資料では、緑が出ることもある'], ['2 南西', 'Troll Huntsman', '紫', '', '同じく、Troll Smelter を先に倒す'], ['4 東', 'Archaic Gear', '黄', '緑', 'ギア2体を、浮いている高さが低い方から順に倒す'], ['4 東', 'Acrolith', '黄', '緑', 'Acrolith を2体とも倒す'], ['4 西', 'Archaic Gears', '緑', '黄', '3連のギア2体を、同時に倒す'], ['4 西', 'Acrolith', '緑', '黄', 'Acrolith を2体とも倒す']],
  si: [['1 東', 'Apkallu Avenger', '緑', '', '内側の脇道で、通路をふさぐ門2体と、呼ばれた敵を倒す'], ['1 西', 'Voracious Carrion', '紫', '', '内側の脇道で、通路をふさぐ門2体と、呼ばれた敵を倒す'], ['1', 'Seafarer Piliproon', '紫', '', '東西の道が合わさる手前の門と、呼ばれた敵を全部倒す'], ['2 中央', 'Fomor Windwalker', '紫', '', '回廊の門をリンクさせて出したモンクの Fomor 3体を倒す'], ['2 東', 'Quickdirk Kahladijn', '紫', '', '南北に分かれる所で、部屋をふさぐ門と、呼ばれた敵を倒す'], ['2 西', 'Stoneplate Ghalimad', '緑', '', '南北に分かれる所で、部屋をふさぐ門と、呼ばれた敵を倒す'], ['3 北', 'Lunatic Psycheflayer', '緑', '', '大部屋の、動かない門が呼ぶ'], ['3 南', 'Argent-eyed Orobon', '紫', '', '大部屋の、動かない門が呼ぶ'], ['3 東か西', 'Long-Armed Chariot', '紫', '緑', '四隅の門が呼ぶ3連のギアのうち、当たりの1体を倒す。東と西のどちらか1回だけ']],
};
// アレキサンドライトの層ごとの数（用語辞典 27701〜27704）：[層, 一番多い時, 必ず出る数]
const ALEX = { zh: [[3, 2, 2], [4, 18, 9], [5, 27, 8], [6, 40, 17]], ar: [[2, 4, 0], [3, 1, 0], [5, 76, 32], [6, 16, 8]], bh: [[3, 84, 30], [4, 11, 6]], si: [[3, 40, 8], [4, 49, 22]] };
export function writeSalvage({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }) {
  const bad = t => { throw new Error('サルベージ：' + t); }, rel = 'salvage.html', sp = s => s.split('・');
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, ext = (h, t) => `<a href="${h}" rel="noopener" target="_blank">${t}</a>`, wi = (i, t) => ext(`https://wiki.ffo.jp/html/${i}.html`, t), fx = (p, t) => ext(`https://ffxiclopedia.fandom.com/wiki/${p}`, t);
  const by = new Map(); for (const [i, x] of items) if (x.ja && !by.has(x.ja)) by.set(x.ja, i);
  const il = (s, t) => { const i = by.get(s); if (!i) bad('品が無い ' + s); return a(`item/${i}.html`, esc(t || s)); }, ils = l => l.map(x => il(x)).join('・');
  const lua = f => fs.readFileSync(path.join(DATA, f), 'utf8'), has = (f, w) => { const s = lua(f); return x => { if (!s.includes(`ja="${x}"`)) bad(w + 'が無い ' + x); return x; }; };
  const ki = has('key_items.lua', 'だいじなもの'), zn = has('zones.lua', 'エリア'), K = s => `「${ki(s)}」`;
  const zone = (z, name) => { const f = path.join(SITE, 'maps', z + '.html'); if (!fs.existsSync(f) || !fs.readFileSync(f, 'utf8').includes(name)) bad('エリアが合わない ' + z + name); return a(`maps/${z}.html`, name); };
  KEYS.forEach(k => { zn(AREA[k][0]); il(AREA[k][0].replace('遺構', '') + 'のカード'); }); const ruins = zn('アルザダール海底遺跡群');
  // 歯止め：25か所×3つのパーツが、4つの遺構のどれか1つだけに、過不足なく入っているか
  const LV = [15, 25, 35], at = new Map(); for (const k of KEYS) for (const [, , lv, l] of DROP[k]) for (const x of sp(l)) { const o = at.get(x); if (o && (o[0] !== k || o[1] !== lv)) bad('2つの遺構かLvに出ている ' + x); at.set(x, [k, lv]); }
  const parts = OLD.flatMap(([, , l]) => l.flatMap(r => r.slice(1).map((x, i) => [x, LV[i]]))); if (parts.length !== 75 || new Set(parts.map(p => p[0])).size !== 75 || at.size !== 75) bad(`パーツの数が変わった ${parts.length}・${at.size}`);
  for (const [x, lv] of parts) { il(x); if (!at.has(x)) bad('出る遺構が無い ' + x); if (at.get(x)[1] !== lv) bad('Lvが合わない ' + x); if (items.get(by.get(x)).level !== lv) bad('データのLvと合わない ' + x); }
  // 同じ順番（Lv15→25→35 の遺構）でまとめる。4通りになるはず
  const ROUTE = new Map(); for (const [n, , l] of OLD) l.forEach((r, i) => { il(r[0]); const w = r.slice(1).map(x => at.get(x)[0]).join('>'); if (!ROUTE.has(w)) ROUTE.set(w, []); ROUTE.get(w).push([r[0], i]); });
  if (ROUTE.size !== 4 || [...ROUTE.values()].flat().length !== 25) bad('遺構の組み合わせが変わった ' + [...ROUTE.keys()]);
  // -II の歯止め
  const all45 = PLAN.flatMap(p => sp(p[3])); if (all45.length !== 25 || PLAN.some(p => sp(p[3]).length !== 5)) bad('45装備の数が変わった'); all45.forEach(x => { il(x); if (items.get(by.get(x)).level !== 45) bad('45装備のLvが違う ' + x); });
  const got45 = new Set(KEYS.flatMap(k => sp(L45[k]))); if (KEYS.map(k => sp(L45[k]).length).join() !== '10,10,15,15' || got45.size !== 25 || all45.some(x => !got45.has(x))) bad('ボスの45装備が合わない');
  const plan = c => il(c + 'の図案', c); PLAN.forEach(p => plan(p[0])); const ALL = KEYS.map(k => ALEX[k].reduce((t, r) => [t[0] + r[1], t[1] + r[2]], [0, 0])); if (ALL.map(r => r.join('/')).join() !== '87/36,97/40,95/36,89/30') bad('アレキサンドライトの合計が変わった ' + ALL.join('|'));
  const nNM = KEYS.reduce((t, k) => t + NM2[k].length, 0); if (KEYS.map(k => NM2[k].length).join() !== '8,8,12,9') bad('図案のNMの数が変わった');
  const g = (h, rows, c = 'grid') => `<div class="tw"><table class="${c}"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const dl = (h1, h2, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${rows.map(([x, t]) => `<div class="r"><div class="c-n"><b>${x}</b></div><div class="c-fx">${t}</div></div>`).join('')}</div>`;
  const J = k => AREA[k][0], card = k => il(J(k).replace('遺構', '') + 'のカード'), alx = il('アレキサンドライト'), mom = il('木綿の巾着【金緑石】'), ama = il('亜麻の巾着【金緑石】');
  const drops = k => dl('層・相手', '落とす装備', DROP[k].map(([f, n, lv, l, m]) => [`${f === 'どこでも' ? '' : '第'}${f.replace(/^([\d・〜]+)/, '$1層')} ${esc(n)}`, `Lv${lv}：${ils(sp(l))}${m ? `（${m}）` : ''}`]));
  const nms = k => dl('層・NM', '図案と、出し方', NM2[k].map(([f, n, c, d, t]) => [`第${f.replace(/^(\d)/, '$1層')} ${esc(n)}`, `${plan(c)}${d ? `（${plan(d)}が出ることもあります）` : ''}<br>${t}`]));
  const boss = k => `${ils(sp(L45[k]))}${MORE2[k] || ONLY2[k] ? `<p class="note">${[MORE2[k] && `${il(MORE2[k])}は、英語の資料にだけあります。`, ONLY2[k] && `${il(ONLY2[k])}は、用語辞典にだけあります。`].filter(Boolean).join('')}</p>` : ''}`;
  const lamp = rows => dl('敵', '倒すと解ける物', rows);
  const html = head(`サルベージの進め方と装備｜謎の証文・4つの遺構・NMの出し方・-IIの図案｜${SITE_SHORT}`, 'FF11のサルベージのまとめ。旧と-IIの違い、謎の証文のもらい方と待ち時間、4つの遺構への行き方、制限の解き方、NMとボスの出し方と落とす装備、図案の枚数、アレキサンドライトの出る所を表にしました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ${a('contents.html', 'バトルコンテンツ')} › サルベージ</p><h1>サルベージの進め方と装備</h1>
<p class="lead">装備・魔法・アビリティなどを封じられた状態で遺構に入り、制限を解きながら上の層へ進むコンテンツです。遺構は4つあり、それぞれに、前からある物（旧）と、レベルの高い「-II」があります。</p>
<nav class="bands"><a href="#diff">旧と-IIの違い</a><a href="#enter">入るまで</a><a href="#rule">中での決まり</a><a href="#part">パーツの出る所</a>${KEYS.map(k => `<a href="#${k}">${J(k)}</a>`).join('')}<a href="#two">-IIの決まり</a>${KEYS.map(k => `<a href="#${k}2">${J(k)}-II</a>`).join('')}<a href="#alex">アレキサンドライト</a><a href="#make">装備の仕上げ</a><a href="#history">変わった所</a></nav>
<h2 id="diff" data-a="サルベージとサルベージIIの違い・新サルベージ・旧サルベージ・サルベージII・Salvage II">旧と-IIの違い</h2>
${g(['', '旧', '-II'], [
    ['レベル', '65以上', '96以上'],
    ['人数', '1〜18人', '1〜18人'],
    ['時間', '100分。延びません', '100分。延びません'],
    ['制限の解き方', `敵が落とす${a('salvage-cells.html', '真輝管')}を使う`, '敵を倒すと解ける。Runic Lamp でも解ける'],
    ['初めの10個', '宝箱に入った真輝管10個', 'Runic Lamp で10回'],
    ['薬の入った宝箱', '出る', `出ない${JI}`],
    ['落とす装備', 'Lv15・25・35のパーツ', 'Lv45のパーツと、図案'],
    ['仕上がる装備', 'Lv75の5種類', 'Lv99の10種類'],
    ['頼む相手', 'Ghanraam', 'Mrohk Sahjuuli'],
  ])}
<p>入る条件と、証文は同じです。場所も同じで、敵と進み方がちがいます。</p>
<h2 id="enter" data-a="サルベージの条件・サルベージの行き方・サルベージの入り方・謎の証文・Zasshal・Remnants Permit・Gilded Gateway・サルベージ ソロ・サルベージ 待ち時間">入るまで</h2>
<ol><li>${a('mission/toau.html', 'アトルガンミッション')}を「賓客の資格」まで終えます。</li><li>${a('mission/assault.html', 'アサルト')}で、作戦戦績を500ためます。</li><li>${zone(50, 'アトルガン白門')}（K-9）の <b>Zasshal</b> から、${K('謎の証文')}をもらいます。<b>入る人の全員が、1つずつ要ります。</b></li><li>${ruins}から、行きたい遺構の入口へ進みます。</li><li>全員が扉（Gilded Gateway）の近くに集まり、1人が扉を調べて入ります${EN}。</li></ol>
<ul><li>戦績は、1つの作戦領域の分だけで500要ります。足し合わせることはできません。人によって、使う領域がちがっても入れます。</li><li>証文は、遺構に入るとなくなります。使うまでは、なくなりません。</li><li>証文があれば、${ruins}に入る時の${il('アトルガン白銀貨')}1枚は要りません。山猫大尉になっていれば、証文が無くても要りません${JI}。</li><li>1人でも真輝管を持っていると、全員が入れません。前の残りは、先に捨てます。</li><li>証文が無い人が扉の近くにいる時や、遺跡の中に扉から離れた仲間がいる時も、入れません${EN}。</li><li>使っている組が先にいても、入れます。別々の部屋が作られます。</li></ul>
<h3 id="wait">次の証文をもらえるまで</h3>
${dl('持ち物・場所', '間隔', [
    ['ふつう', '地球時間の1日に1回。日本時間の0時に変わります。<b>数えるのは、入った日ではなく、もらった日です。</b>前の日までにもらった証文なら、使ってすぐに次をもらえます'],
    [K('星唄の煌めき【三奏】') + 'がある', '<b>資料が割れています。</b>用語辞典の「謎の証文」は、ヴァナ・ディールの1日に1回。英語の資料は、地球時間で1時間。ヴァナ・ディールの1日は、地球時間で57分36秒です'],
    ['アラパゴ遺構と、アラパゴ遺構-II', '<b>入れるのは、地球時間の1日に1回だけです。</b>【三奏】があっても変わりません'],
  ])}
<h3 id="way">4つの入口への行き方</h3>
<p>一番の近道は、${ruins}のナイズル島監視哨です。ここへは、${zone(50, 'アトルガン白門')}の移送の幻灯から飛べます。先に一度、歩いて行って開けておきます。監視哨のある地図から、4つの遺構の入口へワープがあります${JI}。</p>
${g(['遺構', '監視哨の地図のワープ', '歩いて入る時の外の入口'], [
    [J('zh'), '（G-9）', `${zone(52, 'バフラウ段丘')}の北西の離島（タンジャナ小島）。用語辞典は（F-5）、英語の資料は（G-5）`],
    [J('ar'), '（G-8）', `${zone(79, 'カダーバの浮沼')}のドゥブッカ島（G-10）`],
    [J('bh'), '（H-9）', `${zone(52, 'バフラウ段丘')}（F-6）`],
    [J('si'), '（H-8）', `${zone(79, 'カダーバの浮沼')}のアズーフ島。用語辞典は（J-10）、英語の資料は（I-10）`],
  ])}
<ul><li>遺跡の中のワープは、白く光る方がナイズル島監視哨の側、青く光る方が遠い側です${JI}。</li><li>移送の幻灯で監視哨へ飛ぶ時は、証文とは別に、${K('移送の幻灯使用許可証')}がいつもどおり要ります${EN}。</li></ul>
<h2 id="rule" data-a="アルザダールパトス・エンカンバー・オブリビセンス・インペア・オメルタ・デビリテート・Socket・Slot・サルベージ 制限・サルベージ 退出">中での決まり</h2>
<p>入ると、全員に20個の制限（アルザダールパトス）が一度にかかります。1つずつ解いていきます。</p>
${g(['制限', '数', '中身'], [
    ['エンカンバー', 8, '装備ができない（武器と盾・遠隔と矢弾・頭と首・胴・両手・両脚と両足・腰と背・耳と指）'],
    ['オブリビセンス', 1, 'サポートジョブが使えない'],
    ['インペア', 1, 'アビリティとウェポンスキルが使えない'],
    ['オメルタ', 1, '魔法が使えない'],
    ['デビリテート', 9, 'STR・DEX・VIT・AGI・INT・MND・CHR・HP・MPが下がる'],
  ])}
<ul><li>どの真輝管がどの制限を解くかは、${a('salvage-cells.html', '真輝管の一覧')}にあります。</li><li>層の奥のワープは、<b>1人が触ると、全員が次の層へ進みます。</b>戦闘不能の人も一緒です${EN}。HPとMPは全快します。</li><li>左右に分かれる所は、片方の扉を開けると、もう片方が閉まる造りが多くあります。どちらへ行くかで、敵とNMが変わります。</li><li>ペットにも、主人と同じ制限がかかります${JI}。</li><li>経験値は入りません。戦闘不能になると減ります${EN}。</li><li>ボスを倒しても、外には出ません。出口のワープに乗るか、入った時にもらう帰巣蛍で出ます。どちらで出ても、もらえる物は変わりません。</li></ul>
<h3 id="cell">旧の真輝管と宝箱</h3>
<ul><li>入ってすぐの宝箱に、10個入っています。中身は、武器2・魔法1・サポートジョブ1・アビリティ1と、魔法かアビリティが1。残りは、HP・MP・遠隔・胴から2、ほかの装備と能力値から2です${EN}。</li><li>真輝管は、トレードで渡せます${EN}。</li><li>敵が残す宝箱には、薬などが入っています。同じ品は1人1つまでで、外には持ち出せません。</li><li><b>Socket</b> に同じ真輝管を1〜5個トレードすると、NMが出ます。倒すと、入れた数の2倍もらえます。</li><li><b>Slot</b> に、別の遺構のカードを1枚トレードすると、Lv15の胴を落とすNMが出ます。</li></ul>
${g(['遺構', 'Socket のNM', 'Slot に入れるカード', 'Slot のNM'], [
    [J('zh'), '第2層 北東 Poroggo Madame', card('si'), '第2層 北西 Jakko'],
    [J('ar'), '第2層 南西 Vile Wahzil', card('bh'), '第2層 南東 Princess Pudding'],
    [J('bh'), '第2層 Flux Flan', card('ar'), '第3層 中央 Demented Jalaawa'],
    [J('si'), '第2層 北西 Gakke', card('zh'), '第3層 北 Don Poroggo'],
  ])}
<p>カードは、名前の付いた遺構の、ギア・チャリオット・ランパート（門の形の敵）が、まれに落とします${JI}。</p>
<h2 id="part" data-a="サルベージ装備 どこ・15装備・25装備・35装備・${OLD.map(o => o[0] + '一式').join('・')}">旧のパーツの出る所</h2>
<p>Lv75の装備1つに、Lv15・25・35のパーツが1つずつ要ります。<b>3つのパーツは、どれも別の遺構から出ます。</b>組み合わせは4通りです。</p>
${g(['仕上がる装備', 'Lv15', 'Lv25（ボス）', 'Lv35'], [...ROUTE].map(([w, l]) => [l.map(([x]) => il(x)).join('・'), ...w.split('>').map(k => a(rel + '#' + k, J(k)))]))}
<p>ボスは、下の表のパーツの中から2つを必ず落とします。同じ物が2つのこともあります${JI}。Lv35のパーツは、必ず出るわけではありません。</p>
<h2 id="zh" data-a="ゼオルム遺構・Zhayolm Remnants・Poroggo Madame・Jakko・Battleclad Chariot・ゼオルムのカード">ゼオルム遺構（全${AREA.zh[2]}層）</h2>
<p>NMの出し方に、時間や制限の解き方がからむ遺構です。装備を落とすのは、NMとボスだけです。</p>
${dl('層', '進み方と、NMの出し方', [
    ['第1層', '4つの区画があり、奥のワープで上がります。<b>誰も真輝管を使わないまま</b>、1つの区画の敵を全部倒すと、始めの宝箱の所に Poroggo Madame が出ます。英語の資料では、全部倒すと出る Poroggo Gent も、使わないまま倒します'],
    ['第2層', `着いた部屋のマムージャを倒すと、ほかの3つの部屋への扉が開きます${EN}。北西の Slot に${card('si')}を入れると、Jakko が出ます`],
    ['第3層', '北か南へ進みます。その道のマムージャとランパートを全部倒すと、Poroggo Madame が出ます。装備を落とすのは北だけです。南は、HPとMPの真輝管を5つずつ落とします'],
    ['第4層', '着くまでの時間で、Poroggo Madame が出ます。北は、入ってから30分以内です。南は、用語辞典は45分以内、英語の資料は47分以内（確認が要る、とあります）で、装備は落としません。上がり方は、下の「曜日と門」を見ます'],
    ['第5層', '制限を全部解いた人がいると、Poroggo Madame が出ます。北は3人以上、南は1人以上です。装備を落とすのは北だけです'],
    ['第6層', `下の層のNMを4体倒してあると、Poroggo Madame が出ます。Jakko も1体に数えます。第7層への扉は、Archaic Chariot と、その時に出るギアを全部倒すと開きます${EN}`],
    ['第7層', 'ボスの Battleclad Chariot がいます'],
  ])}
<h3 id="day">第4層の、曜日と門</h3>
<p class="note">英語の資料だけが元です。</p>
<p>4体のランパートのうち、当たりを倒すと、第5層へ上がれます。当たりは、遺構に入ったヴァナ・ディールの曜日で決まります。違う物を倒すと、同じ層の始めにもどります。</p>
${g(['入った曜日', '倒すランパート'], [['火・土', 'First Rampart'], ['水・風', 'Second Rampart'], ['氷・雷', 'Third Rampart'], ['光・闇', 'Fourth Rampart']])}
<h3 id="zh-drop">落とす装備</h3>
${drops('zh')}
<h2 id="ar" data-a="アラパゴ遺構・Arrapago Remnants・Qiqirn Astrologer・Qiqirn Treasure Hunter・Princess Pudding・Armored Chariot・アラパゴのカード">アラパゴ遺構（全${AREA.ar[2]}層）</h2>
<p>ほかの遺構より、真輝管が出にくい遺構です。サポートジョブの真輝管は、後ろの層までほとんど出ません。</p>
${dl('層', '進み方と、NMの出し方', [
    ['第1層', `4つの区画があります。1つの扉を開けると、ほかの3つは閉まります${JI}。ラミアとメローを合わせて10体倒すと、入口の近くにランパートが出ます`],
    ['第2層', `中央の部屋から上がります。途中の通路に、Qiqirn Astrologer がいます。南東の Slot に${card('bh')}を入れると、Princess Pudding が出ます`],
    ['第3層', '西（南）と東（北）に分かれます。ワープの部屋に、Qiqirn Treasure Hunter がいます。次の層で、西は Psycheflayer、東は Deviate Bhoot のNMに会えます'],
    ['第4層', '南の端に Psycheflayer、北の端に Deviate Bhoot のNMがいます。同じ名前の敵より、体が大きい1体です。ワープの部屋に、Qiqirn Treasure Hunter もいます'],
    ['第5層', '<b>ワープの部屋の扉を開けると</b>、Qiqirn Astrologer と Archaic Chariot が出ます'],
    ['第6層', '大部屋の敵を全部倒すと、扉が開きます。ランパートが呼ぶ木も倒します。<b>7分以内に倒し切ると</b>、Qiqirn Treasure Hunter が2体出ます'],
    ['第7層', 'ボスの Armored Chariot がいます'],
  ])}
<ul><li>キキルンのNMは、攻撃されると逃げます。Qiqirn Astrologer は、次の層へのワープに着くと、いなくなります${EN}。</li></ul>
<h3 id="ar-drop">落とす装備</h3>
${drops('ar')}
<h2 id="bh" data-a="バフラウ遺構・Bhaflau Remnants・Dormant Rampart・Reactionary Rampart・千本ノック・バフノック・Mad Bomber・Long-Bowed Chariot・バフラウのカード">バフラウ遺構（全${AREA.bh[2]}層）</h2>
<p>第1〜4層で条件をみたすと、<b>Dormant Rampart</b> が出ます。調べると別の部屋へ飛び、<b>Reactionary Rampart</b> が敵を呼び続けます。その中に、まれにNMがまじります。NMは、1体も出ないこともあります。</p>
${dl('層', 'Dormant Rampart の出し方と、まじるNM', [
    ['第1層', 'Mad Bomber を、自爆する前に倒します。見つかってから75秒くらいで自爆します。<br>NMは Gate Widow'],
    ['第2層', '中央の小部屋の Empathic Flan 4体を、<b>頭にトゲが出た状態で</b>全部倒します。物理で攻撃すると、トゲが出ます。魔法のダメージが続くと、消えます。南北の2体は魔法、東西の2体は物理がよく効きます。<br>NMは Skirmish Pephredo'],
    ['第3層', '東西の大部屋に1体ずついる3連のギア（Archaic Gears）を、同時に倒します。数秒のずれなら平気です。<br>NMは Zebra Zachary'],
    ['第4層', '1つだけのギア（Archaic Gear）10体を、全部倒します。見つかるか、リンクすると逃げます。英語の資料では、戦い始めて60秒たっても逃げます。気づかれない所から、遠隔攻撃などで釣ります。<br>NMは Peryton'],
    ['第5層', 'ボスの Long-Bowed Chariot がいます。第4層のギア10体を倒しておくと、ボスの「ホーミングミサイル」が弱くなります'],
  ])}
<ul><li>Reactionary Rampart は、呼ぶたびに自分のHPが減ります。なぐると早く終わるので、範囲攻撃に巻きこみません。</li><li>第3層の中央の Slot に${card('ar')}を入れると、Demented Jalaawa が出ます。</li><li>2013年3月から、呼ばれるふつうの敵も、まれにLv35のパーツを落とします${JI}。英語の資料では、第3層の Colibri は何も落としません。</li><li>第4層の Archaic Chariot は、西で倒すとボスの守りが、東で倒すとボスの攻撃が弱くなります${EN}。</li></ul>
<h3 id="bh-drop">落とす装備</h3>
${drops('bh')}
<p class="note">ボスのパーツの一覧は、英語の資料が元です。用語辞典の「サルベージ装備」にあるLv25のうち、ほかの3つの遺構で出ない残りの7つと、ぴったり合います。</p>
<h2 id="si" data-a="銀海遺構・Silver Sea Remnants・Hammerblow Majanun・Dekka・Powderkeg Yanadahn・Gyroscopic Gear・Citadel Chelonian・Don Poroggo・Long-Armed Chariot・銀海のカード">銀海遺構（全${AREA.si[2]}層）</h2>
<p>NMが出る道と、扉が初めから開いている道に分かれます。Lv15のパーツは、NMが必ず落とします。</p>
${dl('層', '道と、NMの出し方', [
    ['第1層', '<b>西</b>：大部屋に並ぶ Fomor 6体を全部倒すと、扉が開き、Hammerblow Majanun が出ます。6体は全部リンクします<br><b>東</b>：扉は開いています。NMはいません'],
    ['第2層', '<b>北西</b>：Deadpan Devilet を倒すと、扉が開き、Dekka が出ます。Socket もあります<br><b>南東</b>：インプを4体とも倒すと扉が開き、Fomor を全部倒すと Powderkeg Yanadahn が出ます<br><b>北東・南西</b>：扉は開いています。NMはいません'],
    ['第3層の前半', `<b>北</b>（第2層の北から）：ギア8体を倒すと Gyroscopic Gear が出ます。動き回る Devilet を倒すと、扉が開き、Slot が使えます。${card('zh')}を入れると、Don Poroggo が出ます<br><b>南</b>（第2層の南から）：扉は開いています。NMはいません`],
    ['第3層の後半', '<b>東</b>：ギアを全部倒すと Gyroscopic Gears が出ます。扉は、動かないランパート1体を倒すと開きます<br><b>西</b>：扉は開いています。NMはいません'],
    ['第4層', `<b>東</b>（第3層の東から）：ランパート4体を倒すと、もう1体出ます。<b>手を出さずに待つと</b>、Citadel Chelonian を呼びます。扉は、Archaic Chariot を倒すと開きます。先にこれを倒すと、Chelonian が装備を落としやすくなります${JI}<br><b>西</b>（第3層の西から）：扉は開いています。NMはいません`],
    ['第5層', 'ボスの Long-Armed Chariot がいます'],
  ])}
<h3 id="si-drop">落とす装備</h3>
${drops('si')}
<h2 id="two" data-a="Runic Lamp・サルベージIIの制限・図案・赤の図案・青の図案・黄の図案・緑の図案・紫の図案・サルベージII ボス">-IIの決まり</h2>
<ul><li>敵を倒すと、敵の種類で決まった制限が、入っている人の中から選ばれて解けます。まだ解けていない人が選ばれます${EN}。1体で解けるのは4つまでです${EN}。</li><li>初めの部屋の <b>Runic Lamp</b> は、合わせて10回使えます。1人ずつ調べて、解く物を選びます。中身は、武器2・魔法1・アビリティ1・サポートジョブ1と、その3つ（魔法・アビリティ・サポートジョブ）のどれかが1。残りは、HP・MP・胴・遠隔・武器から2、ほかの装備と能力値から2です${EN}。</li><li>第2層からは、層の始めにも Runic Lamp があります。前の層で倒した敵が解ける物を、選んで解けます。使える回数は、倒した数で決まります。</li><li>道の途中のNMが、<b>図案</b>を落とします。色は、NMごとに決まっています。2014年11月から、1体が2〜4枚落とします${JI}。</li><li>強いボスは、2回出せます。<b>手前の層で条件をみたすと、1体目が出ます。倒して上がると、最後の層のボスが、もっと強い物に変わります。</b></li><li>1体目も、最後のボスも、Lv45のパーツを1〜2つ落とします（Khrysokhimaira Elder だけ、用語辞典では0〜2つ）。強い方のボスは、${ama}も必ず落とします。もう片方が落とすのは、まれです。</li></ul>
${g(['遺構', '1体目を出す条件', '1体目', '最後の強いボス'], [
    [J('zh') + '-II', '第6層の大部屋で、北の門だけを残して全部倒す', 'Hydra', 'Enraged Alfard'],
    [J('ar') + '-II', '第6層の Armored Chariot を、戦い始めてから3分以内に倒す', 'Khimaira', 'Khrysokhimaira Elder'],
    [J('bh') + '-II', '第4層の合流する部屋で、扉を開けてから2分以内に、3連のギア3体を倒す', 'Cerberus', 'Orthrus Seether'],
    [J('si') + '-II', '第4層に着いてから、決まった時間の中で、ワープの部屋の扉を開ける', 'Dvergr', 'Bloodthirsty Dweorg'],
  ])}
<p>条件をみたすと、門（Archaic Rampart）が1体目を呼びます。みたさなかった時は、同じ1体目が最後の層で待っています。銀海遺構-II の時間が何分かは、どちらの資料にもありません。</p>
<h2 id="zh2" data-a="ゼオルム遺構-II・ゼオルム遺構II・Zhayolm Remnants II・Poroggo Comtesse・Hydra・Enraged Alfard">ゼオルム遺構-II</h2>
<ul><li>頭と首・胴・両手・両脚と両足は、第5層のギアまで、敵からは解けません。</li><li>第3層の扉で、北か南かを選びます。第4・5層は、その側だけになります${EN}。</li><li>ボスは、物理攻撃が効かない時間があります。</li></ul>
<h3 id="zh2-nm">図案を落とすNM</h3>
${nms('zh')}
<h3 id="zh2-lamp">敵と、解ける制限</h3>
<p class="note">英語の資料だけが元です。</p>
${lamp([['Toad', '腰と背・DEX・CHR'], ['Crawler', '耳と指・STR・VIT'], ['Mamool Ja Strapper', '武器・アビリティ・HP'], ['Mamool Ja Zenist・Mamool Ja Bounder', 'サポートジョブ・AGI・HP'], ['Mamool Ja Mimicker', '武器・アビリティ・MP'], ['Mamool Ja Sophist・Mamool Ja Savant', '魔法・INT・MP'], ['Diremite', 'STR・DEX・AGI'], ['Pugil', 'INT・MND・CHR'], ['Archaic Gear（第5・6層）', '頭と首・胴・両手・両脚と両足'], ['Archaic Gears（第5・6層）', '遠隔・腰と背・耳と指・アビリティ']])}
<h3 id="zh2-boss">ボスのLv45のパーツ</h3>
<div>${boss('zh')}</div>
<h2 id="ar2" data-a="アラパゴ遺構-II・アラパゴ遺構II・Arrapago Remnants II・Khimaira・Khrysokhimaira Elder・Chigoe Stinger">アラパゴ遺構-II</h2>
<ul><li><b>入れるのは、地球時間の1日に1回だけです。</b></li><li>武器は、第5層のギアまで、敵からは解けません。</li><li>第2層からの Runic Lamp は、前の層で倒した数の3分の1の回数だけ使えます${JI}。</li><li>第5層の門は、3連のギアを一度に7体呼びます${EN}。</li></ul>
<h3 id="ar2-nm">図案を落とすNM</h3>
${nms('ar')}
<h3 id="ar2-lamp">敵と、解ける制限</h3>
<p class="note">英語の資料だけが元です。</p>
${lamp([['Leech', '遠隔・耳と指'], ['Vulture', '頭と首・腰と背・サポートジョブ'], ['Lamia Dartist・Merrow Kabukidancer', 'アビリティ・両脚と両足・HP'], ['Lamia Dancer・Merrow Shadowdancer・Merrow Chantress', '魔法・両手・MP'], ['Merrow Icedancer', '魔法・頭と首・サポートジョブ'], ['Lamia Fatedealer', 'VIT・CHR'], ['Lamia Graverobber', '魔法・MND'], ['Qutrub', 'アビリティ・INT・MP'], ['Flytrap', 'DEX・AGI・MND'], ['Archaic Gear（第5層）', '武器・遠隔・胴'], ['Archaic Gears（第5層）・Archaic Chariot（第6層）', '魔法・STR・DEX・INT']])}
<h3 id="ar2-boss">ボスのLv45のパーツ</h3>
<div>${boss('ar')}</div>
<h2 id="bh2" data-a="バフラウ遺構-II・バフラウ遺構II・Bhaflau Remnants II・Cerberus・Orthrus Seether・Dahak">バフラウ遺構-II</h2>
<ul><li>敵の数は少なく、1体ずつが強めです。Runic Lamp は、英語の資料では、前の層で1体倒すごとに10回使えます。</li><li>第1層は東か西、第2層は北東・南東・北西・南西のどれかへ進みます。どこから上がっても、第3層の敵は同じです${EN}。</li><li>第3層では、最後の大部屋のギア3体を倒すと門が出て、3連のギアを呼びます。英語の資料では8体。用語辞典では、2014年7月に8体から14体に増えました。</li><li>ボスは、HPが減るほどダメージが通りにくくなります。物理攻撃に、よく出ます${EN}。</li></ul>
<h3 id="bh2-nm">図案を落とすNM</h3>
${nms('bh')}
<h3 id="bh2-lamp">敵と、解ける制限</h3>
<p class="note">英語の資料だけが元です。</p>
${lamp([['Wamouracampa・Fly', '頭と首・耳と指・腰と背'], ['Wandering Wamoura・Black Pudding', '胴・両手・両脚と両足'], ['Moblin Poniardman・Moblin Armsman', '武器・遠隔・両脚と両足'], ['Dahak', 'HP・MP'], ['Troll Stoneworker', 'サポートジョブ・アビリティ・DEX'], ['Troll Smelter', 'サポートジョブ・アビリティ・AGI'], ['Troll Cameist', 'サポートジョブ・魔法・MND'], ['Troll Gemologist', 'サポートジョブ・魔法・VIT'], ['Troll Lapidarist', 'サポートジョブ・魔法・STR'], ['Troll Engraver', 'サポートジョブ・アビリティ・CHR'], ['Archaic Gear（第3・4層）', 'DEX・AGI・MND・HP'], ['Archaic Gears（第3・4層）', 'STR・VIT・INT・CHR・MP']])}
<h3 id="bh2-boss">ボスのLv45のパーツ</h3>
<div>${boss('bh')}</div>
<h2 id="si2" data-a="銀海遺構-II・銀海遺構II・Silver Sea Remnants II・Dvergr・Bloodthirsty Dweorg・Fomor Windwalker">銀海遺構-II</h2>
<ul><li>初めからいるのは、門（Archaic Rampart）だけです。敵は、門が呼びます。</li><li>ほとんどの門は、スニークで通りぬけられます。見破る物も、まれにいます${JI}。英語の資料では、音で気づくとあります。</li><li>門をリンクさせると、呼ぶ敵が変わる所があります。第2層の Fomor Windwalker は、これを使って出します。</li><li>第3層は、第2層の北から上がると北、南から上がると南です。緑の図案は北、紫の図案は南のNMが落とします。</li></ul>
<h3 id="si2-nm">図案を落とすNM</h3>
${nms('si')}
<h3 id="si2-lamp">敵と、解ける制限</h3>
<p class="note">英語の資料だけが元です。</p>
${lamp([['Doomed', 'サポートジョブ・アビリティ・VIT'], ['Apkallu', 'アビリティ・DEX・VIT'], ['Qiqirn（黒魔道士）', '魔法・サポートジョブ・頭と首'], ['Qiqirn（シーフ）', 'サポートジョブ・アビリティ・両脚と両足'], ['Imp', 'INT・MND'], ['Ashu Talif Crew（シーフ・モンク）', 'DEX・AGI・HP'], ['Ashu Talif Crew（ナイト）', 'STR・VIT・MP'], ['Ashu Talif Crew（暗黒騎士）', 'STR・MP'], ['Ashu Talif Crew（赤魔道士）', 'CHR・HP'], ['Ashu Talif Crew（黒魔道士）', 'INT・MND・MP'], ['Psycheflayer（第3層）', '武器・遠隔・魔法'], ['Orobon（第3層）', '胴・耳と指・HP・MP'], ['Archaic Gears（第3・4層）', '武器・頭と首・胴・両手'], ['Archaic Gear（第3・4層）', '遠隔・耳と指・腰と背・両脚と両足']])}
<h3 id="si2-boss">ボスのLv45のパーツ</h3>
<div>${boss('si')}</div>
<h2 id="alex" data-a="アレキサンドライト・アレキサンドライト 稼ぎ・アレキ・アレキ稼ぎ・木綿の巾着・亜麻の巾着・サルベージ アレキ">アレキサンドライトの出る所</h2>
<p>${alx}は、${a('rema.html#mythic', 'ミシックウェポン')}を作る時に30,000個要ります。-II では、決まった層のギアやチャリオットが、1体につき1〜2個を必ず落とします。</p>
${g(['遺構', '必ず出る数', '一番多い時', '多い層'], KEYS.map((k, i) => { const l = ALEX[k].slice().sort((x, y) => y[1] - x[1]).slice(0, 2).map(r => `第${r[0]}層 ${r[1]}`).join('・'); return [J(k) + '-II', ALL[i][1], ALL[i][0], l]; }))}
<p class="note">数は、用語辞典だけが元です。その回に出せる敵を全部倒した時の数で、巾着の分は入っていません。「多い層」の数は、一番多い時の物です。</p>
${dl('遺構', '必ず落とす敵', [
    [J('zh') + '-II', `第4層：大部屋の Pugil（北）か Diremite（南）9体を全部倒すと出る、ギア9体${EN}<br>第6層：南の壁の門が呼ぶ、3連のギア`],
    [J('ar') + '-II', '第5層：四隅の門と、門が呼ぶ3連のギア<br>第6層：チャリオット'],
    [J('bh') + '-II', '第3層：大部屋の門と、門が呼ぶ3連のギア'],
    [J('si') + '-II', `第4層：門が呼ぶギアとチャリオット${EN}。門は落としません${JI}`],
  ])}
<p class="note">ゼオルム遺構-II の第3・5層、バフラウ遺構-II の第4層、銀海遺構-II の第3層にも、必ず出る分があります。どの敵かは、資料に書かれていません。</p>
<ul><li>${mom}は、開けると5〜20個。NMと Acrolith が、ときどき落とします。</li><li>${ama}は、用語辞典では50〜99個、英語の資料では50〜100個。-II の強い方のボスは、必ず落とします。</li><li>旧の遺構では、ギアの仲間や Acrolith が、まれに落とします。旧でも、${mom}を必ず落とすNMがいます（ゼオルム遺構の第4層の北・第5層の北・第6層の Poroggo Madame と、バフラウ遺構のLv35のパーツを落とすNM）${JI}。</li></ul>
<h2 id="make" data-a="Ghanraam・ガンラーム・Mrohk Sahjuuli・サルベージ装備の素材・サルベージ装備の作り方・図案 枚数・サルベージ装備 強化">装備の仕上げ</h2>
<h3 id="ghan">旧の装備：Ghanraam</h3>
<ol><li>${zone(50, 'アトルガン白門')}（K-10）の <b>Ghanraam</b> に、同じ部位のLv15・25・35のパーツを3つ渡します。</li><li>下の素材6つと${il('アトルガン黄金貨')}10枚を渡します。パーツとは、別のトレードにします${EN}。</li><li>日付が変わると、受け取れます。用語辞典では、2015年9月からヴァナ・ディールの0時。英語の資料は、日本時間の0時と書いています。</li></ol>
${g(['部位', '素材'], ['オリハルコン', 'アルザビウーツ鋼', 'ブラッドウッド材', 'ワモーラクロス', 'マーリドのなめし革'].map((x, i) => [PART[i], `${il(x)} 6つ`]))}
<ul><li>パーツは、仕上げる前なら返してもらえます。一度に預けられるのは、5種類の装備のうち1種類の分だけです${JI}。</li></ul>
<h3 id="mrohk">-IIの装備：Mrohk Sahjuuli</h3>
<p>${zone(50, 'アトルガン白門')}（I-11）の <b>Mrohk Sahjuuli</b> に、Lv45のパーツと、図案と、お金を渡します。旧の装備の打ち直しには、元になるLv75の装備も要ります。すぐに受け取れます${JI}。</p>
${g(['', ...PART, 'お金'], NEED.map(([n, l, m, c]) => [n, ...l.map(x => x + '枚'), `${il(m)} ${c}枚`]))}
${g(['図案', 'Lv45のパーツ', '新しい装備', '打ち直し', 'ジョブ'], PLAN.map(([c, n, o, l, j]) => [plan(c), ils(sp(l)), n + '一式', o + (o === '薄金' ? '一式の「改」' : '一式の「+1」'), j]))}
<ul><li>図案は、先に預けておけます。500枚までで、返してはもらえません${JI}。</li><li>どの色がどの遺構で出るか：${PLAN.map(([c]) => `${c}は${KEYS.filter(k => NM2[k].some(r => r[2] === c)).map(k => J(k) + '-II').join('と')}`).join('。')}。</li><li>性能は、${a('gear/salvage.html', 'サルベージの装備一覧')}にあります。</li></ul>
<h2 id="history" data-a="サルベージのバージョンアップ・サルベージの緩和">変わった所</h2>
${dl('時期', '変わった所', [
    ['2006年12月', 'サルベージを追加'],
    ['2007年6月', `入ってすぐの宝箱（真輝管10個）を追加。真輝管を出やすく。証文の戦績を、2,000から1,500に${EN}`],
    ['2008年9月', `木綿と亜麻の巾着を追加${JI}`],
    ['2009年4月', `バフラウ遺構の Mad Bomber が、どちらの道でも出るように。銀海遺構のNMが、条件をみたした時に、品を少し落としやすく${EN}`],
    ['2010年12月', '入れる人数を、6人からを3人からに。証文の戦績を、1,500から500に。Ghanraam の素材を、12から6に。Lv35のパーツの出やすさを調整'],
    ['2012年12月', '-II と、新しい装備を追加'],
    ['2013年3月', `Lv35のパーツを、NMが落としやすく${JI}`],
    ['2013年12月', '1人で入れるように'],
    ['2014年6月', `アラパゴ遺構に入れるのを、1日1回に${JI}`],
    ['2014年7月', `バフラウ遺構-II の第3層で、門が呼ぶギアを、8体から14体に${JI}`],
    ['2014年11月', `図案の落ちる数を、1〜2枚から2〜4枚に${JI}`],
    ['2015年9月', `Ghanraam の受け取りを、地球時間の0時から、ヴァナ・ディールの0時に${JI}`],
  ])}
<p class="same">${a('contents.html#salvage', 'バトルコンテンツの入口のサルベージ')}${a('salvage-cells.html', '真輝管の一覧')}${a('gear/salvage.html', 'サルベージの装備一覧')}${a('mission/assault.html', 'アサルト')}${a('rema.html#mythic', 'ミシックウェポンの作り方')}</p>
<p class="note">元は、FF11用語辞典（${wi(6979, 'サルベージ')}・${wi(8993, '謎の証文')}・${wi(14444, 'サルベージ装備')}・${wi(27634, '図案')}・${wi(8105, 'ゼオルム遺構')}・${wi(8104, 'アラパゴ遺構')}・${wi(5898, 'バフラウ遺構')}・${wi(8106, '銀海遺構')}・${wi(27701, 'ゼオルム遺構-II')}・${wi(27702, 'アラパゴ遺構-II')}・${wi(27704, 'バフラウ遺構-II')}・${wi(27703, '銀海遺構-II')}）です。FFXIclopedia（${fx('Category:Salvage', 'サルベージ')}・${fx('Salvage_II', 'サルベージII')}と、遺構ごとの記事。${ext('https://creativecommons.org/licenses/by-sa/3.0/deed.ja', 'CC BY-SA 3.0')}）と突き合わせました。片方だけが元の所と、資料が割れている所は、その場所に書いています。敵の名前は、ゲームと同じ英語です。ゲームの中では確かめていません。</p></main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), fitTables(html));
  const nm = new Set(KEYS.flatMap(k => DROP[k].filter(r => !/ふつう|仲間/.test(r[1])).map(r => r[1]))).size;
  return { urls: [`${ORIGIN}/${rel}`], count: nm + nNM, plans: nNM, tile: tile(`${BASE}${rel}`, 'サルベージの進め方と装備', nm + nNM, '遺', 'ex') };
}
