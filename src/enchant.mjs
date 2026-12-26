// 使うと効果が出る装備（エンチャント・ストック・経験値の指輪など）→ enchant.html（2026-12-25・Addness fc1958b6）
// 元は items.lua の max_charges（使用回数）・recast_delay（再使用までの秒）・cast_delay（装備してから使えるまでの秒）と、ゲームの性能の文。
// 使用回数1の物は何度でも使える（ゲームの表示は「1/1」）。FFXIclopedia の Category:Charged の説明で確かめた（2026-12-26）
import fs from 'node:fs';
import path from 'node:path';

export const secJa = s => { if (!s) return '0秒'; const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), r = s % 60; return (d ? d + '日' : '') + (h ? h + '時間' : '') + (m ? m + '分' : '') + (r ? r + '秒' : ''); };
export const useOf = it => (it.max_charges ? { n: it.max_charges === 1 ? '何度でも' : `${it.max_charges}回まで`, re: secJa(it.recast_delay || 0), eq: secJa(it.cast_delay || 0) } : null);
// 装備ページに出す1文
export const useHtml = (it, BASE) => { const u = useOf(it); return u ? `<p class="note" id="use">この装備は「使う」と効果が出ます。使える回数：<b>${u.n === '何度でも' ? '何度でも使えます' : u.n}</b>　使ってから次に使えるまで：<b>${u.re}</b>　装備してから使えるまで：<b>${u.eq}</b>　<a href="${BASE}enchant.html">使うと効果が出る装備の一覧</a></p>` : ''; };

