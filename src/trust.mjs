// フェイスの呼べる数と使い方 → trust.html（2026-12-20 クロド。「フェイス枠」の検索が0件で、人数の増やし方や呼べない時をまとめたページが無かったため）
// 元は FF11用語辞典の フェイス 12772・新魔法フェイス 30520・星唄の煌めき 33519・星唄ミッション 33518・フェイスポイント 39994。
// 人数・最初のクエスト・呼べない時の決まりは BG-wiki（Trust）とも照らした。食い違う所（詠唱の秒数・ビシージ・ミーブル・バローズ）は本文か注記に書く。推測で足さない。
import fs from 'node:fs';
import path from 'node:path';
import { fitTables } from './fittable.mjs';
// 最初のクエスト：[国, サイトのクエストのページ, NPC, エリア, 座標, もらえるフェイス]
const FIRST = [
  ['サンドリア', 'sandoria', 'Gondebaud', '南サンドリア', 'L-6', 'エグセニミル'],
  ['バストゥーク', 'bastok', 'Clarion Star', 'バストゥーク港', 'K-7', 'ナジ'],
  ['ウィンダス', 'windurst', 'Wetata', 'ウィンダス森の区', 'G-10', 'クピピ'],
];
// コンテンツ：[名前, ◎○△×, 補足]
const PLACE = [
  ['三国・ジラート・プロマシア・アトルガン・アルタナ・アドゥリン・星唄・蝕世のエンブリオのミッション', '○', ''],
  ['上位ミッションバトルフィールド・上位召喚獣バトルフィールド', '○', '中に入ってから呼ぶ'],
  ['印章BFの上位版（プラネットオーブ・コスミックオーブ）', '○', ''],
  ['アーティファクトの入手クエスト・アルタナミッションに関わるクエスト', '○', ''],
  ['アンバスケード・オーメン・デュナミス・デュナミス〔Ｄ〕', '○', ''],
  ['アビセア・ヴォイドウォッチ・ウォンテッド・ギアスフェット・シニスターレイン', '○', ''],
  ['スカーム・メナスインスペクター・ベガリーインスペクター・インカージョン', '○', ''],
  ['ドメインベージョン・レイヴ・レギオン・ウォークオブエコーズ', '◎', '敵に狙われていても呼べる'],
  ['オデシー', '○', 'シェオル ジェールは、敵に狙われていても呼べる。ただし同じフェイスの呼び直しはできない'],
  ['限界突破クエスト', '△', '「最後の試練！」は条件なし。ほかの多くは星唄の煌めき【二奏】が必要'],
  ['リンバス', '△', '3体まで'],
  ['ビシージ', '△', '外のエリアを進軍している間だけ（外のウィキでは「不可」）'],
  ['カンパニエ', '△', '三国の市街戦では呼べない'],
  ['ミーブル・バローズ', '×', '外のウィキでは「ボス戦は可」'],
  ['アサルト・サルベージ・エインヘリヤル・マスタートライアル', '×', ''],
];

