// ペットを強くする装備（stat/pet-◯◯.html）：ペットの種類ごとに、性能ごとの上位と、部位ごとの最大を足した合計（2026-12-25・Addness fc1958b6）
//  元は build.mjs の equip の st.pet（ゲーム内の説明文の「ペット:」「召喚獣:」などの後）。「ペット:」とだけ書いた物は、どのペットにも効くので全部のページに入れる
import fs from 'node:fs'; import path from 'node:path';
// [ページ名, 種類, ジョブ, 見出し, 呼び名]
export const PET_PAGES = [
  ['pet-avatar', '召喚獣', 'SMN', '召喚獣を強くする装備', '召喚獣装備・召喚士のペット装備・履行装備・契約の履行ダメージ'],
  ['pet-automaton', 'オートマトン', 'PUP', 'オートマトンを強くする装備', 'オートマトン装備・マトン装備・からくり士のペット装備'],
  ['pet-wyvern', '飛竜', 'DRG', '飛竜を強くする装備', '飛竜装備・竜騎士のペット装備・子竜・ブレス装備'],
  ['pet-luopan', '羅盤', 'GEO', '羅盤を強くする装備', '羅盤装備・風水士のペット装備・ルオパン'],
  ['pet-jug', '', 'BST', '呼び出しペットを強くする装備', '獣使いのペット装備・ジャグペット装備・汁ペット'],
];
export const petNav = (BASE, esc, cur) => `<p class="same">${PET_PAGES.map(p => (p[0] === cur ? `<b>${esc(p[3])}</b>` : `<a href="${BASE}stat/${p[0]}.html">${esc(p[3])}</a>`)).join('　')}</p>`;
// 場所の決まった性能の後に続く「ペット:」（ボルスパポール・ダサバアクスなど5件）は、いつでも効くとは言えないので入れない
const PLACE = /(ドメインベージョン|ビシージ|レイヴ|アサルト)[:：][\s\S]*(ペット|召喚獣|オートマトン|飛竜|羅盤)[:：]/;
const TOP = 8, MIN = 3, LOW = /^(被.*ダメージ|契約の履行使用間隔|召喚獣維持費)/, ORDER = ['契約の履行ダメージ', 'ブレス', '命中', '攻', '飛命', '飛攻', '魔命', '魔攻', 'ヘイスト%', 'ダブルアタック%', 'ストアTP', 'クリティカルヒット%', '被ダメージ%', '被物理ダメージ%', '被魔法ダメージ%', 'リジェネ', 'HP', 'HP%', '敵対心'];
export function writePetStats({ SITE, equip, catOf, ALL_CATS, JOB_LIST, acq, head, foot, esc, BASE, ORIGIN, SITE_SHORT, asof }) {
  const urls = [], ARM = ALL_CATS.filter(c => c[3] === 'armor' && c[0] !== 'shield');
  const link = e => `<a href="${BASE}item/${e.id}.html">${esc(e.it.ja)}</a>`, lv = it => (it.item_level ? `IL${it.item_level}` : `Lv${it.level}`);
  for (const [slug, kind, ens, ja, alias] of PET_PAGES) {
    const job = JOB_LIST.find(j => j.ens === ens), mine = equip.filter(e => catOf.get(e.id) && ((e.it.jobs || 0) & (1 << job.id)) && Object.keys(e.st.pet).length && !PLACE.test(e.text)), S = new Map();
    for (const e of mine) for (const [k, v] of Object.entries(e.st.pet)) { const m = /^(召喚獣|オートマトン|飛竜|羅盤)の(.+)$/.exec(k); if (m && m[1] !== kind) continue; const b = m ? m[2] : k; if (!S.has(b)) S.set(b, new Map()); const o = S.get(b); if (!o.has(e.id)) o.set(e.id, [e, v]); else o.get(e.id)[1] += v; }
    const rk = k => { if (kind === '羅盤' && /^(被ダメージ%|被物理ダメージ%|被魔法ダメージ%|リジェネ|HP)$/.test(k)) return -5 + ['被ダメージ%', 'リジェネ', '被物理ダメージ%', '被魔法ダメージ%', 'HP'].indexOf(k); const i = ORDER.indexOf(k); return i < 0 ? 99 : i; };
    const secs = [...S].map(([k, m]) => { const dir = LOW.test(k) ? -1 : 1; return [k, dir, [...m.values()].filter(([, v]) => v * dir > 0).sort((a, b) => (b[1] - a[1]) * dir || (b[0].it.item_level || 0) - (a[0].it.item_level || 0) || b[0].it.level - a[0].it.level || b[0].id - a[0].id)]; }).filter(x => x[2].length >= MIN).sort((a, b) => rk(a[0]) - rk(b[0]) || b[2].length - a[2].length);
    if (secs.length < 2) { console.log('ペットの装備：性能が少ないので作らない', slug, secs.length); continue; }
    const fmt = (k, v) => `${v > 0 ? '+' : '−'}${Math.abs(v)}${/%$/.test(k) ? '%' : ''}`, nm = k => k.replace(/%$/, '') + (/%$/.test(k) && S.has(k.slice(0, -1)) ? '（％）' : ''), slot = e => catOf.get(e.id);
    const sums = secs.map(([k, dir, l]) => { const pick = ARM.flatMap(c => { const n = c[0] === 'ear' || c[0] === 'ring' ? 2 : 1, out = [], seen = new Set(); for (const x of l) { if (slot(x[0])[0] !== c[0] || seen.has(x[0].it.ja)) continue; seen.add(x[0].it.ja); out.push(x); if (out.length === n) break; } return out; }); return [k, pick.reduce((a, x) => a + x[1], 0), pick.length]; }).filter(x => x[2] >= 2);
    const n = new Set(secs.flatMap(x => x[2].map(y => y[0].id))).size, url = `${ORIGIN}/stat/${slug}.html`; urls.push(url);
    fs.writeFileSync(path.join(SITE, 'stat', `${slug}.html`), head(`${ja}（${n}件）｜${secs.slice(0, 4).map(x => nm(x[0])).join('・')}など性能ごとの上位｜${SITE_SHORT}`, `FF11の${job.ja}が装備できて、${kind || 'ペット'}の${secs.slice(0, 6).map(x => nm(x[0])).join('・')}などが上がる装備${n}件を、性能ごとに効果の大きい順で並べました。部位ごとの最大を足した合計の目安もあります。`, url)
      + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}search.html">性能で探す</a> › ${esc(ja)}</p><h1>${esc(ja)} <span class="cnt">${n}件</span></h1>
<p class="lead" data-a="${esc(alias)}"><a href="${BASE}job/${ens.toLowerCase()}.html">${esc(job.ja)}</a>が装備できる物のうち、${kind ? `${kind}の性能が上がる装備` : '「ペット:」の性能が付いた装備'}を、性能ごとに効果の大きい順で上から${TOP}件まで並べました。${kind ? 'ゲーム内の説明文に「ペット:」とだけある物も、数に入れています。' : ''}</p>
<p>オーグメント・セット効果・決まった場所だけの性能は入りません。オーグメントは<a href="${BASE}augstat.html">オーグメントの性能から探す</a>へ。</p>
<nav class="catnav"><div><span class="lbl">このページ</span>${secs.map(([k, , l], i) => `<a href="#p${i + 1}">${esc(nm(k))}<span class="cnt">${l.length}</span></a>`).join('')}</div></nav>
${sums.length ? `<h2 id="sum">合計の目安</h2><p>部位ごとに、いちばん効果の大きい防具と装身具を選んで足した数です（耳と指は2つずつ）。武器・盾は入れていません。</p><ul class="chips">${sums.map(([k, v]) => `<li>${esc(nm(k))} <b>${fmt(k, v)}</b></li>`).join('')}</ul>` : ''}
${secs.map(([k, , l], i) => `<h2 id="p${i + 1}">${esc(kind || 'ペット')}の${esc(nm(k))} <span class="cnt">${l.length}件${l.length > TOP ? `中 ${TOP}件` : ''}</span></h2><div class="tbl foods"><div class="r h hasv"><div class="c-n">名前</div><div class="c-v">${esc(nm(k))}</div><div class="c-fx">性能（ゲーム内の表記）</div></div>${l.slice(0, TOP).map(([e, v]) => `<div class="r hasv"><div class="c-n">${link(e)}<small>${esc(slot(e)[1])}・${lv(e.it)}</small></div><div class="c-v">${fmt(k, v)}</div><div class="c-fx">${esc(e.text.replace(/\n+/g, '　'))}${acq(e.id)}</div></div>`).join('')}</div>`).join('\n')}
<h2 id="others">ほかのペットの装備</h2>${petNav(BASE, esc, slug)}<p class="note">${esc(asof.note)}の装備です。</p></main>` + foot);
  }
  console.log('ペットの装備のページ', urls.length); return { urls };
}
