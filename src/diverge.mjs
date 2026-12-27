// デュナミス～ダイバージェンス～ → divergence.html（2026-12-27・Addness fc1958b6）
// 元：用語辞典 36771・36772・36847・36933・37019・36788・37427・37428 と BG Wiki の Category:Dynamis_-_Divergence。Aurix の品ぞろえは FFXIclopedia の品ごとの記事（src/obtain.json）から拾う。
//     割れた所・片方だけの所は、その場所に書く。ドロップ率・勝ち方は載せない。入る条件の細かい所は contents.html#divergence、破片と闇の防具の数は relic-reforge.html に置き、ここには写さない。
import fs from 'node:fs'; import path from 'node:path';
const S = t => `<span class="nl">（${t}）</span>`, JI = S('用語辞典だけが元'), BG = S('BG Wiki だけが元');
// ボス12体の名前は、称号の付く条件（src/title_change.json）とも同じ。ヴォルト装備は用語辞典 36794・36861・36991・37035 と FFXIclopedia で突き合わせた
// [エリア, 英名, 部位, 強化する武器, WAVE1のボス, 場所, WAVE2のボス, 種族, WAVE3のボス, 種族, 場所, 胴装備, 共有が開く時刻, 石像, 青い目, 緑の目, 首の素材のジョブ]
const Z = [
  ['サンドリア〔Ｄ〕', "San d'Oria", '両足', 'エンピリアン', "Overseer's Tombstone", '北サンドリアへの門', 'Halphas', 'オーク族', 'Disjoined Elvaan', 'エルヴァーン', '北サンドリアへの門', 'ヴォルトダブレット', '偶数の時の0分（0:00・2:00…）', 'Corporal Tombstone', '魔法のダメージが25%増え、物理は75%減る', '物理のダメージが25%増え、魔法は75%減る', '白赤ナ竜学'],
  ['バストゥーク〔Ｄ〕', 'Bastok', '両手', 'ミシック・エルゴン', "Mu'Sha Effigy", '商業区への通路', "Ka'Rho Fearsinger", 'クゥダフ族', 'Disjoined Galka', 'ガルカ', '南グスタベルグへの出口の前', 'ヴォルトハーネス', '偶数の時の30分（0:30・2:30…）', 'Lithicthrower Image', '火・風・雷・光の属性が、ほとんど効かない', '氷・土・水・闇の属性が、ほとんど効かない', '戦モシ暗侍忍'],
  ['ウィンダス〔Ｄ〕', 'Windurst', '頭', 'レリック', 'Evincing Idol', '水の区への通路', 'Fii Pexu the Eternal', 'ヤグード族', 'Disjoined Tarutaru', 'タルタル', '天の塔の前', 'ヴォルトオーベール', '奇数の時の0分（1:00・3:00…）', 'Incarnation Icon', '近くからの攻撃が効きにくい' + S('BG Wiki は「近接のダメージが半分」'), '遠くからの攻撃が効きにくい' + S('BG Wiki は「遠隔と魔法のダメージが3分の2」'), '黒狩召青風'],
  ['ジュノ〔Ｄ〕', 'Jeuno', '両脚', 'イオニック', 'Impish Golem', '大公宮の謁見の間の前', 'Obstatrix', 'ゴブリン族', 'Disjoined Mithra', 'ミスラ', 'ジュノ上層への出口の前', 'ヴォルトジュポン', '奇数の時の30分（1:30・3:30…）', 'Impish Statue', '範囲攻撃の巻き込みが、100分の1くらいになる（狙った1体には、ふつうに効く）', '睡眠・石化・ヘヴィ・バインドが効かない' + S('BG Wiki は「弱体魔法が全部効かない」'), '獣吟コか踊剣'],
];
const NM = [['戦士・暗黒騎士', 'Ravager', 'Fighter', 'Hoplite', 'Berserker'], ['モンク・からくり士', 'Mendicant', 'Brother', 'Combatant', 'Fistfighter'], ['白魔道士・召喚士', 'Priest', 'Healer', 'Orisha', 'Vivifier'], ['黒魔道士・風水士', 'Invoker', 'Magus', 'Magian', 'Arcanomancer'], ['赤魔道士・魔導剣士', 'Warlock', 'Shaman', 'Prognosticator', 'Defiler'], ['シーフ・踊り子', 'Cutpurse', 'Pickpocket', 'Ruffian', 'Vandal'], ['ナイト・竜騎士', 'Stalwart', 'Chevalier', 'Champion', 'Banneret'], ['獣使い・狩人', 'Hunter', 'Domesticator', 'Empath', 'Animist'], ['吟遊詩人・侍', 'Minstrel', 'Joculator', 'Minnesinger', 'Flautist'], ['忍者・青魔道士', 'Kagemusha', 'Assassin', 'Spy', 'Operative'], ['コルセア・学者', 'Canoneer', 'Freebooter', 'Privateer', 'Buccaneer']];
const JOBS = '戦モ白黒赤シナ暗獣吟狩侍忍竜召青コか踊学風剣'; // 結晶 9846〜9867 は、この順に1ジョブ1つ（説明の文「大戦士の力」…で確かめた）
export function writeDiverge({ SITE, ROOT, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }) {
  const bad = t => { throw new Error('ダイバージェンス：' + t); };
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, rel = 'divergence.html';
  const by = new Map(); for (const [i, x] of items) if (x.ja && !by.has(x.ja)) by.set(x.ja, i);
  const il = s => { const i = by.get(s); if (!i) bad('品が無い ' + s); return a(`item/${i}.html`, esc(s)); }, ii = i => il((items.get(i) || bad('品が無い ' + i)).ja);
  const ti = new Map([...fs.readFileSync(path.join(DATA, 'titles.lua'), 'utf8').matchAll(/\[(\d+)\] = \{id=\d+,en="([^"]*)",ja="([^"]*)"/g)].map(m => [m[2], [m[1], m[3]]]));
  const title = en => { const t = ti.get(en); if (!t) bad('称号が無い ' + en); return a(`titles.html#r-${t[0]}`, esc(t[1])); };
  const zone = (z, name) => { const f = path.join(SITE, 'maps', z + '.html'); if (!fs.existsSync(f) || !fs.readFileSync(f, 'utf8').includes(name)) bad('エリアが合わない ' + z + name); return a(`maps/${z}.html`, name); };
  const zl = fs.readFileSync(path.join(DATA, 'zones.lua'), 'utf8'), kl = fs.readFileSync(path.join(DATA, 'key_items.lua'), 'utf8');
  for (const r of Z) if (!zl.includes(`ja="デュナミス-${r[0]}"`)) bad('エリアが無い ' + r[0]);
  const ki = s => { if (!kl.includes(`ja="${s}"`)) bad('だいじなものが無い ' + s); return `「${s}」`; };
  const g = (h, rows) => `<div class="tw"><table class="grid"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const st = (h, rows) => `<div class="tw"><table class="grid stack"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map((x, i) => `<td data-h="${h[i + 1]}"><span>${x}</span></td>`).join('')}</tr>`).join('')}</table></div>`; // スマホでは1件ずつの箱に積む
  const dl = (h1, h2, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${rows.map(([x, t]) => `<div class="r"><div class="c-n"><b>${x}</b></div><div class="c-fx">${t}</div></div>`).join('')}</div>`;
  // Aurix の品ぞろえ：品ごとの記事の「Aurix only stocks …」の文から、エリアと条件を拾う
  const ob = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/obtain.json'), 'utf8'));
  const shop = (ids, medal, re) => { const m = Z.map(() => []); for (const i of ids) { const t = JSON.stringify(ob[i] || ''); if (!t.includes(`1 [[${medal}]]`) || !re.test(t)) bad(`Aurix の条件が変わった ${i}`); const n = Z.map((r, k) => (t.includes(`Dynamis - ${r[1]} (D)`) ? k : -1)).filter(k => k >= 0); if (!n.length) bad('エリアが拾えない ' + i); n.forEach(k => m[k].push(i)); } return m; };
  const range = (s, e) => Array.from({ length: e - s + 1 }, (_, k) => s + k);
  const neck = shop(range(9868, 9874), "Beastmen's Medal", /have entered/), cry = shop(range(9846, 9867), "Kindred's Medal", /cleared the .*Wave 1 Boss/), arm = shop([...range(9830, 9841), 9843, 9773], "Demon's Medal", /cleared the .*Wave 2 Boss/);
  Z.forEach((r, k) => { const j = cry[k].map(i => JOBS[i - 9846]).sort().join(''); if (j !== [...r[16]].sort().join('')) bad(`結晶のジョブが用語辞典と合わない ${r[0]} ${j}`); });
  const full = Object.fromEntries([...JOBS].map((x, i) => [x, ['戦士', 'モンク', '白魔道士', '黒魔道士', '赤魔道士', 'シーフ', 'ナイト', '暗黒騎士', '獣使い', '吟遊詩人', '狩人', '侍', '忍者', '竜騎士', '召喚士', '青魔道士', 'コルセア', 'からくり士', '踊り子', '学者', '風水士', '魔導剣士'][i]]));
    const html = head(`デュナミス～ダイバージェンス～の進み方と戦利品｜WAVE・石像の目の色・占有と共有の違い｜${SITE_SHORT}`, 'FF11のデュナミス～ダイバージェンス～（デュナミス〔Ｄ〕）のまとめ。占有と共有の違い、時間の延ばし方、WAVEごとのボスとNM、4エリアの石像の目の色、Aurixの出し方、勲章と替えられる物を表にしました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ${a('contents.html', 'バトルコンテンツ')} › デュナミス～ダイバージェンス～</p><h1>デュナミス～ダイバージェンス～の進み方と戦利品</h1>
<p class="lead">石像から出る敵を倒しながら、WAVE1から順に進むバトルコンテンツです。レリック装束の「+2」「+3」、ジョブ専用の首と武器の素材、ヴォルト装備を取りに行きます。</p>
<nav class="bands"><a href="#area">エリア別の目当て</a><a href="#type">占有と共有</a><a href="#wave">WAVEの流れ</a><a href="#time">時間</a><a href="#statue">石像の目の色</a><a href="#aurix">Aurix</a><a href="#nm">ボスとNM</a><a href="#drop">戦利品</a><a href="#medal">勲章と交換</a><a href="#bonus">週のボーナス</a></nav>
<h2 id="area" data-a="ダイバージェンスのエリア・サンドリア〔Ｄ〕・バストゥーク〔Ｄ〕・ウィンダス〔Ｄ〕・ジュノ〔Ｄ〕">エリア別の目当て</h2>
${st(['エリア', 'レリック装束の部位', '首の素材（結晶）のジョブ', 'WAVE3のボスが関わる武器', 'ヴォルト装備'], Z.map(r => [r[0], r[2], [...r[16]].map(x => full[x]).join('・'), r[3], il(r[11]) + 'の一式']))}
<ul><li>レリック装束の胴は、4つのエリアの全部が要ります。条件と素材の数は、${a('relic-reforge.html', 'レリック装束を「+2」「+3」にする素材')}にあります。</li><li>「+3」の条件になる敵100体は、エリアごとに数えます。2026年1月からは、Squadron の敵1体で2体分進みます${BG}。</li><li>「武器」は、最終段階まで強化した${a('rema.html', 'レリック・ミシックなどの武器')}を、さらに強化する時の条件です。WAVE3のボスを倒すか、ボスにダメージを与えてポイントをためます。どのジョブで行ってもかまいません${JI}。</li></ul>
<h2 id="type" data-a="ダイバージェンスの占有・ダイバージェンスの共有・占有エリア・Enigmatic Footprints・空虚な砂時計・再突入">占有と共有の違い</h2>
${st(['', '占有', '共有'], [
    ['入口', 'Enigmatic Footprints #1', 'Enigmatic Footprints #2'],
    ['人数', '3〜18人。パーティかアライアンスで入る', '1人から。入る手続きは1人ずつ'],
    ['進める所', 'WAVE3まで', 'WAVE2のボスまで。倒すと、全員が外に出る'],
    ['時間', '60分から始まり、最大120分まで延ばせる', '開いてから60分。延ばせない'],
    ['次に入れる時', '前に入ってから60時間後', '地球時間の0時を過ぎた後'],
    ['途中から入る', 'できない', '残り5分になるまでできる'],
    ['戦利品と条件', 'ボスを初めて倒す人がいると、個人ごとの報酬を全員がもらえる' + JI, '敵を取ったパーティだけの物。よそのパーティがボスを倒しても、自分の条件は進まない' + BG],
  ])}
<ul><li>待ち時間は、占有と共有で別々に数えます。占有を終えてすぐ、共有に入れます${JI}。</li><li>占有の60時間を過ぎると、過ぎた時間の5分の1が${ki('空虚な砂時計')}にたまります。ためられるのは60時間分までで、次の待ち時間を短くするのに使えます。</li><li>どちらも、フェイスを呼べます。途中で出たい時は、入るともらえる「黒い砂時計」を使います。</li><li>入口は、${zone(230, '南サンドリア')}・${zone(234, 'バストゥーク鉱山区')}・${zone(239, 'ウィンダス石の区')}・${zone(243, 'ル・ルデの庭')}です。初めて入るまでの条件は、${a('contents.html#divergence', 'バトルコンテンツの入口')}に書いています。</li></ul>
<h3 id="open">共有が開く時刻（地球時間）</h3>
${dl('エリア', '開く時刻', Z.map(r => [r[0], r[12]]))}
<p class="note">時刻は、用語辞典だけが元です。2時間ごとに開く事と、エリアが30分ずつずれる事は、公式の告知にもあります。</p>
<h2 id="wave" data-a="ダイバージェンスの進み方・WAVE1・WAVE2・WAVE3・ウェーブ・Squadron・Regiment・Volte・魔法陣・Circle">WAVEの流れ</h2>
<ol><li><b>WAVE1</b>：石像に見つかると、獣人の Squadron が出てきます。ボスも石像です。</li><li><b>WAVE2</b>：WAVE1のボスを倒すと、残った敵が消えて、強くなった石像と Regiment に替わります。ボスは獣人で、モグハウスの前にいます。</li><li><b>WAVE3（占有だけ）</b>：WAVE2のボスを倒すと、石像の代わりに、属性の魔法陣（Fire Circle など）と、フォモルの Volte の組が並びます。</li></ol>
<ul><li>Volte の組には、隊長が1体ずついます。隊長は、ジョブ専用の武器を持っています。</li><li>魔法陣は、こちらから手を出すまで何もしません。戦い始めると、「Disjoined Elvaan ???」のように「???」の付いたNMが出て、魔法陣を壊すと消えます。Aurix が出ることもあります。</li><li>魔法陣を壊すと、WAVE3のボスが弱くなり、その属性を吸収しなくなります${JI}。</li><li>獣人や Volte が呼んだペットは、本体を倒すと消えます。</li></ul>
<h3 id="lv">敵のレベル</h3>
${g(['WAVE', 'ふつうの敵', 'NM・隊長', 'ボス'], [['WAVE1', '127', '129', '132'], ['WAVE2', '134', '137', '139'], ['WAVE3', '142', '146', '149']])}
<p class="note">レベルは、BG Wiki だけが元です。</p>
<h2 id="time" data-a="ダイバージェンスの時間延長・石像 1分・滞在時間">時間の延ばし方（占有だけ）</h2>
<ul><li>はじめは60分。WAVE1とWAVE2で、石像を1体倒すたびに1分延びます。</li><li>WAVE1・WAVE2のボスを倒すと、「30分から、そのWAVEの石像で延ばした分を引いた時間」が延びます。</li><li>つまり、石像を何体倒しても、1つのWAVEで延びるのは30分です。2回で60分、合わせて120分が上限です。WAVE3では延びません。</li></ul>
${g(['石像', '石像の分', 'ボスの分', '合計'], [0, 10, 20, 30].map(n => [`${n}体`, `${n}分`, `${30 - n}分`, '30分']))}
<h2 id="statue" data-a="石像の目の色・青い目・緑の目・赤い目・無色の石像・${Z.map(r => r[13]).join('・')}">石像の目の色</h2>
<p>目の色は、戦っていない間、青と緑に入れ替わります。見つかった時の色で、出てくる獣人の耐性が決まります。効き方は、エリアごとに違います。</p>
${dl('エリア（石像の名前）', '出てくる獣人の耐性', Z.map(r => [`${r[0]}<br><span class="nl">${esc(r[13])}</span>`, `<b>青</b>：${r[14]}<br><b>緑</b>：${r[15]}`]))}
<p>赤と、無色の石像もあります。</p>
${dl('ほかの目', '出てくる物', [['赤', 'NM（下の<a href="#nm">一覧</a>）。置かれている場所は決まっています。'], ['無色', 'ふつうの敵と、Aurix。青と緑の石像のうち、1体だけが無色に替わります。']])}
<ul><li>見つかる前に、石像を1回の攻撃で壊すと、獣人は出てきません。</li><li>BG Wiki では、青と緑のどちらにも、逆にダメージが増える所があります。バストゥーク〔Ｄ〕は、減らない方の4つの属性が30%増え、ジュノ〔Ｄ〕は、青で50%、緑で20%増えます。用語辞典には書いてありません。</li></ul>
<h2 id="aurix" data-a="Aurixの倒し方・オーリクス・無色の石像・Aurixの出し方">Aurix（ゴブリン族）の出し方</h2>
<ul><li>WAVE1とWAVE2では、無色の石像から出ます。無色の石像は、エリアに1体だけです。WAVE3では、魔法陣から出ます。</li><li>HPを減らすと、逃げます。減ったHPは、同じWAVEの間は、次に出た時も戻りません。逃げるのは2回までで、3回目で倒し切れます${S('回数は用語辞典だけが元')}。</li><li>何もしなくても、2〜3分で逃げます${S('分の数は BG Wiki だけが元')}。</li><li>WAVEが変わると、HPは元に戻ります${JI}。</li><li>無色の石像を1回の攻撃で壊して、Aurix を出さなかった時は、次の無色の石像が出ません。そのWAVEでは、もう Aurix を倒せなくなります${JI}。</li><li>まだ Aurix を倒したことのない人がいると、その人数分だけ、認識票か勲章を全員が多くもらえます${JI}。</li></ul>
<h2 id="nm" data-a="ダイバージェンスのNM・ダイバージェンスのボス・${Z.flatMap(r => [r[4], r[6], r[8]]).map(esc).join('・')}・Leader・Commander・ヴォルト装備">ボスとNM</h2>
${st(['エリア', 'WAVE1のボス（石像）', 'WAVE2のボス', 'WAVE2のボスが落とす胴装備', 'WAVE3のボス（フォモル）'], Z.map(r => [r[0], `${esc(r[4])}<br><span class="nl">${r[5]}</span>`, `${esc(r[6])}（${r[7]}）<br><span class="nl">モグハウスの前</span>`, il(r[11]), `${esc(r[8])}（${r[9]}）<br><span class="nl">${r[10]}</span>`]))}
<p class="note">ボスの場所は、用語辞典だけが元です。BG Wiki は、WAVE2のボスを「モグハウスの所」とだけ書いています。</p>
<h3 id="leader">赤い目の石像から出るNM</h3>
<p>WAVE1では名前の後ろに「Leader」、WAVE2では「Commander」が付きます（「Ravager Leader」など）。</p>
${st(['ジョブ', ...Z.map(r => r[0])], NM)}
<h3 id="title">ボスを倒した時の称号</h3>
${st(['エリア', 'WAVE1', 'WAVE2', 'WAVE3'], Z.map(r => [r[0], ...['Trespasser', 'Infiltrator', 'Dominator'].map(t => title(`Dynamis-${r[1]} [D] ${t}`))]))}
<h2 id="drop" data-a="ダイバージェンスの戦利品・錆びた認識票・黒ずんだ認識票・古びた認識票・英雄の結晶・英雄の大結晶・黒の残魂・闇の残魂・ヴォルトキャップ">WAVEごとの戦利品</h2>
${dl('WAVE', '落とす物', [
    ['WAVE1', `${il('錆びた認識票')}・${il('獣人勲章')}・${il('英雄の結晶')}・${il('英雄の大結晶')}・レリック装束の破片`],
    ['WAVE2', `${il('黒ずんだ認識票')}・${il('獣神勲章')}・${il('英雄の結晶')}・${il('英雄の大結晶')}・闇の防具・ヴォルト装備`],
    ['WAVE3', `${il('古びた認識票')}・${il('魔神勲章')}・${il('黒の残魂')}・${il('闇の残魂')}・「朽ちた」武器の素材${JI}`],
  ])}
<ul><li>破片と闇の防具は、頭・両手・両脚・両足が<a href="#area">エリアの部位</a>の物です。胴の物は、どのエリアでもNMが落とします。</li><li>破片と闇の防具は、倒した敵のジョブに合う物が出ます。</li><li>ヴォルト装備は、胴だけがWAVE2のボス、ほかの部位はNMが落とします。WAVE1のNMも落とすと書いた英語の資料があります。${il('ヴォルトキャップ')}は、落とすエリアが、資料によってジュノ〔Ｄ〕とウィンダス〔Ｄ〕に分かれています。</li><li>${il('英雄の大結晶')}は、WAVE1とWAVE2のNM（Leader・Commander）が落とします${S('FFXIclopedia だけが元')}。</li><li>WAVE3の${il('魔神勲章')}は隊長、${il('闇の残魂')}はNMが落とします${JI}。</li><li>認識票と勲章は、<a href="#aurix">Aurix</a>も落とします。</li></ul>
<h2 id="medal" data-a="獣人勲章の交換・獣神勲章の交換・魔神勲章の交換・Aurixの交換・勲章・ジョブ専用の首の素材・ジョブ専用武器の素材・朽ちた・結晶・ラトラナジュ・レリックアダマン">勲章と替えられる物</h2>
<p>ル・ルデの庭（G-8）の「???」から出る Aurix に渡します。認識票100枚は、同じWAVEの勲章1枚になります（錆びた→獣人、黒ずんだ→獣神、古びた→魔神）。</p>
${dl('渡す勲章', 'もらえる物と、並ぶ条件', [
    [`${il('獣人勲章')} 3枚`, `レリック装束の破片1個。そのエリアに入ったことのあるジョブの物だけ`],
    [`${il('獣人勲章')} 1枚`, `首の素材1個（下の表）。そのエリアに入ると並びます。${il('レリックアダマン')}1個にも替えられ、こちらはどのエリアでもかまいません`],
    [`${il('獣神勲章')} 3枚`, `闇の防具1個。WAVE1のボスを倒したジョブの物だけ`],
    [`${il('獣神勲章')} 1枚`, `ジョブの結晶1個（下の表）。WAVE1のボスを倒すと並びます`],
    [`${il('魔神勲章')} 1枚`, `「朽ちた」武器の素材1個（下の表）。WAVE2のボスを倒すと並びます`],
  ])}
<p>${il('ラトラナジュ')}もWAVE1のボスを倒すと並びますが、渡す勲章は、BG Wiki が獣神勲章1枚、FFXIclopedia が獣人勲章1枚に分かれています。</p>
<h3 id="neck">首の素材と結晶</h3>
${dl('エリア', '並ぶ物', Z.map((r, k) => [r[0], `<b>首の素材</b>：${neck[k].map(ii).join('・')}<br><b>結晶</b>：${cry[k].map(i => `${ii(i)}（${full[JOBS[i - 9846]]}）`).join('・')}`]))}
<p>首と結晶は、同じエリアの物とは限りません。どの組み合わせで何が作れるかは、品のページの「使い道」にあります。</p>
<h3 id="arm">武器の素材</h3>
${dl('エリア', 'WAVE2のボスを倒すと並ぶ物', Z.map((r, k) => [r[0], arm[k].map(ii).join('・')]))}
<p class="note">首の素材と武器の素材のエリアは、FFXIclopedia の品ごとの記事だけが元です。結晶のエリアは、用語辞典のジョブの表とも合いました。</p>
<h2 id="bonus" data-a="ダイバージェンスの週替わりボーナス・お宝ボーナス・Aurixの耳より情報">週のボーナス</h2>
<ul><li>1週間に1つのエリアで、WAVE1とWAVE2の認識票と勲章が、出やすくなります。ふつうの敵からも、勲章が出ることがあります。</li><li>順番は、サンドリア→バストゥーク→ウィンダス→ジュノです${S('用語辞典の順番は、BG Wiki が元')}。月曜の0時、コンクェストの集計の時に替わります。</li><li>今のエリアは、ル・ルデの庭（G-8）の Aurix に「Aurixの耳より情報！」を聞くと分かります。</li></ul>
<p class="same">${a('contents.html#divergence', '入るまでの条件')}${a('dynamis.html', 'デュナミスの進め方（〔Ｄ〕の付かない方）')}${a('relic-reforge.html', 'レリック装束を+2・+3にする素材')}${a('gear/divergence.html', 'ダイバージェンスの装備一覧')}${a('augment.html#oboro', 'ジョブ専用の武器と首の強化')}${a('rema.html', 'レリック・ミシックなどの武器')}${a('sortie.html', 'ソーティ')}${a('omen.html', 'オーメン')}</p>
<p class="note">「FF11用語辞典」と <a href="https://www.bg-wiki.com/ffxi/Category:Dynamis_-_Divergence" rel="noopener" target="_blank">BG Wiki</a> を突き合わせました。Aurix の品ぞろえは、<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>（<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の品ごとの記事から拾っています。片方だけが元の所と、資料が割れている所は、その場所に書いています。ゲームの中では確かめていません。</p></main>` + foot;
  const nNm = new Set(NM.flatMap(r => r.slice(1))).size, nCry = cry.flat().length, nArm = new Set(arm.flat()).size, nNeck = neck.flat().length;
  if (nNm !== 44 || nCry !== 22 || nArm !== 14 || nNeck !== 7) bad(`数が合わない NM${nNm} 結晶${nCry} 武器${nArm} 首${nNeck}`); // NM＝11組×4エリア、結晶＝22ジョブ
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: nNm + 12, tile: tile(`${BASE}${rel}`, 'ダイバージェンスのボスとNM', nNm + 12, '裂', 'ex') };
}
