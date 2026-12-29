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
export function writeJumps(SITE) {
  const run = (d, f) => { let n = 0; for (const x of fs.readdirSync(path.join(SITE, d))) { if (!x.endsWith('.html') || x === 'index.html') continue; const p = path.join(SITE, d, x), h = fs.readFileSync(p, 'utf8'), o = f(h); if (o !== h) { fs.writeFileSync(p, o); n++; } } return n; };
  const i = run('item', itemJump), m = run('mob', mobJump);
  console.log('節への目次を付けたページ 品', i, '・モンスターの系統', m);
  if (i < 3000 || m < 60) throw new Error('節への目次を付けたページが少なすぎる ' + i + '・' + m);
}
