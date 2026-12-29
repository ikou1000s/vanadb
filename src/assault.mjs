// アサルトのページ（mission/assault.html）に足す説明と、作戦ごとの1行（2026-12-25・Addness fc1958b6）
// 元：src/assault.json（tools/assault/make.mjs）。階級・昇進試験・勤務評価は用語辞典 4999・昇進試験の各記事、交換の点数は 作戦戦績 の記事と公開データ
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
const RK = ['二等傭兵', '一等傭兵', '上等傭兵', '傭兵長', '伍長', '軍曹', '曹長', '特務曹長', '少尉', '中尉', '大尉'];
const SAN = ['1時間（3時間）', '1時間30分（4時間）', '2時間（5時間）'];
const EN = ['', 'Private First Class', 'Superior Private', 'Lance Corporal', 'Corporal', 'Sergeant', 'Sergeant Major', 'Chief Sergeant', 'Second Lieutenant', 'First Lieutenant', 'Captain'];
// 昇進試験でする事（要る物だけ。くわしい手順は用語辞典へ）
const EX = ['', '[[インプの翼]]を1つ渡す', 'ワジャーム樹林・バフラウ段丘・ゼオルム火山・カダーバの浮沼のどこかに出る Warhorse Hoofprint を調べる', 'アトルガン白門（G-5）の Nafiwaa からフラスコを5つもらい、ワジャーム樹林の4か所とバフラウ段丘の1か所で水をくんで、調合する。成功したら、エリアを替えて、ヴァナ時間の次の日になってから Abquhbah に話す', 'もう一度 Warhorse Hoofprint を探し、もらった発信機を置く', '[[シュトラッチ]]（白門の茶屋で1,500ギル）を持って、ナシュモとカダーバの浮沼（I-10）へ行く', '後輩の訓練を手伝うミニゲームを3つ（腕立て伏せ・腹筋・ランニング）', 'エジワ蘿洞で、フェアリーリングを2つ以上育てる（エリアを替えて、ヴァナ時間の0時を過ぎてから取る）', '[[アトルガン黄金貨]]3枚と[[アトルガン霊銀貨]]6枚（試験1つに2枚。失敗するとまた要る）を払い、試験を3つ受ける。途中で、トロール・マムージャ・ラミアが落とす装備品か獣人製品を1つ渡す（合成で作った物は不可）', '[[アトルガン黄金貨]]を5枚使い、3つの実習を受ける（ヴァナ時間の1日に1つずつ。失敗したら、地球時間で1分たてばやり直せる）。全部終えたら、ヴァナ時間の翌日の15時〜17時に Abquhbah に話す', '50の作戦を全部成功させ、アトルガンミッションを最後まで終えてから、Abquhbah に話す'];
const AREA = [['ルジャワン霊窟', 'アズーフ島監視哨', 'カダーバの浮沼'], ['マムージャ兵訓練所', 'マムージャ監視哨', 'バフラウ段丘'], ['レベロス風穴', 'ハルブーン監視哨', 'ゼオルム火山'], ['ペリキア', 'ドゥブッカ島監視哨', 'カダーバの浮沼'], ['イルルシ環礁', 'イルルシ環礁監視哨', 'アラパゴ暗礁域'], ['ナイズル島', 'ナイズル島監視哨', 'アルザダール海底遺跡群']];
export function assaultParts({ ROOT, DATA, SITE, items, hasPage, esc, BASE }) {
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'assault.json'), 'utf8')), UN = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'assault_unknown.json'), 'utf8')), miss = [], ids = new Map(), zs = new Map();
  for (const [id, it] of items) if (it.ja && (!ids.has(it.ja) || (!hasPage(ids.get(it.ja)) && hasPage(id)))) ids.set(it.ja, id);
  for (const [id, z] of readLua(path.join(DATA, 'zones.lua'))) if (z.ja && !zs.has(z.ja)) zs.set(z.ja, id);
  const il = id => (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(items.get(id).ja)}</a>` : esc(items.get(id).ja));
  const tx = s => esc(s).replace(/\[\[([^\]]+)\]\]/g, (_, n) => { const id = ids.get(n); if (id == null) { miss.push(n); return n; } return il(id); });
  const zone = n => { const id = zs.get(n); if (id == null) { miss.push(n); return esc(n); } return `<a href="${BASE}maps/${id}.html">${esc(n)}</a>`; };
  const q = i => `<a href="${BASE}quest/whitegate.html#r-${encodeURIComponent('whitegate:Promotion: ' + EN[i])}">昇進試験</a>`;
  const row = (no, h) => { const o = D.op[no]; if (!o) return h; const add = [`<b>目標</b>${esc(o[1])}${o[3] ? `・戦闘：${o[3]}` : ''}`]; if (o[0] >= 0) add.push(`<b>階級</b>${RK[o[0]]}から`); let r = h; if (o[2]) r = r.replace(/<small class="acq1 mf"><b>報酬<\/b>作戦戦績 [^<]*<\/small>/, ''), add.push(`<b>戦績</b>${esc(o[2])}`); return add.map(x => `<small class="acq1 mf">${x}</small>`).join('') + r; };
  const tbl = (hd, rows) => `<div class="tw"><table class="grid"><tr>${hd.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</table></div>`;
  const tb2 = (x, y, l) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${x}</div><div class="c-fx">${y}</div></div>${l.map(([a, b]) => `<div class="r"><div class="c-n"><b>${a}</b></div><div class="c-fx">${b}</div></div>`).join('')}</div>`;
  const top = `<p class="lead">アトルガン白門の公務代理店で作戦を1つ選び、作戦の場所へ行ってこなします。1人から6人で入れます。参加の条件は、全員がLv50以上です（公式のコンテンツガイド）。一覧の「すすめのレベル」は目安です。フェイスは呼べません。</p>
<p class="same"><a href="#flow">流れ</a><a href="#rank">傭兵階級と昇進試験</a><a href="#point">作戦戦績</a><a href="#shop">交換できる品</a><a href="#box">宝箱と鑑定</a><a href="#list">作戦の一覧</a></p>
<h2 id="flow" data-a="アサルトの流れ・アサルトの始め方・公務代理店・監視哨・皇国軍認識票・アサルト参加証・帰還の幻灯">アサルトの流れ</h2>
<ol><li>公務代理店で「皇国軍認識票」をもらい、作戦を選んで「アサルト参加証」と引き換えます。認識票は地球時間の1日に1枚ずつ増え、3枚までたまります（「星唄の煌めき【三奏】」があると10分に1枚）。5つの場所の作戦50と、ナイズル島踏査指令（1層だけでよい）を全部成功させた中尉か大尉は、Rytaal に話すと4枚までになります。</li><li>六門院から、作戦の場所の近くの監視哨へ飛びます。監視哨の「移送の幻灯」を先に調べておきます。参加証があると無料で飛べますが、その時は監視哨の門から外へ出られません。</li><li>1人が、監視哨の不滅隊員に皇国軍戦績50を払ってリーダーになり、入口の Runic Seal を調べて入ります。この時、レベルの上限を50・60・70・制限なしから選びます。</li><li>目標をこなすと「帰還の幻灯」が出ます。時間のうちにこれを調べて、初めて成功です。いっしょに出る宝箱 Ancient Lockbox は、先に開けておきます。</li></ol>
${tbl(['作戦の場所', '監視哨', '監視哨のあるエリア'], AREA.map(([a, b, c]) => [zone(a), esc(b), zone(c)]))}
<h2 id="rank" data-a="傭兵階級・階級を上げる・勤務評価・昇進試験・山猫大尉・大尉・Mercenary Rank・サンクションの時間">傭兵階級と昇進試験</h2>
<p>初めての作戦に成功すると5、2回目からは1、勤務評価がたまります。合計25になると、サラヒム・センチネルの Naja Salaheem か Abquhbah から昇進試験を受けられます。新しく受けられる5つの作戦を1回ずつ成功させると、ちょうど25です。</p>
${tb2('階級', '昇進試験でする事', RK.map((r, i) => [`${i + 1}. ${r}`, `${i ? `${q(i)}：${tx(EX[i])}` : '傭兵会社に入った時の階級'}<div><small>サンクションの長さ</small> ${SAN[i] || '2時間30分（6時間）'}</div>`]))}
<p class="note">大尉になると、六門院などの「移送の幻灯」と、アルザダール海底遺跡群の拝観料が無料になります。魔笛を蛮族に奪われている間は、無料でも、作戦の参加証が無いと六門院から飛べません。サンクションの長さのかっこの中は、皇国が魔笛を持っている時です。だいじなもの「星唄の煌めき【三奏】」があれば、一等傭兵から中尉までの昇進試験は、受けられる状態になった後、三国の Curio Vendor Moogle から1,000ギルでバッジを買って済ませられます。</p>
<h2 id="point" data-a="作戦戦績・アサルトポイント・Assault Points・作戦戦績の計算・初回ボーナス">作戦戦績の決まり</h2>
<p>下の一覧の「戦績」は、全員分の合計です。1〜3人なら3で割った数が、1人分になります。作戦の場所ごとに別々にたまります。</p>
${tbl(['合計', '1〜3人', '4人', '5人', '6人'], [[3000, 1000, 900, 800, 700], [3300, 1100, 990, 880, 770], [3600, 1200, 1080, 960, 840], [4000, 1333, 1200, 1067, 934]].map(r => r.map(x => x.toLocaleString())))}
<ul><li>その作戦の初めての成功は5割増し、リーダーは1割増し、初めての成功でリーダーなら6割5分増しです。</li><li>失敗しても100もらえます。</li></ul>
<h2 id="shop" data-a="作戦戦績の交換品・アサルトの交換品・謎の証文・アミール装束・イギト装束・ペルワン装束">作戦戦績で交換できる品</h2>
<p>どの場所の戦績でも、${'だいじなもの「謎の証文」'}（サルベージに入る品）を500で交換できます。「盟-アヴゼン」と「盟-メネジン」（3,000）は、キャンペーンの時だけ並びます。</p>
${tb2('場所', '品と、要る戦績', D.shop.map((l, i) => { const g = new Map(); for (const [id, p] of l) if (!/^盟/.test(items.get(id).ja)) (g.get(p) || g.set(p, []).get(p)).push(il(id)); return [esc(AREA[i][0]), [...g].sort((a, b) => a[0] - b[0]).map(([p, x]) => `<div><small>${p.toLocaleString()}</small> ${x.join('・')}</div>`).join('')]; }))}
<h2 id="box" data-a="Ancient Lockbox・アサルトの宝箱・不確定アイテム・鑑定・鑑定屋・Drahbah・Chochoroon・Memeroon・ストーム装備・アサルトの装備・？？？リング・？？？グローブ">宝箱と鑑定</h2>
<p>目標をこなすと、宝箱 Ancient Lockbox が出ます。薬などのほかに、「？？？リング」のような不確定アイテムが出る事があります。鑑定屋に渡すと、本当の品に変わります。何になるかは、どの作戦で手に入れたかで絞られます。</p>
<ul><li>不確定アイテムは、作戦のすすめのレベル以上で入った時だけ出ます（英語の資料だけが元）。</li><li>戦利品は、外に出ると消えます。「帰還の幻灯」を調べる前に分けます（英語の資料だけが元）。</li><li>鑑定した品がRareで、もう持っている時は、消えてしまいます。先にしまうか、手放しておきます（用語辞典だけが元）。</li></ul>
${tbl(['鑑定屋', '場所', '鑑定料'], [['Drahbah', 'アトルガン白門（F-6）', '500ギル'], ['Chochoroon', 'アルザビ（G-10）', '50ギル。ビシージで捕虜になっている間は使えません'], ['Memeroon', 'ナシュモ（G-9）', '500ギル']])}
<h3 id="unknown">作戦ごとの、鑑定で出る装備</h3>
<p>その作戦の「当たり」の装備です。ここに無い、ふつうの装備や品になる事もあります。</p>
${tb2('作戦', '不確定アイテムと、出る装備', UN.flatMap(([a, l]) => l.map(([op, xs]) => [`${esc(op)}<br><small>${esc(a)}</small>`, xs.map(([q, ys]) => `<div><small>${esc(q)}</small> ${ys.map(y => tx('[[' + y + ']]')).join('・')}</div>`).join('')])))}
<p>ナイズル島では、不確定アイテムを落としたNMが、外のエリアで落とす装備になります。くわしくは<a href="${BASE}nyzul.html#unknown">ナイズル島のページ</a>にあります。</p>
<h2 id="list">作戦の一覧</h2>`;
  const note = '<p class="note">「目標」「戦績」と、上の説明は「FF11用語辞典」のアサルト・傭兵階級・昇進試験・作戦戦績・不確定アイテムと各作戦の記事が元です。レベルの上限・宝箱・鑑定料・大尉の特典は、公式のコンテンツガイドとも照らしました。鑑定で出る装備は、FFXIclopedia（CC BY-SA 3.0）の装備の記事とも、作戦が一致しています。ゲームの中では確かめていません。</p>';
  if (miss.length) console.log('アサルト：見つからない名前', [...new Set(miss)].join('、'));
  return { row, top, note };
}
