// フェイスアセンド（2026/11/10 のバージョンアップ〜：前からあるフェイスポイントの強化が広がった物）→ trust-ascend.html
// 素材のセレスタイトを、ゲーム内の説明文のまま並べる。仕組みの細かい数字は載せない（使ってよい公開データが無い）。
import fs from 'node:fs';
import path from 'node:path';
import { celInfo } from './orvail.mjs';

export function writeAscend(ctx) {
  const { items, desc, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, hasPage, trustCount } = ctx;
  const cel = [...items.values()].filter((x, i, l) => /セレスタイト$/.test(x.ja || '') && (x.category !== 'Maze' || !l.some(y => y.ja === x.ja && y.category !== 'Maze'))).sort((a, b) => a.id - b.id);
  const kind = x => (x.category === 'Maze' ? 'だいじなもの扱いの物' : 'アイテム');
  const d = x => ((desc.get(x.id) || {}).ja || '').replace(/\s*\n\s*/g, '');
  const name = x => (hasPage(x.id) ? `<a href="${BASE}item/${x.id}.html">${esc(x.ja)}</a>` : `<b>${esc(x.ja)}</b>`);
  const rel = 'trust-ascend.html';
  const html = head(`セレスタイトの一覧｜効果と手に入れ方（NM・お店）｜フェイスアセンド｜${SITE_SHORT}`, `FF11のセレスタイト${cel.length}件の効果・枠のレベルごとの数字・手に入れ方（落とすアドゥリンのNM、買えるお店）を一覧で。フェイスアセンドの始め方と、付けられる枠の増やし方も。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › フェイスアセンド</p><h1>フェイスアセンドとセレスタイトの一覧 <span class="cnt">セレスタイト${cel.length}件</span></h1>
<p class="lead">2026年11月10日のバージョンアップで、前からあるフェイスポイントの強化が広がりました（フェイスアセンド）。強化に使うのが下のセレスタイトです。効果の文はゲーム内の表記のままです。</p>
<p>次のバージョンアップ（2027年1月中旬の予定）で、フェイスポイントを各項目に割り振れる上限が引き上げられます（<a href="https://www.playonline.com/pcd2/topics/ff11/detail/40545/detail.html" target="_blank" rel="noopener">公式の告知・2026年12月28日</a>）。新しい上限の値は、まだ発表されていません。</p>
<h2 id="slot" data-a="セレスタイトの装備枠・セレスタイトの使い方・セレスタイトケース・フェイスアセンドの始め方">使い方と装備枠</h2>
<ul><li>だいじなもの「盟環の腕輪」を持って、ル・ルデの庭（H-5）の Syndella に話すと「セレスタイトケース」がもらえます。腕輪も同じ Syndella からもらえます（クエスト「新魔法フェイス」を終え、だいじなもの「ジョブブレーカー」を持っていること）。腕輪をもらったら、続けてもう一度話します。</li><li>手に入れたセレスタイトを Syndella にトレードすると登録できます（1回に1つ）。</li><li>メインジョブがレベル99の時に、モグハウスかモグガーデンで、メインメニューの「ステータス」から「フェイスアセンド」を選び、フェイスの戦闘タイプごとに付けます。付けた後は、フェイスを呼び直します。</li><li>枠は初めは1つ（レベル1）です。<a href="${BASE}roe-goals.html#slot">エミネンス・レコードの目標</a>で増やせます。今は4つまでで、レベルの上限は、1つ目から順に3・3・2・1です（2026年12月10日から）。</li><li>装備枠の画面を開いて Alt+左 か Alt+右 を押すと、フェイスの戦闘タイプが切り替わります。ゲームパッドでは、マクロボタン（Ctrl）とマクロボタン（Alt）を両方押しながら左か右です（公式の告知・2026年11月）。</li></ul>
<h2 id="list">セレスタイトの一覧</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">セレスタイト</div><div class="c-fx">効果（ゲーム内の表記）</div></div>${cel.map(x => `<div class="r" data-id="${x.id}"><div class="c-n">${name(x)}<small>${esc(x.en || '')}</small></div><div class="c-fx">${esc(d(x))}${(i => (i ? `${/[0-9]/.test(i.v) ? `<div><small>枠のレベル1／2／3</small> ${esc(i.v.replace(/\//g, '／').replace(/毎/, 'ごとに').replace(/\?/g, '不明'))}</div>` : ''}${i.how ? `<div><small>手に入れ方</small> ${esc(i.how)}</div>` : ''}` : ''))(celInfo(x.ja))}</div></div>`).join('')}</div>
<p class="note">効果の数字と手に入れ方は「FF11用語辞典」が元です（分かっている物だけ）。NMの場所は <a href="${BASE}nm-adoulin.html">アドゥリンの新しいNMと箱</a> へ。</p>
<h2>関連</h2><p class="same"><a href="${BASE}magic/trust.html">フェイスの一覧（戦闘タイプ・ジョブ${trustCount ? `・${trustCount}体` : ''}）</a>　<a href="${BASE}trust.html">フェイスの呼べる数と使い方</a></p>
</main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: cel.length };
}
