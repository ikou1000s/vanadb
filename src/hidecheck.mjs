// 使い方: node src/hidecheck.mjs [site]
// 公開ページに「外へ出さない名前」（非公認ツール・元データの名前）が出ていないかを、組み立ての後・公開の前に全ページで探す。
// 見つかったら名前・ページ・前後の字を出して exit 1（公開を止める）。
// 例外：ライセンスの折りたたみ（<details> の見出しに「ライセンス」がある物）の中だけは、著作権表示として残してよい（ノウハウ帳 ee4c4b3d 6節）。
// きっかけ：11/27 に外した名前が、後から足した節で本番2,519ページに戻っていた（12/15）。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.argv[2] || 'site';
const NAMES = [/LandSandBoat/gi, /Windower/gi];

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(html|js|json|xml|txt)$/i.test(e.name)) yield p;
  }
}

const hits = [], leaks = [];
let files = 0;
for (const f of walk(ROOT)) {
  files++;
  let s = fs.readFileSync(f, 'utf8');
  // 作りの途中の文字（値が無い時の undefined など）が文に漏れていないか。公開は止めず、知らせるだけ（2026-12-23・テレポのレベルとデュナミスのNMで漏れていた）
  if (/\.html$/i.test(f) && path.basename(f) !== 'changes.html') { const m = />[^<]*(undefined|\[object |\bNaN\b|レベル\{|白\{|\bthumb\||\b(?:file|image):[^<\s]+\.(?:png|jpg|gif)|\(\))[^<]*</i.exec(s.replace(/<(script|style)[\s\S]*?<\/\1>/g, '')); if (m) leaks.push(`  ${path.relative(ROOT, f)}：${m[0].slice(0, 120)}`); }
  // ライセンスの折りたたみの中は除く
  s = s.replace(/<details>\s*<summary>[^<]*ライセンス[^<]*<\/summary>[\s\S]*?<\/details>/g, '');
  for (const re of NAMES) {
    re.lastIndex = 0;
    const m = re.exec(s);
    if (m) {
      const n = (s.match(re) || []).length;
      hits.push({ file: path.relative(ROOT, f), name: m[0], n, around: s.slice(Math.max(0, m.index - 60), m.index + 60).replace(/\s+/g, ' ') });
    }
  }
}

if (!files) { console.error(`hidecheck: ${ROOT} にファイルがありません`); process.exit(1); }
if (hits.length) {
  const pages = new Set(hits.map(h => h.file)).size;
  console.error(`hidecheck: 外へ出さない名前が ${pages} ファイルにありました（全 ${files} ファイル）。公開を止めます。`);
  for (const h of hits.slice(0, 20)) console.error(`  ${h.file}：${h.name} ×${h.n}  …${h.around}…`);
  if (hits.length > 20) console.error(`  ほか ${hits.length - 20} 件`);
  process.exit(1);
}
console.log(`hidecheck: 全 ${files} ファイルで 0 件`);
if (leaks.length) console.log(`::warning::hidecheck: 作りの途中の文字が ${leaks.length} ページに出ています\n${leaks.slice(0, 20).join('\n')}`); else console.log('hidecheck: 作りの途中の文字の漏れ 0 件');
