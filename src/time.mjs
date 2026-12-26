// ヴァナ・ディールの曜日・時間・月齢 → time.html。今の曜日・時刻と、次に来る時刻は見ている人のブラウザで計算する（2026-12-16 クロド）
// 起点（日本時間 2002-01-01 00:00＝天晶暦 886-01-01 00:00・火曜日）は、FF11用語辞典「ヴァナ・ディール時間」と有志が公開しているゲームのデータで一致。
// 月齢の区切り（7日ごと・新月から）は用語辞典「月齢」。ゲームのデータの式で一番暗い日・一番明るい日が、新月・満月の区切りの中に入ることも確かめた。
import { AREA } from './mapimg.mjs';
import fs from 'node:fs';
import path from 'node:path';

// 並びは曜日の順。[曜日, 強まる属性, 弱まる属性]
const DAYS = [['火', '火', '氷'], ['土', '土', '雷'], ['水', '水', '火'], ['風', '風', '土'], ['氷', '氷', '風'], ['雷', '雷', '水'], ['光', '光', '闇'], ['闇', '闇', '光']];
const MOONS = [['新月', '釣りの釣果が上がる'], ['三日月', 'チョコボ掘りで属性鉱石を掘る条件のひとつ'], ['七日月', ''], ['上弦の月', '釣りの釣果が下がる'], ['十日夜', ''], ['十三夜', ''], ['満月', '釣りの釣果が上がる。ロ・メーヴのムーンゲートが開くなど'], ['十六夜', ''], ['居待月', ''], ['下弦の月', '釣りの釣果が下がる'], ['二十日余月', ''], ['二十六夜', '']];

// ブラウザで動く計算。ヴァナの1日＝地球の3,456秒（57分36秒）
const SCRIPT = `(function(){
var E=1009810800,D=3456,W=${JSON.stringify(DAYS.map(d => d[0]))},M=${JSON.stringify(MOONS.map(m => m[0]))},$=function(i){return document.getElementById(i)},p=function(n){return(n<10?'0':'')+n};
var f=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
var J=function(d){return f.format(new Date((E+d*D)*1000))},last=-1;
function tick(){var s=Date.now()/1000-E,d=Math.floor(s/D),m=Math.floor((s-d*D)*25/60),w=d%8,o=Math.floor(d/7)%12,i,n;
$('vt').textContent=W[w]+'曜日 '+p(Math.floor(m/60))+':'+p(m%60);
$('vd').textContent='天晶暦'+(886+Math.floor(d/360))+'年'+(Math.floor(d%360/30)+1)+'月'+(d%30+1)+'日・'+M[o];
if(d===last)return;last=d;
for(i=0;i<8;i++){n=(i-w+8)%8;$('d'+i).textContent=n?J(d+n)+'から':'今（'+J(d+1)+'まで）'}
var b=Math.floor(d/7);for(i=0;i<12;i++){n=(i-o+12)%12;$('m'+i).textContent=n?J((b+n)*7)+'から':'今（'+J((b+1)*7)+'まで）'}}
tick();setInterval(tick,1000)})();`;

export function writeTime(ctx) {
  const { SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT } = ctx;
  const rel = 'time.html';
  const tbl = (h1, h2, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${rows.map(([a, b]) => `<div class="r"><div class="c-n">${a}</div><div class="c-fx">${b}</div></div>`).join('')}</div>`;
  const html = head(`ヴァナ・ディールの曜日と時間・月齢｜${SITE_SHORT}`, 'FF11の今の曜日・時刻・月齢と、それぞれの曜日・月齢が次に来る日本時間。曜日で強まる属性と弱まる属性、地球時間との換算も。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › ヴァナ・ディールの曜日と時間・月齢</p><h1>ヴァナ・ディールの曜日と時間・月齢</h1>
<p class="lead">今のヴァナ・ディールは <b id="vt" style="white-space:nowrap">（計算中）</b><br><small id="vd"></small></p>
<p class="note">お使いの端末の時計から計算しています。ゲームの中では、メインメニューの「現在時刻」か <a href="${BASE}commands.html">テキストコマンド</a> の /clock で確かめられます。</p>
<p class="same"><a href="#day">曜日</a><a href="#clock">時間の換算</a><a href="#moon">月齢</a></p>
<h2 id="day" data-a="曜日・火曜日・土曜日・水曜日・風曜日・氷曜日・雷曜日・光曜日・闇曜日・曜日の順番">曜日の順番と属性</h2>
<p>曜日は8つで、下の順に回ります。その曜日の属性は魔法命中率と魔法ダメージが10%上がることがあり、弱まる属性は10%下がることがあります（いつも効くわけではありません）。</p>
${tbl('曜日', '属性と、次に来る日本時間', DAYS.map(([d, u, x], i) => [`${d}曜日`, `${u}属性が強まる・${x}属性が弱まる<br><small id="d${i}"></small>`]))}
<p class="same"><a href="${BASE}latent.html#lt4">曜日・時間・月齢で効く装備</a></p>
<h2 id="clock" data-a="ヴァナ時間・地球時間・昼・夜・夜間・天晶暦">ヴァナ・ディールの時間と地球の時間</h2>
<p>ヴァナ・ディールの時間は、地球の25倍の速さで進みます。</p>
${tbl('ヴァナ・ディール', '地球の時間', [['1時間', '2分24秒'], ['1日', '57分36秒'], ['8日（曜日が1周）', '7時間40分48秒'], ['84日（月齢が1周）', '3日と8時間38分24秒']])}
${tbl('アイテムの説明の言葉', 'ヴァナ・ディールの時刻', [['早朝', '6:00〜7:00'], ['日中', '6:00〜18:00'], ['夕方', '17:00〜18:00'], ['夜間', '18:00〜6:00']])}
<p class="note">天候も、ヴァナ・ディールの月（季節）と時刻で出やすさが変わります。エリアごとの「属性の天候が出やすい月と時刻」は、<a href="${BASE}maps/index.html">${AREA}</a>の各エリアのページの「天候の出やすさ」に載せています（例：<a href="${BASE}maps/7.html">アットワ地溝</a>）。</p>
<h2 id="moon" data-a="月齢・新月・満月・上弦の月・下弦の月・ムーンゲート">月齢</h2>
<p>月齢は12段階で、ヴァナ・ディールの7日（地球の6時間43分12秒）ごとに進みます。</p>
${tbl('月齢', '影響の例と、次に来る日本時間', MOONS.map(([n, t], i) => [n, `${t ? esc(t) + '<br>' : ''}<small id="m${i}"></small>`]))}
<p class="note">月齢の切り替わりの時刻は計算した目安です。月齢が条件になる物は、ゲームの中の /clock で確かめてください。曜日・時間・月齢の決まりは「FF11用語辞典」の 曜日・ヴァナ・ディール時間・月齢 の記事を参考に、曜日と時刻の起点は有志が公開しているゲームのデータ（GPLv3）とも合わせています。</p>
</main><script>${SCRIPT}</script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: DAYS.length };
}
