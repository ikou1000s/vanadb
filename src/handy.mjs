// 早見表3つ → weather.html（天候の出やすいエリア）・helm.html（採集で取れる物）・garden.html（栽培で取れる物）
// 2026-12-23 ボス「その他関係も上手く整理しといて　項目とかも足していいから」「候補を出して足す」。
// どれも、今まで エリアのページ・アイテムのページに分かれて出ていた物を、1ページにまとめ直しただけ（新しいデータは足していない）。
//   天候：data/weather.json（src/fetch_weather.mjs）／採集：mergedHelm（data/helm.json ＋ 外のウィキ）／栽培：data/garden.json（src/fetch_garden.mjs）
import { ROE_GONE } from './roegone.mjs';
import { mi } from './mapimg.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { mergedHelm, HELM_SRC } from './wikiacq.mjs';

const WEATHER_JA = ['快晴', '晴れ', '曇り', '霧', '熱波', '灼熱波', '雨', 'スコール', '砂塵', '砂嵐', '風', '暴風', '雪', '吹雪', '雷', '雷雨', 'オーロラ', '神光', '妖霧', '暗闇'];
const EL = ['火', '水', '土', '風', '氷', '雷', '光', '闇'];   // 天候番号 4,5=火 6,7=水 …（(w-4)>>1）
const HELM_JA = { HARVESTING: '収穫', EXCAVATION: '発掘', LOGGING: '伐採', MINING: '採掘', CLAMMING: '潮干狩り' };
const HELM_TOOL = { HARVESTING: '草刈鎌', EXCAVATION: 'つるはし', LOGGING: 'まさかり', MINING: 'つるはし', CLAMMING: '潮干狩りセット（だいじなもの）' };
const GARDEN_EL = ['なし', '火', '氷', '風', '土', '雷', '水', '光', '闇'];

