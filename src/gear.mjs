// 装備をまとめて探す：コンテンツ別（gear/◯◯.html）とシリーズ別（gear/series-◯◯.html）・入口（gear/index.html）
// 2026-12-20 ボス「装備調べるのに シリーズや コンテンツ 単位で 調べれたら楽」（Addness 9f3a5fc5）。それまで「ソーティ」で検索しても紹介ページと指輪の2件だけだった
// コンテンツ別の元：入手方法（src/obtain.json・FFXIclopedia・CC BY-SA 3.0）の見出しと文 ＋ data/contents.json・odyssey.json（用語辞典の記事の名前をゲームのデータと合わせた物）
// シリーズ別：英語名の頭の語が同じで、頭・胴・両手・両脚・両足のうち3部位以上ある物（見た目のシリーズと同じ決まり。ただし見た目のデータが無い新しい装備も入る）
import { roeRewardIds } from './roelist.mjs';
import { splitSeries, seriesId } from './seriessplit.mjs';
import { LINES, LAST } from './znm.mjs';
import { WKR_GEAR } from './reives.mjs'; import { MB_GEAR } from './burrows.mjs'; import { WOE_GEAR } from './echoes.mjs'; import { LEGION_GEAR } from './legion.mjs'; import { MAZE_GEAR } from './mazemongers.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { setTable, weaponText } from './settable.mjs';

