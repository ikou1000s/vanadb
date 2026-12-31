// ゴブリンの不思議箱とダイヤルキー → gobbie.html（2026-12-22 クロド。検索「ダイヤルキー」は品だけ、「不思議箱」「デイリーポイント」「ダイアルキー」は0件だったため）
// 載せるのは、用語辞典と BG-wiki の2か所で一致した事が中心。片方だけの物は、そうと分かるように書くか載せない。
// 出典（2026-12-22 確認）：用語辞典「ゴブリンの不思議箱」・25840（デイリーポイント）、BG-wiki「Gobbie Mystery Box」。
// 載せなかった物：ダイヤル1〜5で出る品の一覧と出やすさ（用語辞典だけ・確率は遊んで確かめる物）、ピクトロジカダイヤル（用語辞典だけ・過去のコラボ）、
//   リレイザー類の交換ポイント（用語辞典だけ）、レアを持っている時の差し替え（用語辞典だけ）。
import fs from 'node:fs';
import path from 'node:path';
import { fitTables } from './fittable.mjs'; import { srcMarks } from './srcmark.mjs';

// [NPCの名前, エリア, 座標, 地図の番号]
export const NPCS = [
  ['Mystrix', '南サンドリア', 'L-7', 230],
  ['Habitox', 'サンドリア港', 'I-10', 232],
  ['Bountibox', 'バストゥーク鉱山区', 'K-9', 234],
  ['Specilox', 'バストゥーク商業区', 'I-7', 235],
  ['Arbitrix', 'ウィンダス石の区', 'C-14', 239],
  ['Funtrox', 'ウィンダス森の区', 'G-7', 241],
  ['Priztrix', 'ジュノ上層', 'I-10', 244],
  ['Sweepstox', 'ジュノ下層', 'I-6', 245],
  ['Wondrix', 'アトルガン白門', 'F-11', 50],
  ['Rewardox', '西アドゥリン', 'H-10', 256],
  ['Winrix', '東アドゥリン', 'G-10', 257],
];
// [ダイヤル, 使うポイント, 回数, 出る物]
export const DIALS = [
  ['ダイヤル1', '10', 'ポイントがある限り何回でも', '素材'],
  ['ダイヤル2', '10', 'ポイントがある限り何回でも', '食品（水産物を除く）'],
  ['ダイヤル3', '10', 'ポイントがある限り何回でも', '薬品'],
  ['ダイヤル4', '10', 'ポイントがある限り何回でも', '雑貨1（忍具・クイックドローのカード・獣の餌・矢弾など）'],
  ['ダイヤル5', '10', 'ポイントがある限り何回でも', '雑貨2（水産物・釣り餌・カギ・まさかりなど）'],
  ['スペシャルダイヤル', '50', '1日1回（日本時間0:00で戻る）', '武器・防具をふくむ、いろいろな品'],
  ['アドゥリンダイヤル', '0', '1日1回（キャンペーンの間だけ出る）', 'アドゥリンの素材など'],
  ['ウォンテッドダイヤル', '0', '1日1回（キャンペーンの間だけ出る）', 'ユニティ・ウォンテッドの箱'],
];
// [品の番号, 鍵の名前, 開くダイヤル, 出る物, 注]
export const KEYS = [
  [8973, 'ダイヤルキー#SP', 'スペシャルダイヤル', 'スペシャルダイヤルの品（ポイントは使わず、1日1回の数にも入りません）', ''],
  [9217, 'ダイヤルキー#Ab', '免罪符ダイヤル', '免罪符', ''],
  [9274, 'ダイヤルキー#ANV', 'アニバーサリーダイヤル', 'スペシャルダイヤルの品に加えて、スペシャルダイヤルでは出ない品も', ''],
  [9218, 'ダイヤルキー#Fo', 'フォーチュンダイヤル', '装備を強化するための品', '出る物は用語辞典だけが元です'],
  [2517, 'ダイヤルキー#FES', 'フェスティバルダイヤル', '上位バトルフィールドの戦利品など', ''],
];
// [もらえるポイント, 渡す品の例（2か所で一致した物だけ）]
export const TRADE = [
  ['5', '—'],
  ['15', '—'],
  ['25', '○○の箱のカギ'],
  ['50', '○○の宝のカギ、マンドラゴラの四葉'],
];

