// 早見表3つ → weather.html（天候の出やすいエリア）・helm.html（採集で取れる物）・garden.html（栽培で取れる物）
// 2026-12-23 ボス「その他関係も上手く整理しといて　項目とかも足していいから」「候補を出して足す」。
// どれも、今まで エリアのページ・アイテムのページに分かれて出ていた物を、1ページにまとめ直しただけ（新しいデータは足していない）。
//   天候：data/weather.json（src/fetch_weather.mjs）／採集：mergedHelm（data/helm.json ＋ 外のウィキ）／栽培：data/garden.json（src/fetch_garden.mjs）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { mergedHelm, WIKI_SRC } from './wikiacq.mjs';

const WEATHER_JA = ['快晴', '晴れ', '曇り', '霧', '熱波', '灼熱波', '雨', 'スコール', '砂塵', '砂嵐', '風', '暴風', '雪', '吹雪', '雷', '雷雨', 'オーロラ', '神光', '妖霧', '暗闇'];
const EL = ['火', '水', '土', '風', '氷', '雷', '光', '闇'];   // 天候番号 4,5=火 6,7=水 …（(w-4)>>1）
const HELM_JA = { HARVESTING: '収穫', EXCAVATION: '発掘', LOGGING: '伐採', MINING: '採掘', CLAMMING: '潮干狩り' };
const HELM_TOOL = { HARVESTING: '草刈鎌', EXCAVATION: 'つるはし', LOGGING: 'まさかり', MINING: 'つるはし', CLAMMING: '潮干狩りセット（だいじなもの）' };
const GARDEN_EL = ['なし', '火', '氷', '風', '土', '雷', '水', '光', '闇'];

export function writeHandy({ SITE, DATA, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT }) {
  const zones = readLua(path.join(DATA, 'zones.lua'));
  const zja = z => (zones.get(Number(z)) || {}).ja || '';
  const zlink = z => { const n = zja(z); if (!n) return ''; return fs.existsSync(path.join(SITE, 'maps', z + '.html')) ? `<a href="${BASE}maps/${z}.html">${esc(n)}</a>` : esc(n); };
  const ilink = id => { const it = items.get(id); if (!it || !it.ja) return ''; return hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja); };
  const page = (rel, title, desc, h1, body) => { fs.writeFileSync(path.join(SITE, rel), head(`${title}｜${SITE_SHORT}`, desc, `${ORIGIN}/${rel}`) + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › ${esc(h1)}</p><h1>${esc(h1)}</h1>${body}</main>` + foot); return `${ORIGIN}/${rel}`; };
  const tbl = (h, rows, cls = '') => `<div class="tw"><table class="grid${cls}"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</table></div>`;
  const jump = l => `<nav class="bands">${l.map(([id, ja, n]) => `<a href="#${id}">${esc(ja)}<span>${n}</span></a>`).join('')}</nav>`;
  const urls = [], out = { urls, weather: 0, helm: 0, garden: 0 };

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
${EL.map((e, i) => per[i].length ? `<h2 id="w${i}">${e}の天候（${WEATHER_JA[4 + i * 2]}・${WEATHER_JA[5 + i * 2]}） <span class="cnt">${per[i].length}エリア</span></h2>${tbl(['エリア', `${WEATHER_JA[4 + i * 2]}`, `${WEATHER_JA[5 + i * 2]}（2重）`, '合計'], per[i].map(([z, a, b]) => [zlink(z), f(a), f(b), `<b>${f(a + b)}</b>`]))}` : '').join('')}`;
      urls.push(page('weather.html', `天候が出やすいエリアの早見表（属性ごと・${n}エリア）`, `FF11の属性の天候（熱波・雨・砂塵・風・雪・雷・オーロラ・妖霧と、その2重の天候）が出やすいエリアを、属性ごとに多い順でまとめた早見表。${n}エリア分。`, '天候が出やすいエリアの早見表', body));
      out.weather = n;
    }
  }

  // ── 採集：種類ごとに、エリアと取れる物
  {
    const T = ['LOGGING', 'MINING', 'HARVESTING', 'EXCAVATION', 'CLAMMING'];
    const hm = mergedHelm(DATA, items).helm.filter(x => zja(x.z));
    const by = T.map(t => hm.filter(x => x.type === t).sort((a, b) => zja(a.z).localeCompare(zja(b.z), 'ja')));
    const places = by.reduce((s, l) => s + l.length, 0);
    if (places) {
      let anyWiki = false;
      const row = x => { const wi = new Set(x.wikiItems || []); if (x.wiki || wi.size) anyWiki = true;
        const l = x.items.map(id => { const a = ilink(id); return a ? a + (wi.has(id) && !x.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : '') : ''; }).filter(Boolean);
        return [zlink(x.z) + (x.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : ''), l.length ? l.join('・') : '<span class="nl">取れる物は未確認</span>']; };
      const secs = T.map((t, i) => by[i].length ? `<h2 id="h-${t.toLowerCase()}">${HELM_JA[t]} <span class="cnt">${by[i].length}エリア</span></h2><p class="note">使う道具：${esc(HELM_TOOL[t])}</p>${tbl(['エリア', '取れる物'], by[i].map(row), ' wrap')}` : '').join('');
      const body = `<p class="lead">伐採・採掘・収穫・発掘・潮干狩りで取れる物を、種類ごと・エリアごとにまとめた早見表です。欲しい素材がどこで取れるかを、1ページで見比べられます。</p>
<p class="note">出やすさと数は載せていません。採集ポイントの場所は、各エリアのページの地図と説明を見てください。品の名前から、その品のページ（ほかの入手方法・使い道）へ行けます。</p>
${jump(T.map((t, i) => ['h-' + t.toLowerCase(), HELM_JA[t], by[i].length]).filter(x => x[2]))}${secs}
${anyWiki ? `<p class="note">※の付いた場所・品は、元データに無いため${WIKI_SRC}の各アイテムの入手方法・エリアのページから足した物です。</p>` : ''}<p class="note">※の無い物の元データ：有志が公開しているデータ（GPL-3.0）。</p>`;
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
      const body = `<p class="lead">モグハウスの植木鉢に種を植えて、育つ途中で与えるクリスタルの組み合わせごとに、取れる物をまとめた早見表です。欲しい物から逆に探す時は、ページ内検索（Ctrl+F）が早いです。</p>
<p class="note">出やすさと数は載せていません（植木鉢の種類・植えた日の曜日・月齢・世話の回数でも変わります）。品の名前から、その品のページへ行けます。</p>
${jump([...bySeed].map(([seed, l]) => ['g-' + seed, items.get(seed).ja, l.length]))}${secs}
<p class="note">元データ：有志が公開しているデータ（GPL-3.0）。今のゲームと違う所があり得ます。</p>`;
      urls.push(page('garden.html', `栽培で取れる物の早見表（種${bySeed.size}種類・クリスタルの組み合わせ${g.length}通り）`, `FF11の栽培（モグハウスの植木鉢）で、種と与えるクリスタルの組み合わせごとに取れる物をまとめた早見表。種${bySeed.size}種類・${g.length}通り。`, '栽培で取れる物の早見表', body));
      out.garden = g.length;
    }
  }
  return out;
}
