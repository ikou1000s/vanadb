// 敵対心（ヘイト）の仕組みと、アビリティ・魔法ごとの数字 → enmity.html（2026-12-25・Addness fc1958b6）
// 元：src/enmity.json（tools/enmity/make.mjs。公開データ）。仕組みは用語辞典 441・2394・2742・2754。用語辞典に数字がある13個は、10個が一致・3個が20違い
import fs from 'node:fs'; import path from 'node:path'; import { readLua } from './lua.mjs';
import { fitTables } from './fittable.mjs';
export function writeEnmity({ SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const D = JSON.parse(fs.readFileSync(new URL('./enmity.json', import.meta.url), 'utf8')), S = readLua(path.join(DATA, 'spells.lua')), A = readLua(path.join(DATA, 'job_abilities.lua')), a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, rel = 'enmity.html', num = n => n.toLocaleString('en-US');
  const spl = id => (fs.existsSync(path.join(SITE, 'spell', id + '.html')) ? a(`spell/${id}.html`, esc(S.get(id).ja)) : esc(S.get(id).ja)), g = (h, r) => `<div class="tw"><table class="grid"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${r.map(q => `<tr><th>${q[0]}</th>${q.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const ok = l => l.filter(x => !/^[\x00-\x7f]+$/.test(x[3])), nm = (k, T) => ok(D[k].filter(x => T.get(x[0])).map(x => [...x, T.get(x[0]).ja])), pick = l => l.filter(x => x[1] + x[2] >= 320).sort((x, y) => y[1] + y[2] - x[1] - x[2] || x[3].localeCompare(y[3], 'ja'));
  const ab = pick(nm('ab', A)), sp = pick(nm('sp', S)), blue = sp.filter(x => S.get(x[0]).type === 'BlueMagic'), oth = sp.filter(x => S.get(x[0]).type !== 'BlueMagic'), row = f => x => [f(x), num(x[1]), num(x[2]), num(x[1] + x[2])], H = n => [n, '累積', '揮発', '合計'];
  if (ab.length < 25 || sp.length < 40) throw new Error('敵対心の表が少なすぎる：' + ab.length + '・' + sp.length);
  const html = head(`敵対心（ヘイト）の仕組みと、アビリティ・魔法の数字｜累積と揮発・上限・減り方｜${SITE_SHORT}`, `FF11の敵対心（ヘイト）の早見表。時間で減る「揮発」と、ダメージを受けると減る「累積」の違い、上限、減る速さ、装備の敵対心の上限と、挑発・フラッシュなど${ab.length + sp.length}種の数字。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › 敵対心（ヘイト）</p><h1>敵対心（ヘイト）の仕組みと数字</h1>
<p class="lead">敵は、敵対心の合計が一番高い人を狙います。敵対心には2種類あり、減り方が違います。</p>
<nav class="bands"><a href="#kind">2種類の違い</a><a href="#act">した事ごとの増え方</a><a href="#gear">装備の「敵対心」</a><a href="#ab">アビリティ</a><a href="#magic">魔法</a><a href="#blue">青魔法</a></nav>
<h2 id="kind" data-a="揮発ヘイト・累積ヘイト・ヘイトの上限・ヘイトキャップ・ヘイト・タゲ・タゲ固定・揮発型敵対心・不揮発型敵対心">2種類の違い</h2>
${g(['', '累積', '揮発'], [['減り方', 'ダメージを受けると減る（1,800×受けたダメージ÷最大HP）', '何もしなくても、1秒に60ずつ減る'], ['上限', '30,000', '30,000'], ['増えやすい事', '攻撃・攻撃魔法・回復', '挑発・フラッシュなど']])}
<ul><li>挑発は揮発が1,800なので、30秒でちょうど無くなります。</li><li>弱体魔法を受けると、累積が80減ります。</li></ul>
<h2 id="act" data-a="与ダメージのヘイト・ケアルヘイト・ケアルのヘイト・ファーストタッチ・ヘイトの計算・標準ダメージ">した事ごとの増え方</h2>
${g(['した事', '増え方'], [['最初に手を出す', '累積200・揮発900。攻撃が外れると0'], ['ダメージを与える', '累積の3倍の揮発が増える。敵のレベルが高いほど、同じダメージでも少ない'], ['HPを回復する', '累積の6倍の揮発が増える。何体かの敵に狙われている時は、敵の数で分かれる'], ['アイテムを使う', '累積1・揮発300'], ['範囲の強化', 'かかった人数の分だけ増える']])}
<ul><li>回復や強化は、まだ敵に知られていない人がしても増えません。</li><li>敵から十分に離れてした事は増えません。</li></ul>
<h2 id="gear" data-a="敵対心+の上限・敵対心 装備 上限・敵対心プラス・敵対心マイナス">装備の「敵対心」</h2>
<ul><li>「敵対心+1」で、増える量が1%増えます。「敵対心-1」なら1%減ります。</li><li>上限は+200、下限は-50です。メリットポイントやセンチネルなども、この中に入ります。</li><li>「敵対心+」は、ダメージを受けた時の累積の減り方も、半分の値で抑えます（+50%まで）。</li><li>${a('search.html?stat=' + encodeURIComponent('敵対心'), '敵対心の付いた装備を探す')}</li></ul>
<h2 id="ab" data-a="挑発のヘイト・アビリティの敵対心・ヘイトを稼ぐアビリティ">アビリティ <span class="cnt">合計320以上の${ab.length}種</span></h2>${g(H('アビリティ'), ab.map(row(x => a('ability/index.html#r-' + x[0], esc(x[3])))))}
<h2 id="magic" data-a="フラッシュのヘイト・魔法の敵対心・ヘイトを稼ぐ魔法">魔法 <span class="cnt">合計320以上の${oth.length}種</span></h2>${g(H('魔法'), oth.map(row(x => spl(x[0]))))}
<h2 id="blue" data-a="青魔法のヘイト・青魔法の敵対心">青魔法 <span class="cnt">合計320以上の${blue.length}種</span></h2>${g(H('青魔法'), blue.map(row(x => spl(x[0]))))}
<p class="same">${a('merits.html', 'メリットポイント')}${a('caps.html', '能力の上限')}${a('trust.html', 'フェイス')}</p>
<p class="note">数字は、敵対心の装備が何も無い時の値です。ダメージや回復量で増える分は入っていません。アビリティと魔法の数字は、有志が公開しているデータが元です。「FF11用語辞典」に数字がある13種と比べると、10種が一致し、フラッシュ・スタン・暗黒の3種は20だけ違いました。累積が「1」の物は、資料によっては0です。仕組みと計算式は用語辞典が元です。ゲームの中では確かめていません。</p></main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), fitTables(html));
  return { urls: [`${ORIGIN}/${rel}`], tile: tile(`${BASE}${rel}`, '敵対心（ヘイト）の仕組みと数字', ab.length + sp.length, '怒', 'ex') };
}
// 魔法のページの札「敵対心 累積◯・揮発◯」（2026-12-25）。ダメージ・回復で増える分は別
let _ab = null; export function enmityAb(id, BASE) { if (!_ab) _ab = new Map(JSON.parse(fs.readFileSync(new URL('./enmity.json', import.meta.url), 'utf8')).ab.map(x => [x[0], x])); const x = _ab.get(id); return x && x[1] + x[2] > 0 ? `<small class="acq1"><a href="${BASE}enmity.html">敵対心</a> 累積${x[1].toLocaleString('en-US')}・揮発${x[2].toLocaleString('en-US')}</small>` : ''; }
let _sp = null; export function enmityBadge(id, BASE) { if (!_sp) _sp = new Map(JSON.parse(fs.readFileSync(new URL('./enmity.json', import.meta.url), 'utf8')).sp.map(x => [x[0], x])); const x = _sp.get(id); return x && x[1] + x[2] > 0 ? `<a class="bd" href="${BASE}enmity.html">敵対心 累積${x[1]}・揮発${x[2]}</a>` : ''; }
