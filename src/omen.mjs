// オーメン → omen.html（2026-12-26・Addness fc1958b6）
// 元：入る条件・流れ・人数・課題・Ou の条件＝公式フォーラムのバージョンアップ情報（2016.12.13＝51766、2017.2.10＝52094、2017.3.10＝52280、2021.11.10＝58769、2025.5.12＝62736）と、用語辞典 35829
//     だれが何を落とすか＝用語辞典 35829 と FFXIclopedia（src/obtain.json）で39件とも照らした。割れたのは「満たすものの結晶」だけ（用語辞典は2つの記事とも Gorger、FFXIclopedia は Thinker）
//     区画ごとの時間・敵の種族・追加課題の種類は用語辞典だけ。AFの打ち直しの表は src/reforge.mjs。ドロップ率・勝ち方は載せない
import fs from 'node:fs'; import path from 'node:path';
import { fitTables } from './fittable.mjs'; import { srcMarks } from './srcmark.mjs';
import { JOB, SLOT, C2, C3, NMMAT, MAT3 } from './reforge.mjs';
const MID = [
  ['gorger', 'Glassy Gorger', 'ゴージャー', ['エンキストラップ', 'エーラペンダント', 'キシャールリング'], '満たすものの結晶'],
  ['thinker', 'Glassy Thinker', 'シンカー', ['ノブキエリ', 'アダパシールド', 'アダドアミュレット'], '想うものの結晶'],
  ['craver', 'Glassy Craver', 'クレイヴァー', ['ヌスクシールド', 'アヌートルク', 'シェリダピアス'], '願うものの結晶'],
];
const BOSS = [ // [id, 名前, 駒, 戦利品, 素材, 称号の番号を引く英語名, 第4区画の敵]
  ['kin', 'Kin', '金将', ['デーゴンブレスト', 'ウトゥグリップ', 'イラブラットリング'], '月虹鋼', 'Kin Kicker', 'プギル・ラズ・グゥーブー・ヒッポグリフ'],
  ['gin', 'Gin', '銀将', ['アシェーラハーネス', 'ヤメラング', 'ディンジルリング'], '月虹革', 'Gin Gagger', 'コウモリ・モスキート・ラプトル・トード'],
  ['kei', 'Kei', '桂馬', ['シャマシュローブ', 'アムラピシールド', 'ルガルバンダピアス'], '月虹漆', 'Kei Combuster', 'ワーム・鍬形・スライム・水のエレメンタル'],
  ['kyou', 'Kyou', '香車', ['ウドゥグジャケット', 'イスクルゴルゲット', 'エンメルカルピアス'], '月虹布', 'Kyou Killer', 'マンティス・ドゥーム・チャプリ・樹人'],
  ['fu', 'Fu', '歩兵', ['ニスロクジャーキン', 'シュルマヌカラー', 'ニックマドゥリング'], '月虹石', 'Fu Fighter', 'ゴースト・カヒライス・スケルトン・ドール'],
];
const OU = ['王将の篭手', '王将の軍手', '王将の手袋', '王将の袖飾り', '王将の玉', '王将の首飾り', '王将の耳飾り', '王将の指輪', '王将の帯'];
export function writeOmen({ SITE, DATA, items, gear, rf, equip, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }) {
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, rel = 'omen.html', { il, q, full } = rf;
  const lua = (f, re) => [...fs.readFileSync(path.join(DATA, f), 'utf8').matchAll(re)];
  const ti = new Map(lua('titles.lua', /\[(\d+)\] = \{id=\d+,en="([^"]*)",ja="([^"]*)"/g).map(m => [m[2], [m[1], m[3]]])), title = en => { const t = ti.get(en); if (!t) throw new Error('オーメン：称号が無い ' + en); return a(`titles.html#r-${t[0]}`, esc(t[1])); };
  const ki = new Map(lua('key_items.lua', /\[(\d+)\] = \{id=\d+,en="(?:[^"\\]|\\.)*",ja="([^"]*)"/g).map(m => [m[2], +m[1]])), kp = new Map(), kD = path.join(SITE, 'ki');
  for (const p of fs.readdirSync(kD)) if (p.endsWith('.html')) for (const m of fs.readFileSync(path.join(kD, p), 'utf8').matchAll(/data-id="(\d+)"/g)) if (!kp.has(+m[1])) kp.set(+m[1], p);
  const kl = n => { const i = ki.get(n); if (!i) throw new Error('オーメン：だいじなものが無い ' + n); return kp.has(i) ? a(`ki/${kp.get(i)}#r-${i}`, esc(n)) : esc(n); };
  const eq = new Map(); for (const i of equip) { const x = items.get(i); if (x && !eq.has(x.ja)) eq.set(x.ja, i); }
  const gl = n => { const i = eq.get(n); if (!i) throw new Error('オーメン：装備が無い ' + n); return `<li><b>${a(`item/${i}.html`, esc(n))}</b>${gear(i)}</li>`; };
  const g = (h, rows) => `<div class="tw"><table class="grid"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const dl = (h1, h2, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${rows.map(([n, t]) => `<div class="r"><div class="c-n"><b>${n}</b></div><div class="c-fx">${t}</div></div>`).join('')}</div>`;
  const jobsOf = k => Object.entries(JOB).filter(([, v]) => v[2] === k + 'の小札').map(([j]) => full(j)).join('・');
  const one = '<span class="nl">（用語辞典だけが元）</span>';
  const html = head(`オーメンの入り方と戦利品｜ボスごとの装備・小札・ジョブカード・AF+2 +3の素材｜${SITE_SHORT}`, 'FF11のオーメンのまとめ。入る条件と飯盒のもらい方、区画の進み方、中ボス3体とボス6体が落とす装備・小札・素材、ジョブカードの枚数、AFを+2・+3にする時の素材を22ジョブ分まとめました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ${a('contents.html', 'バトルコンテンツ')} › オーメン</p><h1>オーメンの入り方と戦利品</h1>
<p class="lead">醴泉島から入るバトルコンテンツです。ジョブカードと小札を集めてAF（アーティファクト）を「+2」「+3」にする時と、ボスが落とす装備を取る時に行きます。</p>
<nav class="bands"><a href="#goal">目当て別</a><a href="#enter">入り方</a><a href="#floor">進み方</a><a href="#mid">中ボス</a><a href="#boss">ボス</a><a href="#ou">Ou</a><a href="#card">ジョブカード</a><a href="#af">AFの打ち直し</a></nav>
<h2 id="goal">目当て別の行き先</h2>
${dl('欲しい物', '行く所', [
    ['ジョブカード', '欲しいカードのジョブで入ります。第2区画の後で「詰みの光に入る」を選ぶと、ふつうの敵がたくさん出る道に進み、カードを集めやすくなります。'],
    ['小札（AFを+3にする）', `${BOSS.map(b => `<a href="#${b[0]}">${b[1]}</a>＝${il(b[2] + 'の小札')}`).join('、')}。第3区画の後の道の選び方で、どのボスになるかが決まります。`],
    ['ボスの装備', `下の<a href="#mid">中ボス</a>・<a href="#boss">ボス</a>で、だれが何を落とすかを見て選びます。中ボスは3体のうちの1体で、どれになるかは選べません。`],
    ['王将の装備', `ボス5体の曲玉を集めてから、<a href="#ou">Ou</a>と戦います。`],
  ])}
<h2 id="enter" data-a="オーメンの入り方・飯盒・チカラを閉じ込めた飯盒・Incantrix・インカントリックス・Earthly Concrescence">入り方</h2>
<ul><li><b>条件</b>：${a('mission/rov.html', '星唄ミッション')}を最終章まで終えていること。</li><li><b>人数</b>：1人から18人まで。${a('trust.html', 'フェイス')}も呼べますが、入ると消えるので、中で呼びます。</li><li><b>要る物</b>：だいじなもの「${kl('チカラを閉じ込めた飯盒')}」。全員が1つずつ持ちます。入ると無くなります。</li></ul>
<ol><li>${a('maps/291.html', '醴泉島')}の Ethereal Ingress で「星唄の煌めき【終奏】で飛ぶ」から #10 へ行きます。</li><li>ゴブリンの Incantrix から飯盒をもらいます。</li><li>リーダーが、すぐ横の Earthly Concrescence を調べて「オーメン」を選びます。中が空いていれば予約が取れます。</li><li>もう一度調べると、醴泉島-秘境に入ります。</li></ol>
<p>飯盒は、地球時間の20時間に1つずつ増えます。持てるのは1つですが、Incantrix が3つまで預かっておいてくれるので、数日おいてから続けて3回入れます。</p>
<p class="note">予約した後に、醴泉島の中で別の場所へワープすると、予約がうまく消えないことがあります（公式が2016年に案内した不具合）。その時は、醴泉島から一度出ると取り直せます。</p>
<h2 id="floor" data-a="オーメンの区画・詰みルート・詰みの光・光に入る・Sweetwater・Transcended・追加課題・サブ目標">進み方</h2>
<p>区画ごとに出る課題を果たすと、次へ進む Ethereal Ingress が出ます。最初の持ち時間は10分で、次の区画に進むと、残った時間に足されます。</p>
${g(['区画', '出る敵', '足される時間'], [['第1区画', '剣虎・フライ', '（最初の10分）'], ['第2区画', '甲虫・リーチ', '10分'], ['第3区画', '<a href="#mid">中ボス</a>の1体', '10分'], ['第4区画', '選んだ道で変わる', '20分'], ['第5区画', '選んだ道の<a href="#boss">ボス</a>', '10分']])}
<ul><li><b>第2区画の後</b>：「光に入る」と中ボスへ、「詰みの光に入る」と、中ボスと5体のボスが出ない「詰みの道」へ進みます。</li><li><b>第3区画の後</b>：5つの道から1つを選びます。ここで第5区画のボスが決まります。</li><li><b>詰みの道の第3区画</b>：30分が足されます。ウサギ・マンドラゴラ・トカゲ・死鳥・レディバグ・ポークシー・パノプト・ピクシーが、種族ごとに固まっています。その先に<a href="#ou">Ou</a>がいます。</li><li><b>宝箱の区画</b>：第3・第5区画の後に、まれに出ます。宝箱「Treasure Portent」から、結晶3種や月虹の素材などが手に入ります。</li></ul>
<p class="note">足される時間（詰みの道は除く）と、区画ごとの敵の種族は、用語辞典だけが元です。</p>
<h3 id="task">区画の課題と追加課題</h3>
<p>ふつうの敵の区画では、「大きい敵（Transcended）を全部倒す」「ふつうの敵（Sweetwater）を決まった数倒す」「当たりの1体を倒す」「全部倒す」「何もしなくても進める」のどれかが出ます${one}。</p>
<p>これとは別に、最初の敵に気づかれるか、こちらから手を出すと「追加課題」が始まります。時間内にできなくても、先には進めます。次の区画に移ると、残りは失敗になります。</p>
${g(['区画', '追加課題の数', '時間'], [['第1・第2区画', '3つ', '3分'], ['第4区画', '5つ', '5分'], ['詰みの道の第3区画', '10', '6分']])}
<p class="note">この表の数と時間は、用語辞典だけが元です。</p>
<p>追加課題の種類${one}：</p>
<ul><li>回数を数える物：連携・クリティカルヒット・魔法・アビリティ・ウェポンスキル（物理だけ、属性だけの時もあります）・マジックバースト・500以上の回復・敵を倒す。</li><li>1回で大きく減らす物：オートアタックで2,000、ウェポンスキルで30,000、マジックバーストで30,000、マジックバーストなしの魔法で15,000。敵のHPが実際に減った分で数えるので、残りHPが少ない敵では足りません。</li></ul>
<p>入った人数で、やる回数が変わる物があります。6人より多くても、6人の時と同じです。</p>
<h2 id="mid" data-a="オーメンの中ボス・Glassy Gorger・Glassy Thinker・Glassy Craver・グラッシー・ゴージャー・シンカー・クレイヴァー">中ボスと戦利品（第3区画）</h2>
${MID.map(([id, n, f, l, m]) => `<h3 id="${id}">${n} <span class="cnt">${f}</span></h3><ul class="acq">${l.map(gl).join('')}<li>素材：${il(m)}</li></ul>`).join('\n')}
<p class="note">「満たすものの結晶」は、用語辞典では Glassy Gorger、FFXIclopedia では Glassy Thinker が落とすとなっています。結晶3種がきれいに1体ずつに分かれるので、ここでは用語辞典に合わせました。</p>
<h2 id="boss" data-a="オーメンのボス・Kin・Gin・Kei・Kyou・Fu・カトゥラエ・金将・銀将・桂馬・香車・歩兵・曲玉・小札">ボスと戦利品（第5区画）</h2>
<p>5体とも、倒すと小札を必ず落とします。だいじなもの「曲玉」も手に入り、5種そろえると<a href="#ou">Ou</a>と戦えます。</p>
${g(['ボス', '小札', '小札でAFを+3にできるジョブ', '第4区画の敵'], BOSS.map(b => [`<a href="#${b[0]}">${b[1]}</a>`, il(b[2] + 'の小札'), jobsOf(b[2]), b[6]]))}
${BOSS.map(([id, n, k, l, m, t]) => `<h3 id="${id}">${n} <span class="cnt">${k}</span></h3><ul class="acq">${l.map(gl).join('')}<li>素材：${il(m)}</li><li>だいじなもの：${kl(k + 'の曲玉')}</li><li>称号：${title(t)}</li></ul>`).join('\n')}
<p>小札は、名前に「Sweetwater」「Transcended」の付くふつうの敵も、まれに落とします（2021年11月から）。</p>
<h2 id="ou" data-a="Ou・オウ・王将・王将装備・王将の指輪・王将の耳飾り・Regal・詰みルートのボス">Ou（詰みの道の奥）</h2>
<ul><li>戦うには、入る手続きをした人が、曲玉を5種とも持っている必要があります。18人で入る時に手続きできるのは、アライアンスのリーダーだけです。</li><li>ほかの人は持っていなくても戦えます。ただし、Ouの区画に入ると、全員が、持っている曲玉を全部失います。集めている途中の人は気をつけてください。</li></ul>
<ul class="acq">${OU.map(gl).join('')}<li>素材：${il('月明の珊瑚')}・${BOSS.map(b => il(b[4])).join('・')}</li><li>小札：${BOSS.map(b => il(b[2] + 'の小札')).join('・')}</li><li>称号：${title('Ou Obliterator')}</li></ul>
<h2 id="card" data-a="ジョブカード・ジョブカードの集め方・ジョブカードの交換・大戦士のカード・カード集め">ジョブカード</h2>
<ul><li>区画の課題と追加課題を果たすと、もらえることがあります。もらえるのは、その時に入っているジョブのカードです。</li><li>詰みの道の第3区画では、敵を倒した時にももらえることがあります。</li><li>もらえるまでの進み具合は、外に出ても残ります${one}。</li><li>同じカード5枚を、ほかのジョブのカード1枚と替えられます。相手は Incantrix の近くの Coelestrox です。</li></ul>
<h2 id="af" data-a="AF+2・AF+3・AF119+2・AF119+3・アーティファクト+2・アーティファクト+3・打ち直し・Coelestrox・AFの強化・AF強化素材・ジョブカードの枚数">AFを「+2」「+3」に打ち直す</h2>
<p>醴泉島（Ethereal Ingress #10 の先）の Coelestrox に、装備と素材を渡します。1ジョブの5部位を全部「+3」にすると、ジョブカードは76枚、小札は5枚です。</p>
<h3 id="af2">「+1」→「+2」</h3>
<p>オーメンに1回入ると受けてもらえます。渡すのは、部位で決まる素材1個、ジョブで決まる素材1個、ジョブカードです。エスカビーズは、ヴァナ・ディールの次の日に受け取るなら10、すぐなら500です。AFの「+3」がかばんにあると受けてもらえないので、先にモグの預り帳などに預けておきます${one}。</p>
${g(['部位', 'ジョブカード', '部位の素材', '落とすウォンテッドのNM'], SLOT.map((s, i) => [s, C2[i] + '枚', il(NMMAT[i][0]), a(`wanted.html#w-${NMMAT[i][1].toLowerCase().replace(/ /g, '-')}`, NMMAT[i][1])]))}
<h3 id="af3">「+2」→「+3」</h3>
<p>2回に分けて渡します。1回目の後、装備は返ってきません。途中でやめると装備は戻りますが、1回目の素材は戻りません${one}。受けてもらうには、オーメンのボスと戦うか、「Sweetwater」「Transcended」の付く敵を決まった数だけ倒します。</p>
${g(['部位', '1回目：カード', '1回目：小札', '2回目の素材'], SLOT.map((s, i) => [s, C3[i] + '枚', '1枚', MAT3[i].map(([n, c]) => q(n, c)).join('・')]))}
<p>エスカビーズは、次の日に受け取るなら1回目200・2回目300、すぐなら10,000・15,000です${one}。必要な敵の数は、用語辞典では300体です。「ボスと戦う」は、用語辞典では「中ボスを倒す」、FFXIclopedia では第5区画のボスとなっています。</p>
<h3 id="afjob">ジョブごとの素材と小札</h3>
${g(['ジョブ', '「+2」の素材（1部位に1個）', '「+3」の小札（1部位に1枚）', 'ジョブカード'], Object.entries(JOB).map(([k, [c, m, z]]) => [full(k), il(m), il(z), il(c)]))}
<p>「+2」の素材は、合成ギルドの店で1,126,125ギルです。売っている店は、それぞれの品のページにあります。</p>
<p class="same">${a('jobsets.html#af', 'AFの一覧')}${a('relic-reforge.html', 'レリック装束の打ち直し')}${a('gear/omen.html', 'オーメンの装備一覧')}${a('wanted.html', 'ウォンテッドNM')}${a('setbonus.html', '揃えると効果が付く装備')}${a('contents.html', 'バトルコンテンツの入口')}${a('daily.html', '日課・週課')}</p>
<p class="note">入る条件・人数・Ouの条件・カードの枚数と交換・打ち直しの素材が手に入る所は、公式のバージョンアップ情報と、公式の「アーティファクトの入手と強化素材一覧」が元です。だれが何を落とすかと、ジョブごとの素材は、「FF11用語辞典」と <a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>（<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）を突き合わせました。片方だけが元の所は、その場所に書いています。ゲームの中では確かめていません。</p></main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), srcMarks(fitTables(html)));
  return { urls: [`${ORIGIN}/${rel}`], count: MID.length * 3 + BOSS.length * 3 + OU.length, tile: tile(`${BASE}${rel}`, 'オーメンの入り方と戦利品', MID.length * 3 + BOSS.length * 3 + OU.length, '兆', 'ex') };
}
