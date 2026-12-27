// クエストの一覧（オファーリスト）に出ない頼まれごと → subquest.html（2026-12-27・Addness fc1958b6）
// 元：用語辞典 759・5487・30672・31505・31506・31527・13682・7910・5927・7048（獣人財宝）・1345・1346（海図）・14842（不思議な煌き）・23731（称号占い）・5991（虚ろなる闇の調査）・10280（再生の石）・4314 と、FFXIclopedia の Side Quests の各ページ。
// 両方で合った事だけを書く。片方だけの事には※（用語辞典だけ）・†（FFXIclopediaだけ）を付ける。食い違う事は書かない（サハギン扉のマス目・海賊の海図の制限時間・山師の海図のマス目・調律輪の洞窟の入口）
import fs from 'node:fs'; import path from 'node:path';
import { readLua } from './lua.mjs';
const T = [ // 獣人財宝：エリア・マス目・曜日・[品, 落とす敵, 場所]・財宝だけの装備
  ['ユタンガ大森林', 'H-6', '風', [['人魚の木乃伊の頭', 'Brook Sahagin', '海蛇の岩窟'], ['人魚の木乃伊の体', 'Spring Sahagin', '海蛇の岩窟'], ['人魚の木乃伊の手', 'Creek Sahagin', 'ユタンガ大森林'], ['人魚の木乃伊の尾', 'Seww the Squidlimbed（NM）', '海蛇の岩窟']], 'マーメイドリング'],
  ['ヨアトル大森林', 'E-8', '雷', [['死のマントル', 'Tonberry Cutter', 'ウガレピ寺院'], ['死のグローブ', 'Tonberry Harrier', 'ウガレピ寺院'], ['死のファウント', 'Tonberry Hexer', 'ヨアトル大森林'], ['死のベンチレーター', 'Bisque-heeled Sunberry（NM）', 'ヨアトル大森林']], 'ビッターイヤリング'],
  ['西アルテパ砂漠', 'L-7', '土', [['シフートの弓', 'Antican Hoplomachus', '西アルテパ砂漠'], ['シフートの共鳴箱', 'Antican Signifer', '流砂洞'], ['シフートの弦', 'Antican Aedilis', '流砂洞'], ['シフートの調律輪', 'Hastatus XI-XII（NM）', '流砂洞']], 'サンドマント']];
