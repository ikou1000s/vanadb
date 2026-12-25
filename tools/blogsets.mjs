// ブログの装備記事の表 → src/blogsets.json（装備一式の合計の「ブログの組から始める」）。記事に set_vanadb.ps1 put をかけた後に回す：node tools/blogsets.mjs
// 公開中の記事を読むだけ。1組＝[記事番号, ジョブの番号, 見出し, 節のid, 組（set.html の s=）]
import fs from 'node:fs';
const IDS = [54, 60, 67, 68, 71, 73, 89, 104, 113, 124, 131, 154, 168, 169, 170], out = [];
const un = s => s.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/^[◇\s　]+/, '').trim();
for (const id of IDS) {
  const r = await fetch(`https://ff11ikou.blog.fc2.com/blog-entry-${id}.html`, { headers: { 'user-agent': 'Mozilla/5.0' } }); if (!r.ok) throw new Error(id + ' ' + r.status); const h = await r.text(); let n = 0;
  for (const sec of h.split(/(?=<section [^>]*class="ktr-item")/).slice(1)) {
    const sid = (/^<section [^>]*id="([^"]+)"/.exec(sec) || [])[1] || ''; let t = '', sub = '';
    for (const m of sec.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>|<h3[^>]*>([\s\S]*?)<\/h3>|vanadb\.com\/set\.html\?job=(\d+)&amp;s=([^"]+)"/g)) { if (m[1] !== undefined) { t = un(m[1]); sub = ''; } else if (m[2] !== undefined) sub = un(m[2]); else { out.push([id, +m[3], t + (sub && sub !== t ? '：' + sub : ''), sid, m[4]]); n++; } }
  }
  console.log(id, n);
}
if (out.length < 90) throw new Error('組が少なすぎるので書かない ' + out.length);
fs.writeFileSync('src/blogsets.json', '[\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n]\n'); console.log('組', out.length, '見出しなし', out.filter(x => !x[2]).length);
