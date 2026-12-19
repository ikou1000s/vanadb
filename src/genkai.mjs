// 限界突破クエスト（レベル50→99） → genkai.html（2026-12-20 クロド。「限界突破」で出るのがジュノのクエスト一覧だけ、「レベル上限」は0件だったため）
// 元は FF11用語辞典の 限界突破クエスト 1000 と各クエスト（5・7・10・12・1002・10166・7906・10167・14757・14758・29083・29084・20006・21136・22245・24818・25828・25735）、証 14478～14495・14795・14796、香味石 25733。公式では確かめていない（ページに注記）。推測で足さない。
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
// 獣神印章を渡す相手 [国, [[NPC, エリア, 座標, 目印]]]（4つの組から1人ずつ。目印は自分の言葉）
const SEAL = [
  ['サンドリア', [['Raminel', '南サンドリア', '巡回', '町を走る配達の少年'], ['Sobane', '南サンドリア', 'D-6', '料理長の妻'], ['Taurette', '北サンドリア', 'F-7', '兄を心配する少女'], ['Maloquedil', '北サンドリア', 'J-8', '息がくさい青年'], ['Sheridan', 'サンドリア港', 'H-10', '就職に迷う青年'], ['Fontoumant', 'サンドリア港', 'H-10', '商会の倉庫番の老人'], ['Brifalien', 'サンドリア港', 'H-8', '必殺技を持つ「副隊長」の子供'], ['Rugiette', 'サンドリア港', 'J-8', '魔法屋の姉妹の妹']]],
  ['バストゥーク', [['Babenn', 'バストゥーク鉱山区', 'J-6', 'パルブロ鉱山を初期に開いた人'], ['Gwill', 'バストゥーク商業区', 'E-11', 'ダルザックの家の留守番'], ['Brygid', 'バストゥーク商業区', 'K-9', 'ローブにサブリガを合わせる女性'], ['Kaede', 'バストゥーク港', 'J-5', 'ミスリル銃士の妹'], ['Hilda', 'バストゥーク港', 'E-6', '鉱山の事故で夫を亡くした女性'], ['Naji', '大工房', 'J-8', '有名な門番'], ['Raibaht', '大工房', 'G-8', '無口な研究者'], ['Lucius', '大工房', 'I-9', '魔法の研究を進める男性']]],
  ['ウィンダス', [['Koru-Moru', 'ウィンダス石の区', 'E-7', '魔法人形の改造の第一人者'], ['Koko Lihzeh', 'ウィンダス水の区', '北側 K-6', '頭の良さそうなミスラの子'], ['Naiko-Paneiko', 'ウィンダス水の区', '南側 C-11', 'ネタを見抜く編集長'], ['Kerutoto', 'ウィンダス水の区', '南側 J-8', '瞑想が仕事の女性'], ['Shanruru', 'ウィンダス港', 'H-5', '仲間外れにされている子'], ['Boizo-Naizo', 'ウィンダス森の区', 'H-10', '帽子の話で怒る男性'], ['Sola Jaab', 'ウィンダス森の区', 'K-10', 'カエル好きの女性'], ['Kupipi', '天の塔', '入って北東の部屋', 'ロランベリー好きの女性']]],
  ['セルビナかマウラ', [['Mathilde', 'セルビナ', 'H-9', '記憶を失った人妻'], ['Vobo', 'セルビナ', 'I-7', 'かくれんぼが得意なガルカの子'], ['Melyon', 'セルビナ', 'I-9', '羊を飼い始めた老人'], ['Gabwaleid', 'セルビナ', 'H-9', '魚に詳しい弟子'], ['Celestina', 'マウラ', 'G-8', 'セルビナに婚約者がいる女性'], ['Ekokoko', 'マウラ', 'F-9', '小さな町長'], ['Bihoro-Guhoro', 'マウラ', 'G-9', '海賊に詳しい男性'], ['Jikka-Abukka', 'マウラ', 'H-9', 'モンスターの手下になりたい子供']]]];
