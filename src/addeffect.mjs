// 追加効果の付く武器・防具 → addeffect.html（2026-12-25・Addness fc1958b6）
// 元はゲームの性能の文の「追加効果:」だけ。出る確率・威力は書かれていないので載せない
import fs from 'node:fs';
import path from 'node:path';
const G = [
  ['吸収・回復', 'drain', 'HP吸収武器・MP吸収武器・ドレイン武器・アスピル武器・TP吸収', /吸収|回復|アブゾ/],
  ['ダメージが増える', 'dmg', '属性ダメージ武器・追加ダメージ', /ダメージ|スパイク|自分のTP|コロッサル/],
  ['動きを止める・行動を減らす', 'stop', '睡眠武器・麻痺武器・スタン武器・サイレス武器', /麻痺|スタン|睡眠|眠り|静寂|バインド|石化|スロウ|[ヘへ]ヴィ|アムネジア|テラー|デス$/],
  ['体力を削る・能力を下げる', 'weak', '毒武器・防御力ダウン武器・ディスペル武器', /毒|ダウン|暗闇|呪い|チョーク|アドル|フラッシュ|ディスペル|被クリティカル/],
  ['自分に良い効果', 'self', 'ヘイスト武器', /ヘイスト|リジェネ|アップ|ブリンク|スナップ|とんずら/],
  ['そのほか', 'etc', '', /./],
];
export function writeAddEffect({ items, desc, hasPage, catOf, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile }) {
  const by = new Map(), all = new Set();
  for (const [id, it] of items) {
    if (!['Weapon', 'Armor'].includes(it.category) || !it.ja || !hasPage(id)) continue;
    for (const m of String((desc.get(id) || {}).ja || '').matchAll(/(\S*:|対[^\s:]+?)?追加効果(?:\([^)]*\))?[:：]([^\n]*)/g)) {
      const pre = (m[1] || '').replace(/:$/, ''), k = m[2].replace(/ アフターグロウ.*$| エンチャント:.*$| 夜間:.*$/, '').replace(/^へヴィ/, 'ヘヴィ').replace(/^眠り$/, '睡眠').trim(); if (!k) continue; // へ（ひらがな）と「眠り」は同じ効果の書き方の違い
      if (!by.has(k)) by.set(k, []); if (!by.get(k).some(x => x[0] === id)) by.get(k).push([id, it, pre]); all.add(id);
    }
  }
  if (all.size < 400) throw new Error('追加効果の装備の数が少なすぎる：' + all.size);
  const lv = it => it.item_level || it.level, a = ([id, it, pre]) => `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a><small>（${it.item_level ? 'IL' + it.item_level : 'Lv' + it.level}${pre ? '・' + esc(pre) : ''}）</small>`;
  const cell = l => { const g = new Map(); for (const x of l) { const c = (catOf.get(x[0]) || ['', 'そのほか'])[1]; if (!g.has(c)) g.set(c, new Map()); const m = g.get(c), k = x[1].ja + x[2]; if (!m.has(k) || lv(m.get(k)[1]) < lv(x[1])) m.set(k, x); }
    return [...g].map(([c, m]) => `<b>${esc(c)}</b>　${[...m.values()].sort((x, y) => lv(y[1]) - lv(x[1]) || x[0] - y[0]).map(a).join('・')}`).join('<br>'); };
  const L = G.map(([ja, id, al]) => [ja, id, al, [...by].filter(([k]) => G.find(g => g[3].test(k))[1] === id).sort((x, y) => y[1].length - x[1].length)]).filter(g => g[3].length);
  const html = head(`追加効果の付く武器の一覧｜HP吸収・睡眠・麻痺・属性ダメージなど${by.size}種類｜${SITE_SHORT}`, `FF11の、攻撃した時に追加効果が出る武器・矢弾${all.size}品の一覧。HP吸収・MP吸収・睡眠・麻痺・スタン・毒・防御力ダウン・属性ダメージ・ヘイストなど、効果ごとに武器の種類で分けました。`, `${ORIGIN}/addeffect.html`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 追加効果の付く武器</p><h1>追加効果の付く武器 <span class="cnt">${all.size}品</span></h1>
<p class="lead">性能の文に「追加効果」と書かれた武器・矢弾などを、出る効果ごとに集めました。武器の種類ごとに、レベルの高い順です。</p>
<p class="note">効果が出る確率と強さは、ゲームの性能の文に書かれていないので載せていません。同じ名前で段階のある物は、いちばんレベルの高い物だけを載せています。</p>
<nav class="bands">${L.map(([ja, id, , l]) => `<a href="#${id}" data-band="${esc(ja)}">${esc(ja)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="row"><label>効果・名前</label><input type="search" class="tfilter" data-for="ade" placeholder="効果や武器の名前の一部で絞る（例：吸収・スタン・短剣）"></div>
<div class="tbl simple2" id="ade"><div class="r h"><div class="c-n">追加効果</div><div class="c-fx">武器の種類と名前</div></div>${L.map(([ja, id, , l]) => `<div class="band" id="${id}" data-band="${esc(ja)}">${esc(ja)} <span>${l.length}種類</span></div>${l.map(([k, x]) => `<div class="r"><div class="c-n"><b>${esc(k)}</b><small>${x.length}品</small></div><div class="c-fx">${cell(x)}</div></div>`).join('')}`).join('')}</div>
<p class="same"><a href="${BASE}search.html">性能で探す</a><a href="${BASE}enchant.html">使うと効果が出る装備</a><a href="${BASE}rema.html">レリック・ミシックなどの武器</a></p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, 'addeffect.html'), html);
  return { count: all.size, kinds: by.size, by: L.map(g => g[0] + g[3].length).join('・'), urls: [`${ORIGIN}/addeffect.html`], tile: tile(`${BASE}addeffect.html`, '追加効果の付く武器（HP吸収・睡眠など）', all.size, '追', 'ex hot') };
}
