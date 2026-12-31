// モンスターの系統1つずつのページ → mob/◯◯.html と mob/index.html（2026-12-25・Addness fc1958b6）
// 元は data/lsb.json（famName・famEco・famRes・mobRes・mabFam）と data/mobs.json の nmInfo。日本語名は src/mob_families.json
import { mi, AREA } from './mapimg.mjs';
import { detectHtml, writeDetect, zoneMark, zonePass } from './detect.mjs';
import { mobSkillFx } from './mobskill.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { nmSlug } from './mapsPage.mjs';

const FJ = JSON.parse(fs.readFileSync(new URL('./mob_families.json', import.meta.url), 'utf8'));
export const enName = s => ({ corpselight: 'Cyhiraeth', opo_opo: 'Opo-opo' })[s] || s.split('_').map(w => w[0].toUpperCase() + w.slice(1)).join(' '); // カヒライスの英語名は Cyhiraeth（用語辞典 20766・2026-12-27）
// 表とページに出す系統：日本語名のある物と、英語名のままでもよく出てくる物。物語のボス1体だけの系統・設置物は出さない
const KEEP_EN = new Set(['greater_bird', 'animated_weapons', 'tubes', 'siege_turret', 'corpselight', 'statue']);
export const namedFam = k => !!FJ.fam[k] || KEEP_EN.has(k);
export const famJa = k => FJ.fam[k] || enName(k);
const KILLER = { beast: 'ビースト', plantoid: 'プラントイド', vermin: 'ヴァーミン', lizard: 'リザード', bird: 'バード', amorph: 'アモルフ', aquan: 'アクアン', undead: 'アンデッド', arcana: 'アルカナ', demon: 'デーモン', dragon: 'ドラゴン' };
const EL = ['火', '氷', '風', '土', '雷', '水', '光', '闇'], EF = ['麻痺', 'バインド', '静寂', 'スロウ', '毒', '睡眠（光）', '睡眠（闇）', '暗闇', 'スタン', '重力'], PH = ['斬', '突', '格', '打'];

// ページを作る系統：日本語名があるか耐性の行がある物のうち、耐性・技・NMのどれかがある物。地図のページもこれを見てリンクする
export function famKeys(lsb, mobsData) {
  const has = new Set(), nm = new Set([...Object.values((mobsData && mobsData.nmInfo) || {}).map(v => v.fam).filter(Boolean), ...Object.keys((mobsData && mobsData.fams) || {})]);
  const N = (lsb && lsb.famName) || {}, sk = new Set(Object.values((lsb && lsb.mabFam) || {}).flat().map(f => N[f]));
  for (const [id, k] of Object.entries(N)) if (namedFam(k) && (nm.has(k) || sk.has(k) || (lsb.famRes && lsb.famRes[id]))) has.add(k);
  return has;
}

