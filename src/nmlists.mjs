// NM・部屋から引く一覧3つ（2026-12-25・Addness fc1958b6）：ウォンテッド wanted.html／ギアスフェット geas.html／上位バトルフィールド hightier.html
// 元：src/wanted.json・src/geas.json（tools/nmlist/make.mjs）、src/hightier.json（tools/nmlist/hightier.mjs）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
const J = (R, f) => JSON.parse(fs.readFileSync(path.join(R, 'src', f), 'utf8'));
export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function writeNmLists({ SITE, DATA, ROOT, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const Zs = [...readLua(path.join(DATA, 'zones.lua')).values()], KI = readLua(path.join(DATA, 'key_items.lua')), mapZ = new Set(J(ROOT, 'maps.json').map(x => x[1])), miss = [];
  const zone = n => { const l = Zs.filter(z => z.ja === n), z = l.find(z => mapZ.has(z.id)); if (!l.length) miss.push(n); return z ? `<a href="${BASE}maps/${z.id}.html">${esc(n)}</a>` : esc(n); };
  const il = id => { const it = items.get(id); if (!it || !it.ja) { miss.push('品' + id); return ''; } return hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja); };
  const wear = id => { const it = items.get(id); return !!(it && (it.category === 'Weapon' || it.category === 'Armor')); }, IL = l => l.map(x => (typeof x === 'number' ? il(x) : esc(x))).filter(Boolean).join('・');
  const kiPage = {}; for (const f of fs.readdirSync(path.join(SITE, 'ki'))) for (const m of fs.readFileSync(path.join(SITE, 'ki', f), 'utf8').matchAll(/data-id="(\d+)"/g)) kiPage[m[1]] = f;
  const kl = id => { const n = (KI.get(id) || {}).ja || ''; if (!n) miss.push('だいじなもの' + id); return kiPage[id] ? `<a href="${BASE}ki/${kiPage[id]}#r-${id}">${esc(n)}</a>` : esc(n); };
  const kn = n => { const k = [...KI.values()].find(k => k.ja === n); return k ? kl(k.id) : (miss.push(n), esc(n)); };
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, n = x => x.toLocaleString('en-US'), line = (k, v) => (v ? `<div><small>${k}</small> ${v}</div>` : ''), qa = (q, v) => `<div class="r"><div class="c-n">${q}</div><div class="c-fx">${v}</div></div>`;
  const tbl = (h1, h2, body, id = '') => `<div class="tbl simple2"${id ? ` id="${id}"` : ''}><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${body}</div>`;
  const band = (id, t, c) => `<div class="band" id="${id}" data-band="${esc(t)}">${esc(t)} <span>${c}件</span></div>`, filt = (id, ex) => `<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="${id}" placeholder="${ex}"></div>`;
  const pos = l => { const g = new Map(); for (const [m, p] of l) { if (!g.has(m)) g.set(m, []); g.get(m).push(p); } return [...g].map(([m, p]) => (m ? `地図${m}枚目の ` : '') + p.join('・')).join('、'); };
  const src = '名前・場所・数値・戦利品は「FF11用語辞典」の記事が元です。敵の名前はゲームの中と同じ英語の表記です。公式では確かめていません。', out = [], urls = [];
  const page = (rel, title, desc, h1, cnt, body, label, ic) => { fs.writeFileSync(path.join(SITE, rel), head(`${title}｜${SITE_SHORT}`, desc, `${ORIGIN}/${rel}`) + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ${h1}</p><h1>${h1} <span class="cnt">${cnt}</span></h1>\n${body}\n</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot); urls.push(`${ORIGIN}/${rel}`); out.push(tile(`${BASE}${rel}`, label, parseInt(cnt, 10), ic, 'ex')); };

  // ウォンテッド
  const W = J(ROOT, 'wanted.json'), cls = [...new Set(W.map(r => r.cl))].sort((x, y) => x - y), need = c => (c < 99 ? [3, 1000] : c < 119 ? [30, 5000] : [50, 10000]); // src/nmuse.mjs の need と同じ
  const wrow = r => `<div class="r" id="w-${slug(r.en)}"><div class="c-n"><b>${esc(r.en)}</b><small>${esc(r.fam)}</small></div><div class="c-fx">${line('場所', `${zone(r.zone)}（${pos(r.pos)}）`)}${line('ワープ先', r.warp ? pos([r.warp]) : '')}${line('装備', r.gear.map((g, i) => il(g) + (r.up[i] ? `（<a href="${BASE}item/${r.up[i]}.html">${/改$/.test(items.get(r.up[i]).ja) ? '改' : '+1'}</a>）` : '')).join('・'))}${line('強化の素材', IL(r.mat))}${line('届く箱', il(r.box))}</div></div>`;
  page('wanted.html', 'ウォンテッドNMの一覧｜場所・レベル・装備・強化の素材', `FF11の「ユニティ：ウォンテッド」のNM${W.length}体の一覧。コンテンツレベルごとに、呼び出す場所、ワープ先、手に入る装備、「+1」にする強化の素材をまとめました。要るユニティポイントと経験値も。`, 'ウォンテッドNMの一覧', `${W.length}体`,
    `<p class="lead">エミネンス・レコードの「ユニティ：ウォンテッド」で呼び出すNMです。どこへ行けば、どの装備と強化の素材が手に入るかを、弱い順に並べました。</p>
<nav class="bands secnav">${cls.map(c => `<a href="#c${c}">CL${c}<span>${W.filter(r => r.cl === c).length}</span></a>`).join('')}</nav>
<h2 id="cost" data-a="ウォンテッドのポイント・ユニティポイント・ウォンテッドの報酬・ウォンテッドの経験値">レベルごとのポイントと報酬</h2>
<p>CLはコンテンツレベル（強さの目安）です。「+1」の列は、1つ強化するのに要る素材の数とユニティポイントです。</p>
<div class="tw"><table class="grid"><tr><th>CL</th><th>受ける時のポイント</th><th>エミネンス</th><th>経験値</th><th>キャパシティ</th><th>「+1」にする</th></tr>${cls.map(c => { const r = W.find(r => r.cl === c), u = need(c); return `<tr><th>${c}</th><td>${n(r.cost)}</td><td>${n(r.spk)}</td><td>${n(r.exp)}</td><td>${r.cap ? n(r.cap) : 'なし'}</td><td>素材${u[0]}個と${n(u[1])}</td></tr>`; }).join('')}</table></div>
<h2 id="rule" data-a="ウォンテッドのやり方・ウォンテッドのワープ・Ethereal Junction">決まり</h2>
${tbl('知りたい事', '答え', qa('始め方', '<a href="#join">ユニティに入り</a>、エミネンス・レコードで「ユニティ：ウォンテッド」の目標を受けます。その場所の“Ethereal Junction”を調べると、NMが出ます。') + qa('人数と時間', '1人から18人まで、15分以内です。フェイスを呼べます。7人以上のパーティでは、敵のHPが増えます。') + qa('ワープ', 'ユニティ・コンコードの案内人に100ポイントを払うと、NMのいるエリアへ飛べます。行ったことの無いエリアでも、だいたい飛べます。ボストーニュ監獄は、1度行った人だけです。エルシモ島（ユタンガ大森林など）は、カザム行き飛空艇パスか、星唄ミッションの進み具合が要ります。アトルガンやプロマシアなどのエリアには、だいじなものやミッションの条件があります。') + qa('報酬', '目標を受けた人のカバンに、箱が届きます。中身は、装備・強化の素材・合成の素材・ギルのどれかです。') + qa('ポイントを払わない人', '一緒に戦えて、経験値はもらえます。箱は届きません。') + qa('CL145の相手', 'Tumult Curator は、Thu\'ban・Sarama・Shedu の3体の目標を済ませると出ます。'))}
<h2 id="join" data-a="ユニティの入り方・ユニティ入り方・ユニティ変更・ユニティ変え方・ユニティの変え方・ユニティ移籍・ユニティ所属・ユニティ加入・ユニティ・コンコード・ユニティコンコード・ユニティ一覧・繋がりの軌跡・Urbiolaine・Igsli・Teldro-Kesdrodo・Yonolala・Nunaarl Bthtrogg">ユニティの入り方と変え方</h2>
${tbl('知りたい事', '答え', qa('入り方', `${a('roe-goals.html', 'エミネンス・レコード')}の目標「繋がりの軌跡」を受けて、下の案内人に話しかけます。そこで、入るユニティを1つ選びます。この目標は、エミネンス・レコードの目標を10個以上終えてから、三国かアドゥリンの街のエリアへ移ると一覧に出ます（公式の2014年11月の告知）。`) + qa('案内人の場所', [[230, '南サンドリア', 'G-10・Urbiolaine'], [235, 'バストゥーク商業区', 'E-11・Igsli'], [241, 'ウィンダス森の区', 'J-10・Teldro-Kesdrodo と Yonolala'], [256, '西アドゥリン', 'H-11・Nunaarl Bthtrogg']].map(([z, t, p]) => `${a(`maps/${z}.html`, t)}（${p}）`).join('<br>') + '<br>エミネンス・レコードの案内人の、すぐそばにいます。') + qa('選べるユニティ', '11あります。ピエージェ、アヤメ、インビンシブルシールド、アプルル、マート、アルド、ジャコ・ワーコンダロ、ナジャ・サラヒム、フラヴィリア、ヨランオラン、シルヴィ。') + qa('変え方', `入った後で${a('daily.html', 'コンクェストの集計')}（月曜0時）をまたぐと、同じ案内人の所で別のユニティに移れます。`) + qa('移る時のポイント', 'ユニティポイントを100〜5,000払います。今のユニティと移る先の順位で決まり、順位が下のユニティへ移る時は100、11位から1位へ移る時が5,000です。') + qa('やめる', 'どのユニティにも入っていない状態には戻せません。'))}
<h2 id="point" data-a="ユニティポイントの貯め方・ユニティポイント稼ぎ・ユニティポイントの稼ぎ方・ユニティポイント貯め方・ユニティの順位・ユニティランキング">ユニティポイントの貯め方</h2>
${tbl('知りたい事', '答え', qa('ユニティ専用の目標', 'エミネンス・レコードの「ユニティ」の目標を達成します。どのユニティでも出る目標は1つ100〜500、自分のユニティだけの目標は300〜1,000です。どちらも、日付が変わる0時にまた受けられます。1,000もらえるのは、' + a('roe-nm.html#roe-b', '決まったNMを倒す目標') + 'です。') + qa('敵を倒す', '経験値の入る敵を倒すたびに、少しずつ貯まります。1体で4〜数十ほどです。') + qa('期間限定の目標', '「経験値を得る」の時間に受けていれば、経験値5,000ごとに300もらえます。') + qa('引換券', '互助会引換券・銅は、1枚で1,000になります。下の「増える割合」は効きません。') + qa('増える割合：順位', '所属するユニティの週の順位が低いほど、多くもらえます。1位は+0%、1つ下がるごとに+5%で、11位は+50%です。') + qa('増える割合：星唄', `${['三', '六', '九'].map(x => kn(`星唄の煌めき【${x}奏】`)).join('・')} を持っていると、1つにつき+30%です。`) + qa('増える割合の合わせ方', '順位と星唄の分は足し算です。ユニティポイント2倍キャンペーンの時は、その合計がさらに2倍になります。全部そろうと4.8倍です。') + qa('持てる数', a('daily.html', '持てる数と、1週間に交換へ使える数') + 'には上限があります。'))}
<h2 id="list">NMの一覧</h2>
${filt('wtl', '名前・エリア・装備で絞る（例：ボヤーダ樹・ゼラチナスリング）')}
${tbl('NM', '場所と手に入る物', cls.map(c => { const l = W.filter(r => r.cl === c); return band('c' + c, `CL${c}`, l.length) + l.map(wrow).join(''); }).join(''), 'wtl')}
<p class="same">${a('gear/wanted.html', 'ウォンテッドの装備を性能で見比べる')}${a('geas.html', 'ギアスフェットNMの一覧')}${a('roe-nm.html', 'エミネンスで倒すNM')}${a('contents.html#wanted', 'ウォンテッドとは')}</p>
<p class="note">${src}ユニティの入り方・変え方・ポイントの貯め方は、同じ辞典の「ユニティ」「ユニティ・コンコード」「ユニティポイント」「ユニティ（目標）」の記事が元です。コンテンツレベルは、外のウィキ（FFXIclopedia）と照らせた55体のうち54体で一致しました。強化に要る数は、同じウィキで「+1」のある113品のうち110品が表の数で、残り3品は数の書かれた記事がありませんでした。</p>`, 'ウォンテッドNMの一覧（場所・装備）', '賞');

  // ギアスフェット
  const G = J(ROOT, 'geas.json'), wm = new Map(); for (const r of W) for (const m of r.mat) wm.set(m, r);
  const NPC = { 'エスカ-ジ・タ': ['F-10', 'Affi'], 'エスカ-ル・オン': ['H-11', 'Dremi'], 醴泉島: ['F-12', 'Shiftrix'] }, gz = [...new Set(G.GR.map(g => g[0]))];
  const gt = ([z, c, t]) => `${z}　${c ? 'CL' + c : 'レベル不明'}${t ? `（${t}）` : ''}`, gb = i => 'g' + i;
  const needL = r => r.need.map(([x, q]) => { const w = wm.get(x); return (typeof x === 'number' ? il(x) : esc(x)) + (q > 1 ? `×${q}` : '') + (w ? `（<a href="${BASE}wanted.html#w-${slug(w.en)}">${esc(w.en)}</a>の素材）` : ''); });
  const grow = r => { const eq = r.loot.filter(wear), ot = r.loot.filter(x => !wear(x)); return `<div class="r" id="n-${slug(r.en)}"><div class="c-n"><b>${esc(r.en)}</b><small>${esc(r.fam)}</small></div><div class="c-fx">${line('渡す品', r.any ? `<a href="#any${G.GR[r.g][0] === '醴泉島' ? 3 : G.GR[r.g][0] === 'エスカ-ル・オン' ? 2 : 1}">共通の品のどれか1つ</a>` : needL(r).join('・'))}${line('だいじなもの', typeof r.ki === 'number' ? kl(r.ki) : esc(r.ki))}${line('装備', IL(eq))}${line('そのほか', IL([...ot, ...r.com.filter(x => !comAll(r.g).includes(x) && !ot.includes(x))]))}${line('ぬすむ', IL(r.steal))}${line('神符', esc(r.vor.replace(/^防\+/, '防御+').replace(/\+(?=[^+]*\+)/g, '・').replace(/\+$/, 'アップ')))}${line('称号', esc(r.title.join('・')))}</div></div>`; };
  // どのNMも落とす物：その組の全部のNMに付いている物だけ。一部のNMだけの物（ヴァルカン鉱など）は、そのNMの「そのほか」に出す（2026-12-31）
  const comAll = i => { const l = G.l.filter(r => r.g === i); return l[0].com.filter(x => l.every(r => r.com.includes(x))); };
  const anyOf = z => G.l.find(r => r.any && G.GR[r.g][0] === z);
  page('geas.html', 'ギアスフェットNMの一覧｜呼び出しに渡す品・戦利品・神符', `FF11のギアスフェットのNM${G.l.length}体の一覧。エスカ-ジ・タ、エスカ-ル・オン、醴泉島のNMごとに、呼び出すのに渡す品、もらえるだいじなもの、落とす装備、倒した後に使える神符をまとめました。`, 'ギアスフェットNMの一覧', `${G.l.length}体`,
    `<p class="lead">エスカ-ジ・タ、エスカ-ル・オン、醴泉島で呼び出すNMです。何を渡せば呼べて、どの装備を落とすかを、エリアと強さの順に並べました。</p>
<nav class="bands secnav">${G.GR.map((g, i) => `<a href="#${gb(i)}">${esc(gt(g))}<span>${G.l.filter(r => r.g === i).length}</span></a>`).join('')}</nav>
<h2 id="rule" data-a="ギアスフェットのやり方・グリスリートリンケット・トリビュレンズ・レディアレンズ">呼び出し方</h2>
${tbl('知りたい事', '答え', qa('はじめに要る物', `参加する全員が、${kn('トリビュレンズ')}か${kn('レディアレンズ')}を持ちます。エスカシルト1,000か10,000と交換です。1,000の方（トリビュレンズ）は、NMを呼ぶと全員の分が無くなり、続けて交換すると4回目から値段が上がります。上がった値段は、30分たつごとに1段階ずつ下がります（公式の告知・2015年5月）。10,000の方（レディアレンズ）は、呼んでも残りますが、60分たつか、エリアを変えると消えます。60分は、ログアウトしている間も減ります。`) + qa('渡す相手', gz.map(z => `${zone(z)}（${NPC[z][0]}）の ${NPC[z][1]}`).join('、') + ' です。下の表の品を渡すと、そのNMを呼ぶだいじなものがもらえます。') + qa('呼び出す', 'だいじなものを持って、エリアの中の“???”を調べます。パーティでは、リーダーが持っていれば呼べます。だいじなものは、NMが出た時に無くなります。') + qa('人数', '1人から18人までで、フェイスを呼べます。7人以上では、敵のHPが増えます（18人で2.16倍）。') + qa('強い相手を呼ぶには', 'エスカ-ジ・タなどのCL119を1体でも倒すとCL125に、CL125を倒すとCL135に挑めます。') + qa('装備の強化', `${zone('ノーグ')}（I-7）の Nolan が、グレーリキッドで鍛えます。醴泉島の装備は、同じ場所の Oseem です。${a('augment.html', 'オーグメントの一覧')}`))}
<h2 id="silt" data-a="エスカシルトの集め方・エスカシルト稼ぎ・エスカシルトの貯め方・シルト稼ぎ・エスカビーズの集め方・エスカビーズ稼ぎ・エスカビーズの貯め方・ビーズ稼ぎ・エスカアーン・エスカンセラー・エスカンネフ">エスカシルトとエスカビーズの集め方</h2>
<p>どちらも、エスカ-ジ・タ、エスカ-ル・オン、醴泉島で使うポイントです。シルトはふつうの敵から、ビーズはNMから入ります。</p>
${tbl('手に入れ方', 'もらえる数', qa('ふつうの敵を倒す', 'シルトが、経験値の100分の1（端数は切り捨て）。') + qa('NMを倒す', 'ビーズ。レベルが高いNMほど多く、CL119で30、CL135で90くらいです（用語辞典でも「要検証」の数）。神符「幸運」1段階につき1増えます。') + qa('エミネンスの目標', `決まった敵を10体倒すたびに、${il(6391)}か${il(6392)}が1つ。くり返せます。使うと、シルトは50〜100、ビーズは5〜10もらえます。${a('roe-list.html#s1', '目標の一覧')}`) + qa('エリアに出る箱（Emblazoned Reliquary）', 'シルトは、青い箱で10、茶色の箱で20、金色の箱は1回で開ければ1,000（2回で500、3回で250）。ビーズは、茶色で1、金色で10です。') + qa('ドメインベージョン', `戦いぶりの点に応じて、両方もらえます。${a('domain.html#eval', '点の付き方と目安')}`) + qa('引換券', `${il(8711)}1枚を、シルト1,000と交換できます。`))}
<h3>持てる数を増やす</h3>
${tbl('だいじなもの（シルトと交換）', '持てる数', qa('はじめ', 'シルト100,000／ビーズ5,000') + [[2920, '2,000', 'シルト200,000／ビーズ10,000'], [2921, '10,000', 'シルト1,000,000／ビーズ25,000'], [2922, '50,000', 'シルト10億／ビーズ50,000']].map(r => qa(`${kl(r[0])}（${r[1]}シルト）`, r[2])).join(''))}
<p>上から順に、入口のNPC（上の「渡す相手」と同じ人）と交換します。ビーズは50,000が最後です。</p>
<p class="note">集め方の数は、用語辞典だけが元です。持てる数のうち、1つ目の後のシルトは、BG-Wiki では500,000とあり、割れています。</p>
<h2 id="vorseal" data-a="神符・神符の一覧・神符の効果・神符の値段・神符の増やし方・神符の上限・Vorseal・神符とは">神符の一覧</h2>
<p>エスカ-ジ・タ、エスカ-ル・オン、醴泉島の中だけで効く強化です。入口のNPC（上の「渡す相手」と同じ人）に、エスカシルトを払って付けます。払うのは付ける時の1回だけです。次からは、エリアに入るたびに自動で60分付きます。切れたら、エリアを移ると付き直します。フェイスとペットにも効きます。</p>
${tbl('効果', '1段階の値段・効き目・段階の増やし方', [["HP・MP",1200,11,"+20","+220","エスカと醴泉島のふつうの敵を倒した数（10・50・100・500・1,000・5,000・10,000・25,000・50,000・75,000・110,000体）"],["命中・飛命・回避",600,11,"+2","+22","サンドリアのミッションなど＋下の一覧のNM"],["防御",600,11,"+1%","+11%","バストゥークのミッションなど＋NM"],["攻撃・飛攻",600,11,"+1%","+11%","ウィンダスのミッションなど＋NM"],["魔命・魔回避",600,11,"+2","+22","ジラートの幻影のミッションなど＋NM"],["魔防",600,11,"+2","+22","プロマシアの呪縛のミッションなど＋NM"],["魔攻",600,11,"+2","+22","アトルガンの秘宝のミッションなど＋NM"],["DEX・AGI",800,11,"+3","+33","アビセア-アルテパの全クエスト＋NM"],["STR・VIT",800,11,"+3","+33","アビセア-ウルガランの全クエスト＋NM"],["INT・MND・CHR",800,11,"+3","+33","アビセア-グロウベルグの全クエスト＋NM"],["時々ダメージ無効",10000,3,"+1%","+3%","Fleetstalker・Pakecet・Maju を倒す"],["全キラー効果",10000,3,"+1%","+3%","Shockmaw・Duke Vepar・Yakshi を倒す"],["被ダメージ",10000,3,"-1%","-3%","Urmahlullu・Vir'ava・Neak を倒す"],["戦利品（NMの個人の戦利品が増える確率）",50000,11,"+5%","+55%","エスカと醴泉島のNMを倒した数（種類は問わない。10・25・50・100・200・350・550・800・1,100・1,500・2,000体）"],["レア敵率（ふつうの敵を倒した時にNMが出やすい）",1000,11,"94体に1回くらい","34体に1回くらい","アルタナ・アドゥリンのミッションなど＋NM"],["幸運（ワープの代金が減り、NMのビーズが増える）",1000,11,"代金-5%・ビーズ+1","代金-55%・ビーズ+11","星唄のミッションなど＋NM"],["リジェネ",1500,11,"3秒に1","3秒に11","Azi Dahaka を倒した数（1〜360体）"],["リフレシュ",1500,11,"3秒に1","3秒に11","Naga Raja を倒した数（1〜360体）"],["命中++（飛命も）",1500,11,"+5","+55","Quetzalcoatl を倒した数（1〜360体）"]].map(v => qa(esc(v[0]), `<b>${n(v[1])}シルト</b>／1段階で${v[3]}、最大の${v[2]}段階で${v[4]}${line('段階を増やす', esc(v[5]))}`)).join(''))}
<p>買える段階は、「段階を増やす」の条件を1つ満たすたびに1つ増えます。どのNMがどの神符かは、${a('geas.html#list', 'NMの一覧')}の「神符」の所にあります。ドメインベージョンの後の${a('domain.html#effect', 'ドメイン効果')}で、2倍になる神符もあります。</p>
<p class="note">この節は、用語辞典だけが元です。ミッションの行の「など」には、ほかのクエストや称号も入ります。</p>
<h2 id="any" data-a="ギアスフェットの共通の品・CL119のトリガー・CL129のトリガー">一番下の強さは、共通の品のどれか1つ</h2>
${tbl('エリア', '渡す品（どれか1つ）', gz.map((z, i) => `<div class="r" id="any${i + 1}"><div class="c-n"><b>${zone(z)}</b><small>CL${G.GR[anyOf(z).g][1]}</small></div><div class="c-fx">${needL(anyOf(z)).join('・')}</div></div>`).join(''))}
<h2 id="list">NMの一覧</h2>
${filt('gsl', '名前・渡す品・装備で絞る（例：麒麟・サンゴマ）')}
${tbl('NM', '渡す品と手に入る物', G.GR.map((g, i) => { const l = G.l.filter(r => r.g === i), com = comAll(i); return band(gb(i), gt(g), l.length) + `<div class="r com"><div class="c-n"><b>どのNMも落とす物</b></div><div class="c-fx">${IL(com)}</div></div>` + l.map(grow).join(''); }).join(''), 'gsl')}
<p class="same">${a('gear/geas.html', 'ギアスフェットの装備を性能で見比べる')}${a('wanted.html', 'ウォンテッドNMの一覧')}${a('ki/geasfete.html', 'ギアスフェットのだいじなもの')}${a('contents.html#geas', 'ギアスフェットとは')}</p>
<p class="note">${src}戦利品は外のウィキ（FFXIclopedia）とも照らし、両方に書かれている物はほぼ一致しました。どちらかにだけある物も少しあります。レベル不明は、用語辞典で「？」になっている物です。</p>`, 'ギアスフェットNMの一覧（呼び方・戦利品）', '誓');

  // 上位バトルフィールド
  const H = J(ROOT, 'hightier.json'), S = J(ROOT, 'sealbf.json').filter(r => /^★/.test(r.ja)), low = r => /^(セルビナ)$/.test(r.zone);
  // 公式の告知にある、その部屋だけの決まり（★神竜＝2021.7.12 threads/58290、★勾玉の輝き＝2025.1.9 threads/62387）
  const HMEMO = {
    'The Wyrm God': ['クフィム島（F-7）の Transcendental Radiance。飛ぶには、10,000クルオとだいじなもの「トラバーサー石」が要る。「トラバーサー紅石」を持っていれば、クルオは減らない', 'テンポラリアイテムは使えない。掛かっている強化とアートマは消える'],
    "The Orb's Radiance": ['醴泉島（K-9）の Etched Rock', 'イロハは一緒に戦わない'],
  };
  const hrow = r => { const eq = r.loot.filter(wear), ot = r.loot.filter(x => !wear(x)); return `<div class="r" id="h-${slug(r.en)}"><div class="c-n"><b>★${esc(r.ja)}</b><small>${esc(r.en)}</small></div><div class="c-fx">${line('場所', zone(r.zone) + (r.sub ? `（${esc(r.sub.replace(/ から$/, 'から'))}）` : ''))}${line('近いホームポイント', esc(r.hp.replace(/ #(\d)～#(\d)$/, 'の$1〜$2番').replace(/ #(\d)$/, 'の$1番')))}${line('要る物', `${kl(r.ki)}（メリットポイント${r.mp}）`)}${line('敵', r.boss.map(esc).join('・'))}${HMEMO[r.en] ? line('入口', esc(HMEMO[r.en][0])) + line('決まり', esc(HMEMO[r.en][1])) : ''}${line('装備', IL(eq))}${line('そのほか', IL(ot))}${line('称号', esc(r.title))}</div></div>`; };
  const srow = r => `<div class="r"><div class="c-n"><b>${esc(r.ja)}</b><small>${esc(r.en)}</small></div><div class="c-fx">${line('場所', zone(r.zone))}${line('要る物', il(r.orb))}${line('装備など', IL(r.loot) || '未確認')}</div></div>`;
  const hs = [['mission', 'ミッションの上位版', H.filter(r => r.kind === 'ミッション'), hrow], ['avatar', '召喚獣の上位版', H.filter(r => r.kind === '召喚獣'), hrow], ['seal', '印章BFの上位版', S, srow]], tot = H.length + S.length;
  page('hightier.html', '上位バトルフィールドの一覧｜場所・要るだいじなもの・戦利品', `FF11の上位バトルフィールド（上位ミッションBF・召喚獣・印章BFの★の部屋）${tot}種類の一覧。場所、近いホームポイント、要るファントムクォーツとメリットポイント、敵、戦利品の装備をまとめました。`, '上位バトルフィールドの一覧', `${tot}種類`,
    `<p class="lead">名前の頭に★が付く、難しさを選べるバトルフィールドです。どこで何を持って入り、どの装備が手に入るかを並べました。</p>
<nav class="bands secnav">${hs.map(([id, t, l]) => `<a href="#${id}">${t}<span>${l.length}</span></a>`).join('')}<a href="#rem">レム物語の集め方</a></nav>
<h2 id="rule" data-a="ファントムクォーツの交換・ファントムクォーツの場所・上位BFの入り方・Trisvain・Raving Opossum・Mimble-Pimble">入り方</h2>
${tbl('知りたい事', '答え', qa('要る物', 'ミッションと召喚獣の上位版は、入る全員が「ファントムクォーツ」を持ちます。1回の挑戦で無くなり、負けても戻りません。難しさは、パーティで最初に入った人が選んだ物になります。印章BFの上位版は、オーブを1人が渡します。') + qa('交換する人', `${zone('北サンドリア')}（J-7）の Trisvain、${zone('バストゥーク港')}（J-11）の Raving Opossum、${zone('ウィンダス港')}（L-5）の Mimble-Pimble です。メリットポイントと交換します。`) + qa('交換の条件', 'レベル95以上のジョブで、元になるミッションやクエストを済ませていること。【神獣】は、火・氷・風・土・雷・水の6つの試練を全部終え、報酬も受け取っていることが条件です。★神威は、★アーク・ガーディアン1〜5を全部「ふつう」以上で倒すと交換できます。') + qa('人数と時間', '6人まで・30分です。★神威だけ18人まで入れます。') + qa('難しい方を選ぶには', '「ふつう」を1度勝つと、「むずかしい」と「とてもむずかしい」を選べます。セルビナから入る所は、はじめから選べます。') + qa('称号', '「とてもむずかしい」で勝つともらえます。'))}
<h2 id="level" data-a="上位BFのコンテンツレベル・上位BFの難易度・上位BFのレム物語">難しさごとのレベルと報酬</h2>
<p>レベルは、ミッションと召喚獣の上位版の物です。印章BFの上位版はもっと低く、「ふつう」でプラネットオーブが107、コスミックオーブが109です。</p>
<p>レム物語と、レリック武器などの強化の素材は、勝つと全員がもらえます。★神威は2倍です。</p>
<div class="tw"><table class="grid"><tr><th>難しさ</th><th>レベル</th><th>セルビナから入る所</th><th>レム物語</th><th>武器の強化素材</th></tr>${[['とてもやさしい', '113', '119', 1, 0], ['やさしい', '116', '124', 1, 1], ['ふつう', '119', '129', 2, 1], ['むずかしい', '119以上', '134', 3, 2], ['とてもむずかしい', '119以上', '134以上', 4, 2]].map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}個</td><td>${r[4] ? r[4] + '個' : 'なし'}</td></tr>`).join('')}</table></div>
<h2 id="rem" data-a="レム物語の集め方・レム物語の取り方・レム物語の入手・レム物語集め・レム物語 どこ・レム物語第一章・レム物語第六章・レム物語終章・Rem's Tale">レム物語の集め方</h2>
<p>アーティファクト・レリック装束・エンピリアン装束を打ち直す時に渡す品です。第一章から第五章はIL109に、第六章から終章はIL119にする時に使います。どの章も、部位が決まっています。</p>
${tbl('章と部位', 'もらえる上位バトルフィールド', [['一', '頭', 4064, '潜行特務隊・特命介錯人'], ['二', '胴', 4065, '蒼の血族'], ['三', '両手', 4066, '攻城剛力組・ドーフェ兄弟'], ['四', '両脚', 4067, '第11軍団独立支隊'], ['五', '両足', 4068, '八つ裂き旅団・鉄甲突撃隊・天誅六人衆'], ['六', '頭', 4069], ['七', '胴', 4070], ['八', '両手', 4071], ['九', '両脚', 4072], ['終', '両足', 4073]].map(([, p, id, t]) => qa(`${il(id)}<small>${p}</small>`, t ? t.split('・').map(x => '★' + x).join('・') + '（コスミックオーブ）' : H.filter(r => r.loot.includes(id)).map(r => `<a href="#h-${slug(r.en)}">★${esc(r.ja)}</a>`).join('・'))).join(''))}
<ul><li>勝つと、全員がもらえます。数は、上の「難しさごとのレベルと報酬」の表のとおりです。★神威では、第六章から終章のどれかになります。</li><li>${a('roe-goals.html', 'エミネンス・レコード')}のスパークとも替えられます。第一章から第五章は7,500、第六章から終章は15,000です。</li><li>${a('ambuscade.html', 'アンバスケード')}のホールマークとも替えられます。第一章から第五章は100で月に10個ずつ、第六章から終章は300で月に8個ずつです。</li><li>ジョブをレベル99にすると、${a('roe-once.html', '1回だけの目標')}の報酬でも、ほとんどのジョブで2冊もらえます。</li></ul>
<p class="note">部位・もらえる所・スパークとホールマークの数は、FF11用語辞典と BG-Wiki の両方で確かめました。★天よ聴け 魂の返歌でももらえますが、どの章かは用語辞典の中でも割れているので、上には入れていません。</p>
<h2 id="rooms">部屋の一覧</h2>
${filt('htl', '名前・場所・装備で絞る（例：マリグナス・海獅子の巣窟）')}
<div class="tbl simple2" id="htl"><div class="r h"><div class="c-n">部屋</div><div class="c-fx">場所と手に入る物</div></div>${hs.map(([id, t, l, f]) => band(id, t, l.length) + l.map(f).join('')).join('')}</div>
<p class="same">${a('gear/hightier.html', '上位バトルフィールドの装備を性能で見比べる')}${a('sealbf.html', '印章BFの一覧')}${a('contents.html#hightier', '上位バトルフィールドとは')}</p>
<p class="note">部屋・場所・要る物・報酬の数は「FF11用語辞典」、戦利品は外のウィキ（FFXIclopedia・CC BY-SA 3.0）の品のページが元です。戦利品には抜けがあるかもしれません。催しの時だけ出る物は外しました。敵の名前はゲームの中と同じ英語の表記です。★神竜と★勾玉の輝きの「入口」と「決まり」は、公式の告知（2021年7月・2025年1月）が元です。ほかは公式では確かめていません。</p>`, '上位バトルフィールドの一覧（場所・戦利品）', '★');
  if (miss.length) console.log('NMの一覧：見つからない名前', [...new Set(miss)].join('、'));
  return { urls, tile: out.join(''), count: [W.length, G.l.length, tot] };
}
// 品の側から引く（src/bfacq.mjs から）
export function nmAcq(ROOT, add) {
  for (const r of J(ROOT, 'wanted.json')) for (const id of [...r.gear, ...r.up.filter(Boolean), ...r.mat, r.box]) add(id, { k: 'ウォンテッド', t: r.en, z: r.zone, h: `wanted.html#w-${slug(r.en)}` });
  const G = J(ROOT, 'geas.json'); for (const r of G.l) for (const id of [...r.loot, ...r.steal]) if (typeof id === 'number') add(id, { k: 'ギアスフェット', t: r.en, z: G.GR[r.g][0], h: `geas.html#n-${slug(r.en)}` });
  // 強さの組ごとに、どのNMも落とす物（グレーリキッド・白魂石など。一部のNMだけの物は、そのNMの名前で・2026-12-31）
  G.GR.forEach(([z, c, t], i) => { const l = G.l.filter(r => r.g === i); for (const id of new Set(l.flatMap(r => r.com))) { if (typeof id !== 'number') continue; const w = l.filter(r => r.com.includes(id)); if (w.length === l.length) add(id, { k: 'ギアスフェット', t: `${c ? `CL${c}` : 'レベル不明'}${t ? `・${t}` : ''}のどのNMも`, z, h: `geas.html#g${i}` }); else for (const r of w) if (!r.loot.includes(id)) add(id, { k: 'ギアスフェット', t: r.en, z, h: `geas.html#n-${slug(r.en)}` }); } });
  for (const r of J(ROOT, 'hightier.json')) for (const id of r.loot) add(id, { k: '上位バトルフィールド', t: '★' + r.ja, z: r.zone, h: `hightier.html#h-${slug(r.en)}` });
}
