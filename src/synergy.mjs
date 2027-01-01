// 錬成（シナジー）→ synergy.html
// レシピ：FFXIclopedia（CC BY-SA 3.0）の各アイテムのページ（data/synergy.json・src/fetch_synergy.mjs）。
// 取れなかった日は、もう一つの公開データ（lsb.synergy）の分だけを出す。
import fs from 'node:fs';
import path from 'node:path';
import { enIndex } from './itemkey.mjs';

// 外のウィキのつづり間違い・長い呼び方 → ゲーム内の英語名（2026-12-25。つながらずに英語のまま出ていた物）
const FIX = { 'kholomodumo hide': 'kholomo. hide', 'turbid broth': 'turpid broth', 'roasted almond': 'roasted almonds', 'kacura subligar+1': 'kacura subligar +1', 'swevern boots +1': 'sweven boots +1', 'titainum bolt heads': 'tit. bolt heads', 'lightweight steel sheet': 'lt. steel sheet', 'phantasmal tatter': 'phant. tatter', "oberon's gold ingot": "oberon's gold", "ru'lude orchid vase": 'r. orchid vase', "san d'orian grape": "san d'or. grape" };
// 読んだレシピの名前をそろえる。HQの「+1」は、できる物の名前に付ける（ハイポーション+1 など）
// 錬成の「Expert」は師範（用語辞典 38009・38010・38013 の［錬成：師範］。ほかの合成の Expert は高級職人・2026-12-26）
// フュエルの量が外のウィキに無く、用語辞典にだけある物［火,氷,風,土,雷,水,光,闇］。鍵は素材を並べた物（2026-12-26）
const FE_FFO = { 'Seal of Seiryu': [0, 0, 65, 0, 0, 0, 0, 0] /* 23815 */, 'Ebon Coat+Furia Pigment': [0, 0, 20, 31, 0, 0, 0, 24] /* 18987 */, 'Ebon Cuffs+Furia Pigment': [0, 0, 21, 25, 0, 0, 0, 0] /* 19007 */, 'Furia Pigment+Shikkoku Kote': [0, 0, 21, 0, 0, 0, 0, 26] /* 19004 */, 'Colossal Skull+Corvine Abjuration: Head+Hrafn Coronet': [0, 0, 0, 0, 0, 0, 0, 49] /* 26759 */, 'Corvine Abjuration: Head+Huginn Coronet+Umbral Marrow': [0, 0, 0, 0, 0, 0, 0, 49] /* 26759 */ };
const feOf = r => (r.fe.some(x => x) ? r.fe : FE_FFO[r.ings.map(x => x[0]).sort().join('+')] || r.fe);
const fixRow = l => l.map(r => ({ ...r, fe: feOf(r), cap: /^expert$/i.test(String(r.cap || '').trim()) ? 'Veteran' : r.cap, result: FIX[String(r.result).toLowerCase()] || r.result, ings: r.ings.map(([n, q]) => [FIX[String(n).toLowerCase()] || n, q]), hq: r.hq.map(h => (/^\+\d$/.test(h) ? `${r.result} ${h}` : FIX[String(h).toLowerCase()] || h)) }));
// 外のウィキの書き間違い（2026-12-27。用語辞典 11018・10866・650 で確かめた）：サンダーパールの燃料の少ない方は「フリギアピアス+1」を使うレシピ、迷企羅凰羽兜の炎は64、ブラスインゴットは2個できる
const WSUB = { 'Fusion Bolt': [['Woodworking', 'Adept'], ['Goldsmithing', 'Recruit']], 'Zestful Sap': [['Woodworking', 'Expert']], 'Midrium Bullet': [['Alchemy', '71'], ['Smithing', '31']], 'Porxie Arrow': [['Woodworking', '??']] };
const WFIX = r => { const fe = r.fe.join();
  if (r.result === 'Thunder Pearl' && fe === '0,0,0,34,52,11,0,0') return { ...r, ings: r.ings.map(([n, q]) => [n === 'Phrygian Earring' ? 'Phrygian Earring +1' : n, q]) };
  if (r.result === 'Mekira-oto' && fe === '65,0,0,0,0,0,0,28') return { ...r, fe: [64, 0, 0, 0, 0, 0, 0, 28] };
  // 公式の告知と照らした直し（2027-01-01。18131・57116・7257・31309・48563。段とスキルの値は用語辞典 20034・38012・28208）：合成スキルの種類と、クアトリヘッドの羽根
  if (r.result === 'Artful Belt' && !r.ings.length) return { ...r, ings: [['Durium Chain', 1], ['Ruszor Leather', 1]] }; // 18131・用語辞典 25949
  // 段と燃料（告知 48563・52968、用語辞典）、材料が空だった品（用語辞典。naosu3）。ブレイダクスは告知にも用語辞典にも錬成が無いので外す
  if (r.result === 'Breidox' && !r.ings.length) return null;
  if (r.result === "Weaver's Cuffs" && !r.ings.length) return { ...r, cap: '24', subs: [['Clothcraft', '30']], ings: [['Green Rock', 2], ['Karakul Cloth', 1], ['Ruszor Leather', 2]], fe: [0, 0, 43, 78, 0, 0, 0, 0] };
  if (r.result === 'Meat Broth' && !r.ings.length) return { ...r, result: 'W. Meat Broth', cap: '26', subs: [['Cooking', '28']], ings: [['Gelatin', 1], ['Hare Meat', 1], ['Dhalmel Meat', 1], ['G. Sheep Meat', 1]], fe: [23, 0, 0, 0, 0, 36, 0, 0], yield: 2, hq: [], hqy: [4, 8, 12] };
  if (r.result === 'Porxie Arrow') return { ...r, cap: 'Artisan', subs: WSUB[r.result] };
  if (r.result === 'Beryllium Bolt') return { ...r, cap: 'Adept' };
  if (r.result === 'Beryllium Arrow') return { ...r, cap: 'Adept', fe: r.fe.some(x => x) ? r.fe : [72, 0, 52, 0, 0, 0, 0, 0] };
  if (WSUB[r.result]) return { ...r, subs: WSUB[r.result] };
  if (r.result === 'Cuauhtli Headpiece') return { ...r, ings: r.ings.map(([n, q]) => [n === 'Hippogryph Tailfeather' ? "Hippogryph Feather" : n, q]) };
  return r.result === 'Brass Ingot' && r.cap === 'Apprentice' && r.ings.length === 1 && r.ings[0][0] === 'Decayed Ingot' ? null : r; };
