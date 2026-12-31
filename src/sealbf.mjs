// 印章BF（オーブで入るバトルフィールド）の一覧 → sealbf.html（2026-12-25・Addness fc1958b6）
// 元は src/sealbf.json（tools/sealbf/make.mjs。部屋の名前・人数・時間＝FF11用語辞典「印章BF」、敵と戦利品＝有志の公開データ。2つで人数・時間・制限レベルが全部一致）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { mobFix } from './mobfix.mjs';
export function writeSealbf({ SITE, DATA, ROOT, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'sealbf.json'), 'utf8')), rel = 'sealbf.html', miss = [];
  const Zs = [...readLua(path.join(DATA, 'zones.lua')).values()], mapZ = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1]));
  const zone = n => { if (!Zs.some(z => z.ja === n)) miss.push(n); const z = Zs.find(z => z.ja === n && mapZ.has(z.id)); if (!z) { return `<b>${esc(n)}</b>`; } return `<a href="${BASE}maps/${z.id}.html">${esc(n)}</a>`; };
  const ilink = id => { const it = items.get(id); return it && it.ja && it.ja !== '.' ? (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja)) : ''; };
  const wear = id => { const it = items.get(id); return !!(it && (it.category === 'Weapon' || it.category === 'Armor')); };
  const G = []; for (const r of L) { let g = G.find(g => g.orb === r.orb); if (!g) G.push(g = { orb: r.orb, seal: r.seal, n: r.n, cap: r.cap, l: [] }); g.l.push(r); }
  const line = (k, v) => (v ? `<div><small>${k}</small> ${v}</div>` : ''), a = (h, t) => `<a href="${BASE}${h}">${t}</a>`;
  const row = r => { const eq = r.loot.filter(wear), ot = r.loot.filter(id => !wear(id)), J = l => l.map(ilink).filter(Boolean).join('・'), w = r.src === 2 ? '<sup class="nl" title="外のウィキから">※</sup>' : '';
    return `<div class="r"><div class="c-n"><b>${esc(r.ja)}</b><small>${esc(r.en)}</small></div><div class="c-fx">${line('場所', zone(r.zone))}${line('決まり', `${r.max}人まで・${r.min}分`)}${line('敵', r.mobs.length ? r.mobs.map(m => esc(mobFix(m))).join('・') + (r.part ? ' など' : '') : '')}${line('装備' + w, J(eq))}${line('そのほか' + w, J(ot))}${r.loot.length ? '' : '<div class="nl">戦利品は未確認</div>'}</div></div>`; };
  const name = g => (items.get(g.orb) || {}).ja || '', capT = g => (g.cap ? `レベル${g.cap}制限` : 'レベル制限なし');
  const bandT = g => `${name(g)}（${g.seal}${g.n}個・${capT(g)}）`;
  const sum = G.map(g => `<div class="r"><div class="c-n"><a href="#o${g.orb}">${esc(name(g))}</a></div><div class="c-fx">${esc(g.seal)}${g.n}個　／　${capT(g)}　／　${g.l.length}種類</div></div>`).join('');
  // 皇国軍戦績で入るBF（ISNM・src/isnm.json）
  const IS = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'isnm.json'), 'utf8')), KJ = new Map([...readLua(path.join(DATA, 'key_items.lua')).values()].map(k => [k.id, k.ja])), kis = [...new Set(IS.map(r => r.ki))];
  const isnm = kis.map(k => { const l = IS.filter(r => r.ki === k), t = `${KJ.get(k)}（皇国軍戦績${l[0].pt.toLocaleString('en-US')}・${l[0].cap ? `レベル${l[0].cap}制限` : 'レベル制限なし'}）`; return `<div class="band" id="k${k}" data-band="${esc(t)}">${esc(t)} <span>${l.length}件</span></div>${l.map(row).join('')}`; }).join('');
  // 印章のオーブを使わないBF（渡す品・だいじなもので入る物・src/itembf.json。2026-12-27。用語辞典と外のウィキの両方で、場所・人数・時間・敵が合った物だけ）
  const IB = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'itembf.json'), 'utf8')), kiPage = {}; for (const f of fs.readdirSync(path.join(SITE, 'ki'))) for (const m of fs.readFileSync(path.join(SITE, 'ki', f), 'utf8').matchAll(/data-id="(\d+)"/g)) kiPage[m[1]] = f;
  const kl = (id, t) => { const n = t || KJ.get(id); if (!n) { miss.push('だ' + id); return ''; } return kiPage[id] ? `<a href="${BASE}ki/${kiPage[id]}#r-${id}">${esc(n)}</a>` : esc(n); };
  const need = r => [r.orb ? `${ilink(r.orb)}（渡す）` : '', r.kt ? kl(r.ki[0], r.kt) : (r.ki || []).map(k => kl(k)).join('・')].filter(Boolean).join('と、');
  const irow = r => `<div class="r" id="b-${r.id}"><div class="c-n"><b>${esc(r.ja)}</b><small>${esc(r.en)}</small></div><div class="c-fx">${line('場所', zone(r.zone) + (r.pos ? `（${esc(r.pos)}）` : ''))}${line('要る物', r.way ? ilink(r.orb) : need(r))}${line('入り方', esc(r.way || ''))}${line('入る前に', esc(r.cond || ''))}${line('決まり', r.rule ? esc(r.rule) : `${r.max}人まで・${r.min}分・レベル制限なし`)}${line('敵', r.mobs.map(m => esc(mobFix(m))).join('・'))}${line('中身', esc(r.more || ''))}${line('もらえる称号', esc(r.title || ''))}${line('装備', r.loot.filter(wear).map(ilink).join('・'))}${line('そのほか', r.loot.filter(id => !wear(id)).map(ilink).join('・'))}</div></div>`;
  const IG = [['item', '品を渡して入るBF'], ['gen', '過去の獣人拠点の将領BF'], ['horn', '魔笛を取り返すBF'], ['event', 'イベントの品で入るBF（スペシャルバトルフィールド）']];
  const itembf = IG.map(([g, t]) => { const l = IB.filter(r => r.g === g); return `<div class="band" id="g-${g}" data-band="${t}">${t} <span>${l.length}件</span></div>${l.map(irow).join('')}`; }).join('');
  const withLoot = L.filter(r => r.loot.length).length;
  const html = head(`印章BF（BCNM・KSNM）の一覧｜オーブごとの場所・人数・敵・戦利品｜${SITE_SHORT}`, `FF11の印章BF（獣人印章・獣神印章・魔人印章・魔王印章・魔神印章のオーブで入るバトルフィールド）${L.length}種類を、オーブごとに一覧に。場所、人数と時間、レベル制限、出てくる敵、戦利品。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › 印章BFの一覧</p><h1>印章BFの一覧 <span class="cnt">${L.length}種類</span></h1>
<p class="lead">印章を集めて交換した「オーブ」で入るバトルフィールドです。どのオーブでどこへ行けて、何が手に入るかを、オーブごとに並べました。</p>
<nav class="bands secnav">${G.map(g => `<a href="#o${g.orb}">${esc(name(g))}<span>${g.l.length}</span></a>`).join('')}<a href="#get">印章の集め方</a><a href="#isnm">皇国軍戦績<span>${IS.length}</span></a><a href="#itembf">印章を使わないBF<span>${IB.length}</span></a></nav>
<h2 id="how" data-a="印章の交換・オーブの交換・印章の使い道・Shami">オーブと要る印章の数</h2>
<p>印章はジュノ港（H-8）の Shami に預け、数がたまるとオーブと交換できます。隣の Shemo は、預けた印章3個を、別の種類の印章1個に替えてくれます（替えられない種類もあります）。オーブは、BFの入口でトレードして使います。使い終わっても見た目は変わらないので、終わったらすぐ捨てます。迷ったら Shami に渡すと、使い終わった物だけ引き取ってくれます。レベル制限のある所では、レベルがその数まで下がります。魔神印章のBF（名前の頭に★）は、難易度を5段階から選べます。フェイスを呼べるのも、このBFです（ほかのオーブのBFは、基本は呼べません）。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">オーブ</div><div class="c-fx">要る印章　／　レベル　／　BFの数</div></div>${sum}</div>
<h2 id="get" data-a="印章の集め方・印章集め・印章の取り方・印章の落とす敵・獣人印章の集め方・獣人印章の取り方・獣神印章の集め方・獣神印章の取り方・魔人印章の集め方・魔人印章の取り方・魔王印章の集め方・魔王印章の取り方・魔神印章の集め方・魔神印章の取り方">印章の集め方</h2>
<p>経験値の入る敵を倒すと、たまに落とします。どの印章が出るかは、敵のレベルで決まります。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">敵のレベル</div><div class="c-fx">落とす印章</div></div>${[['49まで', [1126]], ['50〜69', [1126, 1127]], ['70〜79', [1127, 2955]], ['80から', [2955, 2956]]].map(([k, v]) => `<div class="r"><div class="c-n">${k}</div><div class="c-fx">${v.map(ilink).join('・')}</div></div>`).join('')}<div class="r"><div class="c-n">90台から100くらいより上</div><div class="c-fx">上の2つに、${ilink(2957)}も加わります。何レベルからかは、資料で90・99・100に割れています。</div></div></div>
<ul><li>レベルの高い敵ほど、出やすくなります。</li><li>1つ出ると、しばらくは次が出ません。</li><li>ルモリアの敵は、落としません。</li><li>欲しい印章が出ない時は、余っている別の印章を、上の Shemo に替えてもらえます。</li><li>ログインキャンペーンの交換品に入る回があります。「モグチケット【銀】」は、どれか1種類の60個と替えられます。</li><li>売る事も、人に送る事もできません。</li></ul>
<h2 id="list">BFの一覧</h2>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="sbl" placeholder="部屋・場所・敵・戦利品で絞る（例：南海の魔神）"></div>
<div class="tbl simple2" id="sbl"><div class="r h"><div class="c-n">部屋</div><div class="c-fx">場所・敵・戦利品</div></div>${G.map(g => `<div class="band" id="o${g.orb}" data-band="${esc(bandT(g))}">${esc(bandT(g))} <span>${g.l.length}件</span></div>${g.l.map(row).join('')}`).join('')}</div>
<h2 id="isnm" data-a="ISNM・皇国軍戦績BF・皇国軍戦績のBF・白の書・黒の書・皇国軍・白の書・皇国軍・黒の書">皇国軍戦績で入るBF（ISNM） <span class="cnt">${IS.length}種類</span></h2>
<p>${zone('アトルガン白門')}（F-8）の Shajaf から、皇国軍戦績と交換で「書」をもらって入ります。白の書と黒の書は、同時には持てません。</p>
<div class="tbl simple2" id="isl"><div class="r h"><div class="c-n">部屋</div><div class="c-fx">場所・敵・戦利品</div></div>${isnm}</div>
<h2 id="itembf" data-a="應龍来来・帝龍降臨・祈雨石・帝龍の玉・バハムート戦・将領BF・不敗の大帝・不撓の酋帥・不滅の邪神・魔笛奪還・攻略戦・ハルブーン攻略戦・マムーク攻略戦・スペシャルバトルフィールド・スペシャルBF・ヒーローズコンバット・ヒロインズコンバット・マーシナリキャンプ・雲霞の如し・スウォーム・ヒロインズタワー">印章を使わないBF <span class="cnt">${IB.length}種類</span></h2>
<p>印章のオーブの代わりに、ほかの品やだいじなもので入るバトルフィールドです。</p><ul><li>品を渡して入るBF：要る品は1人が渡せば、アライアンスの全員が入れます。「帝龍降臨」は、入る人の全員が${kl(361)}も持っている必要があります。「應龍来来」と「帝龍降臨」では、フェイスを呼べません。</li><li>将領BF：過去の獣人拠点の将領NM8体が落とす入れ物を、三国の特命調査官に渡し、8つのだいじなものをそろえて入ります。そろえるのは、入口を開ける1人だけでかまいません。中でフェイスを呼べます。</li><li>魔笛を取り返すBF：ビシージで魔笛を奪われている間だけ入れます。フェイスを呼べて、戦闘不能になっても経験値は減りません。だいじなものは、その拠点の敵を倒すと出る事があり、1回でパーティの全員に入ります。エリアを移ると消えます。入る人の全員が2つとも持っている必要があり、入ると無くなります。敵3体を全部倒したうえで、制限時間のうちに中の魔笛を調べると、取り返せます。</li><li>イベントの品で入るBF（スペシャルバトルフィールド）：入るには、BFごとに決まった品が要ります。品は、もとは催しで配られた物で、今はログインキャンペーンの交換品に入る回があります。交換品は回ごとに違うので、その回の一覧で確かめてください。もらえるのは称号です。</li></ul>
<div class="tbl simple2" id="ibl"><div class="r h"><div class="c-n">部屋</div><div class="c-fx">場所・要る物・敵・戦利品</div></div>${itembf}</div>
<p class="same">${a('gear/bcnm.html', '印章BFの装備を性能で見比べる')}${a('contents.html#seal', 'バトルコンテンツの入口')}${a('enm.html', 'ENMの一覧')}${a('chest.html', '宝箱とカギの一覧')}${a('genkai.html', '限界突破クエスト')}</p>
<p class="note">部屋の名前・人数・時間は「FF11用語辞典」、敵と戦利品は有志が公開しているゲームのデータ（GPL-3.0）が元です。人数・時間・レベル制限は、両方にある${L.filter(r => r.src === 1).length}種類で全部一致しました。※は外のウィキ（FFXIclopedia・CC BY-SA 3.0）の各アイテムの入手方法から拾った物で、抜けがあるかもしれません。ギルと出やすさは載せていません。追加で入る品が後から変わっている事もあります。「印章の集め方」は、同じ辞典の各印章の記事が元で、獣神印章・魔王印章・魔神印章は BG-Wiki とも照らしました。出やすさ・次が出るまでの間・ルモリアの事は、用語辞典だけが元です。「印章を使わないBF」は、FF11用語辞典とFFXIclopediaの両方にある事だけを載せました（戦利品も、両方にある物だけです）。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (miss.length) console.log('印章BF：見つからないエリア', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: L.length, withLoot, tile: tile(`${BASE}${rel}`, '印章BFの一覧（オーブごとの敵・戦利品）', L.length, '印', 'ex hot') };
}
