// 店に売ると高い物の一覧（sell.html）：釣り・採集・栽培・ふつうの敵の落とし物・お店の素材だけでできる合成を、店売りの額で並べる（2026-12-25・Addness fc1958b6）
// 元：lsb.sell（店売りの基本の額）× lsb.fish・helm・mobs.drops・skillup。毎日の組み立てで自動で変わる
import fs from 'node:fs'; import path from 'node:path';
export function writeSellHigh({ lsb, items, helmOf, gardenOf, drops, fams, mobName, CHANCE_JA, HELM_JA, sku, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, ilink, zoneJaById, mapZs }) {
  const DOUBT = new Set([1985, 18355]); // もう1つの資料と額が大きく違う品（ヘルムモール 714⇔70・ハッシュバグナウ 1130⇔240）は載せない
  const sell = id => (DOUBT.has(id) ? 0 : lsb.sell[id] || 0), st = id => (items.get(id) || {}).stack || 1, f = n => n.toLocaleString(), zl = z => { const t = esc(zoneJaById(z) || '#' + z); return mapZs.has(z) ? `<a href="${BASE}maps/${z}.html">${t}</a>` : t; };
  const zs = (l, n = 4) => { const seen = new Set(), u = [...new Set(l)].filter(z => { const k = zoneJaById(z) || z; return seen.has(k) ? false : seen.add(k); }); /* 海賊の出る船は同じ名前の別エリア */ return u.slice(0, n).map(zl).join('・') + (u.length > n ? ` ほか${u.length - n}か所` : ''); };
  const price = id => `<b>${f(sell(id))}</b>ギル${st(id) > 1 ? `　<span class="nl">1スタック（${st(id)}個）${f(sell(id) * st(id))}</span>` : ''}`;
  // 左＝品と額、右＝ほかの欄（見出しつき）。スマホでは縦に積まれ、横に隠れる所が無い
  const tbl = (h, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${h[0]}・${h[1]}</div><div class="c-fx">${h.slice(2).join('・')}</div></div>${rows.map(r => `<div class="r"><div class="c-n">${r[0]}<div style="color:var(--gold);font-size:13px;font-weight:400">${r[1]}</div></div><div class="c-fx">${r.slice(2).map((c, i) => (h.length > 3 ? `<span class="nl">${h[i + 2]}</span> ${c}` : c)).join('<br>')}</div></div>`).join('')}</div>`;
  const S = [];
  const fish = lsb.fish.filter(x => sell(x.id) > 0 && x.where.length && items.get(x.id)).sort((a, b) => sell(b.id) - sell(a.id)).slice(0, 40); if (fish.length) S.push(['fish', '釣りで取れる物', `<p>スキルは、釣りの目安の数字です。エサと場所の細かい話は<a href="${BASE}fishing.html">釣りの一覧</a>へ。</p>` + tbl(['品', '店に売ると', 'スキル', '釣れる場所'], fish.map(x => [ilink(x.id), price(x.id), x.skill, zs(x.where.map(w => w[0]))])), fish.length]);
  for (const [t, ja] of Object.entries(HELM_JA)) { const l = [...helmOf].filter(([id, h]) => sell(id) > 0 && items.get(id) && h.some(x => x[0] === t)).sort((a, b) => sell(b[0]) - sell(a[0])).slice(0, 20); if (l.length) S.push(['h-' + t.toLowerCase(), `${ja}で取れる物`, tbl(['品', '店に売ると', '場所'], l.map(([id, h]) => [ilink(id), price(id), zs(h.filter(x => x[0] === t).map(x => x[1]))])), l.length]); }
  const gd = [...gardenOf].filter(([id]) => sell(id) >= 200 && items.get(id)).sort((a, b) => sell(b[0]) - sell(a[0])).slice(0, 20); if (gd.length) S.push(['garden', '栽培（植木鉢）で取れる物', tbl(['品', '店に売ると', '植える種'], gd.map(([id, s]) => [ilink(id), price(id), [...s.keys()].slice(0, 4).map(ilink).join('・') + (s.size > 4 ? ` ほか${s.size - 4}種` : '')])), gd.length]);
  // ふつうの敵（同じエリアに3体以上湧く物。ボス・召喚獣はNMの印が無いことがあるので、湧く数で見分ける）が「多い」以上で落とす物
  const norm = new Map(); for (const byZ of Object.values(fams)) for (const [z, l] of Object.entries(byZ)) for (const [n, lo, hi, , , , c = 0] of l) if (hi) { const k = z + '|' + mobName(n), o = norm.get(k); norm.set(k, o ? [Math.min(o[0], lo), Math.max(o[1], hi), o[2] + c] : [lo, hi, c]); }
  for (const [k, v] of norm) if (v[2] < 3) norm.delete(k); // 7つ目＝湧く数（5つ目は「襲う・リンク」の印。12/27まで取り違えて、襲わない敵などが抜けていた）
  if (norm.size < 1000) throw new Error('湧く数の分かる敵が少なすぎる（data/mobs.json の fams の7つ目）：' + norm.size);
  const ok = x => norm.get(x[1] + '|' + mobName(x[0]));
  const R = { always: 4, very_common: 3, common: 2 }, mob = Object.entries(drops).map(([id, l]) => [+id, l.filter(x => !x[3] && R[x[2]] && ok(x))]).filter(([id, l]) => l.length && sell(id) >= 100 && items.get(id)).sort((a, b) => sell(b[0]) - sell(a[0])).slice(0, 60);
  if (mob.length) S.push(['mob', 'ふつうの敵がよく落とす物', '<p>NMやボスは入れていません。同じエリアに3体以上いる敵が、「多い」以上の出やすさで落とす物だけです。</p>' + tbl(['品', '店に売ると', '落とす敵'], mob.map(([id, l]) => { const u = new Map(); for (const x of l.slice().sort((a, b) => R[b[2]] - R[a[2]])) { const k = mobName(x[0]); if (!u.has(k)) u.set(k, [x[2], [], 999, 0]); const o = u.get(k), v = ok(x); o[1].push(x[1]); o[2] = Math.min(o[2], v[0]); o[3] = Math.max(o[3], v[1]); } const a = [...u]; return [ilink(id), price(id), a.slice(0, 3).map(([n, [c, z, lo, hi]]) => `${esc(n)} <span class="nl">Lv${lo === hi ? lo : `${lo}〜${hi}`}・${CHANCE_JA[c]}</span> <span class="zn">${zs(z, 2)}</span>`).join('<br>') + (a.length > 3 ? `<br><span class="nl">ほか${a.length - 3}種</span>` : '')]; })), mob.length]);
  const cr = [...sku.g].flatMap(([c, l]) => l.filter(x => x.sell > x.cost && !DOUBT.has(x.r.result)).map(x => [c, x])).sort((a, b) => (b[1].sell - b[1].cost) - (a[1].sell - a[1].cost));
  if (cr.length) S.push(['craft', 'お店の素材だけで作って、店に売る物', '<p>素材が全部お店で買えて、できた品を店に売る額が素材費より高くなるレシピです。クリスタルの代金と、失敗した時の損は入っていません。</p>' + tbl(['できる物', '素材費（1回）', '店に売ると', '差', '合成'], cr.map(([c, x]) => [ilink(x.r.result) + (x.q > 1 ? ` ×${x.q}` : ''), '素材費 ' + f(x.cost) + 'ギル', f(x.sell) + 'ギル', `<b>+${f(x.sell - x.cost)}</b>`, Object.entries(x.r.skills).map(([s, v]) => esc(s) + v).join('・')])), cr.length]);
  const SA = { fish: '釣りの金策・釣り 金策・高く売れる魚・高く売れる釣り・魚を売る・高い魚・魚の値段', 'h-harvesting': '収穫の金策', 'h-excavation': '発掘の金策', 'h-logging': '伐採の金策', 'h-mining': '採掘の金策', 'h-clamming': '潮干狩りの金策', garden: '栽培の金策', mob: '敵を倒して金策・素材狩りの相手・狩り 金策', craft: '合成の金策・合成 金策・合成でもうかる物' }; // 節の呼び名（2026-12-30）
  const n = S.reduce((a, s) => a + s[3], 0), rel = 'sell.html';
  fs.writeFileSync(path.join(SITE, rel), head(`店に売ると高い物の一覧（${n}件）｜釣り・採集・敵の落とし物・合成の金策｜${SITE_SHORT}`, `FF11の金策に。釣り・採集・栽培・ふつうの敵の落とし物・お店の素材だけの合成で手に入る物を、NPCのお店に売った時の額の高い順に${n}件。競売を使わなくてもギルになる物です。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 店に売ると高い物</p><h1>店に売ると高い物の一覧 <span class="cnt">${n}件</span></h1><p class="lead">競売に出さなくても、NPCのお店に売るだけでギルになる物を、手に入れ方ごとに額の高い順でまとめました。素材によっては、競売に出した方が高く売れます。</p>
<nav class="catnav"><div><span class="lbl">入手</span>${S.map(([k, ja, , c]) => `<a href="#${k}">${ja}<span>${c}</span></a>`).join('')}</div><div><span class="lbl">決まり</span><a href="#ah">競売</a><a href="#post">宅配（ポスト）</a></div><div><span class="lbl">ほか</span><a href="#points">戦績・ポイントをギルに</a></div></nav>${S.map(([k, ja, h, c]) => `<h2 id="${k}"${SA[k] ? ` data-a="${SA[k]}"` : ''}>${ja} <span class="cnt">${c}件</span></h2>${h}`).join('')}
<h2 id="points" data-a="戦績 金策・戦績の金策・戦績をギルに・戦績 ギル・同盟戦績 金策・ベヤルド 金策・ユニティポイント 金策・ユニティポイント ギル・エミネンス 金策・ポイント 金策">戦績やポイントをギルに替える</h2>
${tbl(['ためる物', '目安', '替え方'], [
    ['同盟戦績（ベヤルド）', '競売の値段しだい', `東アドゥリン（J-10）の Runje Desaali から、${ilink(8798)}を1個1万ベヤルドで買い、競売に出します。店には売れません。`],
    ['ユニティポイント', '1ポイント＝10ギル', `10ポイントで${ilink(5945)}を1個もらい、店に売ります（1個${f(sell(5945))}ギル）。`],
    ['エミネンス', '1点＝およそ10ギル', 'エミネンスの交換でもらえる装備を、店に売ります。'],
  ])}
<p class="note">替え方と目安は「FF11用語辞典」の金策・高純度ベヤルド・プライズパウダーの記事が元です。個人戦績や連合軍戦績などは、交換でもらえる品を競売や店に売る形になります。ベヤルドのため方は<a href="${BASE}currency.html#bayld">同盟戦績</a>の節で。</p>
<p class="note">額は基本の値段で、町の名声や店によって変わります。元は有志が公開しているデータで、数値は参考です。</p>${fs.readFileSync(new URL('./ah_rules.html', import.meta.url), 'utf8').trim()}</main>` + foot); // 競売と宅配の決まり（2026-12-26・公式マニュアルと照らした）
  return { url: `${ORIGIN}/${rel}`, count: n, per: S.map(s => s[1] + s[3]).join('・') };
}
