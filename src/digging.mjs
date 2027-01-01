// チョコボの穴掘り → dig.html と、地図のページの「チョコボの穴掘りで掘れる物」（2026-12-17 クロド。名前で探すで0件だった「チョコボ掘り」の行き先）
// 掘れる物は src/digging.json（作り直しは tools/digging/make.mjs。毎日の自動作成では取り直さない）。決まりはFF11用語辞典の「チョコボの穴掘り」「羽術スキル」。出やすさは載せない。
import fs from 'node:fs';
import path from 'node:path';

const GROUPS = ['オリジナル', 'ジラート', 'プロマシア', 'アトルガン', 'アルタナ', 'アドゥリン'];
const SKILL = [['0〜9', 16, 60], ['10〜19', 11, 55], ['20〜29', 6, 50], ['30〜39', 0, 45], ['40〜49', 0, 40], ['50〜59', 0, 35], ['60〜69', 0, 30], ['70〜79', 0, 25], ['80〜89', 0, 20], ['90〜99', 0, 15], ['100', 0, 10]];
// 夕方〜夜間（17:00〜5:59）に掘れる宝石：[曜日, ランク0・1・2・3・4以上]
const GEMS = [['火', 'サードニクス', '炎の石印', 'ガーネット', 'サンストーン', '炎の精霊石'], ['土', 'アンバー', '土の石印', 'スフェーン', 'クリソベリル', '土の精霊石'], ['水', 'ラピスラズリ', '水の石印', 'ターコイズ', 'アクアマリン', '水の精霊石'], ['風', 'トルマリン', '風の石印', 'ペリドット', 'ジェダイド', '風の精霊石'],
  ['氷', 'クリアトパーズ', '氷の石印', 'ゴシェナイト', 'ジルコン', '氷の精霊石'], ['雷', 'アメジスト', '雷の石印', 'アメトリン', 'フローライト', '雷の精霊石'], ['光', 'ライトオパール', '光の石印', 'ライトオパール', 'ムーンストーン', '光の精霊石'], ['闇', 'オニキス', '闇の石印', 'オニキス', 'ペイナイト', '闇の精霊石']];

