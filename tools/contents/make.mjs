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
const pick = async (id, from, to, kind, only) => {
  let l = names(sec(await text(id), from, to), kind);
  if (kind === 'gear' || kind === 'item') l = l.filter(([n]) => linked.get(id).has(n));
  return only ? l.filter(([n]) => only.includes(n)) : l;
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
};
const out = {};
for (const [k, [wiki, rows]] of Object.entries(SPEC)) {
  out[k] = { wiki: [...new Set([wiki, ...rows.map(r => r[2])])], rows: [] };
  for (const [label, kind, id, from, to, only] of rows) {
    let l = await pick(id, from, to, kind, only);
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
