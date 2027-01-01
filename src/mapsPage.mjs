// エリアごとのページ → maps/index.html・maps/<エリア番号>.html。ゲーム内の地図の画像は 2026-12-26 から出していない（切り替えは src/mapimg.mjs）
// 絵は家PCのFF11の地図ファイルから書き出した物（src/maps/*.webp・src/maps.json＝[名前, エリア番号, 階]）。毎日の組み立てでは作り直さない。
import { ROE_GONE } from './roegone.mjs';
import { more20 } from './morelist.mjs';
import { MAP_IMG, mi, AREA } from './mapimg.mjs';
import { CELL_LINK } from './cells.mjs';
import { fixQuests } from './quest_fix.mjs';
import { attachTwin } from './wikisynth.mjs';
import { nmHow } from './nmuse.mjs';
import { orvailNms } from './orvail.mjs';
import fs from 'node:fs';
import { enName, famKeys, zoneMobs, zoneMobsHtml } from './family.mjs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { loadChest, chestOfZone } from './chest.mjs';
import { loadRegimes, regimesOfZone } from './regimes.mjs';
import { loadWarps, warpsOfZone } from './warps.mjs';
import { loadDig, digOfZone } from './digging.mjs';
import { mergedShops, mergedHelm, wikiShopNote, WIKI_SRC, HELM_SRC } from './wikiacq.mjs';

const WORLD = mi('つながり地図', 'エリアのつながり図'); // maps/world.html の呼び名
const REGIONS = [
  ['三国・ジュノ', [['Sandoria', 'サンドリア'], ['Bastok', 'バストゥーク'], ['Windurst', 'ウィンダス'], ['Jeuno', 'ジュノ']]],
  ['中の国', [['Ronfaure', 'ロンフォール'], ['Zulkheim', 'ザルクヘイム'], ['Norvallen', 'ノルバレン'], ['Gustaberg', 'グスタベルグ'], ['Derfland', 'デルフラント'], ['Sarutabaruta', 'サルタバルタ'], ['Kolshushu', 'コルシュシュ'], ['Aragoneu', 'アラゴーニュ'], ['Fauregandi', 'フォルガンディ'], ['Valdeaunia', 'バルドニア'], ['QufimIsland', 'クフィム'], ['Litelor', 'リ・テロア'], ['Kuzotz', 'クゾッツ'], ['Vollbow', 'ヴォルボー'], ['ElshimoLowlands', '低地エルシモ'], ['ElshimoUplands', '高地エルシモ'], ['Tulia', 'トゥー・リア'], ['Movalpolos', 'ムバルポロス'], ['TavnazianArchipelago', 'タブナジア群島']]],
  ['プロマシア', [['TavnazianMarquisate', 'タブナジア侯国'], ['Lumoria', 'ルモリア'], ['Riverne', 'リヴェーヌ岩塊群'], ['Promyvion', 'プロミヴォン']]],
  ['アトルガン', [['WestAhtUrhgan', '西アトルガン'], ['MamoolJaSavage', 'マムージャ蕃国'], ['Halvung', 'ハルブーン'], ['Arrapago', 'アラパゴ'], ['Alzadaal', 'アルザダール']]],
  ['アルタナ（過去）', [['RonfaureFront', 'ロンフォール〔S〕'], ['NorvallenFront', 'ノルバレン〔S〕'], ['GustabergFront', 'グスタベルグ〔S〕'], ['DerflandFront', 'デルフラント〔S〕'], ['SarutabarutaFront', 'サルタバルタ〔S〕'], ['AragoneuFront', 'アラゴーニュ〔S〕'], ['FauregandiFront', 'フォルガンディ〔S〕'], ['ValdeauniaFront', 'バルドニア〔S〕']]],
  ['アドゥリン', [['AdoulinIslands', 'アドゥリン諸島'], ['EastUlbuka', '東ウルブカ'], ['Ulbuka', 'ウルブカ']]],
  ['そのほかのエリア', [['Abyssea', 'アビセア'], ['Dynamis', 'デュナミス'], ['Escha', 'エスカ・醴泉島'], ['Abdhaljs', 'アブダルス'], ['Ships', '船・飛空艇'], ['Other', 'そのほか']]],
];
// NMの行の印（地図ページの #r-nm-… と、名前で探すの索引で同じ物を使う）
// NMの読み（カタカナ）。tools/nms/yomi.mjs で作る。無くても組み立ては止めない（2026-12-17）
let itemDesc = null;
export const readNmYomi = root => { try { const y = JSON.parse(fs.readFileSync(path.join(root, 'src', 'nm_yomi.json'), 'utf8')); for (const [a, b] of Object.entries(JSON.parse(fs.readFileSync(path.join(root, 'src', 'mob_apos.json'), 'utf8')))) if (y[a] && !y[b]) y[b] = y[a]; for (const a of Object.keys(y)) { const b = a.replace(/^([A-Z][a-z])(aern|hpemde|xzomit|phuabo|yovra|ghrah|euvhi|zdei)$/, "$1'$2"); if (!y[b]) y[b] = y[a]; } return y; } catch { return {}; } };
export const nmSlug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// 地方の対応表に無いエリア（船・アドゥリンの一部・エスカなど）
const EXTRA = { 29: 'Riverne', 30: 'Riverne', 46: 'Ships', 47: 'Ships', 58: 'Ships', 59: 'Ships', 220: 'Ships', 221: 'Ships', 223: 'Ships', 224: 'Ships', 225: 'Ships', 226: 'Ships', 263: 'Ulbuka', 264: 'Ulbuka', 266: 'Ulbuka', 267: 'Ulbuka', 272: 'Ulbuka', 273: 'Ulbuka', 274: 'Ulbuka', 275: 'Ulbuka', 276: 'Ulbuka', 281: 'Ulbuka', 288: 'Escha', 289: 'Escha', 291: 'Escha' };

