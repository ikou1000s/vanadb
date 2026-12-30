// ギルドの納品（ギルドポイント）：ギルド・ランクごとに、納品できるアイテムとポイント（LandSandBoat・GPLv3）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';

const GUILDS = ['釣り', '木工', '鍛冶', '彫金', '裁縫', '革細工', '骨細工', '錬金術', '調理'];
const RANKS = ['素人', '見習', '徒弟', '下級職人', '名取', '目録', '印可', '高弟', '皆伝', '師範', '高級'];

// ギルドポイントで交換できる物（2026-12-30・FF11用語辞典「指定生産品クエスト」「職人装備」「特殊合成」「職人ベルト」「職人調度品」「サインボード」「ギルド証」から）
// [ギルド, 1万のベルト, 7万の装備, 初志の指輪, 10万のエプロン, 5万の調度品, 15万の調度品, 20万のサインボード, ギルド証, 指南書（だいじなもの）, 技法 [ポイント, 名前…]]
const EXCH = [
  ['木工', '木彫師ベルト', '木工軍手', '初志の指輪：木工', '木彫師エプロン', 'カーペンターキット', 'ドローイングデスク', '木工サインボード', '木工ギルド証', '木工ギルド指南書', [[10000, 'ランバージャック', 'ボルトメーカー'], [40000, '浄化木材合成', '妖化木材合成']]],
  ['鍛冶', '鍛冶師ベルト', '耐熱ミトン', '初志の指輪：鍛冶', '鍛冶師エプロン', 'ストーンハース', 'マイスターアンビル', '鍛冶師サインボード', '鍛冶ギルド証', '鍛冶ギルド指南書', [[10000, 'シーティング', 'チェーンワーク'], [40000, '浄化金属合成', '妖化金属合成']]],
  ['彫金', '彫金師ベルト', '遮光眼鏡', '初志の指輪：彫金', '彫金師エプロン', 'ジェムスコープ', '愚者の黄金', '彫金師サインボード', '彫金ギルド証', '彫金ギルド指南書', [[10000, 'クロックメーカー', 'シーティング', 'チェーンワーク'], [40000, '浄化貴金属合成', '妖化貴金属合成']]],
  ['裁縫', '裁縫師ベルト', '拡大眼鏡', '初志の指輪：裁縫', '裁縫師エプロン', 'スピニングホイール', '錦のタピストリー', '織工サインボード', '織工ギルド証', '織工ギルド指南書', [[10000, 'スピニング', 'フレッチング'], [40000, '浄化布合成', '妖化布合成']]],
  ['革細工', '革細工師ベルト', '革工手袋', '初志の指輪：革工', '革細工師エプロン', 'ハイドストレッチャ', '黄金の羊の毛皮', '革工サインボード', '革工ギルド証', '革工ギルド指南書', [[10000, 'タンニング'], [40000, '浄化皮革合成', '妖化皮革合成']]],
  ['骨細工', '骨彫師ベルト', '防塵眼鏡', '初志の指輪：骨工', '骨彫師エプロン', '骨細工セット', 'ドロガロガの牙', '骨工サインボード', '骨工ギルド証', '骨工ギルド指南書', [[10000, 'ファイリング'], [40000, '浄化骨材合成', '妖化骨材合成']]],
  ['錬金術', '錬金術師ベルト', 'カドゥケウス', '初志の指輪：錬金術', '錬金術師エプロン', 'アレンビック', 'エメラルド写本', '錬金術サインボード', '錬金術ギルド証', '錬金術ギルド指南書', [[10000, 'トリチャレーション', 'イアトロケミストリ'], [20000, 'アニマ合成', 'コンカクション'], [40000, '浄化錬金術合成', '妖化錬金術合成']]],
  ['調理', '調理師ベルト', '衛生帽子', '初志の指輪：調理', '調理師エプロン', 'シチューポット', 'コルドンブルー包丁', '調理師サインボード', '調理ギルド証', '調理ギルド指南書', [[8000, 'パティシエ'], [30000, '活魚合成', '麺合成', '鍋奉行']]],
  ['釣り', '漁師ベルト', 'ウエーダー', '', '漁師エプロン', '魚網セット', 'ポイント地図', '漁師サインボード', '漁師ギルド証', '伝説の巨大魚紀聞', []],
];
function exchHtml({ items, esc, ilink, BASE, ctx }) {
  const by = new Map(), miss = []; for (const [id, x] of items) if (x.ja && !by.has(x.ja)) by.set(x.ja, id);
  const ki = new Map([...readLua(path.join(ctx.SITE, '..', 'data', 'key_items.lua')).values()].map(k => [k.ja, k.id]));
  const it = n => (by.has(n) ? ilink(by.get(n)) : (miss.push(n), ''));
  const key = (n, link) => (!ki.has(n) ? (miss.push(n), '') : link ? `<a href="${BASE}synth/special.html#k${ki.get(n)}">${esc(n)}</a>` : esc(n));
  const tb = l => `<div class="tbl simple2"><div class="r h"><div class="c-n">ポイント</div><div class="c-fx">交換できる物と、要るランク</div></div>${l.filter(x => x[1]).map(([p, h, r]) => `<div class="r"><div class="c-n"><b>${p.toLocaleString()}</b></div><div class="c-fx">${h}（${r}から）</div></div>`).join('')}</div>`;
  const kis = l => l.map(n => key(n, 1)).filter(Boolean).join('・');
  const h = `<h2 id="exchange" data-a="職人装備・職人の装備・職人用の装備・ギルドポイント交換・ギルドポイントの交換・ギルドポイント装備・ギルドポイントの使い道・ギルド装備・GP交換・GPの使い道・職人エプロン・職人ベルト・サインボード・職人調度品">ギルドポイントで交換できる物</h2>
<ul><li>ギルドポイントは、貯めたギルドの物にだけ使えます。納品と交換ができるのは、ランクが「下級職人」になってからです。</li><li>どの合成ギルドでも：${it('猛火のクリスタル')}などの<a href="${BASE}items/crystal.html#get">特殊クリスタル</a>が1個200（下級職人から）、<a href="${BASE}escutcheon.html#point">合成セット</a>に使う${it('灼熱のクリスタル')}などのアナリシスクリスタルが1個450（高級職人から）です。</li><li>70,000の装備は、着けるとその合成のスキルが1上がります（釣りは2）。100,000のエプロンも1上がりますが、釣りのエプロンはスキルが上がらず、モノが釣れにくくなります。</li><li>10,000のベルトは、使うと上級の<a href="${BASE}craftguild.html#support">合成サポート</a>と同じ効果が付きます。</li></ul>
<nav class="bands">${EXCH.map((g, i) => `<a href="#ex${i}">${g[0]}</a>`).join('')}</nav>
${EXCH.map(([c, belt, eq, ring, ap, f5, f15, sign, emb, book, sp], i) => `<h3 id="ex${i}">${c}</h3>` + tb([
    ...(c === '釣り' ? [[1500, it('ロバー針'), '下級職人'], [30000, `だいじなもの「${key('フロッグフィッシング')}」：カエルやイモリを狙える`, '下級職人'], [95000, `だいじなもの「${key('サーペントの伝説')}」：決まった伝説の魚が掛かるようになる`, '皆伝'], [115000, `だいじなもの「${key('泳がせ釣り')}」：生きた魚をエサにできる`, '師範']] : sp.map(([p, ...n]) => [p, '作れる物が増えるだいじなもの：' + kis(n), '下級職人'])),
    [10000, it(belt), '名取'], [50000, '調度品：' + it(f5), '高弟'], [70000, it(eq), '目録'], [80000, ring && it(ring) + '：成功率+1%。HQはできなくなる', '印可'], [100000, it(ap), '高弟'],
    [15000, it(emb) + '：調度品「カウンター」の素材', '師範'], [20000, `だいじなもの「${key(book)}」：高級職人への昇級試験に使う`, 'スキル98の師範'], [150000, '調度品：' + it(f15), '師範'], [200000, '調度品：' + it(sign), '師範'],
  ].sort((a, b) => a[0] - b[0]))).join('')}
<p class="note">「FF11用語辞典」の指定生産品クエスト・職人装備・特殊合成・職人調度品などの記事が元です（2026-12-30 に確認）。</p>`;
  if (miss.length) console.log('ギルドポイントの交換：見つからない名前', miss.join('、'));
  return h;
}