// 証を落とすモンスター（主な物）[ジョブ, 証, [[モンスター, エリア…]], 戦う場所]
const H = 'ホルレーの岩峰', W = 'ワールンの祠', B = 'バルガの舞台', Q = 'ク・ビアの闘技場', O = '宣託の間', GOB = ['グスタフの洞門', 'テリガン岬', 'イフリートの釜', 'オンゾゾの迷路', 'クフタルの洞門'];
const PROOF = [
  ['戦士', '偉大な戦士の証', [['Goblin Mercenary', ...GOB], ['Orcish Dreadnought', 'ダボイ', '修道窟'], ['Ancient Quadav', 'ベドー', 'クゥルンの大伽藍'], ['Jotunn Gatekeeper', 'デルクフの塔上層'], ['Antican Triarius', '流砂洞']], H],
  ['モンク', '偉大なモンクの証', [['Orcish Champion', 'ダボイ', '修道窟'], ['Yagudo Flagellant', 'オズトロヤ城'], ['Jotunn Hallkeeper', 'デルクフの塔上層'], ['Shore Sahagin', '海蛇の岩窟']], B],
  ['白魔道士', '偉大な白魔道士の証', [['Goblin Alchemist', ...GOB, 'ソ・ジヤ'], ['Lagoon Sahagin', '海蛇の岩窟']], B],
  ['黒魔道士', '偉大な黒魔道士の証', [['Sapphire Quadav', 'ベドー', 'クゥルンの大伽藍'], ['Antican Quaestor', '流砂洞'], ['Yagudo Prelate', 'オズトロヤ城'], ['Tonberry Jinxer', 'ヨアトル大森林'], ['Tonberry Maledictor', 'ウガレピ寺院'], ['Tonberry Imprecator', '怨念洞']], H],
  ['赤魔道士', '偉大な赤魔道士の証', [['Hover Tank', 'ウガレピ寺院'], ['Magic Pot', 'デルクフの塔上層'], ['Demonic Doll', 'デルクフの塔上層'], ['Magic Flagon', 'ロ・メーヴ'], ['Ruby Quadav', 'クゥルンの大伽藍']], W],
  ['シーフ', '偉大なシーフの証', [['Goblin Bandit', 'テリガン岬', 'イフリートの釜', 'オンゾゾの迷路', 'クフタルの洞門'], ['Platinum Quadav', 'ベドー', 'クゥルンの大伽藍'], ['Tonberry Shadower', 'ヨアトル大森林'], ['Tonberry Pursuer', 'ウガレピ寺院'], ['Tonberry Trailer', '怨念洞']], W, '倒しても落とさず、シーフの「ぬすむ」で取ります。'],
  ['ナイト', '偉大なナイトの証', [['Orcish Protector', '修道窟'], ['Darksteel Quadav', 'ベドー', 'クゥルンの大伽藍'], ['Antican Antesignanus', '流砂洞']], Q],
  ['暗黒騎士', '偉大な暗黒騎士の証', [['Doom Soldier', 'グスタフの洞門', 'トライマライ水路', 'テリガン岬'], ['Doom Guard', 'グスタフの洞門']], Q],
  ['獣使い', '偉大な獣使いの証', [['Goblin Shepherd', 'グスタフの洞門', 'テリガン岬', 'イフリートの釜', 'オンゾゾの迷路'], ['Goblin Tamer', 'クフタルの洞門'], ['Jotunn Wildkeeper', 'デルクフの塔上層']], W],
  ['吟遊詩人', '偉大な吟遊詩人の証', [['Yagudo Conductor', 'オズトロヤ城'], ['Coastal Sahagin', '海蛇の岩窟']], Q],
  ['狩人', '偉大な狩人の証', [['Orcish Farkiller', 'ダボイ', '修道窟'], ['Jotunn Wallkeeper', 'デルクフの塔上層'], ['Antican Aedilis', '流砂洞']], H],
  ['侍', '偉大な侍の証', [['Blood Demon', 'ズヴァール城外郭'], ['Gore Demon', 'ズヴァール城外郭'], ['Yagudo Templar', 'オズトロヤ城']], O],
  ['忍者', '偉大な忍者の証', [['Yagudo Assassin', 'オズトロヤ城'], ['Tonberry Chopper', 'ヨアトル大森林'], ['Tonberry Stabber', 'ウガレピ寺院'], ['Tonberry Slasher', '怨念洞']], O],
  ['竜騎士', '偉大な竜騎士の証', [['Orcish Dragoon', 'ダボイ', '修道窟'], ['Delta Sahagin', '海蛇の岩窟']], O],
  ['召喚士', '偉大な召喚士の証', [['Tonberry Dismayer', 'ウガレピ寺院'], ['Tonberry Beleaguerer', '怨念洞'], ['Yagudo Avatar', 'オズトロヤ城']], B]];
