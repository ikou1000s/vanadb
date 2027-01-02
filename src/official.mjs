// 公式の告知にある交換品（ビシージの皇国軍功績・O.フラッグメントなど）→ 品のページの「交換で手に入る」（2026-12-25・Addness fc1958b6）
// 元：src/official.json（tools/official/make.mjs）
import fs from 'node:fs';
import path from 'node:path';
// 手で書く分（元のデータに無い新しい品。用語辞典の各記事で確かめた物だけ。抜けは tools/check/newacq.mjs で見つける）
const ROE = 'エミネンス・レコード「チュートリアル：応用編2」の目標';
const HAND = {
  '卓上絵画【星芒祭】': '星芒祭（2026年から）の催し「冒険者にカードを届けよう！」を終えるともらえる', 'スターライトハープ': '星芒祭（2026年から）の催し「ゴブリンたちからプレゼントを取り返そう！」を終えるともらえる',
  '紅葉団扇': 'ログインキャンペーンの交換品（初めては2026年11月。12月の回にも並んだ）。並ぶ月は公式の告知で確かめる', 'ルジヌの五行眼': 'ゴブリンの不思議箱のスペシャルダイヤルなど',
  '袋【ビーズ】': ROE + '「オーメンの詰みルートに進入する」の報酬。使うとエスカビーズ50', '大袋【ビーズ】': ROE + '「アーティファクトILv119+2」の報酬。使うとエスカビーズ1,000',
  'クーポンA-sAF+3': ROE + '「アーティファクトILv119+3」の報酬。AF119+3のどれか1部位と交換できる', 'クーポンA-sRel+3': ROE + '「レリック装束ILv119+3」の報酬。レリック装束119+3のどれか1部位と交換できる',
  'クーポンA-sEmp': ROE + '「エンピリアン装束ILv119」の報酬。エンピリアン装束119のどれか1部位と交換できる', 'クーポンA-sEmp+3': ROE + '「エンピリアン装束ILv119+3」の報酬。エンピリアン装束119+3のどれか1部位と交換できる',
};
// 期限のある催しの品（2026-12-26・公式の告知）。期限を過ぎると、毎日の自動作成で期限の文だけが消える。確かめる時は VDB_NOW を付けて組み立てる
const NOW = process.env.VDB_NOW ? Date.parse(process.env.VDB_NOW) : Date.now(), until = (end, s) => (NOW < Date.parse(end) ? s : '');
HAND['ボナンザマーブルII'] = 'ノマドモグボナンザの販売期間だけ、Bonanza Moogle から買える' + until('2027-01-08T00:00:00+09:00', '。24.5周年記念の回は販売が終わり、賞品の受け取りは2027年1月7日（木）23:59頃まで');
// 霊石とO.フラッグメント：公式 2020.7.7（threads/57007）。黒霊石+2 は、src/obtain.json の外のウィキの数（4,000）も公式の2,000に直した（2027-01-01）
for (const [n, v] of [['白霊石+1', '100'], ['白霊石+2', '500'], ['緑霊石', '100'], ['黒霊石', '200']]) HAND[n] = `スカームの報酬。西アドゥリン（I-10）の Ornery Dhole から、O.フラッグメント${v}個とも交換できる`;
HAND['コリブリサイズ'] = 'ログインキャンペーンの交換品。公式の告知では、2026年9月のほか、12月の回にも並んだ'; // 公式 2026.12.3（threads/64961）。サイエンスボードは src/hand_acq.json（2027-01-02）
HAND['コブラクロシュ'] = 'コブラ傭兵団（ウィンダス）で、連合軍戦績40,000と交換（戦功水晶章が要る）'; // 用語辞典 13931（外のウィキのページに交換の行が無い・2026-12-27）
HAND['ジュブリーリング'] = until('2027-02-01T00:00:00+09:00', '「冒険者さんずっとずっとありがとうキャンペーン」（2027年1月31日（日）23:59頃まで）の、1回目のログインで1個もらえる。もう持っている時はモグチケット【赤】。捨てると、期間中でももらい直せない');
let D = null;
const load = ROOT => D || (D = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'official.json'), 'utf8')));
const Z = (BASE, id, n) => `<span class="zn"><a href="${BASE}maps/${id}.html">${n}</a></span>`;
export const officialHtml = (id, { ROOT, esc, BASE, ja }) => { const l = load(ROOT)[id]; if (!l) return HAND[ja] ? `<h3>手に入れ方</h3><ul class="acq"><li>${esc(HAND[ja])}</li></ul>${/^エミネンス/.test(HAND[ja]) ? `<p class="note"><a href="${BASE}roe-goals.html">エミネンス・レコードの成長の目標と報酬</a></p>` : ''}` : '';
  const w = { kou: v => `<b>皇国軍功績 ${v.toLocaleString()}</b> ${Z(BASE, 50, 'アトルガン白門')}（I-8）の Asrahd ほか`, frag: v => `<b>O.フラッグメント ${v.toLocaleString()}個</b> ${Z(BASE, 257, '東アドゥリン')}（G-8）の Oston`, shop: v => `<b>${v.toLocaleString()}ギル</b> ${Z(BASE, 245, 'ジュノ下層')}（H-10）の Pawkrix（いつでも買える）` };
  return `<h3>交換・購入で手に入る <span class="cnt">公式の告知から</span></h3><ul class="acq">${l.map(([k, v, d, n]) => `<li>${w[k](v)}${n ? ` <span class="nl">（${esc(n)}）</span>` : ''} <span class="nl">${esc(d)}の告知</span></li>`).join('')}</ul>`; };
export const officialShort = (id, ROOT, ja) => { const l = load(ROOT)[id]; if (!l) return /^エミネンス/.test(HAND[ja] || '') ? 'エミネンス・レコードの報酬' : /^星芒祭/.test(HAND[ja] || '') ? '星芒祭の報酬' : ''; const [k, v] = l[0]; return k === 'kou' ? `皇国軍功績${v.toLocaleString()}と交換` : k === 'frag' ? `O.フラッグメント${v}個と交換` : `お店（${v.toLocaleString()}ギル）`; };
