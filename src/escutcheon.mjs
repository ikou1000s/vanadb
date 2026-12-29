// 合成職人の盾（エスカッション）の作り方 → escutcheon.html（2026-12-25・Addness fc1958b6）
// 元：src/escutcheon.json（tools/escutcheon/make.mjs）。流れと数は用語辞典、前半の材料・ポイント・担当の人は FFXIclopedia「Escutcheons」と一致、材料は合成レシピのデータとも一致
import fs from 'node:fs';
import { fitTables } from './fittable.mjs'; import { srcMarks } from './srcmark.mjs';
import path from 'node:path';
const LV = [['Lv1', '溶解:火 衝撃:雷 硬化:氷 振動:水 貫通:光 切断:土 炸裂:風 収縮:闇'], ['Lv2', '核熱:火光 分解:風雷 湾曲:氷水 重力:土闇'], ['Lv3', '光:火風雷光 闇:氷土水闇']].flatMap(([v, t]) => t.split(' ').map(x => [v, ...x.split(':')])); // 下の「努力の極致」の表と同じ
const ANCHOR = { 木工: 'wood', 鍛冶: 'smith', 彫金: 'gold', 裁縫: 'cloth', 革細工: 'leather', 骨細工: 'bone', 錬金術: 'alchemy', 調理: 'cook' };
// 品のページの「使い道（エスカッション）」：課題・依頼で作る品と、幻珠（2026-12-26・Addness 62ef583c。escutcheon.html にだけ出ていた約180品のうち、課題・依頼の品と幻珠）
export function escUse({ items, esc, BASE }) {
  const D = JSON.parse(fs.readFileSync(new URL('./escutcheon.json', import.meta.url), 'utf8')), M = new Map(), nm = new Map(), add = (id, h) => { if (!M.has(id)) M.set(id, []); M.get(id).push(h); };
  for (const [id, it] of items) if (it.ja && !nm.has(it.ja)) nm.set(it.ja, id);
  for (const [c, d] of Object.entries(D)) { const l = `<b><a href="${BASE}escutcheon.html#${ANCHOR[c]}">${c}の盾</a></b>`;
    for (const [id, n, nq] of d.roe) add(id, `${l} 2回目の強化の課題：${n}回作る${nq ? '（HQは数えない）' : ''}`);
    for (const [g, , its] of d.gm) for (const [id, n] of its) add(id, `${l} 3回目の強化の依頼「${esc(g)}」：${n}個作る（HQは数えない。同じ組のほかの品になることもある）`); }
  for (const [v, n, e] of LV) { const id = nm.get(n + 'の幻珠'); if (id) add(id, `<b><a href="${BASE}escutcheon.html#apex">努力の極致</a></b> 4回目の強化で、努力の結晶に精神力をためる時に使う：連携${v}・合わせるクリスタルは${[...e].map(x => (x === '火' ? '炎' : x)).join('・')}`); }
  return { size: M.size, html: id => (M.has(id) ? `<h2 id="escuse">使い道（エスカッション作り）</h2><ul class="acq">${M.get(id).map(x => `<li>${x}</li>`).join('')}</ul><p class="note">合成職人の盾を育てる時に出る課題・依頼・材料です。流れは <a href="${BASE}escutcheon.html">エスカッションの作り方</a>。</p>` : '') };
}
export function writeEscutcheon({ SITE, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const D = JSON.parse(fs.readFileSync(new URL('./escutcheon.json', import.meta.url), 'utf8')), C = Object.keys(D), K = { 木工: ['木', 'wood'], 鍛冶: ['鍛', 'smith'], 彫金: ['彫', 'gold'], 裁縫: ['裁', 'cloth'], 革細工: ['革', 'leather'], 骨細工: ['骨', 'bone'], 錬金術: ['錬', 'alchemy'], 調理: ['調', 'cook'] }, miss = [];
  const NPC = { 木工: 'Luren（北サンドリア E-3）', 鍛冶: 'Ore Guzzler（北サンドリア E-6）・Esvin（大工房 E-7）', 彫金: 'Puyutete（バストゥーク商業区 H-8）', 裁縫: 'Julissois（ウィンダス森の区 G-12）', 革細工: 'Wolden-Bolden（南サンドリア D-9）', 骨細工: 'Tergil（ウィンダス森の区 H-12）', 錬金術: 'Yek Falimeygo（バストゥーク鉱山区 L-7）', 調理: 'Isanie（ウィンダス水の区 E-9）' };
  const il = id => { const it = items.get(id); if (!it) { miss.push(id); return esc(String(id)); } return hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja); };
  const nm = new Map(); for (const [id, it] of items) if (it.ja && !nm.has(it.ja)) nm.set(it.ja, id);
  const nl = n => { const id = nm.get(n); if (id == null) { miss.push(n); return esc(n); } return il(id); };
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, line = (k, v) => (v ? `<div><small>${k}</small> ${v}</div>` : ''), row = (n, v, s = '') => `<div class="r"><div class="c-n"><b>${n}</b>${s ? `<small>${s}</small>` : ''}</div><div class="c-fx">${v}</div></div>`;
  const tbl = (x, y, b) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${x}</div><div class="c-fx">${y}</div></div>${b}</div>`;
  const craft = c => { const d = D[c], [k, f] = K[c], m = n => nl(`${n}：${k}`), S = d.shield;
    return `<h2 id="${f}" data-a="${c}のエスカッション・${c} 盾">${c}</h2>${tbl('段階', '要る物と、もらい方', [
      row('1. 最初の盾', `${il(S[0])}<div>Mewk Chorosap からもらいます。</div>`),
      row('2. 1回目の強化', `${il(S[1])}${line('材料', [il(S[0]), m('努力の結晶'), m('ミスリルビス') + '×2', m('カンファー材')].join('・'))}`, '合成スキル+1'),
      row('3. 2回目の強化', `${il(S[2])}${line('材料', [il(S[1]), m('努力の結晶'), m('ゴールドビス'), m('カンファー材'), m('チタンフレーム')].join('・'))}${line(`${nl(`チタンフレーム：${k}`)}をもらう課題`, d.roe.map((r, i) => `${i + 1}. ${il(r[0])}を${r[1]}回${r[2] ? '（HQは数えない）' : ''}`).join('　'))}`, '合成スキル+2'),
      row('4. 3回目の強化', `${il(S[3])}${line('材料', [il(S[2]), m('努力の結晶'), m('プラチナビス') + '×2', m('セコイア材'), m('クロモリ板'), m('サヌカイト')].join('・'))}${line('クロモリ板とサヌカイトをもらう依頼（4つの組から1つずつ、運で決まる・HQは数えない・<a href="#order">作る場所が決まっている</a>）', d.gm.map(([g, own, l]) => `<br>${esc(g)}${own && c !== '調理' ? '（先に作って持ち込める）' : ''}：${l.map(([i, n]) => `${il(i)}${n}個`).join('／')}`).join(''))}`, '合成スキル+2・合成速度+60'),
      row('5. 完成', `<b>${il(S[4])}</b>${line('材料', [il(S[3]), m('努力の極致'), m('アダマンビス') + '×2', m('ジュラルミン板'), m('ギルドプレート')].join('・'))}`, '上の「完成した盾の性能」')].join(''))}<p class="note">職人ポイントの担当：${NPC[c]}　${a(`synth/${f}.html`, `${c}のレシピ一覧`)}</p>`; };
  const pt = [['1回目', 'ビス3,000×2・カンファー材5,000', 11000], ['2回目', 'ビス8,000・カンファー材5,000', 13000], ['3回目', 'ビス10,000×2・セコイア材8,000', 28000], ['4回目', 'ビス20,000×2・ジュラルミン板30,000', 70000]];
  const o = n => nl(n + 'の幻珠'), cr = l => l.split('').map(x => ({ 火: '炎', 雷: '雷', 氷: '氷', 水: '水', 光: '光', 土: '土', 風: '風', 闇: '闇' })[x]).join('・');
  const rel = 'escutcheon.html', html = head(`エスカッション（合成職人の盾）の作り方｜8つの合成の材料・課題・職人ポイント｜${SITE_SHORT}`, 'FF11の合成職人の盾「エスカッション」の作り方。木工・鍛冶・彫金・裁縫・革細工・骨細工・錬金術・調理の8つについて、5段階の材料、ギルドマスターの課題と依頼の品、職人ポイントの合計、努力の極致の作り方をまとめました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › エスカッション</p><h1>エスカッション（合成職人の盾）の作り方 <span class="cnt">8種</span></h1>
<p class="lead">合成をする人のための、いちばん強い盾です。5段階に分けて育て、最後まで作ると、HQが出やすく素材を失いにくくなります。</p>
<nav class="bands"><a href="#flow">流れ</a><a href="#point">職人ポイント</a><a href="#crystal">努力の結晶</a><a href="#apex">努力の極致</a><a href="#stat">性能</a>${C.map(c => `<a href="#${K[c][1]}">${c}</a>`).join('')}</nav>
<h2 id="flow" data-a="エスカッションの流れ・エスカッションの始め方">流れ</h2>
${tbl('知りたい事', '答え', row('始める条件', '作りたい合成のスキルが「高級職人」になっていること。釣りと錬成にはありません。') + row('始め方', 'ジュノ港（G-8）の Mewk Chorosap から最初の盾をもらい、その合成のギルドマスターに渡します。') + row('1段階ごとにする事', '①盾を付けて合成し、「努力の結晶」をもらう ②職人ポイントで部品と交換する ③課題や依頼の品を作る（2回目と3回目） ④土のクリスタルで合成する ⑤できた盾をギルドマスターと Mewk Chorosap に見せる。次の段階は、エリアを出入りしてから、盾を Mewk Chorosap、ギルドマスターの順にもう一度渡すと始まります。課題や依頼の品は、その後に作ります。') + row('2回目から要る物', `${a('contents.html#eminence', 'エミネンス・レコード')}の「始まりの軌跡」を終えていること。`) + row('気を付ける事', '作っている間は、その合成のランクを返上できません。途中でやめると、最初の段階と職人ポイント0からやり直しです。強化の合成にふつうに失敗した時は、努力の結晶だけがなくなる事があります。合成中にエリアを移ったり攻撃を受けたりした時は、材料が全部なくなります。盾も材料の1つなので、敵のいない街の中で合成します。') + row('盾をなくした時', '第2～第4段階の盾は、GMに頼むと、代わりの盾（-1）をもらってその段階からやり直せます。1アカウントに1回だけです。'))}
<h2 id="order" data-a="エスカッションの依頼・クロモリ板の依頼・指定生産・持ち込み">3回目の強化の依頼：作る場所が決まっている</h2>
<p>クロモリ板とサヌカイトをもらう依頼の品は、ギルドマスターに言われた人の近くで合成し、その人に渡します。近づくと「合成数をカウントするエリアの中に入りました」と出ます。ほかの場所で先に作った物は数えられません。先に作って持ち込めるのは「素材」の組だけです（調理は、スィーツもその場で作ります）。</p>
<p>どの品になるかは、受けるまで分かりません。作りにくい品の時はキャンセルし、ヴァナ・ディールの0時を過ぎてから受け直すと、選び直しになります。</p>
<h2 id="point" data-a="職人ポイント・合成セット・クラフターポイント・Crafter Points">職人ポイント：全部で${pt.reduce((s, x) => s + x[2], 0).toLocaleString()}</h2>
<p>ギルドの担当の人に「合成セット」を渡すと、書いてある品質値の数だけもらえます。合成セットは、ふつうのクリスタルの代わりに「アナリシスクリスタル」（ギルドポイントで交換）で作ります。ためられるのは50,000までです。いっぱいの時に渡すと、セットだけ取られてポイントは増えません。</p>
<div class="tw"><table class="grid"><tr><th>強化</th><th>交換する部品</th><th>合計</th></tr>${pt.map(([n, d, s]) => `<tr><th>${n}</th><td>${d}</td><td>${s.toLocaleString()}</td></tr>`).join('')}</table></div>
<p class="note">クロモリ板とサヌカイトは依頼でもらえます。なくした時だけ、1つ15,000ポイントで交換します。</p>
<h2 id="crystal" data-a="努力の結晶の作り方・精魂度">努力の結晶：精魂度を100%にする</h2>
${tbl('知りたい事', '答え', row('やり方', '盾を付けて、その合成をくり返します。盾の「精魂度」が100%になったら、ギルドマスターに渡すともらえます。') + row('1回で上がる量', 'NQ 0.2%・HQ1 0.3%・HQ2 0.4%・HQ3 0.5%。レベルの低いレシピでも同じです。') + row('同じ物を作り続けた時', '同じレシピのNQが続くと、上がる量が1回ごとに0.02%ずつ減ります（10回続くと0）。何種類かを交ぜて作ります。') + row('早く上げるには', '盾に、上がりやすくなる条件（曜日・クリスタルの属性・素材の数など）が出ている時があります。それに合わせて作ると、HQで上がる量は2倍（HQ3なら1.0%）、NQは0.2%増えます。条件は合成のたびに変わる事があるので、1回ごとに盾を見ます。') + row('合成の回数の目安', '1枚目の盾で150〜200回くらい。条件に合う回数で変わります。') + row('最初の盾の弱点', '最初の盾は合成がとても失敗しやすく、精魂度が約3.3%上がるたびに少しずつ直ります。安い素材で始めます。') + row('2枚目の盾の弱点', '1枚目と反対で、上げるほど合成が失敗しやすくなります（6%ごとに成功率−1、最大−15）。高い素材は早いうちに使い、終わりに近づいたら安い素材にします。') + row('渡した後の精魂度', '努力の結晶をもらうと、1枚目は66.66%、2枚目は80%に下がります。結晶をなくさなければ、上げ直さなくてよいです。'))}
<h2 id="apex" data-a="努力の極致の作り方・シンフォII・合成連携・幻珠">努力の極致：精神力を10万ためる</h2>
<p>4回目の強化だけに要ります。順番は次の通りです。</p>
<ol><li>4回目の強化を始めてから、新しい努力の結晶を1個もらい、Mewk Chorosap に渡して説明を聞きます。</li><li>下の装置で、努力の結晶に精神力を10万ためます。「努力の極致」に変わります。</li><li>土のクリスタル・盾・努力の極致・アダマンビス2個・ジュラルミン板を Mewk Chorosap に渡し、もう一度話します。</li><li>ギルドマスターに話してから、ジュノの Mewk Chorosap に戻って話すと、「ギルドプレート」がもらえます。</li><li>ギルドプレートも入れて、最後の合成をします。</li></ol>
<p>装置は、Mewk Chorosap の横の Synthesis Focuser II です。クリスタル・幻珠・触媒を入れて合成します。連携がつながる順に使うと多くたまり、つなげないと1ずつです。</p>
<div class="tw"><table class="grid"><tr><th>連携</th><th>幻珠とクリスタル</th><th>1回の精神力</th></tr>
<tr><th>Lv1</th><td>${[['溶解', '火'], ['衝撃', '雷'], ['硬化', '氷'], ['振動', '水'], ['貫通', '光'], ['切断', '土'], ['炸裂', '風'], ['収縮', '闇']].map(([n, e]) => `${o(n)}（${cr(e)}）`).join('・')}</td><td>2</td></tr>
<tr><th>Lv2</th><td>${[['核熱', '火光'], ['分解', '風雷'], ['湾曲', '氷水'], ['重力', '土闇']].map(([n, e]) => `${o(n)}（${cr(e)}）`).join('　')}</td><td>5（HQで8〜10）</td></tr>
<tr><th>Lv3</th><td>${[['光', '火風雷光'], ['闇', '氷土水闇']].map(([n, e]) => `${o(n)}（${cr(e)}）`).join('　')}</td><td>15（HQで23〜29）</td></tr></table></div>
<p>つなぎ方は武器の連携と同じです（${a('mb.html', '連携とマジックバーストの早見表')}）。触媒は Mewk Chorosap が売っていて、幻珠1個につき1個使います（300ギル・8,000ギル・40,000ギルの3種類）。同じクリスタルや同じ連携を続けると、装置が不安定になって暴発し、精神力が減ります。</p>
<p><b>幻珠とクリスタルの組が上の表と違うと、必ず失敗して、使った物が全部なくなります。</b>合っていても、まれに失敗します。装置に入れた触媒は取り出せません（クリスタルと幻珠は取り出せます）。</p>
<p class="note">幻珠は、少なくても1万個以上要ります。</p>
<h2 id="stat" data-a="エスカッションの性能・芸術家肌">完成した盾の性能</h2>
${tbl('いつ', '効果（その合成だけ）', row('付けている間', 'スキル+2・合成速度+240・素材を失う確率−5%・HQ成功率+2') + row('エンチャントを使うと', 'さらに、素材を失う確率−15%・HQ成功率+3・サブスキル+10（70まで）。そのかわり、NQができなくなります。30分続き、エリアを移るか盾を外すと消えます。1時間に1回使えます。'))}
${C.map(craft).join('')}
<p class="same">${a('craftguild.html', '合成ギルドの場所・合成サポート')}${a('guild.html', 'ギルドポイント')}${a('enchant.html', '使うと効果が出る装備')}${a('mb.html', '連携の早見表')}</p>
<p class="note">「FF11用語辞典」のエスカッション・職人ポイント・合成（目標）・クロモリ板・Synthesis Focuser II の記事と、FFXIclopedia（<a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の Escutcheons が元です。2回目の強化までの材料とポイント、担当の人は両方で一致しました。精魂度の数字は FFXIclopedia だけが元で、1枚目と2枚目の盾の物です（3枚目からは書かれていないので、違う所があり得ます）。3回目からの課題とポイントは用語辞典だけが元です。職人ポイントの合計はこのサイトで足した数です。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (miss.length) console.log('エスカッション：見つからない名前', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), srcMarks(fitTables(html)));
  return { urls: [`${ORIGIN}/${rel}`], count: C.length, tile: tile(`${BASE}${rel}`, 'エスカッション（合成職人の盾）の作り方', C.length, '盾', 'ex') };
}
