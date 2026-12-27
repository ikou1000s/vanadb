// 装備一式の合計（set.html・2026-12-26・Addness fc1958b6）：部位ごとに装備を選ぶと、性能の合計と、上限まであといくつかが出る。動きは setsum.js
//  上限の数字は statpages.mjs（性能ごとの一覧）と同じ物を使う。ここだけで数字を持たない
import fs from 'node:fs'; import path from 'node:path'; import { STAT_PAGES } from './statpages.mjs'; import { STAT_HOW } from './stathow.mjs'; import { vagueSum } from './vague.mjs';
const GENRES = [
  ['守り', ['防', 'HP', 'MP', '被ダメージ%', '被物理ダメージ%', '被魔法ダメージ%', '被ブレスダメージ%', '回避', '魔回避', '魔防', '敵対心', 'モクシャ', 'リジェネ', 'リフレシュ']],
  ['近接・WS', ['ヘイスト%', '命中', '攻', 'ストアTP', 'ダブルアタック%', 'トリプルアタック%', 'クワッドアタック%', 'クリティカルヒット%', 'クリティカルヒットダメージ%', 'ウェポンスキルのダメージ%', '物理ダメージ上限%', '連携ボーナス', 'TPボーナス', '二刀流']],
  ['遠隔', ['飛命', '飛攻', 'スナップショット', 'ラピッドショット']],
  ['魔法', ['魔命', '魔攻', '魔法ダメージ', 'マジックバーストダメージ', 'マジックバーストダメージII', 'ファストキャスト%', '詠唱中断率%', 'ケアル回復量%', 'ケアル回復量II%', 'コンサーブMP', '強化魔法の効果時間%']],
  ['能力値', ['STR', 'DEX', 'VIT', 'AGI', 'INT', 'MND', 'CHR']],
  ['そのほか', ['移動速度%', 'トレジャーハンター', 'リゲイン', '召喚獣維持費', '契約の履行使用間隔']],
];
export function writeSetSum({ SITE, ROOT, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, stats, jobs }) {
  const miss = GENRES.flatMap(g => g[1]).filter(n => !stats.includes(n)); if (miss.length) console.log('装備一式の合計：データに無い性能名', miss.join('・'));
  // 被ダメージの組は、足した行（被物理・被魔法・被ブレスの合計）で上限を出すので、ここからは外す
  const caps = STAT_PAGES.filter(s => s[6] && !/^被/.test(s[1]) && s[1] !== 'ケアル詠唱時間%').map(s => [s[1], s[4] * s[6], s[7]]).concat([['ケアル回復量II%', 30, '「ケアル回復量」の上限50%とは別の枠です。']]);
  // 合計の表の性能の名前 → 性能ごとの一覧（効き方の説明がある物は、そこへ）。敵対心は上げる方のページ
  const slink = {}; for (const s of STAT_PAGES) if (!slink[s[1]]) slink[s[1]] = s[0] + '.html' + (STAT_HOW[s[0]] ? '#how' : '');
  const json = (id, v) => `<script type="application/json" id="${id}">${JSON.stringify(v).replace(/</g, '\\u003c')}</script>`, link = s => `<a href="${BASE}stat/${s[0]}.html">${esc(s[2])}</a>`;
  // 姉妹ブログの組（src/blogsets.json・tools/blogsets.mjs で作り直す）。組の住所は無数にあるので、検索のロボットにはたどらせない（nofollow）
  const bs = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'blogsets.json'), 'utf8')), posts = new Map(); for (const x of bs) { if (!posts.has(x[0])) posts.set(x[0], []); posts.get(x[0]).push(x); }
  const blog = [...posts.values()].sort((a, b) => a[0][1] - b[0][1] || a[0][0] - b[0][0]).map(l => `<details class="abmore"><summary>${esc((jobs.find(j => j.id === l[0][1]) || {}).ja || '')}${l[0][0] === 170 ? '（歌）' : ''}　${l.length}組</summary><ul>${l.map(([id, job, t, sid, s]) => `<li><a rel="nofollow" href="${BASE}set.html?job=${job}&amp;s=${s}">${esc(t)}</a>　<small><a href="https://ff11ikou.blog.fc2.com/blog-entry-${id}.html${sid ? '#' + sid : ''}" target="_blank" rel="noopener">選んだ理由</a></small></li>`).join('')}</ul></details>`).join('');
  fs.copyFileSync(path.join(ROOT, 'src', 'setsum.js'), path.join(SITE, 'setsum.js'));
  fs.writeFileSync(path.join(SITE, 'set.html'), head(`装備一式の合計を計算する（ヘイスト・被ダメージの上限まであといくつ）｜${SITE_SHORT}`,
    'FF11の装備を16部位ぶん選ぶと、ヘイスト・被ダメージ・ファストキャスト・ストアTPなどの合計と、上限まであといくつかが出ます。オデシーやユニティなどのオーグメントも足せて、2つの組の差も見られます。', `${ORIGIN}/set.html`)
    + `<main class="finder"><p class="crumb"><a href="${BASE}">トップ</a> › 装備一式の合計</p><h1>装備一式の合計</h1>
<p class="lead">部位ごとに装備を選ぶと、<b>性能の合計</b>と、<b>上限まであといくつか</b>が出ます。組を控えておくと、入れ替えた時の差も見られます。選んだ組は、ページの住所（URL）に入るので、そのまま保存や共有ができます。</p>
<p id="sload" class="note">装備のデータを読み込んでいます…</p>
<div id="sapp" hidden><div class="ctl"><div class="row"><label for="sjob">ジョブ</label><select id="sjob"><option value="">（絞らない）</option></select><span id="scount" class="count"></span></div></div>
<div id="slots" class="slots"></div>
<p class="sbtn"><button type="button" class="chip" id="skeep"></button> <button type="button" class="chip" id="sback">控えと入れ替える</button> <button type="button" class="chip" id="scopy">この組のリンクをコピー</button> <button type="button" class="chip" id="sclear">全部外す</button><button type="button" class="chip" id="sundo" hidden>外したのを元に戻す</button></p>
<h2>性能の合計</h2><p class="note">性能の名前を押すと、その性能の効き方と、付いている装備の一覧が開きます。</p><div id="sum"></div><div id="rest"></div><div class="fbar"><button type="button" id="sbar" hidden>▼ 合計を見る</button></div></div>
<dialog id="pick" class="pick"><div class="ph"><b id="pt"></b><span id="pn"></span><button type="button" class="chip" id="pc">閉じる</button></div><div class="pf"><input id="pq" type="search" placeholder="名前の一部（日本語・英語）" aria-label="名前で絞る"><select id="ps" aria-label="並べる性能"><option value="">性能で並べる</option></select></div><div id="pl" class="pl"></div></dialog>
<noscript><p>計算にはJavaScriptが要ります。</p></noscript>
<h2 id="blog">ブログの組から始める <span class="cnt">${bs.length}組</span></h2><p>姉妹ブログの装備記事で組んでいる装備です。押すと、その組が入った状態で開きます。記事で品が決まっていない部位や、書いていないオーグメントは空のままです。</p>${blog}
<h2>合計に入る物・入らない物</h2><ul><li>入る物：装備の説明文に書いてある性能と、選んだオーグメント（最大まで強化した時の値）、<a href="${BASE}setbonus.html">揃えると付く効果</a>（内訳に「揃い」と出ます。値を2つ以上の資料で確かめられた物だけで、ほかは「合計に入っていない性能」に文字で出します）。</li><li>「ファストキャスト効果アップ」のように説明に数字の無い効果は、<a href="${BASE}vague.html">値を2つ以上の資料で確かめられた装備</a>だけ足しています。確かめられていない装備の分は、入っていません。</li><li>入らない物：「○○時」などの条件付きの性能、ペットの性能、ジョブ特性、メリットポイント、食事、魔法や歌の強化。</li><li>サブに持った武器の「短剣スキル」などの武器のスキル・魔命スキル・受け流しスキル・魔法剣ダメージは、その武器だけに効く物として足していません（強化魔法スキルなどの魔法のスキルは足しています）。</li><li>「あと○%」は、装備だけを見た数です。ファストキャスト・スナップショット・連携ボーナスなどの上限は、ジョブ特性や魔法の分も合わせた物なので、その分だけ装備は少なくて済みます。</li><li>アンバスケードのジョブマントは、素材5種類ごとに1つずつ選べます。ランダムに付くオーグメントと「七宝」で付ける物は選べません。値は、それぞれの装備のページにあります。</li></ul>
<h2>上限のある性能</h2><p>上限に届いた後は、同じ性能を足しても効きません。残りの部位を、ほかの性能に回せます。くわしくは<a href="${BASE}caps.html">能力の上限</a>へ。</p>
<div class="tw"><table class="grid wrap"><thead><tr><th>性能</th><th>上限</th><th>補足</th></tr></thead><tbody>${STAT_PAGES.filter(s => s[6]).map(s => `<tr><th>${link(s)}</th><td>${s[4] * s[6] > 0 ? '+' : '−'}${s[6]}${/%$/.test(s[1]) ? '%' : ''}</td><td>${esc(s[7])}</td></tr>`).join('')}</tbody></table></div>
<p class="same"><a href="${BASE}search.html">性能で探す・装備を比べる</a><a href="${BASE}augstat.html">オーグメントの性能から探す</a><a href="${BASE}setbonus.html">揃えると効果が付く装備</a><a href="${BASE}caps.html">能力の上限</a></p>
${json('scaps', caps)}${json('svag', vagueSum())}${json('slink', slink)}${json('sord', GENRES.flatMap(g => g[1]))}${json('sgen', GENRES)}
</main><script src="${BASE}setsum.js?v=${VER['setsum.js']}"></script>` + foot);
  return { urls: [`${ORIGIN}/set.html`], tile: tile(`${BASE}set.html`, '装備一式の合計を計算する', 16, '計', 'ex hot') };
}
