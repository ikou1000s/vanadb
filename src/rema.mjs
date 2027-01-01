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
  relic: ['レリックウェポンの作り方・レリックの作り方・レリックの貨幣の枚数・レリックの旧貨幣・レリックに要る品', B => [
    `元の品・「証」・「欠片」は、デュナミスで手に入れます。${l(B, 'dynamis.html#weapon', '武器ごとの、品の出る所')}`,
    `強化には旧貨幣も使います。${l(B, 'currency.html#exchange', '旧貨幣の両替')}・${l(B, 'dynamis.html#weak', '貨幣の増やし方')}`,
    `Lv75まで仕上げたら、${l(B, 'magian.html#relic', 'メイジャンの試練')}でLv99まで上げます。`,
    `その後、Oboro に${l(B, 'item/4059.html', '深成岩')}を300個渡すと、IL119になります。${l(B, 'rema.html#stone', '深成岩の集め方')}`]],
  mythic: ['ミシックウェポンの作り方・ミシックの作り方・ミシックウェポンのクエスト', B => [
    `クエスト「${wq(B, 'An Imperial Heist', '盗まれた皇宮の宝')}」：昇進試験を大尉まで終えていると受けられます。ジョブごとの${l(B, 'nyzul.html#vigil', '鎮魂武器')}が要ります。`,
    `クエスト「${wq(B, 'Duties, Tasks, and Deeds', '任務、任務……また任務！')}」：${l(B, 'salvage.html#alex', 'アレキサンドライト')}30,000個、${l(B, 'einherjar.html#shop', 'バルラーンの眼帯')}（闇血のアンプル100,000）、アレヴァトと龍（${l(B, 'nyzul.html#token', 'ナイズル島のトークン')}150,000）、${l(B, 'mission/assault.html', 'アサルト')}専用のダイアリー5冊を集めます。`,
    `クエスト「${wq(B, 'Forging a New Myth', '英魂と鎮魂')}」、続けて「${wq(B, 'Coming Full Circle', 'アトルガンの秘宝')}」。倒す相手と行く順番は、クエストのページにあります。`,
    `Lv75まで仕上げたら、${l(B, 'magian.html#relic', 'メイジャンの試練')}でLv99まで上げます。`,
    `その後、Oboro に${l(B, 'item/4060.html', '餅鉄')}を300個渡すと、IL119になります。${l(B, 'rema.html#stone', '餅鉄の集め方')}`]],
  empyrean: ['', B => [
    `Lv75の武器から始めて、${l(B, 'magian.html#empyrean', 'メイジャンの試練')}で決まったNMを倒し、品を納めてLv99まで上げます。武器ごとの相手と品は、案内先の表にあります。`,
    `その後、Oboro に${l(B, 'item/4061.html', 'リフトボウルダー')}を300個渡すと、IL119になります。${l(B, 'rema.html#stone', 'リフトボウルダーの集め方')}`]],
  ergon: ['', B => [`クエスト「${l(B, 'quest/adoulin.html#r-' + encodeURIComponent('adoulin:Quiescence'), 'クイエセンス＜裏式＞')}」でエピオラトリー、「${l(B, 'quest/adoulin.html#r-' + encodeURIComponent('adoulin:Saved by the Bell'), '鈴の音色は儚く遠く')}」でイドリスが手に入ります。どちらも、${l(B, 'coalition.html', 'ワークスコール')}を進めて、6つのワークスすべてでレジェンドになる事が、受ける条件の1つです。`]],
  aeonic: ['イオニックNM・イオニックのNM・イオニック必要NM・イオニック作成・イオニックの作成・イオニックウェポンの作り方・イオニックの作り方', B => [`倒すNMの場所と、呼び出すのに要る品は、${l(B, 'geas.html', 'ギアスフェットNMの一覧')}にあります。`]],
  prime: ['', B => [`強化に使う品は、${l(B, 'sortie.html#goal', 'ソーティ')}で手に入ります。`]],
};