export function writeHandy({ SITE, DATA, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, mobsData, mobName }) {
  const zones = readLua(path.join(DATA, 'zones.lua'));
  const zja = z => (zones.get(Number(z)) || {}).ja || '';
  const zlink = z => { const n = zja(z); if (!n) return ''; return fs.existsSync(path.join(SITE, 'maps', z + '.html')) ? `<a href="${BASE}maps/${z}.html">${esc(n)}</a>` : esc(n); };
  const ilink = id => { const it = items.get(id); if (!it || !it.ja) return ''; return hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja); };
  const page = (rel, title, desc, h1, body) => { fs.writeFileSync(path.join(SITE, rel), head(`${title}｜${SITE_SHORT}`, desc, `${ORIGIN}/${rel}`) + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › ${esc(h1)}</p><h1>${esc(h1)}</h1>${body}</main>` + foot); return `${ORIGIN}/${rel}`; };
  // 件数の多い早見表（抽選NM・エミネンスのNM）：スマホ幅だけ、1件を2段（名前とエリア／残りの欄）に畳む（style.css の .duo・2026-12-23）
  const duo = (h, rows, lab = h) => `<div class="tw"><table class="grid duo"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td${i > 1 ? ` data-h="${lab[i]}"` : ''}>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</table></div>`;
  const tbl = (h, rows, cls = '') => `<div class="tw"><table class="grid${cls}"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</table></div>`;
  const jump = l => `<nav class="bands">${l.map(([id, ja, n]) => `<a href="#${id}">${esc(ja)}<span>${n}</span></a>`).join('')}</nav>`;
  const urls = [], out = { urls, weather: 0, helm: 0, garden: 0, steal: 0, lot: 0, roe: 0 };

  // ── 天候：属性ごとに、その属性の天候が出やすいエリア（弱い天候＋強い天候の合計が多い順・3%以上）
  const wF = path.join(DATA, 'weather.json');
  if (fs.existsSync(wF)) {
    const wz = JSON.parse(fs.readFileSync(wF, 'utf8')).zones || {};
    const per = EL.map(() => []);
    for (const [z, o] of Object.entries(wz)) { if (!zja(z)) continue; for (let e = 0; e < 8; e++) { const a = Number(o[4 + e * 2] || 0), b = Number(o[5 + e * 2] || 0); if (a + b >= 3) per[e].push([Number(z), a, b]); } }
    for (const l of per) l.sort((x, y) => (y[1] + y[2]) - (x[1] + x[2]) || x[0] - y[0]);
    const n = new Set(per.flat().map(x => x[0])).size;
    if (n) {
      const f = v => (v ? (Math.round(v * 10) / 10) + '%' : '—');
      const body = `<p class="lead">属性の天候が出やすいエリアを、属性ごとに多い順に並べた早見表です。天候の効果を使いたい時や、天候が条件の物を待つ時の場所選びに。</p>
<p class="note">％は、2160日（ヴァナ・ディール日）でひと回りする天候の移り変わりのうち、その天候が出ている時間の割合の目安です（有志が公開しているデータから計算した値で、合計が3%以上のエリアだけ載せています）。季節や時刻で出やすさは変わります。月・時刻ごとの出やすさは、各エリアのページにあります。今の曜日と時刻は<a href="${BASE}time.html">曜日と時間・月齢</a>で見られます。</p>
${jump(EL.map((e, i) => ['w' + i, `${e}（${WEATHER_JA[4 + i * 2]}・${WEATHER_JA[5 + i * 2]}）`, per[i].length]))}
${EL.map((e, i) => per[i].length ? `<h2 id="w${i}">${e}の天候（${WEATHER_JA[4 + i * 2]}・${WEATHER_JA[5 + i * 2]}） <span class="cnt">${per[i].length}エリア</span></h2>${tbl(['エリア', `${WEATHER_JA[4 + i * 2]}`, `${WEATHER_JA[5 + i * 2]}（2重）`, '合計'], per[i].map(([z, a, b]) => [zlink(z), f(a), f(b), `<b>${f(a + b)}</b>`]), ' fitn')}` : '').join('')}`;
      urls.push(page('weather.html', `天候が出やすいエリアの早見表（属性ごと・${n}エリア）`, `FF11の属性の天候（熱波・雨・砂塵・風・雪・雷・オーロラ・妖霧と、その2重の天候）が出やすいエリアを、属性ごとに多い順でまとめた早見表。${n}エリア分。`, '天候が出やすいエリアの早見表', body));
      out.weather = n;
    }
  }

  // ── 採集：種類ごとに、エリアと取れる物
  {
    const T = ['LOGGING', 'MINING', 'HARVESTING', 'EXCAVATION', 'CLAMMING'];
    const HA = { LOGGING: '伐採の場所・伐採ポイント・原木を取る場所・まさかりを使う場所', MINING: '採掘の場所・鉱石・採掘ポイント・鉱石を取る場所・つるはしを使う場所', HARVESTING: '収穫の場所・収穫ポイント・草刈り・草刈りの場所・草刈り鎌', EXCAVATION: '発掘の場所・発掘ポイント', CLAMMING: '潮干狩りの場所・潮干狩りのやり方' }; // 呼び名（2026-12-30）
    const hm = mergedHelm(DATA, items).helm.filter(x => zja(x.z));
    const by = T.map(t => hm.filter(x => x.type === t).sort((a, b) => zja(a.z).localeCompare(zja(b.z), 'ja')));
    const places = by.reduce((s, l) => s + l.length, 0);
    if (places) {
      let anyWiki = false;
      const row = x => { const wi = new Set(x.wikiItems || []); if (x.wiki || wi.size) anyWiki = true;
        const l = x.items.map(id => { const a = ilink(id); return a ? a + (wi.has(id) && !x.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : '') : ''; }).filter(Boolean);
        return [zlink(x.z) + (x.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : ''), l.length ? l.join('・') : '<span class="nl">取れる物は未確認</span>']; };
      const secs = T.map((t, i) => by[i].length ? `<h2 id="h-${t.toLowerCase()}" data-a="${HA[t]}">${HELM_JA[t]} <span class="cnt">${by[i].length}エリア</span></h2><p class="note">使う道具：${esc(HELM_TOOL[t])}</p>${tbl(['エリア', '取れる物'], by[i].map(row), ' wrap')}` : '').join('');
      const body = `<p class="lead">伐採・採掘・収穫・発掘・潮干狩りで取れる物を、種類ごと・エリアごとにまとめた早見表です。欲しい素材がどこで取れるかを、1ページで見比べられます。</p>
<p>道具は、使うと壊れる事があります。特につるはしは壊れやすいので、多めに持って行きます。レベル20以上でないと物が取れない場所もあります（採掘のグスゲン鉱山・ムバルポロス新市街、伐採のカダーバの浮沼・ジャグナー森林〔Ｓ〕）。</p><p class="note">出やすさと数は載せていません。${mi('採集ポイントの場所は、各エリアのページの地図と説明を見てください。', 'エリアの名前から、そのエリアの敵のレベル・隣のエリア・ワープできる場所を見られます。')}品の名前から、その品のページ（ほかの入手方法・使い道）へ行けます。</p>
${jump(T.map((t, i) => ['h-' + t.toLowerCase(), HELM_JA[t], by[i].length]).filter(x => x[2]))}${secs}
${anyWiki ? `<p class="note">※の付いた場所・品は、元データに無いため${HELM_SRC}から足した物です。</p>` : ''}<p class="note">※の無い物の元データ：有志が公開しているデータ（GPL-3.0）。</p>`;
      urls.push(page('helm.html', `採集で取れる物の早見表（伐採・採掘・収穫・発掘・潮干狩り・${places}か所）`, `FF11の伐採・採掘・収穫・発掘・潮干狩りで取れる物を、種類ごと・エリアごとにまとめた早見表。${places}か所分。`, '採集で取れる物の早見表', body));
      out.helm = places;
    }
  }

  // ── 栽培：種ごとに、与えるクリスタルの組み合わせ → 取れる物
  const gF = path.join(DATA, 'garden.json');
  if (fs.existsSync(gF)) {
    const g = JSON.parse(fs.readFileSync(gF, 'utf8')).garden || [];
    const bySeed = new Map(); for (const x of g) { if (!items.get(x.seed) || !items.get(x.seed).ja) continue; if (!bySeed.has(x.seed)) bySeed.set(x.seed, []); bySeed.get(x.seed).push(x); }
    if (bySeed.size) {
      const feed = x => x.feed.map(e => GARDEN_EL[e] || '?').join('→');
      const secs = [...bySeed].map(([seed, l]) => `<h2 id="g-${seed}">${ilink(seed)} <span class="cnt">${l.length}通り</span></h2><p class="note">${l[0].tree ? 'クリスタルを2回与える種類です（1回目→2回目）。' : 'クリスタルを1回与える種類です。'}「なし」は与えない時。</p>${tbl(['与えるクリスタル', '取れる物'], l.map(x => [esc(feed(x)), x.items.map(ilink).filter(Boolean).join('・')]), ' wrap')}`).join('');
      const body = `<p class="lead">モグハウスの植木鉢に種を植えて、育つ途中で与えるクリスタルの組み合わせごとに、取れる物をまとめた早見表です。欲しい物から逆に探す時は、ページ内検索（Ctrl+F）が早いです。</p><section class="box"><h2 id="how" data-a="栽培の始め方・栽培のやり方・植木鉢の世話・枯れる">栽培のやり方</h2><ul><li>用意：植木鉢をモグハウスに置きます。10個までです。店で買えるのは<a href="${BASE}item/217.html">黄銅の植木鉢</a>・<a href="${BASE}item/218.html">土師器の植木鉢</a>・<a href="${BASE}item/219.html">陶器の植木鉢</a>です。</li><li>植える：種と、与えるクリスタルは、モグ金庫に入れておきます。</li><li>世話：ときどき鉢を調べます。長くほうっておくと枯れます。枯れたら、鉢を空にしてやり直しです。</li><li>クリスタル：与えられる時期になると選べます。香草・野菜・穀物・野草は1回、果物・苗・挿木・多肉植物は2回です。与えなくても育ちます。</li><li>収穫：鉢が光ったら取れます。取れた物はモグ金庫に入るので、空きを作っておきます。</li><li>かかる日数は種類によって違います。一番早い謎の穀物の種で2〜3日です（地球時間）。</li></ul><p class="note">外のウィキ（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Gardening" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0。日数は <a href="https://wiki.ffo.jp/html/4688.html" rel="noopener" target="_blank">FF11用語辞典「謎の穀物の種」</a>）から（2026-12-26 に確認）。</p></section>
<p class="note">出やすさと数は載せていません（植木鉢の種類・植えた日の曜日・月齢・世話の回数でも変わります）。品の名前から、その品のページへ行けます。</p>
${jump([...bySeed].map(([seed, l]) => ['g-' + seed, items.get(seed).ja, l.length]))}${secs}
<p class="note">元データ：有志が公開しているデータ（GPL-3.0）。今のゲームと違う所があり得ます。</p>`;
      urls.push(page('garden.html', `栽培で取れる物の早見表（種${bySeed.size}種類・クリスタルの組み合わせ${g.length}通り）`, `FF11の栽培（モグハウスの植木鉢）で、種と与えるクリスタルの組み合わせごとに取れる物をまとめた早見表。種${bySeed.size}種類・${g.length}通り。`, '栽培で取れる物の早見表', body));
      out.garden = g.length;
    }
  }
  // ── ここから下は data/mobs.json（src/fetch_mobs.mjs）から。モンスター・NMの名前はゲームの中と同じ英語の表記
  const M = mobsData || {}, mn = n => (mobName ? mobName(n) : n);
  const zsort = (a, b) => zja(a).localeCompare(zja(b), 'ja');
  const dur = s => s >= 86400 && s % 3600 === 0 ? `${+(s / 86400).toFixed(1)}日` : s >= 3600 ? `${+(s / 3600).toFixed(1)}時間` : `${Math.round(s / 60)}分`;

  // ── ぬすむ：品ごとに、盗める相手とエリア（＋ぶんどるで付く弱体）
  if (M.steal && Object.keys(M.steal).length) {
    const despoil = new Map(); try { for (const [i, , ja] of JSON.parse(fs.readFileSync(path.join(DATA, 'despoil.json'), 'utf8')).list) despoil.set(i, ja); } catch { }
    const rows = Object.entries(M.steal).map(([id, l]) => { id = Number(id); const a = ilink(id); if (!a) return null;
      const byZ = new Map(); for (const [m, z] of l) { if (!zja(z)) continue; if (!byZ.has(z)) byZ.set(z, new Set()); byZ.get(z).add(mn(m)); }
      if (!byZ.size) return null;
      return [items.get(id).ja, [a + (despoil.has(id) ? `<br><small>ぶんどるで盗むと ${esc(despoil.get(id))}</small>` : ''), [...byZ].sort((x, y) => zsort(x[0], y[0])).map(([z, ms]) => `${zlink(z)}：${[...ms].sort().slice(0, 8).map(esc).join("・")}${ms.size > 8 ? ` ほか${ms.size - 8}種類` : ""}`).join('<br>')]]; }).filter(Boolean).sort((a, b) => a[0].localeCompare(b[0], 'ja')).map(x => x[1]);
    if (rows.length) {
      const body = `<p class="lead">シーフの「ぬすむ」で取れる品を、品ごとに、盗める相手とエリアでまとめた早見表です。</p>
<p class="note">モンスターの名前はゲームの中と同じ英語の表記です。出やすさは載せていません。品の名前から、その品のページ（ほかの入手方法・使い道）へ行けます。「ぶんどる」（レベル77）で盗むと敵に弱体が付く品は、品の名前の下に書いています。</p>
${tbl(["盗める品", "エリア：盗める相手"], rows, " wrap")}
<p class="note">元データ：有志が公開しているデータ（GPL-3.0）。今のゲームと違う所があり得ます。</p>`;
      urls.push(page('steal.html', `ぬすむで取れる物の早見表（${rows.length}品）`, `FF11のシーフの「ぬすむ」で取れる品${rows.length}種類を、盗める相手とエリアつきでまとめた早見表。ぶんどるで付く弱体も。`, 'ぬすむで取れる物の早見表', body));
      out.steal = rows.length;
    }
  }

  // ── 天候・月・時刻・放置・連鎖・釣り・時間で出るNM：src/nmhand.json（1体ずつ書いた出し方）を条件で分ける（2026-12-25）
  const HF = path.join(SITE, '..', 'src', 'nmhand.json');
  if (M.nmInfo && fs.existsSync(HF)) {
    const nk = s => mn(s).toLowerCase().replace(/[^a-z0-9]/g, ''), lv = new Map(), dr = new Map(), byJa = new Map(); for (const [id, x] of items) if (x.ja && !byJa.has(x.ja)) byJa.set(x.ja, id);
    for (const [k, v] of Object.entries(M.nmInfo)) { const i = k.indexOf('|'); if (v.lv) lv.set(k.slice(0, i) + '|' + nk(k.slice(i + 1)), v.lv); }
    for (const [id, l] of Object.entries(M.drops || {})) if (['Weapon', 'Armor'].includes((items.get(+id) || {}).category)) for (const v of l) { const q = v[1] + '|' + nk(v[0]); if (!dr.has(q)) dr.set(q, new Set()); dr.get(q).add(+id); }
    const SP = [['wait', '放っておくと変わる', /放っておく|放っておくと/], ['moon', '満月・新月', /満月|新月/], ['wx', '天候', /天候/], ['hour', '夜・時刻', /夜|22時以降|飛空艇|間欠泉/], ['chain', 'ほかの敵を倒すと出る', /倒すと|倒した時|倒した後に出る/], ['fish', '釣り', /釣/], ['boat', '船に乗っている時', /船に乗|船の上|マナクリッパーに乗/], ['time', '時間で湧く', /^時間で湧く|時間ごとに出る/]];
    const g = SP.map(() => []); for (const x of JSON.parse(fs.readFileSync(HF, 'utf8'))) { if (x.q || !zja(x.z) || /クエスト|ミッション|連合軍|ビシージ|サルベージ|ドメイン|エミネンス/.test(x.h)) continue; const i = SP.findIndex(s => s[2].test(x.h)); if (i >= 0) g[i].push(x); }
    const n = g.reduce((a, l) => a + l.length, 0), row = x => { const q = x.z + '|' + nk(x.en), v = lv.get(q), d = [...(dr.get(q) || [])].map(ilink).filter(Boolean); return [`<b>${esc(mn(x.en))}</b>`, zlink(x.z), v ? `${v[0]}${v[1] !== v[0] ? '〜' + v[1] : ''}` : '—', esc(x.h).replace(/\[\[(.+?)\]\]/g, (_, m) => ilink(byJa.get(m)) || esc(m)), d.length ? d.slice(0, 6).join('・') + (d.length > 6 ? ` ほか${d.length - 6}` : '') : '—']; };
    if (n > 60) {
      const body = `<p class="lead">天候・月の満ち欠け・時刻・「手を出さずに放っておく」など、特別な条件で出るNM${n}体の早見表です。条件ごとに分けています。</p>
${jump(SP.map(([id, t], i) => [id, t, g[i].length]).filter(x => x[2]))}
${SP.map(([id, t], i) => g[i].length ? `<h2 id="${id}">${esc(t)} <span class="cnt">${g[i].length}体</span></h2>${duo(['NM', 'エリア', 'Lv', '出る条件', '落とす装備'], g[i].sort((a, b) => zsort(a.z, b.z) || a.en.localeCompare(b.en)).map(row), ['', '', 'Lv', '条件', '装備'])}` : '').join('')}
<p class="same"><a href="${BASE}nm-lottery.html">抽選で湧くNM</a><a href="${BASE}popnm.html">品を渡して出すNM</a><a href="${BASE}weather.html">天候の出やすいエリア</a></p>
<p class="note">条件は、FF11用語辞典の記事（一部は外のウィキ FFXIclopedia の記事）を読んで書きました。一部は有志が公開しているゲームのデータとも照らしましたが、ゲームの中では確かめていません。時間はバージョンアップで短くなった物があり、今と違う所があり得ます。時間で湧くNMは、ここに無い物もあります（エリアのページで見られます）。名前はゲームの中と同じ英語の表記です。レベルと落とす装備は、有志が公開しているデータ（GPL-3.0）と FFXIclopedia（CC BY-SA 3.0）から。</p>`;
      urls.push(page('nm-special.html', `天候・月・時間で出るNMの一覧（${n}体）`, `FF11の、天候・満月や新月・夜・放置・時間などの条件で出るNM${n}体の一覧。エリア・レベル・出る条件・落とす装備を、条件ごとに。`, '天候・月・時間で出るNMの一覧', body)); out.special = n; console.log('条件で出るNM', n, SP.map((s, i) => s[1] + g[i].length).join('・'));
    }
  }

  // ── 抽選で湧くNM：エリアごとに、PH（置き換わる元の敵）・抽選の確率・出た後に出ない時間
  if (M.nmInfo) {
    const byZ = new Map();
    for (const [k, v] of Object.entries(M.nmInfo)) { if (v.how !== 'lot' || !v.ch || !(v.ph && v.ph.length)) continue; const i = k.indexOf('|'), z = Number(k.slice(0, i)); if (!zja(z)) continue; if (!byZ.has(z)) byZ.set(z, new Map()); const n = mn(k.slice(i + 1)); if (!byZ.get(z).has(n)) byZ.get(z).set(n, v); }
    const n = [...byZ.values()].reduce((a, m) => a + m.size, 0);
    if (n) {
      const rows = [...byZ].sort((a, b) => zsort(a[0], b[0])).flatMap(([z, m]) => [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([name, v]) => [
        `<b>${esc(name)}</b>`, zlink(z), v.lv ? `${v.lv[0]}${v.lv[1] !== v.lv[0] ? "〜" + v.lv[1] : ""}` : '—', [...new Set(v.ph.map(mn))].map(esc).join('・'), v.ch + '%', v.cd ? dur(v.cd) : '—']));
      const body = `<p class="lead">PH（置き換わる元の敵）が湧く時に、抽選で代わりに出るNMの早見表です。どの敵を倒して待てばよいか、出る確率、出た後しばらく出ない時間を、エリアごとに並べています。</p>
<p class="note">名前はゲームの中と同じ英語の表記です。「抽選」は、PHが湧き直すたびにNMに置き換わる確率。「出た後の待ち」は、NMが出てから次に抽選が始まるまでの時間です。値は有志が公開しているサーバー再現データを元に、2013年11月に短くなった待ち時間などを、ほかの資料と照らして直した物です。今のゲームと違う所があり得ます。待ち時間の「—」は、元のデータに値が無いか、短くなった後の長さが資料で分かれている物です。落とす物・技などは、エリアの名前から各エリアのページの「このエリアのNM」を見てください。</p>
${duo(["NM", "エリア", "Lv", "PH（倒して待つ敵）", "抽選", "出た後の待ち"], rows, ["", "", "Lv", "PH", "抽選", "待ち"])}
<p class="note">元データ：有志が公開しているデータ（GPL-3.0）。天候・月・時間などの条件で出るNMは、<a href="${BASE}nm-special.html">天候・月・時間で出るNMの一覧</a>にあります。</p>`;
      urls.push(page('nm-lottery.html', `抽選で湧くNMの早見表（PH・確率・待ち時間・${n}体）`, `FF11の、PH（置き換わる元の敵）の抽選で湧くNM${n}体の早見表。エリア・レベル・PHの名前・抽選の確率・出た後の待ち時間。`, '抽選で湧くNMの早見表', body));
      out.lot = n;
    }
  }

  // ── エミネンス・レコードで倒すNM（Subjugation）：エリア・報酬
  if (Array.isArray(M.roe) && M.roe.length) {
    const UNM = JSON.parse(fs.readFileSync(new URL('./unitynm.json', import.meta.url), 'utf8')); // NM→どのユニティの目標か（用語辞典32202。2027-01-01）
    const mk = uc => M.roe.filter(r => !ROE_GONE.has(r[1]) && !!r[6] === uc && (r[2] || []).some(z => zja(z))).map(([no, name, zs, sp, xp, it]) => [`<b>${esc(mn(name))}</b>`, zs.filter(z => zja(z)).map(zlink).join('・'), sp ? String(sp) : '—', xp ? String(xp) : '—', uc ? UNM[name] || '—' : (it || []).map(ilink).filter(Boolean).join('・') || '—']);
    const a = mk(false), b = mk(true);
    if (a.length + b.length) {
      const h = ['NM', 'エリア', 'スパーク', '経験値', '品'];
      const body = `<p class="lead">エミネンス・レコードに「倒す」記録（Subjugation）があるNMを、エリアと報酬つきで並べた早見表です。</p>
<p class="note">名前はゲームの中と同じ英語の表記です。報酬は最初に達成した時の物です。値は有志が公開しているデータの物で、今のゲームと違う所があり得ます。</p>
${jump([["roe-a", "エミネンス・レコード", a.length], ["roe-b", "ユニティ", b.length]].filter(x => x[2]))}
${a.length ? `<h2 id="roe-a">エミネンス・レコードの記録 <span class="cnt">${a.length}体</span></h2>${duo(h, a)}` : ""}${b.length ? `<h2 id="roe-b">ユニティの記録 <span class="cnt">${b.length}体</span></h2><p class="note">入っているユニティによって、出る目標が違います。1つのユニティに4体ずつで、目標は毎週月曜の0時に入れ替わります。同じ週のうちは、日付が変わるとまた受けられます。達成すると、スパークと経験値のほかに、ユニティポイントが1,000もらえます。どのユニティの目標かとユニティポイントは「FF11用語辞典」の記事が元です。入り方・変え方・ポイントの貯め方は<a href="${BASE}wanted.html#join">ウォンテッドNMの一覧</a>にあります。</p>${duo([...h.slice(0, 4), "出るユニティ"], b)}` : ""}
<p class="note">元データ：有志が公開しているデータ（GPL-3.0）。</p>`;
      urls.push(page('roe-nm.html', `エミネンス・レコードで倒すNMの早見表（${a.length + b.length}体）`, `FF11のエミネンス・レコード（ユニティを含む）に討伐の記録があるNM${a.length + b.length}体を、エリア・スパーク・経験値つきでまとめた早見表。`, 'エミネンス・レコードで倒すNMの早見表', body));
      out.roe = a.length + b.length;
    }
  }
  return out;
}
