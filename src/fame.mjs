// 名声のページ → fame.html（2026-12-19 クロド。「名声」で検索した時の行き先がクエストの一覧しか無かったため）
// 仕組み・ランク・必要な点数・確認NPCは FF11用語辞典の「名声」2683 と「名声ランク」42。点数は公式の発表ではなく、プレイヤーが調べた値。
// 「名声が要るクエスト」「くり返せるクエスト」は、このサイトのクエストのデータから毎回組み立てる（地域の分からない物・アビセアは入れない）。
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
// [ランク, 必要な点数（2014年2月の緩和の後）, 確認NPCのせりふの要点]
const RANK = [[1, '最初から', '聞いたことはない'], [2, '5.0', '聞いたことがあるような'], [3, '12.5', '聞いた覚えがある'], [4, '22.5', 'そこそこ知られる'], [5, '32.5', 'かなり知られる'], [6, '42.5', 'ほとんど知っている'], [7, '48.8', 'ほぼ全員が知っている'], [8, '55.0', '知らぬ者はいない'], [9, '61.3', '英雄']];
// [地域, ランクの決まり方, 上げ方, 確認NPC [[エリア, 座標, NPC]]]
const AREA = [
  ['サンドリア', 'サンドリアの名声だけで決まる', 'サンドリア・セルビナ・ラバオ・ジュノのクエスト', [['南サンドリア', 'K-6', 'Namonutice']]],
  ['バストゥーク', 'バストゥークの名声だけで決まる', 'バストゥーク・セルビナ・ラバオ・ジュノのクエスト', [['バストゥーク港', 'E-6', 'Flaco']]],
  ['ウィンダス・マウラ・カザム', 'ウィンダスの名声で決まる（3つとも共通）', 'ウィンダス・マウラ・カザム・ジュノのクエスト', [['ウィンダス水の区', '北側 F-10', 'Zabirego-Hajigo'], ['カザム', 'I-11', 'Ney Hiparujah']]],
  ['ジュノ', '3国の名声の合計 ÷ 2', '3国とジュノのクエスト（ジュノのクエストは3国の名声を上げる）', [['ジュノ下層', 'H-8', 'Mendi']]],
  ['セルビナ・ラバオ', 'サンドリアとバストゥークの名声の合計 × 2/3', 'サンドリア・バストゥーク・セルビナ・ラバオのクエスト', [['ラバオ', 'G-9', 'Waylea']]],
  ['ノーグ・天晶堂', 'ほかの地域とは別', 'ノーグと天晶堂に関わるクエスト', [['ノーグ', 'H-8', 'Vaultimand']]],
  ['アドゥリン', 'ほかの地域とは別（ワークスコールなどで決まる名声も別にあり、そちらはNPCに聞けない）', 'アドゥリンのクエスト', [['東アドゥリン', 'G-8', 'Iyvah Halohm']]],
];
// [エリア, 座標, NPC, クエストを全部受けるのに要るランク]
const ABY = [['アビセア-ラテーヌ', 'E-3', 'Namonutice', 6], ['アビセア-コンシュタット', 'I-13', 'Flaco', 6], ['アビセア-タロンギ', 'H-12', 'Zabirego-Hajigo', 5], ['アビセア-アットワ', 'G-10', 'Mendi', 3], ['アビセア-ミザレオ', 'K-7', 'Izabele', 3], ['アビセア-ブンカール', 'F-4', 'Gulemont', 4], ['アビセア-アルテパ', 'K-5', 'Honoi-Gomoi', 6], ['アビセア-ウルガラン', 'G-11', 'Magriffon', 5], ['アビセア-グロウベルグ', 'D-14', 'Parnika', 3]];
// 名声上げによく使われる、くり返せるクエスト [地域, [[クエスト名, 1回の点数]]]
const REP = [
  ['サンドリア', [['闇への抵抗', '1点'], ['商人のお願い', '1点'], ['火打石の調達', '1点'], ['トラの牙', '1.6点']]],
  ['バストゥーク', [['釣りとバケツの関係', '1点'], ['ツェールン鉱山の大掃除', '1点'], ['エルヴァーンの彫金師', '1点'], ['黒の技', '1.6点'], ['憎悪', '1.6点']]],
  ['サンドリアとバストゥークの両方', [['品質管理', 'ラテーヌキャベツ5個で0.4点・ミリオンコーン3個で0.6点・ボヤーダ苔1個で0.8点']]],
  ['ウィンダス', [['マンドラゴラの軌跡', '渡す品で変わる（コルネットは1点）'], ['双子石の絆', '1.6点']]],
  ['ノーグ・天晶堂', [['買い取りなら天晶堂', '3点'], ['仲良くしたい？', '初回3点・2回目から1.5点'], ['ブルゲール商会の密輸', '2点']]],
];
const GROUP = ['サンドリア', 'バストゥーク', 'ウィンダス・マウラ・カザム', 'ジュノ', 'セルビナ・ラバオ', 'ノーグ・天晶堂', 'アドゥリン'];
const PRE = [[/san d'oria/i, 0], [/bastok/i, 1], [/windurst|kazham|mhaura/i, 2], [/jeuno/i, 3], [/selbina|rabao/i, 4], [/norg|tenshodo/i, 5], [/adoulin/i, 6]];
const KEYG = { sandoria: 0, bastok: 1, windurst: 2, jeuno: 3, adoulin: 6 };
// 条件の文から［地域, ランク］。分からない物は null
export function fameOf(areaKey, q) {
  const m = /(?:([A-Za-z'\/ ]+?)\s+)?Fame\s*:?\s*(?:Rank|Level|≥|\{)?\s*(\d)(?!\d|\.)\s*(\?|\([^)]*\))?/i.exec(q.req || '');
  if (!m || areaKey === 'abyssea' || /Fame[^,]*\?|home nation|abyssea/i.test(m[0])) return null;
  const by = t => { const p = PRE.find(([re]) => re.test(t || '')); return p ? p[1] : null; };
  const g = by(m[1]) ?? by(m[3]) ?? KEYG[areaKey] ?? by(q.zone);
  return g == null ? null : [g, +m[2]];
}
export function writeFame({ SITE, DATA, quests, head, foot, esc, BASE, ORIGIN, SITE_SHORT }) {
  const rel = 'fame.html';
  const zones = readLua(path.join(DATA, 'zones.lua')), miss = [];
  const zId = n => { const z = [...zones.values()].find(z => z.ja === n && fs.existsSync(path.join(SITE, 'maps', z.id + '.html'))); if (!z) miss.push(n); return z?.id; };
  const zone = n => { const z = zId(n); return z == null ? esc(n) : `<a style="white-space:nowrap" href="${BASE}maps/${z}.html">${esc(n)}</a>`; };
  const npc = l => l.map(([z, g, n]) => `${zone(z)} <span class="grid">${esc(g)}</span> ${esc(n)}`).join('<br>');
  const row = (l, b, id) => `<div class="r"${id ? ` id="${id}"` : ''}><div class="c-n">${l}</div><div class="c-fx">${b}</div></div>`;
  const tbl = (a, b, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${a}</div><div class="c-fx">${b}</div></div>${rows.join('')}</div>`;
  const all = quests.flatMap(a => a.list.map(q => [a.key, q]));
  const qa = (k, q) => `<a style="white-space:nowrap" href="${BASE}quest/${k}.html#r-${encodeURIComponent(k + ':' + q.en)}">${esc(q.ja || q.en)}</a>`;
  const qByJa = n => { const h = all.find(([, q]) => q.ja === n); if (!h) { miss.push(n); return esc(n); } return qa(...h); };
  // 名声が要るクエスト：地域 → ランク → クエスト（ランク2以上）。行の id「need地域-ランク」は検索（find.js の fameTo）の飛び先
  const need = GROUP.map(() => new Map()); let n = 0;
  for (const [k, q] of all) { const f = fameOf(k, q); if (!f || f[1] < 2) continue; const m = need[f[0]]; if (!m.has(f[1])) m.set(f[1], []); m.get(f[1]).push(qa(k, q)); n++; }
  const title = `名声の上げ方と名声ランク｜確認NPC・必要な点数・くり返せるクエスト｜${SITE_SHORT}`;
  const html = head(title, `FF11の名声の一覧。9つの名声ランクに必要な点数、地域ごとの確認NPCの場所、名声上げに使われるくり返せるクエスト、名声が要るクエスト${n}件を地域とランクの順にまとめました。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 名声</p><h1>名声の上げ方と名声ランク</h1>
<p class="lead">名声は、その国や地域でどれだけ知られているかを表す値です。クエストをクリアすると上がり、高くなると受けられるクエストが増えます。お店の売値・買値が変わる所もあります。プロマシア・アトルガン・アルタナのエリア（タブナジア地下壕、アトルガン白門、過去の世界など）には名声がありません。</p>
<h2 id="rank" data-a="名声度・名声値・名声レベル・評判">名声ランクと必要な点数</h2>
<p>名声は9つのランクに分かれます。点数は、ランク1から受けられる くり返しクエスト（「闇への抵抗」など）の1回分を1点とした数え方です。最初から、始めた国に7点、その国の種族の国に3点が入っています（ウィンダスで始めたタルタルは、ウィンダスが10点）。</p>
${tbl('ランク', '必要な点数　／　確認NPCのせりふの目安', RANK.map(([r, p, s]) => row(`ランク${r}`, `<b>${p}${/^\d/.test(p) ? '点' : ''}</b>　<small>${esc(s)}</small>`)))}
<h2 id="area" data-a="名声確認・名声NPC・名声を調べる・ノーグの名声・ラバオの名声・セルビナの名声・カザムの名声・マウラの名声">地域ごとの決まり方と確認NPC</h2>
<p>今のランクは、確認NPCに話しかけると、せりふで分かります。セルビナとマウラには確認NPCがいないので、共通の地域（ラバオ、ウィンダスかカザム）で聞きます。</p>
${tbl('地域', '決まり方・上げ方・確認NPC', AREA.map(([a, how, up, l]) => row(esc(a), `${esc(how)}<br><small>上がるクエスト：${esc(up)}</small><br>${npc(l)}`)))}
<h2 id="raise" data-a="名声上げ・名声の上げ方・名声稼ぎ">名声上げに使われる くり返しクエスト</h2>
<p>同じクエストをくり返して上げる時によく使われる物です。受ける場所・渡す物は、クエストの名前を押すと出ます。モグハウスの出口を増やすクエスト、限界突破、フェローシップのクエストは、名声が上がらないか、ほとんど上がりません。ジュノの「かばん拡張クエスト」（${qByJa('ゴブリンのかばん1')}から${qByJa('ゴウツバクリのかばん')}まで）を全部終えると、3国に27.5点ずつ入ります。</p>
${tbl('上がる名声', 'クエスト（1回の点数）', REP.map(([a, l]) => row(esc(a), l.map(([q, p]) => `${qByJa(q)} <small>${esc(p)}</small>`).join('<br>'))))}
<h2 id="abyssea" data-a="アビセアの名声">アビセアの名声</h2>
<p>アビセアはエリアごとに別の名声があり、ランクは6までです。</p>
${tbl('エリア', '確認NPC　／　クエストを全部受けるのに要るランク', ABY.map(([z, g, p, r]) => row(zone(z), `<span class="grid">${g}</span> ${esc(p)}　<small>ランク${r}</small>`)))}
<h2 id="need" data-a="名声が必要なクエスト・必要名声">名声が要るクエスト <span class="cnt">${n}件</span></h2>
<p>名声ランク2以上が要るクエストを、地域とランクの順に並べました。アビセアのクエストは<a href="${BASE}quest/abyssea.html">アビセアの一覧</a>で見られます。</p>
${GROUP.map((g, i) => need[i].size ? `<h3 id="need${i}">${esc(g)}</h3>${tbl('ランク', 'クエスト', [...need[i]].sort((a, b) => a[0] - b[0]).map(([r, l]) => row(`ランク${r}<br><small>${l.length}件</small>`, l.join('　'), `need${i}-${r}`)))}` : '').join('\n')}
<p class="same"><a href="${BASE}quest/index.html">クエストの一覧（チェックリスト）</a></p>
<p class="note">名声の仕組み・確認NPC・点数は「FF11用語辞典」の 名声・名声ランク・品質管理・かばん拡張クエスト を参考にしています。点数は公式の発表ではなく、プレイヤーが調べた値です（2014年2月に、ランクに必要な点数が4分の1に下がった後の数字）。「名声が要るクエスト」は、このサイトのクエストの一覧の条件から拾っています。条件に「？」が付いている物や、どの地域の名声か分からない物は入れていません。公式では確かめていません。</p>
</main>` + foot;
  if (miss.length) console.log('名声：見つからない名前', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: n };
}