const G = [
  ['移動（テレポ・デジョン）', 'move', 'テレポ装備・デジョン装備・移動アイテム・テレポリング・帰還', e => /テレポ|デジョン|リトレース/.test(e)],
  ['経験値・ポイントが増える指輪など', 'exp', '経験値の指輪・経験値リング・キャパポリング・経験値アップ装備', e => /^取得.*ボーナス/.test(e)],
  ['リレイズ・レイズ', 'raise', 'リレイズ装備・リレイズアイテム', e => /リレイズ|(^|に)レイズ|アレイズ/.test(e)],
  ['HP・MP・TPの回復', 'heal', 'MP回復装備・HP回復装備・TP装備', e => /^(HP回復|MP回復|TP\+|ケアル|リジェネ|リフレシュ|リゲイン|ヒーリング|HP・?MP回復|パーティメンバーにリジェネ)/.test(e)],
  ['合成・釣り', 'craft', '合成イメージサポート・エスカッション', e => /合成|釣り|錬成窯/.test(e)],
  ['コスチューム（変身）', 'costume', '変身装備・着ぐるみ・コスチューム装備', e => /^コスチューム/.test(e)],
  ['品物が出てくる（ストック）', 'stock', '矢筒・箙・胴乱・ストック装備・アイテムが出る装備', (e, k) => k === 'stock'],
  ['敵に使う', 'enemy', '攻撃エンチャント', (e, k, it) => (it.targets & 32) > 0],
  ['自分や味方の強化・そのほか', 'other', 'エンチャント装備・強化エンチャント', () => true],
];
export function writeEnchant({ items, desc, hasPage, acqShort, JOB_LIST, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile }) {
  const byJa = new Map(); for (const [id, x] of items) if (x.ja && !byJa.has(x.ja) && hasPage(id)) byJa.set(x.ja, id);
  const groups = G.map(g => [...g, []]); let miss = 0;
  for (const [id, it] of items) {
    if (!it.max_charges || !['Weapon', 'Armor'].includes(it.category) || !it.ja || !hasPage(id)) continue;
    const s = String((desc.get(id) || {}).ja || '').replace(/\n/g, ' ').trim();
    let m, kind = 'ench', eff;
    if ((m = /エンチャント(\([^)]*\))?:(.*)$/.exec(s))) eff = (m[1] ? m[1].slice(1, -1) + '：' : '') + m[2].replace(/^コスチューム コスチューム:/, 'コスチューム：');
    else if ((m = /ストック:(\S+(?: [IVX]+)?)/.exec(s))) { kind = 'stock'; eff = m[1]; }
    else if ((m = /取得\S*ボーナス:.*$/.exec(s))) eff = m[0];
    else { eff = s; kind = 'text'; }
    if (!eff) miss++;
    groups.find(g => g[3](eff, kind, it))[4].push([id, it, eff.trim(), kind]);
  }
  const all = groups.flatMap(g => g[4]), L = groups.filter(g => g[4].length);
  if (all.length < 400) throw new Error('使うと効果が出る装備の数が少なすぎる：' + all.length);
  const jobs = JOB_LIST.filter(j => all.some(([, it]) => (it.jobs || 0) & (1 << j.id)));
  const row = ([id, it, eff, kind]) => { const u = useOf(it), st = kind === 'stock' && byJa.get(eff);
    return `<div class="r" data-j="${it.jobs || 0}"><div class="c-n"><a href="${BASE}item/${id}.html">${esc(it.ja)}</a><small>${esc(it.en)}${it.level ? `・Lv${it.level}` : ''}</small></div><div class="c-fx"><b>${kind === 'stock' ? (st ? `<a href="${BASE}item/${st}.html">${esc(eff)}</a>` : esc(eff)) + 'が出てくる' : esc(eff || '性能の文に書かれていません')}</b><br><small>${u.n}・次に使えるまで ${u.re}・装備してから ${u.eq}</small>${acqShort(id, false)}</div></div>`; };
  const wait = x => x[1].recast_delay || 0;
  const html = head(`使うと効果が出る装備（エンチャント）の一覧｜テレポ・デジョン・経験値の指輪など${all.length}品｜${SITE_SHORT}`, `FF11の、使うと効果が出る装備${all.length}品の一覧。テレポ・デジョン、経験値の指輪、リレイズ、コスチューム、品物が出る装備などを効果ごとに分け、使える回数・次に使えるまでの時間・入手方法を載せました。`, `${ORIGIN}/enchant.html`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 使うと効果が出る装備</p><h1>使うと効果が出る装備（エンチャントなど） <span class="cnt">${all.length}品</span></h1>
<p class="lead">装備してから「使う」と、効果が出る装備です。効果ごとに分け、次に使えるまでの時間が短い順に並べました。</p>
<h2 id="how" data-a="エンチャントの使い方・エンチャントの回数・1/1の意味">使う前に知っておくこと</h2>
<ul><li><b>装備してすぐは使えません。</b>「装備してから」の時間がたつと使えます。</li><li><b>「何度でも」</b>は、ゲームの表示で「1/1」と出る物です。使っても減らず、時間がたてばまた使えます。</li><li><b>「◯回まで」</b>は、使うたびに1回減ります。使い切ると、ほとんどの物は回数が戻りません。</li></ul>
<nav class="bands">${L.map(([ja, id, , , l]) => `<a href="#${id}" data-band="${esc(ja)}">${esc(ja)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="jfilter"><span class="lbl">ジョブで絞る：</span><button type="button" data-job="" class="on">すべて</button>${jobs.map(j => `<button type="button" data-job="${j.id}" title="${esc(j.ja)}">${esc(j.jas)}</button>`).join('')}</div>
<div class="row"><label>名前・効果</label><input type="search" class="tfilter" data-for="enc" placeholder="名前や効果の一部で絞る（例：テレポ・リフレシュ・何度でも）"></div>
<div class="tbl simple2" id="enc"><div class="r h"><div class="c-n">装備</div><div class="c-fx">効果／使える回数と時間／入手</div></div>${L.map(([ja, id, a, , l]) => `<div class="band" id="${id}" data-band="${esc(ja)}">${esc(ja)} <span>${l.length}品</span></div>${l.sort((x, y) => wait(x) - wait(y) || (x[1].level || 0) - (y[1].level || 0) || x[0] - y[0]).map(row).join('')}`).join('')}</div>
<p class="same"><a href="${BASE}travel.html">移動の手段</a><a href="${BASE}exp.html">レベル上げと経験値</a><a href="${BASE}latent.html">条件つきで効く装備</a></p>
<p class="src">効果はゲーム内の性能の文、回数と時間は有志が公開しているデータからです。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, 'enchant.html'), html);
  return { count: all.length, miss, by: L.map(g => g[0] + g[4].length).join('・'), urls: [`${ORIGIN}/enchant.html`], tile: tile(`${BASE}enchant.html`, '使うと効果が出る装備（テレポ・経験値の指輪など）', all.length, '使', 'ex hot') };
}