const FLOWER = ['アスフォデル', 'アマリリス', 'カーネーション', 'カサブランカ', 'カトレア', 'スイートウィリアム', 'スノーリリー', 'ダリア', 'ファレノプシス', 'マーガレット', 'ライラック', 'レインリリー'];
const idsOf = items => { const m = new Map(); for (const [id, x] of items) if (x.ja && !m.has(x.ja)) m.set(x.ja, id); return n => { if (!m.has(n)) throw new Error('頼まれごと：品が無い ' + n); return m.get(n); }; };
// 品のページの「使い道」と「入手方法」に出す分
export function subUse({ items, esc, BASE }) {
  const id = idsOf(items), M = new Map(), a = (h, t) => `<a href="${BASE}subquest.html#${h}">${t}</a>`, add = (n, p) => M.set(id(n), `<h2 id="subuse">使い道（クエストの一覧に出ない頼まれごと）</h2><p>${p}</p>`);
  for (const [z, pos, day, l, eq] of T) for (const [n] of l) add(n, `${a('treasure', '獣人の財宝さがし')}で使います。${l.filter(x => x[0] !== n).map(x => `<a href="${BASE}item/${id(x[0])}.html">${esc(x[0])}</a>`).join('・')}とそろえて、${day}曜日に${z}（${pos}）の Peddlestox に渡します。`);
  add('海賊の海図', `バルクルム砂丘（F-9）の ??? に渡すと、${a('chart', 'レベル20制限の戦い')}が始まります。3人までです。`);
  add('山師の海図', `ブブリム半島の東の海岸の ??? に渡すと、${a('chart', '約3分間の釣り')}が始まります。`);
  add('モブリンオイル', `ハルブーンの1枚目の地図（J-8）の ??? に渡すと、だいじなもの${a('key', '「パワーリスト」')}がもらえます。`);
  for (const n of FLOWER) add(n, `${a('flower', '段差を越えるワープ')}に使えます。北グスタベルグ・バタリア丘陵・ガルレージュ要塞の光る地面に渡します。渡した花は無くなります。`);
  return { size: M.size, ids: [...M.keys()], html: i => M.get(i) || '' };
}
export function writeSubquest({ SITE, DATA, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const rel = 'subquest.html', id = idsOf(items), a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, il = n => (hasPage(id(n)) ? a(`item/${id(n)}.html`, esc(n)) : esc(n));
  const Z = [...readLua(path.join(DATA, 'zones.lua')).values()], z = n => { if (!Z.some(x => x.ja === n)) throw new Error('頼まれごと：エリアが無い ' + n); const x = Z.filter(x => x.ja === n).find(x => fs.existsSync(path.join(SITE, 'maps', x.id + '.html'))); if (!x) return esc(n); return a(`maps/${x.id}.html`, esc(n)); };
  const K = new Map([...readLua(path.join(DATA, 'key_items.lua')).values()].map(k => [k.ja, k.id])), page = {}; for (const f of fs.readdirSync(path.join(SITE, 'ki'))) for (const m of fs.readFileSync(path.join(SITE, 'ki', f), 'utf8').matchAll(/data-id="(\d+)"/g)) page[m[1]] = f;
  const kl = n => { const i = K.get(n); if (!i || !page[i]) throw new Error('頼まれごと：だいじなものが無い ' + n); return a(`ki/${page[i]}#r-${i}`, esc(n)); };
  const q = (k, en, ja) => a(`quest/${k}.html#r-${encodeURIComponent(k + ':' + en)}`, ja);
  const g = (h, rows) => `<div class="tw"><table class="grid stack"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
  // 長い文は表にしない（スマホで縦に割れ、PCで横にはみ出す）。印章BFの一覧と同じ、1件ずつの並びにする
  const rows = (h, l) => `<div class="tbl simple2">${l.map(r => `<div class="r"><div class="c-n"><b>${r[0]}</b></div><div class="c-fx">${r.slice(1).map((x, i) => `<div><small>${h[i]}</small> ${x}</div>`).join('')}</div></div>`).join('')}</div>`;
  const key = [
    [kl('カザム行き飛空艇パス'), 'ジュノとカザムの間の飛空艇に乗れる', `${z('ジュノ港')}（I-7†）の Guddal に、${il('山砦の箱のカギ')}・${il('獣人都市の箱のカギ')}・${il('鉱山の箱のカギ')}を渡す。または148,000ギルを払う。${kl('星唄の煌めき【一奏】')}があれば、カギは Curio Vendor Moogle から1本2,500ギルで買える`],
    [kl('ムーンゲートパス'), 'ロ・メーヴの月の扉を、いつでも開けられる', `${z('ロ・メーヴ')}の月の扉の奥にある ??? を調べる。扉が開くのは、満月の日の18時から6時まで。持っている人に開けてもらってもよい`],
    [kl('侯国騎士団長のカギ'), '礼拝堂の扉を1人で開けられる', `${il('海獅子の紋章のカギ')}と${il('珊瑚の紋章のカギ')}を、${z('タブナジア地下壕')}（I-10）の Quelveuiat に渡す。先に${q('other', "A Hard Day's Knight", '「タブナジア侯国騎士団」')}を終えておく※`],
    [kl('パワーリスト'), 'ハルブーンのレバーの扉を1人で開けられる', `ハルブーンのトロールが落とす${il('モブリンオイル')}を、${z('ハルブーン')}の1枚目の地図（J-8）の ??? に渡す。落とすのは見破りを持たないトロール※`],
    [kl('魔法の天文盤'), 'エルディーム古墳の仕掛けの扉を1人で開けられる', `${z('ウィンダス水の区')}の北側（F-8）の Churano-Shurano から、10,000ギルで買う`],
    [kl('加工された棒切れ'), 'ジャグナー森林〔Ｓ〕の木の門（H-7）を開けられる。ほかの人も一緒に通れる', `${z('ジャグナー森林〔Ｓ〕')}（H-7）の門を2回調べてから、見張り台の上の ??? を調べる。場所は E-11・F-8・F-10・G-9・H-10 など。途中でエリアを出ると、門を調べる所からやり直し`],
    [il('サハギンのカギ'), '海蛇の岩窟の奥の扉を1回開けられる', '<a href="#sahagin">下の手順</a>で作ってもらう'],
    [kl('バリスタライセンス'), 'バリスタの公式の試合に出られる', '<a href="#ballista">下の手順</a>で、3つの国を回る。所属国のランク3から']];
  const treas = T.map(([area, pos, day, l, eq]) => [`${z(area)}（${pos}）`, `${day}曜日`, l.map(([n, m, w]) => `${il(n)}（${esc(m)}・${esc(w)}）`).join('、'), il(eq)]);
  const html = head(`クエストの一覧に出ない頼まれごと｜カザムのパス・獣人の財宝・海図・扉のカギ｜${SITE_SHORT}`, 'FF11で、クエストの一覧に出ないサブクエストのまとめ。カザム行き飛空艇パス、ムーンゲートパス、ハルブーンやエルディーム古墳の扉を1人で開けるカギ、サハギンのカギ、獣人の財宝さがし、海賊の海図と山師の海図、花で段差を越えるワープ、マウラの称号占いのやり方。', `${ORIGIN}/${rel}`, '')
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ${a('quest/index.html', 'クエスト')} › 一覧に出ない頼まれごと</p><h1>クエストの一覧に出ない頼まれごと</h1>
<p class="lead">受けてもクエストの一覧（オファーリスト）に載らない、小さなクエストのまとめです。サブクエストとも呼びます。載っていないので、途中で忘れやすく、名前でも探しにくい物です。</p>
<nav class="bands"><a href="#key">パスと扉のカギ</a><a href="#sahagin">サハギンのカギ</a><a href="#ballista">バリスタ</a><a href="#treasure">獣人の財宝</a><a href="#chart">海図</a><a href="#flower">花のワープ</a><a href="#etc">そのほか</a></nav>
<h2 id="key" data-a="カザムパス・カザム パス 取り方・ムーンゲートパス・ハルブーン 扉・エルディーム古墳 扉・礼拝堂 扉・ジャグナーの鍵・Airship pass for Kazham">パスと、扉を開けるカギ</h2>
${rows(['できる事', '手に入れ方'], key)}
<h2 id="sahagin" data-a="サハギンのカギ・サハギン扉・Sahagin Key・Hurr the Betrayer">サハギンのカギの作り方</h2>
<ol><li>${z('ノーグ')}（H-9）の Gimb に話す。</li><li>${z('海蛇の岩窟')}（I-14）の金貨の扉に${il('獣人金貨')}を渡して開ける。金貨は無くならない†。初めての時は、扉を何度か調べてからにする。</li><li>奥（H-11）の Bou the Righteous に話す。この後で岩窟を出ると、もう一度話す所からになる。</li><li>${il('獣人銀貨')}で銀貨の扉（N-14†）を開け、奥（H-3）の Hurr the Betrayer に話す。</li><li>${il('ノーグ貝')}と、言われた方の貨幣（${il('獣人ミスリル貨')}3枚か、獣人金貨1枚）を渡す。</li></ol>
<p>2回目からは、銀貨の扉の奥の Hurr the Betrayer に話すだけです。カギは使うと壊れ、扉は内側から開きません※。</p>
<h2 id="ballista" data-a="バリスタライセンス・バリスタの始め方・Ballista License・コンフリクト監督">バリスタライセンスの取り方</h2>
<ol><li>自分の国の担当者に話し、ほかの2つの国への手紙をもらう。</li><li>ほかの国で、指導者に会ってから、その国の担当者に話す。2つの国で同じ事をする。</li><li>自分の国に戻り、指導者に会ってから、担当者に話す。</li></ol>
${g(['国', '担当者', '指導者に会う場所'], [['サンドリア', `Excenmille（${z('北サンドリア')} D-9†）`, `${z('ドラギーユ城')}（I-9）の謁見の間`], ['バストゥーク', `Invincible Shield（${z('大工房')} G-8†）`, '大工房の大統領の部屋'], ['ウィンダス', `Mhabi Molkot（${z('天の塔')}）`, '天の塔の受付の Kupipi に話す']])}
<p>一度取れば、所属国を変えても取り直しは要りません。</p>
<h2 id="treasure" data-a="獣人財宝・獣人の財宝・宝探し・Peddlestox・お宝ゴブリン・Beastmen Treasure・人魚の木乃伊・マーメイドリング・ビッターイヤリング・サンドマント">獣人の財宝さがし</h2>
<ol><li>その地方の獣人が落とす品を、4つそろえる。</li><li>決まった曜日（ヴァナ・ディールの曜日）に出てくるゴブリンの Peddlestox に渡す。地図に印が付く。</li><li>${il('つるはし')}を持って印の場所へ行く。??? は、すぐそばまで近づかないと出ない。地図をいちばん大きくして探す。</li><li>??? につるはしを渡すと、ギルと、獣人の貨幣・種・宝石などが出る。</li></ol>
${rows(['出てくる曜日', '集める品', '出ることがある装備'], treas)}
<p>NMの品のほかは、なかなか落ちません。装備も、必ず出るわけではありません。</p>
<h2 id="chart" data-a="海賊の海図・山師の海図・海図クエスト・アルバトロスリング・ペンギンリング・Pirate's Chart・Brigand's Chart">海図を使う2つの頼まれごと</h2>
<p>海図は、セルビナの Zaldon に魚を渡す${q('other', 'Inside the Belly', '「ハラキリ」')}などでもらえます。</p>
${rows(['場所', 'する事', 'もらえる物'], [[il('海賊の海図'), `${z('バルクルム砂丘')}（F-9）の ???`, `3人まで・レベル20制限。始まってすぐに少しだけ釣りができ、${il('タルタル式投網')}か${il('ミスラ式投網')}が釣れることがある。その後に出る Heike Crab・Beach Monk・Houu the Shoalwader を倒す。3体とも百烈拳を使う`, `箱から4つ。1つは必ず${il('アルバトロスリング')}。まれに${il('メルクリウスクリス')}※`], [il('山師の海図'), `${z('ブブリム半島')}の東の海岸の ???`, '約3分の間に釣りをする。竿とエサを持っていく。箱が釣れたら開ける。プギルが釣れることもある。レベル20制限は、渡した人だけ', `箱の中身。${il('ペンギンリング')}が出ることもある`]])}
<p>どちらも、近くを走り回る Goblin Bounty Hunter を先に倒しておきます。強化は始まる時に消えますが、食事は残ります。</p>
<h2 id="flower" data-a="不思議な煌き・花のワープ・リコポディウム・Lycopodium・Sparkling Light・段差のワープ・ガルレージュ要塞 2門">花で段差を越えるワープ</h2>
<ol><li>過去の世界で、光る地面を見つめているリコポディウムに話す。3か所とも、それぞれで話しておく。</li><li>今の世界の同じ場所で、光る地面に花を渡す。段差の向こうへ飛べる。花は無くなる。</li></ol>
${g(['話す場所', '今の世界で越えられる所'], [[`${z('北グスタベルグ〔Ｓ〕')}（F-9）`, '西と東を分ける段差（滝の上と下）'], [`${z('バタリア丘陵〔Ｓ〕')}（F-5）`, 'ボスディン氷河へ抜ける段差'], [`${z('ガルレージュ要塞〔Ｓ〕')}（E-8）`, '2つ目の門の奥']])}
<p>使える花：${FLOWER.map(il).join('・')}</p><p>カモミールやリコポディウムの花は使えません。</p>
<h2 id="etc" data-a="称号占い・Emila・再生の石・フェザー・ハラヘニャー・食事を消す・Parike-Poranke・虚ろなる闇の調査・タクティクスパール">称号占い・再生の石など、そのほか</h2>
${rows(['場所', 'する事'], [['称号占い', `${z('マウラ')}（G-9）の Emila`, `言われた称号を付けた人と2人でパーティを組み、三国にいる決まった相手に会う。相手は${z('サンドリア港')}（G-7）の Perdiouvilet、${z('バストゥーク港')}（J-7）の Brita、${z('ウィンダス水の区')}の北側（E-10）の Dabido-Sorobido。料理がもらえる`], ['虚ろなる闇の調査', '各国のランデブーポイント', `${a('fellow.html', 'フェロー')}との親密度35から。プロミヴォンの入口でフェローを呼び、45分の間に ??? を調べる。${il('タクティクスパール')}がもらえる。コンクェストの集計ごとに1回`], [kl('再生の石'), z('アットワ地溝'), `パラダモの丘のまわりに出る Luminant を調べ、石が消える前（約5分）に頂上の Cradle of Rebirth を調べる。フェザーがもらえ、早く着くほど良い物になる†`], ['食事の効果を消す', `${z('ジュノ下層')}（H-8）の Parike-Poranke`, `${il('ギサールの野菜')}を1つ渡すと、食事の効果を消してくれる`]])}
<h2 id="link">別のページにまとめた物</h2>
<p class="same">${a('travel.html#outpost', '補給クエストとアウトポストのワープ')}${a('subjob.html', 'サポートジョブの取り方')}${a('chocobo.html', 'チョコボ育成')}${a('fellow.html', 'フェロー')}${a('sealbf.html', '品を渡して入るバトルフィールド')}${a('quest/index.html', 'クエストの一覧')}</p>
<p class="note">「FF11用語辞典」と <a href="https://ffxiclopedia.fandom.com/wiki/Category:Side_Quests" rel="noopener" target="_blank">FFXIclopedia</a>（<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の2つで合った事を書いています。※は用語辞典だけ、†は FFXIclopedia だけにある事です。ゲームの中では確かめていません。</p></main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], tile: tile(`${BASE}${rel}`, 'クエストの一覧に出ない頼まれごと', key.length + T.length + 2 + 3 + 4, '頼', 'ex') };
}