// 専用のクエスト [ジョブ, クエスト, 先に要るクエスト, 受ける相手と場所, 証, 落とすモンスター, 相手]
const OWN = [
  ['青魔道士', '不滅', '変容', [['Waoud', 'アトルガン白門', 'J-10']], '偉大な青魔道士の証', [['Mamool Ja Mimicker', 'ワジャーム樹林', 'マムーク'], ['Mamool Ja Strapper', 'ワジャーム樹林', 'マムーク'], ['Mamool Ja Bounder', 'ワジャーム樹林', 'マムーク']], 'Raubahn', '証はアトルガン白門（L-8）の Imperial Whitegate に渡します。'],
  ['コルセア', '海路の果てに', 'やがて海霧の夜に翔ぶ', [['難破船の中の「???」', 'アラパゴ暗礁域', 'H-10']], '偉大なコルセアの証', [['Merrow Icedancer', 'アラパゴ暗礁域'], ['Merrow Shadowdancer', 'アラパゴ暗礁域'], ['Lamia Fatedealer', 'カダーバの浮沼']], 'Qultada', '証は、受けた所と同じ「???」に渡します。'],
  ['からくり士', '力と覚悟', '「何もできない」だなんて言わせない', [['Shamarhaan', 'バストゥーク商業区', 'F-9']], '偉大な絡繰士の証', [['Troll Surveillant', 'バフラウ段丘'], ['Troll Engraver', 'ハルブーン']], 'Shamarhaan', ''],
  ['踊り子', '祝福のフィナーレ', '復活のステージ', [['Laila', 'ジュノ上層', 'G-7']], '偉大な踊り子の証', [['Amethyst Quadav', 'グロウベルグ〔Ｓ〕'], ['Young Quadav', '北グスタベルグ〔Ｓ〕', 'グロウベルグ〔Ｓ〕'], ['Old Quadav', 'ロランベリー耕地〔Ｓ〕']], 'Laila', ''],
  ['学者', 'グリモアを継ぐもの', '真紅のグリモア', [['エリアに入ると始まる', 'ザルカバード', '']], '偉大な学者の証', [['Orcish Mesmerizer', '東ロンフォール〔Ｓ〕'], ['Orcish Stonechucker', '東ロンフォール〔Ｓ〕'], ['Orcish Fodder', '東ロンフォール〔Ｓ〕']], 'Schultz', '証はザルカバード（H-8）の Indescript Markings に、学者で渡します。'],
  ['風水士', '残された時間', '', [['Sylvie', '西アドゥリン', 'I-5']], '', [], 'Burgeoning Flames', '証は要りません。モリマー台地（J-8）の Dabnorrin からだいじなもの「原初の呼び水」をもらい、同じエリアの Primordial Convergence（K-6）を調べて戦います。'],
  ['魔導剣士', 'エンデヴァー＜理の覚醒＞', '', [['Octavien', '東アドゥリン', 'I-8']], '', [], '魔導剣士のNPC 1～2名', '証は要りません。受けるとだいじなもの「エンデヴァー＜鏡花風月＞」をもらい、ララ水道（M-6）の奥にある水園の決闘場で戦います。']];
