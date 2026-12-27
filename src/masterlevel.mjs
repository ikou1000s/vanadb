// マスターレベル → masterlevel.html（2026-12-27・Addness fc1958b6）
// 元：用語辞典 38412・38427 と BG Wiki の Master_Levels（2026-03-24 の版）。必要なポイントは50段とも一致（累計の44だけ BG Wiki が2少ない。足し算では用語辞典が正しい）
//     敵の種類とレベルは、組み立てた地図のページ（maps/◯.html）から「Locus」「Apex」の付く名前を拾う。計算式・倍率・レイズの戻りは BG Wiki だけが元
import fs from 'node:fs'; import path from 'node:path';
const NEED = [2500, 5550, 8721, 11919, 15122, 18327, 21532, 24737, 27942, 31147, 41205, 48130, 53677, 58618, 63292, 67848, 72353, 76835, 81307, 85775,
  109112, 127014, 141329, 153277, 163663, 173018, 181692, 189917, 197845, 205578, 258409, 307400, 353012, 395651, 435673, 473392, 509085, 542995, 575336, 606296,
  769426, 951369, 1154006, 1379407, 1629848, 1907833, 2216116, 2557728, 2936001, 3354601]; // NEED[i]＝ML i → i+1
const OVER = 3817561; // ML50 になった後にためられる分
const SUM = NEED.reduce((a, x) => (a.push(a.at(-1) + x), a), [0]);
if (NEED.length !== 50 || SUM[50] !== 25772566) throw new Error('マスターレベル：累計が合わない ' + SUM[50]);
const n = x => x.toLocaleString('en-US'), BG = '<span class="nl">（BG Wiki だけが元）</span>';
const ZONES = { Locus: [171, 190, 52, 4, 79], Apex: [16, 18, 20, 22, 72, 171, 268, 269, 272, 273, 274, 276] };
export function writeMasterLevel({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }) {
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, rel = 'masterlevel.html';
  const g = (h, rows) => `<div class="tw"><table class="grid"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const dl = (h1, h2, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${rows.map(([x, t]) => `<div class="r"><div class="c-n"><b>${x}</b></div><div class="c-fx">${t}</div></div>`).join('')}</div>`;
  let mobs = 0;
  const mobRows = kind => {
    const out = ZONES[kind].map(z => {
      const h = fs.readFileSync(path.join(SITE, 'maps', z + '.html'), 'utf8'), name = ((h.match(/<h1>([^<]*)/) || [])[1] || '').trim(), got = new Map();
      for (const m of h.matchAll(/<div class="r"><div class="c-n"><a href="[^"]*mob\/([\w-]+)\.html">([^<]*)<\/a>([\s\S]*?)<\/div><div class="c-fx">([\s\S]*?)<\/div><\/div>/g)) {
        const row = (m[3].match(/<small>Lv([^<]*)<\/small>/) || [])[1] || '';
        for (const x of m[4].split('・')) { const nm = x.replace(/<small>[\s\S]*?<\/small>/g, '').replace(/<[^>]+>/g, '').trim(), lv = (x.match(/（Lv([^）]*)）/) || [])[1] || row; if (nm.startsWith(kind + ' ')) got.set(nm, [m[1], m[2], lv]); }
      }
      for (const m of h.matchAll(/<b>((?:Locus|Apex) [^<]+)<\/b><div class="nmi"><span>Lv([\d〜]+) ／ <a href="[^"]*mob\/([\w-]+)\.html">([^<]*)/g)) if (m[1].startsWith(kind + ' ')) got.set(m[1], [m[3], m[4], m[2], 1]); // NMの一覧にいる物（クロウラーの巣〔Ｓ〕の甲虫など）
      const miss = [...new Set([...h.matchAll(/>((?:Locus|Apex) [A-Z][A-Za-z' ]*[a-z])/g)].map(m => m[1]))].filter(x => x.startsWith(kind + ' ') && !got.has(x)); if (miss.length) throw new Error('マスターレベル：拾えていない敵 ' + z + ' ' + miss.join('・'));
      if (!name || !got.size) throw new Error('マスターレベル：敵が拾えない ' + kind + ' ' + z);
      mobs += got.size;
      return { lo: Math.min(...[...got.values()].map(v => parseInt(v[2]))), row: [a(`maps/${z}.html#mobs`, name), [...got].map(([nm, [f, fj, lv, t]]) => `${esc(nm)}<small>（${t ? 'NM・' : ''}${a(`mob/${f}.html`, fj)}・Lv${lv}）</small>`).join('、')] };
    });
    return out.sort((p, q) => p.lo - q.lo).map(o => o.row);
  };
  const locus = mobRows('Locus'), apex = mobRows('Apex');
  const opt = (from, to, sel) => Array.from({ length: to - from + 1 }, (_, i) => `<option${from + i === sel ? ' selected' : ''}>${from + i}</option>`).join('');
  const html = head(`マスターレベルの必要ポイント表｜ML50までの累計・サポートジョブの上限・稼ぐ敵｜${SITE_SHORT}`, 'FF11のマスターレベルのまとめ。ML1〜50に必要なエクゼンプラーポイントと累計、今のMLから目標までの計算、サポートジョブのレベル上限、始め方、LocusやApexの敵がいるエリアとレベルを表にしました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ${a('exp.html', 'レベル上げと経験値')} › マスターレベル</p><h1>マスターレベルの必要ポイント表</h1>
<p class="lead">ジョブマスターになったジョブを、さらに50段まで育てられます。0から50までに要るエクゼンプラーポイントは、合わせて${n(SUM[50])}です。</p>
<nav class="bands"><a href="#start">始め方</a><a href="#effect">上がるもの</a><a href="#calc">計算</a><a href="#need">必要ポイント</a><a href="#mobs">稼ぐ敵</a><a href="#point">1体のポイント</a><a href="#lost">減る時</a></nav>
<h2 id="start" data-a="マスターレベルの始め方・マスターブレーカー・マスターレベルの開放">始め方</h2>
<ol><li>ジョブをレベル99にして、${a('jobpoints.html', 'ジョブポイント')}を2,100使い切ります（ジョブマスター）。</li><li>そのジョブで、${a('maps/243.html', 'ル・ルデの庭')}（H-5）の Nomad Moogle と話します。だいじなもの「マスターブレーカー」がもらえます。</li><li>あとは、調べた時に「楽な相手だ」以上の敵を倒すと、エクゼンプラーポイントがたまります。</li></ol>
<h2 id="effect" data-a="マスターレベルの効果・サポートジョブの上限・サポジョブ59・サポ59">1上がるごとに増えるもの</h2>
<ul><li>STR・DEX・VIT・AGI・INT・MND・CHR が、全部+1。</li><li>そのジョブがもともと持っている戦闘スキルと魔法スキルの上限が、+1。サポートジョブだけのスキルは上がりません。</li><li>最大HPが+7、最大MPが+2${BG}。MPが増えるのは、MPを持つジョブだけです。</li><li>ペットも強くなります。</li></ul>
<p>5上がるごとに、${a('subjob.html', 'サポートジョブ')}のレベル上限が1上がります。</p>
${g(['ML', ...Array.from({ length: 11 }, (_, i) => i * 5)], [['サポートジョブ', ...Array.from({ length: 11 }, (_, i) => 49 + i)]])}
<h2 id="calc">今のMLから目標までの計算</h2>
<p><label>今のML <select id="mlf">${opt(0, 49, 0)}</select></label>　<label>目標のML <select id="mlt">${opt(1, 50, 20)}</select></label>　<label>1時間に取れるポイント <input id="mlh" type="number" min="0" step="1000" inputmode="numeric" placeholder="例 50000" style="width:8em"></label></p>
<p id="mlo" role="status">ML0からML20まで：816,537</p>
<script>(function(){var S=${JSON.stringify(SUM)},f=document.getElementById('mlf'),t=document.getElementById('mlt'),h=document.getElementById('mlh'),o=document.getElementById('mlo');function r(){var x=+f.value,y=+t.value,p=+h.value;if(y<=x){o.textContent='目標のMLを、今のMLより大きくしてください。';return}var d=S[y]-S[x],s='ML'+x+'からML'+y+'まで：'+d.toLocaleString('en-US');if(p>0){var q=Math.ceil(d/p*10)/10;s+='（1時間に'+p.toLocaleString('en-US')+'なら、約'+q.toLocaleString('en-US')+'時間）'}o.textContent=s}[f,t,h].forEach(function(e){e.addEventListener('input',r)});r()})()</script>
<p class="note">今のMLでもう取った分は、引いていません。</p>
<h2 id="need" data-a="エクゼンプラーポイント・エグゼンプラーポイント・MEXP・マスターレベルの経験値・マスターレベルの必要経験値・exemplar">必要なエクゼンプラーポイント</h2>
${g(['区切り', '必要なポイント', '全体に占める割合'], [0, 10, 20, 30, 40].map(x => [`ML${x} → ${x + 10}`, n(SUM[x + 10] - SUM[x]), (Math.round((SUM[x + 10] - SUM[x]) / SUM[50] * 1000) / 10).toFixed(1) + '%']))}
<p>最後の40から50だけで、全体の約${Math.round((SUM[50] - SUM[40]) / SUM[50] * 100)}%です。</p>
${g(['ML', '1つ前から', '0から', 'サポ上限'], NEED.map((x, i) => [i + 1, n(x), n(SUM[i + 1]), 49 + Math.floor((i + 1) / 5)]))}
<p class="note">ML50になった後も、${n(OVER)}までためられます。戦闘不能で減った時の備えになります。</p>
<h2 id="mobs" data-a="Locus・Apex・ローカス・エイペックス・マスターレベル上げの場所・ML上げ・マスターレベルの狩場">ポイントが多い敵のいるエリア</h2>
<p>名前に「Locus」「Apex」の付く敵は、同じ強さのふつうの敵より多くもらえます。レベルの低い順に並べました。</p>
<h3 id="locus">Locus の付く敵</h3>
${dl('エリア', '敵（種類・レベル）', locus)}
<h3 id="apex">Apex の付く敵</h3>
${dl('エリア', '敵（種類・レベル）', apex)}
<h2 id="point" data-a="エクゼンプラーポイントの計算式・マスターチェーン">1体でもらえるポイント</h2>
<p>次の計算は BG Wiki だけが元で、確かめ中とされています。目安にしてください。</p>
<ul><li><b>自分の強さ</b>：119＋（ML÷5、端数は切り捨て）。パーティなら、一番高い人に合わせます。</li><li><b>敵のほうが強い時</b>：（20＋レベル差×4）×倍率</li><li><b>敵のほうが弱い時</b>：（20−レベル差×2）×倍率</li></ul>
${g(['敵', '倍率'], [['ふつうの敵', '1倍'], ['オデシーのシェオルの敵', '3倍'], ['Apex の付く敵', '5倍'], ['Locus の付く敵・リンバスの敵', '7倍'], ['ラ・カザナル宮内郭の一部の敵', '8倍']])}
<p>例：ML20の人（強さ123）が、レベル135の Locus を1人で倒すと、（20＋12×4）×7＝${(20 + 12 * 4) * 7} です。</p>
<ul><li>続けて倒すと1回ごとに2%ずつ増え、50回目から2倍になります。パーティの人数が増えると減ります${BG}。</li><li>${a('rolls.html', 'コルセアズロール')}は効きます。経験値の指輪やキャンペーンは効きません。</li><li>${a('ambuscade.html', 'アンバスケード')}の中では、増えも減りもしません。</li><li>レベル98以下に合わせるレベルシンクの間は、たまりません。</li></ul>
<h2 id="lost" data-a="マスターレベルダウン・エクゼンプラーポイントのロスト">減る時</h2>
<ul><li>戦闘不能になると、次のMLに要るポイントの2%が減ります。足りなければ、MLが1下がります。</li><li>レイズなどで起きると、一部が戻ります。戻るのは、レイズで50%、レイズIIで75%、レイズIII・アレイズ・リレイズIVで90%です${BG}。</li></ul>
${g(['ML', '1回で減る量'], [0, 10, 20, 30, 40, 50].map(x => [x, n(Math.floor((NEED[x] ?? OVER) * 0.02))]))}
<p class="same">${a('jobpoints.html', 'ジョブポイントの一覧')}${a('subjob.html', 'サポートジョブ')}${a('exp.html', 'レベル上げと経験値')}${a('skill.html', 'スキルの上限')}${a('level.html', 'レベルから敵とエリアを探す')}</p>
<p class="note">必要なポイント・始め方・減る量は、「FF11用語辞典」と <a href="https://www.bg-wiki.com/ffxi/Master_Levels" rel="noopener" target="_blank">BG Wiki</a> を突き合わせました。敵の種類とレベルは、このサイトの地図のページと同じデータです。片方だけが元の所は、その場所に書いています。上限は、2021年11月にML20で始まり、2022年2月に30、6月に40、11月に50になりました。ゲームの中では確かめていません。</p></main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], mobs, tile: tile(`${BASE}${rel}`, 'マスターレベルの必要ポイント', 50, '師', 'ex') };
}