const GROUPS = [['end', 'IL119が中心のコンテンツ'], ['ado', 'アドゥリン〜エスカの頃'], ['l99', 'アビセア〜Lv99の頃'], ['l75', 'Lv75までの頃'], ['pt', '戦績・ポイントの交換、配布']];
// [キー, 名前, 呼び名, まとまり, 見出しに当てる正規表現, 文に当てる正規表現（無ければ null）, contents.html の節, contents.json のキー, ひとこと]
// 見出し・文は、リンクの記号を外して小文字にした物に当てる（' も消える）
// 見出しが「Dropped By」だけの品は、文の場所の名前で拾う（サルベージの遺構・オーディンの間・ヴェルクの箱。57品が抜けていた・2026-12-28）
const C = [
  ['sortie', 'ソーティ', 'Sortie・ソーティ装備', 'end', /^sortie/, /\bsortie\b/, 'sortie', [], 'ソーティで手に入る装備と、ソーティの素材で強化する装備（エンピリアン装束+2・+3など）です。'],
  ['odyssey', 'オデシー', 'Odyssey・シェオル・ジェール・オデシー装備', 'end', /^odyssey/, null, 'odyssey', [], 'シェオル ジェールのボスを倒して手に入れる装備です。'],
  ['divergence', 'デュナミス～ダイバージェンス～', 'ダイバージェンス・ダイバ・新裏・デュナミスD・Dynamis Divergence', 'end', /divergence/, /divergence|dynamis - [^\[\]]*\(d\)/, 'divergence', ['divergence'], '手に入る装備と、ダイバージェンスの素材で強化する装備（レリック装束+2・+3など）です。'],
  ['omen', 'オーメン', 'Omen・オーメン装備', 'end', /^omen/, null, 'omen', ['omen'], 'ボスなどが落とす装備と、オーメンで手に入るジョブカードで強化する装備（AF+2・+3）です。'],
  ['ambuscade', 'アンバスケード', 'アンバス・アンバス装備・アンバス武器・Ambuscade', 'end', /ambuscade/, null, 'ambuscade', ['ambuscade'], 'ポイントと交換する装備・武器と、その強化した物です。'],
  ['limbus', 'リンバス', 'Limbus・テメナス・アポリオン', 'end', /^(lv\. ?99 )?limbus/, /\blimbus\b|temenos|apollyon/, 'limbus', ['limbus'], '昔のリンバスで手に入る装備と、作り直した後のリンバスの装備・強化（AF+4・レリック装束+4）、免罪装備の全部が入っています。'],
  ['absolved', 'リンバスの免罪装備', '免罪装備・新リンバス・スペリア・Su4・Su5・輝石・レベレ・パーフェク・ホープ・スオーン・プレステ・トラスト・インドム・イントレ・ブレーブ・ドゥーテ・マグニ・ジャスト・寵愛・慈愛・慈悲・アウゲー・ダデュコ・テロパノ・五光・聖光・極光', 'end', /(?!)/, null, 'absolved', [], ''],
  ['hightier', '上位バトルフィールド', '上位BF・HTBF・上位ミッションBF・High-Tier', 'end', /^high-tier/, null, 'hightier', [], '難易度を選べる上位版のバトルフィールドの装備です。'],
  ['master', 'マスタートライアル', 'Master Trial', 'end', /^master trials?/, null, 'master', ['master'], ''],
  ['wanted', 'ウォンテッド', 'ユニティ：ウォンテッド・ユニティNM・Unity Wanted', 'end', /unity.*wanted/, null, 'wanted', [], '各地で呼び出すNM「ユニティ：ウォンテッド」の装備です。'],
  ['unity', 'ユニティ', 'ユニティポイント・ユニティコンコード・Unity Concord', 'end', /^unity (concord( rewards)?|accolades)$/, null, '', [], 'ウォンテッド以外の、ユニティで手に入る装備です。'],
  ['domain', 'ドメインベージョン', 'ドメインインベージョン・ドメインポイント・Domain Invasion', 'end', /^domain /, null, 'domain', [], 'ドメインポイントと交換する装備です。'],
  ['geas', 'ギアスフェット', 'ギアス・エスカ・醴泉島・Geas Fete', 'ado', /^geas fete|^escha/, null, 'geas', [], 'エスカ-ジ・タ、エスカ-ル・オン、醴泉島のNMの装備です。'],
  ['sinister', 'シニスターレイン', 'Sinister Reign', 'ado', /^sinister reign/, null, 'sinister', [], ''],
  ['vagary', 'ベガリーインスペクター', 'ベガリー・Vagary', 'ado', /^vagary/, null, 'vagary', [], ''],
  ['incursion', 'インカージョン', 'Incursion', 'ado', /^incursion/, /velkk coffer/, 'incursion', [], ''],
  ['menace', 'メナスインスペクター', 'メナス・デルヴ・Delve', 'ado', /^delve/, null, 'menace', ['menace'], '戦利品と、メナスプラズムで交換する装備です。'],
  ['skirmish', 'スカーム', 'スカーム武器・スカーム防具・アルビオン・スカーム・Skirmish', 'ado', /^(alluvion )?skirmish|^mellidopt/, null, 'skirmish', ['skirmish'], 'アルビオン・スカームの装備と、強化した物も入っています。'],
  ['wildkeeper', 'ワイルドキーパー・レイヴ', '七支公・WKR・Wildskeeper Reive', 'ado', /^wildskeeper/, /wildskeeper/, 'wildkeeper', [], '七支公の装備です。'],
  ['coalition', 'ワークスの依頼と交換', 'ワークス・ピースキーパー・Coalition', 'ado', /coalition/, /(peacekeepers?|pioneers?|inventors?|couriers?|mummers?|scouts?) coalition/, 'coalition', [], '東ウルブカの6つのワークスで手に入る装備です。'],
  ['abyssea', 'アビセア', 'アビセア装備・Abyssea・クルオ', 'l99', /^abyssea|^cruor|^gold sturdy pyxis|^dominion/, /\babyssea\b/, 'abyssea', [], 'アビセアの各エリアで手に入る装備・クルオなどの交換品と、アビセアの品で強化する装備です。'],
  ['voidwatch', 'ヴォイドウォッチ', 'ヴォイドウォーカー・VW・Voidwatch', 'l99', /^voidwatch/, /voidwatch|\bvwnm\b/, 'voidwatch', [], ''],
  ['legion', 'レギオン', '軍団戦績・Legion', 'l99', /^legions?\b/, /abdhaljs-legion/, 'legion', ['legion'], '軍団戦績で交換する装備も入っています。'],
  ['nyzul2', 'ナイズル島未開領域踏査指令', '新ナイズル・Nyzul Isle Uncharted', 'l99', /^nyzule? isle uncharted/, null, 'nyzul2', ['nyzul2'], ''],
  ['meeble', 'ミーブル・バローズ', 'ミーブル・Meeble Burrows', 'l99', /meeble burrows|worm exchange/, null, 'meeble', ['meeble'], ''],
  ['echoes', 'ウォークオブエコーズ', 'WoE・Walk of Echoes', 'l99', /^walk of echoes/, null, 'echoes', [], ''],
  ['magian', 'メイジャンの試練', 'メイジャン・マジアン・Trial of the Magians', 'l99', /trials? of the magians|^magian/, /^\W*(category:)?trials? of the magians|great axe trials/, 'magian', [], '試練で強化して手に入る武器・防具です。'],
  ['salvage', 'サルベージ', 'サルベージ装備・サルベージII・Salvage', 'l75', /^salvage/, /\b(arrapago|bhaflau|silver sea|zhayolm) remnants/, 'salvage', ['salvage'], '遺構で落ちる装備と、仕上げた装備（サルベージIIも）です。'],
  ['nyzul', 'ナイズル島踏査指令', 'ナイズル・Nyzul Isle', 'l75', /^nyzul isle( investigation)?$/, /nyzul isle(?! uncharted| staging)/, 'nyzul', ['nyzul'], ''],
  ['assault', 'アサルト', 'アサルト戦績・Assault', 'l75', /^assaults?( points)?$/, null, 'assault', [], '作戦の宝箱などの装備と、アサルトの戦績で交換する装備です。'],
  ['einherjar', 'エインヘリヤル', 'エインヘリアル・Einherjar', 'l75', /^einherjar/, /odins chamber|hazhalm testing grounds|therion ichor/, 'einherjar', [], ''],
  ['besieged', 'ビシージと皇国軍票', 'ビシージ・軍票・皇国軍票・Besieged・Imperial Standing', 'l75', /^besieged|^imperial standing/, null, 'besieged', [], ''],
  ['znm', '花鳥風月（ゼニNM）', 'ZNM・ゼニ・ゼニNM', 'l75', /^znm|zeni notori/, /\bznm\b/, 'zeni', [], ''],
  ['dynamis', 'デュナミス', '裏・旧裏・Dynamis', 'l75', /^dynamis$/, /dynamis(?! ?- ?divergence)(?! - [^\[\]]*\(d\))/, 'dynamis', [], '今のダイバージェンスではない、元からのデュナミスの装備です。レリック装束と、デュナミスの品で強化する装備も入っています。'],
  ['bcnm', '印章BF', 'BCNM・KSNM・SKCNM・HKCNM・印章・オーブ', 'l75', /^(bcnm|kcnm|ksnm|scnm|isnm|skcnm|hkcnm)$/, null, 'seal', [], '獣人印章・獣神印章などのオーブで入るバトルフィールドの装備です。'],
  ['enm', 'ENM', 'ENM装備', 'l75', /^(enm|annm)\b/, null, 'enm', [], ''],
  ['abjuration', '免罪装備（免罪符で解呪）', '免罪装備・呪物で解呪する装備・免罪符・アブジュ・アブジュレーション・呪物・Abjuration', 'l75', /^abjuration/, null, '', [], '呪われた装備（呪物）と免罪符を組み合わせて手に入れる装備です。'],
  ['campaign', 'カンパニエと連合軍戦績', 'カンパニエ・連合軍戦績・Campaign・Allied Notes', 'l75', /^campaign|^allied notes/, /allied notes|unions in campaign|union coffers/, 'campaign', [], ''],
  ['garrison', 'ガリスン', 'Garrison', 'l75', /^garrison/, null, 'garrison', [], ''],
  ['maze', 'モブリンズメイズモンガー', 'メイズモンガー・MMM・Moblin Maze Mongers', 'l75', /^moblin maze/, null, 'maze', [], ''],
  ['eminence', 'エミネンス・レコード', 'エミネンス・スパークス・Sparks of Eminence', 'pt', /^sparks|^records of eminence|^deeds of heroism/, null, 'eminence', [], 'エミネンスで交換する装備と、目標の報酬でもらえる装備です。'],
  ['conquest', '個人戦績（コンクェスト）', '個人戦績・コンクェスト・Conquest Points', 'pt', /^conquest points/, null, '', [], ''],
  ['login', 'ログインキャンペーン', 'ログインポイント・Login Campaign', 'pt', /login campaign/, /login campaign|^\W*\d* ?login points/, '', [], ''],
  ['bonanza', 'モグボナンザ', 'ボナンザ・Mog Bonanza', 'pt', /^mog bonanza/, /mog bonanza/, '', [], 'モグボナンザの賞品だった装備です。終わった回の賞品も入っています。レリック・ミシック・エンピリアン武器は、賞品に選べた段階です。'],
  ['event', '季節のイベント', 'イベント装備・シーズンイベント', 'pt', /^(special|seasonal) events?$|^event$|^festive moogle/, null, '', [], '季節のイベントなど、期間の決まった催しで手に入る（手に入った）装備です。'],
];
// 見出しでは拾えない品（下の writeGear で足す）
const ALSO = {
  geas: ['カンデムア', 'アニールドランス', 'ニオビッドストラップ', 'ビリアストルク', 'アカンサトルク', 'デシーバートルク', 'チャネラーストーン', 'フィリドアマント', '霊亀外套', 'スピーカーリング', 'フェリストリマスク'],
  // NMの一覧・印章BF・ENMのページにある戦利品なのに、入手方法の元が空か見出しが違って抜けていた（2026-12-31）。店で買える物・渡す品・素材は入れない
  abyssea: ['ティルヴィング', 'アウグルゲートル', 'ヴォックスグリップ', 'サピエンティアサボ', 'ドルネンシュー', 'アキナケス', 'ギフトピアス'],
  enm: ['クシャマリングNo.2', 'クシャマリングNo.3', 'クシャマリングNo.4', 'クシャマリングNo.5', 'クシャマリングNo.6', 'クシャマリングNo.8', 'クシャマリングNo.9'],
  hightier: ['アナヘラブレード', 'フェリストリマスク', 'ルリッドミトン', 'マナビスピガッシュ', 'セクメトコルセット', 'パトリシアスリング'],
  bcnm: ['ミンストレルリング', '錆びた鎚鉾', 'エクスパンジャー', 'モルゲンステルン', 'プラトーンセスタス', '千手院力王', '孫六包丁', 'ポエアスリング', 'メモリアサシェ', '波布刀', '今剣', 'バハムートザグナル'],
  echoes: WOE_GEAR,
  legion: LEGION_GEAR,
  maze: MAZE_GEAR,
  wanted: ['守りの指輪'],
  dynamis: ['早乙女腰当', 'オネイロスグリップ'],
  login: ['紅葉団扇'],
  event: ['シェードモグロッド', 'シェードモグロッド+1', 'マンドラシャツ', '尚武鳳凰兜', '暑夏団扇', 'エイルキャップ', 'アークシールド', 'Ｓロードシャツ', '牽牛法被', 'ディナージャケット', 'ディナーホーズ', 'カムラナートの剣', 'カムラナートの盾', '奈落の仮面', 'ジュブリーリング'],
  eminence: ['グリーンイヤリング', 'アクアイヤリング', 'イエローイヤリング', 'ダックリング'],
};
// 入手方法ではない見出し（名前の由来・メモ・データ解析）は読まない
const SKIP = /^(historical background|derivations|notes?|data mining|trivia|wedding masters)/;
const LINK_FIX = s => s.toLowerCase().replace(/\{\{cl\|/g, '').replace(/\[\[:?category:/g, '').replace(/[\[\]{}']/g, '');
// 元の資料の見出しの打ち間違い（Sinster Reign・Gease Fete など）で、コンテンツ別の一覧から漏れていた（2026-12-27）
const TYPO = [[/^sinster reign/, 'sinister reign'], [/^gease fete/, 'geas fete'], [/^unity (condord|concored)/, 'unity concord'], [/^high tier mission/, 'high-tier mission'], [/^nyzule isle/, 'nyzul isle'], [/^dymamis/, 'dynamis'], [/^zeni notorius/, 'zeni notorious'], [/^relic armpr/, 'relic armor']];
const headKey = s => TYPO.reduce((p, [r, t]) => p.replace(r, t), LINK_FIX(s).replace(/^:?category:/, '').replace(/^:/, '').trim());

// ジョブ専用装束（AF・レリック・エンピリアンのIL119）は数が多いので別のページに
const SP = [['il119', 'IL119', (b, j) => b === 0 && !j], ['job119', 'IL119・ジョブ専用装束', (b, j) => b === 0 && j], ['il100', 'IL100〜118', b => b >= 1 && b <= 3], ['lv91', 'Lv91〜99', b => b === 4 || b === 5], ['lv71', 'Lv71〜90', b => b >= 6 && b <= 8], ['lv41', 'Lv41〜70', b => b >= 9 && b <= 11], ['lv1', 'Lv1〜40', b => b >= 12]];
const BODY5 = ['head', 'body', 'hands', 'legs', 'feet'];

export function writeGear(ctx) {
  const { baseOf, absol, GRADE, ROOT, SITE, DATA, equip, equipById, ALL_CATS, catOf, bandOf, rowHtml, tableHead, jobChips, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, asof } = ctx;
  const dir = path.join(SITE, 'gear'); fs.mkdirSync(dir, { recursive: true });
  const read = f => { const p = path.join(DATA, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };
  const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'obtain.json'), 'utf8'));
  const CJ = read('contents.json') || {}, OD = read('odyssey.json'), JS = read('jobsets.json');
  const catIdx = e => { const c = catOf.get(e.id); return c ? ALL_CATS.indexOf(c) : 999; };
  const cmp = (a, b) => bandOf(a.it) - bandOf(b.it) || (b.it.item_level || 0) - (a.it.item_level || 0) || b.it.level - a.it.level || b.id - a.id;

  // ── シリーズ
  const word = e => { const w = (((e.it.enl || e.it.en || '').split(' ')[0]) || '').replace(/['’]s$/i, '').replace(/[^A-Za-z0-9\-]/g, ''); return w ? w[0].toUpperCase() + w.slice(1) : ''; };
  const base = j => j.replace(/[+＋][0-9０-９]+$/, '').replace(/[（(].*$/, '');
  const slotOf = e => { const c = catOf.get(e.id); return c && BODY5.includes(c[0]) ? c[0] : ''; };
  const prefix = l => { const ns = [...new Set(l.map(e => base(e.it.ja)))]; const need = Math.ceil(ns.length / 2); let best = ''; for (const n of ns) for (let L = n.length; L >= 2; L--) { if (L <= best.length) break; const p = n.slice(0, L); if (ns.filter(x => x.startsWith(p)).length >= need) { best = p; break; } } return best.replace(/[・\s]+$/, ''); };
  // AF・レリック・エンピリアン装束は、ゲームの中の名前が略した形（ＰＭマスク）なので、略さない名前を使う
  const fullName = new Map();
  if (JS) for (const l of Object.values(JS)) for (const r of l) for (let i = 1; i + 1 < r.length; i += 2) for (const [, vs] of r[i + 1] || []) for (const v of vs) fullName.set(v[1], r[i]);
  const by = new Map();
  for (const e of equip) { if (!slotOf(e)) continue; const w = word(e); if (w.length < 3) continue; const k = w.toLowerCase(); if (!by.has(k)) by.set(k, { w, list: [] }); by.get(k).list.push(e); }
  const series = [...by.values()].flatMap(s => splitSeries(s, slotOf)).map(s => {
    s.list.sort((a, b) => BODY5.indexOf(slotOf(a)) - BODY5.indexOf(slotOf(b)) || cmp(a, b));
    const top = Math.min(...s.list.map(e => bandOf(e.it))), p = prefix(s.list);
    const fn = [...new Set(s.list.map(e => fullName.get(e.id)).filter(Boolean))];
    const name = fn.length ? fn.join('・') : (p.length >= 2 ? p : base(s.list[0].it.ja)) + '一式';
    const it = s.list.reduce((a, e) => (bandOf(e.it) < bandOf(a.it) ? e : a)).it;
    const page = SP.find(([, , t]) => t(top, fn.length > 0)) || SP[SP.length - 1];
    return { id: seriesId(s), w: s.w, name, list: s.list, top, lv: it.item_level ? 'IL' + it.item_level : 'Lv' + it.level, page: page[0], url: `gear/series-${page[0]}.html#${seriesId(s)}`, jas: [...new Set(s.list.map(e => base(e.it.ja)))] };
  }).sort((a, b) => a.top - b.top || a.name.localeCompare(b.name, 'ja'));
  const serOf = new Map(); for (const s of series) for (const e of s.list) serOf.set(e.id, s);

  // ── コンテンツごとの装備
  const sets = new Map(C.map(c => [c[0], new Set()]));
  for (const e of equip) {
    for (const [h0, ls] of O[e.id] || []) {
      const h = headKey(h0); if (SKIP.test(h)) continue;
      // 見出しが「A|B」（ページ名|出す名前）の時は、どちらかに当たればよい
      const hs = h.split('|').map(x => x.trim()), body = ls.map(LINK_FIX);
      for (const c of C) {
        if (hs.some(x => c[4].test(x)) || (c[5] && body.some(l => c[5].test(l)))) sets.get(c[0]).add(e.id);
      }
    }
  }
  for (const c of C) for (const k of c[7]) for (const [, kind, xs] of (CJ[k] || { rows: [] }).rows) if (kind !== 'zone' && kind !== 'ki') for (const [, ids] of xs) for (const i of ids) if (equipById.has(i)) sets.get(c[0]).add(i);
  if (OD) { for (const [, l] of OD.sets) for (const [, ids] of l) for (const i of ids) if (equipById.has(i)) sets.get('odyssey').add(i); for (const [, ids] of OD.gear) for (const i of ids) if (equipById.has(i)) sets.get('odyssey').add(i); }

  // 七支公の装備：入手方法の見出しが「落とす相手」だけでコンテンツ名が無い25品が抜けていたので、レイヴのページの表から足す（2026-12-28）
  { const w = new Set(WKR_GEAR); for (const e of equip) if (w.has(e.it.ja)) sets.get('wildkeeper').add(e.id); }
  // ミーブル・バローズ：入手方法の元に中身が無いプラーンリングが抜けていたので、進め方のページの表から足す（2026-12-28）
  { const w = new Set(MB_GEAR); for (const e of equip) if (w.has(e.it.ja)) sets.get('meeble').add(e.id); }
  // 入手方法の見出しにコンテンツ名が無く（「Dropped By」だけ・見出し無し・「Obtained From KSNM」など）抜けていた品。src/obtain.json の文を1品ずつ読んで決めた（2026-12-28）
  // NMの一覧と上位BFの一覧にある戦利品（src/voidwatch.json・hightier.json）。入手方法の文だけで拾うと、ヴォイドウォッチは装備169品のうち68品が抜けていた（2026-12-31）。腐葉土（17868）は素材なので入れない
  for (const [k, f] of [['voidwatch', 'voidwatch.json'], ['hightier', 'hightier.json']]) for (const x of JSON.parse(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'))) for (const i of x.loot || []) if (i !== 17868 && equipById.has(i)) sets.get(k).add(i);
  // ウォンテッド（src/wanted.json の装備と、強化した物）と花鳥風月（znm.html と同じ、NMの名前で引いた戦利品）も同じ抜けがあった（2026-12-31）
  for (const x of JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'wanted.json'), 'utf8'))) for (const i of [...x.gear || [], ...x.up || []]) if (equipById.has(i)) sets.get('wanted').add(i);
  if (ctx.mobsData) { const nk = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''), z = new Set([...LINES.flatMap(l => l[3]), LAST].map(r => nk(r[2]))); for (const [id, l] of Object.entries(ctx.mobsData.drops || {})) if (equipById.has(+id) && l.some(v => z.has(nk(ctx.mobName(v[0]))))) sets.get('znm').add(+id); }
  // エミネンスの目標の報酬でもらえる装備（品のページの「エミネンス・レコードの報酬でもらえる」と同じ元）。約40品が抜けていた（2026-12-31）
  for (const i of roeRewardIds()) if (equipById.has(i)) sets.get('eminence').add(i);
  for (const [k, names] of Object.entries(ALSO)) for (const n of names) { const l = equip.filter(e => e.it.ja === n); if (!l.length) throw new Error('装備一覧に足す品が無い ' + n); for (const e of l) sets.get(k).add(e.id); }

  // AF・レリック・エンピリアン装束の強化：入手方法の文にコンテンツ名が無い物があり段階が欠けるので、IL119の段階でそろえて足す
  // （元データの文で確かめた対応：エンピ+2・+3＝ソーティ、レリック+2・+3＝ダイバージェンス、AF+2・+3＝オーメンで出るジョブカード、AF・レリック+4＝リンバス）
  const STEP = { 'empyrean+2': 'sortie', 'empyrean+3': 'sortie', 'relic+2': 'divergence', 'relic+3': 'divergence', 'af+2': 'omen', 'af+3': 'omen', 'af+4': 'limbus', 'relic+4': 'limbus' };
  if (JS) for (const [k, l] of Object.entries(JS)) for (const r of l) for (let i = 1; i + 1 < r.length; i += 2) for (const [, vs] of r[i + 1] || []) for (const [s, id, il] of vs) { const c = STEP[k + s]; if (c && il >= 119 && equipById.has(id)) sets.get(c).add(id); }

  // リンバスの免罪装備（src/absolved.mjs）。防具75件は入手方法の元データが「情報なし」なので、ここで足す
  for (const l of absol.lines) for (const e of l.list) { sets.get('absolved').add(e.id); sets.get('limbus').add(e.id); }
  // AF・レリックの+4で、専用装束のデータにも入手方法にも無い物：同じシリーズの+4がリンバスなら足す
  for (const e of equip) if (e.it.item_level === 119 && /\+4$/.test(e.it.ja) && !sets.get('limbus').has(e.id)) { const s = serOf.get(e.id); if (s && s.list.some(x => /\+4$/.test(x.it.ja) && sets.get('limbus').has(x.id))) sets.get('limbus').add(e.id); }

  // 元データの抜けを埋める（早見表の空欄が「無い」と読まれないように・2026-12-20）
  // ①同じシリーズ・同じ段階・同じLvで4部位がそのコンテンツにあり、残りの1部位だけ無い時 ②アンバスケードの防具は、シリーズの全部の段階がアンバスケード
  const tierEn = e => (String(e.it.en || '').match(/\+([0-9])$/) || [])[1] || '0', filled = [];
  // 一式で配るとは限らない所（アサルト・ログイン・イベント・エミネンス）は埋めない。元データで別の手に入り方の物が混ざったため
  const NOFILL = new Set(['assault', 'login', 'event', 'eminence']);
  for (const [key, set] of sets) if (!NOFILL.has(key)) for (const x of series) {
    const inn = x.list.filter(e => set.has(e.id)); if (new Set(inn.map(slotOf)).size < 3) continue;
    const put1 = e => { set.add(e.id); filled.push(key + '：' + e.it.ja); };
    if (key === 'ambuscade') { for (const e of x.list) if (!set.has(e.id) && e.it.item_level) put1(e); continue; }
    const tk = e => [tierEn(e), e.it.level, e.it.item_level || 0, e.it.jobs].join('/');
    for (const t of new Set(inn.map(tk))) {
      if (new Set(inn.filter(e => tk(e) === t).map(slotOf)).size !== 4) continue;
      const miss = x.list.filter(e => tk(e) === t && !set.has(e.id)), has = new Set(inn.filter(e => tk(e) === t).map(slotOf));
      const m = miss.filter(e => !has.has(slotOf(e))); if (m.length === 1) put1(m[0]);
    }
  }
  console.log('装備をまとめて探す 抜けを埋めた', filled.length, filled.join('・'));

  const IL = [['', 'すべて'], ['119-999', 'IL119'], ['100-118', 'IL100〜118'], ['91-99', 'Lv91〜99'], ['76-90', 'Lv76〜90'], ['1-75', 'Lv1〜75']];
  const eff = e => e.it.item_level || e.it.level;
  const ilChips = list => { const on = IL.filter(([r]) => { if (!r) return true; const [a, b] = r.split('-').map(Number); return list.some(e => eff(e) >= a && eff(e) <= b); }); return on.length < 3 ? '' : `<div class="jfilter ilfilter"><span class="lbl">IL・Lv：</span>${on.map(([r, ja], i) => `<button type="button" data-il="${r}"${i ? '' : ' class="on"'}>${ja}</button>`).join('')}</div>`; };
  const urls = [];
  const put = (f, html) => { fs.writeFileSync(path.join(dir, f), html); urls.push(`${ORIGIN}/gear/${f}`); };
  const pages = C.map(c => ({ c, list: [...sets.get(c[0])].map(i => equipById.get(i)) })).filter(p => p.list.length >= 5);
  const cnav = cur => `<nav class="catnav gearnav">${GROUPS.map(([g, ja]) => `<div><span class="lbl">${ja}</span>${pages.filter(p => p.c[3] === g).map(({ c }) => c[0] === cur ? `<b>${esc(c[1])}</b>` : `<a href="${BASE}gear/${c[0]}.html">${esc(c[1])}</a>`).join('')}</div>`).join('')}<div><span class="lbl">シリーズ別</span>${SP.map(([k, ja]) => `<a href="${BASE}gear/series-${k}.html">${ja}</a>`).join('')}</div></nav>`;
  const src = '<p class="note">入手方法は、外のウィキ <a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>（CC BY-SA 3.0）などから機械で仕分けました。強化の素材がそのコンテンツで手に入る物も入ります。抜けや違いがあるかもしれないので、くわしい条件は装備のページの「入手方法」で確かめてください。性能はゲーム内の説明文のままで、オーグメントは入りません。</p>';
  // シリーズ×部位の早見表（2026-12-20 ボス「そのシリーズの表みたいなのがないから、ぱっと見分からん」）。そのコンテンツの装備だけを載せ、+1・+2 は同じ欄にまとめる
  const jobText = m => { const l = ctx.JOB_LIST.filter(j => m & (1 << j.id)); return l.length >= 22 ? '全ジョブ' : l.map(j => j.jas).join('・'); };
  const tierNo = e => { const m = e.it.ja.match(/[+＋]([0-9０-９]+)$/); return m ? Number(m[1].normalize('NFKC')) : 0; };
  function serTable(ss, list) {
    const ids = new Set(list.map(e => e.id)), a = (e, t) => `<a href="${BASE}item/${e.id}.html">${esc(t)}</a>`;
    const cell = l => {
      const m = new Map(); for (const e of l) { const b = baseOf(e); if (!m.has(b)) m.set(b, []); m.get(b).push(e); }
      const out = [...m.values()].sort((x, y) => cmp(y[0], x[0]) || x[0].it.ja.length - y[0].it.ja.length).map(v => { v.sort((x, y) => tierNo(x) - tierNo(y)); return `<div>${a(v[0], v[0].it.ja)}${v.length > 1 ? `<small>${v.slice(1).map(e => a(e, tierNo(e) ? '+' + tierNo(e) : e.it.ja)).join(' ')}</small>` : ''}</div>`; });
      return out.length > 4 ? out.slice(0, 3).join('') + `<small>ほか${out.length - 3}種</small>` : out.join('');
    };
    const rows = ss.map(s => {
      const l = s.list.filter(e => ids.has(e.id)), n = new Map(); let any = 0;
      for (const e of l) { n.set(e.it.jobs, (n.get(e.it.jobs) || 0) + 1); any |= e.it.jobs; }
      const top = l.reduce((p, e) => (cmp(e, p) < 0 ? e : p)), jobs = [...n].sort((x, y) => y[1] - x[1])[0][0];
      return { s, l, any, top, jobs };
    }).sort((x, y) => bandOf(x.top.it) - bandOf(y.top.it) || (y.top.it.item_level || 0) - (x.top.it.item_level || 0) || y.top.it.level - x.top.it.level || x.s.name.localeCompare(y.s.name, 'ja'));
    return `<h2 id="series">シリーズの早見表 <span class="cnt">${rows.length}シリーズ</span></h2>
<div class="tw"><table class="grid sertbl serall"><thead><tr><th>シリーズ</th><th>ジョブ</th>${BODY5.map(b => `<th>${ALL_CATS.find(c => c[0] === b)[1]}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr data-j="${r.any}"><th><a href="${BASE}${r.s.url}">${esc(r.s.name)}</a><small>${r.top.it.item_level ? 'IL' + r.top.it.item_level : 'Lv' + r.top.it.level}</small></th><td class="jb3">${esc(jobText(r.jobs))}</td>${BODY5.map(b => { const l = r.l.filter(e => slotOf(e) === b); return `<td>${l.length ? cell(l) : '<i>－</i>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
<p class="note">防具のうち、3部位以上そろうシリーズだけの表です。「+1」などを押すと、その段階の装備が開きます。単品の防具・武器・アクセサリーは、下の一覧にあります。</p>`;
  }
  const MORE = { domain: `<p class="same"><a href="${BASE}domain.html"><b>ドメインベージョンの進み方（1日の上限・交換に要るポイントと日数）</b></a></p>`, limbus: `<p class="same"><a href="${BASE}gear/absolved.html"><b>リンバスの免罪装備だけを見る（${sets.get('absolved').size}件・系統と輝石の表つき）</b></a></p>`, abjuration: `<p class="same"><a href="${BASE}gear/absolved.html">レベレ・アウゲーなど、リンバスの免罪装備はこちら（${sets.get('absolved').size}件）</a></p>` };
  for (const { c, list } of pages) {
    if (c[0] === 'absolved') { absolvedPage(list); continue; }
    const [key, name, alias, , , , sec, , lead] = c;
    list.sort((a, b) => catIdx(a) - catIdx(b) || cmp(a, b));
    const groups = [...ALL_CATS.map((x, i) => [x[1], list.filter(e => catIdx(e) === i)]), ['そのほか', list.filter(e => catIdx(e) === 999)]].filter(([, l]) => l.length);
    const cnt = new Map(); for (const e of list) { const s = serOf.get(e.id); if (s) { if (!cnt.has(s)) cnt.set(s, new Set()); cnt.get(s).add(slotOf(e)); } }
    const ss = [...cnt].filter(([, x]) => x.size >= 3).map(([s]) => s).sort((a, b) => a.top - b.top || a.name.localeCompare(b.name, 'ja'));
    put(`${key}.html`, head(`${name}の装備一覧（${list.length.toLocaleString()}件）｜部位ごとに性能で見比べる｜${SITE_SHORT}`,
      `FF11の${name}で手に入る・強化する装備${list.length.toLocaleString()}件を、部位と武器の種類ごとに一覧。装備できるジョブと性能を見比べられ、ジョブとIL・Lvで絞り込めます。`, `${ORIGIN}/gear/${key}.html`)
      + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}gear/index.html">装備をまとめて探す</a> › ${esc(name)}</p>
<h1>${esc(name)}の装備一覧 <span class="cnt">${list.length.toLocaleString()}件</span></h1>
<p class="lead">${esc(lead || `${name}で手に入る装備です。`)}部位・武器の種類ごとに、IL・Lvの高い順に並べています。${sec ? `<a href="${BASE}contents.html#${sec}">どんなコンテンツか</a>` : ''}${key === 'abjuration' ? `どれとどれを渡すかは<a href="${BASE}abjuration.html">免罪符の一覧</a>へ。` : ''}${key === 'odyssey' ? `・<a href="${BASE}odyssey.html">シリーズとNMの一覧</a>` : ''}</p>
${MORE[key] || ''}
${jobChips}
${ss.length ? serTable(ss, list) + '<h2 id="list">装備の一覧（性能つき）</h2>' : ''}
${ilChips(list)}
<nav class="bands">${groups.map(([l, x]) => `<a href="#${encodeURIComponent(l)}" data-band="${esc(l)}">${esc(l)}<span>${x.length}</span></a>`).join('')}</nav>
<div class="tbl" data-ck="eq">${tableHead}${groups.map(([l, x]) => `<div class="band" id="${esc(l)}" data-band="${esc(l)}">${esc(l)} <span>${x.length}件</span></div>${x.map(rowHtml).join('')}`).join('')}</div>
<p class="none" hidden>この条件に合う装備はありません。</p>
${src}
<h2>ほかのコンテンツの装備</h2>${cnav(key)}
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  }

  // ── リンバスの免罪装備：まとめのページの見本。一式を1枚の表で（src/settable.mjs）。段階とジョブはボタンで切り替え
  function absolvedPage(all) {
    const L = absol.lines, jas = m => { const l = ctx.JOB_LIST.filter(j => m & (1 << j.id)); return l.length >= 22 ? '全ジョブ' : l.map(j => j.jas).join('・'); };
    const slot = e => (catOf.get(e.id) || [])[0], G = [2, 1, 0], su = [4, 4, 5];
    const of = (l, g) => l.list.filter(e => absol.info.get(e.id).g === g);
    const arm = L.filter(l => l.shard), wep = L.find(l => !l.shard);
    const sec = l => `<section class="absec" data-j="${l.list[0].it.jobs}"><h3 id="${l.key}">${esc([...l.names].reverse().join('・'))}</h3>
<p class="abjob">${esc(jas(l.list[0].it.jobs))}</p>
${G.map(g => `<div data-g="${g}"${g === 2 ? '' : ' hidden'}><p class="note"><b>${esc(l.names[g])}</b>（${GRADE[g]}・Su${su[g]}）＝「${esc(l.dark[g])}の〜」を${absol.stone(l.stone)}で解呪</p>${setTable({ list: of(l, g).map(e => ({ slot: slot(e), e })), esc, BASE })}</div>`).join('')}</section>`;
    const wrow = e => `<tr data-j="${e.it.jobs}"><th><a href="${BASE}item/${e.id}.html">${esc(e.it.ja)}</a></th><td>${esc((catOf.get(e.id) || ['', 'そのほか'])[1])}</td><td>${e.it.damage ? `D${e.it.damage}／隔${e.it.delay}` : ''}</td><td class="l">${esc(weaponText(e.text))}</td><td class="l">${esc(jas(e.it.jobs))}</td></tr>`;
    put('absolved.html', head(`リンバスの免罪装備まとめ（${all.length}件）｜レベレ・アウゲーなど｜${SITE_SHORT}`,
      `FF11のリンバスの素材で作る免罪装備${all.length}件を、一式ごとの表でまとめ。レベレ・スオーン・インドム・ドゥーテ・寵愛の防具は部位ごとの性能と5部位の合計、アウゲー・ダデュコ・テロパノの武器はDと隔と特徴を見比べられます。`, `${ORIGIN}/gear/absolved.html`)
      + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}gear/index.html">装備をまとめて探す</a> › <a href="${BASE}gear/limbus.html">リンバス</a> › 免罪装備</p>
<h1>リンバスの免罪装備 <span class="cnt">${all.length}件</span></h1>
<p class="lead">リンバスの素材で作った装備を、輝石で解呪して手に入れる、スペリア（Su）付きの装備です。防具は5系統、ほかに武器・盾・グリップがあり、合成の出来で3段階に分かれます。</p>
${jobChips}
<h2 id="how">シリーズの早見表</h2>
<div class="tw"><table class="grid sertbl"><thead><tr><th>シリーズ</th><th>ジョブ</th>${BODY5.map(b => `<th>${ALL_CATS.find(c => c[0] === b)[1]}</th>`).join('')}<th>解呪に要る輝石</th></tr></thead>${arm.map(l => `<tbody data-j="${l.list[0].it.jobs}">${G.map((g, n) => `<tr><th><a href="#${l.key}">${esc(l.names[g])}</a><small>${GRADE[g]}・Su${su[g]}</small></th>${n ? '' : `<td rowspan="3" class="jb3">${esc(jas(l.list[0].it.jobs))}</td>`}${BODY5.map(b => { const e = of(l, g).find(x => slot(x) === b); return `<td>${e ? absol.a(e.id, e.it.ja) : ''}</td>`; }).join('')}${n ? '' : `<td rowspan="3">${absol.stone(l.stone)}<small>${absol.a(l.shard, absol.shardName(l.shard))}5個などで作る</small></td>`}</tr>`).join('')}</tbody>`).join('')}</table></div>
<h3>武器・盾・グリップ</h3>
<div class="tw"><table class="grid sertbl"><thead><tr><th>種類</th>${G.map(g => `<th>${esc(wep.names[g])}<small>${GRADE[g]}・Su${su[g]}</small></th>`).join('')}<th>ジョブ</th></tr></thead><tbody>${of(wep, 2).sort((x, y) => catIdx(x) - catIdx(y)).map(e => `<tr data-j="${e.it.jobs}"><th>${esc((catOf.get(e.id) || ['', 'そのほか'])[1])}</th>${G.map(g => { const x = equipById.get(e.id - (2 - g)); return `<td>${absol.a(x.id, x.it.ja)}</td>`; }).join('')}<td class="jb3">${esc(jas(e.it.jobs))}</td></tr>`).join('')}</tbody></table></div>
<p class="note">武器・盾・グリップの解呪には、どれも${absol.stone(wep.stone)}（種族の欠片5種類などで作る）が要ります。輝石を作るには、欠片のほかにアスプロマターとメランマターも要ります。</p>
<h2 id="stats">シリーズごとの性能</h2>
<div class="abctl"><div class="jfilter" id="abg"><span class="lbl">段階：</span>${G.map(g => `<button type="button" data-g="${g}"${g === 2 ? ' class="on"' : ''}>${GRADE[g]}（Su${su[g]}）</button>`).join('')}</div></div>
${arm.map(sec).join('\n')}
<section class="absec"><h3 id="${wep.key}">武器・盾・グリップ（テロパノ・ダデュコ・アウゲー）</h3>
${G.map(g => `<div data-g="${g}"${g === 2 ? '' : ' hidden'}><p class="note"><b>${esc(wep.names[g])}</b>（${GRADE[g]}・Su${su[g]}）。「◯◯スキル+」の数値は表では省いています。</p><div class="tw"><table class="grid wtbl"><tr><th>名前</th><th>種類</th><th>D／隔</th><th>特徴</th><th>ジョブ</th></tr>${of(wep, g).sort((x, y) => catIdx(x) - catIdx(y)).map(wrow).join('')}</table></div></div>`).join('')}</section>
<h2 id="aug">オーグメントで付く性能</h2><p>手に入れた後、同じ輝石と粒子（テメナス粒子・アポリオン粒子）でオーグメントを付け、ランク30まで強化できます。付く値は、防具は <a href="${BASE}augment.html#absolved">系統・部位ごとの最大の値</a>、武器・盾・グリップは <a href="${BASE}augment.html#auge">今分かっている値</a> にまとめています。</p>
<h2 id="make">手に入れるまで</h2><ol class="absteps"><li>リンバスの宝箱から出る素材で、解呪の元の装備を合成する（対応する「ギルド金の書」が要る）。</li><li>種族の欠片とアスプロマター・メランマターを、テメナスかアポリオンのエントランスにいる Temenos Furnace・Apollyon Furnace にトレードして、輝石を作る。</li><li>解呪の元の装備と輝石を、同じ所にトレードすると免罪装備になる。</li><li>同じ輝石とテメナス粒子・アポリオン粒子で、オーグメントを付けて強化できる。付けたオーグメントは、同じ系統・同じ部位（武器は同じ種類）の上の段階へ引き継げる（元の装備は消える）。</li></ol>
<p class="note">作り方と対応は <a href="https://wiki.ffo.jp/html/526.html" rel="noopener" target="_blank">FF11用語辞典（リンバス）</a>と<a href="https://wiki.ffo.jp/html/5553.html" rel="noopener" target="_blank">同（免罪装備）</a>で確かめました。性能はゲーム内の説明文から表にした物で、オーグメントは入りません。ゲーム内の文のまま見たい時は<a href="${BASE}gear/limbus.html">リンバスの装備一覧</a>へ。免罪符で解呪する昔からの物は「<a href="${BASE}gear/abjuration.html">免罪装備（免罪符で解呪）</a>」へ。</p>
<h2>ほかのコンテンツの装備</h2>${cnav('absolved')}
</main><script>(function(){var q=function(s){return [].slice.call(document.querySelectorAll(s))};
function on(b){[].forEach.call(b.parentNode.querySelectorAll('button'),function(x){x.classList.toggle('on',x===b)})}
document.getElementById('abg').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;on(b);q('div[data-g]').forEach(function(x){x.hidden=x.getAttribute('data-g')!==b.getAttribute('data-g')})});
q('.jfilter button[data-job]').forEach(function(b){b.addEventListener('click',function(){on(b);var j=b.getAttribute('data-job');q('main [data-j]').forEach(function(x){x.hidden=!!j&&!(Number(x.getAttribute('data-j'))&Math.pow(2,Number(j)))})})});
})();</script>` + foot);
  }

  // ── シリーズのページ（シリーズ＝帯。頭→足の順）
  for (const [k, ja] of SP) {
    const l = series.filter(s => s.page === k); if (!l.length) continue;
    const all = l.flatMap(s => s.list);
    put(`series-${k}.html`, head(`防具のシリーズ一覧（${ja}・${l.length}シリーズ）｜頭から足まで性能つき｜${SITE_SHORT}`,
      `FF11の防具を、シリーズ（一式）ごとに頭・胴・両手・両脚・両足の順に並べ、性能と装備できるジョブを見比べられる一覧（${ja}・${l.length}シリーズ）。`, `${ORIGIN}/gear/series-${k}.html`)
      + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}gear/index.html">装備をまとめて探す</a> › シリーズ（${ja}）</p>
<h1>防具のシリーズ一覧 <span class="cnt">${ja}・${l.length}シリーズ</span></h1>
<p class="lead">防具を、シリーズ（一式）ごとに頭・胴・両手・両脚・両足の順に並べています。強化した物（+1〜）も同じシリーズに入ります。ページは、シリーズの中でいちばん高いIL・Lvで分けています。</p>
<nav class="catnav"><div><span class="lbl">IL・Lv</span>${SP.map(([x, j]) => x === k ? `<b>${j}</b>` : `<a href="${BASE}gear/series-${x}.html">${j}</a>`).join('')}</div></nav>
${jobChips}
<details class="ltw"${l.length <= 100 ? ' open' : ''}><summary>シリーズの名前から選ぶ（${l.length}・ジョブで絞ると、そのジョブの物だけになります）</summary><div class="bands sbands">${l.map(s => `<a href="#${s.id}" data-band="${s.id}">${esc(s.name)}<span>${s.list.length}</span></a>`).join('')}</div></details>
<div class="tbl" data-ck="eq">${tableHead}${l.map(s => `<div class="band" id="${s.id}" data-band="${s.id}">${esc(s.name)} <span>${s.list.length}件</span><small class="era">${esc(s.w)}・${s.lv}</small></div>${s.list.map(rowHtml).join('')}`).join('')}</div>
<p class="none" hidden>この条件に合う装備はありません。</p>
<p class="note">シリーズは、英語名の頭の語が同じで、5部位のうち3部位以上ある防具です。まれに、名前の頭が同じだけの別の装備が混ざります。見た目が同じ装備は「<a href="${BASE}looks/series-il.html">見た目をシリーズで探す</a>」、ジョブごとの専用装束は「<a href="${BASE}jobsets.html">AF・レリック・エンピリアン装束</a>」にもまとめています。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  }

  // ── 入口
  const tl = (p) => tile(`${BASE}gear/${p.c[0]}.html`, p.c[1], p.list.length, p.c[1].replace(/^[～（]/, '').slice(0, 1), 'w');
  put('index.html', head(`装備をまとめて探す（コンテンツ別・シリーズ別）｜${SITE_SHORT}`,
    `FF11の装備を、手に入るコンテンツ（${pages.slice(0, 5).map(p => p.c[1]).join('・')}など${pages.length}種）ごと、防具のシリーズ（${series.length}）ごとにまとめて見比べられる入口。`, `${ORIGIN}/gear/index.html`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 装備をまとめて探す</p><h1>装備をまとめて探す</h1>
<p class="lead">手に入るコンテンツごと、防具のシリーズごとに、性能つきで並べています。開いた先で、ジョブやIL・Lvで絞れます。部位や武器の種類で見たい時は<a href="${BASE}#armor">トップの一覧</a>へ。</p>
<h2 id="content">コンテンツ別 <span class="cnt">${pages.length}種</span></h2>
${GROUPS.map(([g, ja]) => `<h3>${ja}</h3><div class="tiles gtiles">${pages.filter(p => p.c[3] === g).map(tl).join('')}</div>`).join('\n')}
<h2 id="series">シリーズ別（防具の一式） <span class="cnt">${series.length}シリーズ</span></h2>
<div class="tiles gtiles">${SP.map(([k, ja]) => { const n = series.filter(s => s.page === k).length; return n ? tile(`${BASE}gear/series-${k}.html`, ja, n, '式').replace('件</span>', 'シリーズ</span>') : ''; }).join('')}${JS ? tile(`${BASE}jobsets.html`, 'AF・レリック・エンピ装束', fullName.size, '◆') : ''}</div>
${src}
</main>` + foot);
  console.log('装備をまとめて探す コンテンツ', pages.map(p => p.c[1] + p.list.length).join('・'), '／シリーズ', series.length);
  // 歯止め：仕分けの元の形が変わって空になったら気づけるように
  if (pages.length < C.length - 4 || series.length < 200) throw new Error(`装備をまとめて探す：コンテンツ ${pages.length}種・シリーズ ${series.length} は少なすぎる`);
  return {
    urls, count: pages.length, series: series.length,
    pageOf: new Map(pages.filter(p => p.c[6]).map(p => [p.c[6], [p.c[0], p.c[1], p.list.length]])),
    // 名前で探す用：[URL, 名前, 呼び名, 欄に出す字]
    find: [...pages.map(p => [`gear/${p.c[0]}.html`, p.c[0] === 'absolved' ? 'リンバスの免罪装備まとめ' : `${p.c[1]}の装備一覧`, `${p.c[1]}・${p.c[2]}`, `${p.list.length}件`]), ...series.map(s => [s.url, s.name, `${s.w}・シリーズ・${s.jas.join('・')}`, `防具のシリーズ・${s.lv}`])],
  };
}