export function writeGuild(ctx) {
  const { items, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile, lsb, hasPage } = ctx;
  if (!lsb || !lsb.guild || !lsb.guild.length) return { home: '', urls: [], count: 0 };
  const iname = id => (items.get(id) || {}).ja || `#${id}`;
  const ilink = id => (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(iname(id))}</a>` : esc(iname(id)));
  // ギルド→ランク→アイテム→{pts,max,patterns}
  const tree = new Map();
  // 忍手甲・忍手甲改は、元データの2つの型で上限が違う（4＝19,200・8＝19,440。2回以上ある85品でこの2品だけ）。用語辞典「忍手甲」が 19,440 なので、そちらにそろえる（2026-12-27）
  for (const [g, item, rank, pts, max0, pat] of lsb.guild) {
    const max = (item === 12716 || item === 13955) && max0 === 19200 ? 19440 : max0;
    if (!items.get(item)) continue;
    const key = `${g}:${rank}:${item}`;
    if (!tree.has(key)) tree.set(key, { g, rank, item, pts, max, pats: new Set() });
    tree.get(key).pats.add(pat);
  }
  const rows = [...tree.values()];
  const html = head(`ギルドの納品（ギルドポイント）一覧｜ギルド・ランクごと｜${SITE_SHORT}`,
    'FF11のギルドポイントの納品アイテムを、ギルド（釣り・木工・鍛冶・彫金・裁縫・革細工・骨細工・錬金術・調理）とランクごとに、ポイントと上限つきで。', `${ORIGIN}/guild.html`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › ギルドの納品</p><h1>ギルドの納品（ギルドポイント） <span class="cnt">${rows.length}件</span></h1>
<p class="lead">ギルドとランクごとに、納品できるアイテムと、1個あたりのポイント・1日の上限を並べています。納品できる品は日替わりで、「型」はその入れ替わりの番号です（参考）。ギルドの場所・営業時間と昇級試験は <a href="${BASE}craftguild.html">合成ギルド</a> へ。貯めたポイントで何がもらえるかは <a href="#exchange">交換できる物</a> へ。</p>
<nav class="catnav"><div><span class="lbl">ギルド</span>${GUILDS.map((ja, g) => `<a href="#g${g}">${ja}</a>`).join('')}</div></nav>
${GUILDS.map((ja, g) => {
  const mine = rows.filter(r => r.g === g).sort((a, b) => a.rank - b.rank || iname(a.item).localeCompare(iname(b.item), 'ja'));
  if (!mine.length) return '';
  return `<h2 id="g${g}">${ja}ギルド <span class="cnt">${mine.length}件</span></h2><div class="tbl guild"><div class="r h"><div class="c-rk">ランク</div><div class="c-n">納品アイテム</div><div class="c-m">ポイント</div><div class="c-m">1日の上限</div><div class="c-pt">型</div></div>${mine.map(r => `<div class="r"><div class="c-rk">${esc(RANKS[r.rank] || r.rank)}</div><div class="c-n">${ilink(r.item)}</div><div class="c-m">${r.pts}</div><div class="c-m">${r.max.toLocaleString()}</div><div class="c-pt">${[...r.pats].sort((a, b) => a - b).map(p => p + 1).join('・')}</div></div>`).join('')}</div>`;
}).join('')}
<p class="note">元データ：有志が公開しているデータ。ポイント・上限は参考です。</p>
${exchHtml({ items, esc, ilink, BASE, ctx })}</main>` + foot;
  fs.writeFileSync(path.join(SITE, 'guild.html'), html);
  return { home: tile(`${BASE}guild.html`, 'ギルドの納品', rows.length, 'ギ', 'ex'), urls: [`${ORIGIN}/guild.html`], count: rows.length };
}