// レリックの段階ごとの品と旧貨幣（src/relic_need.json）。元は用語辞典「レリックウェポン」（21312）。枚数は16種とも BG-Wiki の Relic Weapons と一致（2026-12-30）
const NEED = JSON.parse(fs.readFileSync(new URL('./relic_need.json', import.meta.url), 'utf8'));
const COIN = { ルンゴナンゴ翠貝貨: 1450, モニヨン銀貨: 1453, '100バイン紙幣': 1456, リミララ縞貝貨: 1451, ランペール金貨: 1454, '10,000バイン紙幣': 1457 };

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
  const idOf = new Map(); for (const [id, it] of items) if (it.ja && !idOf.has(it.ja)) idOf.set(it.ja, id);
  const lk = n => { const id = COIN[n] || idOf.get(n); if (!id) { console.log('レリックの品：名前が無い', n); return esc(n); } if (COIN[n] && (items.get(id) || {}).ja !== n) console.log('レリックの貨幣：名前が違う', n, (items.get(id) || {}).ja); return hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(n)}</a>` : esc(n); };
  const coins = s => s.split('，').map(x => { const m = /^(.+?)(\d+)枚$/.exec(x); return `${lk(m[1])} <b>${m[2]}枚</b>`; }).join('・');
  const need = `<h3 id="relic-need">レリックをLv75にするまでの品と旧貨幣</h3>
<p>1〜3回目は、ズヴァール城外郭の Switchstix に、武器と品を渡し、続けて旧貨幣を渡します。戻るまでの時間は、1回目がヴァナ・ディールの1日、2回目が地球の2時間、3回目が1時間です。</p>
<p>4回目は、武器ごとに決まった場所で渡し、その場で受け取れます。場所は、4段階目の武器と欠片を持って Switchstix に話すと分かります。渡した貨幣のうち、3,000枚分は戻ります。</p>
<p>「○○枚分」は、一番小さい貨幣で数えた時の枚数です。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">種類（できる武器）</div><div class="c-fx">渡す品と旧貨幣</div></div>${Object.entries(NEED).map(([k, st]) => { const sum = st.flatMap(x => x.coin.split('，')).reduce((n, x) => { const m = /^(.+?)(\d+)枚$/.exec(x); return n + m[2] * ([1450, 1453, 1456].includes(COIN[m[1]]) ? 100 : 10000); }, 0); return `<div class="r"><div class="c-n">${esc(k)}<small>${esc(st[3].to)}・全部で${sum.toLocaleString()}枚分</small></div><div class="c-fx">${st.map((x, i) => `${i + 1}回目：${x.items.map(lk).join('・')} ＋ ${coins(x.coin)}`).join('<br>')}</div></div>`; }).join('')}</div>
<p class="note">品は FF11用語辞典、旧貨幣の枚数は用語辞典と BG-Wiki の両方で確かめました（2026年12月30日）。</p>`;
  secs[0] += need;
  // 深成岩・餅鉄・リフトボウルダーの集め方（2027-01-01）。元は用語辞典（29769・29772・29773・30241・30383）と BG-Wiki の Pluton・Copper Voucher。ホールマークの数は ambuscade.mjs と同じ
  const st = (k, v) => `<div class="r"><div class="c-n">${k}</div><div class="c-fx">${v}</div></div>`, L = (u, n) => l(BASE, u, n);
  const stone = `<h2 id="stone" data-a="深成岩の集め方・深成岩の取り方・深成岩の入手・深成岩集め・餅鉄の集め方・餅鉄の取り方・餅鉄の入手・餅鉄集め・リフトボウルダーの集め方・リフトボウルダーの取り方・リフトボウルダーの入手・ボウルダー集め・Pluton・Beitetsu・Riftborn Boulder">深成岩・餅鉄・リフトボウルダーの集め方</h2>
