// オデシー（シェオル ジェール）で手に入る装備 → odyssey.html
// 名前は FF11用語辞典の「シェオル ジェール」の記事（防具7シリーズと武器・アクセサリー）から取り、
// ゲームのデータ（items.lua）の名前と合った物だけを data/odyssey.json に置いた（2026-12-07 クロド）。
// 防具はシリーズの名前で始まる頭・胴・両手・両脚・両足。「オデシー」で検索して0件だったのを埋める入口のページ。
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { nmSlug } from './mapsPage.mjs';

export function writeOdyssey(ctx) {
  const { items, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, hasPage, jobNames } = ctx;
  const f = path.join(DATA, 'odyssey.json');
  if (!fs.existsSync(f)) return { urls: [], count: 0 };
  const O = JSON.parse(fs.readFileSync(f, 'utf8'));
  const link = (n, ids) => { const it = items.get(ids[0]); return it && hasPage(it.id) ? `<a style="white-space:nowrap" href="${BASE}item/${it.id}.html">${esc(n)}</a>` : `<b>${esc(n)}</b>`; };
  const sub = ids => { const it = items.get(ids[0]) || {}; return `${esc(it.en || '')}${it.jobs ? '・' + esc(jobNames(it.jobs)) : ''}`; };
  let count = 0;
  const setRows = O.sets.map(([p, l]) => { count += l.length; const it = items.get((l[0] || [, []])[1][0]) || {}; return `<div class="r"><div class="c-n"><b>${esc(p)}装束</b><small>${it.jobs ? esc(jobNames(it.jobs)) : ''}</small></div><div class="c-fx">${l.map(([n, ids]) => link(n, ids)).join('　')}</div></div>`; }).join('');
  const gearRows = O.gear.map(([n, ids]) => { count++; return `<div class="r"><div class="c-n">${link(n, ids)}<small>${sub(ids)}</small></div></div>`; }).join('');
  // シェオル ジェールのNM（data/odyssey_nms.json・tools/odyssey/nms.mjs・12/10）。LSB にも FFXIclopedia のNMの一覧にも無いので、
  // FFXIclopedia（CC BY-SA 3.0）のだいじなもの「Information on ◯◯」のページから。日本語名はゲームのだいじなもの「◯◯の記録」から
  const nF = path.join(DATA, 'odyssey_nms.json'), kF = path.join(DATA, 'key_items.lua');
  const NM = fs.existsSync(nF) ? JSON.parse(fs.readFileSync(nF, 'utf8')).nms : [];
  const KI = NM.length && fs.existsSync(kF) ? readLua(kF) : new Map();
  const HEN = [...items.values()].find(x => x.ja === 'オブシテナサッシュ'); // ヘンウェンの品は元の一覧に無い（用語辞典 38156・38137・12/26）
  const nmRows = NM.map(([n, ki, ids0]) => { const ids = !ids0.length && /^Henwen$/i.test(n) && HEN ? [HEN.id] : ids0; const k = KI.get(ki) || {}; const ja = (k.ja || '').replace(/の記録$/, '');
    const l = ids.map(id => { const it = items.get(id); return it && it.ja ? (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja)) : ''; }).filter(Boolean);
    return `<div class="r" data-id="nm-${esc(nmSlug(n))}"><div class="c-n"><b>${esc(ja || n)}</b><small>${ja ? esc(n) : ''}</small></div><div class="c-fx">${l.join('・') || '—'}${k.ja ? `<br><small>だいじなもの「<a href="${BASE}ki/permanent.html#r-${ki}">${esc(k.ja)}</a>」</small>` : ''}</div></div>`; }).join('');
  const rel = 'odyssey.html';
  const html = head(`オデシー（シェオル ジェール）の装備の一覧｜${SITE_SHORT}`, 'FF11のオデシー「シェオル ジェール」で手に入る装備の一覧。ニャメ・サクパタ・グレティ・イケンガ・アグゥ・ブンジ・ムパカの防具と、武器・アクセサリー。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › オデシーの装備</p><h1>オデシー（シェオル ジェール）の装備 <span class="cnt">${count}品</span></h1>
<p class="lead">オデシーのバトルフィールド「シェオル ジェール」で手に入る装備です。名前を押すと性能のページが開きます。性能はオーグメント（追加の性能）が付く前の物です。強化で付くオーグメントの最大の値は、それぞれのページと<a href="${BASE}augment.html#odyssey">オーグメント一覧</a>にあります。</p>
<h2 id="armor">防具（7シリーズ） <span class="cnt">${O.sets.length}種</span></h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">シリーズ（使えるジョブ）</div><div class="c-fx">頭・胴・両手・両脚・両足</div></div>${setRows}</div>
<h2 id="gear">武器・アクセサリー <span class="cnt">${O.gear.length}品</span></h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">名前（英語・ジョブ）</div></div>${gearRows}</div>
${NM.length ? `<h2 id="nms">シェオル ジェールのNM <span class="cnt">${NM.length}体</span></h2>
<p class="note">倒すと、だいじなもの「◯◯の記録」が手に入り、ラバオ（G-6）のPilgrim Moogleで右の品が買えるようになります（防具のシリーズが買えるようになるのは上の7体）。買うのにはギルが要り、はじめは1つ200万～750万ギルです。ワールドで倒された数に応じて、最大で90%下がります。NMの一覧は外のウィキ <a href="https://ffxiclopedia.fandom.com/wiki/Category:Odyssey" rel="noopener" target="_blank">FFXIclopedia</a>（CC BY-SA 3.0）の「Information on ◯◯」のページから、日本語名はゲームのデータのだいじなものの名前から取りました。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">NM（英語）</div><div class="c-fx">記録で買えるようになる品</div></div>${nmRows}</div>` : ''}
<h2>関連</h2><p class="same"><a href="${BASE}odyssey-guide.html">オデシーの進め方（入る条件・NM・Veng・RP）</a><a href="${BASE}augment.html">オーグメント（追加の性能）</a><a href="${BASE}rema.html">レリック・ミシック・エンピリアンなどの武器</a></p>
<p class="note">名前の一覧は「FF11用語辞典」の「シェオル ジェール」の記事を参考に、ゲームのデータの名前と合った物だけを載せています。</p>
</main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count };
}
