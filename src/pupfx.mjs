// オートマトンのアタッチメント：マニューバの数（0〜3）ごとの効果の値（2026-12-25・Addness fc1958b6）
// 元：src/pup_fx.json（tools/pupfx/make.mjs。r＝[効果の名前, 0, 1, 2, 3]・of＝オプティックファイバーで強まる・ok＝外のウィキの表とも一致・w＝外のウィキの違う値・x＝外のウィキだけ・max＝最大HP・MP）
import fs from 'node:fs';
import { PUP_EL } from './puppet.mjs';
const D = JSON.parse(fs.readFileSync(new URL('./pup_fx.json', import.meta.url), 'utf8'));
const WK = '<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0';
export function pupFx({ items, esc, BASE }) {
  const of = id => D[((items.get(id) || {}).en || '').toLowerCase()];
  const html = id => { const o = of(id); if (!o) return '';
    return `<h2 id="mfx">マニューバの数ごとの効果</h2><div class="tw"><table class="grid"><tr><th>効果</th><th>0個</th><th>1個</th><th>2個</th><th>3個</th></tr>${o.r.map(([l, ...v]) => `<tr><th>${esc(l)}</th>${v.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>${o.max ? `<p>付けるだけで上がる分：${esc(o.max)}</p>` : ''}<p class="note">同じ属性のマニューバを重ねた数です。${o.of ? 'オプティックファイバーを付けると、さらに強まります。' : ''}${o.w ? `資料で値が違います（外のウィキ：${o.w.map(esc).join('・')}）。` : ''}${o.x ? `値は外のウィキ（${WK}）から。` : ''}数値は参考です。<a href="${BASE}items/automaton-effect.html">アタッチメントの効果の一覧</a></p>`; };
  return { of, html };
}
export function writePupFx({ P, pup, items, iname, head, foot, esc, BASE, ORIGIN, write, crumb, SITE_SHORT }) {
  const l = [...pup.by].filter(([id, v]) => v.slot === 3 && items.has(id) && P.of(id)).map(([id, v]) => ({ id, el: v.el.findIndex(n => n), n: Math.max(...v.el), o: P.of(id) })).filter(x => x.el >= 0);
  if (!l.length) return 0;
  // 同じ効果の段違い（II・III…）を並べる：効果の名前 → 品番
  const g = PUP_EL.map((e, i) => [e, l.filter(x => x.el === i).sort((a, b) => a.o.r[0][0].localeCompare(b.o.r[0][0], 'ja') || a.n - b.n || a.id - b.id)]).filter(([, x]) => x.length);
  const w = x => (x.o.w ? '<sup class="nl" title="資料で値が違う">※</sup>' : x.o.x ? '<sup class="nl" title="外のウィキから">＊</sup>' : '');
  write('items/automaton-effect.html', head(`アタッチメントの効果の一覧（${l.length}品）｜マニューバの数ごとの値｜からくり士｜${SITE_SHORT}`, `FF11のからくり士のオートマトン。アタッチメント${l.length}品の効果を、マニューバ0〜3個の時の値で比べられる表。属性と容量つき。`, `${ORIGIN}/items/automaton-effect.html`)
    + `<main class="wide">${crumb(`<a href="${BASE}items/automaton.html">オートマトン</a>`, 'アタッチメントの効果')}<h1>アタッチメントの効果の一覧 <span class="cnt">${l.length}品</span></h1><p class="lead">アタッチメントの効果は、同じ属性のマニューバを重ねるほど強くなります。0個から3個までの値を、属性ごとにまとめました。</p>
<nav class="catnav"><div><span class="lbl">属性</span>${g.map(([e, x], i) => `<a href="#e${i}">${e}<span>${x.length}</span></a>`).join('')}</div></nav>
${g.map(([e, x], i) => `<h2 id="e${i}">${e}の属性 <span class="cnt">${x.length}品</span></h2><div class="tw"><table class="grid"><tr><th>アタッチメント</th><th>容量</th><th>効果</th><th>0個</th><th>1個</th><th>2個</th><th>3個</th></tr>${x.map(p => p.o.r.map(([t, ...v], k) => `<tr>${k ? '' : `<th${p.o.r.length > 1 ? ` rowspan="${p.o.r.length}"` : ''}><a href="${BASE}item/${p.id}.html">${esc(iname(p.id))}</a>${w(p)}</th><td${p.o.r.length > 1 ? ` rowspan="${p.o.r.length}"` : ''}>${p.n}</td>`}<td>${esc(t)}</td>${v.map(y => `<td>${esc(y)}</td>`).join('')}</tr>`).join('')).join('')}</table></div>`).join('')}
<p class="note">数値は参考です。元は有志が公開しているデータで、外のウィキ（${WK}）の表と照らしました。※は2つの資料で値が違う物（品のページに両方を書いています）、＊は外のウィキだけにある値です。オプティックファイバーを付けると、多くの効果がさらに強まります。</p>
<p class="same"><a href="${BASE}items/automaton-element.html">オートマトンの部品を属性で探す</a><a href="${BASE}job/pup.html">からくり士</a></p></main>` + foot);
  return l.length;
}
