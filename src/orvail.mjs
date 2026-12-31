// アドゥリンの新しいNM（2026年8月・12月）と、蜘騎士の古箱・箱 → nm-adoulin.html と品のページ・セレスタイトの表（2026-12-25・Addness fc1958b6）
// 元：src/orvail.json（tools/orvail/make.mjs）。箱の決まりは公式の 2026.8.12・2026.12.10 バージョンアップ情報、NMの場所と出す品は用語辞典。12月の装備20品は FFXIclopedia とも一致
import fs from 'node:fs';
import path from 'node:path';
const D = JSON.parse(fs.readFileSync(new URL('./orvail.json', import.meta.url), 'utf8'));
const KEY = { box: ['蜘騎士の古箱のカギ', 'Treasure Box', '10,000'], chest: ['蜘騎士の箱のカギ', 'Treasure Chest', '50,000'] };
const byItem = new Map(), byCel = new Map();
for (const k of ['box', 'chest']) for (const r of D[k]) { for (const id of r[3]) (byItem.get(id) || byItem.set(id, []).get(id)).push([k, r]); (byCel.get(r[4]) || byCel.set(r[4], []).get(r[4])).push([k, r]); }
export const popTx = r => (r[5] ? `${r[5]} の抽選（討伐から約30分後に始まる）` : '約20分ごと');
export const orvailNms = [...D.box, ...D.chest]; // 地図のページのNMの欄と、出し方（src/nmuse.mjs）で使う
export const orvailId = n => 'nm-' + n.replace(/[^A-Za-z]/g, '-').toLowerCase();
export const celInfo = n => { const c = D.cel[n]; if (!c) return null; const l = byCel.get(n) || []; return { v: c[0], how: c[1] === 'shop' ? 'お店：ジュノ下層（H-9）の Stinknix・31,740ギル' : c[1] === 'first' ? '「セレスタイトケース」をもらった時から使える' : l.length ? `アドゥリンのNM：${l.length > 2 ? `時間で出る${l.length}体` : l.map(([, r]) => r[1]).join('・')}` : '' }; };
export const orvailHtml = (id, it, { zoneJa, esc, BASE }) => {
  const n = (it || {}).ja || '', l = byItem.get(id) || (/のセレスタイト$/.test(n) ? byCel.get(n) : null) || [], c = /のセレスタイト$/.test(n) ? celInfo(n) : null, kk = Object.keys(KEY).find(k => KEY[k][0] === n);
  if (kk === 'chest') return `<h3>お店で買える</h3><ul class="acq"><li><b>Shabi</b> <span class="zn"><a href="${BASE}maps/256.html">西アドゥリン</a></span>（I-9） 50,000ギル <span class="nl">（地球時間の1時間に1個）</span></li></ul><p class="note">使い道は <a href="${BASE}nm-adoulin.html">アドゥリンの新しいNMと箱</a> へ。</p>`;
  if (!l.length && !(c && c.how)) return '';
  if (!l.length) return `<h3>手に入れ方</h3><ul class="acq"><li>${esc(c.how)}</li></ul>`;
  return `<h3>アドゥリンのNMの箱から <span class="cnt">${l.length}体</span></h3><ul class="acq">${l.map(([k, r]) => `<li><b>${esc(r[1])}</b><span class="tag nm">NM</span> <span class="zn"><a href="${BASE}maps/${r[0]}.html">${esc(zoneJa(r[0]))}</a></span> ${esc(r[6].replace(/（.*/, ''))} <span class="nl">（${esc(popTx(r))}・${KEY[k][0]}で開く箱）</span></li>`).join('')}</ul><p class="note">くわしくは <a href="${BASE}nm-adoulin.html">アドゥリンの新しいNMと箱</a> へ。</p>`; };
