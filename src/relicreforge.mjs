// レリック装束を「+2」「+3」に打ち直すのに要る物 → relic-reforge.html（2026-12-26・Addness fc1958b6）。表と元は src/reforge.mjs
import fs from 'node:fs'; import path from 'node:path';
import { JOB, SLOT, REL, jk1 } from './reforge.mjs';
export function writeRelicReforge({ SITE, items, rf, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }) {
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, rel = 'relic-reforge.html', { il, full, id } = rf, one = '<span class="nl">（用語辞典だけが元）</span>';
  const g = (h, rows) => `<div class="tw"><table class="grid"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const zone = r => (r[5] && fs.existsSync(path.join(SITE, 'maps', r[5] + '.html')) ? a(`maps/${r[5]}.html`, r[4]) : r[4]);
  const G = new Map(); for (const [i, p] of rf.P) if (p.kind === 'relic') G.set(`${rf.jk(p.job)}${p.st}${p.slot}`, i);
  const cell = (j, s) => { const sh = n => a(`item/${id(`${n}：${jk1(j)}`)}.html`, esc(n)), it = st => { const i = G.get(j + st + s); return a(`item/${i}.html`, esc(items.get(i).ja)); }; return `${sh(REL[s][0])}<br>${sh(REL[s][1])}<br>→ ${it(2)}<br>→ ${it(3)}`; };
  const html = head(`レリック装束を「+2」「+3」にする素材の一覧｜破片・闇の防具・部位とジョブごと｜${SITE_SHORT}`, 'FF11のレリック装束（IL119）を+2・+3に打ち直す時に要る物。破片・闇の面具などの個数、部位ごとのデュナミス〔Ｄ〕のエリアと素材、22ジョブの素材、受けてもらう条件をまとめました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ${a('jobsets.html#relic', 'レリック装束')} › 打ち直し</p><h1>レリック装束を「+2」「+3」にする素材</h1>
<p class="lead">${a('contents.html#divergence', 'デュナミス～ダイバージェンス～')}で集めた物を、ル・ルデの庭（G-8）の Aurix に渡します。個数は、2025年5月のバージョンアップで減った後の数です。</p>
<nav class="bands"><a href="#cond">条件</a><a href="#r2">+2の素材</a><a href="#r3">+3の素材</a><a href="#job">ジョブの素材</a><a href="#get">集め方</a><a href="#list">ジョブと部位の一覧</a></nav>
<h2 id="cond" data-a="レリックの打ち直しの条件・Aurix・オーリクス・レリック装束の強化・Squadron">受けてもらう条件</h2>
<p>どちらも、強化したい装束のジョブで入った時だけ数えます。エリアは部位で決まっています。</p>
${g(['部位', 'エリア'], SLOT.map((s, i) => [s, zone(REL[i])]))}
<ul><li><b>「+1」→「+2」</b>：そのエリアに1回入ります。1人でも入れる「共有エリア」でもかまいません${one}。</li><li><b>「+2」→「+3」</b>：そのエリアの最初のボス（WAVE1のボス）を倒します。名前に「Squadron」の付く敵を決まった数だけ倒しても、受けてもらえます（2021年11月から）。用語辞典では100体です。</li><li><b>胴</b>：4つのエリアの全部で、同じ条件を満たします。</li><li>頭・両手・両脚・両足の4部位の「+3」の条件を満たすと、三国かル・ルデの庭の Enigmatic Footprints を調べて、そのジョブの「断片」（だいじなもの）をもらえます。条件を満たした全部のジョブの分を、一度にもらえます。</li></ul>
<p>Aurix は、ル・ルデの庭（G-8）の「???」を調べると出てきます。装備は、ヴァナ・ディールの次の日に受け取ります。</p>
<h2 id="r2" data-a="レリック+2・レリック装束+2・レリック119+2・面具の破片・胴具の破片・手具の破片・脚具の破片・足具の破片">「+1」→「+2」に要る物</h2>
${g(['部位', '破片（自分のジョブの物）', '部位の素材', 'ジョブの素材'], SLOT.map((s, i) => [s, `${REL[i][0]} 2個`, `${il(REL[i][2])} 1個`, '<a href="#job">下の表</a>の物を1個']))}
<h2 id="r3" data-a="レリック+3・レリック装束+3・レリック119+3・闇の面具・闇の胴具・闇の手具・闇の脚具・闇の足具">「+2」→「+3」に要る物</h2>
${g(['部位', '破片（自分のジョブの物）', '闇の防具（自分のジョブの物）', '部位の素材'], SLOT.map((s, i) => [s, `${REL[i][0]} 2個`, `${REL[i][1]} 2個`, `${il(REL[i][3])} 2個`]))}
<p>「+1」から「+3」まで進めると、1部位で破片4個・闇の防具2個です。全部を勲章と替えるなら、${il('獣人勲章')}12枚と${il('獣神勲章')}6枚になります。</p>
<h2 id="job">ジョブで決まる素材（「+2」にする時）</h2>
${g(['素材', '使うジョブ'], [...new Set(Object.values(JOB).map(v => v[1]))].map(m => [il(m), Object.entries(JOB).filter(([, v]) => v[1] === m).map(([j]) => full(j)).join('・')]))}
<p>合成ギルドの店で1,126,125ギルです。${a('omen.html#af', 'AFを「+2」にする時')}も、同じジョブは同じ素材を使います。</p>
<h2 id="get" data-a="獣人勲章・獣神勲章・破片の集め方・レリックの素材の集め方">集め方</h2>
<ul><li><b>破片</b>：WAVE1の敵が落とします${one}。${il('獣人勲章')}3枚を、破片1個と替えてもらうこともできます。</li><li><b>闇の防具</b>：WAVE2の敵が落とします${one}。${il('獣神勲章')}3枚を、闇の防具1個と替えてもらうこともできます。</li><li>頭・両手・両脚・両足の物は、上の表のエリアで出ます。胴の物は、どのエリアでも出ますが、落とすのはNMだけです。</li><li><b>勲章</b>：${il('錆びた認識票')}100枚を獣人勲章1枚、${il('黒ずんだ認識票')}100枚を獣神勲章1枚に替えられます${one}。交換の相手はどれも Aurix です。</li><li><b>「+2」の部位の素材</b>：${a('menace.html#relic', 'メナスインスペクター')}のボスが落とします。</li><li><b>「+3」の部位の素材</b>：${a('contents.html#vagary', 'ベガリーインスペクター')}のボスが落とします。どのボスかは、それぞれの品のページにあります。</li></ul>
<h2 id="list" data-a="レリック装束の打ち直し一覧・ジョブごとの破片">ジョブと部位の一覧</h2>
<p>上から、破片・闇の防具・「+2」・「+3」の順です。名前を押すと、品のページが開きます。</p>
${g(['ジョブ', ...SLOT], Object.keys(JOB).map(j => [full(j), ...SLOT.map((_, s) => cell(j, s))]))}
<p class="same">${a('jobsets.html#relic', 'レリック装束の一覧')}${a('omen.html#af', 'AFの打ち直し')}${a('divergence.html', 'ダイバージェンスの進み方と戦利品')}${a('setbonus.html', '揃えると効果が付く装備')}${a('augment.html', 'オーグメント一覧')}</p>
<p class="note">条件・部位とエリア・勲章と替えられる事・減った後の個数は、公式のバージョンアップ情報（2017年11月〜2018年3月・2021年11月・2025年5月）が元です。破片を「+2」で2個使う事、勲章が3枚の事、ジョブで決まる素材は、「FF11用語辞典」と <a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>（<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）を突き合わせました。部位の素材を落とす相手は、FFXIclopedia が元です。ゲームの中では確かめていません。</p></main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: rf.nR, tile: tile(`${BASE}${rel}`, 'レリック装束を+2・+3にする素材', rf.nR, '破', 'ex') };
}
