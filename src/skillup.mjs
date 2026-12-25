// 合成のスキル上げ向けのレシピ（synth/skillup.html）：素材が全部お店（ギル）で買える物。素材費と、できた品を店に売った時の額つき（2026-12-25・Addness fc1958b6）
// 元：合成（src/wikisynth.mjs・できる数 r.q）・お店（build.mjs の shopOf）・店売りの値段（lsb.sell）。毎日の組み立てで自動で変わる
import fs from 'node:fs'; import path from 'node:path';
const CR = [['木工', 'wood'], ['鍛冶', 'smith'], ['彫金', 'gold'], ['裁縫', 'cloth'], ['革細工', 'leather'], ['骨細工', 'bone'], ['錬金術', 'alchemy'], ['調理', 'cook']];
export function writeSkillUp({ synth, items, shopOf, sellOf, X, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, ilink, iname, zoneJaById }) {
  const buy = id => (shopOf.get(id) || []).filter(x => x[2] > 0).sort((a, b) => a[2] - b[2])[0], g = new Map(CR.map(([c]) => [c, []])), seen = new Set();
  for (const r of synth) { if (!items.get(r.result)) continue; const [c, lv] = Object.entries(r.skills).sort((a, b) => (b[1] < 200 ? b[1] : 0) - (a[1] < 200 ? a[1] : 0))[0] || []; if (!g.has(c) || !(lv > 0 && lv < 200) || Object.values(r.skills).some(v => !(v < 200))) continue;
    const key = r.result + '|' + r.ings.map(String).sort().join('/'); if (seen.has(key)) continue; seen.add(key);
    const b = r.ings.map(([i, n]) => [i, n, buy(i)]); if (b.some(x => !x[2])) continue;
    const cost = b.reduce((s, [, n, x]) => s + n * x[2], 0), q = (r.q || [1])[0] || 1, sell = (sellOf(r.result) || 0) * q; g.get(c).push({ r, lv, b, cost, q, sell }); }
  const n = [...g.values()].reduce((s, l) => s + l.length, 0); if (!n) return { urls: [], count: 0 };
  const urls = [], band = v => (v <= 100 ? Math.floor((v - 1) / 10) : 10), bj = k => (k === 10 ? '101〜' : `${k * 10 + 1}〜${k * 10 + 10}`);
  const nav = cur => `<nav class="catnav"><div><span class="lbl">スキル</span>${CR.filter(([c]) => g.get(c).length).map(([c, k]) => (k === cur ? `<b>${c}</b>` : `<a href="${BASE}synth/skillup-${k}.html">${c}<span>${g.get(c).length}</span></a>`)).join('')}</div></nav>`;
  for (const [c, k] of CR) { const l = g.get(c); if (!l.length) continue; l.sort((a, b) => a.lv - b.lv || a.cost - b.cost); const by = new Map(); for (const x of l) { const t = band(x.lv); if (!by.has(t)) by.set(t, []); by.get(t).push(x); }
    const cheap = [...by].map(([t, a]) => [t, a.slice().sort((p, q) => p.cost - q.cost)[0]]), rel = `synth/skillup-${k}.html`;
    const row = x => `<div class="r"><div class="c-lv">${x.lv}</div><div class="c-n">${ilink(x.r.result)}${x.q > 1 ? ` ×${x.q}` : ''}${X.W(x.r)}</div><div class="c-hq"><b>${x.cost.toLocaleString()}</b>ギル</div><div class="c-cr">${esc(iname(x.r.crystal).replace('のクリスタル', ''))}</div><div class="c-fx">${x.b.map(([i, m, s]) => `${ilink(i)}${m > 1 ? `×${m}` : ''} <span class="nl">${s[2].toLocaleString()}ギル・${esc(zoneJaById(s[1]) || '')}</span>`).join('、')}</div><div class="c-ot">${x.sell ? `<span class="nl">店売り</span> ${x.sell.toLocaleString()}ギル` : ''}${Object.entries(x.r.skills).filter(([s]) => s !== c).map(([s, v]) => `<br>${esc(s)}${v}`).join('')}${x.r.ki ? `<br><a href="${BASE}synth/special.html#k${x.r.ki}">${esc(X.kin(x.r.ki))}</a>` : ''}</div></div>`;
    fs.writeFileSync(path.join(SITE, rel), head(`${c}のスキル上げ｜素材が全部お店で買えるレシピ${l.length}件（素材費つき）｜${SITE_SHORT}`, `FF11の${c}のスキル上げに。素材が全部NPCのお店で買えるレシピ${l.length}件を、スキルの低い順に。1回分の素材費、買えるエリア、できた品を店に売った時の額つき。`, `${ORIGIN}/${rel}`)
      + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}synth/${k}.html">${c}のレシピ</a> › スキル上げ</p><h1>${c}のスキル上げ：素材が全部お店で買えるレシピ <span class="cnt">${l.length}件</span></h1><p class="lead">競売を使わず、NPCのお店だけで素材がそろうレシピです。スキルの低い順、同じスキルなら素材費の安い順に並べています。</p>${nav(k)}
<h2 id="cheap">スキルの帯ごとの、いちばん安いレシピ</h2><div class="tbl simple2"><div class="r h"><div class="c-n">スキル</div><div class="c-fx">レシピと1回分の素材費</div></div>${cheap.map(([t, x]) => `<div class="r"><div class="c-n">${bj(t)}</div><div class="c-fx">${ilink(x.r.result)}（${c}${x.lv}${Object.entries(x.r.skills).filter(([s]) => s !== c).map(([s, v]) => `・${s}${v}`).join('')}）　<b>${x.cost.toLocaleString()}</b>ギル</div></div>`).join('')}</div>
<nav class="bands">${[...by].map(([t, a]) => `<a href="#s${t}">${bj(t)}<span>${a.length}</span></a>`).join('')}</nav>
<div class="tbl synth"><div class="r h"><div class="c-lv">スキル</div><div class="c-n">できる物</div><div class="c-hq">素材費（1回）</div><div class="c-cr">クリスタル</div><div class="c-fx">素材（1個の値段・買えるエリア）</div><div class="c-ot">店に売ると・ほかに要る物</div></div>${[...by].map(([t, a]) => `<div class="band" id="s${t}">スキル${bj(t)} <span>${a.length}件</span></div>${a.map(row).join('')}`).join('')}</div>
<p class="note">素材費は、いちばん安いお店の値段の合計です。クリスタルの代金は入っていません。値段は国の順位や名声で変わり、ギルドの店は開いている時間と在庫があります。店に売る額は、NQでできた数の分で、名声などで変わります。お店の値段の一部も外のウィキからで、古い場合があります。数値は参考です。${X.WN}</p><p class="same"><a href="${BASE}synth/${k}.html">${c}のレシピを全部見る</a><a href="${BASE}craftguild.html">合成ギルドと昇級試験</a><a href="${BASE}synth/special.html">合成の特殊技法</a></p></main>` + foot);
    urls.push(`${ORIGIN}/${rel}`); }
  return { urls, count: n, per: CR.map(([c]) => c + g.get(c).length).join('・'), g };
}
