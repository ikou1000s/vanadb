// バトルコンテンツの入口 → contents.html
// 「ドメインベージョン」「ソーティ」「オーメン」などコンテンツの名前で検索して0件だったのを埋める、振り分けのページ（2026-12-07 クロド）。
// 各節の文は FF11用語辞典の各記事（data/contents.json の wiki）で確かめた事実だけを短く書いた。
// 舞台のエリア・だいじなもの・装備・素材の名前は tools/contents/make.mjs が記事から拾い、ゲームのデータの名前と合った物だけ。
// 見出しの data-a は検索（src/find.mjs）の呼び名。節ごとに1行の候補になり、名前か呼び名と同じ語で探すとその節が一番上に出る。
import fs from 'node:fs';
import path from 'node:path';

// [キー, 名前, 検索の呼び名, 説明（1〜2文）, 関連のページ [URL, 文字]]。並びは実装の順
const SECS = [
  ['limbus', 'リンバス', 'テメナス・アポリオン', '2005年10月に追加され、2025年6月に大きく作り直されたバトルフィールド。テメナスとアポリオンの2つのエリアで、AF・レリック装束を「+4」に強化でき、アスプロ・メランの名が付く装備も手に入ります。',
    [['jobsets.html#af', 'アーティファクト（AF）の一覧'], ['jobsets.html#relic', 'レリック装束の一覧']]],
  // ↓ ビシージ〜カンパニエ・ミーブル・バローズ・スカーム・ベガリーインスペクターは 2026-12-07 追加
  ['besieged', 'ビシージ', '', '拡張データディスク「アトルガンの秘宝」で追加。蛮族軍が皇都アルザビに攻め込む防衛戦で、市街戦では五蛇将を守りながら蛮族を退けます。経験値や皇国軍戦績が手に入り、戦っている間は普段使えない強い薬などのテンポラリアイテムが配られます。', []],
  ['assault', 'アサルト', '', '拡張データディスク「アトルガンの秘宝」で追加。傭兵会社サラヒム・センチネルと契約し、公務代理店で選んだ作戦を各地の作戦領域でこなします。成功すると作戦領域ごとに作戦戦績が貯まり、それぞれのアイテムと交換できます。', []],
  ['salvage', 'サルベージ', '', '2006年12月に追加。ゼオルム遺構など4つの遺構に、装備・魔法・アビリティを封じられた状態で入り、制限を解きながら奥へ進みます。落とす装備を集めて素材と一緒に仕上げるとサルベージ装備になり、2012年12月には上位の遺構（-II）と新しい装備も加わりました。', []],
  ['nyzul', 'ナイズル島踏査指令', 'ナイズル', '2007年3月に追加されたアサルトのひとつ。ナイズル島の全100ブロックを、ブロックごとに出される戦術目標をこなしながら進みます。20ブロックごとに出るHNMから装備が手に入ります。', []],
  ['einherjar', 'エインヘリヤル', 'エインヘリアル', '2007年6月に追加。ナシュモで買う「煙の出ているランプ」でアラパゴ諸島のハザルム試験場の広間を占有し、最大36人で戦います。倒した数に応じて闇血のアンプルが貯まり、アイテムと交換できます。', []],
  ['campaign', 'カンパニエ', 'カンパニエバトル', '拡張データディスク「アルタナの神兵」で追加。過去の世界（〔Ｓ〕のエリア）でサンドリア・バストゥーク・ウィンダスのいずれかの軍に入り、獣人血盟軍と各地の支配を争います。連合軍戦績を貯めてアイテムと交換でき、活躍すると勲章も受けられます。', []],
  ['magian', 'メイジャンの試練', 'メイジャン', '2010年3月に追加された、Lv75以降の装備を「試練」をこなして強化していくコンテンツ。ル・ルデの庭のMagian Moogleで試練を受けます。選ぶルートで付くオーグメントが変わり、エンピリアンウェポンを作る試練もあります。',
    [['augment.html#magian', '試練で決まって付くオーグメント'], ['rema.html#empyrean', 'エンピリアンウェポンの一覧']]],
  // ↓ アビセア・ヴォイドウォッチ・ナイズル島未開領域踏査指令・オデシーは 2026-12-08 追加（data/contents.json の wiki の記事で確かめた）
  ['abyssea', 'アビセア', '', '2010年に3作（禁断の地アビセア・アビセアの死闘・アビセアの覇者）が出たバトルエリア拡張コンテンツ。ヴァナ・ディールと隣り合う別の世界が舞台で、NM戦が中心です。エンピリアンウェポンやエンピリアン装束が手に入ります。',
    [['rema.html#empyrean', 'エンピリアンウェポンの一覧'], ['jobsets.html#empyrean', 'エンピリアン装束の一覧']]],
  ['voidwatch', 'ヴォイドウォッチ', '', '2011年5月に追加。三国のVoidwatch Officerからだいじなもの（六芒星のジェイド・ヴォイドストーン）を受け取り、各地の“Planar Rift”でヴォイドウォーカーと戦います。倒すと出る宝箱から、経験値・クルオ・素材や装備が手に入ります。', []],
  ['nyzul2', 'ナイズル島未開領域踏査指令', '新ナイズル', '2012年2月に追加された、レベル99向けのアサルト。毎回ブロック1から始め、2〜11ブロックずつ飛びながら進みます。20ブロックごとのHNMから装備が手に入り、天文盤（だいじなもの）と交換で強化できます。', []],
  ['odyssey', 'オデシー', '', '2020年3月に追加。ラバオでだいじなもの「モグパケット」を受け取り、シェオルの名が付くバトルフィールドを探索します。シェオル A～Cではウォンテッド装備のオーグメントを強める素材が手に入り、シェオル ジェールではボスを倒して装備を強化します。',
    [['odyssey.html', 'オデシーの装備の一覧']]],
  ['meeble', 'ミーブル・バローズ', 'ミーブル・バローズ', '2012年9月に追加。ジュノ上層で受け取るグリモアを持って、ソロムグ原野とバタリア丘陵の地下洞窟で「プログラム」をこなし、奥にいる強いモンスターを目指します。各級のプログラム5と破級のボスから装備や素材が出ます。', []],
  ['skirmish', 'スカーム', 'スカーム1・スカーム2・スカーム3', '2013年3月に追加。スタチューセグメントを組み合わせて作るシミューラクラムで、ララ水道〔Ｕ〕などのエリアに入る攻略型のコンテンツです。スカーム武器・スカーム防具と、それを強化する霊石などが手に入ります。', []],
  ['wanted', 'ウォンテッド', 'ユニティ：ウォンテッド・ユニティ・ウォンテッドNM', '2014年11月に追加。エミネンス・レコードの目標「ユニティ：ウォンテッド」を受けて、各地の“Ethereal Junction”で呼び出すNMを15分以内に倒します。目標を受けた人には、装備や強化素材が入った特別報酬の箱が届きます。', []],
  ['vagary', 'ベガリーインスペクター', 'ベガリー', '2015年3月に追加。アドゥリンミッションの三魔君やハデスを模したボスと戦います。ラ・カザナル宮外郭から入るレイヤーエリア戦ではIL119の装備や素材が出て、2018年10月に加わったラ・カザナル宮天守のバトルフィールド戦を含め、ボスを倒すとエンピリアン装束119を作れるようになります。',
    [['jobsets.html#empyrean', 'エンピリアン装束の一覧']]],
  ['domain', 'ドメインベージョン', '', '2015年8月に追加。エスカ-ジ・タ、エスカ-ル・オン、醴泉島に順番に現れるNMを、そのエリアにいる人と一緒に倒します。戦いぶりの評価に応じて、キャパシティポイント・エスカシルト・エスカビーズが手に入ります。', []],
  ['ambuscade', 'アンバスケード', 'アンバス', '2016年4月に追加。魔道士アブダルスの箱庭で戦うバトルコンテンツで、マウラの“Ambuscade Tome”から入ります。討伐の対象と報酬の一部はバージョンアップごとに替わり、貯めたポイント（ホールマークなど）で装備を手に入れます。', []],
  ['omen', 'オーメン', '', '2016年12月に追加。醴泉島から醴泉島-秘境へ渡り、区画ごとの課題をこなしながらボスを目指します。課題を果たすとジョブカードが手に入ることがあり、ボスからは装備や素材が出ます。', []],
  ['divergence', 'デュナミス～ダイバージェンス～', 'ダイバージェンス・ダイバ・ダイバー・デュナミス〔Ｄ〕', '2017年11月から順に追加。デュナミスの4つのエリア（〔Ｄ〕）で戦い、IL119のレリック装束やレリック・ミシック・エンピリアンなどの武器を、さらに強化できるようになります。',
    [['jobsets.html#relic', 'レリック装束の一覧'], ['rema.html', 'レリック・ミシック・エンピリアンなどの武器']]],
  ['sortie', 'ソーティ', '', '2022年8月に追加。ラ・カザナル宮外郭〔Ｕ〕のエリアを占有して探索するコンテンツで、リファーリアのRuspixから入ります。IL119のエンピリアン装束の強化素材や、プライムウェポンの強化素材が手に入ります。',
    [['jobsets.html#empyrean', 'エンピリアン装束の一覧'], ['rema.html#prime', 'プライムウェポンの一覧']]],
];

