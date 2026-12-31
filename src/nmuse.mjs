// 品のページの「使い道」：渡すと出るNM（アビセア・ギアスフェット）と、強化できる装備（ウォンテッドの素材）。「+1」の装備には作り方（2026-12-25・Addness fc1958b6）
// 元は src/wanted.json・src/geas.json・src/abyssea_nm.json（一覧のページと同じ）
import fs from 'node:fs';
import path from 'node:path';
import { slug } from './nmlists.mjs';
import { ZONES } from './garrison.mjs';
import { mobFix } from './mobfix.mjs';
import { LINES } from './znm.mjs';
import { orvailNms, orvailId, popTx } from './orvail.mjs';
export const need = cl => (cl < 99 ? [3, 1000] : cl < 119 ? [30, 5000] : [50, 10000]); // 「+1」に要る素材の数とユニティポイント
// 1体ずつ書いた出し方（src/nmhand.json）のうち、品を渡す物を「品とNM」の形にする（popnm.html と、品のページの「使い道」で使う・2026-12-25）
export function handTrig({ ROOT, items }) {
  const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')), by = new Map(), ap = J('mob_apos.json'), k = (z, n) => z + '|' + n.toLowerCase().replace(/[^a-z0-9]/g, ''), have = new Set(J('qmpop.json').map(x => k(x.z, x.en))); for (const [id, x] of items) if (x.ja && !by.has(x.ja)) by.set(x.ja, id);
  return J('nmhand.json').filter(x => /\[\[/.test(x.h) && /渡/.test(x.h) && !have.has(k(x.z, x.en))).map(x => { const t = x.h.replace(/\[\[|\]\]/g, ''), m = /^\[\[[^\]]+\]\]を(?:、)?(.*)“\?\?\?”(?:（(.+?)）)?に渡す$/.exec(x.h);
    return { z: x.z, en: ap[x.en] || x.en, it: [...x.h.matchAll(/\[\[(.+?)\]\](\d+)?(?:個|つ)?/g)].map(m => [by.get(m[1]), +(m[2] || 1)]), note: m ? (m[2] ? `“???”の場所：${m[2]}` : m[1] ? `${m[1]}“???”` : '') : t }; });
}
// 呼べるNMが落とす物：公開データと外のウィキのドロップ（mobsData.drops）を「エリア番号|名前」で引く。装備を先に、部位とLvを付ける（2026-12-26）
const DKEY = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
export function nmUse({ ROOT, zoneJa, items: IT, drops = {}, zones = new Map(), mobName = x => x, hasPage = () => false, slotOf = () => '' }) {
  const dz = new Map(), zJa = new Map(), wearI = i => ['Weapon', 'Armor'].includes((IT.get(i) || {}).category); for (const [z, x] of zones) if (x.ja) { if (!zJa.has(x.ja)) zJa.set(x.ja, []); zJa.get(x.ja).push(z); }
  for (const [id, l] of Object.entries(drops)) for (const v of l) { const q = v[1] + '|' + DKEY(mobName(v[0])); if (!dz.has(q)) dz.set(q, new Map()); if (!dz.get(q).has(+id)) dz.get(q).set(+id, !!v[4]); }
  const dropLine = (x, self, { items, esc, BASE }) => { const m = new Map(); for (const z of typeof x.zi === 'number' ? [x.zi] : zJa.get(x.z) || []) for (const [i, w] of dz.get(z + '|' + DKEY(mobName(x.n))) || []) if (!m.has(i)) m.set(i, w);
    const l = [...m].filter(([i]) => i !== self && hasPage(i) && (items.get(i) || {}).ja).sort((a, b) => wearI(b[0]) - wearI(a[0])); if (!l.length) return '';
    return `<div class="nl">落とす物：${l.slice(0, 8).map(([i, w]) => { const e = items.get(i), t = wearI(i) ? [slotOf(e), e.item_level ? `IL${e.item_level}` : `Lv${e.level}`].filter(Boolean).join('・') : ''; return `<a href="${BASE}item/${i}.html">${esc(e.ja)}</a>${t ? `（${t}）` : ''}${w ? '※' : ''}`; }).join('、')}${l.length > 8 ? `、ほか${l.length - 8}品` : ''}</div>`; };
  const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')), pop = new Map(), mat = new Map(), made = new Map(), add = (m, id, x) => { if (typeof id !== 'number') return; if (!m.has(id)) m.set(id, []); m.get(id).push(x); };
  for (const r of J('wanted.json')) r.gear.forEach((g, i) => { if (!r.up[i]) return; for (const m of r.mat) { add(mat, m, [g, r.up[i], r.cl]); add(made, r.up[i], [g, m, r.cl, r.en]); } });
  const G = J('geas.json'); for (const r of G.l) for (const [id, q] of r.need) add(pop, id, { n: r.en, z: G.GR[r.g][0], h: 'geas.html#n-' + slug(r.en), q, any: r.any });
  for (const x of J('abyssea_nm.json')) for (const id of x.it) add(pop, id, { n: mobFix(x.show || x.en), z: zoneJa(x.z), zi: x.z, h: `abyssea-nm.html#z${x.z}-${slug(x.en)}`, q: 1, more: x.it.length > 1 });
  const zn = new Set(LINES.flatMap(l => l[3].map(x => slug(x[2])))); for (const x of J('qmpop.json')) for (const [id, q] of x.it) add(pop, id, { n: mobFix(x.show || x.en), z: zoneJa(x.z), zi: x.z, h: zn.has(slug(x.en)) || x.en === 'Pandemonium Warden' ? 'znm.html' : 'popnm.html#p-' + slug(x.en), q, more: x.it.length > 1 && !x.or });
  for (const x of handTrig({ ROOT, items: IT })) for (const [id, q] of x.it) add(pop, id, { n: mobFix(x.show || x.en), z: zoneJa(x.z), zi: x.z, h: 'popnm.html#p-' + slug(x.en), q, more: x.it.length > 1 });
  const nm = (id, items) => (items.get(id) || {}).ja || '';
  return {
    use: (id, { items, esc, BASE }) => { const p = pop.get(id) || [], m = mat.get(id) || []; if (!p.length && !m.length) return ''; let h = '<h2 id="use">使い道</h2>';
      if (m.length) h += `<h3>「+1」にできる装備 <span class="cnt">${m.length}品</span></h3><ul class="acq">${m.map(([g, u, cl]) => `<li><b><a href="${BASE}item/${u}.html">${esc(nm(u, items))}</a></b> <span class="nl">（${esc(nm(g, items))}に、この素材${need(cl)[0]}個とユニティポイント${need(cl)[1].toLocaleString('en-US')}）</span></li>`).join('')}</ul>`;
      const any = p.filter(x => x.any), one = p.filter(x => !x.any); // 共通の品（どれか1つでよい品）は、エリアごとに1行にまとめる
      const dl = x => { const t = p.length > 12 ? '' : dropLine(x, id, { items, esc, BASE }); if (t) dn++; return t ? `<!--how-->${t}<!--/how-->` : ''; }; let dn = 0;
      if (p.length) h += `<h3>渡すと呼べるNM <span class="cnt">${p.length}体</span></h3><ul class="acq">${one.map(x => `<li><b><a href="${BASE}${x.h}">${esc(x.n)}</a></b> <span class="zn">${esc(x.z)}</span>${x.q > 1 ? ` <span class="nl">（${x.q}個）</span>` : ''}${x.more ? ' <span class="nl">（ほかの品も一緒に渡す）</span>' : ''}${dl(x)}</li>`).join('')}${[...new Set(any.map(x => x.z))].map(z => { const l = any.filter(x => x.z === z); return `<li><b><a href="${BASE}geas.html#any">ギアスフェットの一番下の強さのNM ${l.length}体</a></b> <span class="zn">${esc(z)}</span> <span class="nl">（どれを呼ぶ時も使える品の1つ${l[0].q > 1 ? `・${l[0].q}個` : ''}）</span></li>`; }).join('')}</ul>${dn ? '<!--how--><p class="note">落とす物は、有志の公開データと外のウィキ（※・FFXIclopedia・CC BY-SA 3.0）から。必ず落とすとは限りません。</p><!--/how-->' : ''}`;
      if (!/※/.test(h.replace(/<p class="note">[\s\S]*?<\/p>/g, ''))) h = h.replace('外のウィキ（※・FFXIclopedia', '外のウィキ（FFXIclopedia'); // ※の付いた物が無い時は、※の説明を出さない（12/26）
      return h; },
    made: (id, { items, esc, BASE }) => { const l = made.get(id); if (!l) return ''; return `<h3>強化で作る</h3><ul class="acq">${l.map(([g, m, cl, en]) => `<li><b><a href="${BASE}item/${g}.html">${esc(nm(g, items))}</a></b>に、<a href="${BASE}item/${m}.html">${esc(nm(m, items))}</a> ${need(cl)[0]}個とユニティポイント${need(cl)[1].toLocaleString('en-US')} <span class="nl">（素材は<a href="${BASE}wanted.html#w-${slug(en)}">ウォンテッドの${esc(en)}</a>から）</span></li>`).join('')}</ul>`; },
    size: [pop.size, mat.size, made.size],
  };
}
// 地図のページのNMの欄に出す「出し方」：'エリア番号|名前（key で整えた物）' → HTML。一覧のページ（ウォンテッド・ギアスフェット・アビセア・ヴォイドウォッチ）へ飛べる
export function nmHow({ ROOT, zones, items, keyItems, key, esc, BASE }) {
  const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')), M = new Map(), zid = new Map(); for (const z of zones) if (z.ja) { if (!zid.has(z.ja)) zid.set(z.ja, []); zid.get(z.ja).push(z.id); }
  const put = (ja, n, h) => { for (const z of typeof ja === 'number' ? [ja] : zid.get(ja) || []) { const k = z + '|' + key(n); M.set(k, M.has(k) ? M.get(k) + '。' + h : h); } }, a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, il = id => { const it = items.get(id); return it ? a(`item/${id}.html`, esc(it.ja)) : ''; }, kn = id => esc((keyItems.get(id) || {}).ja || '');
  for (const r of J('wanted.json')) put(r.zone, r.en, `${a('wanted.html#w-' + slug(r.en), 'ウォンテッド')}（CL${r.cl}）の目標を受けて呼び出す`);
  const G = J('geas.json'); for (const r of G.l) put(G.GR[r.g][0], r.en, `${a('geas.html#n-' + slug(r.en), 'ギアスフェット')}で、${r.any ? '共通の品のどれか1つ' : r.need.map(([id, q]) => (typeof id === 'number' ? il(id) : esc(id)) + (q > 1 ? `${q}個` : '')).join('・')}を渡して呼び出す`);
  for (const x of J('abyssea_nm.json')) { const t = x.it.length ? x.it.map(il).join('・') + 'を“???”に渡す' : x.ki.length ? `${x.ki.map(id => `「${kn(id)}」`).join('')}を持って${x.ki.every(id => /^三日月形の.*ジェイド$/.test(kn(id))) ? '、いる場所の近くで座って休む' : '“???”を調べる'}` : esc(x.how); /* ジェイドで出すNMは“???”を使わない（abyssea-nm.html の「NMの出し方」と同じ・2026-12-31） */ if (t) put(x.z, x.en, `${t}（${a(`abyssea-nm.html#z${x.z}-${slug(x.en)}`, '流れを見る')}）`); }
  for (const r of orvailNms) put(r[0], r[1], `${esc(popTx(r))}。場所は${esc(r[6])}。${a('nm-adoulin.html#' + orvailId(r[1]), '倒すと出る箱')}から${r[3].map(il).join('・')}`); // アドゥリンの新しいNM（2026-12-31）
  for (const x of J('voidwatch.json')) if (x.ki) put(x.zone, x.en, `${a(`voidwatch-nm.html#v${x.g}-${slug(x.en)}`, 'ヴォイドウォッチ')}で、「${kn(x.ki)}」を持って“Planar Rift”を調べる`);
  // バトルフィールドの敵：印章BF・皇国軍戦績BF・ENM・ガリスンのボス
  const bf = (ja, mobs, h) => { for (const m of new Set(mobs)) put(ja, m, h + 'に出る'); };
  for (const r of J('sealbf.json')) bf(r.zone, r.mobs, a('sealbf.html#o' + r.orb, `印章BF「${esc(r.ja)}」`));
  for (const r of J('isnm.json')) bf(r.zone, r.mobs, a('sealbf.html#k' + r.ki, `皇国軍戦績BF「${esc(r.ja)}」`));
  for (const r of J('itembf.json')) if (r.g !== 'event') bf(r.zone, r.mobs.filter(m => !/^(Earth|Water) Elemental$/.test(m)), a('sealbf.html#b-' + r.id, `バトルフィールド「${esc(r.ja)}」`));
  J('enm.json').forEach((g, i) => { for (const r of g.l) bf(r.zone, r.mobs, a('enm.html#g' + i, `ENM「${esc(r.ja)}」`)); });
  for (const [z, item, c, , boss] of ZONES) { const it = [...items].find(([, x]) => x.ja === item); put(z, boss, `${a('garrison.html#c' + c, 'ガリスン')}の最後のボス${it ? `（始めるには${il(it[0])}を渡す）` : ''}`); }
  // 花鳥風月：エリアは決めず、名前だけで引く（'*|名前'）
  const byJa = new Map(); for (const [id, x] of items) if (x.ja && !byJa.has(x.ja)) byJa.set(x.ja, id);
  for (const [, , , l] of LINES) for (const [, , en, trig] of l) if (byJa.has(trig)) M.set('*|' + key(en), `${a('znm.html', '花鳥風月')}のNM。${il(byJa.get(trig))}を“???”に渡す`);
  for (const x of J('qmpop.json')) if (!M.has(x.z + '|' + key(x.en)) && !M.has('*|' + key(x.en))) put(x.z, x.en, `${x.it.map(([id, q]) => il(id) + (q > 1 ? `${q}個` : '')).join(x.or ? 'か' : '・')}を“???”に渡す${x.note ? `（${esc(x.note)}）` : ''}`);
  // クエスト・ミッションの途中で出るNM（tools/nmlist/questnm.mjs）。ほかの出し方が分かっている物には足さない
  for (const x of J('questnm.json')) if (!M.has(x.z + '|' + key(x.en))) put(x.z, x.en, `${x.q[0] === 'quest' ? 'クエスト' : 'ミッション'}「${a(`${x.q[0]}/${x.q[1]}.html#n-${encodeURIComponent(x.q[2])}`, esc(x.q[2]))}」の途中で出る${x.it.length ? `（${x.it.map(il).join('・')}を“???”に渡す）` : ''}`);
  // コンテンツの敵（tools/nmlist/content.mjs）。鍵の頭に 'c|' を付け、地図のページでは「条件で出る」としか分からないNMにだけ使う
  const NY = a('mission/assault.html', 'アサルト') + 'の「ナイズル島踏査指令」';
  const CT = {
    ef: x => `遠征軍（コンクェストの任務）で、“Beastmen's Banner”（獣人旗）に触ると出る（${x.lv ? `レベル制限${x.lv}` : 'レベル制限なし'}）`,
    ny: x => x.k === 'boss' ? `${NY}で、${x.f.join('・')}層のどれかのボスになる` : x.k === 'nm' ? `${NY}で、${x.f.filter((_, i) => i % 2 === 0).map(f => `${f}〜${f + 18}層`).join('・')}にいることがある` : x.k === 'head' ? `${NY}で、目標が「敵のヘッドの駆逐」の層に1体だけ出る` : x.k === 'gear' ? `${NY}の途中の層に出る` : a('mission/assault.html', 'アサルト') + 'の「ナイズル島未開領域踏査指令」に出る',
    mi: () => `“Treasure Coffer”をカギを使わずに開けようとして、失敗すると出ることがある（${a('chest.html', '宝箱とカギ')}）`,
    bf: x => `${x.q[0] === 'quest' ? 'クエスト' : 'ミッション'}「${a(`${x.q[0]}/${x.q[1]}.html#n-${encodeURIComponent(x.q[2])}`, esc(x.q[2]))}」${x.more ? 'など' : ''}の戦闘に出る`,
    pet: x => `${esc(mobFix(x.by))}の手下`, camp: () => 'カンパニエバトルに出る', salv: () => 'サルベージの途中で出る', reive: () => 'レイヴに出る', delve: () => 'メナスインスペクターに出る',
  };
  // 1体ずつ書いた物（src/nmhand.json・2026-12-25。公開データの処理と用語辞典の記事の両方で条件を見た）。[[品名]] は品のページへのリンクにする
  const ql = q => `${q[0] === 'mission' ? 'ミッション' : 'クエスト'}「${a(`${q[0]}/${q[1]}.html#n-${encodeURIComponent(q[2])}`, esc(q[2]))}」で、`;
  const al = n => `${a('mission/assault.html', 'アサルト')}の「${a('mission/assault.html#n-' + encodeURIComponent(n), esc(n))}」で、`; // as：アサルトの作戦の名前
  for (const x of J('nmhand.json')) if (!x.h || /^[@{]|undefined/.test(x.h)) throw new Error('nmhand：出し方が文になっていない ' + x.z + ' ' + x.en); // 目印のまま残った物を公開しない（2026-12-27）
  for (const x of J('nmhand.json')) M.set('c|' + x.z + '|' + key(x.en), (x.q ? ql(x.q) : x.as ? al(x.as) : '') + esc(x.h).replace(/\[\[(.+?)\]\]/g, (_, n) => { if (!byJa.has(n)) throw new Error('nmhand：品名が無い ' + n); return il(byJa.get(n)); }));
  // 裏世界の敵（src/dynnm.json・tools/nmlist/dynnm.mjs・2026-12-27）。同じ文の敵を1件にまとめてある
  for (const x of J('dynnm.json')) for (const n of x.en) { const k = 'c|' + x.z + '|' + key(n); if (!M.has(k)) M.set(k, esc(x.h).replace(/\[\[(.+?)\]\]/g, (_, i) => { if (!byJa.has(i)) throw new Error('dynnm：品名が無い ' + i); return il(byJa.get(i)); })); }
  // 過去の世界の敵（src/pastnm.json・tools/nmlist/pastnm.mjs・2026-12-27）。{{ページ|文字}} はサイトの中のリンク
  for (const x of J('pastnm.json')) for (const n of x.en) { const k = 'c|' + x.z + '|' + key(n); if (!M.has(k)) M.set(k, (x.q ? `${x.q[0] === 'quest' ? 'クエスト' : 'ミッション'}「${a(`${x.q[0]}/${x.q[1]}.html#n-${encodeURIComponent(x.q[2])}`, esc(x.q[2]))}」で、` : '') + esc(x.h).replace(/\{\{([^|}]+)\|([^}]+)\}\}/g, (_, h, t) => a(h, t))); }
  for (const x of J('nmcontent.json')) { const k = x.z + '|' + key(x.en); if (!M.has('c|' + k)) M.set('c|' + k, CT[x.t](x)); }
  return M;
}
