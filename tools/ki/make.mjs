// tools/ki/raw.json（fetch.mjs で集めた FFXIclopedia のだいじなもののページ）から、
// 情報の箱（Infobox Key Item）の quest・mission・obtained の欄だけを抜き出して src/ki_obtain.json にする
// 形：{ だいじなものの番号: [[クエスト名...], [ミッション名...], [入手の文...]] }（どれも英語のまま。日本語にするのは組み立ての時＝src/more.mjs）
import fs from 'node:fs';
const raw = JSON.parse(fs.readFileSync('tools/ki/raw.json', 'utf8'));
const fld = (s, k) => { const m = new RegExp('^\\|\\s*' + k + '\\s*=[ \\t]*(.*(?:\\n(?!\\||\\}\\}).*)*)', 'mi').exec(s); return m ? m[1].trim() : ''; };
const links = s => [...s.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g)].map(m => m[1].trim()).filter(x => !/^(category|file|image):/i.test(x));
const out = {}; let n = 0;
for (const id in raw) {
  const s = raw[id][1]; const box = /\{\{Infobox Key Item[\s\S]*?\n\}\}|\{\{Infobox Key Item[\s\S]*?\}\}\s*$/mi.exec(s); if (!box) continue;
  const b = box[0];
  const q = [...new Set(links(fld(b, 'quest')))].slice(0, 3), m = [...new Set(links(fld(b, 'mission')))].slice(0, 3);
  const ob = fld(b, 'obtained').replace(/<!--[\s\S]*?-->/g, '').split(/\n|<br\s*\/?>/i).map(l => l.replace(/^[*#:;\s]+/, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(l => l && !/^\{\{\s*(Information Needed|question)\s*\}\}$/i.test(l) && !/^\?+$/.test(l)).slice(0, 3).map(l => l.slice(0, 300));
  if (!q.length && !m.length && !ob.length) continue;
  out[id] = [q, m, ob]; n++;
}
if (out[1591]) out[1591] = [['His Box, His Beloved'], [], []]; // 1143 と英語名が同じで、モグ祭りの夜のミッションの説明が入る。1591 はアビセアのクエストの品（用語辞典 20629・2026-12-27）
fs.writeFileSync('src/ki_obtain.json', JSON.stringify(out));
console.log('だいじなものの入手方法', n, '件 →', 'src/ki_obtain.json', (fs.statSync('src/ki_obtain.json').size / 1024 | 0) + 'KB');
