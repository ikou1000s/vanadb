// data/contents.json を作り直す（リポジトリ直下で node tools/contents/make.mjs）。2026-12-07 クロド
// FF11用語辞典の各コンテンツの記事の決まった節から、ゲームのデータ（data/items.lua・key_items.lua・zones.lua）の名前と合った物だけを拾う。
// 拾い方：節の文の中で、データの名前（エリア・だいじなもの・アイテム・称号）を長い物から順に当てる（「ヴォルトダブレット」の中の「ダブレット」、称号「ケイ・コンバスター」の中の「コンバスター」は拾わない）。
// 装備・アイテムは、さらに記事の中でリンクになっている名前だけ（「メッセージ」の中の「セージ」のような偶然の一致を除く）。魔法の巻物（魔法と同じ名前）は拾わない。
// 行の形：[見出し, 種類（zone/ki/gear/item）, [[名前, [番号…]]…]]。src/contents.mjs が contents.html にする。
import fs from 'fs';
const UA = { 'User-Agent': 'Mozilla/5.0' };
const load = (f, re, keep = () => true) => { const m = new Map(); for (const x of fs.readFileSync('data/' + f, 'utf8').matchAll(re)) { if (!keep(x)) continue; const a = m.get(x[2]) || []; a.push(+x[1]); m.set(x[2], a); } return m; };
const RE = /\[(\d+)\] = \{id=\d+,en="[^"]*",ja="([^"]*)"([^}]*)\}/g;
const SP = new Set([...fs.readFileSync('data/spells.lua', 'utf8').matchAll(/ja="([^"]*)"/g)].map(m => m[1]));
const DB = {
  zone: load('zones.lua', RE, x => x[2] !== 'unknown'),
  ki: load('key_items.lua', RE, x => x[2] !== 'だいじなもの'),
  gear: load('items.lua', RE, x => /category="(Weapon|Armor)"/.test(x[3])),
  item: load('items.lua', RE, x => !/category="(Weapon|Armor)"/.test(x[3]) && !SP.has(x[2])),
};
const TITLE = load('titles.lua', /\[(\d+)\] = \{id=\d+,en="[^"]*",ja="([^"]*)"()/g);
const pages = new Map(), linked = new Map(), titles = new Map();
const text = async id => {
  if (!pages.has(id)) {
    const h = await (await fetch(`https://wiki.ffo.jp/html/${id}.html`, { headers: UA })).text();
    titles.set(id, ((/<title>([^<]*)<\/title>/.exec(h) || [])[1] || '').replace(/\/FF11用語辞典.*$/, '').trim());
    linked.set(id, new Set([...h.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map(m => m[1].trim())));
    pages.set(id, h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<br\s*\/?>/g, '\n').replace(/<\/(p|li|h\d|tr|td|th|div|dt|dd)>/g, '\n').replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').split('\n').map(s => s.trim()).filter(Boolean));
  }
  return pages.get(id);
};
// 節：見出しの行（本文の側＝最後に出てくる物）から、次の見出しの行まで
const sec = (L, from, to) => { const a = from ? L.lastIndexOf(from) : 0; if (a < 0) throw new Error('見出しが無い：' + from); let b = to ? L.indexOf(to, a + 1) : L.length; if (b < 0) b = L.length; return L.slice(a + 1, b).join('\n'); };
// 節の文の中の名前（長い物から当て、重なる短い物は捨てる）。出てきた順
const ALL = new Map(); for (const [k, M] of [...Object.entries(DB), ['title', TITLE]]) for (const n of M.keys()) if (n.length >= 2) ALL.set(n, [...(ALL.get(n) || []), k]);
const names = (t, kind) => {
  const hit = [];
  for (const [n, ks] of ALL) { let i = t.indexOf(n); while (i >= 0) { hit.push([i, n, ks]); i = t.indexOf(n, i + 1); } }
  hit.sort((x, y) => y[1].length - x[1].length || x[0] - y[0]);
  const used = new Array(t.length).fill(false), ok = [];
  for (const [i, n, ks] of hit) { let f = true; for (let k = i; k < i + n.length; k++) if (used[k]) { f = false; break; } if (!f) continue; for (let k = i; k < i + n.length; k++) used[k] = true; if (ks.includes(kind)) ok.push([i, n]); }
  ok.sort((x, y) => x[0] - y[0]);
  return [...new Set(ok.map(x => x[1]))].map(n => [n, DB[kind].get(n)]);
};
// only：名前の一覧なら、その名前だけ。'line' なら、節の中で1行まるごとその名前の物だけ（表の名前の欄。説明の文の中の「羊皮紙」などを除く）
const pick = async (id, from, to, kind, only) => {
  const t = sec(await text(id), from, to);
  let l = names(t, kind);
  if (kind === 'gear' || kind === 'item') l = l.filter(([n]) => linked.get(id).has(n));
  if (only === 'line') { const L = new Set(t.split('\n')); return l.filter(([n]) => L.has(n)); }
  return only ? l.filter(([n]) => only.includes(n)) : l;
};
// サルベージ装備の表：組の名前の行（旧＝「アレスプレートアーマー」の1行、新＝「アレスプレートアーマー+1」「ケールプレートアーマー」の2行）、
// 見出し「ジョブ・部位・15装備…」（新は「45装備・図案」）の後に、[完成品, （ジョブ）, 部位, 素になる装備…] の行が続く。
// 完成品＝次の行（ジョブの欄がある行は次の次）が部位の装備。組ごとに [組の名前, [[名前, [番号]]…]]
const sets = async (id, from, to) => {
  const L = sec(await text(id), from, to).split('\n'), PART = new Set(['頭', '胴', '両手', '両脚', '両足']), lk = linked.get(id);
  const isGear = n => DB.gear.has(n) && lk.has(n), out = [];
  for (let i = 0; i < L.length; i++) {
    if (L[i] === 'ジョブ' && L[i + 1] === '部位') { out.push([L.slice(i - (L[i + 2] === '45装備' ? 2 : 1), i).join('・'), []]); continue; }
    if (out.length && isGear(L[i]) && (PART.has(L[i + 1]) || PART.has(L[i + 2]) && !isGear(L[i + 1]))) out.at(-1)[1].push([L[i], DB.gear.get(L[i])]);
  }
  return out.filter(s => s[0] && s[1].length);
};

// コンテンツごと：記事の番号と、行（見出し・種類・記事・節の始まり・節の終わり・拾う名前を絞る時の一覧）
const SPEC = {
  limbus: [526, [
    ['舞台', 'zone', 526, '概要', '突入条件', ['テメナス', 'アポリオン']],
    ['入口に近いエリア', 'zone', 526, '突入条件', '攻略の目的', ['アル・タユ']],
    ['入るのに要るだいじなもの', 'ki', 526, '突入条件', '攻略の目的'],
    ['手に入る装備', 'gear', 526, null, null],
  ]],
  magian: [19248, [
    ['受ける場所', 'zone', 19248, '概要', '試練の共通事項'],
    ['だいじなもの', 'ki', 19248, '概要', '試練の共通事項'],
    ['試練の確認に使う物', 'item', 19248, '試練の共通事項', '試練の一覧', ['メイジャンの眼鏡']],
  ]],
  wanted: [32285, [
    ['討伐の相手がいるエリア', 'zone', 32285, 'ユニティ：ウォンテッド1', '歴史'],
  ]],
  domain: [34044, [
    ['舞台', 'zone', 34044, '内容', '参加条件'],
  ]],
  ambuscade: [35476, [
    ['受付の場所', 'zone', 35476, '参加条件と手順', '入室時の登録申請について', ['マウラ']],
    ['入るのに要るだいじなもの', 'ki', 35476, '参加条件と手順', '入室時の登録申請について'],
    ['ジョブマント', 'gear', 35791, null, null],
    ['武器 第1段階（トッコ）', 'gear', 37484, '第1段階（トッコ武器）', '第2段階（アジャ武器）'],
    ['武器 第2段階（アジャ）', 'gear', 37484, '第2段階（アジャ武器）', '第3段階（エレタ武器）'],
    ['武器 第3段階（エレタ）', 'gear', 37484, '第3段階（エレタ武器）', '第4段階（カジャ武器）'],
    ['武器 第4段階（カジャ）', 'gear', 37484, '第4段階（カジャ武器）', '最終段階（パルスアームズ）'],
    ['武器 最終段階（パルスアームズ）', 'gear', 37484, '最終段階（パルスアームズ）', 'コンセプト'],
    ['防具', 'gear', 35948, null, null],
  ]],
  omen: [35829, [
    ['舞台', 'zone', 35829, '概要', '参加条件'],
    ['受付のエリア', 'zone', 35829, '準備', 'BF「オーメン」', ['醴泉島']],
    ['だいじなもの', 'ki', 35829, '参加条件', '準備'],
    ['ボスが落とす装備', 'gear', 35829, '報酬', '歴史'],
    ['ボスが落とす素材など', 'item', 35829, '報酬', '歴史'],
  ]],
  divergence: [36771, [
    ['舞台', 'zone', 36771, 'エリア一覧', '突入条件'],
    ['入口のエリア', 'zone', 36771, 'エリア一覧', '突入条件'],
    ['だいじなもの', 'ki', 36771, '突入条件', '進行手順', ['空虚な砂時計']],
    ['戦利品（素材）', 'item', 36771, '戦利品', '週替わりエリアボーナス'],
  ]],
  sortie: [38599, [
    ['舞台', 'zone', 38599, null, 'ページ内メニュー'],
    ['受付のエリア', 'zone', 38599, '突入条件', '退出方法', ['リファーリア']],
    ['だいじなもの', 'ki', 38599, '突入条件', '退出方法'],
    ['戦利品', 'item', 38599, '戦利品', '名称について'],
  ]],
  // ↓ 2026-12-07 追加：ビシージ・アサルト・サルベージ・ナイズル島踏査指令・エインヘリヤル・カンパニエ・ミーブル・バローズ・スカーム・ベガリーインスペクター
  besieged: [34, [
    ['舞台（市街戦）', 'zone', 34, '市街戦', '市街戦の特徴', ['アルザビ']],
    ['蛮族軍を迎え撃つエリア（防衛戦）', 'zone', 34, '防衛戦（野戦）', '市街戦', ['ワジャーム樹林', 'バフラウ段丘']],
    ['市街戦で配られるテンポラリアイテム', 'item', 11419, 'テンポラリアイテム一覧', '変更後のアイテム', 'line'],
  ]],
  assault: [292, [
    ['作戦領域', 'zone', 292, '概要', 'アサルト一覧', ['ルジャワン霊窟', 'マムージャ兵訓練所', 'レベロス風穴', 'ペリキア', 'イルルシ環礁', 'ナイズル島']],
    ['監視哨のあるエリア', 'zone', 292, '概要', 'アサルト一覧', ['カダーバの浮沼', 'バフラウ段丘', 'ゼオルム火山', 'アラパゴ暗礁域', 'アルザダール海底遺跡群']],
    ['だいじなもの', 'ki', 292, '作戦に応募する', '作戦を遂行する'],
  ]],
  salvage: [6979, [
    ['舞台（遺構）', 'zone', 6979, null, null, ['ゼオルム遺構', 'アラパゴ遺構', 'バフラウ遺構', '銀海遺構']],
    ['入るのに要るだいじなもの', 'ki', 6979, '参加条件・方法', 'BF一覧'],
    ['旧サルベージ装備', 'gear', 14444, '旧サルベージ装備', '新サルベージ装備'],
    ['旧サルベージ装備の仕上げに使う素材', 'item', 14444, '旧サルベージ装備', '新サルベージ装備', ['オリハルコン', 'アルザビウーツ鋼', 'ブラッドウッド材', 'ワモーラクロス', 'マーリドのなめし革']],
    ['新サルベージ装備', 'gear', 14444, '新サルベージ装備', '設定'],
    ['新サルベージ装備に使う図案', 'item', 14444, '新サルベージ装備', '設定', ['赤の図案', '青の図案', '黄の図案', '緑の図案', '紫の図案']],
  ]],
  nyzul: [11114, [
    ['作戦領域', 'zone', 11114, null, 'ページ内メニュー', ['ナイズル島']],
    ['だいじなもの', 'ki', 11114, '全体の流れ', '戦術目標の攻略'],
    ['20ブロックごとのHNMが落とす装備', 'gear', 11114, '報酬', 'その他'],
  ]],
  einherjar: [12230, [
    ['舞台', 'zone', 12230, null, 'ページ内メニュー', ['ハザルム試験場']],
    ['ランプを買うエリア', 'zone', 12230, '参加条件について', 'ハザルム試験場', ['ナシュモ']],
    ['入るのに使うアイテム', 'item', 12230, '参加条件について', 'ハザルム試験場', ['煙の出ているランプ', '灯されたランプ']],
    ['だいじなもの', 'ki', 12230, 'ハザルム試験場', '攻略情報'],
  ]],
  campaign: [13439, [
    ['戦況を聞けるNPCがいるエリア', 'zone', 13928, '開始と終了', '手順'],
    ['連合軍戦績で受け取るテンポラリアイテム', 'item', 13928, '手順', '敵モンスター', 'line'],
  ]],
  meeble: [27278, [
    ['受付のエリア', 'zone', 27278, '進め方', '補足', ['ジュノ上層']],
    ['地下洞窟の入口があるエリア', 'zone', 27278, '進め方', '補足', ['ソロムグ原野', 'バタリア丘陵']],
    ['だいじなもの', 'ki', 27278, '進め方', '補足'],
    ['グリモア', 'item', 27278, 'グリモアについて', 'プログラムについて', 'line'],
    ['ソロムグ原野の地下洞窟のボスが落とす装備', 'gear', 27278, 'ソロムグ原野の地下洞窟', 'バタリア丘陵の地下洞窟'],
    ['バタリア丘陵の地下洞窟のボスが落とす装備', 'gear', 27278, 'バタリア丘陵の地下洞窟', '歴史'],
    ['破級のボスが落とす素材', 'item', 27278, '報酬一覧', '歴史'],
  ]],
  skirmish: [28296, [
    ['舞台', 'zone', 28296, '対象エリアと主な戦利品', '事前準備', ['ララ水道〔Ｕ〕', 'シルダス洞窟〔Ｕ〕', 'ヨルシア森林〔Ｕ〕']],
    ['受付のエリア（シミューラクラムを作る）', 'zone', 28296, 'シミューラクラムを入手', '入口の確認と移動', ['東アドゥリン']],
    ['戦利品（霊石・翅）', 'item', 28296, '対象エリアと主な戦利品', '事前準備'],
    ['武器・防具を打ち直すだいじなもの', 'ki', 28296, '対象エリアと主な戦利品', '事前準備'],
    ['スカーム武器', 'gear', 28952, '一覧', '打ち直し'],
    ['スカーム防具', 'gear', 29547, 'NQ', 'HQ(+1)'],
  ]],
  vagary: [32908, [
    ['レイヤーエリア戦の入口', 'zone', 32908, 'レイヤーエリア戦', 'バトルフィールド戦', ['ラ・カザナル宮外郭']],
    ['バトルフィールド戦の入口', 'zone', 32908, 'バトルフィールド戦', '世界設定', ['ラ・カザナル宮天守']],
    ['入場の宝珠・戦利品の交換（Odyssean Passage）', 'zone', 32908, 'レイヤーエリア戦', 'バトルフィールド戦', ['リファーリア']],
    ['だいじなもの', 'ki', 32908, 'レイヤーエリア戦', 'バトルフィールド戦'],
    ['アイテム', 'item', 32908, 'レイヤーエリア戦', 'バトルフィールド戦'],
  ]],
  // ↓ 2026-12-08 追加：アビセア・ヴォイドウォッチ・ナイズル島未開領域踏査指令・オデシー
  abyssea: [19238, [
    ['舞台（アビセアのエリア）', 'zone', 19238, '所属エリア', 'バトルエリア拡張コンテンツ'],
  ]],
  voidwatch: [23633, [
    ['対象エリア', 'zone', 23633, '対象エリア', '変遷'],
    ['だいじなもの', 'ki', 23633, '参加条件', '報酬'],
  ]],
  nyzul2: [26165, [
    ['作戦領域', 'zone', 26165, null, '出現する敵', ['ナイズル島']],
    ['20ブロックごとのHNMが落とす装備', 'gear', 26165, '20ブロック毎にいるHNMからの装備品', '天文盤'],
    ['装備を強化するだいじなもの（天文盤）', 'ki', 26165, '天文盤', '攻略'],
  ]],
  odyssey: [37953, [
    // 舞台は記事では「ウォークオブエコーズ〔Ｐ〕」で、データの〔Ｐ１〕〔Ｐ２〕のどちらか決められないので載せない（素の「ウォークオブエコーズ」は別のエリア）
    ['受付のエリア', 'zone', 37953, '占有条件', '専用ポイント「イザット(Izzat)」', ['ラバオ']],
    ['だいじなもの', 'ki', 37953, '占有条件', '専用ポイント「イザット(Izzat)」'],
    ['シェオル A～Cの強化素材', 'item', 37953, null, '占有条件', ['色褪せた鱗', '色褪せた皮', '色褪せた羽']],
  ]],
  // ↓ 2026-12-08 追加：レギオン（舞台は記事では「アブダルスの模型-レギオン」で、データはA・Bに分かれているので、その名前で始まるエリアを下の特別扱いで拾う）
  legion: [26238, [
    ['舞台', 'zone', 26238, '参加条件', 'BF'],
    ['受付のエリア', 'zone', 26238, '参加条件', 'BF', ['ロランベリー耕地']],
    ['だいじなもの', 'ki', 26238, '参加条件', '報酬'],
    ['エレメンタルを倒すと配られるテンポラリアイテム', 'item', 26238, 'BF', '報酬', 'line'],
    ['軍団戦績で交換する装備', 'gear', 26700, '報酬一覧', '関連項目'],
  ]],
  menace: [28708, [
    ['対応するフィールドエリア', 'zone', 28708, 'NMリスト', '報酬について', ['ケイザック古戦場', 'エヌティエル水林', 'モリマー台地', 'マリアミ渓谷', 'ヨルシア森林', 'カミール山麓']],
    ['だいじなもの', 'ki', 28708, '概要及び参加条件', '報酬について'],
    // 本記事の「戦利品一覧」は【メナスプラズム】28856 の記事に任せているので、装備と素材はそちらの表から
    ['戦利品・メナスプラズムで交換する装備', 'gear', 28856, '戦利品及び交換リスト', '関連項目'],
    ['戦利品の素材', 'item', 28856, '素材', '関連項目'],
  ]],
  // ↓ 2026-12-08 追加：ギアスフェット（メナスインスペクターは同じ日の後の回で、上の menace として足した＝舞台の〔Ｕ〕は載せず、対応するフィールドエリアとして出す）
  geas: [33515, [
    ['舞台', 'zone', 33515, '内容', '参加条件', ['エスカ-ジ・タ', 'エスカ-ル・オン', '醴泉島']],
    ['装備を強化するNPCのいるエリア', 'zone', 33515, '装備の強化及び下取り', '対象となる装備', ['ノーグ']],
    ['だいじなもの', 'ki', 33515, '参加条件', '装備の強化及び下取り'],
    ['NMが落とす装備', 'gear', 33515, '対象となる装備', 'グレーリキッドについて'],
  ]],
};
const out = {};
for (const [k, [wiki, rows]] of Object.entries(SPEC)) {
  out[k] = { wiki: [...new Set([wiki, ...rows.map(r => r[2])])], rows: [] };
  await text(wiki); // 説明の文の元の記事（行に使わない時も、題を出典に載せる）
  for (const [label, kind, id, from, to, only] of rows) {
    if (k === 'salvage' && kind === 'gear') {
      // サルベージ装備は組ごと（旧＝アレスプレートアーマーなど5組の完成品、新＝+1と新しい組）
      const S = await sets(id, from, to);
      for (const [t, l] of S) out[k].rows.push([`${label}：${t}`, 'gear', l]);
      console.log('  組', label, S.map(s => s[0] + s[1].length).join(' '));
      continue;
    }
    let l = await pick(id, from, to, kind, only);
    if (k === 'legion' && label === '舞台') {
      // 記事の「アブダルスの模型-レギオン」を、データのA・B（同じ名前で始まるエリア）に当てる
      l = sec(await text(id), from, to).includes('アブダルスの模型-レギオン') ? [...DB.zone.keys()].filter(n => n.startsWith('アブダルスの模型-レギオン')).sort().map(n => [n, DB.zone.get(n)]) : [];
    }
    if (k === 'ambuscade' && label === '防具') {
      // 防具はシリーズごと：指輪（「◯◯リング」「◯◯の指輪」）の名前の頭で、頭・胴・両手・両脚・両足をまとめる
      const rings = l.filter(([n]) => /(リング|の指輪)$/.test(n));
      for (const r of rings) { const p = r[0].replace(/(リング|の指輪)$/, ''); out[k].rows.push([p, 'gear', [...l.filter(([n]) => n.startsWith(p) && n !== r[0]), r]]); }
      const rest = l.filter(([n]) => !rings.some(r => n.startsWith(r[0].replace(/(リング|の指輪)$/, ''))));
      if (rest.length) console.log('シリーズに入らなかった防具', rest.map(x => x[0]).join(' '));
      continue;
    }
    if (k === 'divergence' && label === '戦利品（素材）') {
      // 記事の「ヴォルト装備」（エリアごとのNMが落とす）：名前が「ヴォルト」で始まる防具
      const v = [...DB.gear.keys()].filter(n => n.startsWith('ヴォルト')).map(n => [n, DB.gear.get(n)]).sort((a, b) => a[1][0] - b[1][0]);
      out[k].rows.push(['NMが落とす装備（ヴォルト装備）', 'gear', v]);
    }
    // ダイバージェンスの「エリア一覧」の表は、舞台（〔Ｄ〕のエリア）と入口のエリアが交互に並ぶ
    if (k === 'divergence' && label === '舞台') l = l.filter(([n]) => n.endsWith('〔Ｄ〕'));
    if (k === 'divergence' && label === '入口のエリア') l = l.filter(([n]) => !n.endsWith('〔Ｄ〕'));
    if (k === 'sortie' && label === '舞台') {
      // 記事の冒頭「ラ・カザナル宮外郭〔Ｕ〕を舞台に…同名のエリア〔Ｕ１〕〔Ｕ２〕〔Ｕ３〕がある」：エリアの名前にして、データにある物だけ
      const t = sec(await text(id), null, 'ページ内メニュー');
      l = ['〔Ｕ１〕', '〔Ｕ２〕', '〔Ｕ３〕'].filter(u => t.includes(u)).map(u => 'ラ・カザナル宮外郭' + u).filter(n => DB.zone.has(n)).map(n => [n, DB.zone.get(n)]);
    }
    out[k].rows.push([label, kind, l]);
  }
}
for (const v of Object.values(out)) v.titles = v.wiki.map(i => titles.get(i)).filter(Boolean);
fs.writeFileSync('data/contents.json', JSON.stringify(out));
for (const [k, v] of Object.entries(out)) { console.log('==', k, v.wiki.join(','), v.titles.join('・')); for (const [l, kind, x] of v.rows) console.log('  ', l, kind, x.length, x.map(y => y[0]).join(' ')); }