<p>Lv99の武器をIL119にする時に、300個渡す品です。レリックは${lk('深成岩')}、ミシックは${lk('餅鉄')}、エンピリアンは${lk('リフトボウルダー')}を使います。手に入れ方は、3つとも同じです。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">手に入れ方</div><div class="c-fx">もらえる数など</div></div>${st(L('ambuscade.html', 'アンバスケード'), 'ホールマーク50か、ガラントリー50で1個。1か月に替えられるのは、1種類につき、ホールマークで500個、ガラントリーで125個までです。')}${st('上位バトルフィールド', `ミッションと召喚獣の上位版は、「やさしい」以上で勝つと、全員が1〜2個もらえます。★神威は2倍です。${L('hightier.html#level', '難しさごとの数')}`)}${st(L('sealbf.html', '印章BFの上位版'), 'プラネットオーブとコスミックオーブの部屋の戦利品です。BG-Wiki では、「むずかしい」以上で出ます。')}${st(L('menace.html', 'メナスインスペクター'), 'NMとボスが落とします。')}${st(L('reives.html#wkr', 'ワイルドキーパー・レイヴ'), '報酬に入る事があります。')}${st(L('item/8711.html', '互助会引換券・銅'), '2枚で1個です。')}${st('まとめて入った品', '小箱（餅鉄は小包）は3〜15個、大箱は15〜30個、宝箱は99個です。')}${st('競売', '3つとも、競売で買えます。')}</div>
<p class="note">「FF11用語辞典」の各記事が元です。深成岩は、BG-Wiki とも照らしました。宝箱に入っている数は、BG-Wiki の深成岩の記事だけが元です。</p>`;
  // IL119から最終段階へ（2027-01-01）。元は公式の告知 threads/49842（2016.2.10）
  const last = `<h2 id="last" data-a="最終段階・RMEの最終強化・深成岩1万個・餅鉄1万個・リフトボウルダー1万個・IL119 3段階・最終強化・石1万個">IL119から、最終段階へ強化する</h2>
<p>レリック・ミシック・エンピリアン・エルゴンは、IL119になった後、ジュノ港（E-6）の Oboro でもう一度強化できます。D値や戦闘スキルなどが上がり、アフターグロウも一緒に付きます。だいじなもの「星唄の煌めき【終奏】」が要ります。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">武器の種類</div><div class="c-fx">渡す品</div></div>${st('レリック', `${lk('深成岩')} <b>10,000個</b>`)}${st('ミシック・エルゴン', `${lk('餅鉄')} <b>10,000個</b>`)}${st('エンピリアン', `${lk('リフトボウルダー')} <b>10,000個</b>`)}</div>
<ul><li>メイジャンの試練で先にアフターグロウを付けた武器なら、渡す品は1個で済みます。でき上がりの性能は同じです。</li><li>品を全部預けてから武器を渡し、ヴァナ・ディールの0時を過ぎてから話すと、でき上がります。</li><li>頼めるのは1本ずつです。途中でやめると、渡した品は戻りません。</li><li>イージス・ギャッラルホルン・オハン・ダウルダヴラは、対象外です。</li></ul>
<p class="note">公式の告知（2016年2月10日のバージョンアップ）が元です。</p>`;
  // 最終段階の武器に付けるオーグメント（2027-01-01）。元は公式の告知 threads/54409（2018.9.10）。条件は用語辞典のレリックウェポン（21312）とも一致
  const aug = `<h2 id="aug" data-a="レリックのオーグメント・ミシックのオーグメント・エンピリアンのオーグメント・イオニックのオーグメント・エルゴンのオーグメント・RMEのオーグメント・RMEAのオーグメント・RMEの強化・業物のさらなる強化・黒の残魂・闇の残魂・光の仮面">最後まで強化した武器に、オーグメントを付ける</h2>
