// ホームポイントとサバイバルガイドの場所 → warps.html。地図のページ（src/mapsPage.mjs）にも同じ表から1節を出す（2026-12-16 クロド）
// 場所の表は src/warps.json（作り直しは tools/warps/make.mjs）。料金と使い方は FF11用語辞典「Home Point」「Survival Guide」の記事と、ゲームのデータの両方で合った物だけ。
import { mi } from './mapimg.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';

const MARK = { E: 'フィールドへの出入り口の近く', A: '競売所の近く', M: 'モグハウスの近く' };
export const loadWarps = ROOT => { const f = path.join(ROOT, 'src', 'warps.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { hp: [], sg: [] }; };
const spot = (mp, g) => (g ? `${g}${mp ? `（地図${mp}）` : ''}` : 'マス目なし');
// エリアの地図のページに出す節
export function warpsOfZone(W, z, BASE) {
  const hp = W.hp.filter(x => x[1] === z), sg = W.sg.filter(x => x[1] === z);
  if (!hp.length && !sg.length) return '';
  return `<h3>ワープできる場所 <span class="cnt">${hp.length + sg.length}か所</span></h3><ul class="chips">${hp.map(x => `<li>ホームポイント #${x[2]} <small>${spot(x[4], x[5])}${x[3] ? `・${MARK[x[3]]}` : ''}</small></li>`).join('')}${sg.map(x => `<li>サバイバルガイド <small>${spot(x[2], x[3])}</small></li>`).join('')}</ul><p class="note">料金とほかのエリアの場所は <a href="${BASE}warps.html">ホームポイントとサバイバルガイドの場所</a> にあります。</p>`;
}

export function writeWarps(ctx) {
  const { ROOT, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER } = ctx;
  const W = loadWarps(ROOT);
  if (!W.hp.length || !W.sg.length) return { urls: [], count: 0 };
  const Z = readLua(path.join(DATA, 'zones.lua'));
  const zone = z => { const x = Z.get(z) || {}, n = esc(x.ja || `エリア${z}`); return `${fs.existsSync(path.join(SITE, 'maps', z + '.html')) ? `<a href="${BASE}maps/${z}.html">${n}</a>` : n}<small>${esc(x.en || '')}</small>`; };
  // 地方 → エリア → 行（並びは元の一覧の順）
  const table = (id, rows, cell) => {
    const regs = new Map();
    for (const r of rows) { if (!regs.has(r[0])) regs.set(r[0], new Map()); const m = regs.get(r[0]); if (!m.has(r[1])) m.set(r[1], []); m.get(r[1]).push(r); }
    return `<div class="tbl simple2" id="${id}"><div class="r h"><div class="c-n">エリア</div><div class="c-fx">場所（地図のマス目）</div></div>${[...regs].map(([r, m]) => `<div class="band" data-band="${esc(r)}">${esc(r)}</div>${[...m].map(([z, l]) => `<div class="r"><div class="c-n">${zone(z)}</div><div class="c-fx">${l.map(cell).join('<br>')}</div></div>`).join('')}`).join('')}</div>`;
  };
  const nz = l => new Set(l.map(x => x[1])).size;
  const rel = 'warps.html';
  const html = head(`ホームポイントとサバイバルガイドの場所（${W.hp.length + W.sg.length}か所）｜${SITE_SHORT}`, `FF11のホームポイント${W.hp.length}か所とサバイバルガイド${W.sg.length}か所の場所を、地方とエリアごとに地図のマス目で。ワープの料金も。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › ホームポイントとサバイバルガイドの場所</p><h1>ホームポイントとサバイバルガイドの場所 <span class="cnt">${W.hp.length + W.sg.length}か所</span></h1>
<p class="lead">どちらも、一度調べて登録した場所どうしをワープできます。エリアの名前を押すと、そのエリアの${mi('地図', 'ページ')}が開きます。ほかの移動は <a href="${BASE}travel.html">移動手段とワープのまとめ</a> へ。</p>
<p class="same"><a href="#homepoint">ホームポイント</a><a href="#survival">サバイバルガイド</a></p>
<h2>ワープの料金</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">行き先</div><div class="c-fx">料金（かっこの中は、だいじなもの「星唄の煌めき【一奏】」を持っている時）</div></div>
<div class="r"><div class="c-n">ホームポイント：同じ街の中（南サンドリアとサンドリア港など）</div><div class="c-fx">無料</div></div>
<div class="r"><div class="c-n">ホームポイント：ほかの街</div><div class="c-fx">500ギル（100ギル）</div></div>
<div class="r"><div class="c-n">ホームポイント：フィールド・ダンジョン</div><div class="c-fx">1,000ギル（200ギル）</div></div>
<div class="r"><div class="c-n">サバイバルガイド：どこでも</div><div class="c-fx">1,000ギルか50タブ（200ギルか10タブ）</div></div></div>
<p class="note">クフィム島とトライマライ水路のホームポイントは、元データでは500ギルになっていて、参考にした記事の1,000ギルと合いません。実際の料金は、ワープの前にゲームの画面で確かめてください。</p>
<div class="row"><label>エリア</label><input type="search" class="tfilter" data-for="whp" placeholder="ホームポイントをエリアの名前で絞る"></div>
<h2 id="homepoint" data-a="Home Point・ワープ・ホームポイントの設定・ホームポイントの変え方・ホームポイントの登録">ホームポイントの場所</h2><p>街や一部のフィールド・ダンジョンにある、水色の大きなクリスタルです。${nz(W.hp)}エリアの${W.hp.length}か所。デジョンや戦闘不能の時に戻る場所も、ここで無料で設定できます。</p>
${table('whp', W.hp, x => `<b>#${x[2]}</b> ${spot(x[4], x[5])}${x[3] ? `・${MARK[x[3]]}` : ''}`)}
<div class="row"><label>エリア</label><input type="search" class="tfilter" data-for="wsg" placeholder="サバイバルガイドをエリアの名前で絞る"></div>
<h2 id="survival" data-a="Survival Guide・活動支援本・ワープ">サバイバルガイドの場所</h2><p>2013年11月に追加された、黒い本の形のオブジェクトです。${W.sg.length}エリアに1か所ずつあり、ダンジョンでは入口の近くに多くあります。</p>
${table('wsg', W.sg, x => spot(x[2], x[3]))}
<p class="note">「地図2」などの番号は、ゲームの中のメニュー「マップ」で見る地図の番号です。マス目と料金は「FF11用語辞典」の Home Point・Survival Guide の記事を参考に、有志が公開しているゲームのデータ（GPLv3）にもある場所だけを載せています。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: W.hp.length + W.sg.length };
}
