// 用語辞典の記事（保存した html）の表を、行・列の結合をほどいて読む
const un = s => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export const text = h => un(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|tr)>/gi, '\n').replace(/<[^>]+>/g, '')).split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
// 返す形：[{ h: 直前の見出し（新しい順でなく上から）, rows: [[セルの行の配列]] }]
export function tables(html) {
  const out = [], heads = []; let last = 0;
  for (const m of html.matchAll(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>|<table\b[\s\S]*?<\/table>/gi)) {
    if (m[1]) { const d = +m[1]; heads.length = Math.min(heads.length, 9); while (heads.length && heads[heads.length - 1][0] >= d) heads.pop(); heads.push([d, text(m[2]).join('')]); continue; }
    const grid = []; let r = 0;
    for (const tr of m[0].matchAll(/<tr\b[^>]*>([\s\S]*?)(?=<tr\b|<\/table>)/gi)) {
      grid[r] = grid[r] || []; let c = 0;
      for (const td of tr[1].matchAll(/<t([dh])\b([^>]*)>([\s\S]*?)<\/t\1>/gi)) {
        while (grid[r][c]) c++; const rs = +(/rowspan="?(\d+)/i.exec(td[2]) || [])[1] || 1, cs = +(/colspan="?(\d+)/i.exec(td[2]) || [])[1] || 1, t = text(td[3]);
        for (let i = 0; i < rs; i++) for (let j = 0; j < cs; j++) { grid[r + i] = grid[r + i] || []; grid[r + i][c + j] = t; } c += cs;
      } r++;
    }
    out.push({ h: heads.map(x => x[1]), rows: grid });
  }
  return out;
}