export const loadDig = ROOT => { const f = path.join(ROOT, 'src', 'digging.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { zones: [], sets: {} }; };
const linker = (hasPage, esc, BASE) => ([n, id, note]) => (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(n)}</a>` : esc(n)) + (note ? `<small>（${esc(note)}）</small>` : '');

// 地図のページの欄
export function digOfZone(dig, z, { esc, BASE, hasPage }) {
  const x = dig.zones.find(y => y.z === z); if (!x) return '';
  const a = linker(hasPage, esc, BASE), l = [...x.items, ...x.night.map(([n, id]) => [n, id, n === '氷の石印' ? '昼間' : '夜間'])];
  return `<h3>チョコボの穴掘りで掘れる物 <span class="cnt">${l.length}件</span></h3><ul class="chips">${l.map(y => `<li>${a(y)}</li>`).join('')}</ul><p class="note">マイチョコボの「掬い掘り」は${esc(x.burrow)}、「突っつき掘り」は${esc(x.bore)}の品も掘れます。組の中身と決まりは <a href="${BASE}dig.html#z${z}">チョコボの穴掘り</a> へ。</p>`;
}

// 品のページの「チョコボ掘りで掘れる」（2026-12-26・Addness 62ef583c。一覧と地図のページにはあるのに、品のページに掘れる場所が無かった約200品）
// 出す中身は dig.html と同じ：エリアの表・夜間だけ・掬い掘り／突っつき掘りの組・曜日と点で決まる宝石。zn(エリア番号, 名前)：地図のページへのリンクを作る
export function digUse({ ROOT, items, esc, BASE, zn }) {
  const dig = loadDig(ROOT), OF = new Map(), byJa = new Map(); for (const [id, x] of items) if (!byJa.has(x.ja)) byJa.set(x.ja, id);
  const at = id => { if (!OF.has(id)) OF.set(id, { zones: [], burrow: [], bore: [], gems: [] }); return OF.get(id); };
  for (const x of dig.zones) {
    for (const [, id, note] of x.items) at(id).zones.push([x.z, x.n, note]);
    for (const [n, id] of x.night) at(id).zones.push([x.z, x.n, n === '氷の石印' ? '昼間だけ' : '夜間だけ']);
    for (const k of ['burrow', 'bore']) for (const id of new Set((dig.sets[x[k]] || []).map(y => y[1]))) at(id)[k].push([x.z, x.n]);
  }
  const gemZ = dig.zones.filter(x => x.gem > 0).map(x => [x.z, x.n]);
  if (gemZ.length) for (const [d, ...l] of GEMS) l.forEach((n, i) => { const id = byJa.get(n); if (id) at(id).gems.push([d, i]); });
  const list = (l, n) => l.slice(0, n).map(([z, t]) => zn(z, t)).join('・') + (l.length > n ? ` ほか${l.length - n}か所` : '');
  return { has: id => OF.has(id), size: OF.size, html: id => {
    const o = OF.get(id); if (!o) return '';
    const by = new Map(); for (const [z, n, t] of o.zones) { if (!by.has(z)) by.set(z, [n, []]); if (t) by.get(z)[1].push(t); }
    const all = new Set([...by.keys(), ...[...o.burrow, ...o.bore, ...(o.gems.length ? gemZ : [])].map(x => x[0])]), d = [...by];
    const li = d.slice(0, 20).map(([z, [n, t]]) => `<li><span class="zn">${zn(z, n)}</span>${t.length ? ` <span class="nl">（${esc([...new Set(t)].join('・'))}）</span>` : ''}</li>`);
    if (d.length > 20) li.push(`<li class="nl">ほか${d.length - 20}か所</li>`);
    if (o.gems.length) { const t = [...new Set(o.gems.map(g => g[0]))].map(w => `${w}曜日・${o.gems.filter(g => g[0] === w).map(g => `${g[1]}点${g[1] === 4 ? '以上' : ''}`).join('か')}`).join('／'); li.push(`<li><b>宝石として</b> <span class="nl">（ヴァナ・ディール時間の17:00〜5:59。${t}。点は<a href="${BASE}dig.html#gems">月齢と天候で決まる</a>）</span>：${list(gemZ, 40)}</li>`); }
    for (const [k, t] of [['burrow', '掬い掘り'], ['bore', '突っつき掘り']]) if (o[k].length) li.push(`<li><b>${t}</b> <span class="nl">（覚えたマイチョコボだけ）</span>：${list(o[k], 40)}</li>`);
    return `<h3>チョコボ掘りで掘れる <span class="cnt">${all.size}か所</span></h3><ul class="acq">${li.join('')}</ul><p class="note">決まりと、ほかの掘れる物は <a href="${BASE}dig.html">チョコボの穴掘り</a>。出やすさは載せていません。</p>`;
  } };
}

export function writeDig(ctx) {
  const { ROOT, items, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT } = ctx;
  const dig = loadDig(ROOT); if (!dig.zones.length) return { urls: [], count: 0 };
  const rel = 'dig.html', has = p => fs.existsSync(path.join(SITE, p)), hasPage = id => has(`item/${id}.html`);
  const a = linker(hasPage, esc, BASE), list = l => l.map(a).join('、');
  const byJa = new Map(); for (const [id, x] of items) if (!byJa.has(x.ja)) byJa.set(x.ja, id);
  const gem = n => { const id = byJa.get(n); if (!id) throw new Error('穴掘りの宝石が items に無い：' + n); return a([n, id]); };
  const tbl = (h1, h2, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${rows.map(([x, b, id]) => `<div class="r"${id ? ` id="${id}"` : ''}><div class="c-n">${x}</div><div class="c-fx">${b}</div></div>`).join('')}</div>`;
  const zone = x => [has(`maps/${x.z}.html`) ? `<a href="${BASE}maps/${x.z}.html">${esc(x.n)}</a>` : esc(x.n),
    `${list(x.items)}${x.night.length ? `<br><small>${x.night[0][0] === '氷の石印' ? '昼間だけ' : '夜間だけ'}：</small>${list(x.night)}` : ''}<br><small>掬い掘り：${esc(x.burrow)}　突っつき掘り：${esc(x.bore)}${[[x.crystal, x.crystal === 2 ? '強い天候の時に属性の塊' : '天候の時にクリスタル'], [x.ore, '属性鉱石'], [x.gem, '宝石']].filter(([v]) => v > 0).map(([, t]) => `　${t}`).join('')}</small>`, `z${x.z}`];
  const gs = GROUPS.map(g => [g, dig.zones.filter(x => x.g === g)]).filter(([, l]) => l.length);
  const html = head(`チョコボの穴掘り（チョコボ掘り）で掘れる物｜${SITE_SHORT}`, `FF11のチョコボの穴掘りで掘れるアイテムを、${dig.zones.length}エリアごとに一覧で。羽術スキルと待ち時間の表、掬い掘り・突っつき掘りで掘れる品の組、曜日と月齢で変わる宝石も。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › チョコボの穴掘り</p><h1>チョコボの穴掘り（チョコボ掘り）</h1>
<p class="lead">チョコボに乗って <code>/dig</code> を使うと、ギサールの野菜1つで地面を掘れます。掘れる物を${dig.zones.length}エリアごとにまとめました。自分で育てた「マイチョコボ」だと、掘れる物や回数が増えます。育て方は <a href="${BASE}chocobo.html">チョコボ育成</a> へ。チョコボに乗るには、先に<a href="${BASE}travel.html#chocobo">チョコボ乗り免許証</a>が要ります。</p>
<p class="same"><a href="#rule">決まり</a><a href="#skill">羽術スキルと待ち時間</a><a href="#zones">エリアごとの掘れる物</a><a href="#ability">掬い掘り・突っつき掘り</a><a href="#gems">宝石</a></p>
<h2 id="rule" data-a="チョコボ掘り・チョコボの穴掘り・穴掘り・ディグ・掘り師・ギサールの野菜">穴掘りの決まり</h2>
<ul><li>1回掘るごとにギサールの野菜を1つ使います。</li><li>同じ場所では続けて掘れません。1回ごとに少し動いてから掘ります。</li><li>掘り出せるのは、地球時間の1日に100個までが基本です。日本時間の0時に戻ります。マイチョコボの持久力（END）を上げると、最大200個まで増えます。</li><li>過去の世界のエリアは、借りたチョコボでは掘れません。マイチョコボが要ります。</li><li>過去の世界で獣人血盟軍の資源を掘り当てると、連合軍戦績が入り、叙勲の審査の評価も上がります（過去の三国のどれかの連合軍に入っている人だけ）。アドゥリンのエリアでは、代わりに同盟戦績が直接入ります。</li><li>「希少なアイテムを狙って掘る効果」のある装備（${[['デストリアスーツ'], ['デニムズボン+1']].map(([n]) => (byJa.has(n) ? a([n, byJa.get(n)]) : n)).join('・')}）を着ると、コインやヘヴィメタルなどの珍しい品が出やすくなり、そのほかは出にくくなります。</li><li>マイチョコボの判断力（DSC）が高いと野菜を使わないことがあり、感受性（RCP）が高いと珍しい品が出やすくなります。</li></ul>
<h2 id="skill" data-a="羽術スキル・ばじゅつ・Dig wait・Area wait・チョコボーイ">羽術スキルと待ち時間</h2>
<p>穴掘りを続けると上がるスキルです。三国のチョコボ厩舎にいるチョコボーイに話すと、今の数字を教えてくれます（南サンドリア I-11 の Arvilauge、バストゥーク鉱山区 I-9 の Gonija、ウィンダス森の区 K-12 の Kiria-Romaria）。2026年3月から、上がった時にログにも数字が出ます。上がるほど、次に掘れるまでと、エリアに入ってから掘れるまでの時間が短くなります。</p>
${tbl('羽術スキル', '待ち時間', SKILL.map(([s, w, ar]) => [s, `次に掘れるまで ${w ? w + '秒' : '待ちなし'}<br><small>エリアに入ってから ${ar}秒</small>`]))}
<h2 id="zones" data-a="チョコボ掘りのエリア・掘れるアイテム・属性鉱石・ヘヴィメタル">エリアごとの掘れる物</h2>
<p>クリスタルは、そのエリアに属性の天候が出ている時に掘れます。属性鉱石は、エリアに何かの天候が出ていて月齢が三日月の時に、その曜日の属性の物が掘れるとされています。<a href="${BASE}time.html">今の曜日と月齢</a>も見てください。</p>
${gs.map(([g, l], i) => `<h3 id="g${i + 1}">${g}のエリア <span class="cnt">${l.length}</span></h3>${tbl('エリア', '掘れる物', l.map(zone))}`).join('\n')}
<h2 id="ability" data-a="掬い掘り・突っつき掘り・宝の嗅覚・マイチョコボの穴掘り">掬い掘り・突っつき掘りで掘れる組</h2>
<p>マイチョコボがこのアビリティを覚えていると、普通の掘りとは別に判定され、1回で最大3個出ます。掘れる組はエリアで決まっています（上の表の小さい字）。クリスタル系は、強い天候の時にその属性の塊も出ます。</p>
${tbl('組', '掘れる物', Object.entries(dig.sets).map(([k, l]) => [esc(k), list(l)]))}
<h2 id="gems" data-a="石印・精霊石・宝石掘り">宝石（曜日と月齢で変わる）</h2>
<p>ヴァナ・ディール時間の17:00〜5:59に、曜日と同じ属性の宝石が掘れることがあります。月齢と天候の点を足した数で、掘れる物が決まります。</p>
${tbl('曜日', '合計の点と掘れる物', GEMS.map(([d, ...l]) => [`${d}曜日`, l.map((n, i) => `<small>${i}点${i === 4 ? '以上' : ''}</small> ${gem(n)}`).join('　')]))}
${tbl('足す点', '', [['月齢', '新月・三日月・七日月・二十日余月・二十六夜 +1<br>上弦の月・十日夜・十三夜・十六夜・居待月・下弦の月 +2<br>満月 +3'], ['天候', '曜日と同じ属性の弱い天候 +1、強い天候 +2<br>曜日と打ち消し合う属性の天候 −1']])}
<p class="note">掘れる物・組・待ち時間・宝石の決まりは「FF11用語辞典」の チョコボの穴掘り・エリアデータ・羽術スキル の記事を参考にしています。多くはプレイヤーの報告を集めた物で、公式の一覧ではありません。宝石と属性鉱石の条件は、検証の途中とされています。「(仮称)」の組の名前は、正式な名前ではありません。</p>
</main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: dig.zones.length };
}