export function writeGobbie({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT }) {
  const rel = 'gobbie.html';
  const has = (p) => fs.existsSync(path.join(SITE, p));
  const mapA = (n, t) => (has(`maps/${n}.html`) ? `<a href="${BASE}maps/${n}.html">${esc(t)}</a>` : esc(t));
  const itemA = (id, t) => (has(`item/${id}.html`) ? `<a style="white-space:nowrap" href="${BASE}item/${id}.html">${esc(t)}</a>` : `<span style="white-space:nowrap">${esc(t)}</span>`);
  const SECS = [
    ['about', 'ゴブリンの不思議箱とは', '不思議箱・ゴブリンの不思議箱・ゴブ箱・Gobbie Mystery Box・45日'],
    ['point', 'デイリーポイントの貯まり方', 'デイリーポイント・デイリー・貯め方・上限・毎日10・50000'],
    ['npc', '不思議箱のゴブリンがいる場所', '不思議箱の場所・ゴブリンの場所・Mystrix・Habitox・Bountibox・Specilox・Arbitrix・Funtrox・Priztrix・Sweepstox・Wondrix・Rewardox・Winrix'],
    ['dial', 'ダイヤルの種類と使うポイント', 'ダイヤル・ダイアル・スペシャルダイヤル・SPダイヤル・アドゥリンダイヤル・ウォンテッドダイヤル'],
    ['key', 'ダイヤルキーの種類', 'ダイヤルキー・ダイアルキー・SPダイヤルキー・SPキー・ダイヤルキーSP・ダイヤルキーAb・ダイヤルキーANV・ダイヤルキーFo・免罪符ダイヤル・アニバーサリーダイヤル・フォーチュンダイヤル'],
  ];
  const h2 = (id) => { const s = SECS.find((x) => x[0] === id); return `<h2 id="${s[0]}" data-a="${esc(s[2])}">${esc(s[1])}</h2>`; };
  const toc = SECS.map(([id, h]) => `<a href="#${id}">${esc(h)}</a>`).join('　');
  const html = head(`ゴブリンの不思議箱とダイヤルキー｜デイリーポイント・場所・ダイヤルの種類｜${SITE_SHORT}`, 'FF11のゴブリンの不思議箱のまとめ。デイリーポイントの貯まり方と上限、ゴブリンがいる11か所、ダイヤルごとの使うポイント、ダイヤルキー（#SP・#Ab・#ANV・#Fo・#FES）で開くダイヤル。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › ゴブリンの不思議箱とダイヤルキー</p><h1>ゴブリンの不思議箱とダイヤルキー</h1>
<p class="lead">街にいるゴブリンに箱を開けてもらい、品を1つもらう仕組みです。毎日たまる「デイリーポイント」か、「ダイヤルキー」という鍵を使います。</p>
<p class="same">${toc}</p>
${h2('about')}
<div class="tw"><table class="grid"><tr><th>項目</th><th>中身</th></tr>
<tr><th>使える条件</th><td>キャラクターを作ってから、地球時間で45日たっていること。それまでは開けてもらえません（鍵で開くダイヤルも同じです）。</td></tr>
<tr><th>使う物</th><td>デイリーポイント（ダイヤル1〜5は10、スペシャルダイヤルは50）か、ダイヤルキー。</td></tr>
<tr><th>開け方</th><td>下の表のゴブリンに話しかけて、ダイヤルを選びます。鍵はゴブリンにトレードします。同じ種類の鍵は、まとめて渡すと続けて開けてもらえます。</td></tr>
<tr><th>気を付ける事</th><td>もう持っているRare（1つしか持てない品）が当たると、ゴブリンパンなどの別の品に変わります。かばんが一杯の時はゴブリンが預かってくれるので、空きを作ってもう一度話しかけます。</td></tr>
</table></div>
${h2('point')}
<div class="tw"><table class="grid"><tr><th>項目</th><th>中身</th></tr>
<tr><th>最初にもらえる分</th><td>初めてゴブリンに話しかけた時に50ポイント。</td></tr>
<tr><th>毎日たまる分</th><td>日本時間の0:00をまたぐたびに10ポイント（一度ゴブリンに話しかけた後から）。ログインしていない日の分もたまります。</td></tr>
<tr><th>品を渡してもらえる分</th><td>決まったレアの品をゴブリンにトレードすると、品によって5・15・25・50ポイント。1日（0:00で戻る）に50ポイントまで。</td></tr>
<tr><th>持てる上限</th><td>50,000ポイント。上限に届くと、それ以上は増えません。</td></tr>
</table></div>
<p>渡すとポイントになる品の例（2か所の資料で一致した物だけ）：</p>
<div class="tw"><table class="grid"><tr><th>もらえるポイント</th><th>品の例</th></tr>${TRADE.filter(([, e]) => e !== '—').map(([p, e]) => `<tr><th>${esc(p)}</th><td>${esc(e)}</td></tr>`).join('')}</table></div>
<p class="same"><a href="${BASE}daily.html">日課・週課のまとめ</a>　<a href="${BASE}currency.html">旧貨幣・ログインポイント・同盟戦績</a></p>
${h2('npc')}
<p>どのゴブリンでも、ポイントと開けられるダイヤルは同じです。</p>
<div class="tw"><table class="grid"><tr><th>エリア</th><th>座標</th><th>ゴブリンの名前</th></tr>${NPCS.map(([n, z, pos, id]) => `<tr><th>${mapA(id, z)}</th><td>${esc(pos)}</td><td>${esc(n)}</td></tr>`).join('')}</table></div>
${h2('dial')}
<div class="tw"><table class="grid"><tr><th>ダイヤル</th><th>使うポイント</th><th>開けられる回数</th><th>出る物</th></tr>${DIALS.map(([d, p, c, o]) => `<tr><th>${esc(d)}</th><td>${esc(p)}</td><td>${esc(c)}</td><td>${esc(o)}</td></tr>`).join('')}</table></div>
<p>アドゥリンダイヤルとウォンテッドダイヤルは、公式のキャンペーンの間だけ選べます。今やっているかどうかは、公式の告知で確かめてください。</p>
${h2('key')}
<p>鍵をゴブリンにトレードすると、デイリーポイントを使わずに、その鍵のダイヤルを開けてもらえます。</p>
<div class="tw"><table class="grid"><tr><th>鍵</th><th>開くダイヤル</th><th>出る物</th></tr>${KEYS.map(([id, k, d, o, note]) => `<tr><th>${itemA(id, k)}</th><td>${esc(d)}</td><td>${esc(o)}${note ? `<br><small>${esc(note)}</small>` : ''}</td></tr>`).join('')}</table></div>
<p>鍵の入手方法は、それぞれの鍵のページにあります。ダイヤルキー#FES のもらい方は<a href="${BASE}season.html#feskey">季節のイベント</a>へ。キャンペーンで毎日1個配られる鍵（#SP・#Ab など）は、その日にログインすると届きます。</p>
<p class="note">このページは、FF11用語辞典（ゴブリンの不思議箱・デイリーポイント）と BG-wiki（Gobbie Mystery Box）の2か所で一致した事を中心に載せています。ダイヤル1〜5とスペシャルダイヤルのポイント・品の種類・1日の回数と、ゴブリンの場所は、公式の告知（2014年9月・2025年12月）とも照らしました。それぞれのダイヤルで出る品の一覧と出やすさは載せていません。</p>
</main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), srcMarks(fitTables(html)));
  return { urls: [`${ORIGIN}/${rel}`], count: NPCS.length + DIALS.length + KEYS.length };
}
