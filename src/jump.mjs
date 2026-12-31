// 長いページの「節への目次」：題名で「入手方法」「NM」と言っているのに、スマホでは3画面以上も下にあるページにだけ出す（2026-12-30・Addness fc1958b6）
// 組み立ての最後（検索に載せる判定・find.json の後）に、出来上がったページへ足す。字数の判定や名前で探すには影響しない
import fs from 'node:fs';
import path from 'node:path';
const MIN = 12; // 目当ての節より上にある一覧の行の数。これ以上なら、幅375でだいたい2.5画面より下（645ページで測った）。モンスターは弱点の表の6行を足す
const rows = h => (h.replace(/<details[\s\S]*?<\/details>/g, '').match(/<div class="r[ "]|<tr>/g) || []).length;
const nav = l => `<nav class="catnav" style="margin-top:12px"><div>${l.map(([id, ja]) => `<a href="#${id}">${ja} ↓</a>`).join('')}</div></nav>`; // ↓＝このページの下へ飛ぶ印
const ITEM = [['入手方法', 'get', '入手方法'], ['段階違い（', 'step', '段階違い'], ['見た目が同じ装備', 'look', '同じ見た目'], ['性能が近い装備（', 'near', '近い装備']];
const MOB = [['skill', '使う技'], ['blue', '青魔法'], ['mob', 'いるエリア'], ['nm', 'NM']];

export function itemJump(h) {
  const a = h.indexOf('<div class="ingame">'), b = h.indexOf('<h2>入手方法</h2>');
  if (a < 0 || b < a || !/<title>[^<]*入手方法/.test(h) || rows(h.slice(a, b)) < MIN) return h;
  const l = [];
  for (const [t, id, ja] of ITEM) { const i = h.indexOf(`<h2>${t}`); if (i < 0 || h.includes(` id="${id}"`)) continue; h = h.slice(0, i) + `<h2 id="${id}">` + h.slice(i + 4); l.push([id, ja]); }
  const e = h.indexOf('</div>', a) + 6; // 性能の文のすぐ下
  return h.slice(0, e) + nav(l) + h.slice(e);
}
export function mobJump(h) {
  const a = h.indexOf('<p class="lead">'), b = Math.max(h.indexOf('<h2 id="nm"'), h.indexOf('<h2 id="mob"'));
  if (a < 0 || b < a || rows(h.slice(a, b)) < MIN + 6) return h;
  const e = h.indexOf('</p>', a) + 4;
  return h.slice(0, e) + '\n' + nav(MOB.filter(([id]) => h.includes(`<h2 id="${id}"`))) + h.slice(e);
}
// 合成に関わる品（作り方・作れる物・合成分解がある品）：作り方が印章BF・ドロップの下に埋もれ、スマホで何画面も下になっていた（2026-12-31）。外部リンクの列の下に、作り方→作れる物→入手方法→分解の順で出す
const FIRST = [/^作り方/, /^作れる物/, /^入手方法/, /^合成分解/];
const label = t => t.replace(/^使い道（この素材で作れる物\s*/, '作れる物 ').replace(/^使い道（錬成）/, '錬成の素材').replace(/^使い道（エスカッション作り）/, 'エスカッション').replace(/^この品が取れる合成分解/, '合成分解').replace(/^合成分解で取れる物/, '分解で取れる物').replace(/^クエスト・ミッションで渡す品/, 'クエストで渡す').replace(/^ギルドに納品.*/, 'ギルドに納品').replace(/^揃えると.*/, '揃えると付く効果').replace(/（(?!\d).*$/, '').replace(/）$/, '').replace(/\s+/g, ' ').trim();
export function craftJump(h) {
  if (!/<h2[^>]*>(?:作り方（合成）|使い道（この素材で作れる物|この品が取れる合成分解)/.test(h)) return h;
  const m0 = h.indexOf('<main'), m1 = h.indexOf('</main>'), e0 = h.indexOf('<div class="extl">', m0);
  if (m0 < 0 || e0 < 0) return h;
  const at = h.indexOf('</div>', e0) + 6, top = h.slice(0, at); let body = h.slice(at, m1);
  const text = body.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  if (text.length < 1200) return h;
  const l = []; let n = 0;
  body = body.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (a, at2, inn) => {
    const t = inn.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    if (/^同じ(?:分類|部位|種類)|^性能の内訳/.test(t)) return a;
    let id = (/\bid="([^"]+)"/.exec(at2) || [])[1];
    if (!id) { id = 'sec' + ++n; at2 += ` id="${id}"`; }
    l.push([id, label(t)]); return `<h2${at2}>${inn}</h2>`;
  });
  if (l.length < 3) return h;
  const rank = t => { const i = FIRST.findIndex(r => r.test(t)); return i < 0 ? 9 : i; };
  const s = l.map((x, i) => [...x, rank(x[1]), i]).sort((a, b) => a[2] - b[2] || a[3] - b[3]);
  return top + nav(s.map(([id, t]) => [id, t.replace(/&/g, '&amp;')])) + body + h.slice(m1);
}
export function writeJumps(SITE) {
  const run = (d, f) => { let n = 0; for (const x of fs.readdirSync(path.join(SITE, d))) { if (!x.endsWith('.html') || x === 'index.html') continue; const p = path.join(SITE, d, x), h = fs.readFileSync(p, 'utf8'), o = f(h); if (o !== h) { fs.writeFileSync(p, o); n++; } } return n; };
  let c = 0; const i = run('item', h => { const o = itemJump(h); if (o !== h) return o; const k = craftJump(h); if (k !== h) c++; return k; }) - c, m = run('mob', mobJump);
  console.log('節への目次を付けたページ 品', i, '・合成に関わる品', c, '・モンスターの系統', m);
  if (i < 3000 || c < 300 || m < 60) throw new Error('節への目次を付けたページが少なすぎる ' + i + '・' + c + '・' + m);
}