export function writeMaps(ctx) {
  const { ROOT, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, lsb } = ctx;
  const ZR = (lsb && lsb.zoneRegion) || {};
  const listF = path.join(ROOT, 'src', 'maps.json');
  if (!fs.existsSync(listF)) return { home: '', urls: [], count: 0, zones: new Set() };
  const list = JSON.parse(fs.readFileSync(listF, 'utf8'));
  const Z = fs.existsSync(path.join(DATA, 'zones.lua')) ? readLua(path.join(DATA, 'zones.lua')) : new Map();
  const byZone = new Map();
  for (const [n, z, f] of list) { if (!byZone.has(z)) byZone.set(z, []); byZone.get(z).push([n, f]); }
  const zname = z => (Z.get(z) || {}).ja || `エリア${z}`;
  const zen = z => (Z.get(z) || {}).en || '';
  const zones = [...byZone.keys()].filter(z => (Z.get(z) || {}).ja && (Z.get(z) || {}).ja !== 'unknown').sort((a, b) => zname(a).localeCompare(zname(b), 'ja'));
  // 画像を出さない時は、前の組み立てで置いた site/maps/img も消す（元の src/maps・src/regions には触らない）
  if (MAP_IMG) fs.mkdirSync(path.join(SITE, 'maps', 'img'), { recursive: true });
  else { fs.rmSync(path.join(SITE, 'maps', 'img'), { recursive: true, force: true }); fs.mkdirSync(path.join(SITE, 'maps'), { recursive: true }); }
  if (MAP_IMG) for (const [n] of list) fs.copyFileSync(path.join(ROOT, 'src', 'maps', n + '.webp'), path.join(SITE, 'maps', 'img', n + '.webp'));
  const urls = [];
  const note = mi('<p class="note">© SQUARE ENIX CO., LTD.</p>', '');
  const crumb = (...p) => `<p class="crumb"><a href="${BASE}">トップ</a> › ${p.join(' › ')}</p>`;
  // 一覧：地方ごと（三国・中の国・プロマシア・アトルガン・アルタナ・アドゥリン・そのほか）
  const regOf = z => { const k = ZR[z] || EXTRA[z] || 'Other'; return REGIONS.some(([, l]) => l.some(([x]) => x === k)) ? k : 'Other'; };
  const groups = new Map();
  for (const [era, l] of REGIONS) for (const [k, ja] of l) { const zs = zones.filter(z => regOf(z) === k); if (zs.length) groups.set(k, [era, ja, zs]); }
  const ERA_ID = new Map(REGIONS.map(([e], i) => [e, 'me-' + i]));
  const rel = 'maps/index.html';
  // 一覧は、各エリアに載せている物（sOf）が決まってから書く（下の「エリアごと」の後で呼ぶ）
  const sOf = new Map();
  const writeIndex = () => fs.writeFileSync(path.join(SITE, rel), (MAP_IMG ? head(`地図の一覧（${zones.length}エリア・${list.length}枚）｜${SITE_SHORT}`, `FF11のゲーム内の地図を、エリアごとに${list.length}枚。手を加えていない元の地図です。`, `${ORIGIN}/${rel}`)
    : head(`エリア情報の一覧（${zones.length}エリア）｜NM・宝箱・採集・お店・隣のエリア｜${SITE_SHORT}`, `FF11の${zones.length}エリアを地方ごとに一覧に。エリアごとに、NM・宝箱・敵のレベル・採集・釣り・お店・クエスト・隣のエリアをまとめています。`, `${ORIGIN}/${rel}`))
    + `<main class="wide">${crumb(AREA)}<h1>${mi('地図', 'エリア情報の一覧')} <span class="cnt">${zones.length}エリア${mi(`・${list.length}枚`, '')}</span></h1>
<p class="lead">${mi('ゲーム内の地図を、地方ごとに分けています。階や区画が分かれているエリアは、全部の地図が並びます。', '地方ごとに分けた、エリアのページの一覧です。エリアの名前を押すと、そのエリアのNM・宝箱・敵のレベル・採集・お店・クエスト・隣のエリアなど、分かる物をまとめて見られます。')}ゲームの中の地図を買える所と値段は <a href="${BASE}ki/maps.html#shop">地図を売る人</a> へ。${mi('世界地図から地方をたどるなら', '大陸と地方からたどるなら')} <a href="${BASE}maps/regions.html">${mi('リージョンの地図', '大陸と地方の一覧')}</a>。マウント・ペットが使えるかなどは <a href="${BASE}zones.html">エリアの一覧</a> で。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="mz" placeholder="エリアの名前の一部で絞る（日本語・英語）"></div>
<nav class="catnav mreg">${REGIONS.filter(([e]) => [...groups.values()].some(([x]) => x === e)).map(([e]) => `<div><span class="lbl">${e}</span>${[...groups].filter(([, [x]]) => x === e).map(([k, [, ja, zs]]) => `<a href="#mg-${k}">${ja}<span class="cnt">${zs.length}</span></a>`).join('')}</div>`).join('')}</nav>
<div class="tbl simple mz${mi('', ' mzt')}" id="mz"><div class="r h"><div class="c-n">エリア</div><div class="c-fx">英語名</div><div class="c-x">${mi('地図', '主な中身')}</div></div>${[...groups].map(([k, [era, ja, l]]) => `<div class="band" id="mg-${k}" data-band="${ja}">${ja}<small class="era">${era}</small> <span>${l.length}件</span></div>${l.map(z => `<div class="r"><div class="c-n"><a href="${BASE}maps/${z}.html">${esc(zname(z))}</a></div><div class="c-fx">${esc(zen(z))}</div><div class="c-x">${mi(`${byZone.get(z).length}枚`, (sOf.get(z) || []).join('・') || '—')}</div></div>`).join('')}`).join('')}</div>
${note}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  urls.push(`${ORIGIN}/${rel}`);
  // エリアごとの地図ページに足す文：地方・隣のエリア（src/world.json の出入り口）・落とすアイテム（data/mobs.json）・釣れる物（lsb.fish）
  const zoneSet = new Set(zones);
  const nbOf = new Map(), ZWAY = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'zoneway.json'), 'utf8')).ways;
  { const wF = path.join(ROOT, 'src', 'world.json'); if (fs.existsSync(wF)) for (const [a, b] of JSON.parse(fs.readFileSync(wF, 'utf8')).links || []) if (a !== b) for (const [x, y] of [[a, b], [b, a]]) { if (!nbOf.has(x)) nbOf.set(x, new Set()); nbOf.get(x).add(y); } }
  // つながり地図（地方ごと）：src/world.json の全部の出入り口（ダンジョン・地図の無いエリアも）で、地方の中のエリアを並べて線で結ぶ
  // 位置：屋外・街は出入り口の座標から（world.json の pos）、ダンジョンなどはつながる所の近くに置き、ばねのように少しずつ動かして重なりを減らす（毎回同じ結果）
  const W = (() => { const f = path.join(ROOT, 'src', 'world.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { links: [], types: {}, pos: {} }; })();
  const known = x => zoneSet.has(x) || ((Z.get(x) || {}).ja && (Z.get(x) || {}).ja !== 'unknown');
  const worldRegs = new Map(); // 地方 → { nodes: [{id,x,y,map,t}], links: [[a,b]], out: Map(id → Set(ほかの地方)), parts: 塊の数, alone: [つながりの無い地図のあるエリア] }
  {
    const linked = new Set(W.links.flat());
    const regKeys = new Set([...linked].filter(known).map(regOf));
    // 地方の中に出入り口のつながりが1本も無い地方（リヴェーヌ岩塊群・アルザダールなど）は自分の図が作れない。そのエリアは、つながる先の地方の図に足す（2026-12-27。前はどの図にも出ていなかった）
    const drawn = new Set(W.links.filter(([a, b]) => a !== b && known(a) && known(b) && regOf(a) === regOf(b)).map(([a]) => regOf(a)));
    for (const k of regKeys) {
      const own = [...linked].filter(x => known(x) && regOf(x) === k).sort((a, b) => a - b);
      const guest = drawn.has(k) ? [...new Set(W.links.flatMap(([a, b]) => [[a, b], [b, a]]).filter(([x, y]) => known(x) && known(y) && regOf(x) === k && !drawn.has(regOf(y))).map(([, y]) => y))] : [];
      own.push(...guest);
      const ownSet = new Set(own);
      if (own.length < 2 || !W.links.some(([a, b]) => ownSet.has(a) && ownSet.has(b))) continue;
      // 塊に分ける（nodes の中の線だけで）→ [塊の番号の Map, 塊の数]
      const partsOf = nodes => { const s = new Set(nodes), nb = new Map(nodes.map(x => [x, []])); for (const [a, b] of W.links) if (s.has(a) && s.has(b)) { nb.get(a).push(b); nb.get(b).push(a); } const pid = new Map(); let n = 0; for (const x of nodes) { if (pid.has(x)) continue; const q = [x]; pid.set(x, n); while (q.length) { const a = q.pop(); for (const b of nb.get(a)) if (!pid.has(b)) { pid.set(b, n); q.push(b); } } n++; } return [pid, n]; };
      const parts = partsOf(own)[1];
      // 地方の中だけで分かれる時は、ほかの地方のエリア（2つまで）を通って別の塊へ行ける道を探し、その途中のエリアを「通り道」として薄く描き足す
      const gadj = new Map(); for (const [a, b] of W.links) for (const [x, y] of [[a, b], [b, a]]) { if (!gadj.has(x)) gadj.set(x, []); gadj.get(x).push(y); }
      const ghost = new Set();
      for (let round = 0; round < 8; round++) {
        const nodes = [...own, ...ghost], [pid, n] = partsOf(nodes); if (n <= 1) break;
        const inN = new Set(nodes); let path = null;
        for (const s of nodes) { for (const y of gadj.get(s) || []) { if (inN.has(y) || !known(y)) continue; for (const z of gadj.get(y) || []) { if (inN.has(z) && pid.get(z) !== pid.get(s)) { path = [y]; break; } if (!inN.has(z) && known(z) && z !== s) for (const v of gadj.get(z) || []) if (inN.has(v) && pid.get(v) !== pid.get(s)) { path = [y, z]; break; } if (path) break; } if (path) break; } if (path) break; }
        if (!path) break; for (const x of path) ghost.add(x);
      }
      const ids = [...own, ...ghost], set = new Set(ids);
      const ls = W.links.filter(([a, b]) => set.has(a) && set.has(b));
      const partsAll = partsOf(ids)[1];
      const out = new Map(); for (const [a, b] of W.links) for (const [x, y] of [[a, b], [b, a]]) if (ownSet.has(x) && !set.has(y) && known(y) && regOf(y) !== k) { if (!out.has(x)) out.set(x, new Set()); out.get(x).add(regOf(y)); }
      const nbr = new Map(ids.map(x => [x, []])); for (const [a, b] of ls) { nbr.get(a).push(b); nbr.get(b).push(a); }
      // 最初の位置：屋外・街は座標の塊ごとに。2つ目からの塊は、前の塊の右に並べる
      const P = new Map(); const byComp = new Map();
      for (const x of own) { const p = W.pos[x]; if (p) { if (!byComp.has(p[3])) byComp.set(p[3], []); byComp.get(p[3]).push(x); } }
      let right = null;
      for (const [, l] of [...byComp].sort((a, b) => b[1].length - a[1].length)) {
        const xs = l.map(x => W.pos[x][0]), zs = l.map(x => -W.pos[x][1]);
        const dx = right == null ? 0 : right + 1500 - Math.min(...xs), dy = right == null ? 0 : -Math.min(...zs);
        for (const x of l) P.set(x, [W.pos[x][0] + dx, -W.pos[x][1] + dy]);
        right = Math.max(...l.map(x => P.get(x)[0]));
      }
      // ダンジョンなど：置いた隣の近くへ（少しずつ角度を変えて）。どこにもつながらない塊は右に並べる
      let turn = 0;
      for (let guard = 0; P.size < ids.length && guard < 1000; guard++) {
        let moved = false;
        for (const x of ids) { if (P.has(x)) continue; const pl = nbr.get(x).filter(y => P.has(y)); if (!pl.length) continue; const cx = pl.reduce((a, y) => a + P.get(y)[0], 0) / pl.length, cy = pl.reduce((a, y) => a + P.get(y)[1], 0) / pl.length; const ang = (turn++ * 2.39996) % (Math.PI * 2); P.set(x, [cx + Math.cos(ang) * 900, cy + Math.sin(ang) * 900]); moved = true; }
        if (!moved) { const x = ids.find(y => !P.has(y)); P.set(x, [(right == null ? 0 : right + 1500), 0]); right = (right == null ? 0 : right) + 1500; }
      }
      // ばね：線は 1000 くらいの長さに、近すぎる物は離す。屋外・街は座標の位置に弱く引き戻す
      const home = new Map([...P].map(([x, p]) => [x, [...p]]));
      for (let it = 0; it < 300; it++) {
        const F = new Map(ids.map(x => [x, [0, 0]])); const t = 1 - it / 300;
        for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = P.get(ids[i]), b = P.get(ids[j]); let dx = a[0] - b[0], dy = a[1] - b[1]; let d = Math.hypot(dx, dy) || 1; if (d < 1100) { const f = (1100 - d) / d * 0.5; F.get(ids[i])[0] += dx * f; F.get(ids[i])[1] += dy * f; F.get(ids[j])[0] -= dx * f; F.get(ids[j])[1] -= dy * f; } }
        for (const [a0, b0] of ls) { const a = P.get(a0), b = P.get(b0); const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; const f = (d - 1000) / d * 0.15; F.get(a0)[0] += dx * f; F.get(a0)[1] += dy * f; F.get(b0)[0] -= dx * f; F.get(b0)[1] -= dy * f; }
        for (const x of ids) { if (W.pos[x] && home.has(x) && !ghost.has(x)) { const h0 = home.get(x), p = P.get(x); F.get(x)[0] += (h0[0] - p[0]) * 0.05; F.get(x)[1] += (h0[1] - p[1]) * 0.05; } const f = F.get(x), m = Math.hypot(f[0], f[1]), cap = 300 * t + 20; const s = m > cap ? cap / m : 1; P.get(x)[0] += f[0] * s; P.get(x)[1] += f[1] * s; }
      }
      const alone = (groups.get(k) || [, , []])[2].filter(x => !set.has(x));
      worldRegs.set(k, { nodes: ids.map(x => ({ id: x, x: P.get(x)[0], y: P.get(x)[1], map: zoneSet.has(x), t: W.types[x] || 'd', via: ghost.has(x) ? regOf(x) : null })), links: ls, out, parts, partsAll, via: [...ghost], guest, alone });
    }
  }
  const dropZ = new Map(), mobZ = new Map(), nmDrop = new Map();
  { const { items, mobsData, mobName, hasPage } = ctx;
    if (items && mobsData && mobsData.drops) for (const [id, l] of Object.entries(mobsData.drops)) {
      const it = items.get(+id); if (!it || !it.ja || it.ja === '.' || (hasPage && !hasPage(+id))) continue;
      for (const [m, z, , nm] of l) {
        const mn = mobName ? mobName(m) : m;
        if (!mobZ.has(z)) mobZ.set(z, new Set()); mobZ.get(z).add(mn);
        if (!dropZ.has(z)) dropZ.set(z, new Map()); const d = dropZ.get(z);
        if (!d.has(+id)) d.set(+id, { ja: it.ja, mobs: new Set(), nm: true }); const e = d.get(+id); e.mobs.add(mn); if (!nm) e.nm = false;
        if (nm) { const k = z + '|' + mn; if (!nmDrop.has(k)) nmDrop.set(k, new Map()); nmDrop.get(k).set(+id, it.ja); }
      }
    }
    // アタッチメントは品と付けた後で番号が2つあり、同じ名前が2行ずつ並んでいた（Ob の8品・2026-12-27）。1つにする
    if (items) for (const [x, y] of attachTwin(items)) { for (const d of dropZ.values()) if (d.has(x) && d.has(y)) { for (const m of d.get(y).mobs) d.get(x).mobs.add(m); d.delete(y); } for (const d of nmDrop.values()) if (d.has(x)) d.delete(y); }
  }
  // このエリアのNM（data/mobs.json の nms）と、エミネンス・レコードの「Subjugation: ◯◯」（roe）。名前は英語（2026-11-29 FF11の中を調べた＝名前の表はエリアごとに英語の1種類だけで、日本語版のゲームでも英語の表記）
  const NY = readNmYomi(ctx.ROOT);
  const nmZ = new Map(), roeZN = new Map(), wikiNm = new Set(), wikiKind = new Map();
  { const { mobsData, mobName } = ctx; const mn = n => (mobName ? mobName(n) : n);
    if (mobsData && mobsData.nms) for (const [z, l] of Object.entries(mobsData.nms)) nmZ.set(+z, [...new Set(l.map(mn))]);
    if (mobsData && mobsData.roe) for (const [no, n, zs, sp, xp, it, uc] of mobsData.roe) if (!ROE_GONE.has(n)) for (const z of zs) { const k = z + '|' + mn(n); if (!roeZN.has(k)) roeZN.set(k, []); roeZN.get(k).push({ no, sp, xp, it: it || [], uc: !!uc }); const l = nmZ.get(z) || []; if (!l.includes(mn(n))) { l.push(mn(n)); nmZ.set(z, l); } }
    // ウィキ（FFXIclopedia）から足したNM（src/wikiNms.mjs・12/10）。※印を付け、分かる分の落とす物を足す
    if (mobsData && mobsData.nmWiki) for (const [k, ids] of Object.entries(mobsData.nmWiki)) {
      const i = k.indexOf('|'), z = +k.slice(0, i), n = mn(k.slice(i + 1)), kk = z + '|' + n; wikiNm.add(kk); if ((mobsData.nmWikiKind || {})[k]) wikiKind.set(kk, mobsData.nmWikiKind[k]);
      for (const id of ids) { const it = ctx.items && ctx.items.get(id); if (!it || !it.ja || it.ja === '.' || (ctx.hasPage && !ctx.hasPage(id))) continue; if (!nmDrop.has(kk)) nmDrop.set(kk, new Map()); nmDrop.get(kk).set(id, it.ja); } }
    // 1体ずつ書いた出し方（src/nmhand.json）があるのに、元データにもウィキの一覧にも居ないNMを足す（メナスインスペクターの8体。2026-12-27）。つづりの記号の違いは同じ名前とみなす
    const nk = n => mn(n).toLowerCase().replace(/[^a-z0-9]/g, '');
    for (const x of JSON.parse(fs.readFileSync(path.join(ctx.ROOT, 'src', 'nmhand.json'), 'utf8'))) { const l = nmZ.get(x.z) || []; if (!l.some(n => nk(n) === nk(x.en))) { l.push(mn(x.en)); nmZ.set(x.z, l); } }
    // 一覧のページにはあるのに、元データにもウィキの一覧にも居ないNM（アドゥリンの新しいNM24体・アビセアの8体・ウォンテッドなど）。出し方は src/nmuse.mjs の nmHow（2026-12-31）
    const RJ = f => JSON.parse(fs.readFileSync(path.join(ctx.ROOT, 'src', f), 'utf8')), zIds = n => zones.filter(z => (Z.get(z) || {}).ja === n), LST = [...orvailNms.map(r => [r[0], r[1], []]), ...RJ('abyssea_nm.json').map(x => [x.z, x.en, x.loot]), ...RJ('wanted.json').map(r => [zIds(r.zone)[0], r.en, []]), ...(G => G.l.map(r => [zIds(G.GR[r.g][0])[0], r.en, r.loot]))(RJ('geas.json'))];
    for (const [z, en, loot] of LST) { if (!z || /\(/.test(en)) continue; const l = nmZ.get(z) || []; if (l.some(n => nk(n) === nk(en))) continue; const n = mn(en); l.push(n); nmZ.set(z, l); for (const id of loot) { const it = ctx.items && ctx.items.get(id); if (!it || !it.ja || (ctx.hasPage && !ctx.hasPage(id))) continue; const k = z + '|' + n; if (!nmDrop.has(k)) nmDrop.set(k, new Map()); nmDrop.get(k).set(id, it.ja); } console.log('地図に足したNM', z, n); } }
  // NMの中身（data/mobs.json の nmInfo＝LandSandBoat の data/zones/*/mobs.yaml。src/fetch_mobs.mjs・12/15）：レベル・系統・ジョブ・湧き方・感知・効かない弱体・技・魔法・称号
  const nmInfoZN = new Map();
  // 元データの湧き直しの時間が、バージョンアップの前の値（か、中身が違う）NMの直し（用語辞典 2550・2549・18179・30977・19659 の各記事で確かめた・12/26）
  const NM_SP = { '65|Gulool Ja Ja': '倒されて60〜90分ほどで湧き直す（2014年3月に短くなった）', '62|Gurfurlur the Menacing': '倒されて60〜90分で湧き直す（2014年3月に短くなった）', '54|Medusa': '倒されて約1時間で湧き直す（2014年3月に、約3日から短くなった）', '197|Aqrabuamelu': '倒されて約30分で湧き直す',
    // 元データの値と違った物だけ。値は用語辞典の各NMの記事（12/26 確かめ直し。BG-Wiki は照合だけ）。間隔の書いていない物は「時間で」とだけ書く
    '151|Saa Doyi the Fervid': '倒されて約30分で湧き直す', '151|Yagudo Templar': '倒されて約20分で湧き直す', '198|Lesath': '倒されて約2時間で湧き直す', '24|Flockbock': '倒されて約2時間で湧き直す', '204|Sluagh': '倒されて約1時間で湧き直す', '2|Tempest Tigon': '倒されて90分〜2時間で湧き直す', '7|Sekhmet': '倒されて90分〜2時間で湧き直す', '104|Fraelissa': '倒されて約50分で湧き直す', '143|NoMho Crimsonarmor': '倒されて1〜2時間で湧き直す（2013年11月に短くなった。古い資料では21〜24時間）', '62|Farlarder the Shrewd': '倒されると時間で湧き直す', '62|Mythril Mouth Monamaq': '倒されると時間で湧き直す', '65|Darting Kachaal Ja': '倒されると時間で湧き直す', '65|Dragonscaled Bugaal Ja': '倒されて1〜3日で湧き直す', '65|Hundredfaced Hapool Ja': '倒されると時間で湧き直す', '54|Merrow No5': '倒されて約2日で湧き直す', '51|Hydra': '倒されて2〜3日で湧き直す', '61|Cerberus': '倒されて2〜3日で湧き直す',
    // FFXIclopedia と BG Wiki の両方が元データと違う物と、湧き方が空だった物（2026-12-31・両方の記事を読んだ）
    '113|Zmey Gorynych': '倒されて2時間〜2時間半ほどで湧き直す', '173|Jammer Leech': '倒されて約20分で湧き直す', '194|Legalox Heftyhind': '倒されて約10分で湧き直す', '118|Backoo': '昼の間だけ、時間で湧く（1時間ほど。夜になると消える。E-9）', '149|Dirtyhanded Gochakzuk': '倒されて約5分で湧き直す（H-8）',
    // 期間限定イベントのNM（公式の告知と用語辞典39989・2026-12-31）。いつでも湧くように読めたので直した
    '130|Kirin': '期間限定イベント「ヴァナ・ディールの異変を再調査せよ」の間だけ出る（倒されて約45分で湧き直す）', '153|Fafnir': '期間限定イベント「ヴァナ・ディールの異変を再調査せよ」の間だけ出る（倒されて約45分で湧き直す）', '72|Alexander': '期間限定イベント「ヴァナ・ディールの異変を再調査せよ」の間だけ出る（倒されて約45分で湧き直す）' };
  // アビセアン（VNM。過去の世界と現代の世界）：元データの湧き直しの時間だけだと、待てば湧くように読めるので外し、src/pastnm.json の出し方（ジェイド）を出す（2026-12-27）
  const VNM = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'pastnm.json'), 'utf8')).filter(x => x.v).flatMap(x => x.en.map(n => x.z + '|' + n)));
  const NM_FIX = (k, v) => { if (VNM.has(k)) return { ...v, re: 0 }; const s = NM_SP[k] || (/\|Sandworm$/.test(k) ? '過去の世界の7つのエリアのどれか1つに湧く。間隔は資料によって20〜72時間と分かれる' : /\|Yilbegan$/.test(k) ? '黒色のジェイドを持って、アビセアンに話しかけると出る（ジェイドは無くなる）' : ''); return s ? { ...v, re: 0, spj: s, ...(/\|Sandworm$/.test(k) ? { how: undefined } : {}) } : v; };
  { const { mobsData, mobName } = ctx; const mn = n => (mobName ? mobName(n) : n);
    if (mobsData && mobsData.nmInfo) for (const [k, v] of Object.entries(mobsData.nmInfo)) { const i = k.indexOf('|'), kk = +k.slice(0, i) + '|' + mn(k.slice(i + 1)); if (!nmInfoZN.has(kk)) nmInfoZN.set(kk, NM_FIX(k, v)); } }
  const zoneMob = zoneMobs(ctx.mobsData, ctx.mobName), famKey = famKeys(lsb, ctx.mobsData);
  const nmInfoHtml = (() => {
    if (!nmInfoZN.size) return () => '';
    const pk = n => String(ctx.mobName ? ctx.mobName(n) : n).toLowerCase().replace(/[^a-z0-9]/g, ''), POP = nmHow({ ROOT: ctx.ROOT, zones: [...readLua(path.join(DATA, 'zones.lua')).values()], items: ctx.items, keyItems: readLua(path.join(DATA, 'key_items.lua')), key: pk, esc, BASE });
    const FJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'mob_families.json'), 'utf8'));
    
    const FEW = { grimoire: 'トーム', shadow_lord: '闇の王' }; // 系統のページは作らないが、日本語の名前がある物
    const famJa = k => FJ.fam[k] || FEW[k] || enName(k);
    const famPage = famKeys(lsb, ctx.mobsData); // ページのある系統だけリンク（src/family.mjs の mob/◯◯.html）
    const JOB = { war: '戦士', mnk: 'モンク', whm: '白魔道士', blm: '黒魔道士', rdm: '赤魔道士', thf: 'シーフ', pld: 'ナイト', drk: '暗黒騎士', bst: '獣使い', brd: '吟遊詩人', rng: '狩人', sam: '侍', nin: '忍者', drg: '竜騎士', smn: '召喚士', blu: '青魔道士', cor: 'コルセア', pup: 'からくり士', dnc: '踊り子', sch: '学者', geo: '風水士', run: '魔導剣士' };
    const IM = { light_sleep: '睡眠', dark_sleep: '睡眠', gravity: '重力', bind: 'バインド', silence: '静寂', paralyze: '麻痺', blind: '暗闇', slow: 'スロウ', poison: '毒', stun: 'スタン', elegy: 'エレジー', requiem: 'レクイエム', petrify: '石化', terror: 'テラー', plague: '悪疫' };
    const lua = f => fs.existsSync(path.join(DATA, f)) ? readLua(path.join(DATA, f)) : new Map();
    const MAB = lua('monster_abilities.lua'), SP = lua('spells.lua'), TI = lua('titles.lua');
    const tk = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const titleBy = new Map(); for (const t of TI.values()) if (t.en && t.ja && !titleBy.has(tk(t.en))) titleBy.set(tk(t.en), t);
    const dur = s => s >= 86400 && s % 3600 === 0 ? `${+(s / 86400).toFixed(1)}日` : s >= 3600 ? `${+(s / 3600).toFixed(1)}時間` : `${Math.round(s / 60)}分`;
    const list = (ids, f, max) => { const l = [...new Set(ids.map(f).filter(Boolean))]; return l.slice(0, max).join('・') + (l.length > max ? ` ほか${l.length - max}` : ''); };
    // 1体ずつ書いた出し方・コンテンツの出し方は、「条件で出る」としか分からない物と、湧き方が何も分からない物（中身の表に居ない・湧き方の欄が無い・抽選とだけあって相手の敵が分からない）に使う（後の方は2026-12-27から）
    return k => {
      const v = nmInfoZN.get(k), P = POP.get(k.slice(0, k.indexOf('|') + 1) + pk(k.slice(k.indexOf('|') + 1))) || ((!v || v.how === 'scr' || (v.how === 'lot' && !v.ch && !(v.ph || []).length) || v.wsp === 'force' || !(v.how || v.spj || v.re || v.wsp)) && (POP.get('*|' + pk(k.slice(k.indexOf('|') + 1))) || POP.get('c|' + k.slice(0, k.indexOf('|') + 1) + pk(k.slice(k.indexOf('|') + 1))))) || ''; if (!v) return P ? `<div class="nmi"><span>出し方：${P}</span></div>` : '';
      const a = [];
      if (v.lv) a.push(`Lv${v.lv[0]}${v.lv[1] !== v.lv[0] ? `〜${v.lv[1]}` : ''}${v.lvw ? `（別の資料ではLv${v.lvw[0]}${v.lvw[1] !== v.lvw[0] ? `〜${v.lvw[1]}` : ''}）` : ''}`);
      if (v.fam) a.push(famPage.has(v.fam) ? `<a href="${BASE}mob/${v.fam}.html">${esc(famJa(v.fam))}</a>` : esc(famJa(v.fam)));
      if (v.job) { const j = v.job.map(x => JOB[x]).filter(Boolean); if (j.length) a.push(esc(j[0] + (j[1] && j[1] !== j[0] ? `／${j[1]}` : ''))); }
      const ph = [...new Set((v.ph || []).map(n => (ctx.mobName ? ctx.mobName(n) : n)))];   // 元データの印（past・ジョブ・略号）を外した名前で出す（12/26）
      if (v.how === 'lot' && !v.ch) { if (ph && ph.length) a.push(esc(`${ph.slice(0, 3).join('・')}${ph.length > 3 ? ` ほか${ph.length - 3}` : ''}（PH）が湧く時に抽選で出る`)); }   // 確率の無い物（133体・2026-12-23）は、数字を出さない
       else if (v.how === 'lot') a.push(esc(`${ph && ph.length ? `${ph.slice(0, 3).join('・')}${ph.length > 3 ? ` ほか${ph.length - 3}` : ''}（PH）が湧く時に` : '湧く時に'}${v.ch}%で出る${v.cd ? `・出たら${dur(v.cd)}は出ない` : ''}`));
      else if (v.how === 'scr') P || a.push('条件で出る（トリガー・時間・クエストなど）');
      else if (v.how === 'wea') a.push('天候で出る');
      else if (v.how === 'night') a.push('夜に出る');
      else if (v.spj) a.push(esc(v.spj));
      else if (v.re) a.push(esc(`倒されて約${dur(v.re)}で湧き直す`));
      // 外のウィキのNM（※）の湧き方（tools/nms/spawn.mjs・12/15）
      else if (v.wsp === 'lot') a.push('PH（置き換わる元の敵）が湧く時に抽選で出る');
      else if (v.wsp === 'time') a.push(esc(v.wrt ? `時間で湧く（倒されて約${dur(v.wrt[0])}${v.wrt[1] !== v.wrt[0] ? `〜${dur(v.wrt[1])}` : ''}）` : '時間で湧く'));
      else if (v.wsp === 'force') P || a.push('トリガーで出る（???に品を渡す・クエスト中など）');
      const act = [v.ag ? 'アクティブ' : '', v.lk ? 'リンク' : '', v.td ? 'スニーク・インビジを見破る' : ''].filter(Boolean);
      if (act.length) a.push(act.join('・'));
      const b = P ? [`出し方：${P}`] : [];
      if (v.im) b.push(`効かない弱体：${esc([...new Set(v.im.map(x => IM[x] || x))].join('・'))}`);
      if (v.sk) { const s = list(v.sk, id => { const t = MAB.get(id); return t && t.ja ? `<a href="${BASE}monster-abilities.html#n-${encodeURIComponent(t.ja)}">${esc(t.ja)}</a>` : ''; }, 8); if (s) b.push(`技：${s}`); }
      if (v.sp) { const s = list(v.sp, id => { const t = SP.get(id); return t && t.ja ? esc(t.ja) : ''; }, 10); if (s) b.push(`魔法：${s}`); }
      if (v.ti) { const t = titleBy.get(tk(v.ti)); if (t) b.push(`倒すともらえる称号：<a href="${BASE}titles.html#r-${t.id}">${esc(t.ja)}</a>`); }
      return a.length || b.length ? `<div class="nmi">${a.length ? `<span>${a.join(' ／ ')}</span>` : ''}${b.map(x => `<span>${x}</span>`).join('')}</div>` : '';
    };
  })();
  const fishZ = new Map();
  const fishW = new Set(); // 外のウィキから取った魚（※を付ける）
  { const { items, hasPage } = ctx; if (items && lsb && lsb.fish) for (const f of [...lsb.fish, ...(ctx.fishHand || [])]) for (const [z] of f.where || []) { if (!z) continue; if (f.wiki) fishW.add(f.id); const it = items.get(f.id); if (!it || !it.ja || it.ja === '.' || (hasPage && !hasPage(f.id))) continue; if (!fishZ.has(z)) fishZ.set(z, new Map()); fishZ.get(z).set(f.id, it.ja); } }
  // このエリアで受けるクエスト（data/quests.json の受ける場所＝英語のエリア名で突き合わせ）。クエストの一覧の、そのエリアの帯へリンク
  const zkey = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const questZ = new Map();
  // ほかのエリアで受けて、ここに来るクエスト（src/quest_steps.json の逆引き・2026-12-25）→ エリア番号 → [区分のkey, 英語名, 日本語名]
  let questV = null; const questVisit = z => { if (questV) return questV.get(z) || []; questV = new Map();
    const sF = path.join(DATA, '..', 'src', 'quest_steps.json'); if (fs.existsSync(sF)) { const ST = JSON.parse(fs.readFileSync(sF, 'utf8')); for (const [k, l] of questZ) for (const q of l) { const t = ST[q.key + ':' + q.en]; if (!t || !q.ja) continue; for (const id of new Set(t.s.filter(x => x[1] && x[4] !== 'm').map(x => +x[1]))) if (zkey(zen(id)) !== k) { if (!questV.has(id)) questV.set(id, []); if (!questV.get(id).some(y => y[0] === q.key && y[1] === q.en)) questV.get(id).push([q.key, q.en, q.ja]); } } }
    return questV.get(z) || []; };
  // このエリアで進むミッション（src/mission_steps.json の行く所の逆引き。通るだけの手は除く・2026-12-25）→ エリア番号 → [[組のkey, 組の名, [[番号, 名], …]], …]
  const missZ = new Map();
  { const sF = path.join(DATA, '..', 'src', 'mission_steps.json'), qF = path.join(DATA, 'quests.json'); if (fs.existsSync(sF) && fs.existsSync(qF)) { const ST = JSON.parse(fs.readFileSync(sF, 'utf8')); for (const g of fixQuests(JSON.parse(fs.readFileSync(qF, 'utf8'))).missions || []) for (const m of g.list || []) { const t = ST[g.key + ':' + m.no]; if (!t || !m.ja) continue; for (const id of new Set(t.s.filter(x => x[1] && x[4] !== 'm').map(x => +x[1]))) { if (!missZ.has(id)) missZ.set(id, []); const l = missZ.get(id); let e = l.find(x => x[0] === g.key); if (!e) l.push(e = [g.key, g.ja, []]); e[2].push([m.no, m.ja]); } } } }
  { const qF = path.join(DATA, 'quests.json'); if (fs.existsSync(qF)) { const Q = fixQuests(JSON.parse(fs.readFileSync(qF, 'utf8')));
    // 外のウィキから足したクエスト（src/quests_wiki.json）も入れる（2026-12-26。前は元データの約530件だけで、約590件が地図に出ていなかった）。同じ名前は元データを優先（quests.mjs と同じ決まり）
    const wF = path.join(DATA, '..', 'src', 'quests_wiki.json'), qk = s => (s || '').replace(/\s*\((Quest|Jeuno|Abyssea)\)$/, '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const WA = fs.existsSync(wF) ? fixQuests({ quests: JSON.parse(fs.readFileSync(wF, 'utf8')).areas }).quests : [], seenQ = new Set((Q.quests || []).flatMap(a => a.list.map(q => qk(q.en)))), areaJa = new Map((Q.quests || []).map(a => [a.key, a.ja]));
    for (const a of [...(Q.quests || []).map(a => ({ ...a, list: a.list.filter(q => q.en !== 'Weight of Your Limits') })), ...WA.map(a => ({ ...a, ja: areaJa.get(a.key) || a.ja, list: a.list.filter(q => !seenQ.has(qk(q.en))) }))]) for (const q of a.list || []) { const k = zkey(q.zone); if (!k) continue; if (!questZ.has(k)) questZ.set(k, []); questZ.get(k).push({ en: q.en, ja: q.ja || q.en, key: a.key, area: a.ja, rep: q.rep }); } } }
  // お店で買える物（data/shops.json・src/fetch_shops.mjs ＋ LSB に無い分は外のウィキ＝src/wikiacq.mjs）。エリア番号ごとに店（NPC）を並べる
  const shopZ = new Map();
  // ギルドの店の品を買えるギルドの位（src/fetch_shops.mjs の RANKS の順）
  const CRAFT_RANK_JA = ['素人', '見習', '徒弟', '下級職人', '名取', '目録', '印可', '高弟', '皆伝', '師範'];
  { const { items, hasPage } = ctx; if (items) for (const s of mergedShops(DATA, items).shops) {
    const l = s.items.map(([id, p, r, w, lb]) => { const it = items.get(id); return it && it.ja && it.ja !== '.' && (!hasPage || hasPage(id)) ? [id, it.ja, p, r, w, lb] : null; }).filter(Boolean);
    // ウィキにだけある店は、品が分からなくても店として出す（項目を全部載せる）
    if (!l.length && !(s.wiki && !s.items.length)) continue; if (!shopZ.has(s.z)) shopZ.set(s.z, []); shopZ.get(s.z).push({ npc: s.npc, nation: s.nation, guild: !!s.guild, note: wikiShopNote(s), wiki: !!s.wiki, pos: s.pos || '', l });
  } }
  // HELM（収穫・発掘・伐採・採掘）で取れる物（data/helm.json・src/fetch_helm.mjs ＋ LSB に無い分は外のウィキ＝src/wikiacq.mjs）。エリア番号 → [{ type, l }]
  const HELM_JA = { HARVESTING: '収穫', EXCAVATION: '発掘', LOGGING: '伐採', MINING: '採掘', CLAMMING: '潮干狩り' };
  const helmZ = new Map();
  { const { items, hasPage } = ctx; if (items) for (const x of mergedHelm(DATA, items).helm) {
    const wi = new Set(x.wikiItems || []);
    const l = x.items.map(id => { const it = items.get(id); return it && it.ja && it.ja !== '.' && (!hasPage || hasPage(id)) ? [id, it.ja, wi.has(id)] : null; }).filter(Boolean);
    if (!l.length && !x.wiki) continue; if (!helmZ.has(x.z)) helmZ.set(x.z, []); helmZ.get(x.z).push({ type: x.type, l, wiki: !!x.wiki });
  } }
  // 天候の出やすさ（data/weather.json・src/fetch_weather.mjs）。エリア番号 → [[天候番号, %], ...]（多い順）
  const WEATHER_JA = ['快晴', '晴れ', '曇り', '霧', '熱波', '灼熱波', '雨', 'スコール', '砂塵', '砂嵐', '風', '暴風', '雪', '吹雪', '雷', '雷雨', 'オーロラ', '神光', '妖霧', '暗闇'];
  const WEATHER_EL = ['', '', '', '', '火', '火', '水', '水', '土', '土', '風', '風', '氷', '氷', '雷', '雷', '光', '光', '闇', '闇'];
  const weatherZ = new Map();
  let weatherWhen = { whenPools: [], whenOf: {} };   // 属性の天候の、月（12）・時刻の帯（4）ごとの割合。控え（weather_frozen.json）に無い時は出さない
  { const wF = path.join(DATA, 'weather.json'); if (fs.existsSync(wF)) { const wj = JSON.parse(fs.readFileSync(wF, 'utf8')); if (Array.isArray(wj.whenPools) && wj.whenOf) weatherWhen = wj; } }
  { const wF = path.join(DATA, 'weather.json'); if (fs.existsSync(wF)) for (const [z, o] of Object.entries(JSON.parse(fs.readFileSync(wF, 'utf8')).zones || {})) {
    const l = Object.entries(o).map(([w, p]) => [Number(w), p]).filter(([w, p]) => WEATHER_JA[w] && p >= 0.5).sort((a, b) => b[1] - a[1]);
    if (l.length && !(l.length === 1 && l[0][0] === 0)) weatherZ.set(Number(z), l);
  } }
  const wName = w => `${WEATHER_JA[w]}${WEATHER_EL[w] ? `（${WEATHER_EL[w]}）` : ''}`;
  // 出やすい月・時刻を1行にする。差が小さい時（月：12ポイント未満か1.4倍未満／時刻：8ポイント未満か1.3倍未満）は「差は小さい」と書く
  const BAND_JA = ['0〜6時', '6〜12時', '12〜18時', '18〜24時'];
  const runs = (on, n, fmt) => { // 輪になった並び（12月の次は1月）で、続く所を「a〜b」にまとめる
    if (on.every(Boolean)) return ''; const out = []; let st = on.findIndex((v, i) => v && !on[(i + n - 1) % n]);
    if (st < 0) return ''; for (let k = 0, i = st; k < n; k++, i = (i + 1) % n) { if (on[i] && !on[(i + n - 1) % n]) out.push([i, i]); if (on[i]) out[out.length - 1][1] = i; }
    return out.sort((a, b) => a[0] - b[0]).map(([a, b]) => fmt(a, b)).join('・');
  };
  const span = l => { const lo = Math.min(...l), hi = Math.max(...l); return lo === hi ? `約${lo}%` : `約${lo}〜${hi}%`; };
  const whenLines = (z, wz) => {
    const p = weatherWhen.whenPools[weatherWhen.whenOf[z]]; if (!p) return '';
    const li = [];
    for (const [el, a] of Object.entries(p)) {
      const ws = wz.filter(([w]) => w >= 4 && (w - 4) >> 1 === Number(el)).map(([w]) => WEATHER_JA[w]); if (!ws.length) continue;
      const m = a.slice(0, 12), h = a.slice(12), mx = Math.max(...m), mn = Math.min(...m), hx = Math.max(...h), hn = Math.min(...h), parts = [];
      if (mx - mn >= 12 && mx >= mn * 1.4) {
        const q = (mx - mn) / 4, hiOn = m.map(v => v >= mx - q), loOn = m.map(v => v <= mn + q), mf = (a, b) => a === b ? `${a + 1}月` : `${a + 1}〜${b + 1}月`;
        parts.push(`出やすい月は${runs(hiOn, 12, mf)}（${span(m.filter((v, i) => hiOn[i]))}）、出にくい月は${runs(loOn, 12, mf)}（${span(m.filter((v, i) => loOn[i]))}）`);
      } else parts.push(`月による差は小さい（${span(m)}）`);
      if (hx - hn >= 8 && hx >= hn * 1.3) parts.push(`時刻は${BAND_JA[h.indexOf(hx)]}に多く（約${hx}%）、${BAND_JA[h.indexOf(hn)]}に少ない（約${hn}%）`);
      else parts.push('時刻による差は小さい');
      li.push(`<li><b>${esc(ws.join('・'))}（${WEATHER_EL[4 + el * 2]}）</b>：${esc(parts.join('。'))}</li>`);
    }
    return li.length ? `<h4>属性の天候が出やすい月と時刻</h4><ul>${li.join('')}</ul><p class="note">月はヴァナ・ディールの月（天晶暦）、時刻はヴァナ・ディール時間です。％は、その月・その時間帯のうち、その属性の天候が出ている時間の割合の目安です。今の月と時刻は<a href="${BASE}time.html">ヴァナ・ディールの曜日と時間・月齢</a>で見られます。</p>` : '';
  };
  const dig = loadDig(ROOT); // チョコボの穴掘りで掘れる物（src/digging.json）
  const warps = loadWarps(ROOT); // ホームポイントとサバイバルガイドの場所（src/warps.json）
  const regimes = loadRegimes(ROOT); // 自主訓練（src/regimes.mjs）
  const chests = loadChest(DATA), chestKi = readLua(path.join(DATA, 'key_items.lua')), chestCtx = { esc, BASE, mobsData: ctx.mobsData || {}, mobName: ctx.mobName, kiJa: id => (chestKi.get(id) || {}).ja || '', // 宝箱（src/chest.mjs）
    ilink: id => { const it = ctx.items && ctx.items.get(id); return it && it.ja && it.ja !== '.' ? (!ctx.hasPage || ctx.hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja)) : ''; } };
  const aboutOf = z => {
    const k = regOf(z), g = groups.get(k); let h = '';
    // 隣：出入り口のある隣を全部（ダンジョン・地図の無いエリアも）。地図のある所はリンク、無い所は名前だけ
    const nb = [...(nbOf.get(z) || [])].filter(x => zoneSet.has(x) || ((Z.get(x) || {}).ja && (Z.get(x) || {}).ja !== 'unknown')).sort((a, b) => zname(a).localeCompare(zname(b), 'ja'));
    h += `<h2>このエリアについて</h2><p>${esc(zname(z))}${zen(z) ? `（${esc(zen(z))}）` : ''}は、${g && g[1] === 'そのほか' ? 'どの地方にも入らない' : g ? `<a href="${BASE}maps/index.html#mg-${k}">${g[1]}</a>（${g[0]}）` : 'そのほか'}${g && g[1] === 'そのほか' ? '' : 'の'}エリアです。`
      + `${nb.length ? `出入り口でつながる隣のエリアは${nb.length}か所です。` : ''}${(mobZ.get(z) || new Set()).size ? `アイテムを落とすモンスターが${mobZ.get(z).size}種類います。` : ''}${(questZ.get(zkey(zen(z))) || []).length ? `このエリアで受けるクエストは${questZ.get(zkey(zen(z))).length}件です。` : ''}${(shopZ.get(z) || []).length ? `買い物ができるお店は${shopZ.get(z).length}店です。` : ''}${(helmZ.get(z) || []).length ? `${helmZ.get(z).map(x => HELM_JA[x.type]).join('・')}ができます。` : ''}${(() => { const e = (weatherZ.get(z) || []).filter(([w, p]) => WEATHER_EL[w] && p >= 5); return e.length ? `属性の天候は${e.slice(0, 3).map(([w]) => wName(w)).join('・')}がよく出ます。` : ''; })()}</p>`;
    if (nb.length) h += `<h3>隣のエリア <span class="cnt">${nb.length}件</span></h3><ul class="chips">${nb.map(x => `<li>${zoneSet.has(x) ? `<a href="${BASE}maps/${x}.html">${esc(zname(x))}</a>` : `<span>${esc(zname(x))}</span>`}</li>`).join('')}</ul>${k && worldRegs.has(k) ? `<p class="note"><a href="${BASE}maps/world.html#w-${k}">${esc((groups.get(k) || [, k])[1])}の${WORLD}</a>で、まわりのエリアとのつながりを見られます。</p>` : ''}`;
    // 禁断の口・条件つきで行ける所（src/zoneway.json）
    { const ws = ZWAY.flatMap(([a, b, na, nb2]) => a === z ? [[b, na]] : b === z ? [[a, nb2]] : []);
      if (ws.length) h += `<h3>禁断の口・条件つきで行ける所 <span class="cnt">${ws.length}件</span></h3><ul class="zway">${ws.map(([x, n]) => `<li>${zoneSet.has(x) ? `<a href="${BASE}maps/${x}.html">${esc(zname(x))}</a>` : esc(zname(x))}${n ? `：${esc(n)}` : ''}</li>`).join('')}</ul>`; }
    h += warpsOfZone(warps, z, BASE);
    // このエリアでできること（data/zones.lua の can_◯◯。エリアの一覧 zones.html と同じ元）
    { const zi = Z.get(z) || {};
      const can = [['マウントに乗る', zi.can_mount], ['ペット（召喚獣・呼び出し）を出す', zi.can_pet], ['ネクサスケープを使う', zi.can_nexus], ['ほかのエリアの人をパーティに誘う', zi.can_invite_cross_zone]];
      const more = [zi.can_auction && '競売所', zi.can_deliver && '配達'].filter(Boolean);
      const yes = can.filter(([, b]) => b).map(([t]) => t), no = can.filter(([, b]) => !b).map(([t]) => t);
      h += `<h3>このエリアでできること <span class="cnt">${yes.length + more.length}件</span></h3><p>${esc(zname(z))}では、${yes.length ? `${yes.join('・')}ことができます。` : 'マウント・ペット・ネクサスケープ・ほかのエリアの人の誘いは、どれも使えません。'}${yes.length && no.length ? `${no.join('・')}ことはできません。` : ''}${more.length ? `${more.join('・')}が使えます。` : ''}</p>`
        + `<ul class="chips">${can.map(([t, b]) => `<li>${b ? '○' : '×'} ${t}</li>`).join('')}${more.map(t => `<li>○ ${t}</li>`).join('')}</ul><p class="note">ゲームのデータにあるエリアごとの設定から作っています。ほかのエリアと見比べるなら <a href="${BASE}zones.html">エリアの一覧</a>。</p>`; }
    h += zoneMobsHtml(zoneMob.get(z), famKey, { esc, BASE });
    h += chestOfZone(chests, z, chestCtx);
    h += regimesOfZone(regimes, z, { esc, BASE });
    const d = [...(dropZ.get(z) || new Map())].sort((a, b) => (a[1].nm - b[1].nm) || (b[1].mobs.size - a[1].mobs.size) || a[0] - b[0]);
    if (d.length) h += `<h3>このエリアで落とすアイテム <span class="cnt">${d.length}件</span></h3>${d.length > 40 ? `<p class="note">落とすモンスターの多い順です。</p>` : ''}${more20(d.map(([id, e]) => `<li><a href="${BASE}item/${id}.html">${esc(e.ja)}</a> <small>${[...e.mobs].slice(0, 3).map(esc).join('・')}${e.mobs.size > 3 ? ` ほか${e.mobs.size - 3}` : ''}${e.nm ? '（NM）' : ''}</small></li>`), 40, '件', 'acq drops')}`;
    const nms = [...(nmZ.get(z) || [])].sort((a, b) => (roeZN.has(z + '|' + b) - roeZN.has(z + '|' + a)) || a.localeCompare(b));
    if (nms.length) h += `<h3 id="nms">このエリアのNM <span class="cnt">${nms.length}件</span></h3><p class="note">名前はゲームの中と同じ英語の表記です。${nms.some(n => NY[n]) ? '下のカタカナは読み方の目安で、<a href="https://wiki.ffo.jp/" rel="noopener" target="_blank">FF11用語辞典</a>の記事名の読みから付けています（ゲームの中には出ません。「？」は辞典でも確かでない読み）。' : ''}「エミネンス」は、エミネンス・レコードにそのNMを倒す記録（Subjugation）がある物（「ユニティ」はユニティの記録）。${nms.some(n => wikiNm.has(z + '|' + n)) ? '※印は、元データに無いので外のウィキ <a href="https://ffxiclopedia.fandom.com/wiki/Category:Notorious_Monsters" rel="noopener" target="_blank">FFXIclopedia</a>（CC BY-SA 3.0）から足したNMです（落とす物は分かる分だけ）。' : ''}${nms.some(n => wikiKind.has(z + '|' + n)) ? '「デュナミス」「カンパニエ」「ビシージ」「クエスト」などの札は、そのコンテンツの中や条件を満たした時に出るNM（いつもエリアにいるわけではない物）です。' : ''}</p>`
      + `<div class="tbl simple nml"><div class="r h"><div class="c-n">NM</div><div class="c-fx">落とす物・エミネンスの報酬</div></div>${nms.map(n => { const r = roeZN.get(z + '|' + n), d = [...(nmDrop.get(z + '|' + n) || new Map())];
        const rw = r ? r.map(x => `エミネンス${x.uc ? '（ユニティ）' : ''}：${[x.sp ? `スパーク${x.sp}` : '', x.xp ? `経験値${x.xp}` : '', ...x.it.map(id => { const it = ctx.items && ctx.items.get(id); return it && it.ja ? it.ja : ''; })].filter(Boolean).join('・')}`).join('／') : '';
        return `<div class="r" data-id="nm-${esc(nmSlug(n))}"><div class="c-n"><b>${esc(n)}</b>${wikiNm.has(z + '|' + n) ? ' <small title="外のウィキ（FFXIclopedia）から">※</small>' : ''}${wikiKind.has(z + '|' + n) ? ` <span class="tag nk">${esc(wikiKind.get(z + '|' + n))}</span>` : ''}${r ? ` <span class="tag roe">エミネンス${r.every(x => x.uc) ? '（ユニティ）' : ''}</span>` : ''}${NY[n] ? `<small class="yomi">${esc(NY[n])}</small>` : ''}${nmInfoHtml(z + '|' + n)}</div><div class="c-fx">${d.slice(0, 8).map(([id, ja]) => `<a href="${BASE}item/${id}.html">${esc(ja)}</a>`).join('・')}${d.length > 8 ? ` <details class="dmore"><summary>ほか${d.length - 8}件</summary> ${d.slice(8).map(([id, ja]) => `<a href="${BASE}item/${id}.html">${esc(ja)}</a>`).join('・')}</details>` : ''}${rw ? `${d.length ? '<br>' : ''}<small>${esc(rw)}</small>` : ''}${!d.length && !rw ? '—' : ''}</div></div>`; }).join('')}</div>`;
    const fi = [...(fishZ.get(z) || new Map())].sort((a, b) => a[0] - b[0]);
    if (fi.length) h += `<h3>釣れる物 <span class="cnt">${fi.length}件</span></h3><ul class="chips">${fi.map(([id, ja]) => `<li><a href="${BASE}item/${id}.html">${esc(ja)}</a>${fishW.has(id) ? '※' : ''}</li>`).join('')}</ul>${fi.some(([id]) => fishW.has(id)) ? '<p class="note">※は外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）の釣りの欄から。</p>' : ''}`;
    const sh = shopZ.get(z) || [];
    // 同じ店に同じ名前の別の品が並ぶ時（チョコボの卵：温かさの違う3種）は、説明文の最後の1文を添えて見分ける（2026-12-27）
    const sameJa = (l, id, ja) => { if (l.filter(y => y[1] === ja).length < 2) return ''; itemDesc = itemDesc || readLua(path.join(DATA, 'item_descriptions.lua')); const d = String((itemDesc.get(id) || {}).ja || '').split('\n').pop().replace(/。$/, ''); return d ? `（${esc(d)}）` : ''; };
    if (sh.length) { const n = sh.reduce((s, x) => s + x.l.length, 0); h += `<h3>お店で買える物 <span class="cnt">${sh.length}店${n ? `・${n}件` : sh.some(x => /品は未確認/.test(x.note || '')) ? '（品は未確認）' : ''}</span></h3>${sh.some(x => x.nation) ? `<p class="note">国の店の「◯位まで」は、国の順位（コンクェスト）がその順位以内の時だけ買える物です。</p>` : ''}${sh.map(x => `<h4>${esc(x.npc)}${x.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : ''}${x.pos ? ` <small>(${esc(x.pos)})</small>` : ''}${x.nation ? ' <small>国の店</small>' : ''}${x.note ? ` <small>${esc(x.note)}</small>` : ''}</h4>${x.l.length ? `<ul class="chips">${x.l.map(([id, ja, p, r, w, lb]) => `<li><a href="${BASE}item/${id}.html">${esc(ja)}</a>${sameJa(x.l, id, ja)}${w && !x.wiki ? '<sup class="nl">※</sup>' : ''} <small>${p ? `${p.toLocaleString()}ギル` : esc(lb || '値段は未確認')}${x.nation && r && r < 3 ? `・${r}位まで` : ''}${x.guild && r && CRAFT_RANK_JA[r] ? `・${CRAFT_RANK_JA[r]}から` : ''}</small></li>`).join('')}</ul>` : ''}`).join('')}${sh.some(x => x.wiki || x.l.some(y => y[4])) ? `<p class="note">※の付いた店・品は、元データに無いため${WIKI_SRC}の各アイテムの入手方法・エリアのページから足した物です。値段は分かる分だけで、古い場合があります。</p>` : ''}`; }
    const hz = helmZ.get(z) || [];
    if (hz.length) h += `<h3>採集（${(hz.every(x => x.type === 'CLAMMING') ? '潮干狩り' : hz.some(x => x.type === 'CLAMMING') ? 'HELM・潮干狩り' : 'HELM')}）で取れる物 <span class="cnt">${hz.map(x => HELM_JA[x.type]).join('・')}</span></h3>${hz.map(x => `<h4>${HELM_JA[x.type]}${x.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : ''} <small>${x.l.length ? `${x.l.length}件` : '取れる物は未確認'}</small></h4>${x.l.length ? `<ul class="chips">${x.l.map(([id, ja, w]) => `<li><a href="${BASE}item/${id}.html">${esc(ja)}</a>${w && !x.wiki ? '<sup class="nl">※</sup>' : ''}</li>`).join('')}</ul>` : ''}`).join('')}${hz.some(x => x.wiki || x.l.some(y => y[2])) ? `<p class="note">※の付いた場所・品は、元データに無いため${HELM_SRC}から足した物です。</p>` : ''}`;
    h += digOfZone(dig, z, { esc, BASE, hasPage: ctx.hasPage || (() => true) });
    const wz = weatherZ.get(z) || [];
    if (wz.length) h += `<h3>天候の出やすさ <span class="cnt">${wz.length}種類</span></h3><p class="note">2160日（ヴァナ・ディール日）でひと回りする天候の移り変わりのうち、その天候が出ている時間の割合の目安です。季節や時刻で出やすい天候は変わります。</p><ul class="chips">${wz.map(([w, p]) => `<li>${esc(wName(w))} <small>${p}%</small></li>`).join('')}</ul>${whenLines(z, wz)}`;
    const qs = questZ.get(zkey(zen(z))) || [];
    if (qs.length) { const ks = [...new Set(qs.map(q => q.key))]; h += `<h3>このエリアで受けるクエスト <span class="cnt">${qs.length}件</span></h3>${qs.length > 30 ? `<p class="note">くわしくは${ks.map(k => { const q = qs.find(x => x.key === k); return `<a href="${BASE}quest/${k}.html#${encodeURIComponent(zname(z))}">${esc(q.area)}のクエスト一覧</a>`; }).join('・')}で。</p>` : ''}${more20(qs.map(q => `<li><a href="${BASE}quest/${q.key}.html#${encodeURIComponent(zname(z))}">${esc(q.ja)}</a>${q.rep ? ' <small>くり返し可</small>' : ''}</li>`), 30, '件', 'chips')}`; }
    const qv = questVisit(z);
    if (qv.length) h += `<h3 id="qvisit">ほかのエリアで受けて、ここに来るクエスト <span class="cnt">${qv.length}件</span></h3>${qv.length > 40 ? '<p class="note">40件まで。</p>' : ''}<ul class="chips">${qv.slice(0, 40).map(([k, en, ja]) => `<li><a href="${BASE}quest/${k}.html#r-${encodeURIComponent(k + ':' + en)}">${esc(ja)}</a></li>`).join('')}</ul>`;
    const ms = missZ.get(z) || [], msN = ms.reduce((n, e) => n + e[2].length, 0);
    if (msN) h += `<h3 id="missions">このエリアで進むミッション <span class="cnt">${msN}件</span></h3>${ms.map(([k, ja, l]) => `<p class="note"><a href="${BASE}mission/${k}.html">${esc(ja)}</a></p><ul class="chips">${l.map(([no, n]) => `<li><a href="${BASE}mission/${k}.html#r-${encodeURIComponent(k + ':' + no)}">${esc(n)}</a></li>`).join('')}</ul>`).join('')}`;
    // 同じ地方のほかのエリア（隣のエリアに出た物は除く）。モンスターのいない街・船などのページにも行き先を
    const nbS = new Set(nb), same = g ? g[2].filter(x => x !== z && !nbS.has(x)) : [];
    if (same.length) h += `<h3>${esc(g[1])}のほかのエリア <span class="cnt">${same.length}件</span></h3><ul class="chips">${same.map(x => `<li><a href="${BASE}maps/${x}.html">${esc(zname(x))}</a> ${mi(`<small>${byZone.get(x).length}枚</small>`, '')}</li>`).join('')}</ul>`;
    if (z >= 73 && z <= 75) h += CELL_LINK(BASE); // サルベージの遺構
    return `<section class="mabout">${h}</section>`;
  };
  // エリアごと（同じ日本語名のエリア＝飛空艇航路4つなどは、題名に英語名を足して見分ける）
  const znCount = new Map(); for (const z of zones) znCount.set(zname(z), (znCount.get(zname(z)) || 0) + 1);
  // 題名と説明は、そのページに実際に出ている節から作る（前は全エリア「◯◯の地図」「地図◯枚。」だけだった・2026-12-25）
  const sumOf = h => {
    const c = re => { const m = re.exec(h); return m ? m[1] || '' : null; }, n = t => c(new RegExp('<h3[^>]*>' + t + ' <span class="cnt">([^<]*)</span>'));
    const nm = n('このエリアのNM'), chest = n('このエリアの宝箱'), mob = n('このエリアの敵（レベル順）'), drop = n('このエリアで落とすアイテム'), shop = n('お店で買える物'), quest = n('このエリアで受けるクエスト'), visit = n('ほかのエリアで受けて、ここに来るクエスト'), miss = n('このエリアで進むミッション'), warp = n('ワープできる場所'), fish = n('釣れる物'), helm = n('採集（[^）]*）で取れる物'), dig = n('チョコボの穴掘りで掘れる物');
    const T = [[nm, 'NM'], [chest, '宝箱'], [mob, '敵のレベル'], [shop, 'お店'], [quest, 'クエスト'], [helm, '採集'], [fish, '釣り'], [miss, 'ミッション']].filter(x => x[0] !== null).slice(0, mi(3, 5)).map(x => x[1]);
    const D = [[nm, 'NM'], [chest, '宝箱'], [mob, '敵のレベル', 1], [drop, '落とすアイテム'], [shop && shop.split('・')[0], 'お店'], [helm, '採集で取れる物', 1], [fish, '釣れる物'], [dig, '穴掘りで掘れる物'], [quest, '受けるクエスト'], [visit, '立ち寄るクエスト'], [miss, '進むミッション'], [warp, 'ワープ']].filter(x => x[0] !== null).slice(0, 7).map(x => x[1] + (x[2] ? '' : x[0]));
    return [T, h.includes('<h3>天候の出やすさ') || MAP_IMG ? [...D, '天候の出やすさ'] : D, h.includes('<h3>隣のエリア <')];
  };
  // ページの中の目次：地図の上に、そのページに出ている節へ飛ぶ入口を出す（題名で「NM・敵のレベル・お店」と言っているのに、スマホでは何画面も下だった。2026-12-30）
  const JUMP = [['このエリアのNM', 'NM', 'nms'], ['このエリアの敵（レベル順）', '敵', 'mobs'], ['このエリアの宝箱', '宝箱', 'chest'], ['このエリアで落とすアイテム', '落とす物', 'drops'], ['お店で買える物', 'お店', 'shops'], ['このエリアで受けるクエスト', 'クエスト', 'quests'], ['このエリアで進むミッション', 'ミッション', 'missions'], ['採集（', '採集', 'helm'], ['釣れる物', '釣り', 'fish'], ['隣のエリア <', '隣のエリア', 'near'], ['ワープできる場所', 'ワープ', 'warp'], ['天候の出やすさ', '天候', 'weather'], ['チョコボの穴掘りで掘れる物', '穴掘り', 'dig']];
  const jumpOf = h => {
    const ls = [];
    for (const [t, ja, id0] of JUMP) h = h.replace(new RegExp(`<h3([^>]*)>(?=${t})`), (m, at) => { const id = (/ id="([^"]+)"/.exec(at) || [])[1]; ls.push(`<a href="#${id || id0}">${ja}</a>`); return id ? m : `<h3 id="${id0}"${at}>`; });
    return [h, ls.length > 1 ? `<nav class="catnav"><div>${ls.join('')}</div></nav>\n` : ''];
  };
  for (const z of zones) {
    const l = byZone.get(z).sort((a, b) => a[1] - b[1]), about0 = aboutOf(z), [sT, sD, sN] = sumOf(about0), [about, jump] = jumpOf(about0);
    const r2 = `maps/${z}.html`, zt = `${zname(z)}${znCount.get(zname(z)) > 1 && zen(z) ? `（${zen(z)}）` : ''}`; sOf.set(z, sT.length ? sT : sD.includes('天候の出やすさ') ? ['天候'] : []);
    fs.writeFileSync(path.join(SITE, r2), (MAP_IMG ? head(`${zt}の地図${sT.length ? `と${sT.join('・')}` : ''}｜${SITE_SHORT}`, `FF11 ${zname(z)}（${zen(z)}）のゲーム内の地図${l.length > 1 ? `${l.length}枚` : ''}。${sD.join('・')}も載せています。`, `${ORIGIN}/${r2}`)
      : head(`${zt}${sT.length ? `の${sT.slice(0, 4).join('・')}` : 'の天候とできること'}｜${SITE_SHORT}`, `FF11のエリア「${zname(z)}」（${zen(z)}）の${[...sD, ...(sN ? ['隣のエリア'] : []), 'エリアでできること'].join('・')}をまとめています。`, `${ORIGIN}/${r2}`))      + `<main class="wide">${crumb(`<a href="${BASE}maps/index.html">${AREA}</a>`, esc(zname(z)))}<h1>${esc(zname(z))} <span class="cnt">${esc(zen(z))}</span></h1>
${jump}${MAP_IMG ? `<div class="maps">${l.map(([n], i) => `<figure><a href="${BASE}maps/img/${n}.webp" target="_blank" rel="noopener"><img src="${BASE}maps/img/${n}.webp" width="512" height="512" loading="${i < 2 ? 'eager' : 'lazy'}" alt="${esc(zname(z))}の地図${l.length > 1 ? ' ' + (i + 1) : ''}"></a>${l.length > 1 ? `<figcaption>地図 ${i + 1} / ${l.length}</figcaption>` : ''}</figure>`).join('')}</div>
` : ''}${about}
${note}</main>` + foot);
    urls.push(`${ORIGIN}/${r2}`);
  }
  writeIndex();
  // つながり地図：出入り口の座標から並べた、エリアの地図のつながり（src/world.json・tools/world で作る）
  let worldN = 0;
  if (worldRegs.size) {
    const firstMap = new Map(); for (const [n, z] of list) if (!firstMap.has(z)) firstMap.set(z, n);
    const REG_JA = new Map(REGIONS.flatMap(([era, l]) => l.map(([k, ja]) => [k, [era, ja]])));
    const rja = k => (REG_JA.get(k) || [, 'そのほか'])[1];
    const order = REGIONS.flatMap(([, l]) => l.map(([k]) => k)).filter(k => worldRegs.has(k));
    const boxW = t => Math.round([...t].reduce((a, c) => a + (/[ -~]/.test(c) ? 7 : 12), 0) + 16);
    const svg = (k, R) => {
      const S = 0.16, pad = 90, IM = 84;
      const xs = R.nodes.map(n => n.x), ys = R.nodes.map(n => n.y);
      const minx = Math.min(...xs), miny = Math.min(...ys);
      const X = x => (x - minx) * S + pad, Y = y => (y - miny) * S + pad;
      const w = Math.round((Math.max(...xs) - minx) * S + pad * 2), h = Math.round((Math.max(...ys) - miny) * S + pad * 2 + 30);
      const by = new Map(R.nodes.map(n => [n.id, n]));
      // 画像を出さない時の、エリア名の枠（幅は名前の長さから）
      const box = (cx, cy, t, k) => { const bw = boxW(t); return `<rect x="${(cx - bw / 2).toFixed(0)}" y="${(cy - 13).toFixed(0)}" width="${bw}" height="26" rx="6" class="wr"/><text x="${cx.toFixed(0)}" y="${(cy + 4).toFixed(0)}" class="wt${k === 'c' ? ' wc' : ''}">${esc(t)}</text>`; };
      const lines = R.links.map(([a, b]) => { const p = by.get(a), q = by.get(b); return `<line x1="${X(p.x).toFixed(0)}" y1="${Y(p.y).toFixed(0)}" x2="${X(q.x).toFixed(0)}" y2="${Y(q.y).toFixed(0)}" class="wl${p.t === 'd' || q.t === 'd' ? ' wd' : ''}"/>`; }).join('');
      const nodes = R.nodes.map(n => {
        const cx = X(n.x), cy = Y(n.y), nm = esc(zname(n.id));
        const ext = [...(R.out.get(n.id) || [])].filter(o => worldRegs.has(o));
        const outT = ext.length ? `<a href="#w-${ext[0]}"><text x="${cx.toFixed(0)}" y="${(cy + (n.map ? mi(IM / 2 + 27, 28) : 31)).toFixed(0)}" class="wt wo">→${esc(ext.slice(0, 2).map(rja).join('・'))}${ext.length > 2 ? ` ほか${ext.length - 2}` : ''}</text></a>` : '';
        if (n.via) return `<a href="${worldRegs.has(n.via) ? `#w-${n.via}` : (n.map ? `${BASE}maps/${n.id}.html` : '#')}" class="wv"><title>${nm}（${esc(rja(n.via))}・通り道）</title><circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="11" class="wn wvc"/><text x="${cx.toFixed(0)}" y="${(cy + 24).toFixed(0)}" class="wt wdn">${nm}</text><text x="${cx.toFixed(0)}" y="${(cy + 37).toFixed(0)}" class="wt wo">（${esc(rja(n.via))}）</text></a>`;
        const body = n.map
          ? !MAP_IMG ? box(cx, cy, zname(n.id), n.t) : `<image href="${BASE}maps/img/${firstMap.get(n.id)}.webp" x="${(cx - IM / 2).toFixed(0)}" y="${(cy - IM / 2).toFixed(0)}" width="${IM}" height="${IM}"/><text x="${cx.toFixed(0)}" y="${(cy + IM / 2 + 13).toFixed(0)}" class="wt${n.t === 'c' ? ' wc' : ''}">${nm}</text>`
          : `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="9" class="wn"/><text x="${cx.toFixed(0)}" y="${(cy + 22).toFixed(0)}" class="wt wdn">${nm}</text>`;
        return (n.map ? `<a href="${BASE}maps/${n.id}.html"><title>${nm}</title>${body}</a>` : `<g><title>${nm}（${mi('地図', 'ページ')}なし）</title>${body}</g>`) + outT;
      }).join('');
      return `<svg class="wmap" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${lines}${nodes}</svg>`;
    };
    const ownN = R => R.nodes.filter(n => !n.via).length - R.guest.length;
    worldN = new Set([...worldRegs.values()].flatMap(R => R.nodes.filter(n => !n.via).map(n => n.id))).size;
    const secs = order.map(k => { const R = worldRegs.get(k), [era] = REG_JA.get(k) || ['']; const others = [...new Set([...R.out.values()].flatMap(s => [...s]))].filter(o => worldRegs.has(o));
      const viaT = R.via.length ? `（${R.via.map(x => `${esc(zname(x))}（${esc(rja(regOf(x)))}）`).join('・')}を通る所があります。丸と薄い字で描いています）` : '';
      const sum = R.partsAll === 1 ? `この地方のエリアは、出入り口で全部つながっています${viaT}。` : `出入り口のつながりだけでは${R.partsAll}つの塊に分かれます${viaT}。扉・テレポ・船など、出入り口のデータに無い行き方でつながる所です。`;
      const guestT = R.guest.length ? ` ほかの地方の${R.guest.map(x => `${esc(zname(x))}（${esc(rja(regOf(x)))}）`).join('・')}も、ここから入れるので一緒に描いています。` : '';
      return `<h2 id="w-${k}">${esc(rja(k))} <small class="era">${esc(era)}</small> <span class="cnt">${ownN(R)}エリア</span></h2>`
        + `<p class="wsum">${sum}${guestT}${others.length ? ` ほかの地方へ：${others.map(o => `<a href="#w-${o}">${esc(rja(o))}</a>`).join('・')}` : ''}</p>`
        + `<div class="wbox">${svg(k, R)}</div>`
        + (R.alone.length ? `<p class="note">出入り口のデータに無いエリア（階段・昇降機・テレポで行く所や、バトルフィールドなど）：${R.alone.map(x => `<a href="${BASE}maps/${x}.html">${esc(zname(x))}</a>`).join('・')}</p>` : ''); });
    fs.writeFileSync(path.join(SITE, 'maps', 'world.html'), head(`${WORLD}｜地方ごとに、エリアを出入り口のつながりで並べた物｜${SITE_SHORT}`, 'FF11のエリアを地方ごとに、ダンジョンも含めた全部の出入り口のつながりで線で結んだ「' + WORLD + '」。ほかの地方へ出る所も分かります。', `${ORIGIN}/maps/world.html`)
      + `<main class="wide">${crumb(`<a href="${BASE}maps/index.html">${AREA}</a>`, WORLD)}<h1>${WORLD} <span class="cnt">${worldRegs.size}地方・${worldN}エリア</span></h1>
<p class="lead">地方ごとに、洞窟・塔などのダンジョンも含めた全部の出入り口のつながりを線で結びました。屋外と街は出入り口の座標からおおよその場所に置き、ダンジョンはつながる所の近くに置いています（位置と大きさは目安）。点線はダンジョンを通るつながり、丸は${mi('地図の無いエリア', 'このサイトにページの無いエリアと、通り道になるほかの地方のエリア')}、「→◯◯」はほかの地方へ出る所です。${mi('絵を押すとそのエリアの地図へ。', '枠の中のエリア名を押すと、そのエリアのページへ。')}</p>
<nav class="catnav"><div><span class="lbl">地方</span>${order.map(k => `<a href="#w-${k}">${esc(rja(k))}<span class="cnt">${ownN(worldRegs.get(k))}</span></a>`).join('')}</div></nav>
${secs.join('\n')}
${note}</main>` + foot);
    urls.push(`${ORIGIN}/maps/world.html`);
  }
  // リージョンの地図：ゲームのメニューにある世界地図（中の国・アトルガン・ウルブカ）と国の全体図（src/regions/*.webp・tools/maps/README.md の「リージョンの地図」）
  const RG = [
    ['rg_middle', '中の国（クォン大陸・ミンダルシア大陸）', mi('ゲームのリージョンマップ（コンクェストの地図）。三国・ジュノ、プロマシア、アルタナ（過去）のエリアもこの地図の上にあります。', '三国・ジュノ、プロマシア、アルタナ（過去）のエリアもここに並べています。'), ['三国・ジュノ', '中の国', 'プロマシア', 'アルタナ（過去）']],
    ['rg_east', 'アトルガン（東の大陸）', mi('アトルガン皇国のあたりのリージョンマップ。', 'アトルガン皇国のあたりの地方です。'), ['アトルガン']],
    ['rg_west', 'ウルブカ（西の大陸）', mi('アドゥリンとウルブカのリージョンマップ。', 'アドゥリンとウルブカの地方です。'), ['アドゥリン']],
  ];
  // 世界地図同士の並び（西のウルブカ・中の国・東のアトルガン）。行き方は書かず、方角だけ
  const NB = { rg_middle: [['W', 'rg_west'], ['E', 'rg_east']], rg_east: [['W', 'rg_middle']], rg_west: [['E', 'rg_middle']] };
  // ゲームに出ていない大陸（2026-12-03 ボス「北は、ザルカバードのさらに北のゲームに出ていない大陸」／2026-12-23 ボス「北も南も実装されていない。名称の設定だけがあるエリア」）。地図の端に「未実装」の札だけ置く
  const NONE = { rg_middle: [['N', '北の大陸'], ['S', '南の大陸']] };
  const NATION = [['rg_san', 'Sandoria'], ['rg_bas', 'Bastok'], ['rg_win', 'Windurst'], ['rg_jun', 'Jeuno']];
  let rgN = 0;
  if (fs.existsSync(path.join(ROOT, 'src', 'regions'))) {
    const have = RG.concat(NATION.map(([n]) => [n])).filter(([n]) => fs.existsSync(path.join(ROOT, 'src', 'regions', n + '.webp')));
    if (MAP_IMG) for (const [n] of have) fs.copyFileSync(path.join(ROOT, 'src', 'regions', n + '.webp'), path.join(SITE, 'maps', 'img', n + '.webp'));
    const hv = new Set(have.map(([n]) => n));
    const chips = k => { const g = groups.get(k); return g ? `<div class="rgz" id="rg-${k}"><b><a href="${BASE}maps/index.html#mg-${k}">${g[1]}</a></b><span class="chips">${g[2].map(z => `<a class="chip" href="${BASE}maps/${z}.html">${esc(zname(z))}</a>`).join('')}</span></div>` : ''; };
    const fig = (n, alt) => `<figure><a href="${BASE}maps/img/${n}.webp" target="_blank" rel="noopener"><img src="${BASE}maps/img/${n}.webp" width="512" height="512" loading="lazy" alt="${esc(alt)}"></a></figure>`;
    // 地図の上の地方の札（src/regions/pins.json）。押すと横の一覧のその地方の行へ
    const pinsF = path.join(ROOT, 'src', 'regions', 'pins.json');
    const PINS = fs.existsSync(pinsF) ? JSON.parse(fs.readFileSync(pinsF, 'utf8')) : {};
    const figPins = (n, alt) => {
      const P = Object.entries(PINS[n] || {}).filter(([k]) => groups.has(k));
      const E = (NONE[n] || []).map(([d, t]) => `<span class="rgedge rgedge-${d.toLowerCase()}">${d === 'N' ? '↑ ' : '↓ '}${t}（未実装・設定上の名前だけ）</span>`).join('');
      if (!P.length && !E) return fig(n, alt);
      const city = new Set(REGIONS[0][1].map(([k]) => k));
      return `<figure class="rgfig"><div class="rgpos"><a href="${BASE}maps/img/${n}.webp" target="_blank" rel="noopener"><img src="${BASE}maps/img/${n}.webp" width="512" height="512" loading="lazy" alt="${esc(alt)}"></a>`
        + P.map(([k, [x, y, d, q]]) => `<a class="pin pin-${d || 'e'}${city.has(k) ? ' pin-c' : ''}${q ? ' pin-q' : ''}" href="#rg-${k}" style="left:${x}%;top:${y}%"><span class="pd"></span><span class="pt">${esc(groups.get(k)[1])}</span></a>`).join('')
        + E + `</div><figcaption class="rgsw">地図は横にずらせます</figcaption>`
        + (P.some(([, p]) => p[3]) ? `<figcaption class="rgq">点線の札は、地図の上の場所の出どころが見つからないため、方位の印（都の場所）と地方の並びから置いた目安です。</figcaption>` : '')
        + `</figure>`;
    };
    const secs = RG.filter(([n]) => hv.has(n)).map(([n, ttl, lead, eras], i) => {
      const ks = REGIONS.filter(([e]) => eras.includes(e)).flatMap(([e, l]) => l.map(([k]) => k)).filter(k => groups.has(k));
      rgN += ks.length;
      const nat = MAP_IMG && i === 0 ? NATION.filter(([m]) => hv.has(m)) : [];
      const nb = (NB[n] || []).filter(([, m]) => hv.has(m));
      const none = (NONE[n] || []).map(([d, t]) => `<span class="rgnone">${d === 'N' ? '↑ ' : '↓ '}${t}（未実装）</span>`).join('');
      return `<h2 id="${n}">${ttl}</h2><p class="lead">${lead}</p>${nb.length || none ? `<p class="rgnb">隣の大陸：${nb.map(([d, m]) => `<a href="#${m}">${d === 'W' ? '← 西の' : '東の'}${RG.find(r => r[0] === m)[1].replace(/（.*/, '')}${d === 'E' ? ' →' : ''}</a>`).join('　')}${none}</p>` : ''}<div class="maps rgw">${MAP_IMG ? figPins(n, ttl + 'のリージョンマップ') : ''}<div class="rgl">${ks.map(chips).join('')}</div></div>${nat.length ? `<h3>国の全体図</h3><div class="maps">${nat.map(([m, k]) => `<figure>${fig(m, (groups.get(k) || [, k])[1] + 'の全体図').replace(/^<figure>|<\/figure>$/g, '')}<figcaption><a href="${BASE}maps/index.html#mg-${k}">${(groups.get(k) || [, k])[1]}</a>の全体図</figcaption></figure>`).join('')}</div>` : ''}`;
    });
    if (secs.length) {
      fs.writeFileSync(path.join(SITE, 'maps', 'regions.html'), (MAP_IMG ? head(`リージョンの地図｜中の国・アトルガン・ウルブカの世界地図｜${SITE_SHORT}`, 'FF11のゲーム内のリージョンマップ（中の国・アトルガン・ウルブカ）と三国・ジュノの全体図。地方ごとに、そのエリアの地図へ行けます。', `${ORIGIN}/maps/regions.html`)
        : head(`大陸と地方の一覧｜中の国・アトルガン・ウルブカのエリア｜${SITE_SHORT}`, `FF11の中の国・アトルガン・ウルブカの${rgN}地方を大陸ごとに並べ、地方ごとのエリアのページへつないだ一覧です。`, `${ORIGIN}/maps/regions.html`))
        + `<main class="wide">${crumb(`<a href="${BASE}maps/index.html">${AREA}</a>`, mi('リージョンの地図', '大陸と地方の一覧'))}<h1>${mi('リージョンの地図', '大陸と地方の一覧')} <span class="cnt">${rgN}地方</span></h1>
<p class="lead">${mi('ゲームのメニューにあるリージョンマップ（世界地図）を、手を加えずに載せています。地図の上の札（地方の名前）を押すと、横の一覧のその地方の行へ。エリアの名前を押すと、そのエリアの地図へ。地図の上の札の位置は目安です。', '大陸ごとに、地方とその中のエリアを並べています。エリアの名前を押すと、そのエリアのページ（NM・宝箱・お店・クエストなど）へ。')}エリア同士の出入り口のつながりは <a href="${BASE}maps/world.html">${WORLD}</a> で。</p>
<nav class="catnav"><div><span class="lbl">${mi('地図', '大陸')}</span>${RG.filter(([n]) => hv.has(n)).map(([n, t]) => `<a href="#${n}">${t.replace(/（.*/, '')}</a>`).join('')}</div></nav>
${secs.join('\n')}
${note}</main>` + foot);
      urls.push(`${ORIGIN}/maps/regions.html`);
    }
  }
  // トップの節：地図の一覧・つながり地図・時代や地方の括り
  const eraTiles = REGIONS.map(([era, l]) => { const ks = l.map(([k]) => k).filter(k => groups.has(k)); if (!ks.length) return ''; const n = ks.reduce((a, k) => a + groups.get(k)[2].length, 0); return tile(`${BASE}maps/index.html#mg-${ks[0]}`, era, n, era[0], 'ex'); }).join('');
  const home = `<section class="box" id="map"><h2>${AREA}（${zones.length}エリア${mi(`・${list.length}枚`, '')}）<a class="all" href="${BASE}maps/index.html">一覧へ</a></h2><div class="tiles">${tile(`${BASE}maps/index.html`, mi('地図の一覧', 'エリア情報の一覧'), zones.length, mi('地', '域'), 'ex hot')}${rgN ? tile(`${BASE}maps/regions.html`, mi('リージョンの地図', '大陸と地方の一覧'), rgN, '世', 'ex hot') : ''}${worldN ? tile(`${BASE}maps/world.html`, WORLD, worldN, '繋', 'ex hot') : ''}${eraTiles}</div></section>`;
  return { home, urls, count: MAP_IMG ? list.length : 0, zones: new Set(zones), zname };
}
