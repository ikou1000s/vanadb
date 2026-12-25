// 免罪符と解呪：abjuration.html と、品のページの「解呪でできる装備」（2026-12-25・Addness fc1958b6）
// 元：src/abjuration.json（tools/abjuration/make.mjs）。[免罪符, 呪われた品, HQの品, 装備, HQの装備]。122組とも、ゲーム内の説明文「『◯◯』の解呪に必要」と一致
import fs from 'node:fs'; import path from 'node:path';
const L = JSON.parse(fs.readFileSync(new URL('./abjuration.json', import.meta.url), 'utf8')), USE = new Map(), MADE = new Map(), add = (m, k, v) => { if (!m.has(k)) m.set(k, []); const l = m.get(k); if (!l.some(x => x[0] === v[0] && x[1] === v[1])) l.push(v); };
for (const [a, n, h, rn, rh] of L) { for (const [c, r] of [[n, rn], [h, rh]]) { add(USE, a, [c, r]); add(USE, c, [a, r]); add(MADE, r, [a, c]); } }
const WHERE = '北サンドリアの大聖堂にいる Alphollon C Meriard';
export function abjUse(id, { items, esc, BASE, known }) { // known：入手方法の節に、もう解呪の話が出ているか
  const il = i => { const it = items.get(i); if (!it) throw new Error('免罪符：品が無い ' + i); return `<a href="${BASE}item/${i}.html">${esc(it.ja)}</a>`; }, more = `<p class="note"><a href="${BASE}abjuration.html">免罪符の一覧</a>で、ほかの部位も見られます。</p>`;
  const u = USE.get(id); if (u) return `<h2 id="abj">解呪でできる装備 <span class="cnt">${u.length}品</span></h2><p>${WHERE} に、2つを一緒に渡します。</p><ul class="acq">${u.map(([x, r]) => `<li>この品 ＋ ${il(x)} → <b>${il(r)}</b></li>`).join('')}</ul>${more}`;
  const m = MADE.get(id); if (m && !known(id)) return `<h2 id="abj">解呪で手に入れる</h2><ul class="acq">${m.map(([a, c]) => `<li>${il(a)} ＋ ${il(c)}</li>`).join('')}</ul><p class="note">${WHERE} に、2つを一緒に渡します。<a href="${BASE}abjuration.html">免罪符の一覧</a></p>`;
  return '';
}
export function writeAbjuration({ SITE, items, JOB_LIST, acqText, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const it = i => items.get(i), il = i => `<a href="${BASE}item/${i}.html">${esc(it(i).ja)}</a>`, S = new Map(); for (const r of L) { const [k, p] = it(r[0]).ja.split('：'); if (!S.has(k)) S.set(k, []); S.get(k).push([p || '', r]); }
  const pre = l => { let p = l[0]; for (const x of l) while (!x.startsWith(p)) p = p.slice(0, -1); return p; }, lv = x => (x.item_level ? 200 + x.item_level : x.level || 0), lt = x => (x.item_level ? `IL${x.item_level}` : `Lv${x.level}`);
  const G = [...S].filter(([, l]) => l[0][0]).map(([k, l]) => { const g = l.map(([, r]) => it(r[3])), n = [0, 1, 2, 3, 4].map(o => pre(g.filter((_, i) => i !== o).map(x => x.ja))).sort((a, b) => b.length - a.length)[0], h = l.map(([, r]) => it(r[4]).ja), hn = [0, 1, 2, 3, 4].map(o => pre(h.filter((_, i) => i !== o))).sort((a, b) => b.length - a.length)[0]; return { k, l, n, hn, lv: Math.max(...g.map(lv)), lt: [...new Set(g.map(lt))].join('〜'), jobs: JOB_LIST.filter(j => g[0].jobs & (1 << j.id)).map(j => j.jas || j.ja) }; }).sort((a, b) => b.lv - a.lv);
  const etc = [...S].filter(([, l]) => !l[0][0]), id = i => 'g' + (i + 1), src = i => esc(acqText(i, true).replace(/^入手：|。$/g, '') || '下の品のページへ');
  const rows = l => `<div class="tbl simple2"><div class="r h"><div class="c-n">免罪符と、手に入る所</div><div class="c-fx">一緒に渡す品 → もらえる装備</div></div>${l.map(([, r]) => `<div class="r"><div class="c-n"><b>${il(r[0])}</b><small>${src(r[0])}</small></div><div class="c-fx"><div>${il(r[1])} → <b>${il(r[3])}</b></div>${r[2] !== r[1] ? `<div>${il(r[2])} → <b>${il(r[4])}</b></div>` : ''}</div></div>`).join('')}</div>`;
  const rel = 'abjuration.html', html = head(`免罪符の一覧（${S.size}系統）｜呪われた装備の解呪と、もらえる装備の対応表｜${SITE_SHORT}`, `FF11の免罪符${L.length}種の対応表。どの免罪符と、どの呪われた品を渡すと、どの装備になるか。${G.slice(0, 6).map(g => g.n).join('・')}など${G.length}系統を、部位ごとにHQまで並べました。免罪符を落とす敵も載せています。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 免罪符</p><h1>免罪符の一覧 <span class="cnt">${S.size}系統・${L.length}種</span></h1>
<p class="lead">免罪符と、対になる「呪われた品」の2つを渡すと、装備になります。どれとどれを渡すかを、系統ごとに並べました。性能を見比べるのは<a href="${BASE}gear/abjuration.html">免罪装備の一覧</a>が便利です。</p>
<h2 id="how" data-a="解呪・解呪のやり方・アブジュレーション・免罪符の使い方・Alphollon C Meriard">解呪のやり方</h2>
<ol><li>免罪符を手に入れる。</li><li>対になる品を用意する。多くは合成で作れて、HQができると、もらえる装備もHQになります。</li><li>${WHERE} に、2つを一緒に渡す。</li></ol>
<nav class="catnav"><div><span class="lbl">もらえる装備</span>${G.map((g, i) => `<a href="#${id(i)}">${esc(G.filter(x => x.n === g.n).length > 1 ? `${g.n}（${g.k.replace('の免罪符', '')}）` : g.n)}</a>`).join('')}</div></nav>
${G.map((g, i) => `<h2 id="${id(i)}" data-a="${esc([g.k, g.n + '装備', g.hn !== g.n ? g.hn : ''].filter(Boolean).join('・'))}">${esc(g.k)} → ${esc(g.n)} <span class="cnt">${g.lt}</span></h2><p>装備できるジョブ：${g.jobs.map(esc).join('・')}</p>${rows(g.l)}`).join('\n')}
<h2 id="etc">飲み物と食べ物</h2>${rows(etc.flatMap(([, l]) => l))}
<p class="same"><a href="${BASE}gear/abjuration.html">解呪でもらえる装備の性能</a><a href="${BASE}gear/index.html">装備をまとめて探す</a><a href="${BASE}geas.html">ギアスフェット</a><a href="${BASE}popnm.html">品を渡して出すNM</a></p>
<p>エスカ-ル・オンのNMが落とす免罪符（深海・火星・武神など、IL119の装備になる物）は、ドメインポイント400との交換でも手に入ります。</p>
<p class="note">組み合わせは有志が公開しているゲームデータが元で、${L.length}組とも、ゲーム内の免罪符の説明文（「◯◯の解呪に必要」）と一致しました。落とす敵は、有志のデータと FFXIclopedia（<a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener" target="_blank">CC BY-SA 3.0</a>）が元です。リンバスの免罪装備は、<a href="${BASE}gear/absolved.html">別の一覧</a>にあります。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: L.length, names: G.map(g => g.k + '→' + g.n + '/' + g.hn), tile: tile(`${BASE}${rel}`, '免罪符の一覧', L.length, '免', 'ex') };
}