export function writeTrustGuide({ SITE, DATA, items, quests, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, readLua }) {
  const rel = 'trust.html', miss = [];
  const ids = new Map(), zs = new Map(), sp = new Map();
  for (const [id, it] of items) if (it.ja && hasPage(id) && !ids.has(it.ja)) ids.set(it.ja, id);
  for (const [id, z] of readLua(path.join(DATA, 'zones.lua'))) if (z.ja && !zs.has(z.ja)) zs.set(z.ja, id);
  for (const [id, s] of readLua(path.join(DATA, 'spells.lua'))) if (s.type === 'Trust' && s.ja && !sp.has(s.ja)) sp.set(s.ja, id);
  const a = (u, n) => `<a style="white-space:nowrap" href="${BASE}${u}">${esc(n)}</a>`;
  const item = n => { if (ids.has(n)) return a(`item/${ids.get(n)}.html`, n); miss.push(n); return esc(n); };
  const zone = n => { const id = zs.get(n); if (id === undefined) { miss.push(n); return esc(n); } return fs.existsSync(path.join(SITE, 'maps', id + '.html')) ? a(`maps/${id}.html`, n) : esc(n); };
  const trust = n => { const id = sp.get(n); if (id === undefined || !fs.existsSync(path.join(SITE, 'spell', id + '.html'))) { miss.push(n); return esc(n); } return a(`spell/${id}.html`, n); };
  const all = quests.flatMap(x => x.list.map(q => [x.key, q]));
  const qa = (key, n) => { const h = all.find(([k, q]) => k === key && q.ja === n); if (!h) { miss.push(n); return esc(n); } return `<a href="${BASE}quest/${key}.html#r-${encodeURIComponent(key + ':' + h[1].en)}">${esc(n)}</a>`; };
  const rov = (() => { const f = path.join(SITE, 'mission', 'rov.html'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; })();
  const ms = n => { const m = [...rov.matchAll(/data-id="([^"]+)"><div class="c-no">[^<]*<\/div><div class="c-n"><b>([^<]+)<\/b>/g)].find(x => x[2] === n); if (!m) { miss.push(n); return esc(n); } return a(`mission/rov.html#r-${encodeURIComponent(m[1])}`, n); };
  // 語の短い4〜5列の表：スマホ幅だけ1件を2段に畳む（style.css の .duo・2026-12-23）
  const duo = (h, rows) => `<div class="tw"><table class="grid duo"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td${i > 1 ? ` data-h="${h[i]}"` : ''}>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</table></div>`;
  const tbl = (h, rows) => `<div class="tw"><table class="grid"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</table></div>`;
  const html = head(`フェイスの呼べる数と使い方｜4体目・5体目の条件・呼べない時・強くする方法｜${SITE_SHORT}`, 'FF11のフェイスのまとめ。同時に呼べる数を3体から5体に増やす条件、最初に受けるクエスト、呼べない時の理由、使えるコンテンツ、戻すコマンド、フェイスポイントで強くする方法。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › フェイスの呼べる数と使い方</p><h1>フェイスの呼べる数と使い方</h1>
<p class="lead">フェイスは、NPCの分身を呼んで一緒に戦う魔法です。レベル5から使えます。同時に呼べるのは最初は3体で、星唄ミッションを進めると5体まで増えます。</p>
<h2 id="slots" data-a="フェイス枠・フェイスの人数・フェイス5体・フェイス4体・呼び出し上限">呼べる数の増やし方</h2>
${tbl(['同時に呼べる数', '条件', 'もらえる所'], [
    ['3体', `クエスト「新魔法フェイス」を終える（<a href="#first">下の節</a>）`, '三国のどこか1つ'],
    ['4体', 'だいじなもの「星唄の煌めき【一奏】」', `星唄ミッション 第1章「${ms('祈りの炎')}」`],
    ['5体', 'だいじなもの「星唄の煌めき【四奏】」', `星唄ミッション 第2章「${ms('瓦解する存在')}」`],
  ])}
<ul>
<li>星唄ミッションは、レベル3以上で、三国のモグハウスの隣のエリアに入ると始まります。途中で、ほかのミッションを決まった所まで進める必要があります。ジラートの幻影からアドゥリンの魔境までの、拡張データディスク5つも要ります。</li>
<li>パーティでは、プレイヤー・フェイス・フェローを合わせて6人までです。2人で組んでいれば、呼べるのは4体までになります。</li>
<li>同じフェイスを2体同時に呼ぶことはできません。</li>
</ul>
<h2 id="first" data-a="フェイスの増やし方・フェイスの集め方・盟・新魔法フェイス・フェイスの始め方・フェイスの取り方・フェイス使用許可証">最初に受けるクエスト</h2>
<p>三国のどこで受けてもよく、出身や所属の国は関係ありません。レベル5から受けられます。</p>
${duo(['クエスト', '受ける相手', '場所', 'もらえるフェイス'], FIRST.map(([c, k, npc, z, g, t]) => [qa(k, `新魔法フェイス（${c}）`), esc(npc), `${zone(z)} ${g}`, trust(t)]))}
<ul>
<li>1つ目のクエストだけ、街の外でフェイスを1回呼んでから報告します。2つ目からは、この手順はありません。</li>
<li>1つ終わると、ほかの国の分も受けられます。</li>
<li>フェイスを増やすには、巻物の「盟」を上の3人のNPCに渡します。渡せるのは、その国の「新魔法フェイス」を終えた相手です。ミッションやクエストで増えるフェイスもあります。盟は<a href="${BASE}find.html?q=${encodeURIComponent('盟-')}">名前で探す</a>で「盟-」と打つと並びます。フェイスの一覧は${a('magic/trust.html', '戦闘タイプ別のフェイス')}です。</li>
</ul>
<h2 id="cannot" data-a="フェイスが呼べない・フェイスが出せない・フェイス呼び出せない">呼べない時に見る所</h2>
${tbl(['理由', 'どうするか'], [
    ['街の中にいる', '外のエリアに出る'],
    ['敵に狙われている（敵対心がある）', '倒すか、エリアを移る。戦っていなくても、狙われていれば呼べない'],
    ['パーティのリーダーではない', '呼べるのはリーダーだけ。リーダーを替えると、呼んでいたフェイスは全員消える'],
    ['アライアンスを組んでいる', '呼べない。フェイスがいる間は、アライアンスも組めない'],
    ['パーティの参加希望を出している', '希望を取り消す'],
    ['ほかの人をパーティに誘った直後', '120秒待つ'],
    ['静寂・沈黙になっている', `治してから呼ぶ（${a('status.html', '状態異常の治し方')}）`],
    ['レベル制限を受けている', '制限のある所では、ほとんど呼べない'],
    ['さっき呼んだフェイスをもう一度呼びたい', '再詠唱は240秒。エリアを移ると0に戻る'],
  ])}
<p>MPは使いません。ソロでフェイスを呼んでいる人は、パーティに誘えません。誘ってもらう時は、先にフェイスを戻します。</p>
<h2 id="where" data-a="フェイスが使えるコンテンツ・フェイス可・フェイス不可">使えるコンテンツ</h2>
<p>◎＝敵に狙われていても呼べる　○＝呼べる　△＝一部だけ　×＝呼べない</p>
${tbl(['コンテンツ', '可否', '補足'], PLACE.map(([n, k, s]) => [esc(n), k, esc(s)]))}
<p>表に無いバトルフィールドは、基本は呼べません。入口や条件は${a('contents.html', 'バトルコンテンツの入口')}にあります。</p>
<h2 id="back" data-a="フェイスを消す・フェイス解除・returntrust・returnfaith・refa・retr・hidetrust">戻す方法とコマンド</h2>
${tbl(['コマンド', 'すること'], [
    ['/returntrust all（短く /retr all）', '呼んでいるフェイスを全員戻す。/returnfaith（/refa）も同じ'],
    ['/returntrust', 'ターゲットしているフェイスを戻す'],
    ['/hidetrust on・off', 'ほかの人のフェイスを隠す・表示する'],
    ['/ignoretrust on・off', 'パーティの外のフェイスを、ターゲットしないようにする・元に戻す'],
    ['/magic フェイスの名前 &lt;me&gt;', 'フェイスを呼ぶ。ユニティリーダーは名前の後ろに (UC) を付ける'],
  ])}
<ul>
<li>フェイスをターゲットして、メニューの「戻す」でも戻せます。武器を構えている間は戻せません。</li>
<li>エリアを移った時、ログアウトした時、フェイスのHPが0になった時も消えます。上限まで呼んでいる時にフェローを呼ぶと、フェイスは全員消えます。</li>
</ul>
<h2 id="strong" data-a="フェイスポイント・フェイスアセンド・フェイス強化・フェイスを強くする・盟環の腕輪">強くする方法</h2>
<ul>
<li>レベル98までは、呼んだ時の自分のレベルで強さが決まります。レベルが上がったら呼び直します。</li>
<li>レベル99では、自分の<a href="${BASE}start.html#il">平均アイテムレベル</a>に合わせて変わります。呼び直しは要りません。</li>
<li>「星唄の煌めき【七奏】」（星唄ミッション 第3章「${ms('流るる血')}」）を取ると、HPとMP以外のステータスが上がります（HPとMPは変わりません）。</li>
<li>フェイスポイント：「新魔法フェイス」を終えて、だいじなもの「ジョブブレーカー」を持っている人が、${zone('ル・ルデの庭')} H-5 の Syndella に話すと始められます。もう一度話すと、セレスタイトも使えるようになります（${a('trust-ascend.html', 'セレスタイトの一覧')}）。</li>
</ul>
${tbl(['ポイントがもらえる物', 'ポイント', '入手'], [
    [item('フェイス手引書'), '20', 'エミネンス・レコードのマンスリー目標、アンバスケードのホールマーク（累計）'],
    [item('フェイス教本'), '100', '決まったイベントの報酬'],
    [item('マージョリー論文'), '200', '目標「もっともっと絆パワーですわ！」の達成後に、Marjory に話す'],
  ])}
<ul>
<li>振り分けは、メインジョブがレベル99の時に、モグハウスかモグガーデンで行います。強くなるのはフェイス全員です。</li>
<li>振れるのは、HP・MP・STRなど7つのステータス・戦闘スキル・魔法スキルで、どれも60までです。振り直しはできません。</li>
</ul>
<p class="same">${a('magic/trust.html', 'フェイスの一覧')}　${a('trust-ascend.html', 'フェイスアセンド')}　${a('mission/rov.html', '星唄ミッション')}　${a('exp.html', 'レベル上げと経験値')}</p>
<p class="note">「FF11用語辞典」のフェイス・新魔法フェイス・星唄の煌めき・フェイスポイントなどの記事を参考にしています。呼べる数・最初のクエスト・呼べない時のおもな決まりは、海外の BG-wiki とも照らしました。公式では確かめていません。</p>
</main>` + foot;
  if (miss.length) console.log('フェイス：見つからない名前', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), fitTables(html));
  return { urls: [`${ORIGIN}/${rel}`], count: PLACE.length };
}