<p>レリック・ミシック・エンピリアン・エルゴン・イオニックは、最終段階まで強化した後、ジュノ港の Oboro でさらに強くできます。</p>
<h3 id="aug-open">付けられるようになる条件（どちらか1つ）</h3>
<ul><li><b>仮面</b>：武器の種類に合う${L('divergence.html', 'ダイバージェンス')}のエリアで、だいじなもの「分かたれし〇〇の光の仮面」を取る。WAVE3のボスを倒すか、ボスに与えたダメージが合わせて3,000万を超えると、「闇の仮面」が「光の仮面」に変わります。</li><li><b>ジョブポイント</b>：武器の種類ごとに、10,000ポイントを Oboro に納める。納められるのは、地球時間の1週間に700までです（15週かかります）。最終段階の武器を1つ持ち、その武器を装備できるジョブがジョブマスターになっている事が要ります。ジョブマスターになっていれば、ほかのジョブのポイントも納められます。</li></ul>
<div class="tbl simple2"><div class="r h"><div class="c-n">武器の種類</div><div class="c-fx">仮面を取るエリア</div></div>${st('レリック', 'デュナミス-ウィンダス〔Ｄ〕')}${st('ミシック・エルゴン', 'デュナミス-バストゥーク〔Ｄ〕')}${st('エンピリアン', 'デュナミス-サンドリア〔Ｄ〕')}${st('イオニック', 'デュナミス-ジュノ〔Ｄ〕')}</div>
<h3 id="aug-how">付け方</h3>
<ol><li>Oboro に話し、「業物のさらなる強化について」を選びます。</li><li>武器と、${lk('黒の残魂')}か${lk('闇の残魂')}を渡すと、ポイントが貯まります。</li><li>ポイントが決まった量に届くと、ランクが上がり、性能が強くなります。</li></ol>
<p>弓と銃（与一の弓・ガーンデーヴァ・アキヌフォート・ガストラフェテス・アナイアレイター・デスペナルティ・アルマゲドン・フォーマルハウト）は、オーグメントを付ける時に、矢弾を取り出せる専用の品をもらえます。</p>
<p class="note">公式の告知（2018年9月10日のバージョンアップ）が元です。条件は「FF11用語辞典」とも照らしました（2027年1月1日）。</p>`;
  const rel = 'rema.html';
  const html = head(`レリック・ミシック・エンピリアン・エルゴン・イオニック・プライム武器の一覧｜${SITE_SHORT}`, 'FF11のレリック・ミシック・エンピリアン・エルゴン・イオニック・プライムの武器の一覧。Lv75〜IL119まで、強化の段階ごとの性能のページへ。イオニックは渡す証と欠片も。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › レリック・ミシック・エンピリアンなどの武器</p><h1>レリック・ミシック・エンピリアン・エルゴン・イオニック・プライム武器 <span class="cnt">${count}種</span></h1>
<p class="lead">いわゆるRME（レリック・ミシック・エンピリアン）と、エルゴン・イオニック・プライムの武器です。右の欄は同じ名前の武器の強化の段階で、押すとその段階の性能のページが開きます。作り方は、それぞれの節のはじめから、手順や品の出る所のページへ進めます。</p>
<p class="same">${CATS.map(([k, short]) => `<a href="#${k}">${esc(short)}</a>`).join('')}<a href="#stone">深成岩・餅鉄・リフトボウルダーの集め方</a><a href="#last">最終段階へ強化する</a><a href="#aug">オーグメントを付ける</a></p>
${secs.join('\n')}
${stone}
${last}
${aug}
<p class="note">名前の一覧は「FF11用語辞典」の各武器の記事を参考に、ゲームのデータの名前と合った物だけを載せています。盾はイオニックのスリヴァーザだけで、イージス・オハンなどは入れていません（強化の道すじは、<a href="${BASE}magian.html#shield">メイジャンの試練の「盾と楽器」</a>）。イオニックの作り方・渡す物・ウェポンスキルは、同じ辞典の記事によるものです。</p>
</main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count };
}