// 同じレシピの重なりを1つにする。NQ・HQ・素材の各ページから読むので同じ物が何度も来る。前は書いた字がそのまま同じ物だけを外していて、大文字小文字や、HQを「this」と書いた物が2件に数えられていた（2026-12-27）
// 取り込みに無いレシピ（src/synergy_add.json・公式の告知とFF11用語辞典）。同じ品が取り込みに入っていれば足さない
const ADD = JSON.parse(fs.readFileSync(new URL('./synergy_add.json', import.meta.url), 'utf8')).list;
const withAdd = l => { const have = new Set(l.map(r => String(r.result).toLowerCase())); return l.length ? [...l, ...ADD.filter(r => !r.names.some(n => have.has(n))).map(({ names, src, ...r }) => ({ ...r, off: 1 }))] : l; };
export const fixRows = l => { const by = new Map(), low = s => String(s ?? '').trim().toLowerCase();
  for (const r of fixRow(withAdd(l)).map(WFIX)) { if (!r) continue; const k = low(JSON.stringify([r.result, r.cap, r.yield, r.subs, r.ings.map(x => x.join('x')).sort(), r.fe])), o = by.get(k), named = x => x.hq.filter(h => !/^this$/i.test(h)).length; if (!o || named(r) > named(o)) by.set(k, r); }
  return [...by.values()]; };
