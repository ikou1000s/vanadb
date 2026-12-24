// 組み立てた site/ 全体の点検（読むだけ・約25秒）。大きく変えた後、公開の前に走らせる
// 使い方：node src/build.mjs のあと node tools/check/site.mjs
// 見る物：リンク切れ／ページ内の飛び先（id・#r-番号・#n-名前。#n- は src/find.js の rowByName と同じ探し方）／題名・説明の重複と抜け／id の重複／undefined などの漏れ／サイトマップとの食い違い／どこからも入れないページ
import fs from 'node:fs';
import path from 'node:path';
const R = 'site', files = new Set();
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : files.add(path.relative(R, p).replace(/\\/g, '/')); } })(R);
const html = [...files].filter(f => f.endsWith('.html')), bad = {}, ng = (k, v) => (bad[k] = bad[k] || new Set()).add(v);
const un = s => s.replace(/<[^>]+>/g, '').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
const dec = s => { try { return decodeURIComponent(s); } catch { return s; } };
const T = new Map(), D = new Map(), noidx = new Set(), inl = new Set(), jumps = new Map();
const jump = (t, h, f) => { if (!jumps.has(t)) jumps.set(t, new Map()); if (!jumps.get(t).has(h)) jumps.get(t).set(h, f); };
for (const f of html) {
  const s = fs.readFileSync(path.join(R, f), 'utf8'), b = s.replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  const t = (s.match(/<title>([\s\S]*?)<\/title>/) || [])[1], d = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  if (/<meta name="robots"[^>]*noindex/.test(s)) noidx.add(f);
  else { if (!t) ng('題名が無い', f); else if (T.has(t)) ng('題名が同じ', f + ' = ' + T.get(t)); T.set(t, f); if (!d) ng('説明が無い', f); else if (D.has(d)) ng('説明が同じ', f + ' = ' + D.get(d)); D.set(d, f); }
  if ((b.match(/<h1[\s>]/g) || []).length !== 1) ng('h1 が1つでない', f);
  const I = new Set(); for (const m of b.matchAll(/\sid="([^"]+)"/g)) { if (I.has(m[1])) ng('id が重複', f + '#' + m[1]); I.add(m[1]); }
  if (f !== 'changes.html') { const m = b.replace(/<[^>]+>/g, ' ').match(/.{0,30}(?:\bundefined\b|\bNaN\b|\[object |&amp;(?:amp|lt|gt|quot);).{0,20}/); if (m) ng('文字の漏れ', f + '：' + m[0]); }
  for (const m of b.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const u = m[1].replace(/&amp;/g, '&').replace(/^https:\/\/vanadb\.com(?=\/|$)/, '') || '/'; if (/^([a-z]+:|\/\/)/i.test(u)) continue;
    const i = u.indexOf('#'), p = dec((i < 0 ? u : u.slice(0, i)).split('?')[0]), h = i < 0 ? '' : dec(un(u.slice(i + 1)));
    let x = p === '' ? f : p.startsWith('/') ? p.slice(1) : path.posix.join(path.posix.dirname(f), p); if (x === '' || x === '.' || x.endsWith('/')) x = (x === '.' ? '' : x) + 'index.html';
    if (!files.has(x)) { ng('リンク切れ', x + ' ← ' + f); continue; } if (x !== f) inl.add(x); if (h && !h.includes('=')) jump(x, h, f);
  }
}
for (const j of ['find.json', 'find-x.json']) for (const m of fs.readFileSync(path.join(R, j), 'utf8').matchAll(/"([^"#]+\.html)(?:#([^"]+))?"/g)) { if (!files.has(m[1])) ng('リンク切れ', m[1] + ' ← ' + j); else if (m[2]) jump(m[1], dec(m[2]), j); }
let nj = 0;
for (const [t, hs] of jumps) {
  const s = fs.readFileSync(path.join(R, t), 'utf8'), id = new Set([...s.matchAll(/\sid="([^"]+)"/g)].map(m => un(m[1]))), rid = new Set([...s.matchAll(/data-id="([^"]*)"/g)].map(m => un(m[1])));
  const nm = new Set(); if ([...hs.keys()].some(h => h.startsWith('n-'))) { for (const m of s.matchAll(/<div class="c-n"[^>]*>[\s\S]*?<(b|a|code)\b[^>]*>([\s\S]*?)<\/\1>/g)) nm.add(un(m[2])); for (const m of s.matchAll(/<h4[^>]*>([^<]+)/g)) nm.add(un(m[1])); for (const m of s.matchAll(/<tr[^>]*><th[^>]*>(?:<a[^>]*>)?([^<]+)/g)) nm.add(un(m[1])); }
  for (const [h, f] of hs) { nj++; if (!(id.has(h) || id.has(encodeURI(h)) || /* id が %E7… のまま書いてある所。ブラウザは変換前の字で先に探すので飛べる */ (h.startsWith('r-') && rid.has(h.slice(2))) || (h.startsWith('n-') && nm.has(h.slice(2))))) ng('飛び先が無い', t + '#' + h + ' ← ' + f); }
}
const S = new Set([...files].filter(f => /^sitemap-.*\.xml$/.test(f)).flatMap(f => [...fs.readFileSync(path.join(R, f), 'utf8').matchAll(/<loc>https:\/\/vanadb\.com\/([^<]*)<\/loc>/g)].map(m => m[1] === '' || m[1].endsWith('/') ? m[1] + 'index.html' : dec(m[1]))));
for (const x of S) { if (!files.has(x)) ng('サイトマップにあるのにページが無い', x); if (noidx.has(x)) ng('検索に載せないページがサイトマップにある', x); }
for (const f of html) if (!noidx.has(f)) { if (!S.has(f) && f !== 'report.html') ng('サイトマップに無い', f); if (!inl.has(f)) ng('どこからも入れない', f); }
console.log(`ページ ${html.length}（検索に載せない ${noidx.size}）・飛び先 ${nj}種類・サイトマップ ${S.size}`);
for (const [k, v] of Object.entries(bad)) console.log(`■ ${k} ${v.size}件\n  ` + [...v].slice(0, 10).join('\n  '));
if (!Object.keys(bad).length) console.log('直す物なし'); else process.exitCode = 1;