export function writeContents(ctx) {
  const { items, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, hasPage } = ctx;
  const f = path.join(DATA, 'contents.json');
  if (!fs.existsSync(f)) return { urls: [], count: 0 };
  const C = JSON.parse(fs.readFileSync(f, 'utf8'));
  // だいじなもの → 載っている一覧のページ（ki/◯◯.html の data-id）
  const kiPage = new Map(), kD = path.join(SITE, 'ki');
  if (fs.existsSync(kD)) for (const p of fs.readdirSync(kD)) if (p.endsWith('.html')) for (const m of fs.readFileSync(path.join(kD, p), 'utf8').matchAll(/data-id="(\d+)"/g)) if (!kiPage.has(+m[1])) kiPage.set(+m[1], p);
  const nw = s => `<span style="white-space:nowrap">${s}</span>`;
  const link = (kind, n, ids) => {
    if (kind === 'zone') { const z = ids.find(i => fs.existsSync(path.join(SITE, 'maps', i + '.html'))); return z != null ? `<a style="white-space:nowrap" href="${BASE}maps/${z}.html">${esc(n)}</a>` : nw(esc(n)); }
    if (kind === 'ki') { const k = ids.find(i => kiPage.has(i)); return k != null ? `<a style="white-space:nowrap" href="${BASE}ki/${kiPage.get(k)}#r-${k}">${esc(n)}</a>` : nw(esc(n)); }
    const it = ids.find(i => items.get(i) && hasPage(i)); return it != null ? `<a style="white-space:nowrap" href="${BASE}item/${it}.html">${esc(n)}</a>` : nw(esc(n));
  };
  const secs = [];
  let links = 0;
  for (const [k, name, alias, lead, rel] of SECS) {
    const c = C[k]; if (!c) continue;
    const rows = c.rows.filter(r => r[2].length).map(([label, kind, l]) => { links += l.length; return `<div class="r"><div class="c-n">${esc(label)}</div><div class="c-fx">${l.map(([n, ids]) => link(kind, n, ids)).join('　')}</div></div>`; }).join('');
    secs.push(`<h2 id="${k}" data-a="${esc(alias)}">${esc(name)}</h2><p>${esc(lead)}</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">項目</div><div class="c-fx">このサイトのページ（エリアは地図、装備・素材は性能のページ）</div></div>${rows}</div>${rel.length ? `<p class="same">${rel.map(([u, t]) => `<a href="${BASE}${u}">${esc(t)}</a>`).join('')}</p>` : ''}`);
  }
  const rel = 'contents.html';
  const names = SECS.filter(s => C[s[0]]).map(s => s[1]);
  const html = head(`バトルコンテンツの入口｜${names.join('・')}｜${SITE_SHORT}`, `FF11のバトルコンテンツ（${names.join('・')}）の入口。舞台のエリアの地図・だいじなもの・手に入る装備のページへ。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › バトルコンテンツの入口</p><h1>バトルコンテンツの入口 <span class="cnt">${secs.length}種</span></h1>
<p class="lead">コンテンツごとに、いつ・どこで・何が手に入るかを短くまとめ、このサイトの中のページ（舞台のエリアの地図・だいじなもの・装備の性能）へつないでいます。攻略の手順や報酬の細かい条件は、ここには載せていません。</p>
<p class="same">${SECS.filter(s => C[s[0]]).map(([k, n]) => `<a href="#${k}">${esc(n)}</a>`).join('')}</p>
${secs.join('\n')}
<p class="note">各コンテンツの説明と名前の一覧は「FF11用語辞典」の各記事（${[...new Set(SECS.filter(s => C[s[0]]).flatMap(s => C[s[0]].titles || []))].map(esc).join('・')}）を参考に、ゲームのデータの名前と合った物だけを載せています。地図のページが無いエリアは、名前だけを載せています。</p>
</main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: secs.length, links };
}
