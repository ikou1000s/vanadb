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
  const withLoot = L.filter(r => r.loot.length).length;
  const html = head(`印章BF（BCNM・KSNM）の一覧｜オーブごとの場所・人数・敵・戦利品｜${SITE_SHORT}`, `FF11の印章BF（獣人印章・獣神印章・魔人印章・魔王印章・魔神印章のオーブで入るバトルフィールド）${L.length}種類を、オーブごとに一覧に。場所、人数と時間、レベル制限、出てくる敵、戦利品。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › 印章BFの一覧</p><h1>印章BFの一覧 <span class="cnt">${L.length}種類</span></h1>
<p class="lead">印章を集めて交換した「オーブ」で入るバトルフィールドです。どのオーブでどこへ行けて、何が手に入るかを、オーブごとに並べました。</p>
<nav class="bands secnav">${G.map(g => `<a href="#o${g.orb}">${esc(name(g))}<span>${g.l.length}</span></a>`).join('')}<a href="#isnm">皇国軍戦績<span>${IS.length}</span></a></nav>
<h2 id="how" data-a="印章の交換・オーブの交換・印章の使い道・Shami">オーブと要る印章の数</h2>
<p>印章はジュノ港（H-8）の Shami に預け、数がたまるとオーブと交換できます。オーブは、BFの入口でトレードして使います。使い終わっても見た目は変わらないので、終わったらすぐ捨てます。迷ったら Shami に渡すと、使い終わった物だけ引き取ってくれます。レベル制限のある所では、レベルがその数まで下がります。魔神印章のBF（名前の頭に★）は、難易度を5段階から選べます。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">オーブ</div><div class="c-fx">要る印章　／　レベル　／　BFの数</div></div>${sum}</div>
<h2 id="list">BFの一覧</h2>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="sbl" placeholder="部屋・場所・敵・戦利品で絞る（例：南海の魔神）"></div>
<div class="tbl simple2" id="sbl"><div class="r h"><div class="c-n">部屋</div><div class="c-fx">場所・敵・戦利品</div></div>${G.map(g => `<div class="band" id="o${g.orb}" data-band="${esc(bandT(g))}">${esc(bandT(g))} <span>${g.l.length}件</span></div>${g.l.map(row).join('')}`).join('')}</div>
<h2 id="isnm" data-a="ISNM・皇国軍戦績BF・皇国軍戦績のBF・白の書・黒の書・皇国軍・白の書・皇国軍・黒の書">皇国軍戦績で入るBF（ISNM） <span class="cnt">${IS.length}種類</span></h2>
<p>${zone('アトルガン白門')}（F-8）の Shajaf から、皇国軍戦績と交換で「書」をもらって入ります。白の書と黒の書は、同時には持てません。</p>
<div class="tbl simple2" id="isl"><div class="r h"><div class="c-n">部屋</div><div class="c-fx">場所・敵・戦利品</div></div>${isnm}</div>
<p class="same">${a('gear/bcnm.html', '印章BFの装備を性能で見比べる')}${a('contents.html#seal', 'バトルコンテンツの入口')}${a('enm.html', 'ENMの一覧')}${a('chest.html', '宝箱とカギの一覧')}${a('genkai.html', '限界突破クエスト')}</p>
<p class="note">部屋の名前・人数・時間は「FF11用語辞典」、敵と戦利品は有志が公開しているゲームのデータ（GPL-3.0）が元です。人数・時間・レベル制限は、両方にある${L.filter(r => r.src === 1).length}種類で全部一致しました。※は外のウィキ（FFXIclopedia・CC BY-SA 3.0）の各アイテムの入手方法から拾った物で、抜けがあるかもしれません。ギルと出やすさは載せていません。追加で入る品が後から変わっている事もあります。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (miss.length) console.log('印章BF：見つからないエリア', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: L.length, withLoot, tile: tile(`${BASE}${rel}`, '印章BFの一覧（オーブごとの敵・戦利品）', L.length, '印', 'ex hot') };
}