// 元データの技の組が、別の敵の組になっている系統（組の番号が、作り直す前の系統の番号のまま残っている物など）。FAM_DEL は外す技、FAM_ADD は外の資料で確かめて足す技（2026-12-27）
//   tubes：トロールの組 → 置いてから弾ける地雷の技（用語辞典 17538・FFXIclopedia「Category:Tubes」）／ siege_turret：トカゲのファイアボール → 主砲3種（用語辞典 15637）
//   orcish_warmachine：サハギンの NM の技（Orcish Turret はシージターレットの仲間）／ mithra：ギアの技（ミスラ傭兵団など味方の人物に付いていた）
//   rockfin：Achuka（ギャブラス）の技、botuli：フランの技、defiant：ヘクトアイズの技 → それぞれの敵の技（FFXIclopedia「Category:Rockfins」「Category:Botuli」「Balamor」）
//   animated_weapons：ハエの NM の技（Magic Shields の技は別。FFXIclopedia「Magic Shields」）／ avatar：クァールの NM の技（Atomos。組の番号が合わない形だけが根拠）
const FAM_DEL = { tubes: [1894, 1895, 1896, 1897, 1898, 1899], siege_turret: [367], orcish_warmachine: [770], mithra: [2046, 2047, 2048, 2053, 2061], rockfin: [3020, 3021, 3022, 3023, 3024, 3025, 3026], botuli: [1821, 1822, 1824, 1826], defiant: [437, 438, 439, 440], animated_weapons: [659], avatar: [653] };
const FAM_ADD = { tubes: [2235, 2236, 2237, 2371], siege_turret: [2288, 2294, 2295], rockfin: [3011, 3012, 3013, 3014, 3015, 3016], botuli: [2798, 2799, 2800, 2801, 2802, 2803, 2804], defiant: [3305, 3307, 3562] };
// 技 → 使う系統（lsb.mabFam）に、ふつうの敵の技の組（mobs.json の fams・famSk）から分かる分を足す（2026-12-25）。
// 元の作り方（mob_pools）では、トンベリ・サハギン・アンティカなど約50系統が0件だった。別の敵の組を仮に流用している物（モスキート→bee など）が混ざるので、組の名前に系統の名前の先頭3字が入る物だけ
export function mergeSkills(lsb, mobsData) {
  if (!lsb || !lsb.famName || !lsb.mabFam || !mobsData || !mobsData.fams) return 0;
  const idOf = new Map(Object.entries(lsb.famName).map(([i, k]) => [k, +i])); let add = 0;
  for (const [k, l] of Object.entries(FAM_DEL)) for (const t of l) { const f = idOf.get(k), a = lsb.mabFam[t]; if (!a) continue; const b = a.filter(x => x !== f); if (b.length) lsb.mabFam[t] = b; else delete lsb.mabFam[t]; }
  for (const [k, l] of Object.entries(FAM_ADD)) for (const t of l) { const f = idOf.get(k); if (f == null) continue; const a = lsb.mabFam[t] || (lsb.mabFam[t] = []); if (!a.includes(f)) { a.push(f); add++; } }
  for (const [k, zs] of Object.entries(mobsData.fams)) { const f = idOf.get(k); if (f == null) continue;
    for (const sl of new Set(Object.values(zs).flat().map(x => x[3]).filter(x => x && x.includes(k.slice(0, 3))))) for (const t of mobsData.famSk[sl] || []) { const l = lsb.mabFam[t] || (lsb.mabFam[t] = []); if (!l.includes(f)) { l.push(f); add++; } } }
  // どの系統が使うか分からない技のうち、ゲームのモンストロスで、その系統（色違い・“◯◯”の変種を除く）が覚える技（data/monstrosity.lua）。名前だけでつなぐので、同じ名前の技のどれかに系統がある物は触らない（2026-12-27）
  try {
    const D = f => readLua(new URL('../data/' + f, import.meta.url)), MA = [...D('monster_abilities.lua').values()], MS = D('monster_skills.lua'), idJa = new Map(Object.entries(lsb.famName).map(([i, k]) => [famJa(k), +i])), known = new Set(MA.filter(x => (lsb.mabFam[x.id] || []).length).map(x => x.en));
    for (const r of D('monstrosity.lua').values()) { const m = /^([^“（族]+)族$/.exec(r.ja || ''), f = m && idJa.get(m[1]); if (f == null || !r.tp_moves) continue;
      for (const [, s] of String(r.tp_moves).matchAll(/\[(\d+)\]/g)) { const k = MS.get(+s); if (!k || known.has(k.en)) continue; const y = MA.find(x => x.en === k.en && x.ja === k.ja); if (y) { const l = lsb.mabFam[y.id] || (lsb.mabFam[y.id] = []); if (!l.includes(f)) { l.push(f); add++; } } } }
  } catch (e) { console.log('モンストロスの技を足せない', e.message); }
  return add;
}
// 襲ってくるかどうかが2つの資料で食い違う敵（tools/detect/aggro.mjs）。印は 32
const AGGRO = JSON.parse(fs.readFileSync(new URL('./aggro.json', import.meta.url), 'utf8'));
// レベルの群（[[最低Lv, 最高Lv], …]）をまとめる。間が10より空いた所は別の群のまま残す（1つの幅にすると、いないレベルまで含んで見えるため・2026-12-27）
const lvSeg = (...ls) => ls.flat().filter(x => x[1]).sort((a, b) => a[0] - b[0]).reduce((g, [lo, hi]) => { const p = g[g.length - 1]; if (p && lo - p[1] <= 10) p[1] = Math.max(p[1], hi); else g.push([lo, hi]); return g; }, []);
// エリア番号 → [[系統, Map(名前 → [最低Lv, 最高Lv, 性質, レベルの群])], …]（ふつうの敵。地図のページと level.html 用）
export function zoneMobs(mobsData, mobName) {
  const out = new Map();
  for (const [k, zs] of Object.entries((mobsData && mobsData.fams) || {})) for (const [z, l] of Object.entries(zs)) {
    const m = new Map(); for (const [n0, lo, hi, , be0 = 0, sg] of l) { const n = mobName(n0), h = m.get(n), be = be0 && AGGRO[z + '|' + n0] !== undefined ? be0 | 32 : be0, g = lvSeg(h ? h[3] : [], sg || [[lo, hi]]); if (!h) m.set(n, [lo, hi, be, g]); else m.set(n, hi ? [h[1] ? Math.min(h[0], lo) : lo, Math.max(h[1], hi), h[2] | be, g] : [h[0], h[1], h[2] | be, g]); }
    if (!out.has(+z)) out.set(+z, []); out.get(+z).push([k, m]);
  }
  return out;
}
export const lvText = g => (g.length ? 'Lv' + g.map(([lo, hi]) => `${lo}${hi !== lo ? `〜${hi}` : ''}`).join('・') : '');
const segsOf = m => lvSeg(...[...m.values()].map(x => x[3]));
const span = m => { const l = [...m.values()].filter(x => x[1]); return l.length ? [Math.min(...l.map(x => x[0])), Math.max(...l.map(x => x[1]))] : [999, 0]; };
// 地図のページの「このエリアの敵」
export function zoneMobsHtml(list, keys, { esc, BASE }) {
  if (!list || !list.length) return '';
  const L = list.map(([k, m]) => [k, m, ...span(m)]).sort((a, b) => a[2] - b[2] || a[3] - b[3] || famJa(a[0]).localeCompare(famJa(b[0]), 'ja'));
  const row = ([k, m, lo, hi]) => `<div class="r"><div class="c-n">${keys.has(k) ? `<a href="${BASE}mob/${k}.html">${esc(famJa(k))}</a>` : `<b>${esc(famJa(k))}</b>`}${hi ? `<small>${lvText(segsOf(m))}</small>` : ''}${zoneMark(k, m)}</div><div class="c-fx">${[...m].sort((x, y) => (x[1][1] ? x[1][0] : 999) - (y[1][1] ? y[1][0] : 999) || x[0].localeCompare(y[0])).map(([n, x]) => esc(n) + ((x[2] || 0) & 32 ? '<small>（襲ってくるかは資料で割れる）</small>' : '') + (x[1] && m.size > 1 ? `<small>（${lvText(x[3])}）</small>` : '')).join('・')}</div></div>`;
  return `<h3 id="mobs">このエリアの敵（レベル順） <span class="cnt">${L.length}系統</span></h3>${zonePass(L, { esc, BASE, famJa })}<p class="note">NMを除いた、いつもいる敵です。系統の名前を押すと、弱点と使う技を見られます。ほかのエリアも含めて選ぶなら <a href="${BASE}level.html">レベルから敵とエリアを探す</a>。</p><div class="tbl simple2"><div class="r h"><div class="c-n">系統</div><div class="c-fx">敵の名前（ゲームの中と同じ英語の表記）</div></div>${L.map(row).join('')}</div>`;
}
// レベルから敵とエリアを探す → level.html
const BANDS = [[1, 5], [6, 10], [11, 15], [16, 20], [21, 25], [26, 30], [31, 35], [36, 40], [41, 45], [46, 50], [51, 55], [56, 60], [61, 65], [66, 70], [71, 75], [76, 80], [81, 85], [86, 90], [91, 99], [100, 109], [110, 119], [120, 150]];
export function writeLevel({ mobsData, mobName, DATA, ROOT, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const Z = readLua(path.join(DATA, 'zones.lua')), mapZ = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1])), all = zoneMobs(mobsData, mobName); let rows = 0;
  const B = BANDS.map(([a, b]) => { const r = [];
    for (const [z, l] of all) { const zj = (Z.get(z) || {}).ja || ''; if (!zj || zj === 'unknown' || zj.startsWith('デュナミス')) continue;
      const f = l.map(([k, m]) => [k, span(new Map([...m].map(([n, x]) => [n, x[3].filter(([lo, hi]) => lo <= b && hi >= a)]).filter(x => x[1].length).map(([n, g]) => [n, [g[0][0], g[g.length - 1][1]]])))]).filter(x => x[1][1]).sort((x, y) => x[1][0] - y[1][0] || x[1][1] - y[1][1]);
      if (f.length) r.push([z, zj, f]); }
    r.sort((x, y) => y[2].length - x[2].length || x[1].localeCompare(y[1], 'ja')); rows += r.length; return [a, b, r]; }).filter(x => x[2].length);
  if (rows < 300) throw new Error('レベルから探すページの行が少なすぎる：' + rows);
  const nm = (a, b) => (b >= 150 ? `Lv${a}〜` : `Lv${a}〜${b}`);
  fs.writeFileSync(path.join(SITE, 'level.html'), head(`レベルから敵とエリアを探す｜レベル上げの狩り場選びに｜${SITE_SHORT}`, `FF11の敵をレベルの帯ごとに分け、どのエリアにどの系統が何レベルでいるかを一覧に。レベル上げ・スキル上げの狩り場選びに。`, `${ORIGIN}/level.html`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › レベルから敵とエリアを探す</p><h1>レベルから敵とエリアを探す</h1>
<p class="lead">敵のレベルの帯を選ぶと、そのレベルの敵がいるエリアと系統が出ます。エリアの名前を押すと、${mi('地図と', '')}敵の名前${mi('', 'やNM・宝箱')}を見られます。</p>
<p class="note">NM・デュナミス・催しや呼び出しの時だけ出る敵は入れていません。有志が公開しているゲームのデータから作った一覧で、狩りやすさは見ていません。レベルごとの必要経験値は <a href="${BASE}exp.html">レベル上げと経験値</a> に。</p>
<nav class="bands">${B.map(([a, b, r]) => `<a href="#lv${a}" data-band="${nm(a, b)}">${nm(a, b)}<span>${r.length}</span></a>`).join('')}</nav>
<div class="row"><label>エリア・系統</label><input type="search" class="tfilter" data-for="lvt" placeholder="エリアや系統の名前で絞る（例：クフィム・ゴブリン）"></div>
<div class="tbl simple2" id="lvt"><div class="r h"><div class="c-n">エリア</div><div class="c-fx">そのレベルの敵の系統</div></div>${B.map(([a, b, r]) => `<div class="band" id="lv${a}" data-band="${nm(a, b)}">${nm(a, b)} <span>${r.length}エリア</span></div>${r.map(([z, zj, f]) => `<div class="r"><div class="c-n">${mapZ.has(z) ? `<a href="${BASE}maps/${z}.html">${esc(zj)}</a>` : `<b>${esc(zj)}</b>`}</div><div class="c-fx">${f.map(([k, [lo, hi]]) => `${esc(famJa(k))}<small>（${lo === hi ? lo : `${lo}〜${hi}`}）</small>`).join('・')}</div></div>`).join('')}`).join('')}</div>
<p class="same"><a href="${BASE}training.html">自主訓練の一覧</a><a href="${BASE}exp.html">レベル上げと経験値</a><a href="${BASE}mob/index.html">モンスターの系統（弱点・技）</a><a href="${BASE}skill.html">スキル</a><a href="${BASE}maps/index.html">${AREA}</a></p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  return { rows, bands: B.length, urls: [`${ORIGIN}/level.html`], tile: tile(`${BASE}level.html`, 'レベルから敵とエリアを探す（狩り場）', B.length, '狩', 'ex hot') };
}

export function writeFamilies({ lsb, mobsData, mobName, DATA, ROOT, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const lua = f => readLua(path.join(DATA, f)), N = lsb.famName, keys = famKeys(lsb, mobsData);
  const MAB = lua('monster_abilities.lua'), Z = lua('zones.lua'), blue = new Map([...lua('spells.lua').values()].filter(s => s.type === 'BlueMagic' && !s.unlearnable && s.ja).map(s => [s.ja, s.id]));
  // 青魔法は枠の都合で名前を略す（S.ドライバー＝スクリュードライバー）。英語名が同じ技の正式名でも引けるようにする（2026-12-27）
  { const en = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, ''), by = new Map([...lua('spells.lua').values()].filter(s => blue.get(s.ja) === s.id && s.en).map(s => [en(s.en), s.id])); for (const m of MAB.values()) if (m.ja && m.ja !== '.' && !blue.has(m.ja) && by.has(en(m.en))) blue.set(m.ja, by.get(en(m.en))); }
  const MFX = mobSkillFx([...MAB.values()], lsb && lsb.mabFam); // 技の「どうなるか」（src/mobskill.mjs）
  const mapZ = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1]));
  if (keys.size < 150) throw new Error('モンスターの系統が少なすぎる：' + keys.size);
  const dup = [...keys].map(famJa).filter((x, i, a) => a.indexOf(x) !== i); if (dup.length) throw new Error('系統の名前が重なっている：' + dup.join('・'));
  const D = new Map([...keys].map(k => [k, { k, ja: famJa(k), sk: new Set(), nsk: new Set(), nm: new Map(), n: 0 }]));
  for (const [id, k] of Object.entries(N)) if (D.has(k)) { D.get(k).eco = lsb.famEco[id]; if (lsb.famRes[id]) { const [r, n, all] = lsb.famRes[id]; D.get(k).res = { v: lsb.mobRes[r], n, all }; } }
  for (const [t, fs2] of Object.entries(lsb.mabFam)) for (const f of fs2) if (D.has(N[f])) D.get(N[f]).sk.add(+t);
  for (const [kk, v] of Object.entries(mobsData.nmInfo)) {
    const d = v.fam && D.get(v.fam); if (!d) continue; const i = kk.indexOf('|'), z0 = +kk.slice(0, i), z = { 227: 220, 228: 221 }[z0] || z0 /* 海賊の出る船は同じ名前の別エリア。同じNMを2体と数えない（2026-12-27） */, n = mobName(kk.slice(i + 1));
    for (const s of v.sk || []) d.nsk.add(s);
    if (!d.nm.has(z)) d.nm.set(z, new Map()); const h = d.nm.get(z).get(n); if (!h) { d.nm.get(z).set(n, v); d.n++; } else if ((z === 220 || z === 221) && h.lv && v.lv) d.nm.get(z).set(n, { ...h, lv: [Math.min(h.lv[0], v.lv[0]), Math.max(h.lv[1], v.lv[1])] });
  }
  // ふつうの敵（data/mobs.json の fams）：系統 → エリア → 名前 → [最低Lv, 最高Lv, 技の番号, レベルの群]
  const fams = mobsData.fams || {}, famSk = mobsData.famSk || {}; if (Object.keys(fams).length < 120) throw new Error('ふつうの敵の系統が少なすぎる：' + Object.keys(fams).length);
  for (const d of list0()) { d.mob = new Map(); d.mn = new Set(); for (const [z, l] of Object.entries(fams[d.k] || {})) { const m = new Map(); for (const [n0, lo, hi, sl, , sg] of l) { const n = mobName(n0), h = m.get(n), g = lvSeg(h ? h[3] : [], sg || [[lo, hi]]); d.mn.add(n); if (!h) m.set(n, [lo, hi, famSk[sl] || [], g]); else if (hi) m.set(n, [h[1] ? Math.min(h[0], lo) : lo, Math.max(h[1], hi), h[2], g]); } d.mob.set(+z, m); } }
  function list0() { return [...D.values()]; }
  const ecoJa = e => FJ.eco[e] || '', dir = path.join(SITE, 'mob'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const list = [...D.values()].sort((a, b) => a.ja.localeCompare(b.ja, 'ja')), ecos = [...new Set(list.map(d => ecoJa(d.eco)))].sort((a, b) => !a - !b || a.localeCompare(b, 'ja'));
  const a = d => `<a href="${BASE}mob/${d.k}.html">${esc(d.ja)}</a>`;
  const skName = id => (MAB.get(id) || {}).ja, usable = j => j && j !== '.' && !/^[\x00-\x7f]+$/.test(j);
  const names = s => [...new Set([...s].map(skName).filter(usable))].sort((x, y) => x.localeCompare(y, 'ja'));
  const sign = v => (v > 0 ? '+' + v : String(v));
  const cls = v => (v >= 11 ? 'rim' : v >= 6 ? 'rs2' : v >= 1 ? 'rs1' : v <= -3 ? 'rw' : 'r0');
  const weak = d => { if (!d.res) return []; const e = d.res.v.slice(14, 22), m = Math.min(...e); const w = EL.filter((_, i) => e[i] === m); return w.length <= (m < 0 ? 7 : 4) ? w : []; }; // 全部同じ値なら「効きやすい属性」は無し。0以上でも、少ない属性だけ低ければ出す
  const urls = [`${ORIGIN}/mob/index.html`]; let thin = 0, blueN = 0;
  for (const d of list) {
    const eco = ecoJa(d.eco), alias = (FJ.alias || {})[d.k], en = enName(d.k), sk = names(d.sk), only = names(d.nsk).filter(x => !sk.includes(x)), bl = [...sk, ...only].filter(x => blue.has(x)); blueN += bl.length;
    const v = d.res && d.res.v, ph = v && v.slice(1, 5).map(x => 1 + x / 10000), el = v && v.slice(14, 22), ef = v && v.slice(22, 32), w = weak(d);
    const say = []; // 数字の要点を文にする
    if (v) {
      const hi = PH.filter((_, i) => ph[i] > 1), lo = PH.filter((_, i) => ph[i] < 1);
      if (hi.length) say.push(`<b>${hi.join('・')}</b>のダメージがよく通る`); if (lo.length) say.push(`${lo.join('・')}のダメージは通りにくい`);
      if (w.length) say.push(`魔法は<b>${w.join('・')}</b>属性が${Math.min(...el) < 0 ? '一番効きやすい' : 'ほかの属性よりは効く'}`); else if (new Set(el).size === 1) say.push('魔法の効きやすさは、どの属性も同じ');
      const no = EF.filter((_, i) => ef[i] >= 11); if (no.length) say.push(`${no.join('・')}は入らない`);
    }
    const t = (h, r) => `<div class="tw"><table class="grid mres fam1"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr><tr>${r}</tr></table></div>`, rk = x => `<td class="${cls(x)}">${x >= 11 ? '無効' : sign(x)}</td>`;
    const resH = v ? `<h2 id="res">弱点と耐性</h2>${say.length ? `<p>${say.join('。')}。</p>` : ''}${ph.every(x => x === 1) ? '<p>斬・突・格・打の通り方に差はありません。</p>' : t(PH, ph.map(x => `<td class="${x > 1 ? 'rw' : x < 1 ? 'rs1' : 'r0'}">${x === 1 ? '—' : '×' + +x.toFixed(3)}</td>`).join(''))}${t(EL, el.map(rk).join(''))}${t(EF, ef.map(rk).join(''))}<p class="note">斬・突・格・打は受けるダメージの倍率、属性と弱体は耐性ランクです（−3が最も効きやすく、数字が大きいほど効きにくい）。${d.res.n < d.res.all ? `この系統の${d.res.all}種のうち${d.res.n}種がこの値で、残りは違う値です。` : ''}NMや場所によって違う敵もいます。<a href="${BASE}mob-resist.html">全部の系統と見比べる</a></p>` : '';
    const sl = l => l.map(x => `<a href="${BASE}monster-abilities.html#n-${encodeURIComponent(x)}">${esc(x)}</a>`).join('・');
    const fxOf = (set, x) => [...new Set([...set].filter(i => skName(i) === x).map(i => MFX[i]).filter(Boolean))].slice(0, 2).join(' または '), st = (l, set) => l.some(x => fxOf(set, x)) ? `<div class="tbl simple2 skt"><div class="r h"><div class="c-n">技</div><div class="c-fx">どうなるか</div></div>${l.map(x => `<div class="r"><div class="c-n">${sl([x])}</div><div class="c-fx">${esc(fxOf(set, x)) || '—'}</div></div>`).join('')}</div>` : `<p>${sl(l)}</p>`;
    const skH = sk.length || only.length ? `<h2 id="skill">使う技 <span class="cnt">${sk.length + only.length}種類</span></h2>${sk.length ? st(sk, d.sk) : ''}${only.length ? `<p>${sk.length ? '<b>NMだけに記録がある技</b>' : 'NMが使う記録のある技'}</p>${st(only, d.nsk)}` : ''}<p class="note">「どうなるか」は、有志が公開しているデータから読み取った目安です。NMや場所によって違うことがあります。「分身」は、空蝉の術などの幻影のことです。</p>` : '';
    const blH = bl.length ? `<h2 id="blue">同じ名前の青魔法</h2><p>${bl.map(x => `<a href="${BASE}spell/${blue.get(x)}.html">${esc(x)}</a>`).join('・')}</p><p class="note">青魔法は、敵がその技を使った後に、その敵を倒すと覚えることがあります（メインジョブが青魔道士の時）。魔法のページに、同じ技を使うほかの系統とNMも載せています。</p>` : '';
    const zs = [...d.nm].map(([z, m]) => [z, (Z.get(z) || {}).ja || '', m]).filter(x => x[1]).sort((x, y) => x[1].localeCompare(y[1], 'ja'));
    const row = ([z, zj, m]) => `<div class="r"><div class="c-n">${mapZ.has(z) ? `<a href="${BASE}maps/${z}.html">${esc(zj)}</a>` : `<b>${esc(zj)}</b>`}</div><div class="c-fx">${[...m].sort((x, y) => x[0].localeCompare(y[0])).map(([n, i]) => `${mapZ.has(z) ? `<a href="${BASE}maps/${z}.html#r-${encodeURIComponent('nm-' + nmSlug(n))}">${esc(n)}</a>` : esc(n)}${i.lv && !i.lvw ? `<small>（Lv${i.lv[0]}${i.lv[1] !== i.lv[0] ? `〜${i.lv[1]}` : ''}）</small>` : ''}`).join('・')}</div></div>`;
    const th = '<div class="r h"><div class="c-n">エリア</div><div class="c-fx">NM</div></div>';
    const nmH = zs.length ? `<h2 id="nm">この系統のNM <span class="cnt">${d.n}体</span></h2><div class="tbl simple2">${th}${zs.slice(0, zs.length > 30 ? 25 : 30).map(row).join('')}</div>${zs.length > 30 ? `<details class="abmore"><summary>残りの${zs.length - 25}エリアを見る</summary><div class="tbl simple2">${th}${zs.slice(25).map(row).join('')}</div></details>` : ''}<p class="note">NMの名前を押すと、湧き方・技・落とす物を載せた${mi('地図', 'エリア')}のページへ移ります。</p>` : '';
    const ms = [...d.mob].map(([z, m]) => [z, (Z.get(z) || {}).ja || '', m, Math.min(...[...m.values()].map(x => x[1] ? x[0] : 999)), Math.max(...[...m.values()].map(x => x[1]))]).filter(x => x[1] && x[1] !== 'unknown').sort((x, y) => x[3] - y[3] || x[4] - y[4] || x[1].localeCompare(y[1], 'ja'));
    const mrow = ([z, zj, m, lo, hi]) => `<div class="r"><div class="c-n">${mapZ.has(z) ? `<a href="${BASE}maps/${z}.html">${esc(zj)}</a>` : `<b>${esc(zj)}</b>`}${hi ? `<small>${lvText(segsOf(m))}</small>` : ''}</div><div class="c-fx">${[...m].sort((x, y) => (x[1][1] ? x[1][0] : 999) - (y[1][1] ? y[1][0] : 999) || x[0].localeCompare(y[0])).map(([n, x]) => esc(n) + (x[1] ? `<small>（${lvText(x[3])}）</small>` : '')).join('・')}</div></div>`, mth = '<div class="r h"><div class="c-n">エリア（レベル順）</div><div class="c-fx">敵の名前</div></div>';
    const mobH = ms.length ? `<h2 id="mob">いるエリアとレベル <span class="cnt">${ms.length}エリア</span></h2><div class="tbl simple2">${mth}${ms.slice(0, ms.length > 30 ? 25 : 30).map(mrow).join('')}</div>${ms.length > 30 ? `<details class="abmore"><summary>残りの${ms.length - 25}エリアを見る</summary><div class="tbl simple2">${mth}${ms.slice(25).map(mrow).join('')}</div></details>` : ''}<p class="note">NMを除いた、ふつうの敵です。名前はゲームの中と同じ英語の表記。データに記録がある敵だけなので、ほかにもいることがあります。催しや呼び出しの時だけ出る敵は入れていません。</p>` : '';
    const sib = eco ? list.filter(x => x !== d && ecoJa(x.eco) === eco) : [], kl = KILLER[d.eco];
    const what = [v && '弱点と耐性', skH && '使う技', blH && '青魔法', mobH && 'いるエリア', nmH && 'NM'].filter(Boolean);
    let html = head(`${d.ja}の${what.join('・')}｜モンスターの系統｜${SITE_SHORT}`, `FF11のモンスター「${d.ja}」（${en}）の${what.join('・')}。${w.length ? `効きやすい属性は${w.join('・')}。` : ''}${sk.length + only.length ? `使う技${sk.length + only.length}種類。` : ''}${d.n ? `NM${d.n}体。` : ''}`, `${ORIGIN}/mob/${d.k}.html`)
      + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}mob/index.html">モンスターの系統</a> › ${esc(d.ja)}</p><h1>${esc(d.ja)}<small class="nl">${d.ja === en ? '' : `　${esc(en)}`}</small></h1>
<p class="lead">${eco ? `大分類は<b>${esc(eco)}</b>です。` : ''}${kl ? `<a href="${BASE}traits.html#n-${encodeURIComponent(kl + 'キラー')}">${kl}キラー</a>が効きます。` : ''}${alias ? `「${esc(alias)}」とも呼ばれます。` : ''}</p>
${detectHtml(d.k, { esc, BASE })}${resH}${skH}${blH}${mobH}${nmH}${sib.length ? `<h2 id="same">同じ大分類（${esc(eco)}）の系統</h2><p>${sib.map(a).join('・')}</p>` : ''}
<p class="src">耐性・技・NMは、有志が公開しているゲームのデータ（GPLv3）から。NMの一部は外のウィキ（FFXIclopedia）からです。ゲーム内で1体ずつ確かめた値ではありません。</p>
</main>` + foot;
    if (v || d.n + ms.length >= 10) urls.push(`${ORIGIN}/mob/${d.k}.html`); else { thin++; html = html.replace('<head>', '<head>\n<meta name="robots" content="noindex,follow">'); } // 中身の少ない系統は検索に載せない
    fs.writeFileSync(path.join(dir, d.k + '.html'), html);
  }
  const det = writeDetect({ SITE, list, ecoOf: d => ecoJa(d.eco), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }); urls.push(...det.urls);
  const g = ecos.map(e => [e || 'そのほか', list.filter(d => ecoJa(d.eco) === e)]);
  fs.writeFileSync(path.join(dir, 'index.html'), head(`モンスターの系統の一覧｜弱点・使う技・いるエリアを${list.length}系統で｜${SITE_SHORT}`, `FF11のモンスターを${list.length}の系統に分けた一覧。系統ごとに、効きやすい属性・使う技・覚えられる青魔法・いるエリアとレベル・NMを見られます。`, `${ORIGIN}/mob/index.html`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › モンスターの系統</p><h1>モンスターの系統 <span class="cnt">${list.length}系統</span></h1>
<p class="lead">系統の名前を押すと、弱点と耐性・使う技・同じ名前の青魔法・いるエリアとレベル・NMを見られます。</p>
<nav class="bands">${g.map(([e, l], i) => `<a href="#eco-${i}" data-band="${esc(e)}">${esc(e)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="fam" placeholder="系統の名前・属性で絞る（例：ゴブリン・ラビット・氷）"></div>
<div class="tbl simple2" id="fam"><div class="r h"><div class="c-n">系統</div><div class="c-fx">効きやすい属性・載せている中身</div></div>${g.map(([e, l], i) => `<div class="band" id="eco-${i}" data-band="${esc(e)}">${esc(e)} <span>${l.length}系統</span></div>${l.map(d => `<div class="r" data-id="${d.k}"><div class="c-n">${a(d)}<small>${[d.ja === enName(d.k) ? '' : enName(d.k), (FJ.alias || {})[d.k] || ''].filter(Boolean).map(esc).join('・')}</small></div><div class="c-fx">${[weak(d).length ? `<b>${weak(d).join('・')}</b>属性が効きやすい` : '', d.res ? '耐性の表' : '', names(new Set([...d.sk, ...d.nsk])).length ? `技${names(new Set([...d.sk, ...d.nsk])).length}種類` : '', d.mob.size ? `いるエリア${d.mob.size}` : '', d.n ? `NM${d.n}体` : ''].filter(Boolean).join(' ／ ') || '—'}</div></div>`).join('')}`).join('')}</div>
<p class="same"><a href="${BASE}mob-detect.html">敵の感知と、絡まれるレベル差</a><a href="${BASE}mob-resist.html">耐性を1つの表で見比べる</a><a href="${BASE}monster-abilities.html">モンスターの技の一覧</a><a href="${BASE}nm-lottery.html">抽選で湧くNM</a><a href="${BASE}magic/blue.html">青魔法の一覧</a></p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  // 技の一覧と耐性の一覧の系統の名前から、ここへ入れるようにする
  const byJa = new Map(list.map(d => [esc(d.ja), d.k])); let link = 0;
  for (const [f, re, to] of [['monster-abilities.html', /<span class="fam">([^<]*)<\/span>/g, (k, n) => `<a class="fam" href="${BASE}mob/${k}.html">${n}</a>`], ['mob-resist.html', /(?<=<tr><th>)([^<]+)/g, (k, n) => `<a href="${BASE}mob/${k}.html">${n}</a>`]]) {
    const p = path.join(SITE, f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(re, (m, n) => (byJa.has(n) ? (link++, to(byJa.get(n), n)) : m)));
  }
  // 青魔法のページに「同じ名前の技を使うモンスター」を足す（覚える相手の目安）
  const byBlue = new Map(); const put = j => { if (!byBlue.has(j)) byBlue.set(j, { f: new Set(), nm: new Map() }); return byBlue.get(j); };
  for (const d of list) { for (const x of names(d.sk)) if (blue.has(x)) put(x).f.add(d); for (const x of names(d.nsk)) if (blue.has(x)) put(x).nf = (put(x).nf || new Set()).add(d); }
  for (const [kk, v] of Object.entries(mobsData.nmInfo)) { const i = kk.indexOf('|'), z = +kk.slice(0, i), n = mobName(kk.slice(i + 1)), zj = (Z.get(z) || {}).ja; if (!zj) continue; for (const x of new Set((v.sk || []).map(skName))) if (blue.has(x)) put(x).nm.set(z + '|' + n, [z, n, zj, v]); }
  for (const d of list) for (const [z, m] of d.mob) { const zj = (Z.get(z) || {}).ja; if (!zj || zj === 'unknown') continue; for (const [n, [lo, hi, sk, sg]] of m) for (const x of new Set(sk.map(skName))) if (blue.has(x)) { const o = put(x), c = o.mob || (o.mob = new Map()), e = c.get(n) || [999, 0, new Map(), []]; if (hi) { e[0] = Math.min(e[0], lo); e[1] = Math.max(e[1], hi); e[3] = lvSeg(e[3], sg); } e[2].set(z, [hi ? lo : 999, zj]); c.set(n, e); } }
  let blueP = 0;
  for (const [x, o] of byBlue) {
    const f = path.join(SITE, 'spell', blue.get(x) + '.html'); if (!fs.existsSync(f)) continue; const h = fs.readFileSync(f, 'utf8'), at = h.search(/<h2[^>]*>青魔道士がLv/); if (at < 0) throw new Error('青魔法のページの形が変わった：' + f); if (h.includes('id="learn"')) continue; /* 覚えられる敵の一覧（src/blue_acq.json）がもうあるページには重ねない */
    const fam = [...o.f], nf = [...(o.nf || [])].filter(d => !o.f.has(d)), nms = [...o.nm.values()].sort((p, q) => (((!p[3].lvw && p[3].lv) || [999])[0] - ((!q[3].lvw && q[3].lv) || [999])[0]) || p[2].localeCompare(q[2], 'ja'));
    const one = ([z, n, zj, v]) => (mapZ.has(z) ? `<a href="${BASE}maps/${z}.html#r-${encodeURIComponent('nm-' + nmSlug(n))}">${esc(n)}</a>` : esc(n)) + `<small>（${v.lv && !v.lvw ? `Lv${v.lv[0]}${v.lv[1] !== v.lv[0] ? `〜${v.lv[1]}` : ''}・` : ''}${esc(zj)}）</small>`, cut = nms.length > 15;
    const mb = [...(o.mob || [])].sort((p, q) => p[1][0] - q[1][0] || p[1][1] - q[1][1] || p[0].localeCompare(q[0])), mone = ([n, [, hi, zs, sg]]) => { const l = [...zs].sort((p, q) => p[1][0] - q[1][0] || p[0] - q[0]); return `${esc(n)}<small>（${hi ? lvText(sg) + '・' : ''}${l.slice(0, 2).map(([z, [, zj]]) => (mapZ.has(z) ? `<a href="${BASE}maps/${z}.html">${esc(zj)}</a>` : esc(zj))).join('／')}${l.length > 2 ? ` ほか${l.length - 2}` : ''}）</small>`; }, mcut = mb.length > 15;
    const sec = `<h2 id="learn">同じ名前の技を使うモンスター</h2>${fam.length ? `<p><b>系統：</b>${fam.map(a).join('・')}</p>` : ''}${nf.length ? `<p>${fam.length ? '<b>ほかに、NMが使う系統：</b>' : '<b>NMが使う系統：</b>'}${nf.map(a).join('・')}</p>` : ''}${mb.length ? `<p><b>ふつうの敵（レベル順）：</b>${mb.slice(0, mcut ? 12 : 15).map(mone).join('・')}</p>${mcut ? `<details class="abmore"><summary>残りの${mb.length - 12}種類を見る</summary>${mb.slice(12).map(mone).join('・')}</details>` : ''}` : ''}${nms.length ? `<p><b>NM：</b>${nms.slice(0, cut ? 12 : 15).map(one).join('・')}</p>${cut ? `<details class="abmore"><summary>残りの${nms.length - 12}体を見る</summary>${nms.slice(12).map(one).join('・')}</details>` : ''}` : ''}<p class="note">青魔法は、敵がその技を使った後に、その敵を倒すと覚えることがあります（メインジョブが青魔道士の時）。有志が公開しているゲームのデータに記録がある相手だけなので、ほかにもいることがあります。</p>`;
    fs.writeFileSync(f, h.slice(0, at) + sec + h.slice(at)); blueP++;
  }
  if (blueP < 80) throw new Error('覚える相手を足せた青魔法が少なすぎる：' + blueP);
  if (link < 500) throw new Error('系統のページへの入口が少なすぎる：' + link);
  return { count: list.length, thin, link, blueN: blueN + '／ページ' + blueP, urls, tile: tile(`${BASE}mob/index.html`, 'モンスターの系統（弱点・技・NM）', list.length, '系', 'ex hot') + det.tile };
}
