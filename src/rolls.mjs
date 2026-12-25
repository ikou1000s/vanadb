// ファントムロールの一覧（出目ごとの効果・ラッキーとアンラッキー）→ rolls.html（2026-12-25・Addness fc1958b6）
// src/rolls.json（node tools/rolls/make.mjs）：公開データの計算表と、FF11用語辞典の各ロールの記事を突き合わせた物。覚えるLvは data/lsb.json
import fs from 'node:fs'; import path from 'node:path';
export function writeRolls({ SITE, ROOT, lsb, jobOf, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'rolls.json'), 'utf8')), rel = 'rolls.html', a = (h, t) => `<a href="${BASE}${h}">${t}</a>`;
  const lvOf = id => { const x = lsb.abil && lsb.abil[id]; return x ? x[1] : 0; }, l = D.list.slice().sort((x, y) => lvOf(x.id) - lvOf(y.id) || x.id - y.id);
  const G = [['atk', '武器で戦う人向け'], ['mag', '魔法を使う人向け'], ['def', '守り・回復'], ['pet', 'ペット向け'], ['etc', 'そのほか']];
  const cell = (r, i) => { const v = r.p[i], t = Array.isArray(v) ? v.join('／') : v; return i + 1 === r.lucky ? `<td class="lk"><b>${t}</b></td>` : i + 1 === r.unlucky ? `<td class="ulk">${t}</td>` : i === 10 ? `<td><b>${t}</b></td>` : `<td>${t}</td>`; };
  const jn = r => (r.job ? jobOf(r.job) : ''), tbl = L => `<div class="tw"><table class="grid rolls"><tr><th>ロール</th><th>効果</th>${Array.from({ length: 11 }, (_, i) => `<th>${i + 1}</th>`).join('')}<th>ジョブの上乗せ</th></tr>${L.map(r => `<tr id="r${r.id}"><th>${esc(r.ja)}<br><small>Lv${lvOf(r.id)}</small></th><td>${esc(r.eff)}${r.unit ? `（${esc(r.unit)}）` : ''}</td>${Array.from({ length: 11 }, (_, i) => cell(r, i)).join('')}<td>${r.bonus && jn(r) ? `${esc(jn(r))}がいると ${/^-/.test(r.p[0]) ? '-' : '+'}${r.bonus}` : '—'}</td></tr>`).join('')}</table></div>`;
  const quick = `<div class="tw"><table class="grid"><tr><th>ロール</th><th>効果</th><th>ラッキー</th><th>アンラッキー</th><th>覚えるLv</th></tr>${l.map(r => `<tr><th><a href="#r${r.id}">${esc(r.ja)}</a></th><td>${esc(r.eff)}</td><td class="lk"><b>${r.lucky}</b></td><td class="ulk">${r.unlucky}</td><td>${lvOf(r.id)}</td></tr>`).join('')}</table></div>`;
  const html = head(`ファントムロールの一覧｜ラッキーナンバーと出目ごとの効果（${l.length}種）｜${SITE_SHORT}`, `FF11のコルセアのファントムロール${l.length}種の早見表。ラッキーナンバーとアンラッキーナンバー、出目1〜11の効果の数字、対応するジョブがいる時の上乗せ、覚えるレベルをまとめました。`, `${ORIGIN}/${rel}`)
    + `<style>.grid td.lk{background:rgba(214,178,74,.28)!important}.grid td.ulk{opacity:.6}.rolls td:nth-child(2){white-space:normal;min-width:9em;text-align:left}</style><main class="wide"><p class="crumb">${a('', 'トップ')} › ファントムロールの一覧</p><h1>ファントムロールの一覧 <span class="cnt">${l.length}種</span></h1>
<p class="lead">コルセアのファントムロールは、サイコロの合計で効果の強さが決まります。合計がラッキーナンバーか11の時に強く、アンラッキーナンバーの時は弱くなります。12以上になるとバストで、効果が消えます。</p>
<nav class="bands"><a href="#quick">ラッキーナンバー</a>${G.map(([k, n]) => `<a href="#${k}">${n}</a>`).join('')}</nav>
<h2 id="quick" data-a="ラッキーナンバー・アンラッキーナンバー・コルセアのロール・ロール一覧・ロール表・出目">ラッキーナンバーの早見表</h2>${quick}
<h2 id="table">出目ごとの効果</h2><p>金色がラッキー、うすい字がアンラッキーです。「ジョブの上乗せ」は、範囲内のパーティに対応するジョブがいる時に、どの出目にも足される数字です。</p>
${G.map(([k, n]) => { const L = l.filter(r => r.g === k); return L.length ? `<h3 id="${k}">${n} <span class="cnt">${L.length}種</span></h3>${tbl(L)}` : ''; }).join('')}
<h2 id="rule">ロールの決まり</h2><ul>${D.rules.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
<p class="same">${a('job/cor.html', 'コルセアのページ')}${a('ability/index.html', 'アビリティの一覧')}${a('abgear.html', 'アビリティを強化する装備')}</p>
<p class="note">${esc(D.note)}</p></main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: l.length, tile: tile(`${BASE}${rel}`, 'ファントムロールの出目と効果', l.length, '賽', 'ex hot') };
}