// できる数。0＝資料に「?」とあって分からない物（2026-12-27）
export const yieldTxt = r => (r.yield > 1 ? ` ×${r.yield}` : r.yield === 0 || (r.yield === 1 && !r.hq.length && (r.hqy || []).some(n => n >= 10)) ? ' <span class="nl">（できる数は不明）</span>' : '');
// HQ の欄（synergy.html と品のページで同じ物を使う）。同じ品で数だけ増えるHQは、資料で品名の欄が空か「this」になっていて、前は一覧に出ていなかった（2026-12-27。用語辞典 23792・23815〜23817）
export const hqTxt = (r, link) => (r.hq.length ? r.hq.map((h, i) => (/^this$/i.test(h) ? (r.hqy[i] > 1 ? link(r.result) + ` ×${r.hqy[i]}` : '') : link(h) + (r.hqy[i] > 1 ? ` ×${r.hqy[i]}` : ''))).filter(Boolean).join('・') : (r.hqy || []).map((n, i) => (n > 0 ? `HQ${i + 1}は${n}個` : '')).filter(Boolean).join('・'));
export const FE = ['火', '氷', '風', '土', '雷', '水', '光', '闇'];
export const CRAFT = { woodworking: '木工', smithing: '鍛冶', goldsmithing: '彫金', clothcraft: '裁縫', leathercraft: '革細工', bonecraft: '骨細工', alchemy: '錬金術', cooking: '調理', fishing: '釣り' };
// 英語のランク名 → [その段の始めのスキル値, 日本語]
const RANK = { amateur: [0, '素人'], recruit: [11, '見習'], initiate: [21, '徒弟'], novice: [31, '下級職人'], apprentice: [41, '名取'], journeyman: [51, '目録'], craftsman: [61, '印可'], artisan: [71, '高弟'], adept: [81, '皆伝'], veteran: [91, '師範'], expert: [101, '高級職人'] };
export const capNum = t => { const r = RANK[String(t).trim().toLowerCase()]; if (r) return r[0]; const m = /\d+/.exec(t); return m ? Number(m[0]) : 0; };
export const capJa = t => { const r = RANK[String(t).trim().toLowerCase()]; return r ? r[1] : String(t || ''); };
const BANDS = [[10, '素人（〜10）'], [20, '見習（11〜20）'], [30, '徒弟（21〜30）'], [40, '下級職人（31〜40）'], [50, '名取（41〜50）'], [60, '目録（51〜60）'], [70, '印可（61〜70）'], [80, '高弟（71〜80）'], [90, '皆伝（81〜90）'], [100, '師範（91〜100）'], [999, '高級（101〜）'], [9999, 'スキル不明']]; // スキルの書いていないレシピは最後に分ける（2026-12-27。前は0として「素人」に入れていた）

