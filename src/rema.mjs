// レリック・ミシック・エンピリアン・エルゴン・イオニック・プライムの武器 → rema.html
// 名前は FF11用語辞典の各記事（レリックウェポン・ミシックウェポン・エンピリアンウェポン・エルゴンウェポン・プライムウェポン）から取り、
// ゲームのデータ（items.lua）の名前と合った物だけを data/rema.json に置いた（2026-12-07 クロド）。性能はゲームのデータのまま。
// 「エンピリアン」「ミシック」で検索して0件だったのを埋めるための入口のページ。
import fs from 'node:fs';
import path from 'node:path';

const CATS = [
  ['relic', 'レリック', 'レリックウェポン', 'デュナミスなどで段階を上げていく武器。下の矢印は強化の順で、最後の名前がLv75以降の形です。'],
  ['mythic', 'ミシック', 'ミシックウェポン', 'ジョブごとの武器。'],
  ['empyrean', 'エンピリアン', 'エンピリアンウェポン', 'アビセアなどで強化する武器（矢弾を含む）。楽器のダウルダヴラは、正式にはエンピリアンウェポンに入りませんが、一緒に載せています。'],
  ['ergon', 'エルゴン', 'エルゴンウェポン', '風水士と魔導剣士の武器。最後の段階で名前が変わります（ノダルワンド→イドリス、レクシムブレード→エピオラトリー）。'],
  ['aeonic', 'イオニック', 'イオニックウェポン', '2015年12月から手に入るようになった、武器の種類ごとの武器（盾と楽器を含む）。醴泉島のTemprix（Ethereal Ingress #8 の近く。だいじなもの「星唄の煌めき【終奏】」があると飛べます）にエスカビーズを渡して素体を受け取り、エスカ-ジ・タ、エスカ-ル・オン、醴泉島のギアスフェットNMを順に倒した後、武器の種類に合う証と欠片を渡すと、ヴァナ・ディールの翌日に受け取れます。はじめはエスカビーズが全部で51,111（2本目からは50,000）要り、ほしい武器を装備できるジョブで話しかけます。レベルは問いません。素体は一度に1つだけで、途中で別の武器に変えると、それまでの分は無くなります。NMは、素体をもらった後に、Temprixに言われたエリアの分だけが数えられます。1つのエリアが終わるたびに報告します。天神地祇の薬は使えません。完成した武器を装備すると、下の表のウェポンスキルをアフターマス付きで使えます。'],
  ['prime', 'プライム', 'プライムウェポン', '新しい世代の武器（矢弾を含む）。第2段階で名前が変わり、そこから先は同じ名前です。'],
];

// 作り方：サイトの中の、手順や品の出る所のページへつなぐ（2026-12-30。前は「ミシックウェポンの作り方」のリンクで来ても、作り方が何も無かった）。書いてある事は、案内先のページに載っている物だけ
const l = (B, u, n) => `<a href="${B}${u}">${n}</a>`, wq = (B, en, ja) => l(B, 'quest/whitegate.html#r-' + encodeURIComponent('whitegate:' + en), ja);
const HOW = {
  relic: ['レリックウェポンの作り方・レリックの作り方', B => [
    `元の品・「証」・「欠片」は、デュナミスで手に入れます。${l(B, 'dynamis.html#weapon', '武器ごとの、品の出る所')}`,
    `強化には旧貨幣も使います。${l(B, 'currency.html#exchange', '旧貨幣の両替')}・${l(B, 'dynamis.html#weak', '貨幣の増やし方')}`,
    `Lv75まで仕上げたら、${l(B, 'magian.html#relic', 'メイジャンの試練')}でLv99まで上げます。`,
    `その後、Oboro に${l(B, 'item/4059.html', '深成岩')}を300個渡すと、IL119になります。`]],
  mythic: ['ミシックウェポンの作り方・ミシックの作り方・ミシックウェポンのクエスト', B => [
    `クエスト「${wq(B, 'An Imperial Heist', '盗まれた皇宮の宝')}」：昇進試験を大尉まで終えていると受けられます。ジョブごとの${l(B, 'nyzul.html#vigil', '鎮魂武器')}が要ります。`,
    `クエスト「${wq(B, 'Duties, Tasks, and Deeds', '任務、任務……また任務！')}」：${l(B, 'salvage.html#alex', 'アレキサンドライト')}30,000個、${l(B, 'einherjar.html#shop', 'バルラーンの眼帯')}（闇血のアンプル100,000）、アレヴァトと龍（${l(B, 'nyzul.html#token', 'ナイズル島のトークン')}150,000）、${l(B, 'mission/assault.html', 'アサルト')}専用のダイアリー5冊を集めます。`,
    `クエスト「${wq(B, 'Forging a New Myth', '英魂と鎮魂')}」、続けて「${wq(B, 'Coming Full Circle', 'アトルガンの秘宝')}」。倒す相手と行く順番は、クエストのページにあります。`,
    `Lv75まで仕上げたら、${l(B, 'magian.html#relic', 'メイジャンの試練')}でLv99まで上げます。`,
    `その後、Oboro に${l(B, 'item/4060.html', '餅鉄')}を300個渡すと、IL119になります。`]],
  empyrean: ['', B => [
    `Lv75の武器から始めて、${l(B, 'magian.html#empyrean', 'メイジャンの試練')}で決まったNMを倒し、品を納めてLv99まで上げます。武器ごとの相手と品は、案内先の表にあります。`,
    `その後、Oboro に${l(B, 'item/4061.html', 'リフトボウルダー')}を300個渡すと、IL119になります。`]],
  ergon: ['', B => [`クエスト「${l(B, 'quest/adoulin.html#r-' + encodeURIComponent('adoulin:Quiescence'), 'クイエセンス＜裏式＞')}」でエピオラトリー、「${l(B, 'quest/adoulin.html#r-' + encodeURIComponent('adoulin:Saved by the Bell'), '鈴の音色は儚く遠く')}」でイドリスが手に入ります。どちらも、${l(B, 'coalition.html', 'ワークスコール')}を進めて、6つのワークスすべてでレジェンドになる事が、受ける条件の1つです。`]],
  prime: ['', B => [`強化に使う品は、${l(B, 'sortie.html#goal', 'ソーティ')}で手に入ります。`]],
};

