// 自主訓練（フィールド・オブ・ヴァラー／グラウンド・オブ・ヴァラー）の一覧 → training.html と、地図のページの「このエリアの自主訓練」（2026-12-25・Addness fc1958b6）
// 元は src/regimes.json（tools/regimes。倒す数・レベル・経験値・対象の敵＝有志の公開データ、対象の書き方・本の場所＝FF11用語辞典の自主訓練の記事。全ページを突き合わせ、違う所は両方出す）
import { mi } from './mapimg.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { mobFix } from './mobfix.mjs';
const BOOK = ['Field Manual', 'Grounds Tome'], KIND = ['フィールド・オブ・ヴァラー', 'グラウンド・オブ・ヴァラー'], n = x => x.toLocaleString('en-US');
export const loadRegimes = ROOT => JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'regimes.json'), 'utf8')).map(a => ({ ...a, pos: a.pos.replace(/\s*MAP\s*\[?(\d+)\]?\s*/gi, (m, d, i) => (i ? '　' : '') + '地図' + d + ' ').replace(/[、,/]\s*　/g, '　').trim(), p: a.p.map(p => fixPage(p)) }));
// 対象：辞典の書き方（◯◯族×6）。族でまとめた物は、当てはまる敵の名前も出す
const target = (p, esc) => { const t = p.t.split(/[,、，]/).map(s => s.trim()).filter(Boolean), same = t.length === p.n.length; return p.n.map((c, i) => { const nm = same ? t[i].replace(/\s*×\d+.*$/, '') : p.mobs[i].join('・'); const l = p.mobs[i].filter(m => m !== nm); return `${esc(nm)}<b>×${c}</b>${same && /族$/.test(nm) && l.length ? `<small>（${l.map(esc).join('・')}）</small>` : ''}`; }).join('　'); };
// 敵の名前：「'」の抜けを直し、辞典の書き方の「LesserManticore」「Cranefly」「IronShell」は、公開データの同じ敵のつづりにそろえる（2026-12-27）
const nk = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const fixPage = p => { const mobs = p.mobs.map(l => l.map(mobFix)), by = new Map(mobs.flat().map(m => [nk(m), m])); return { ...p, mobs, t: p.t.replace(/[A-Za-z][A-Za-z' -]*[A-Za-z]/g, w => by.get(nk(w)) || mobFix(w)) }; };
const lv = p => `レベル${p.lo}${p.hi !== p.lo ? `〜${p.hi}` : ''}${p.lv2 ? `<small>（別の資料では${p.lv2[0]}〜${p.lv2[1]}）</small>` : ''}`, xp = p => `<b>${n(p.xp)}</b>${p.xp2 ? `<small>（別の資料では${n(p.xp2)}）</small>` : ''}`;
const rows = (a, esc) => a.p.map((p, i) => `<div class="r"><div class="c-n"><b>${i + 1}ページ</b><small>${lv(p)}</small></div><div class="c-fx"><div>${target(p, esc)}</div><div><small>経験値</small> ${xp(p)}</div></div></div>`).join('');
export function regimesOfZone(list, z, { esc, BASE }) {
  return list.filter(a => a.z === z).map(a => `<h3 id="training">このエリアの自主訓練 <span class="cnt">${a.p.length}ページ</span></h3><p>${a.pos ? `${BOOK[a.g]} の場所：${esc(a.pos)}` : `${BOOK[a.g]} で受けます。`}</p><div class="tbl simple2"><div class="r h"><div class="c-n">ページ</div><div class="c-fx">倒す相手　／　経験値</div></div>${rows(a, esc)}</div><p class="note">経験値は1回目の値です。決まりとほかのエリアは <a href="${BASE}training.html">自主訓練の一覧</a> に。</p>`).join('');
}
export function writeRegimes({ SITE, DATA, ROOT, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const A = loadRegimes(ROOT), Z = readLua(path.join(DATA, 'zones.lua')), mapZ = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1])), rel = 'training.html';
  const zja = z => (Z.get(z) || {}).ja || '', a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, all = A.flatMap(x => x.p.map((p, i) => ({ ...p, i, z: x.z, g: x.g }))), diff = all.filter(p => p.xp2).length;
  for (const x of A) if (!zja(x.z)) throw new Error('自主訓練：エリアの名前が無い ' + x.z);
  const lo = x => Math.min(...x.p.map(p => p.lo)), hi = x => Math.max(...x.p.map(p => p.hi)), sec = g => A.filter(x => x.g === g).sort((x, y) => lo(x) - lo(y) || hi(x) - hi(y));
  const BANDS = [[1, 10], [11, 20], [21, 30], [31, 40], [41, 50], [51, 60], [61, 70], [71, 80], [81, 90], [91, 99], [100, 150]];
  // レベルの帯：そのページの目安レベルの下限が帯に入る物を、経験値の多い順に
  const byLv = BANDS.map(([s, e]) => [s, e, all.filter(p => p.lo >= s && p.lo <= e).sort((x, y) => y.xp - x.xp)]).filter(x => x[2].length);
  const zlist = g => sec(g).map(x => `<div class="band" id="z${x.z}" data-band="${esc(zja(x.z))}">${esc(zja(x.z))} <span>${x.p.length}ページ</span></div><div class="r"><div class="c-n"><b>本の場所</b></div><div class="c-fx">${x.pos ? esc(x.pos) : '<span class="nl">未確認</span>'}${mapZ.has(x.z) ? `　<a href="${BASE}maps/${x.z}.html">${mi('地図を見る', 'エリアのページ')}</a>` : ''}</div></div>${rows(x, esc)}`).join('');
  const html = head(`自主訓練の一覧｜レベル別・エリア別の対象の敵と経験値（FoV・GoV）｜${SITE_SHORT}`, `FF11の自主訓練（フィールド・オブ・ヴァラーとグラウンド・オブ・ヴァラー）${all.length}ページを一覧に。どの本の何ページで、どの敵を何体倒すか、目安のレベルと経験値、本の場所。レベルの帯からも選べます。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › 自主訓練の一覧</p><h1>自主訓練の一覧 <span class="cnt">${A.length}エリア・${all.length}ページ</span></h1>
<p class="lead">エリアに置いてある本で訓練を受け、決められた敵を倒すと経験値がもらえます。どの本の何ページで何を倒すかを、レベルからもエリアからも選べます。</p>
<nav class="bands secnav"><a href="#rule">決まり</a><a href="#lv">レベルから選ぶ</a><a href="#fov">屋外（Field Manual）<span>${sec(0).length}</span></a><a href="#gov">ダンジョン（Grounds Tome）<span>${sec(1).length}</span></a></nav>
<h2 id="rule" data-a="自主訓練の決まり・一時技能・タブの貯め方・自主訓練 1日1回">決まり</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">知りたい事</div><div class="c-fx">答え</div></div>
<div class="r"><div class="c-n">もらえる物</div><div class="c-fx">経験値と、同じ数のギル、その10分の1のタブ。経験値は何度でも、ギルとタブはヴァナ・ディールの1日に1回だけです。</div></div>
<div class="r"><div class="c-n">数えられる敵</div><div class="c-fx">経験値が入る敵だけです。弱すぎる相手は数えられません。</div></div>
<div class="r"><div class="c-n">くり返し</div><div class="c-fx">受ける時に、終わったら自動で同じ訓練をくり返すように選べます。</div></div>
<div class="r"><div class="c-n">ダンジョンの本</div><div class="c-fx">同じエリアで続けるほど、もらえる量が1回ごとに4%ずつ増え、26回目で2倍になります。戦いが楽になる「一時技能」が付くこともあります。エリアを出るとどちらも元に戻ります。</div></div>
<div class="r"><div class="c-n">取り消しになる時</div><div class="c-fx">ジョブチェンジ（サポートジョブだけでも）をすると取り消しになります。戦闘不能やエリアの移動では、取り消されません。</div></div>
<div class="r"><div class="c-n">終わった時</div><div class="c-fx">報酬はその場で入り、本へ戻る必要はありません。受けられるのは、一度に1つです。</div></div></div>
<h2 id="lv" data-a="自主訓練のレベル別・レベル上げの自主訓練・乱獲の自主訓練">レベルから選ぶ</h2>
<p>目安のレベルの低い方で分け、経験値の多い順に並べています。数字は「エリア・ページ（目安のレベル）経験値」です。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">レベル</div><div class="c-fx">エリアとページ</div></div>${byLv.map(([s, e, l]) => `<div class="r"><div class="c-n"><b>${e >= 150 ? `${s}〜` : `${s}〜${e}`}</b><small>${l.length}ページ</small></div><div class="c-fx">${l.map(p => `<span style="white-space:nowrap"><a href="#z${p.z}">${esc(zja(p.z))}</a> ${p.i + 1}<small>（${p.lo}${p.hi !== p.lo ? `〜${p.hi}` : ''}）${n(p.xp)}</small></span>`).join('　')}</div></div>`).join('')}</div>
<h2 id="fov" data-a="フィールド・オブ・ヴァラー・FoV・フィールドマニュアル・Field Manual">屋外の本（${BOOK[0]}）</h2>
<p>${a('contents.html#fov', KIND[0])}の訓練です。</p>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="tr0" placeholder="エリア・敵の名前で絞る（例：クフィム・巨人族）"></div>
<div class="tbl simple2" id="tr0"><div class="r h"><div class="c-n">ページ</div><div class="c-fx">倒す相手　／　経験値</div></div>${zlist(0)}</div>
<h2 id="gov" data-a="グラウンド・オブ・ヴァラー・GoV・グラウンドトーム・Grounds Tome">ダンジョンの本（${BOOK[1]}）</h2>
<p>${a('contents.html#gov', KIND[1])}の訓練です。</p>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="tr1" placeholder="エリア・敵の名前で絞る（例：グスゲン・コウモリ族）"></div>
<div class="tbl simple2" id="tr1"><div class="r h"><div class="c-n">ページ</div><div class="c-fx">倒す相手　／　経験値</div></div>${zlist(1)}</div>
<p class="same">${a('level.html', 'レベルから敵とエリアを探す')}${a('exp.html', 'レベル上げと経験値')}${a('mob/index.html', 'モンスターの系統（弱点・技）')}${a('trust.html', 'フェイス')}</p>
<p class="note">有志が公開しているゲームのデータ（GPL-3.0）と「FF11用語辞典」の自主訓練の記事を、全ページで突き合わせました。倒す数は3ページを除いて一致しています。経験値が違う${diff}ページは、両方の値を書いています（後のバージョンアップで変わった可能性があります）。本の場所と決まりは「FF11用語辞典」を参考にしました。敵の名前はゲームの中と同じ英語の表記です。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], zones: A.length, count: all.length, tile: tile(`${BASE}${rel}`, '自主訓練の一覧（レベル別の対象と経験値）', all.length, '練', 'ex hot') };
}
