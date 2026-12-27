// 旧貨幣とログインポイント → currency.html（2026-12-16 クロド。名前で探すで0件だった「旧貨幣」「ログインキャンペーン」の行き先）
// 旧貨幣：FF11用語辞典「旧貨幣」の記事で確かめ、両替の場所と枚数は品ページの入手方法（外のウィキ）とも一致。品の名前は data/items.lua で合わせる。
// ログインポイント：FF11用語辞典「ログインポイント」。繰り越しの上限700は公式フォーラム（2025年11月のリニューアルの告知）でも確認。月ごとの交換品と期間は、すぐ古くなるので載せない。
import fs from 'node:fs';
import path from 'node:path';

// [国, 単位, [1・100・10,000 の品番], 両替のNPC, エリア番号, エリア, マス目]
const OLD = [
  ['サンドリア', 'ノワ', [1452, 1453, 1454], 'Lootblox', 149, 'ダボイ', 'J-7'],
  ['バストゥーク', 'バイン', [1455, 1456, 1457], 'Haggleblix', 147, 'ベドー', 'E-7'],
  ['ウィンダス', 'ムム', [1449, 1450, 1451], 'Antiqix', 151, 'オズトロヤ城', 'F-8'],
];
// 2025年11月からの配分（通常時）：[回, 1回の点, 終わりの累計]
const LOGIN = [['1〜14回目', 50, 700], ['15回目', 500, 1200], ['16〜25回目', 100, 2200]];

export function writeCurrency(ctx) {
  const { items, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT } = ctx;
  const rel = 'currency.html', nf = n => n.toLocaleString('en-US');
  const name = { get: id => (items.get(id) || {}).ja };
  const has = p => fs.existsSync(path.join(SITE, p));
  const item = id => { const n = esc(name.get(id) || ''); return has(`item/${id}.html`) ? `<a href="${BASE}item/${id}.html">${n}</a>` : n; };
  const zone = (z, n) => (has(`maps/${z}.html`) ? `<a href="${BASE}maps/${z}.html">${n}</a>` : n);
  if (OLD.some(o => o[2].some(id => !name.get(id)))) throw new Error('旧貨幣の品番が items に無い');
  const tbl = (h1, h2, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${rows.map(([a, b]) => `<div class="r"><div class="c-n">${a}</div><div class="c-fx">${b}</div></div>`).join('')}</div>`;
  const html = head(`旧貨幣・ログインポイント・同盟戦績｜${SITE_SHORT}`, 'FF11の旧貨幣9種（オルデール銅貨・バイン紙幣・トゥクク白貝貨など）の単位と、100枚ずつの両替をしてくれるNPCの場所。ログインキャンペーンでもらえるログインポイントの回数ごとの表と、同盟戦績（ベヤルド）の入手と使い道も。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 旧貨幣・ログインポイント・同盟戦績</p><h1>旧貨幣・ログインポイント・同盟戦績</h1>
<p class="lead">ギルのほかに使う「旧貨幣」の種類と両替の場所、ログインキャンペーンでもらえるポイント、アドゥリンで使う同盟戦績のまとめです。</p>
<p class="same"><a href="#old">旧貨幣</a><a href="#exchange">旧貨幣の両替</a><a href="#login">ログインポイント</a><a href="#bayld">同盟戦績（ベヤルド）</a></p>
<h2 id="old" data-a="旧通貨・裏貨幣・100貨幣・高額貨幣・銅貨・銀貨・金貨・バイン紙幣・貝貨">旧貨幣</h2>
<p>通貨がギルに統一される前に、三国がそれぞれ使っていたお金です。おもにデュナミスの敵が落とし、レリックウェポンやレリック装束の強化に使います。1と100の貨幣は、アンバスケードのホールマークとも交換できます。店には売れませんが、競売と宅配には出せます。</p>
${tbl('国と単位', '1・100・10,000の貨幣', OLD.map(([k, u, ids]) => [`${k}<small>${u}</small>`, ids.map((id, i) => `${nf(100 ** i)}${u}：${item(id)}`).join('<br>')]))}
<p class="same"><a href="${BASE}dynamis.html">デュナミスの進め方（貨幣の増やし方）</a><a href="${BASE}rema.html#relic">レリックウェポンの一覧</a><a href="${BASE}jobsets.html#relic">レリック装束の一覧</a></p>
<h2 id="exchange" data-a="旧貨幣の両替・両替NPC・Lootblox・Haggleblix・Antiqix">旧貨幣の両替</h2>
<p>下の貨幣を100枚トレードすると、ひとつ上の貨幣1枚になります。両替には、だいじなもの「朧なる砂」が要ります。NPCごとに扱う国が決まっています。</p>
${tbl('NPCと場所', '両替', OLD.map(([k, u, ids, npc, z, zn, g]) => [`${npc}<small>${zone(z, zn)} ${g}</small>`, `${item(ids[0])} 100枚 → ${item(ids[1])} 1枚<br>${item(ids[1])} 100枚 → ${item(ids[2])} 1枚`]))}
<p class="note">トレードすると、確認なしですぐに交換されます。100の貨幣は、決まった枚数を渡すと素材と交換になることもあるので、枚数と種類を確かめてから渡してください。</p>
<h2 id="login" data-a="ログインキャンペーン・継続ログインキャンペーン・ログポ">ログインポイント</h2>
<p>ログインキャンペーンの間、地球時間の1日に1回、ログインした時に自動でもらえるポイントです。キャラクターごとに貯まり、モーグリのところでアイテムと交換できます。ログインしたまま0時を過ぎた時は、エリアを移るかログインし直すと次の日の分が入ります。</p>
${tbl('ログインの回数', 'もらえるポイント', LOGIN.map(([a, p, s]) => [a, `${a.includes('〜') ? '1回につき' : ''}${nf(p)}ポイント<br><small>ここまでの合計 ${nf(s)}ポイント</small>`]))}
<ul><li>使わなかった分は次の月に持ち越せますが、上限は700ポイントです。超えた分は、その回の交換期間が終わると消えます。</li><li>今のポイントは、ゲームの中の「ポイント一覧」で確かめられます。</li></ul>
<h2 id="bayld" data-a="ベヤルド・Bayld・高純度ベヤルド">同盟戦績（ベヤルド）</h2>
<p>アドゥリンの開拓（コロナイズ）で手に入る戦績です。単位は「ベヤルド」。今の数は、メインメニューの「リージョン情報」→「コロナイズ」か「ポイント一覧」で確かめられます。</p>
${tbl('', '内容', [
    ['おもな入手', `<a href="${BASE}contents.html#reive">レイヴ</a>に参加する<br><a href="${BASE}contents.html#coalition">ワークスコール</a>をこなす<br>一部のクエストとミッションの報酬<br>アドゥリンのエリアでのチョコボの穴掘り<br>互助会引換券・銅との交換`],
    ['おもな使い道', `イオニスをかけてもらう（10ベヤルド）<br>各ワークスでアイテムと交換する<br>一部の装備にオーグメントを付ける<br><a href="${BASE}contents.html#wildkeeper">ワイルドキーパー・レイヴ</a>に要るだいじなものを買う<br>NPCのRunje Desaaliから高純度ベヤルドを買う`],
  ])}
<p class="note">ログインポイントの表は、2025年11月からの配分です。年末年始などは違う配分になることがあります。その月の期間と交換できるアイテムは、公式サイトの告知で確かめてください。旧貨幣とログインポイントの決まりと、同盟戦績の入手と使い道は「FF11用語辞典」の 旧貨幣・ログインポイント・同盟戦績 の記事を参考にしています。</p>
</main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: OLD.length * 3 };
}
