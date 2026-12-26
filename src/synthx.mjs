// 合成の「できる数」「要る特殊技法（だいじなもの）」「合成分解」（2026-12-25・Addness fc1958b6）
// 元：data/synth.json・data/desynth.json（fetch.mjs。r.q＝NQ・HQ1・HQ2・HQ3 の数、r.ki＝だいじなものの番号）。外のウィキから足したレシピは src/wikisynth.mjs が同じ形にそろえる
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
const CR = ['木工', '鍛冶', '彫金', '裁縫', '革細工', '骨細工', '錬金術', '調理'];
const lv = v => (v > 0 && v < 200 ? v : '?'), n4 = r => (r.q || []).length === 4 && r.q.every(x => x > 0 && x < 100);
export const topSkill = r => Object.entries(r.skills).sort((a, b) => (b[1] < 200 ? b[1] : 0) - (a[1] < 200 ? a[1] : 0))[0] || ['', 0];
export function synthX({ DATA, esc, BASE, iname, ilink }) {
  const f = path.join(DATA, 'desynth.json'), D = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [], KI = readLua(path.join(DATA, 'key_items.lua'));
  const FX = JSON.parse(fs.readFileSync(new URL('./ki_fx.json', import.meta.url), 'utf8')), kin = i => (KI.get(i) || {}).ja || '';
  // 元データに無い品の分解は、外のウィキ（src/wiki_synth.json の desynth）から※付きで足す
  // 両方にある品は、NQ〜HQ3の品と数を比べ、違う時はウィキの方も altR としてページに並べる（どちらが正しいかは決められないため・2026-12-26）。名前が同じで番号だけ違う品（堀ブナ 4401・5789）は同じと見る
  const full = r => r.hq.reduce((a, h, i) => [...a, h || a[i]], [r.result]);
  { const has = new Set(D.map(r => r.ings[0][0])), by = new Map();
    for (const r of JSON.parse(fs.readFileSync(new URL('./wiki_synth.json', import.meta.url), 'utf8')).desynth || []) {
      const w = r, k = r.ings[0][0]; if (!has.has(k)) D.push({ ...w, wiki: true }); else { if (!by.has(k)) by.set(k, []); by.get(k).push(w); }
    }
    const sig = r => full(r).map(iname).join() + '|' + (r.q || []).join(), near = (a, b) => full(a).filter((x, i) => x === full(b)[i]).length;
    for (const r of D) { const l = (by.get(r.ings[0][0]) || []).filter(w => w.crystal === r.crystal); if (r.wiki || !l.length || l.some(w => sig(w) === sig(r))) continue; r.altR = l.slice().sort((a, b) => near(b, r) - near(a, r))[0]; } }
  const W = r => (r.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : ''), WN = '※は外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）から。';
  const from = new Map(), to = new Map(), put = (m, k, r) => { if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(r)) m.get(k).push(r); };
  for (const r of D) { put(from, r.ings[0][0], r); for (const x of [r.result, ...r.hq]) if (x) put(to, x, r); }
  // できる物と数。続けて同じ物・同じ数は「HQ2・HQ3」とまとめる。数の分からない物（外のウィキの一部）は名前だけ
  const steps = r => { const ids = r.hq.reduce((a, h) => (a.push(h || a[a.length - 1]), a), [r.result]), out = []; ids.forEach((id, i) => { const q = n4(r) ? r.q[i] : i ? 0 : (r.q || [0])[0], p = out[out.length - 1]; if (p && p.id === id && (p.q === q || !q)) p.t.push(i); else out.push({ id, q, t: [i] }); }); return out; };
  const T = ['NQ', 'HQ1', 'HQ2', 'HQ3'], x = (id, q, link) => link(id) + (q > 1 ? ` ×${q}` : '');
  const alt = r => (r.alt ? `<br><span class="nl">できる数は資料で違います（外のウィキ：${[...new Set(r.alt)].join('・')}）</span>` : '');
  const out = (r, link = ilink) => out0(r, link) + alt(r) + (r.altR ? `<br><span class="nl">資料で違います。外のウィキでは ${out0(r.altR, link).replace(/^→ /, '')}</span>` : '');
  const out0 = (r, link) => { const s = steps(r); if (s.length === 1) return `→ ${x(s[0].id, s[0].q, link)}${n4(r) ? '（HQでも同じ）' : ''}`; return '→ ' + s.map(o => `${o.t.map(i => T[i]).join('・')}：${x(o.id, o.q, link)}`).join('　'); };
  const ki = r => (r.ki ? `<span class="bd il">要る技法：<a href="${BASE}synth/special.html#k${r.ki}">${esc(kin(r.ki))}</a></span>` : '');
  const sk = r => Object.entries(r.skills).sort((a, b) => lv(b[1]) - lv(a[1])).map(([k, v]) => `${esc(k)}${lv(v)}`).join('・') || 'スキルなし';
  const cry = r => esc(iname(r.crystal));
  const more = (l, n = 12) => `<ul class="acq">${l.slice(0, n).join('')}</ul>${l.length > n ? `<details><summary>残りの${l.length - n}件も見る</summary><ul class="acq">${l.slice(n).join('')}</ul></details>` : ''}`;
  const NOTE = '<p class="note">分解は、品を1つだけ使って合成し、素材に戻す事です。失敗すると、品を失う事があります。数値は参考です。</p>';
  // この品を分解すると取れる物
  const fromHtml = id => { const l = from.get(id); return l ? `<h2 id="desynth">合成分解で取れる物</h2>${l.map(r => `<div class="recipe"><div class="rq"><span class="bd">分解</span>${r.wiki ? '<span class="bd" title="外のウィキから">※ウィキ</span>' : ''}${Object.entries(r.skills).map(([k, v]) => `<span class="bd">${esc(k)} ${lv(v)}</span>`).join('')}<span class="bd">${cry(r)}</span></div><div class="ro">${out(r)}</div></div>`).join('')}<p class="note">この品1つと${cry(l[0])}で合成すると、素材に戻せます。失敗すると、品を失う事があります。数値は参考です。${l.some(r => r.wiki) ? '「※ウィキ」は、元データに無いため外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）から足した物です。' : ''}<a href="${BASE}synth/desynth.html">合成分解の一覧</a></p>` : ''; };
  // この素材が取れる分解
  const toHtml = id => { const l = (to.get(id) || []).slice().sort((a, b) => (topSkill(a)[1] >= 200) - (topSkill(b)[1] >= 200) || topSkill(a)[1] - topSkill(b)[1]); return l.length ? `<h2 id="desynth2">この品が取れる合成分解 <span class="cnt">${l.length}通り</span></h2>${more(l.map(r => { const s = steps(r).filter(o => o.id === id), all = s.length === steps(r).length; return `<li><b>${ilink(r.ings[0][0])}</b>${W(r)}（${sk(r)}・${cry(r)}）${all && s.length === 1 ? (s[0].q > 1 ? ` ×${s[0].q}` : '') : `：${s.map(o => o.t.map(i => T[i]).join('・') + (o.q ? `で${o.q}個` : '')).join('、')}`}</li>`; }))}${l.some(r => r.wiki) ? NOTE.replace('</p>', WN + '</p>') : NOTE}` : ''; };
  return { W, WN, out, ki, sk, D, from, to, fromHtml, toHtml, kin, fx: i => FX[i] || '', lv, CR, more, NOTE, cry };
}
// 一覧のページ2枚：合成分解（synth/desynth.html）・特殊技法（synth/special.html）
export function writeSynthX({ X, synth, items, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, ilink, iname, hasPage }) {
  const urls = [], w = (rel, h) => { fs.mkdirSync(path.join(SITE, 'synth'), { recursive: true }); fs.writeFileSync(path.join(SITE, rel), h); urls.push(`${ORIGIN}/${rel}`); };
  const KEY = { 木工: 'wood', 鍛冶: 'smith', 彫金: 'gold', 裁縫: 'cloth', 革細工: 'leather', 骨細工: 'bone', 錬金術: 'alchemy', 調理: 'cook' };
  const links = `<p class="same">${X.CR.map(c => `<a href="${BASE}synth/${KEY[c]}.html">${c}のレシピ</a>`).join('')}<a href="${BASE}craftguild.html">合成ギルドと昇級試験</a></p>`;
  const crumb = t => `<p class="crumb"><a href="${BASE}">トップ</a> › 合成 › ${t}</p>`;
  if (X.D.length) {
    const g = new Map(X.CR.map(c => [c, []])); for (const r of X.D) if (items.get(r.ings[0][0]) && items.get(r.result)) g.get((Object.entries(r.skills).sort((a, b) => (b[1] < 200 ? b[1] : 0) - (a[1] < 200 ? a[1] : 0))[0] || ['木工'])[0]).push(r);
    const top = r => { const v = topSkill(r)[1]; return v > 0 && v < 200 ? v : 999; }; let n = 0; for (const l of g.values()) { l.sort((a, b) => top(a) - top(b) || a.ings[0][0] - b.ings[0][0]); n += l.length; }
    const nz = [...g].filter(([, l]) => l.length), rel = 'synth/desynth.html';
    w(rel, head(`合成分解の一覧（${n}件）｜どの品から何の素材が取れるか｜${SITE_SHORT}`, `FF11の合成分解${n}件。分解する品、要る合成スキル、クリスタル、NQ・HQで取れる素材と数を、ギルドごとにスキルの低い順で。`, `${ORIGIN}/${rel}`)
      + `<main class="wide">${crumb('合成分解')}<h1>合成分解の一覧 <span class="cnt">${n}件</span></h1><p class="lead">合成分解は、装備などの品1つとクリスタルで合成し、素材に戻す事です。多くは${ilink(4100)}を使います。取れる素材と数は、HQになると変わる物があります。</p>
<nav class="catnav"><div><span class="lbl">スキル</span>${nz.map(([c, l]) => `<a href="#d-${KEY[c]}">${c}<span>${l.length}</span></a>`).join('')}</div></nav>
${nz.map(([c, l]) => `<h2 id="d-${KEY[c]}">${c} <span class="cnt">${l.length}件</span></h2><div class="tbl simple2"><div class="r h"><div class="c-n">分解する品（要るスキル）</div><div class="c-fx">取れる物</div></div>${l.map(r => `<div class="r"><div class="c-n">${ilink(r.ings[0][0])}${X.W(r)}<small>${X.sk(r)}・${X.cry(r)}</small></div><div class="c-fx">${X.out(r).replace(/^→ /, '')}</div></div>`).join('')}</div>`).join('')}
<p class="note">失敗すると、品を失う事があります。「?」は、要るスキルが分かっていない物です。元は有志が公開しているデータで、数値は参考です。2つの資料で取れる物や数が違う品は、両方を書いています。${X.WN}</p>${links}</main>` + foot);
  }
  const by = new Map(); for (const r of synth) if (r.ki && items.get(r.result)) { if (!by.has(r.ki)) by.set(r.ki, []); by.get(r.ki).push(r); }
  // からくりの部品は「品」と「付けた状態」で番号が2つあるので、名前・クリスタル・素材が同じレシピは1つにする（品のほうを残す・2026-12-27）
  for (const [k, l] of by) { const s = new Set(); by.set(k, l.slice().sort((a, b) => (a.wiki ? 1 : 0) - (b.wiki ? 1 : 0)).filter(r => { const n = [(items.get(r.result) || {}).ja, r.crystal, r.ings.map(x => x.join('x')).sort().join(',')].join('|'); return s.has(n) ? false : s.add(n); })); }
  if (by.size) {
    const main = l => { const m = new Map(); for (const r of l) { const c = topSkill(r)[0]; m.set(c, (m.get(c) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1])[0][0]; };
    const l = [...by].sort((a, b) => X.CR.indexOf(main(a[1])) - X.CR.indexOf(main(b[1])) || a[0] - b[0]), n = l.reduce((s, [, a]) => s + a.length, 0), rel = 'synth/special.html';
    for (const [, a] of l) a.sort((p, q) => topSkill(p)[1] - topSkill(q)[1] || p.result - q.result);
    w(rel, head(`合成の特殊技法の一覧（${l.length}種）｜だいじなものが要るレシピ${n}件｜${SITE_SHORT}`, `FF11の合成で、だいじなもの（${l.slice(0, 4).map(([k]) => X.kin(k)).join('・')}など）を持っていないと作れないレシピ${n}件。技法ごとに、何ができるか、どこでもらうか、素材とできる数。`, `${ORIGIN}/${rel}`)
      + `<main class="wide">${crumb('特殊技法')}<h1>合成の特殊技法の一覧 <span class="cnt">${l.length}種・${n}件</span></h1><p class="lead">レシピの中には、だいじなものを持っていないと作れない物があります。多くは、ギルドポイントと交換してもらいます（職人ランクが「下級職人」になってから。ポイントは、貯めたギルドの物にしか使えません）。技法ごとに、作れる物と素材をまとめました。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">技法（だいじなもの）</div><div class="c-fx">できる事</div></div>${l.map(([k, a]) => `<div class="r"><div class="c-n"><a href="#k${k}">${esc(X.kin(k))}</a><small>${main(a)}・${a.length}件</small></div><div class="c-fx">${esc(X.fx(k)) || '—'}</div></div>`).join('')}</div>
${l.map(([k, a]) => `<h2 id="k${k}">${esc(X.kin(k))} <span class="cnt">${a.length}件</span></h2>${X.fx(k) ? `<p>${esc(X.fx(k))}</p>` : ''}<div class="tbl simple2"><div class="r h"><div class="c-n">できる物（合成スキル）</div><div class="c-fx">素材</div></div>${a.map(r => `<div class="r"><div class="c-n">${X.out(r).replace(/^→ /, '').replace(/（HQでも同じ）/, '')}<small>${X.sk(r)}</small></div><div class="c-fx">${X.cry(r)}・${r.ings.map(([i, q]) => ilink(i) + (q > 1 ? ` ×${q}` : '')).join('、')}</div></div>`).join('')}</div>`).join('')}
<p class="note">数値は参考です。ギルドポイントの交換先は<a href="${BASE}guild.html">ギルドの一覧</a>と<a href="${BASE}ki/permanent.html">だいじなものの一覧</a>にもあります。</p>${links}</main>` + foot);
  }
  return { urls, desynth: X.D.length, special: by.size };
}
