// 見える字の点検（読むだけ・組み立ての後）： node tools/check/text.mjs 。undefined・NaN・字のままの記号・空の見出しと表・h1や説明の欠け・長すぎる題名を、全ページから拾う
import fs from 'node:fs/promises'; import path from 'node:path';
const R = 'site', files = []; const walk = async r => { for (const e of await fs.readdir(path.join(R, r), { withFileTypes: true })) { const p = r ? r + '/' + e.name : e.name; if (e.isDirectory()) await walk(p); else if (p.endsWith('.html')) files.push(p); } }; await walk('');
const N = files.length, hit = new Map(), add = (k, f, s) => { const l = hit.get(k) || hit.set(k, []).get(k); l.push(f + (s ? ' 「' + s.replace(/\s+/g, ' ').trim() + '」' : '')); };
const BAD = [['undefined', /undefined/], ['NaN', /\bNaN\b/], ['object', /\[object /], ['null', /(^|[\s:：（(>])null($|[\s)）、。<])/], ['字のままの記号', /&(amp|lt|gt|quot|#\d+);(amp|lt|gt|quot|#\d+);|&amp;(amp|lt|gt|quot|#\d+);/], ['Infinity', /\bInfinity\b/], ['ウィキの書式', /\[\[|\]\]|\{\{|\}\}|'''/], ['字化け', /\uFFFD/], ['句読点の重なり', /、、|。。|、。|（）|\(\)|「」/]];
await Promise.all(Array.from({ length: 48 }, async () => { for (let f; (f = files.pop());) {
  const h = await fs.readFile(path.join(R, f), 'utf8'), idx = !/name="robots" content="noindex/.test(h), b = h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''), t = b.replace(/<[^>]+>/g, '\u0001').replace(/\u0001+/g, ' ');
  for (const [k, re] of BAD) { const m = re.exec(t); if (m) add(k, f, t.slice(Math.max(0, m.index - 25), m.index + 35)); }
  const n1 = (h.match(/<h1[\s>]/g) || []).length; if (n1 !== 1) add('h1が' + n1 + '個', f);
  if (/<h[1-4][^>]*>\s*<\/h[1-4]>/.test(b)) add('空の見出し', f); if (/<tbody>\s*<\/tbody>|<ul[^>]*>\s*<\/ul>/.test(b)) add('空の表・一覧', f);
  if (idx) { const ti = (h.match(/<title>([^<]*)/) || [])[1] || '', d = (h.match(/name="description" content="([^"]*)/) || [])[1] || ''; if (ti.length > 75) add('題名が75字超', f, ti); if (d.length < 30) add('説明が30字未満', f, d); if (!/rel="canonical"/.test(h)) add('正規URLなし', f); }
  if (/<img(?![^>]*\balt=)/.test(b)) add('画像の説明なし', f);
  for (const m of b.matchAll(/<table class="grid">([\s\S]*?)<\/table>/g)) { const c = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].flatMap(x => x[1].split(/<br[^>]*>/).map(y => y.replace(/<[^>]+>/g, ''))).find(x => x.length >= 28); if (c) { add('スマホで横に隠れる長い表（src/fittable.mjs の fitTables を通す）', f, c.slice(0, 40)); break; } }
} }));
console.log('ページ', N); for (const [k, l] of [...hit].sort((a, b) => b[1].length - a[1].length)) { console.log(`■ ${k} ${l.length}件`); for (const x of l.slice(0, 6)) console.log('  ' + x); }