export function writeRema(ctx) {
  const { items, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, hasPage, jobNames } = ctx;
  const f = path.join(DATA, 'rema.json');
  if (!fs.existsSync(f)) return { urls: [], count: 0 };
  const R = JSON.parse(fs.readFileSync(f, 'utf8'));
  const ver = it => `${it.item_level ? 'IL' + it.item_level : 'Lv' + it.level}${it.damage ? '・D' + it.damage : ''}`;
  const vers = ids => ids.map(id => items.get(id)).filter(Boolean).sort((a, b) => (a.level - b.level) || ((a.item_level || 0) - (b.item_level || 0)) || ((a.damage || 0) - (b.damage || 0)) || (a.id - b.id))
    .map(it => (hasPage(it.id) ? `<a style="white-space:nowrap" href="${BASE}item/${it.id}.html">${esc(ver(it))}</a>` : `<span style="white-space:nowrap">${esc(ver(it))}</span>`)).join('　');
  const nm = ([n, ids]) => { const it = items.get(ids[0]); return it && hasPage(it.id) ? `<a href="${BASE}item/${it.id}.html">${esc(n)}</a>` : `<b>${esc(n)}</b>`; };
  // イオニックだけ：作るのに渡す証・欠片と、使えるようになるウェポンスキル（e[2]・e[3]）
  const aeo = e => (e[2] ? `<br><small>渡す物：${e[2].map(([n, id]) => (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(n)}</a>` : esc(n))).join('・')}${e[3] ? `<br>ウェポンスキル：<a href="${BASE}ws/${e[3][1]}.html">${esc(e[3][0])}</a>` : ''}</small>` : '');
  const row = (title, last) => { const it = items.get(last[1][last[1].length - 1]) || {}; return `<div class="r"><div class="c-n">${title}<small>${esc(it.en || '')}${it.jobs ? '・' + esc(jobNames(it.jobs)) : ''}</small></div><div class="c-fx">${vers(last[1])}${aeo(last)}</div></div>`; };
  let count = 0;
  const secs = CATS.map(([k, short, full, note]) => {
    const list = R[k] || [];
    let rows = '';
    if (k === 'relic') {
      for (let i = 0; i + 4 < list.length; i += 5) { const g = list.slice(i, i + 5); rows += row(g.map(nm).join(' → '), g[4]); count++; }
    } else {
      for (const e of list) { rows += row(nm(e), e); count++; }
    }
    const how = HOW[k], steps = how && how[1](BASE);
    return `<h2 id="${k}"${how && how[0] ? ` data-a="${how[0]}"` : ''}>${esc(full)} <span class="cnt">${k === 'relic' ? list.length / 5 : list.length}種</span></h2>${note ? `<p>${esc(note)}</p>` : ''}${steps ? (steps.length > 1 ? `<p><b>作り方</b></p><ol>${steps.map(x => `<li>${x}</li>`).join('')}</ol>` : `<p>${steps[0]}</p>`) : ''}
<div class="tbl simple2"><div class="r h"><div class="c-n">名前（英語・ジョブ）</div><div class="c-fx">Lv・ILごとの性能のページ（D＝攻撃力）</div></div>${rows}</div>`;
  });
  const rel = 'rema.html';
  const html = head(`レリック・ミシック・エンピリアン・エルゴン・イオニック・プライム武器の一覧｜${SITE_SHORT}`, 'FF11のレリック・ミシック・エンピリアン・エルゴン・イオニック・プライムの武器の一覧。Lv75〜IL119まで、強化の段階ごとの性能のページへ。イオニックは渡す証と欠片も。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › レリック・ミシック・エンピリアンなどの武器</p><h1>レリック・ミシック・エンピリアン・エルゴン・イオニック・プライム武器 <span class="cnt">${count}種</span></h1>
<p class="lead">いわゆるRME（レリック・ミシック・エンピリアン）と、エルゴン・イオニック・プライムの武器です。右の欄は同じ名前の武器の強化の段階で、押すとその段階の性能のページが開きます。作り方は、それぞれの節のはじめから、手順や品の出る所のページへ進めます。</p>
<p class="same">${CATS.map(([k, short]) => `<a href="#${k}">${esc(short)}</a>`).join('')}</p>
${secs.join('\n')}
<p class="note">名前の一覧は「FF11用語辞典」の各武器の記事を参考に、ゲームのデータの名前と合った物だけを載せています。盾はイオニックのスリヴァーザだけで、イージス・オハンなどは入れていません（強化の道すじは、<a href="${BASE}magian.html#shield">メイジャンの試練の「盾と楽器」</a>）。イオニックの作り方・渡す物・ウェポンスキルは、同じ辞典の記事によるものです。</p>
</main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count };
}
