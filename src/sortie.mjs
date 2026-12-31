// ソーティ → sortie.html（2026-12-27・Addness fc1958b6）
// 元：用語辞典 38599。FFXIclopedia「Category:Sortie」「Aminon」とも照らした。BG Wiki にしか無い値は載せない（2026-12-29 に外した）。最初は BG Wiki とも、宝箱の条件・ガリモーフリー・ボスの必ず落とす物で1つずつ並べた。
//     割れた所・片方だけの所は、表の中に書く。ドロップ率・勝ち方は載せない。使い道の表は src/sortieuse.mjs（品のページ）
import fs from 'node:fs'; import path from 'node:path';
const ONE = '<span class="nl">（用語辞典だけが元）</span>', SPLIT = t => `<span class="nl">（${t}）</span>`;
// [区画, 方角, 敵, NM, NMのガリモーフリー, 雑魚1体, ボス, ボスが必ず落とす物, [宝箱, もらえる物, 条件]]
const UP = [
  ['A', '北西', 'アモルフ類（アクエフ・リーチ・ヘクトアイズ）', 'Abject Obdella', 195, '30〜36', 'Ghatjot', '大冥宮の欠片#E', [
    ['Chest #A1', '鍵#A', '区画の中の、鍵の要らない扉（Gate #A1〜#A3）をどれか1つ開ける'],
    ['Chest #A2', '板#A', 'Diaphanous Device #A のすぐ近くにいる人に魔法を使う。フェイスを呼び出すのでもよい' + ONE.replace('用語', 'フェイスの所は用語')],
    ['Chest #A3', '欠片#A', '敵3体に、魔法のダメージで止めを刺す。属性のウェポンスキル・クイックドローなどのアビリティ・範囲魔法の巻き込みは数えない'],
    ['Chest #A4', '護符#A', '#A3 と同じ倒し方で、さらに3体'],
    ['Chest #A5', '小札#A', '装備を全部外して、Diaphanous Bitzer #A を調べる'],
    ['Casket #A1', '', 'ふつうの敵を5体倒す'],
    ['Casket #A2', '', 'Gate #A1 と #A2 の間でヒーリングする（大部屋から #A2 までの通路では出ない）'],
    ['Coffer #A', '', 'Abject Obdella を倒す']]],
  ['B', '北東', 'エレメンタル類（8属性のエレメンタル・アンブリル）', 'Biune Porxie', 255, '42〜48', 'Leshonn', '大冥宮の欠片#F', [
    ['Chest #B1', '鍵#B', 'Gate #B1〜#B6 を番号の順に開ける。順を間違えたら #B1 から。もう開いている扉は、閉めてから開け直す'],
    ['Chest #B2', '板#B', 'Diaphanous Device #B の近くで、Device #B をターゲットして /hurray をする'],
    ['Chest #B3', '欠片#B', '敵5体を、ウェポンスキルを1回以上当ててから倒す'],
    ['Chest #B4', '護符#B', '#B3 と同じ倒し方で、さらに5体'],
    ['Chest #B5', '小札#B', '入口から歩いて行き（Device で飛ばない）、Diaphanous Bitzer #B を調べる。飛んだ後でも、入口の Device に戻って歩き直せばよい' + ONE.replace('用語', '歩き直しは用語') + ''],
    ['Casket #B1', '', '敵3体を、気づかれてから短い時間で倒す。何秒までかは、はっきりしていない（FFXIclopedia は30秒以内）'],
    ['Casket #B2', '', '鍵の要る扉 Locked Gate #B をどれか1つ開ける'],
    ['Coffer #B', '', 'Casket #B1 を出した後に、Biune Porxie を倒す']]],
  ['C', '南東', 'アンデッド類（ゴースト・スケルトン・コース）', 'Cachaemic Bhoot', 315, '54〜60', 'Skomora', '大冥宮の欠片#G', [
    ['Chest #C1', '鍵#C', '区画の敵を1体も倒さないうちに、Gate #C1 か #C2 を開ける。先に倒してしまったら、Device #C で敵を出し直してから。もう開いている扉は、閉めてから開け直す'],
    ['Chest #C2', '板#C', 'ふつうの敵を Diaphanous Device #C のすぐ近くまで連れて行って倒す'],
    ['Chest #C3', '欠片#C', '敵3体を、マジックバーストを1回以上入れてから倒す'],
    ['Chest #C4', '護符#C', '#C3 と同じ倒し方で、さらに3体'],
    ['Chest #C5', '小札#C', '敵を1体以上倒し、Device #C で敵を出し直した本人が、Diaphanous Bitzer #C を調べる'],
    ['Casket #C1', '', '敵3体を、それぞれ短い時間で倒す' + SPLIT('用語辞典は20秒以内（確かめ中）、FFXIclopedia は30秒以内')],
    ['Casket #C2', '', 'ふつうの敵を全部倒す'],
    ['Coffer #C', '', 'Cachaemic Bhoot を、出てから5分以内に倒す。区画Cに入った時から数える']]],
  ['D', '南西', 'シャドウ族（戦・モ・白・黒・赤・シ）', 'Demisang Deleterious', 375, '66〜72', 'Degei', '大冥宮の欠片#H', [
    ['Chest #D1', '鍵#D', 'Gate #D1 と #D2 を、続けて開ける。順はどちらからでもよい' + SPLIT('間の時間は、用語辞典と FFXIclopedia が3分')],
    ['Chest #D2', '板#D', 'Diaphanous Device #D のすぐ近くで「カザナル帰巣蝶」を捨てる。捨ててもすぐ戻ってくる' + ONE.replace('用語', 'すぐ戻る事は用語')],
    ['Chest #D3', '欠片#D', '敵3体を、連携を3回続けて（技4つ）つないでから倒す'],
    ['Chest #D4', '護符#D', '#D3 と同じ倒し方で、さらに3体'],
    ['Chest #D5', '小札#D', 'ふつうの敵を全部倒してから、Diaphanous Bitzer #D を調べる。NMは残っていてもよい'],
    ['Casket #D1', '', '6つのジョブの敵を1体ずつ倒す。順は問わない'],
    ['Casket #D2', '', '戦→モ→白→黒→赤→シ の順に倒す'],
    ['Coffer #D', '', 'Demisang Deleterious を倒した後に、ふつうの敵を3体倒す']]],
];
const DOWN = [
  ['E', 'A', 'アモルフ類（スライム・スラッグ・フラン）', 'Esurient Botulus', 435, '75〜81', 'Dhartok', 1, 'Dhartok Defiler', '区画Eに入って5分たつ。5分より前に区画を出ると、数え直しになる', [
    ['Chest #E', '護符#E', 'Esurient Botulus のHPを、背中側からのウェポンスキルで半分くらい減らして倒す'],
    ['Casket #E1', '', 'Diaphanous Bitzer のある部屋の敵を全部倒す'],
    ['Casket #E2', '', 'Esurient Flan を15体倒す。敵を出し直しても、数は続きから'],
    ['Coffer #E', '', '七支公を6体倒す。種族と順は問わない' + ONE]]],
  ['F', 'B', 'エレメンタル類（Baelfyr など4種・ヴィーラ）', 'Fetid Ixion', 450, '78〜84', 'Gartell', 2, 'Gartell Grinder', '一度区画Fを出て、もう一度入る', [
    ['Chest #F', '護符#F', 'Fetid Ixion を、角が折れている時に倒す。角の折り方は、どちらの資料でも確かめ中'],
    ['Casket #F1', '', '今のジョブのエンピリアン装束を5部位とも着けた見た目で、Diaphanous Bitzer を調べる。ロックスタイルでもよい'],
    ['Casket #F2', '', 'Fetid Veela を10体（全部）倒す'],
    ['Coffer #F', '', '七支公を6種族とも倒す']]],
  ['G', 'C', 'アンデッド類（屍犬・デュラハン・ヴァンピール）', 'Gyvewrapped Naraka', 465, '81〜87', 'Triboulex', 3, 'Triboulex Terrorizer', '扉の部屋の敵を、両側とも全部倒す', [
    ['Chest #G', '護符#G', 'Gyvewrapped Naraka を倒す'],
    ['Casket #G1', '', 'Diaphanous Bitzer の近くで、Bitzer をターゲットしたまま30秒待つ'],
    ['Casket #G2', '', 'Gyvewrapped Dullahan を19体（全部）倒す'],
    ['Coffer #G', '', '七支公を バズテヴィア→ロックフィン→ギャブラス→ワクタザ→イグドリア→セフエジ の順に倒す。順を間違えると、また出てくる']]],
  ['H', 'D', 'シャドウ族（ナ・暗・獣・吟・狩・侍・忍・竜）', 'Haughty Tulittia', 480, '84〜90', 'Aita', 4, 'Aita Abnegater', '8つのジョブの敵を1体ずつ倒す' + SPLIT('FFXIclopedia は、順はどれからでもよいと書いている'), [
    ['Chest #H', '護符#H', 'Haughty Tulittia のHPを、ほかの敵を狙った範囲攻撃の巻き込みで半分くらい減らして倒す'],
    ['Casket #H1', '', '一度区画Hを出て、もう一度入る。戦わなくてよい'],
    ['Casket #H2', '', 'Haughty Paladin を全部倒す'],
    ['Coffer #H', '', '七支公を バズテヴィア→セフエジ→ギャブラス→ロックフィン→ワクタザ→イグドリア の順に倒す']]],
];
// 1回で取れるガリモーフリーの内訳（ふつうの敵・七支公は入れない）
const SUM = (() => {
  const kind = (l, m) => l.reduce((s, r) => s + r[r.length - 1].reduce((t, [n]) => t + m[n.split(' ')[0]], 0), 0);
  const chU = kind(UP, { Chest: 100, Casket: 100, Coffer: 500 }) + 1000, chD = kind(DOWN, { Chest: 100, Casket: 300, Coffer: 1500 }) + 3000 + 100;
  const nm = [...UP, ...DOWN].reduce((s, r) => s + r[4], 0);
  return { chU, chD, nm, bU: 2000 * 4, bD: 10000 * 4, am: 30000 };
})();
export function writeSortie({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }) {
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, rel = 'sortie.html', n = x => x.toLocaleString('en-US');
  const by = new Map(); for (const [i, x] of items) if (x.ja && !by.has(x.ja)) by.set(x.ja, i);
  const il = s => { const i = by.get(s); if (!i) throw new Error('ソーティ：品が無い ' + s); return a(`item/${i}.html`, esc(s)); };
  const ti = new Map([...fs.readFileSync(path.join(DATA, 'titles.lua'), 'utf8').matchAll(/\[(\d+)\] = \{id=\d+,en="([^"]*)",ja="([^"]*)"/g)].map(m => [m[2], [m[1], m[3]]]));
  const title = en => { const t = ti.get(en); if (!t) throw new Error('ソーティ：称号が無い ' + en); return a(`titles.html#r-${t[0]}`, esc(t[1])); };
  const zone = (z, name) => { const f = path.join(SITE, 'maps', z + '.html'); if (!fs.existsSync(f) || !fs.readFileSync(f, 'utf8').includes(name)) throw new Error('ソーティ：エリアが合わない ' + z + name); return a(`maps/${z}.html`, name); };
  const g = (h, rows) => `<div class="tw"><table class="grid"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const dl = (h1, h2, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${rows.map(([x, t]) => `<div class="r"><div class="c-n"><b>${x}</b></div><div class="c-fx">${t}</div></div>`).join('')}</div>`; // 文の長い表は、スマホで折り返すこの形にする（grid は横に隠れる）
  const box = l => dl('宝箱', '出す条件', l.map(([b, t, c]) => [b, c + (t ? `<br><span class="nl">もらえる道具：大冥宮の${t}</span>` : '')]));
  const total = Object.values(SUM).reduce((s, x) => s + x, 0);
  const html = head(`ソーティの宝箱の条件とガリモーフリー｜区画A〜Hの出し方・ボス・戦利品｜${SITE_SHORT}`, 'FF11のソーティのまとめ。入る条件と20時間の決まり、区画A〜Hの宝箱（茶箱・青箱・赤箱・金箱）を出す条件、七支公の倒す順、ボス9体が必ず落とす物、ガリモーフリーの数を表にしました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ${a('contents.html', 'バトルコンテンツ')} › ソーティ</p><h1>ソーティの宝箱の条件とガリモーフリー</h1>
<p class="lead">ラ・カザナル宮外郭〔Ｕ〕を1時間で回るバトルコンテンツです。エンピリアン装束を「+2」「+3」にする時と、プライムウェポンを強化する時に行きます。</p>
<nav class="bands"><a href="#goal">目当て別</a><a href="#enter">入り方</a><a href="#floor">進み方</a><a href="#up">上層A〜D</a><a href="#down">下層E〜H</a><a href="#boss">ボス</a><a href="#galli">ガリモーフリー</a></nav>
<h2 id="goal" data-a="ジョブ耳・ジョブピアス・エンピ耳・ソーティ耳・ソーティの耳・ジョブ専用のピアス・ソーティの報酬">目当て別の行き先</h2>
${dl('欲しい物', '手に入る所', [
    [il('カザナルサファイア'), `上層（区画A〜D）の青箱・赤箱・金箱・ボス。${a('jobsets.html#empyrean', 'エンピリアン装束')}を「+2」にする時に使います。`],
    [il('大冥宮の星'), `下層（区画E〜H）の青箱・赤箱・金箱・ボスと、Aminon。エンピリアン装束を「+3」にする時に使います。`],
    [`${il('古びた小箱')}・${il('古びた小箱+1')}`, `青箱・赤箱・金箱とボス。下層の赤箱と金箱からは、どちらかが必ず出ます${ONE}。ジョブ専用のピアスになります。`],
    [`${il('エイコンドライト')}・${il('オクタヘドライト')}・${il('ヘキサヘドライト')}・${il('メソシデライト')}`, `${a('rema.html#prime', 'プライムウェポン')}の強化素材。1つ前の段階の武器を持っている人だけに出ます。要る数と条件は、それぞれの品のページにあります。`],
    ['ガリモーフリー', '敵・宝箱・ボスの全部。1人ずつもらえて、外に出ても残ります。'],
  ])}
<h2 id="enter" data-a="ソーティの入り方・ソーティ入場・ソーティ入り方・ソーティの入る条件・Ruspix・Diaphanous Transposer・光るカザナルプレート・ラスピックスプレート・再突入">入り方</h2>
<ul><li><b>条件</b>：${a('mission/adoulin.html', 'アドゥリンミッション')}第5章「若き指導者」を終え、だいじなもの「星唄の煌めき【終奏】」を持っていること。</li><li><b>人数</b>：1人から6人まで。${a('trust.html', 'フェイス')}も呼べます。</li><li><b>要る物</b>：だいじなもの「光るカザナルプレート」。全員が1つずつ持ちます。</li><li><b>時間</b>：1時間。延ばせません。全員が戦闘不能のまま3分たつと、外に出されます。</li></ul>
<ol><li>${zone(281, 'リファーリア')}（H-8）の Ruspix から「光るカザナルプレート」をもらいます。</li><li>リーダーが${zone(267, 'カミール山麓')}（F-6。フロンティア・ビバック#4の近く）の Diaphanous Transposer を調べて、「ソーティ」を選びます。</li><li>予約が取れたら、もう一度調べて入ります。</li></ol>
<p>途中で出たい時は、入ってすぐもらえる「カザナル帰巣蝶」を使います。</p>
<h3 id="again">次に入れるまでの時間</h3>
<ul><li>前に入ってから20時間たって、Diaphanous Transposer に近づくと、プレートがまた光ります。Ruspix に会い直さなくても入れます。</li><li>1回入った後に Ruspix と話すと「ラスピックスプレート」がもらえます。20時間を過ぎた後の時間が、5分の1だけたまります。ためられるのは20時間分までです。</li><li>たまった時間が、次に入れるまでの残り時間より多ければ、Ruspix に頼んで、すぐ入れるようにできます。</li></ul>
<h2 id="floor" data-a="ソーティの進み方・Diaphanous Device・Diaphanous Gadget・Diaphanous Bitzer・大冥宮の鍵・大冥宮の板・大冥宮の欠片・大冥宮の護符・大冥宮の小札・大冥宮の破片">進み方</h2>
<p>上層に区画A〜D、その真下に下層の区画E〜Hがあります。決まった事をすると宝箱が出て、中の道具で次の場所へ進めます。</p>
${dl('道具', '使う所と、できる事', [
    ['大冥宮の鍵', 'Locked Gate：隣の区画との間の扉を開ける'],
    ['大冥宮の板', 'Diaphanous Device：入口と各区画の装置の間を飛ぶ。その区画の敵を出し直す事もできる'],
    ['大冥宮の欠片', 'Diaphanous Gadget：その区画のボスの部屋へ飛ぶ'],
    ['大冥宮の護符', '持っているだけでよい。その区画のボスの攻撃を軽くする'],
    ['大冥宮の小札', 'Diaphanous Bitzer：下層へ降りる（A→E、B→F、C→G、D→H）'],
    ['大冥宮の破片#1〜#4', 'Diaphanous Gadget #?：4つそろえると、<a href="#aminon">Aminon</a> の部屋へ飛べる'],
  ])}
<ul><li>下層どうしはつながっていません。隣の区画へは、上層に戻ってから降ります。</li><li>下層のボスの部屋に入る「欠片#E〜#H」は、真上の区画のボスが落とします。</li><li>道具は、一度取れば次に来た時も持っています。欠片と護符はその区画のボスを、破片と神符は Aminon を倒すと、無くなります。</li><li>敵を出し直すと、倒した時のガリモーフリーが、そのたびに減ります。</li></ul>
<h2 id="up" data-a="ソーティの上層・区画A・区画B・区画C・区画D・ソーティの茶箱・ソーティの青箱・ソーティの赤箱・Chest・Casket・Coffer">上層（区画A〜D）の宝箱</h2>
<p>Chest が茶箱、Casket が青箱、Coffer が赤箱です。上層の宝箱は、上層のどの区画にいる人にも分け前が入ります${ONE}。</p>
${UP.map(r => `<h3 id="sec-${r[0].toLowerCase()}">区画${r[0]} <span class="cnt">${r[1]}・${r[2]}</span></h3>${box(r[8])}`).join('\n')}
<h3 id="gold1">上層の金箱（Aurum Coffer）</h3>
<p>4つの区画のNM（${UP.map(r => r[3]).join('・')}）を全部倒すと出ます。敵を出し直してNMがまた出た時は、もう一度倒します。</p>
<h2 id="down" data-a="ソーティの下層・区画E・区画F・区画G・区画H・七支公・ミニ七支公・ソーティの七支公の順番・コロナイズ・レイヴ">下層（区画E〜H）の宝箱</h2>
<p>下層の宝箱は、出た区画の中にいる人だけがもらえます${ONE}。赤箱は、中央の扉が閉まった時に出る七支公を倒すと出ます。扉が閉まる条件は、区画ごとに違います。</p>
${DOWN.map(r => `<h3 id="sec-${r[0].toLowerCase()}">区画${r[0]} <span class="cnt">区画${r[1]}の下・${r[2]}</span></h3>${box(r[10])}<p><b>扉が閉まって七支公が出る条件</b>：${r[9]}。</p>`).join('\n')}
<h3 id="gold2">下層の金箱（Aurum Coffer）と、神符の箱</h3>
<ul><li><b>金箱</b>：下層の4区画で、ふつうの敵を種類ごとに倒していくと出ます。用語辞典は「区画ごとに青箱を1つ以上出し、全部の種類を1体以上」。</li><li><b>茶箱（大冥宮の神符）</b>：4つの区画のNM（${DOWN.map(r => r[3]).join('・')}）を全部倒した後に、区画Eの Diaphanous Gadget #? を調べると出ます。神符は、Aminon の攻撃を軽くします。</li></ul>
<h2 id="boss" data-a="ソーティのボス・Ghatjot・Leshonn・Skomora・Degei・Dhartok・Gartell・Triboulex・Aita・Aminon・アミノン・深い闇へ">ボスと、必ず落とす物</h2>
${g(['区画', 'ボス', '必ず落とす物', 'ガリモーフリー', '倒した時の称号'], [
    ...UP.map(r => [r[0], r[6], r[7], '2,000', '−']),
    ...DOWN.map(r => [r[0], r[6], `大冥宮の破片#${r[7]}`, '10,000', title(r[8])]),
  ])}
<p class="note">ガリモーフリーの数は、用語辞典と FFXIclopedia で同じです。</p>
<h3 id="aminon">Aminon（区画Eの西の奥）</h3>
<p>大冥宮の破片を4つそろえて、区画Eの西にある Diaphanous Gadget #? を使うと戦えます。ガリモーフリー30,000がもらえます。${il('大冥宮の星')}と${il('古びた小箱+1')}も必ず落とします${SPLIT('用語辞典は「100％？」と書いている')}。称号は${title('Aminon Apprehender')}です。</p>
<h3 id="deep">「深い闇へ……」を選んだ時</h3>
<p>プライムウェポンを第4段階まで強化した人がいると、下層のボスの部屋に入る時に、難しさを選べます。公式の告知は「下層のボス」とだけ書いていますが、用語辞典の説明と FFXIclopedia では、Aminon の部屋に入る時です。「深い闇へ……」を選ぶとボスの動きが変わり、第4段階の武器を持っている人に${il('メソシデライト')}が出ることがあります。「はい」なら、いつもの動きのままで、メソシデライトは出ません。</p>
<h2 id="galli" data-a="ガリモーフリー・ガリ・Gallimaufry・ガリモーフリーの稼ぎ方・ガリモーフリーの上限">ガリモーフリーの数</h2>
${g(['区画', 'ふつうの敵1体', 'NM', 'ボス'], [...UP.map(r => [r[0], r[5], `${r[3]} ${r[4]}`, '2,000']), ...DOWN.map(r => [r[0], r[5], `${r[3]} ${r[4]}`, '10,000'])])}
${g(['宝箱', '上層', '下層'], [['茶箱（Chest）', '100', '100'], ['青箱（Casket）', '100', '300'], ['赤箱（Coffer）', '500', '1,500'], ['金箱（Aurum Coffer）', '1,000', '3,000']])}
<ul><li>七支公は、1体93です。</li><li>ふつうの敵は、（敵のレベル−109）×3 で決まります。</li><li>持てるのは10万まで。「蝕世のエンブリオ」のミッションを全部終えると、1億までになります。</li></ul>
<h3 id="sum">1回で全部取ると</h3>
${g(['取る物', 'ガリモーフリー'], [['上層の宝箱 全部', n(SUM.chU)], ['下層の宝箱 全部', n(SUM.chD)], ['NM 8体', n(SUM.nm)], ['上層のボス 4体', n(SUM.bU)], ['下層のボス 4体', n(SUM.bD)], ['Aminon', n(SUM.am)], ['<b>合計</b>', `<b>${n(total)}</b>`]])}
<p class="note">上の表の数を、このサイトで足した物です。ふつうの敵と七支公の分は入れていません。1時間で全部を回れるという意味ではありません。</p>
<p class="same">${a('gear/sortie.html', 'ソーティの装備一覧')}${a('jobsets.html#empyrean', 'エンピリアン装束の一覧')}${a('rema.html#prime', 'プライムウェポンの一覧')}${a('omen.html', 'オーメンの入り方と戦利品')}${a('contents.html', 'バトルコンテンツの入口')}${a('daily.html', '日課・週課')}</p>
<p class="note">宝箱の条件・ガリモーフリー・必ず落とす物は、「FF11用語辞典」が元です。<a href="https://ffxiclopedia.fandom.com/wiki/Category:Sortie" rel="noopener" target="_blank">FFXIclopedia</a>（<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）とも照らしました。片方だけが元の所と、資料が割れている所は、その場所に書いています。公式は、宝箱を出す条件を公開していません。ゲームの中では確かめていません。</p></main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), (html).replace('ロックスタイルでもよい', a('config.html#lockstyle', 'ロックスタイル') + 'でもよい'));
  const boxes = [...UP, ...DOWN].reduce((s, r) => s + r[r.length - 1].length, 0) + 3;
  if (boxes !== 51) throw new Error('ソーティ：宝箱の数が合わない ' + boxes); // 上層 8×4＋1、下層 4×4＋2
  return { urls: [`${ORIGIN}/${rel}`], count: boxes, total, tile: tile(`${BASE}${rel}`, 'ソーティの宝箱とボス', boxes, '兆', 'ex') };
}