const WANT = ['セイレーンの涙', 'ダングルフの奇岩石', 'バルクルムの太陽砂', 'オークの装甲板', 'クゥダフの背甲部品', 'ヤグードパテ', 'オーキシュアクス', '呪われたサレコウベ', '変色クリスタル', 'ダルメルの唾液'];
export function writeGenkai({ SITE, DATA, items, quests, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT }) {
  const rel = 'genkai.html', miss = [];
  const zones = [...readLua(path.join(DATA, 'zones.lua')).values()];
  const zone = n => { const z = zones.find(z => z.ja === n && fs.existsSync(path.join(SITE, 'maps', z.id + '.html'))); if (!z) { miss.push(n); return esc(n); } return `<a style="white-space:nowrap" href="${BASE}maps/${z.id}.html">${esc(n)}</a>`; };
  const ids = new Map(); for (const [id, it] of items) if (it.ja && hasPage(id) && !ids.has(it.ja)) ids.set(it.ja, id);
  const item = n => { const id = ids.get(n); if (id == null) { miss.push(n); return esc(n); } return `<a style="white-space:nowrap" href="${BASE}item/${id}.html">${esc(n)}</a>`; };
  const all = quests.flatMap(a => a.list.map(q => [a.key, q]));
  const qa = n => { const h = all.find(([, q]) => q.ja === n); if (!h) { miss.push(n); return esc(n); } return `<a href="${BASE}quest/${h[0]}.html#r-${encodeURIComponent(h[0] + ':' + h[1].en)}">${esc(n)}</a>`; };
  const row = (l, b) => `<div class="r"><div class="c-n">${l}</div><div class="c-fx">${b}</div></div>`;
  const tbl = (a, b, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${a}</div><div class="c-fx">${b}</div></div>${rows.join('')}</div>`;
  const mob = l => l.map(([m, ...z]) => `<b>${esc(m)}</b>　${z.map(zone).join('・')}`).join('<br>');
  const step = (q, lv, cap, t) => row(`${qa(q)}<br><small>レベル${lv}から</small>`, `上限 <b>${cap}</b><br>${t}`);
  const html = head(`限界突破クエストの一覧｜レベル50から99までの順番と必要な物｜${SITE_SHORT}`, 'FF11のレベル上限を50から99まで上げる限界突破クエストの順番、受けられるレベル、必要なアイテム。獣神印章を渡す相手の一覧と、ジョブごとの「証」を落とすモンスターもまとめました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 限界突破クエスト</p><h1>限界突破クエストの一覧</h1>
<p class="lead">レベルの上限は、はじめは50です。10段階のクエストを順に終えると、99まで上がります。1つのジョブで終えれば、ほかのジョブでも上限が上がったままです。</p>
<h2 id="list" data-a="限界突破・限界クエスト・限界クエ・レベル上限・レベルキャップ・レベル上限解放・限界・マート・Maat・Genkai">限界突破クエストの順番と必要な物</h2>
<p>1から5は${zone('ル・ルデの庭')}（H-5）の Maat、6から10は同じ場所の Nomad Moogle から受けます。5だけは、ジョブによって受ける相手が違います。</p>
${tbl('クエスト', '上限と、やること', [
    step('限界への挑戦', 50, '50→55', `${item('古代魔法のパピルス')}・${item('エクソレイの粘菌')}・${item('ボムの炭')}を1つずつ。<a href="#first">集め方</a>`),
    step('すべての高い山に登れ', 51, '55→60', `${zone('ザルカバード')}の3つの洞窟（I-5・J-6・G-10）の奥で「???」を調べ、氷石を3つ集めます。洞窟のNMは倒さなくてもかまいません。`),
    step('風の行方は', 56, '60→65', `${zone('ダボイ')}（${zone('修道窟')}）・${zone('ベドー')}（${zone('クゥルンの大伽藍')}）・${zone('オズトロヤ城')}の奥で「???」を調べ、紋章を3つ集めます。<a href="#crest">要るだいじなもの</a>`),
    step('天かける雲のごとく', 61, '65→70', `${item('獣神印章')}を4人に1個ずつ渡します。<a href="#seal">渡す相手</a>`),
    row('ジョブごとのクエスト<br><small>レベル66から</small>', `上限 <b>70→75</b><br>1人で戦って勝ちます。<a href="#proof">星の輝きを手に</a>／<a href="#own">専用のクエスト</a>`),
    step('人体強化の術！', 75, '75→80', `${item('獣神印章')}5個と、メリットポイント3。`),
    step('続・人体強化の術！', 76, '80→85', `${item('魔人印章')}5個と、メリットポイント4。`),
    step('真・人体強化の術！', 81, '85→90', `${item('魔人印章')}10個と、メリットポイント5。渡した後に、じゃんけんのような勝負があります。`),
    step('東方の秘術！', 86, '90→95', `${item('魔人印章')}1個と、<a href="#want">指定された品</a>1つ、メリットポイント10。渡した後に、約10秒を当てる勝負があります。`),
    row(`${qa('ある食客のメッセージ')}<br>${qa('最後の試練！')}<br><small>レベル91から</small>`, `上限 <b>95→99</b><br>${item('香味石')}を1つ渡した後、バトルに勝ちます。<a href="#last">最後の戦い</a>`)])}
<h2 id="first" data-a="限界1・限界への挑戦の集め方">1つ目：3つの品の集め方</h2>
<p>モンスターが落とす品を取るか、クエストを受けた後に同じエリアの「???」を3か所調べると手に入ります。ほかの人からはもらえません。</p>
${tbl('品', '落とすモンスター　／　「???」の場所', [
    row(item('古代魔法のパピルス'), `<b>Lich</b>　${zone('エルディーム古墳')}<br>2枚目の地図の H-9・F-9・F-7`),
    row(item('エクソレイの粘菌'), `<b>Exoray</b>　${zone('クロウラーの巣')}<br>2枚目の地図の I-10、3枚目の G-10、4枚目の I-6`),
    row(item('ボムの炭'), `<b>Explosure</b>　${zone('ガルレージュ要塞')}<br>2枚目の地図の I-8・H-7・G-6。先に G-8 の小部屋で「程よい重さの石」を取ると、1つ目の扉を開けられます。`)])}
<h2 id="crest" data-a="限界3・オークの紋章・クゥダフの紋章・ヤグードの紋章">3つ目：紋章の場所で要るだいじなもの</h2>
${tbl('紋章', '場所と、通るのに要る物', [
    row('オークの紋章', `${zone('修道窟')}　「深紅のオーブ」`),
    row('クゥダフの紋章', `${zone('クゥルンの大伽藍')}　「漆黒のマチネー」「妖光の数珠」`),
    row('ヤグードの紋章', `${zone('オズトロヤ城')}　「ヤグードの松明」`)])}
<p>深紅のオーブのほかは、三国のミッションを「魔晶石を奪え」まで進めると手に入ります。持っている人と一緒なら、自分が持っていなくても通れます。</p>
<h2 id="seal" data-a="限界4・人面石・獣神印章を渡す相手・獣神印章 誰">4つ目：獣神印章を渡す相手</h2>
<p>4つの組から1人ずつ、人によって違う相手が選ばれます。Maat のヒントに合う相手を、下から探してください。違う相手に渡そうとしても、印章は減りません。</p>
${SEAL.map(([c, l]) => `<h3>${c}</h3>${tbl('ヒントの人物', '名前と場所', l.map(([n, z, p, h]) => row(esc(h), `<b>${esc(n)}</b>　${zone(z)}（${esc(p)}）`)))}`).join('\n')}
<h2 id="proof" data-a="限界5・マート戦・証・証取り・偉大な証・マートマッシャー">5つ目：星の輝きを手に（15ジョブ）</h2>
<p>挑むジョブの「証」を Maat に渡すと、戦う場所へ送ってもらえます。Maat のHPを7～8割ほど減らすと勝ちです。制限時間は10分で、サポートジョブは使えません。だいじなもの「星唄の煌めき【二奏】」があれば、フェイスを呼べます。1つの証で3回まで挑めます。</p>
${tbl('ジョブと証', '落とすモンスター（主な物）　／　戦う場所', PROOF.map(([j, p, m, f, t]) => row(`${esc(j)}<br>${item(p)}`, `${t ? esc(t) + '<br>' : ''}${mob(m)}<br><small>戦う場所：${zone(f)}</small>`)))}
<h2 id="own" data-a="青魔道士の限界・コルセアの限界・からくり士の限界・踊り子の限界・学者の限界・風水士の限界・魔導剣士の限界">5つ目：専用のクエストがある7ジョブ</h2>
<p>どれもレベル66以上の、そのジョブで受けます。制限時間やフェイスの決まりは、上の15ジョブと同じです。</p>
${tbl('ジョブとクエスト', '受ける所と、やること', OWN.map(([j, q, pre, at, p, m, foe, t]) => row(`${esc(j)}<br>${q === 'グリモアを継ぐもの' ? esc(q) : qa(q)}`, `${at.map(([n, z, c]) => `<b>${esc(n)}</b>　${zone(z)}${c ? `（${c}）` : ''}`).join('<br>')}${pre ? `<br>先に「${esc(pre)}」を終える` : ''}${p ? `<br>要る物：${item(p)}<br>${mob(m)}` : ''}<br>相手：${esc(foe)}${t ? `<br>${esc(t)}` : ''}`)))}
<h2 id="want" data-a="限界9・東方の秘術の品">9つ目：指定される品</h2>
<p>次の10品のうち、どれか1つを指定されます。勝負に失敗しても、品を取り直さずにやり直せます。</p>
<p>${WANT.map(item).join('・')}</p>
<h2 id="last" data-a="限界10・最後の試練・アトリトゥトリ・しっぽ亭の特製漬物">10個目：最後の試練！の戦い</h2>
<p>${item('香味石')}は、レベル91を超えるモンスターが落とします。各国の Greeter Moogle でも、5ポイントで交換できます（2025年12月の時点）。</p>
<p>戦う場所は${[H, W, B, Q].map(zone).join('・')}の4つから選べて、入口まで送ってもらえます。6人まで、制限時間10分で、フェイスも呼べます。相手の Atori-Tutori は、1発で受けるダメージが90前後に抑えられるので、手数の多い攻撃が向いています。</p>
<p>${item('しっぽ亭の特製漬物')}を使うと、相手を弱くできます。${zone('バストゥーク商業区')}（I-10）の Degenhard に、${['香味石', '骨の化石', '牙の化石'].map(item).join('・')}を1つずつ渡すともらえます。負けた時は、${item('魔王印章')}5個かメリットポイント1で、もう一度挑めます。</p>
<p class="same"><a href="${BASE}exp.html">レベル上げと経験値</a>　<a href="${BASE}subjob.html">サポートジョブとエキストラジョブの取り方</a>　<a href="${BASE}merits.html">メリットポイント</a>　<a href="${BASE}jobpoints.html">ジョブポイント</a></p>
<p class="note">「FF11用語辞典」の 限界突破クエスト と、各クエスト・証の記事を参考にしています。公式では確かめていません。</p>
</main>` + foot;
  if (miss.length) console.log('限界突破：見つからない名前', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: 10 };
}
