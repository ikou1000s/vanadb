// 表をスマホ幅で横に動かさずに読めるようにする（2026-12-23・Addness fc1958b6）
//   3列以下で文の長い表 → 折り返す（.wrap）／4列以上で文の長い表 → スマホ幅だけ、1件ずつの箱に積む（.stack。欄の名前は data-h）
//   短い語と数字だけの表は、そのまま横に動かす（見比べる物なので崩さない）。中身の文は変えない。
const len = s => s.replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/gi, 'x').trim().length;
const attr = s => s.replace(/<[^>]*>/g, '').trim().replace(/"/g, '&quot;');
export function fitTables(html) {
  return html.replace(/<table class="grid">([\s\S]*?)<\/table>/g, (all, body) => {
    if (/(col|row)span/.test(body)) return all;
    const rows = [...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(m => [...m[1].matchAll(/<(th|td)[^>]*>([\s\S]*?)<\/\1>/g)].map(c => c[2]));
    if (rows.length < 2 || rows.some(r => r.length !== rows[0].length)) return all;
    const n = rows[0].length, max = Math.max(...rows.slice(1).flatMap(r => r.map(len)));
    if (n <= 3) return max > 16 ? `<table class="grid wrap">${body}</table>` : all;
    if (rows.length > 41) return all;   // 40件を超える早見表は、積むと長くなり過ぎて見比べられない
    if (Math.max(...rows.slice(1).flatMap(r => r.slice(1).map(len))) <= 15) return all;   // 1列目（名前）が長いだけの表は崩さない
    let i = 0;
    return `<table class="grid stack">${body.replace(/<tr[^>]*>|<td((?: [^>]*)?)>([\s\S]*?)<\/td>/g, (t, at, c) => (t.startsWith('<tr') ? (i = 0, t) : `<td data-h="${attr(rows[0][++i])}"${at}><span>${c}</span></td>`))}</table>`;
  });
}
