// エミネンス・レコードの目標の一覧 → roe-list.html（戦い・採集・コンテンツ）と roe-once.html（レベル・クエスト・ミッション）。品のページの「エミネンス・レコードの報酬」も（2026-12-25・Addness fc1958b6）
// 元：src/roelist.json（tools/roe/list.mjs。用語辞典の目標の記事と公開データを1件ずつ照らした。値が割れた物は r[9] に別の値）
// 1件＝[目標, する事, 回数, くり返し(1可・0不可・2日替わり), エミネンス, 経験値, キャパシティ, [[品, 個数]], メモ, 別の資料の値]
import fs from 'node:fs'; import path from 'node:path';
const D = JSON.parse(fs.readFileSync(new URL('./roelist.json', import.meta.url), 'utf8')), ONCE = /^[jqm]\d|^fm$/, AREA = /^(o\d|ad\d|z\d|p\d|at|al\d|ab|s\d)$/, pageOf = k => (ONCE.test(k) ? 'roe-once.html' : 'roe-list.html');
const POUCH = /^小袋【(シルト|ビーズ)】$/, num = n => Number(n).toLocaleString('en-US');
let _u = null; const uses = () => { if (_u) return _u; _u = new Map(); for (const s of D) for (const r of s.l) for (const [id, n] of r[7]) { if (!_u.has(id)) _u.set(id, []); _u.get(id).push([s, r, n]); } return _u; };
export const roeRewardIds = () => new Set(uses().keys());
const oneName = r => r[0].replace(/(実装段階では|\d{4}年\d+月\d+日の(バージョンアップ|メンテナンス)).*$/, ''), once = r => (/[(（]M[)）]$/.test(r[0]) ? '月に1回' : /[(（]W[)）]$/.test(r[0]) ? '週に1回' : '1回だけ');
// 元の文が長い物・つながっている物は、ここで短く言い直す
const SAY = { 'アンバスケード大典1章': 'その月に決められた種族を倒す（数は月で変わる・経験値の入る相手だけ）', 'コンクェストに参加する(M)': 'コンクェストに参加して敵を30体倒す（経験値が入らない相手でもよい）', 'ビシージに参加する(M)': 'ビシージに参加して皇国軍戦績を2回もらう。または、行軍中の蛮族軍を要撃して成功させる', 'アンバスケードに進入する(M)': 'パーティを組んで1回入る（フェイスは人数に入らない）', 'オーメンに進入する(M)': 'パーティを組んで1回入る（フェイスは人数に入らない）', 'デュナミス〔Ｄ〕に進入する(M)': 'パーティを組んで1回入る（フェイスは人数に入らない）', '獲物の大きさと重さ': '釣った獲物の大きさと重さの合計を100,000にする' };
export function roeUse({ items, esc, BASE }) {
  const U = uses();
  return { has: id => U.has(id), html: id => { const l = U.get(id); if (!l) return ''; const nm = (items.get(id) || {}).ja || '', show = l.slice(0, 8);
    return `<h3><a href="${BASE}roe-list.html">エミネンス・レコード</a>の報酬でもらえる</h3><ul class="acq">${show.map(([s, r, n]) => `<li><b><a href="${BASE}${pageOf(s.k)}#${s.k}">${esc(oneName(r))}</a></b>${n > 1 ? ` ${n}個` : ''} <span class="nl">（${/^\d+$/.test(r[2]) && +r[2] > 1 ? (AREA.test(s.k) ? r[2] + '体・' : r[2] + '回・') : ''}${POUCH.test(nm) ? '達成するたび' : r[3] === 0 ? once(r) : r[3] === 2 ? '1日1回' : AREA.test(s.k) ? '初めて達成した時だけ' : '目標はくり返せる'}）</span></li>`).join('')}${l.length > 8 ? `<li>ほか${l.length - 8}件</li>` : ''}</ul>`; } };
}
export function writeRoeList({ SITE, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, zoneBy }) {
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, sec = k => D.find(s => s.k === k), il = ([id, n]) => { const x = items.get(id); return (hasPage(id) ? a(`item/${id}.html`, esc(x.ja)) : esc(x.ja)) + (n > 1 ? ` ${n}個` : ''); };
  const zl = z => { const id = zoneBy(z); return id != null && fs.existsSync(path.join(SITE, 'maps', id + '.html')) ? a(`maps/${id}.html`, esc(z)) : esc(z); };
  const rep = r => (r[3] === 1 ? 'できる' : r[3] === 2 ? '1日1回' : once(r)), cnt = r => (/^\d+$/.test(r[2]) ? num(r[2]) : '月で変わる');
  const memo = r => [r[8] && esc(r[8].replace(/／/g, '・')), r[9] && `別の資料では ${esc(r[9])}`].filter(Boolean).join('・');
  // する事の文。エリアの戦いは、討伐の目標（NM）のエリアが1つ上の目標と同じ
  const what = (s, r, prev) => { const g = cnt(r); let w = r[1], m; if (SAY[r[0]]) return SAY[r[0]]; if ((m = /^獲物を(\d+)種類釣る$/.exec(r[0]))) return `獲物を${m[1]}種類釣る（外道は数えない）`;
    if (AREA.test(s.k)) { if (/^討伐：/.test(r[0])) return `${zl(prev)}にいるNM`; if ((m = /で(?:を)?([A-Za-z][A-Za-z' -]*[a-z])\s*を?指定数倒す/.exec(w))) return `${esc(m[1])} を${g}体`; return `エリアの敵を${g}体`; }
    if (/^h[1-7]$/.test(s.k)) { m = /^(.*)を指定回数採集する/.exec(w); return m ? `${esc(m[1])}を${g}回採る` : `${g}回採集する`; }
    if (/^spoil/.test(s.k)) return `${g}個手に入れる`;
    if (/^c[234]$/.test(s.k)) return s.k === 'c4' ? '1体倒す' : `${g}回達成する`;
    if (/^j\d$/.test(s.k)) return 'そのレベルになる'; if (s.k === 'fm') return '名声を上げる' + (r[1] ? '。' + esc(r[1]) : '');
    if (/^m\d$/.test(s.k)) return s.k === 'm0' ? esc(w) : `「${esc(w.replace(/まで$/, ''))}」${/まで$/.test(w) ? 'まで進める' : 'を終える'}`;
    w = w.replace(/注釈\d+/g, '').replace(/\*\d/g, '').replace(/[，,]/g, '、').replace(/X族/, 'その月に決められた種族').replace(/Y類/, 'その月に決められた類').replace(/累計(\d+)秒/, '合わせて$1秒').replace(/経験値不問/, '（経験値が入らなくてもよい）').replace(/\s*キャラクター作成から45日以上経過必要.*$/, '（キャラクターを作ってから45日以上たっていること）');
    if (/^[^（]*指定(数|回数|量)/.test(w)) { const u = /指定量/.test(w) ? num(r[2]) : /倒す|討伐/.test(w) && /指定数/.test(w) ? g + '体' : /指定回数/.test(w) || /回復|クリア|制圧|進入|開け|行う|出品|発言|受け/.test(w) ? g + '回' : g + (/釣る/.test(w) && !/錆びた/.test(w) ? '匹' : '個'); w = w.replace(/指定(回数|数|量)/, u); } return esc(w); };
  const areaName = r => r[0].replace(/^(戦闘|採集|名声|レイア・レイヴ|C\.レイヴ)：/, '').replace(/\d+$/, ''), nameCell = (s, r) => { const m = /^(戦闘|採集|レイア・レイヴ|C\.レイヴ)：(.*?)(\d*)$/.exec(r[0]); return m && zoneBy(m[2]) != null ? `${m[1] === '戦闘' || m[1] === '採集' ? '' : m[1] + '：'}${zl(m[2])}${m[3] ? ' ' + m[3] : ''}` : esc(oneName(r)); };
  const table = s => { let prev = ''; const cap = s.l.some(r => r[6]), rw = s.l.some(r => r[7].length), mm = s.l.some(r => memo(r));
    return `<div class="tw"><table class="grid roe"><tr><th>目標</th><th>する事</th><th>くり返し</th><th>エミネンス</th><th>経験値</th>${cap ? '<th>キャパシティポイント</th>' : ''}${rw ? '<th>報酬の品</th>' : ''}${mm ? '<th>メモ</th>' : ''}</tr>${s.l.map(r => { if (/^戦闘：/.test(r[0])) prev = areaName(r); return `<tr><th>${nameCell(s, r)}</th><td>${what(s, r, prev)}</td><td>${rep(r)}</td><td>${num(r[4])}</td><td>${num(r[5])}</td>${cap ? `<td>${r[6] ? num(r[6]) : '—'}</td>` : ''}${rw ? `<td>${r[7].map(il).join('・') || '—'}</td>` : ''}${mm ? `<td>${memo(r) || ''}</td>` : ''}</tr>`; }).join('')}</table></div>`; };
  const h3 = (k, t) => { const s = sec(k); return `<h3 id="${k}" data-a="エミネンス・レコード ${esc(t || s.t)}">${esc(t || s.t)} <span class="cnt">${s.l.length}件</span></h3>${table(s)}`; }, only = k => `<div id="${k}">${table(sec(k))}</div>`, h2 = (id, t, ks, lead = '', nm = {}) => `<h2 id="${id}" data-a="エミネンス・レコード ${t}">${t} <span class="cnt">${ks.reduce((q, k) => q + sec(k).l.length, 0)}件</span></h2>${lead ? `<p>${lead}</p>` : ''}${ks.length > 1 ? ks.map(k => h3(k, nm[k])).join('') : only(ks[0])}`;
  const G1 = [['all', '討伐・ダメージ・回復の合計', ['dy', 'wide'], '', { dy: 'デイリー目標（毎日1回ずつ）' }], ['spoil', '戦利品', ['spoil1', 'spoil2']], ['area', 'エリア別の戦い', ['o1', 'o2', 'o3', 'o4', 'z1', 'z2', 'p1', 'p2', 'at', 'al1', 'al2', 'ab', 'ad1', 'ad2', 's1', 's2'], '一度でも行ったことがあるエリアだけが選べます。経験値が入らない相手でも数に入ります。報酬の品は、初めて達成した時だけです。星唄エリアの小袋は、達成するたびにもらえます。'], ['harvest', '採集', ['h0', 'h1', 'h3', 'h4', 'h5', 'h6', 'h7', 'h2']], ['fishing', '釣り', ['f1', 'f2']], ['craft', '合成', ['sy', 'sg'], `職人の盾の課題は、${a('escutcheon.html', 'エスカッションの作り方')}に載せています。`], ['content', 'コンテンツ', ['c1', 'c2', 'c3', 'c4', 'c11', 'c10', 'c13', 'c12', 'c9', 'c6', 'c7', 'c8', 'c5']]];
  const G2 = [['job', 'ジョブのレベル', ['j1', 'j2', 'j3', 'j4']], ['fame', '名声', ['fm']], ['quest', 'クエスト', ['q1', 'q5', 'q6', 'q7', 'q2', 'q3', 'q4']], ['mission', 'ミッション', ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm0']]];
  const total = g => g.reduce((q, x) => q + x[2].reduce((p, k) => p + sec(k).l.length, 0), 0), N1 = total(G1), N2 = total(G2), used = new Set([...G1, ...G2].flatMap(x => x[2])), left = D.filter(s => !used.has(s.k)); if (left.length) throw new Error('目標の一覧：出していない分類 ' + left.map(s => s.k));
  const best = D.filter(s => !ONCE.test(s.k)).flatMap(s => { let prev = ''; return s.l.map(r => { if (/^戦闘：/.test(r[0])) prev = areaName(r); return [s, r, prev]; }); }).filter(([, r]) => r[3] === 1 && r[4] >= 500).sort((x, y) => y[1][4] - x[1][4]), gp = new Map(); for (const [s, r, p] of best) { const k = /^c[23]$/.test(s.k) ? s.k : s.k + r[0]; if (!gp.has(k)) gp.set(k, [s, r, p]); }
  const nav = g => `<nav class="bands">${g.map(([id, t]) => `<a href="#${id}">${t.replace('討伐・ダメージ・回復の合計', '合計')}</a>`).join('')}</nav>`, note = `<p class="note">「FF11用語辞典」の目標の記事（2026年12月10日まで）が元です。くり返す目標・1回だけの目標・成長の目標のページを合わせて、有志が公開しているデータにもある749件は、回数・エミネンス・経験値・報酬を1件ずつ照らし、違った物は「別の資料では」と書きました。ゲームの中では確かめていません。</p>`;
  const write = (rel, title, desc, body) => fs.writeFileSync(path.join(SITE, rel), head(`${title}｜${SITE_SHORT}`, desc, `${ORIGIN}/${rel}`) + `<main class="wide">${body}${note}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  write('roe-list.html', `エミネンス・レコードの目標の一覧（${N1}件）｜くり返しで稼げる目標・エリア別の報酬`, `FF11のエミネンス・レコードの目標${N1}件の一覧。討伐・戦利品・エリア別の戦い・採集・釣り・合成・コンテンツごとに、する事、くり返せるか、エミネンスと経験値、報酬の品を並べました。`, `<p class="crumb">${a('', 'トップ')} › エミネンス・レコードの目標の一覧</p><h1>エミネンス・レコードの目標の一覧 <span class="cnt">${N1}件</span></h1>
<p class="lead">受けておくだけで、戦いや採集のついでにエミネンスと経験値がたまります。レベル・クエスト・ミッションの目標は${a('roe-once.html', '1回だけの目標の一覧')}、装備を育てる目標は${a('roe-goals.html', '成長の目標')}に分けました。</p>
<ul><li>自分で受けられるのは、同時に30個までです。</li><li>同じ目標を初めて達成した時は、エミネンスが3倍になります。下の数字は、2回目からの量です。</li><li>くり返せる目標は、達成すると自動でもう一度受けた状態になります。</li><li>かばんがいっぱいだと、報酬の品を受け取るまで次が始まりません。</li><li>「経験値の入るモンスターを倒す」目標は、アビセアの敵を数えません。</li><li>エミネンスを品物と交換できるのは、1週間に100,000までです。毎週月曜0:00（日本時間）に戻ります。</li><li>「その他」の「マンスリー目標」は、毎月入れ替わります。</li><li>リンバスの目標は、2025年6月10日のバージョンアップで無くなりました。</li></ul>
<nav class="bands"><a href="#best">稼ぎやすい目標</a>${G1.map(([id, t]) => `<a href="#${id}">${t.replace('討伐・ダメージ・回復の合計', '合計')}</a>`).join('')}</nav>
<h2 id="best" data-a="エミネンス稼ぎ・エミネンスの稼ぎ方・スパーク稼ぎ">くり返せて、1回のエミネンスが多い目標</h2><div class="tw"><table class="grid roe"><tr><th>目標</th><th>する事</th><th>エミネンス</th><th>経験値</th></tr>${[...gp.values()].map(([s, r, p]) => `<tr><th>${/^c[23]$/.test(s.k) ? a(`roe-list.html#${s.k}`, esc(s.t) + '（エリアごと）') : a(`roe-list.html#${s.k}`, esc(r[0]))}</th><td>${what(s, r, p)}</td><td>${num(r[4])}</td><td>${num(r[5])}</td></tr>`).join('')}</table></div>
${G1.map(x => h2(...x)).join('')}
<p class="same">${a('roe-once.html', '1回だけの目標（レベル・クエスト・ミッション）')}${a('roe-goals.html', '成長の目標と報酬')}${a('roe-nm.html', 'エミネンスで倒すNM')}${a('wanted.html', 'ウォンテッド')}</p>`);
  write('roe-once.html', `エミネンス・レコードの1回だけの目標（${N2}件）｜レベル・クエスト・ミッションの報酬`, `FF11のエミネンス・レコードのうち、1回だけ達成できる目標${N2}件の一覧。ジョブのレベル30・50・75・99、名声、クエスト、限界突破、AF、ミッションの目標と、もらえる型紙・レム物語・クリスタルなどの報酬。`, `<p class="crumb">${a('', 'トップ')} › ${a('roe-list.html', 'エミネンス・レコードの目標')} › 1回だけの目標</p><h1>エミネンス・レコードの1回だけの目標 <span class="cnt">${N2}件</span></h1>
<p class="lead">ジョブを育てたり、クエストやミッションを進めたりするともらえる報酬です。ほとんどのジョブは、レベル30と50で戦闘スキルなどの本を12冊、75で足の型紙を4つ、99でレム物語を2冊もらえます（風水士と魔導剣士は、75と99の品が違います）。</p><ul><li>2026年5月11日から、キャラクターの成長に関する目標は自動で受けた状態になります。</li><li>初めて達成した時のエミネンスは、下の数字の3倍です。</li></ul>${nav(G2)}
${G2.map(x => h2(...x)).join('')}
<p class="same">${a('roe-list.html', '戦い・採集・コンテンツの目標')}${a('roe-goals.html', '成長の目標と報酬')}${a('genkai.html', '限界突破クエスト')}${a('storage.html', '収納の増やし方')}</p>`);
  return { urls: [`${ORIGIN}/roe-list.html`, `${ORIGIN}/roe-once.html`], count: N1 + N2, tile: tile(`${BASE}roe-list.html`, 'エミネンス・レコードの目標の一覧', N1, 'エ', 'ex') + tile(`${BASE}roe-once.html`, 'エミネンスの1回だけの目標と報酬', N2, '初', 'ex') };
}
