// モグガーデン → moggarden.html（入り方・毎日する事・採れる物）と mogmonster.html（モンスター飼育84種）（2026-12-25・Addness fc1958b6）
// 元：src/moggarden.json・src/mogmon.json（tools/moggarden/ で作る。用語辞典の記事を読み、飼育は FFXIclopedia と84種を突き合わせた）。品・だいじなものは番号だけ持ち、名前はゲームのデータから出す
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
const J = f => JSON.parse(fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8'));
const TOUCH = ['なでる', 'つつく', 'たたく', '大声で呼ぶ', '怒る'];
// 2つの資料で値が違う応援（用語辞典の値の後ろに出す）
const DIF = { フェロマンタス: '取得キャパシティポイントは+3%とする資料もある', クラスター: '魔法スキル上昇率は+5%とする資料もある', ベビーモス: '戦闘スキル上昇率は+5%とする資料もある' };
// 応援の文をそろえる：「回避系スキル上昇率×110%」「対象スキル」「回避・受け流し」→「回避系スキル上昇率+10%（回避・受け流し）」
export const cheers = m => {
  const own = [], fel = []; let L = null, tgt = false;
  for (const s0 of m.cheer) {
    const s = s0.replace(/×110%/, '+10%');
    if (s === '対象スキル') { tgt = true; continue; }
    if (s[0] === '※') { if (L) L[L.length - 1] += `（${s.slice(1)}）`; continue; }
    if (tgt && !/\d/.test(s)) { const t = L[L.length - 1]; L[L.length - 1] = t.endsWith('）') ? t.slice(0, -1) + `・${s}）` : `${t}（${s}）`; continue; }
    tgt = false; L = s.startsWith('フェイス：') ? fel : own;
    for (const p of s.replace(/^フェイス：/, '').split(/ (?=[A-Z]{2,3}\+)/)) L.push(p);
  }
  return { own, fel };
};
// 肥料：[名前, 効き目, もらい方]。一覧（#fert）と品のページ（src/miscuse.mjs）で使う
const S = '同盟戦績', star = n => `・星のきらめき${n}個`;
export const FERT = {
  畑: [['ガーデンワーム', 'とれる数が増える', S + '300'], ['森の腐葉土', 'できるまでが早くなる', S + '450'], ['堆肥', 'できるまでが早くなる', '錬金術で作る'], ['ワークス腐葉土', '珍しい物が出やすい（助手イーストッグを雇う品も）', S + '7,500' + star(10)], ['ワークス促成剤', 'すぐに収穫できる', S + '50,000']],
  木立: [['木立蚯蚓', 'とれる量が増える', S + '900'], ['木立培養土', '採れる回数が減らないことがある', S + '1,350'], ['森の挿木', '剪定に固定する', S + '1,800（ランク5の木立でも採れる）'], ['虫蜜', '下草の掃除に固定する', S + '2,250'], ['ワークス肥料', '珍しい物が出やすい', S + '12,800' + star(15)], ['薫る腐葉土', '採る所を固定する（14回分）', 'Green Thumb Moogle が5,000ギルで売る']],
  鉱脈: [['ストーンオイル', 'とれる量が増える', S + '900'], ['ヴェインオイル', '採れる回数が減らないことがある', S + '1,350'], ['ゴールドオイル', '銀・金など（貴金属）の多い所に固定する', S + '1,800'], ['メタルオイル', '鉄・銅など（金属）の多い所に固定する', S + '2,250'], ['ワークスオイル', '珍しい物が出やすい', S + '12,800' + star(15)], ['ロックオイル', '採る所を固定する', 'Green Thumb Moogle が5,000ギルで売る']],
  池と海: [['イワシ練り餌', '池で獲れる量が増える（いちばん弱い）', S + '300'], ['マス練り餌', '池で獲れる量が増える', S + '450'], ['エビ練り餌', '池で獲れる量が増える', S + '600'], ['肉練り餌', '池で獲れる量が増える（いちばん強い）', S + '750'], ['ワークス練り餌', '池で珍しい魚が獲れやすい（助手クイン・ハスデンナを雇う品も）', S + '7,500' + star(10)], ['イワシ撒き餌', '海で獲れる量が増える（いちばん弱い）', S + '300'], ['マス撒き餌', '海で獲れる量が増える', S + '450'], ['エビ撒き餌', '海で獲れる量が増える', S + '600'], ['肉撒き餌', '海で獲れる量が増える（いちばん強い）', S + '750'], ['ワークス撒き餌', '海で珍しい魚が獲れやすい（助手ススルンを雇う品も）', S + '7,500' + star(10)]],
};
// 品の側から引く（品のページの入手方法・一覧の一言）
export function mogUse({ items, esc, BASE }) {
  const G = J('moggarden.json'), M = J('mogmon.json'), U = new Map(), n = id => (items.get(id) || {}).ja || '';
  const add = (id, k, h, z) => { if (typeof id !== 'number') return; if (!U.has(id)) U.set(id, new Map()); const m = U.get(id); if (!m.has(k)) m.set(k, [h, []]); if (z) m.get(k)[1].push(z); };
  for (const s of G.seed) for (const id of s.get) add(id, '畑の収穫', 'moggarden.html#field', n(s.id));
  for (const [, id, r] of G.grove.tree) add(id, '木立の剪定', 'moggarden.html#grove', `ランク${r}から`);
  for (const [, id, r] of G.grove.grass) add(id, '下草の掃除', 'moggarden.html#grass', `ランク${r}から`);
  { const f = new Map(); for (const v of G.vein) for (const [, l] of v.l) for (const id of l) if (!f.has(id)) f.set(id, v.rank); for (const [id, r] of f) add(id, '鉱脈の掘削', 'moggarden.html#vein', `ランク${r}から`); }
  for (const k of ['池', '海']) for (const [id, r] of G.net[k].fish) add(id, `${k}の仕掛け網`, 'moggarden.html#net', `ランク${r}から`);
  for (const [id] of G.net.池.bait) add(id, '池の仕掛け網', 'moggarden.html#net', 'ワークス練り餌を使った時'); for (const [id] of G.net.海.bait) add(id, '海の仕掛け網', 'moggarden.html#net', 'ワークス撒き餌を使った時');
  Object.values(G.flot).forEach((t, i) => { if (i) for (const [, l] of t) for (const id of l) add(id, '漂着物', 'moggarden.html#flotsam', i > 1 ? 'モグガーデンキャンペーン中' : ''); });
  for (const m of M) { for (const id of m.loot) add(id, 'モンスター飼育', 'mogmonster.html#m' + m.ki, m.ja); for (const id of m.kill) if (!m.loot.includes(id)) add(id, 'モンスター飼育（命を絶った時）', 'mogmonster.html#m' + m.ki, m.ja); }
  return {
    html: id => { const m = U.get(id); if (!m) return ''; return `<h3><a href="${BASE}moggarden.html">モグガーデン</a>で手に入る</h3><ul class="acq">${[...m].map(([k, [h, z0]]) => { const z = [...new Set(z0)]; return `<li><b><a href="${BASE}${h}">${k}</a></b> <span class="zn">${z.slice(0, 4).map(esc).join('・')}${z.length > 4 ? ` ほか${z.length - 4}種` : ''}</span></li>`; }).join('')}</ul>`; },
    has: id => U.has(id), size: U.size,
  };
}
export function writeMogGarden({ SITE, DATA, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const G = J('moggarden.json'), M = J('mogmon.json'), KI = readLua(path.join(DATA, 'key_items.lua')), miss = [];
  const kiPage = {}; for (const f of fs.readdirSync(path.join(SITE, 'ki'))) for (const m of fs.readFileSync(path.join(SITE, 'ki', f), 'utf8').matchAll(/data-id="(\d+)"/g)) kiPage[m[1]] = f;
  const kl = id => { const n = (KI.get(id) || {}).ja; if (!n) { miss.push('だ' + id); return ''; } return kiPage[id] ? `<a href="${BASE}ki/${kiPage[id]}#r-${id}">${esc(n)}</a>` : esc(n); };
  const il = id => { if (typeof id !== 'number') return esc(id); const it = items.get(id); if (!it) { miss.push(id); return ''; } return hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja); };
  const byName = new Map(); for (const [id, it] of items) if (it.ja && !byName.has(it.ja)) byName.set(it.ja, id);
  const nl = n => { const id = byName.get(n); if (id == null) { miss.push(n); return esc(n); } return il(id); };
  const ils = l => l.map(il).filter(Boolean).join('・'), a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, line = (k, v) => (v ? `<div><small>${k}</small> ${v}</div>` : '');
  const row = (n, v, id = '', sm = '') => `<div class="r"${id ? ` id="${id}"` : ''}><div class="c-n"><b>${n}</b>${sm ? `<small>${sm}</small>` : ''}</div><div class="c-fx">${v}</div></div>`;
  const tbl = (h1, h2, b, id = '') => `<div class="tbl simple2"${id ? ` id="${id}"` : ''}><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${b}</div>`;
  const fbox = id => `<div class="filters"><div class="row"><label>名前</label><input type="search" class="tfilter" data-for="${id}" placeholder="名前の一部で絞る"></div></div>`;
  const page = (rel, title, desc, body) => fs.writeFileSync(path.join(SITE, rel), head(`${title}｜${SITE_SHORT}`, desc, `${ORIGIN}/${rel}`) + `<main class="wide">${body}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  const byRank = l => { const o = new Map(); for (const [, id, r, only] of l) { if (!o.has(r)) o.set(r, []); o.get(r).push(il(id) + (only ? '<span class="nl">△</span>' : '')); } return [...o].sort((x, y) => x[0] - y[0]); };
  const fert = l => tbl('肥料', '効き目と、もらい方', l.map(([n, e, c]) => row(nl(n), `<div>${e}</div><div><small>もらい方</small> ${c}</div>`)).join(''));

  // ── モグガーデン
  const rk = Object.entries(G.rank), days = { 木立: G.groveDay, 鉱脈: [3, 5, 6, 9, 10, 13, 14] };
  const rankT = `<div class="tw"><table class="grid"><tr><th>ランク</th>${rk.map(([k]) => `<th>${k}</th>`).join('')}<th>同盟戦績</th><th>ギル</th></tr>${[2, 3, 4, 5, 6, 7].map((r, i) => `<tr><th>${r}</th>${rk.map(([, l]) => `<td>${l[i][2]}回<br>${kl(l[i][1])}</td>`).join('')}<td>${rk[0][1][i][3]}</td><td>${rk[0][1][i][4]}</td></tr>`).join('')}</table></div>`;
  const seedRow = s => row(il(s.id), `<div><small>できるまで</small> <b>${s.t}</b>${s.n > 1 ? `・${s.n}回とれる` : ''}${s.q ? `・1回に${s.q}個` : ''}</div><div><small>とれる物</small> ${ils(s.get)}</div>`);
  const seeds = [...G.seed].sort((x, y) => parseFloat(x.t) - parseFloat(y.t));
  const fl = Object.values(G.flot);
  page('moggarden.html', 'モグガーデンの始め方と採れる物の一覧｜毎日する事・畑の種・ランク・肥料', `FF11のモグガーデンの早見表。入れる条件、毎日する事、畑に植える種${G.seed.length}種でとれる物、木立・鉱脈・池・海の網・漂着物で手に入る物、ランクの上げ方、肥料と助手の効き目をまとめました。`,
    `<p class="crumb">${a('', 'トップ')} › モグガーデン</p><h1>モグガーデンの始め方と採れる物</h1>
<p class="lead">自分専用の庭で、畑・木立・鉱脈・池・海から、道具なしで毎日素材を集められます。モンスターも育てられます。</p>
<nav class="bands">${[['start', '始め方'], ['daily', '毎日する事'], ['rank', 'ランクを上げる'], ['field', '畑'], ['grove', '木立'], ['vein', '鉱脈'], ['net', '池と海の網'], ['flotsam', '漂着物'], ['fert', '肥料'], ['help', '助手'], ['star', '星のきらめき']].map(([i, t]) => `<a href="#${i}">${t}</a>`).join('')}</nav>
<h2 id="start" data-a="モグガーデンの入り方・モグガーデンの行き方・開拓者バッジ">始め方</h2>
${tbl('知りたい事', '答え', row('入れる条件', `サンドリア・バストゥーク・ウィンダスのどれかで、ミッションのランクが3以上。または、だいじなもの「開拓者バッジ」を持っていること。`) + row('行き方', `サンドリア港（I-8）・バストゥーク港（K-11）・ウィンダス港（C-8）の船「Mog Dinghy」を調べる。西アドゥリン（H-11）の Dangueubert、東アドゥリン（G-11）の Cunegonde に話してもよい。モグハウスの出口からも行けます（出口を増やすクエストを終えた国だけ）。`) + row('最初にする事', `Green Thumb Moogle の案内に従い、畑・木立・鉱脈・池・海を1回ずつ調べます。調べた所から使えるようになります。`) + row('入った時', `HPとMPが全部回復し、状態異常も治ります。`))}
<h2 id="daily" data-a="モグガーデンの日課・モグガーデンで毎日やること">毎日する事</h2>
<p>どれも日本時間の0時に戻ります。畑だけは、植えた種ごとの時間です。</p>
${tbl('場所', 'できる回数', row('星のきらめき', '1日1回。その日初めて自分の庭に入った時に1個もらえます。15個で Ephemeral Moogle を呼ぶと、ずっと庭の中でクリスタルを預けられます。') + row('木立', `ランク1で1日${days.木立[0]}回、ランク7で${days.木立[6]}回。`) + row('鉱脈', `ランク1で1日${days.鉱脈[0]}回、ランク7で${days.鉱脈[6]}回。`) + row('池の網・海の網', 'それぞれ1日1回。1回でたくさん獲れるので、かばんを空けておきます。') + row('漂着物', '砂浜の「Flotsam」を1日1回。') + row('畑', `植えてから${seeds[0].t}〜${seeds[seeds.length - 1].t}。枯れないので、世話はいりません。途中でやめると、植えた種は戻りません。`) + row(a('mogmonster.html', 'モンスター飼育'), '1体につき、触る・餌をあげる・アイテムを採る、を1日1回ずつ。'))}
<h2 id="rank" data-a="モグガーデンのランク・開拓技術資料・Skipper Moogle・Zenicca">ランクを上げる</h2>
<p>下の回数だけ採ったら、だいじなものの本を買います。各国の港の Skipper Moogle から<b>ギル</b>で、または西アドゥリン（E-9）の Zenicca から<b>同盟戦績</b>で。Zenicca で買えるのは、パイオニア・ワークスで「開拓技術資料提供」のサービスが行われている時です。今の回数は、Green Thumb Moogle の「モグガーデンの説明を聞きたい」→「諸々の情報について」で見られます。</p>
${rankT}
<p class="note">畑は、ランク3で2か所、ランク5で3か所に植えられるようになります。木立と鉱脈の採る場所は、ランク3・5・7で1か所ずつ増えます。</p>
<h2 id="field" data-a="モグガーデンの畑・Garden Furrow・モグガーデン 種">畑：種${G.seed.length}種でとれる物</h2>
<p>早くできる順です。「謎の〜の種」などは Green Thumb Moogle が売っています。1回にとれるのは、肥料と助手を使っても8個までです。</p>
${fbox('mgf')}${tbl('種', 'とれる物', seeds.map(seedRow).join(''), 'mgf')}
<h2 id="grove" data-a="モグガーデンの木立・Arboreal Grove・剪定">木立：剪定でとれる物</h2>
<p>その物が最初に出るランクで分けています。ランクが上がると出なくなる物は、前からある方の場所を選ぶととれます。<span class="nl">△</span>は、肥料「${nl('森の挿木')}」を使った時だけの物です。</p>
${tbl('ランク', 'とれる物', byRank(G.grove.tree).map(([r, l]) => row(`ランク${r}から`, l.join('・'))).join(''))}
<h2 id="grass" data-a="下草の掃除・草刈り">木立：下草の掃除でとれる物</h2>
<p><span class="nl">△</span>は、肥料「${nl('虫蜜')}」を使った時だけの物です。</p>
${tbl('ランク', 'とれる物', byRank(G.grove.grass).map(([r, l]) => row(`ランク${r}から`, l.join('・'))).join(''))}
<h2 id="vein" data-a="モグガーデンの鉱脈・Mineral Vein・モグガーデン 採掘">鉱脈：掘ってとれる物</h2>
<p>手前の場所は低いランクの物、増えた場所は高いランクの物が出ます。</p>
${tbl('ランク', 'とれる物', G.vein.map(v => row(`ランク${v.rank}`, v.l.map(([k, l]) => line(k, ils(l))).join(''), '', `1日${days.鉱脈[v.rank - 1]}回`)).join(''))}
<h2 id="net" data-a="仕掛け網・Pond Dredger・Coastal Fishing Net・モグガーデン 釣り">池と海の仕掛け網</h2>
<p>その物が最初にかかるランクで分けています。</p>
${tbl('網とランク', 'かかる物', ['池', '海'].map(k => `<div class="band" data-band="${k}の網">${k}の網</div>` + byRank(G.net[k].fish.map(([i, r]) => ['', i, r, 0])).map(([r, l]) => row(`ランク${r}から`, l.join('・'))).join('') + row(nl(k === '池' ? 'ワークス練り餌' : 'ワークス撒き餌') + 'を使った時', ils(G.net[k].bait.map(x => x[0])))).join(''))}
<h2 id="flotsam" data-a="漂着物・Flotsam・漂流物">砂浜の漂着物</h2>
<p>1日1個。もう持っているRareの物なら、「拾わずに捨てる」を選べば次の日に新しい物が流れてきます。</p>
${tbl('種類', '流れ着く物', fl[1].map(([k, l]) => row(esc(k), ils(l))).join('') + `<div class="band" data-band="モグガーデンキャンペーン中">モグガーデンキャンペーン中は、もう1個</div>` + fl[2].map(([k, l]) => row(esc(k), ils(l))).join(''))}
<h2 id="fert" data-a="モグガーデンの肥料・肥料">肥料</h2>
<p>1つの場所に効くのは1種類だけで、採った時に効きます。畑・池・海は1回分、木立・鉱脈は基本7回分です（薫る腐葉土とロックオイルは14回分）。採る前に別の肥料に替えると、前の肥料は消えて戻りません。同盟戦績では、西アドゥリン（J-9）の Ceciliotte と交換します（インベンター・ワークスで「開拓地肥料・素材提供」のサービスが行われている時）。助手の効き目とは重なります。</p>
<h3>畑</h3>${fert(FERT.畑)}
<h3>木立</h3>${fert(FERT.木立)}
<h3>鉱脈</h3>${fert(FERT.鉱脈)}
<h3>池と海</h3>${fert(FERT.池と海)}
<h2 id="help" data-a="アシスタント・ススルン・イーストッグ・クイン・ハスデンナ">助手（アシスタント）</h2>
<p>初めて雇う時は、下の品を Green Thumb Moogle に渡します。1週間ごとに、10,000ギル・同じ品1個・星のきらめき5個のどれかで延ばせます。効くのは採った時なので、採る直前に頼めば足ります。</p>
${tbl('助手', '手伝ってくれる事', [['クイン・ハスデンナ', '竜眼', '池にワークス練り餌を使った網で出る', '畑：1個多くとれる／植えた種が戻る。池：たくさん獲れる／大きい魚・小さい魚を狙う'], ['イーストッグ', '極太バローワーム', '畑にワークス腐葉土を使った収穫で出る', '木立・鉱脈：たくさん採れる／採れる回数が減りにくい'], ['ススルン', '錆びた銭', '海にワークス撒き餌を使った網で出る', '畑：1個多くとれる／珍しい物が出やすい。海：たくさん獲れる／大きい魚・小さい魚を狙う']].map(([n, i, h, e]) => row(n, `<div>${e}</div><div><small>雇う品</small> ${nl(i)}（${h}）</div>`)).join(''))}
<h2 id="star" data-a="星のきらめき・GPSクリスタル・きらめきの小瓶">星のきらめきの使い道</h2>
${tbl('個数', '交換できる物', row('1個', '三国のモグハウスの近くへワープ（南サンドリア・バストゥーク鉱山区・ウィンダス水の区）') + row('5個', '助手を1週間雇う／だいじなもの「貯ギル箱」') + row('10個', [nl('ワークス腐葉土'), nl('ワークス練り餌'), nl('ワークス撒き餌')].join('・')) + row('15個', [nl('ワークス肥料'), nl('ワークスオイル')].join('・') + '／だいじなもの「カニマネキ」「またたく招待状」') + row('30個', nl('オーバーオール')) + row('1〜11個', a('mogmonster.html#cheer', 'モンスターの応援') + 'を切り替える'))}
<p class="same">${a('mogmonster.html', 'モンスター飼育84種の育て方と応援')}${a('garden.html', '栽培（植木鉢）でとれる物')}${a('helm.html', '採集でとれる物')}${a('daily.html', '毎日・毎週やる事')}</p>
<p class="note">「FF11用語辞典」のモグガーデン・畑・木立・鉱脈・池・海・肥料・アシスタントの記事が元です。プレイヤーの報告を集めた物なので、抜けや、もう出なくなった物があるかもしれません。公式では確かめていません。</p>`);

  // ── モンスター飼育
  const byJa = new Map(M.map(m => [m.ja, m])), ml = n => { const m = byJa.get(n); if (!m) { miss.push(n); return esc(n); } return `<a href="#m${m.ki}">${esc(n)}</a>`; };
  const next = new Map(); for (const m of M) for (const f of m.from) { if (!next.has(f.p)) next.set(f.p, []); next.get(f.p).push(m.ja); }
  const grow = m => (m.from.length ? m.from.map(f => (f.food ? `${ml(f.p)}に<b>${il(f.food)}</b>をあげる（成長度${f.st}から）${f.d ? `。または、約${f.d}日育てる` : ''}` : `${ml(f.p)}を約${f.d}日育てる`)).join('<br>') : '最初からこの姿で迎える');
  const T = m => { const g = v => m.touch.map((x, i) => (x === v ? TOUCH[i] : '')).filter(Boolean).join('・'); return g('◎') ? `<b>${g('◎')}</b>${g('○') ? `（次に${g('○')}）` : ''}` : g('○') ? `${g('○')}（少し喜ぶ）` : '喜ぶ触り方は無い'; };
  const F = m => { const g = v => Object.entries(m.like).filter(([, x]) => x === v).map(([k]) => k.replace(/系$/, '')).join('・'); return g('◎') ? `<b>${g('◎')}</b>` : g('○') || '特に無い'; };
  const C = m => { const c = cheers(m); return line('自分に', c.own.map(esc).join('、')) + line('フェイスに', c.fel.map(esc).join('、')) + (DIF[m.ja] ? `<div class="nl">※${DIF[m.ja]}</div>` : ''); };
  const mrow = m => `<div class="r" id="m${m.ki}"><div class="c-n"><b>${esc(m.ja)}</b><small>${esc(m.en)}</small></div><div class="c-fx">${line('育て方', grow(m))}${next.has(m.ja) ? line('次の姿', next.get(m.ja).map(ml).join('・')) : ''}${line('触り方', T(m))}${line('好きな餌', F(m))}${C(m)}${line('採れる物', ils(m.loot))}${line('命を絶つと', ils(m.kill))}${m.shop ? line('思い出で店に並ぶ', il(m.shop)) : ''}</div></div>`;
  // 効果から選ぶ：同じ効果の応援を、大きい順に
  const eff = k => { const o = new Map(); for (const m of M) for (const s of cheers(m)[k]) { const x = /^(.*?)([+-]?\d+)(%?)(.*)$/.exec(s); if (!x) { miss.push(m.ja + s); continue; } const n = x[1].replace(/ボーナス$/, ''); if (!o.has(n)) o.set(n, []); o.get(n).push([+x[2], x[2] + x[3], m.ja]); } return [...o].sort((x, y) => y[1].length - x[1].length || x[0].localeCompare(y[0], 'ja')).map(([n, l]) => row(esc(n), l.sort((x, y) => y[0] - x[0]).map(([, v, ja]) => `${ml(ja)}<small> ${v}</small>`).join('・'))).join(''); };
  const R = [[2, 15, 10000, 1000, '『サクラちゃんと不思議な匙』', ''], [3, 20, 20000, 3000, '『サクラちゃんと幻影の泉』', '同時に2体。飼育場に入れる'], [4, 40, 40000, 5000, '『サクラちゃんと呪縛の手綱』', ''], [5, 60, 80000, 7000, '『サクラちゃんとクポフリートの秘宝』', '同時に3体'], [6, 80, 160000, 9000, '『サクラちゃんとサボテン兵団』', ''], [7, 100, 320000, 11000, '『サクラちゃんと魔境の聖杯』', '同時に4体']];
  const kn = n => { const e = [...KI].find(([, x]) => x.ja === n); if (!e) { miss.push(n); return esc(n); } return kl(e[0]); };
  const FOOD = [['根菜', 'サンドリアカロット、デラックスカロット、ブルーピース、日輪の種子、ムーンカロット、ヴォンプカロット、ゼーガムカロット、バードック、ポポトイモ、イエロージンセン、霊芝、アガリクス、サンゴタケ、シャクリタケ'], ['種・果物', 'ミリオンコーン、ロンフォールマロン、パインナッツ、妖精のリンゴ、ヤグードチェリー、どんぐり、デーツ、ロイヤルグレープ、胡桃、ドラゴンフルーツ、キトロン、ペルシコス、サルタオレンジ、ウォーターメロン'], ['草', 'モコ草、ボヤーダ苔、大ボヤーダ苔、赤モコ草、ラテーヌキャベツ、バタリア菜、ナパ、パパカ草、サンダーメロン、青浮草、赤浮草、カザムがらし、ハバネロ'], ['液体', '蒸留水、アーリマンの涙、魔物の血、獣人の血、ポーション、聖水、アクアムルスム、合成獣の血、エリクサー、蜜酒、甘茶、アンブロシア、アムリタ'], ['水産物', 'バストアサーディン、キュス、コーラルバタフライ、ノーブルレディ、デニズアナス、三眼魚、ビビキースラッグ、ビビキーアーチン'], ['肉', '野兎の肉、大羊の肉、レッサーチゴー、腐肉、コカトリスの肉、龍の肉、タブナジア羊レバー、野牛の肉、特大獣肉、麝香牛肉、ハイドラの肉、ギャブラスの肉、野猪の肉、ケルベロスの肉'], ['クリスタル', '炎の塊、氷の塊、風の塊、土の塊、雷の塊、水の塊、光の塊、闇の塊、北玉、東玉、南玉、西玉、酸性腐葉土、アルカリ腐葉土']];
  page('mogmonster.html', `モンスター飼育${M.length}種の育て方と応援の効果｜モグガーデン`, `FF11のモグガーデンで育てられるモンスター${M.length}種の一覧。どの餌で何に育つか、喜ぶ触り方、好きな餌、採れる物、チャチャルンの応援の効果をまとめました。経験値やキャパシティポイントなど、効果からも選べます。`,
    `<p class="crumb">${a('', 'トップ')} › ${a('moggarden.html', 'モグガーデン')} › モンスター飼育</p><h1>モンスター飼育の育て方と応援 <span class="cnt">${M.length}種</span></h1>
<p class="lead">モグガーデンで育てたモンスターから「思い出」をもらうと、自分とフェイスを強くする「応援」が使えるようになります。</p>
<nav class="bands"><a href="#rule">始め方と決まり</a><a href="#rank">ランク</a><a href="#cheer">効果から選ぶ</a><a href="#food">餌の種類</a>${[1, 2, 3, 4, 5, 6, 7].map(r => `<a href="#r${r}">ランク${r}<span>${M.filter(m => m.rank === r).length}</span></a>`).join('')}</nav>
<h2 id="rule" data-a="モンスター飼育の始め方・チャチャルン・飼育場・モンスターの思い出・Monster Rearing">始め方と決まり</h2>
${tbl('知りたい事', '答え', row('始める条件', `${a('moggarden.html#rank', '畑・木立・鉱脈・池・海のランク')}の合計が20以上で、助手のススルンを雇った事があること。Green Thumb Moogle から「子羊を放ってみるクポ」を受け、「悲しむだけじゃだめクポ」まで終えます。`) + row('1日にできる事', '1体につき、触る・餌をあげる・アイテムを採る、を1回ずつ。日本時間の0時に戻ります。') + row('育ち方', '飼育方針を「成長第一」にすると、毎日育ちます。成長度は★3つまでです。決まった餌をあげて「体を激しくゆすっている」と出たら、入り直すと次の姿になっています。いつ変わるかは運もあります（変わる確率は、2025年7月に2倍になりました）。') + row('姿を変えたくない時', '飼育方針を「穏やかな日々」にすると、育つのが止まり、機嫌が少しずつ良くなります。それでも、決まった餌をあげると姿が変わる事があります（2016年11月から）。姿が変わる餌はあげないでおきます。') + row('1日に迎えられる数', '始めは1日1体。ランク4が増えた時に2体、ランク7が増えた時に3体までになりました。あと何体呼べるかは、Chacharoon の「新たなモンスターを飼育する」の一番上に出ます。') + row('別れる時', '「元いた場所に送り返す」と、お礼をもらえる事があります。「やむなく命を絶つ」と、下の一覧の品が手に入る事があります。どちらも、そのモンスターは戻りません。') + row('思い出のもらい方', '触る・餌をあげる・採る、のどれかで、たまにもらえます。子どもの姿は、成長度が★☆になってからです。') + row('応援の使い方', 'Chacharoon に話して選びます。使えるのは1つだけで、切り替えるたびに星のきらめきが1〜11個いります（育てにくい物ほど多い）。') + row('機嫌が一番良い時', '「心が光に満ち溢れる」になると、採っても機嫌が下がりません。喜ぶ触り方をすると、星のきらめきももらえます。この状態の子が、闇の子より多い日は、庭の全部のモンスターの機嫌と満足が上がります（逆なら下がります）。') + row('機嫌が一番悪い時', '「心が闇に支配される」になると、庭のほかの場所でも採れなくなります。漂流物だけは拾えます。星のきらめきを使って治しますが、治すたびに、次に要る数が増えます。迎えてから2日間は、この状態になりません。'))}
<h2 id="rank" data-a="モンスター飼育のランク">ランクを上げる</h2>
<p>「モンスターに触る」を下の回数だけしたら、${a('moggarden.html#rank', 'ほかの場所と同じ')}ように本を買います。</p>
<div class="tw"><table class="grid"><tr><th>ランク</th><th>触る回数</th><th>だいじなもの</th><th>ギル</th><th>同盟戦績</th><th>増える物</th></tr>${R.map(([r, n, g, s, k, e]) => `<tr><th>${r}</th><td>${n}回</td><td>${kn(k)}</td><td>${g.toLocaleString()}</td><td>${s.toLocaleString()}</td><td>${e}</td></tr>`).join('')}</table></div>
<h2 id="cheer" data-a="チャチャルンの応援・応援の効果・Cheer">応援を効果から選ぶ</h2>
<h3>自分に付く効果</h3>${tbl('効果', '応援（大きい順）', eff('own'))}
<h3>フェイスに付く効果</h3>${tbl('効果', '応援（大きい順）', eff('fel'))}
<h2 id="food" data-a="モンスターの餌・飼育の餌">餌の種類</h2>
${tbl('種類', '入る物', FOOD.map(([k, l]) => row(k, l.split('、').map(nl).join('・'))).join(''))}
<h2 id="list">モンスターの一覧</h2>
${fbox('mgm')}${tbl('モンスター', '育て方・触り方・応援・採れる物', [1, 2, 3, 4, 5, 6, 7].map(r => { const l = M.filter(m => m.rank === r); return `<div class="band" id="r${r}" data-band="ランク${r}">ランク${r} <span>${l.length}件</span></div>${l.map(mrow).join('')}`; }).join(''), 'mgm')}
<p class="same">${a('moggarden.html', 'モグガーデンの始め方と採れる物')}${a('trust.html', 'フェイス')}${a('exp.html', 'レベル上げと経験値')}</p>
<p class="note">「FF11用語辞典」のモンスター飼育・チャチャルンの応援の記事が元で、FFXIclopedia（<a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener" target="_blank">CC BY-SA 3.0</a>）と突き合わせました。次の姿に育つ餌と喜ぶ触り方は${M.length}種とも、応援の効果は${M.length - Object.keys(DIF).length}種で一致しました。「思い出で店に並ぶ」は FFXIclopedia だけが元です。始め方と決まり・餌の一覧は、<a href="http://forum.square-enix.com/ffxi/threads/35234" rel="noopener" target="_blank">公式フォーラムの説明</a>とバージョンアップの告知（2014〜2025年）でも確かめました。モンスターごとの育て方・触り方・採れる物は、公式には出ていません。</p>`);
  if (miss.length) console.log('モグガーデン：見つからない名前', [...new Set(miss)].join('、'));
  return { urls: [`${ORIGIN}/moggarden.html`, `${ORIGIN}/mogmonster.html`], count: M.length, tile: tile(`${BASE}moggarden.html`, 'モグガーデン（始め方・採れる物）', G.seed.length, '庭', 'ex') + tile(`${BASE}mogmonster.html`, 'モンスター飼育（育て方・応援の効果）', M.length, '育', 'ex') };
}