export const orvailShort = (id, it) => { const l = byItem.get(id) || (/のセレスタイト$/.test((it || {}).ja || '') ? byCel.get(it.ja) : null); if (l) return `アドゥリンのNM ${l[0][1][1]}${l.length > 1 ? 'など' : ''}の箱`; const c = celInfo((it || {}).ja); return c && /^お店/.test(c.how) ? 'お店（31,740ギル）' : (it || {}).ja === KEY.chest[0] ? 'お店（50,000ギル）' : ''; };
export function writeOrvail({ SITE, items, zoneJa, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, il = id => a(`item/${id}.html`, esc(items.get(id).ja)), cid = new Map(); for (const [id, x] of items) if (/のセレスタイト$/.test(x.ja || '') && x.category !== 'Maze') cid.set(x.ja, id);
  const key = k => { for (const [id, x] of items) if (x.ja === KEY[k][0]) return il(id); return KEY[k][0]; };
  const sec = (k, id, t, al) => `<h2 id="${id}" data-a="${al}">${t} <span class="cnt">${D[k].length}体</span></h2><div class="tbl simple2" id="t-${id}"><div class="r h"><div class="c-n">NM</div><div class="c-fx">場所・出し方・箱から出る品</div></div>${D[k].map(r => `<div class="r" id="nm-${esc(r[1].replace(/[^A-Za-z]/g, '-').toLowerCase())}"><div class="c-n"><b>${esc(r[1])}</b><small>${esc(r[2])}</small></div><div class="c-fx"><div><small>場所</small> ${a(`maps/${r[0]}.html`, esc(zoneJa(r[0])))} ${esc(r[6])}</div><div><small>出し方</small> ${esc(popTx(r))}</div><div><small>装備</small> ${r[3].map(il).join('・')}</div><div><small>セレスタイト</small> ${cid.has(r[4]) ? il(cid.get(r[4])) : esc(r[4])}</div></div></div>`).join('')}</div>`;
  const set = (k, names) => names.map(([n, j]) => { const ids = [...new Set(D[k].flatMap(r => r[3]))].filter(id => items.get(id).ja.startsWith(n)).sort((x, y) => x - y); return `<div class="r"><div class="c-n"><b>${n}</b><small>${j}</small></div><div class="c-fx">${ids.map(id => `<div>${il(id)} <small>${byItem.get(id).map(([, r]) => esc(r[1])).join('・')}</small></div>`).join('')}</div></div>`; }).join('');
  const row = (x, y) => `<div class="r"><div class="c-n"><b>${x}</b></div><div class="c-fx">${y}</div></div>`;
  const rel = 'nm-adoulin.html', html = head(`アドゥリンの新しいNM24体と箱｜ネロ・カリゴ・レイレス・スレートなどの出る所｜${SITE_SHORT}`, 'FF11のアドゥリンに2026年8月と12月に追加されたNM24体の場所と出し方。蜘騎士の古箱・箱のカギで開ける箱から出る装備（ルーワ・オロルン・ンザメ・エグベス・ネロ・カリゴ・レイレス・スレート）とセレスタイトを、NMごと・装備ごとにまとめました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › アドゥリンの新しいNM</p><h1>アドゥリンの新しいNMと箱 <span class="cnt">24体</span></h1>
<p class="lead">2026年8月に12体、12月に12体が増えました。倒すとその場に箱が出て、IL119の装備や、フェイスを強くするセレスタイトが手に入ります。</p>
<nav class="bands"><a href="#rule">箱の開け方</a><a href="#gear">装備から探す</a><a href="#chest">12月の12体</a><a href="#box">8月の12体</a></nav>
<h2 id="rule" data-a="蜘騎士の箱・蜘騎士の古箱・Orvail Chest・Orvail Box・Treasure Chest・Shabi・箱の開け方">箱の開け方</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">知りたい事</div><div class="c-fx">答え</div></div>${row('倒した人', 'カギ無しで1回開けられます。カギがあれば、もう1回開けられます。箱は3分で消えます。別のエリアへ移ると、カギ無しで開ける権利は無くなります。開けている途中で止まっても開けた扱いで、品はかばんに入っています。') + row('倒していない人', 'カギがあれば1回開けられます。') + row('カギを買う所', `${a('maps/256.html', '西アドゥリン')}（I-9）の Shabi。地球時間の1時間に1個ずつ買えます。<div>${key('chest')}：50,000ギル（12月のNMの箱）</div><div>${key('box')}：10,000ギル（8月のNMの箱）</div>`) + row('気を付ける事', 'かばんに空きが無いと開きません。救援要請を出して倒した時は、カギが無いと開けられません。') + row('12月の抽選のNM', '抽選の相手は、倒して3分でまた出ます。NMは、出るまで2〜3時間かかる事もあります。')}</div>
<h2 id="gear" data-a="ネロ・カリゴ・レイレス・スレート・ルーワ・オロルン・ンザメ・エグベス・ネロ一式・カリゴ一式・レイレス一式・スレート一式">装備から探す</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">12月の装備</div><div class="c-fx">部位と、出すNM</div></div>${set('chest', [['ネロ', '戦・ナ・暗・侍・竜'], ['カリゴ', 'モ・シ・獣・忍・か・踊・剣'], ['レイレス', '狩・コ'], ['スレート', '白・黒・赤・吟・召・青・学・風']])}</div>
<div class="tbl simple2"><div class="r h"><div class="c-n">8月の装備</div><div class="c-fx">部位と、出すNM</div></div>${set('box', [['ルーワ', '戦・ナ・暗・侍・竜'], ['オロルン', 'モ・シ・獣・忍・か・踊・剣'], ['ンザメ', '狩・コ'], ['エグベス', '白・黒・赤・吟・召・青・学・風']])}</div>
${sec('chest', 'chest', '12月のNM（蜘騎士の箱）', '2026年12月のNM・アドゥリンのダンジョンのNM・新しいNM')}
${sec('box', 'box', '8月のNM（蜘騎士の古箱）', '2026年8月のNM・アドゥリンのフィールドのNM')}
<p class="same">${a('trust-ascend.html', 'セレスタイトの一覧')}${a('new.html', '新装備・新アイテム')}${a('nm-special.html', '天候・月・時間で出るNM')}</p>
<p class="note">箱の決まりは、公式の「2026.8.12」「2026.12.10」のバージョンアップ情報が元です。NMの場所・出し方・出す品とカギの値段は「FF11用語辞典」の記事が元で、12月の装備20品を出すNMは FFXIclopedia とも一致しました。出やすさは分かりません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: 24, tile: tile(`${BASE}${rel}`, 'アドゥリンの新しいNMと箱', 24, '蜘', 'ex') };
}