export function writeSynergy(ctx) {
  const { items, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, lsb, hasPage } = ctx;
  const f = path.join(DATA, 'synergy.json');
  const wiki = fs.existsSync(f) ? fixRows(JSON.parse(fs.readFileSync(f, 'utf8'))) : [];
  // 英語名 → 品番（短い名前・長い名前・「piece of 〜」などを外した名前）
  const idx = enIndex(items, s => String(s).toLowerCase()); // 〜 of 外しの取り違えを防ぐ（src/itemkey.mjs・12/13）
  const idOf = n => idx.get(String(n || '').toLowerCase());
  const nm = (id, en) => (id ? (items.get(id) || {}).ja || en : en);
  const link = (en, id = idOf(en)) => (id && hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(nm(id, en))}</a>` : esc(nm(id, en)));
  const fewell = fe => fe.map((n, i) => (n ? `<span class="fw fw${i}">${FE[i]}${n}</span>` : '')).join('');
  let rows;
  if (wiki.length) {
    const seen = new Set();
    rows = wiki.filter(r => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }).map(r => ({ cap: String(r.cap || '').trim() ? capNum(r.cap) : 1000, capTxt: capJa(r.cap), res: link(r.result) + yieldTxt(r), ings: r.ings.map(([n, q]) => link(n) + (q > 1 ? ` ×${q}` : '')).join('、'), fe: fewell(r.fe) || '<span class="nl">不明</span>', subs: r.subs.map(([c, v]) => `${esc(CRAFT[c.toLowerCase()] || c)}${v ? ` ${esc(capJa(v))}` : ''}`).join('、'), hq: hqTxt(r, link) }));
  } else {
    rows = ((lsb && lsb.synergy) || []).map(r => ({ cap: 0, capTxt: '', res: link('', r.result), ings: r.ings.map(i => link('', i)).join('、'), fe: fewell(r.fe), subs: '', hq: '' }));
  }
  rows.sort((a, b) => a.cap - b.cap);
  const band = c => BANDS.find(([m]) => c <= m)[1];
  const groups = []; for (const r of rows) { const b = band(r.cap); if (!groups.length || groups[groups.length - 1][0] !== b) groups.push([b, []]); groups[groups.length - 1][1].push(r); }
  // 錬成のやり方（2027-01-01）：用語辞典 18674 錬成・18748 錬成窯・18673 フュエル・23625 錬成テクニック・18770 錬成ユニット・18865 Synergy Engineer・18751 携帯錬成窯・18764 モルダント・18672 リバータント・26575 錬成支援。操作で使う燃料の数、炉の耐久力、燃料50の補充は、英語の資料（FFXIclopedia・BG-Wiki）の検索結果とも合った
  const ji = ja => { for (const [i, x] of items) if (x.ja === ja && hasPage(i)) return `<a href="${BASE}item/${i}.html">${esc(ja)}</a>`; throw new Error('錬成のやり方：品が無い ' + ja); };
  const wi = (i, t) => `<a href="https://wiki.ffo.jp/html/${i}.html" rel="noopener" target="_blank">${t}</a>`;
  const dl = (h1, h2, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${h1}</div><div class="c-fx">${h2}</div></div>${rows.map(([x, t]) => `<div class="r"><div class="c-n"><b>${x}</b></div><div class="c-fx">${t}</div></div>`).join('')}</div>`;
  const how = `<h2 id="how" data-a="錬成のやり方・錬成の手順・錬成ユニット・錬成の始め方・錬成 爆発・不純物率・内圧・安全レバー操作・圧力ハンドル調整・結界メンテナンス・燃えがら清掃">錬成のやり方</h2>
<ol><li>錬成窯の近くにいる Synergy Engineer から、だいじなもの「錬成ユニット」を100ギルで買います。もらった時は、8属性の燃料が全部いっぱい（99）です。</li><li>錬成窯を調べて、自分が使う状態にします。1分以内に素材を入れないと、解けます。</li><li>属性の燃料を1つずつ入れて、窯の中の「属性力」を、レシピの目標の数字に近づけます。</li><li>全部の属性が目標との差3以内なら、必ず成功します。窯から光る白い湯気が出たら「錬成を完了する！」を選びます。差が小さいほど、HQになりやすいです。</li></ol>
<p>窯の耐久力が0になると失敗です。耐久力は、何もしなくても減ります。失敗しても素材は戻りますが、使った燃料は戻りません。錬成の途中で窯から離れても、失敗になります。素材を入れた人が、できた物を受け取ります。</p>
${dl('窯でできる操作', '使う燃料と、起きる事', [
    ['燃料を投入する', '選んだ属性を1つ。その属性力が5〜10くらい増え、弱い方の属性力が2減ります。並びは 火→氷→風→土→雷→水→火 で、右隣が減ります。光と闇は、たがいに減らします。'],
    ['安全レバー操作', '闇を6つ。不純物を減らします。'],
    ['圧力ハンドル調整', '闇を3つ。内圧を最大20下げます。'],
    ['結界メンテナンス', '光を6つ。耐久力を回復します（時間を延ばせます）。'],
    ['たたく！', '燃料なし。爆発しそうな時に使うと、低い確率で止められます。止まると不純物は0%になります。'],
    ['燃えがら清掃', '燃料なし。爆発の後に使うと、成功した時にもらえる灰が少し増えます。'],
  ])}
<h3 id="boom">爆発させないこつ</h3>
<ul><li>燃料を入れるたびに、「不純物率」と「内圧」が上がります。不純物率が30%までは爆発しません。31%から、爆発することがあります。</li><li>不純物率は、1回で5%以上上がります。自分の錬成スキルより高いレシピほど、大きく上がります。</li><li>爆発すると、ダメージと状態異常を受け、窯の耐久力も大きく減ります。内圧が高いほど、痛くなります。</li><li>30%に近づいたら「安全レバー操作」で下げてから、次を入れます。闇の燃料を多めに持っておきます。</li></ul>
<h3 id="fuel" data-a="フュエルの使い方・燃料の補充・錬成の燃料">燃料の足し方</h3>
${dl('足し方', '増える量', [
    ['Synergy Engineer に頼む', '燃料1つにつき100ギル。全部の属性をいっぱいにします（1つの属性だけは頼めません）。'],
    ['クリスタルを窯にトレード', '1個で、その属性が1つ。'],
    ['フュエルを窯にトレード', `${ji('炎のフュエル')}などを1個で、その属性が50。5,000ギルの補充と同じ量です。錬金術（スキル35）で、クリスタル・${ji('スライムオイル')}・${ji('ヨクモエール')}と、属性の原石から作れます。`],
  ])}
<p>トレードは、窯を自分が使う状態にしてからします。</p>
<h3 id="place" data-a="錬成窯の場所・錬成窯はどこ・Synergy Furnace・Synergy Engineer・携帯錬成窯の入手">錬成窯の場所</h3>
${dl('エリア', '場所（★には、レシピを教える Synergy Enthusiast もいます）', [
    ['南サンドリア', 'D-7・M-7★'], ['北サンドリア', 'F-4・F-3★'], ['サンドリア港', 'H-9の2階・H-9★'], ['バストゥーク港', 'I-8からJ-7★'], ['バストゥーク商業区', 'H-10からI-10・G-7★'], ['バストゥーク鉱山区', 'G-6・J-8★'], ['ウィンダス水の区', '南のG-8・北のL-11★'], ['ウィンダス港', 'C-7・H-6からH-7★'], ['ウィンダス石の区', 'J-9・I-12★'], ['ジュノ港', 'I-8・H-8★'], ['チョコボサーキット', '総合受付のH-9からH-10★'],
  ])}
<p>錬成スキル5以上で、クエスト<a href="${BASE}quest/bastok.html">「あの人のように」</a>（バストゥーク鉱山区 K-7 の Selliste）を終えると、${ji('携帯錬成窯')}がもらえます。町の外のフィールドの多くで、自分だけの窯を呼び出せます。</p>
<h3 id="ash" data-a="錬成の灰・灰の使い道・モルダントの入手・リバータントの入手・錬成テクニック">灰と、錬成テクニック</h3>
<p>成功すると、パーティの全員に「灰」がたまります（単位は Pz）。Synergy Engineer が、次の品と替えてくれます。</p>
${dl('品', '灰', [[ji('リバータント'), '25'], [ji('リバータント・ミニ'), '50'], ['モルダント30・45・60・75', '25・50・75・100（モルダント15だけは、1個500ギルで買えます）']])}
<p>モルダントは装備に紋様を刻む時に、リバータントは紋様を全部消す時に使います。錬成スキルが5上がるごとに、上の操作の1つを、Synergy Engineer にレベルアップしてもらえます（5段階まで・やり直しはできません）。</p>
<p class="note">やり方の節は、用語辞典の ${wi(18674, '錬成')}・${wi(18748, '錬成窯')}・${wi(23625, '錬成テクニック')} などが元です。操作で使う燃料の数と、フュエル1個で50たまることは、英語の資料とも合いました。燃料1つで増える属性力は、英語の資料では1〜10や5〜9とあり、割れています。爆発が始まる31%、場所、灰の数、失敗しても素材が戻る事は、用語辞典だけが元です。</p>
<h2 id="evolith" data-a="エヴォリスとは・エヴォリスの付け方・エヴォリスの入手・エヴォリスの使い道・紋様・紋様の刻み方・紋様の消し方・モルダントの使い方・リバータントの使い方">エヴォリスの付け方</h2>
<p>${ji('エヴォリス')}は、装備に性能を1つ足す石です。装備に「紋様」（石をはめる穴）を刻んでから、石をはめます。どちらも錬成でします。石ごとに、足せる性能・属性・形・サイズが決まっています。</p>
<ol><li>装備を Synergy Engineer にトレードして、紋様を刻めるか調べます。刻めるのは一部の装備だけで、紋様の種類と数（最大3つ）も装備ごとに決まっています。</li><li>装備とモルダントを錬成して、紋様を刻みます。モルダントは15・30・45・60・75があり、その数字のレベルまでの装備に使えます。刻んだ装備は、人に渡せなくなります。</li><li>装備とエヴォリスを錬成します。属性と形が紋様と同じで、紋様のサイズに収まる石だけがはまります。</li></ol>
${dl('形', '付く性能', [
    ['◎', 'SPアビリティの使用間隔の短縮（-1ごとに30秒）'],
    ['△', '決まった属性の魔法・忍術・歌を強くする物、HP・MP'],
    ['▲', '決まった種族の敵に効く物、状態異常への強さ'],
    ['▼', '決まった武器のウェポンスキルを強くする物、決まった天候の時に効く物'],
    ['◆', '決まった武器のウェポンスキルを強くする物、決まった属性の連携の時に効く物'],
  ])}
<ul><li>付け替え：別のエヴォリスを錬成すると、上書きできます。前の石は無くなります。</li><li>消す：${ji('リバータント')}で紋様を全部、${ji('リバータント・ミニ')}で1つずつ消せます。付けた石は無くなります。全部消すと、また人に渡せる装備に戻ります。</li><li>手に入れ方：下の<a href="#hunt">Hunt Registry</a>の報酬、茶色の宝箱（トレジャーキャスケット）、アビセアの一部のクエスト。</li></ul>
<h3 id="hunt" data-a="Hunt Registry・ハントレジストリ・ハントの登録・討伐依頼・バース・Scyld">Hunt Registry（討伐依頼）</h3>
<p>町の出口の近くなどにある赤い本です。決まったNMを倒す依頼を受けられ、報酬はエヴォリスと「バース」（討伐依頼だけのポイント）です。バースは、強いNMの依頼を受ける時に使います。</p>
<ol><li>本を調べて、依頼を1つ選びます。受けられるのは一度に1つです。町ごとに、選べるNMがちがいます。</li><li>そのNMを1体倒します。同じ依頼を受けた人どうしのパーティなら、全員が達成になります（経験値が入らないほど離れていると、数えません）。</li><li>本に報告して、報酬をもらいます。報告は、どの町の本でもできます。</li></ol>
<p>依頼は途中でやめられますが、使ったバースは戻りません。</p>
${dl('本のある町', '場所', [
    ['北サンドリア', 'E-8（ホームポイントの近く）'], ['バストゥーク鉱山区', 'I-9（南グスタベルグへの出口の近く）'], ['ウィンダス港', 'B-5（西サルタバルタへの出口の近く）'], ['ル・ルデの庭', 'I-10（モグハウスを出て右）'], ['ラバオ', 'G-11（出入り口）'], ['カザム', 'F-9（出入り口）'], ['ノーグ', 'H-9'], ['タブナジア地下壕', 'H-6（ホームポイントの横）'], ['アトルガン白門', 'L-8'], ['ナシュモ', 'G-8（ホームポイントの近く）'], ['南サンドリア〔S〕', 'K-10（東ロンフォール〔S〕への出口の近く）'], ['バストゥーク商業区〔S〕', 'G-4（北グスタベルグ〔S〕への出口の近く）'], ['ウィンダス水の区〔S〕', 'F-5（西サルタバルタ〔S〕への出口の近く）'],
  ])}
<p class="note">エヴォリスと Hunt Registry の節は、用語辞典の ${wi(18671, 'エヴォリス')}・${wi(18754, '紋様')}・${wi(18861, '討伐依頼')}・${wi(18727, 'Hunt Registry')} が元です。NMごとの報酬と、紋様を刻める装備の一覧も、そこにあります。付け方の流れ、紋様が最大3つな事、付け替えると前の石が無くなる事、報酬の2種類とバースの使い道は、英語の資料とも合いました。サイズは、用語辞典では「紋様の方が大きい事」、英語の資料では「石が入る大きさ」とあり、同じサイズではまるかは確かめていません。形ごとの性能、30秒、本の場所、やめた時にバースが戻らない事は、用語辞典だけが元です。1つ終えると次の依頼まで待ち時間があるという英語の資料もありますが、長さは確かめていません。</p>
<h2 id="list">レシピの一覧</h2>`;
  const rel = 'synergy.html';
  fs.writeFileSync(path.join(SITE, rel), head(`錬成（シナジー）のレシピ一覧（${rows.length}件）｜${SITE_SHORT}`, `FF11の錬成（シナジー）のレシピ${rows.length}件。錬成スキルの順に、できる物・素材・フュエル（属性ごとの量）・ほかに要るスキル・HQ。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}#synth">合成</a> › 錬成</p><h1>錬成（シナジー） <span class="cnt">${rows.length}件</span></h1>
<p class="lead">錬成窯に素材を入れ、属性の燃料を足して、表の「フュエル」の数字（目標の属性力）に近づける合成です。数字は、アイテムのフュエルの個数ではありません。錬成スキルの順に並べています。できる物・素材の名前を押すと、アイテムのページへ。1人から6人でできます。</p><nav class="bands"><a href="#list">レシピの一覧</a><a href="#how">やり方</a><a href="#boom">爆発させないこつ</a><a href="#fuel">燃料の足し方</a><a href="#place">錬成窯の場所</a><a href="#ash">灰と錬成テクニック</a></nav>${how}${wiki.length ? '<p class="note">フュエルの「不明」は、量が資料に載っていないレシピです。</p>' : ''}
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="syn" placeholder="できる物・素材の名前で絞る"></div>
<nav class="bands">${groups.map(([b, l]) => `<a href="#sb-${BANDS.findIndex(x => x[1] === b)}" data-band="${b}">${b.replace(/（.*/, '')}<span>${l.length}</span></a>`).join('')}</nav>
<div class="tbl syn" id="syn" data-ck="sy"><div class="r h"><div class="c-lv">錬成</div><div class="c-n">できる物</div><div class="c-fx">素材</div><div class="c-ex">フュエル</div><div class="c-sb">ほかに要るスキル</div><div class="c-hq">HQ</div></div>${groups.map(([b, l]) => `<div class="band" id="sb-${BANDS.findIndex(x => x[1] === b)}" data-band="${b}">${b} <span>${l.length}件</span></div>${l.map((r, k) => `<div class="r" data-id="syn-${esc(String(r.capTxt))}-${k}-${esc(r.res.replace(/ <span class="nl">.*$/, '').replace(/<[^>]+>/g, '').slice(0, 20))}"><div class="c-lv">${esc(String(r.capTxt || ''))}</div><div class="c-n">${r.res}</div><div class="c-fx">${r.ings}</div><div class="c-ex">${r.fe}</div><div class="c-sb">${r.subs}</div><div class="c-hq">${r.hq || '<span class="nl">—</span>'}</div></div>`).join('')}`).join('')}</div>
<p class="note">${wiki.length ? 'レシピは FFXIclopedia（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Synergy" rel="noopener" target="_blank">Category:Synergy</a>）の各アイテムのページから集め、名前を日本語にした物です。そこに無い80件は、公式の告知の表とFF11用語辞典から足しました。この一覧は <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a> で使えます。数値は参考です。' : '元データ：有志が公開しているデータ。数値は参考です。'}</p></main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  return { home: tile(`${BASE}${rel}`, '錬成', rows.length, '炉', 'ex'), urls: [`${ORIGIN}/${rel}`], count: rows.length };
}
