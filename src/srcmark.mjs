// 進め方のページで、文ごとに付く「（用語辞典だけが元）」「（英語の資料だけが元）」を、短い印 [辞]・[英] に替える（2026-12-29・Addness fc1958b6）
//   使い方：ページを書き出す所で srcMarks(fitTables(html))。本文の JI・EN はそのままでよい。fitTables は文の長さで表の形を決めるので、必ずその後に掛ける。
//   替えるのは <span class="nl">（…だけが元）</span> の形だけ。「（◯◯は、用語辞典だけが元）」は「（◯◯は、[辞]）」にする。文の中の「◯◯は、用語辞典だけが元です。」や、ほかの資料名の断り（公式・BG Wiki など）は替えない。
//   見た目は、このページの <head> に入れる（style.css を変えると、?v= で全ページが変わるため）。
const MARK = { '用語辞典': '辞', '英語の資料': '英' };
const mark = s => `<sup class="srcm" role="img" aria-label="${s}だけが元" title="${s}だけが元">[${MARK[s]}]</sup>`;
const CSS = '<style>.srcm{font-size:11px;line-height:0;color:var(--sub);white-space:nowrap;margin-left:1px}</style>';
export function srcMarks(html) {
  const used = new Set();
  const out = html.replace(/<span class="nl">（([^<>（）]*は、?)?(用語辞典|英語の資料)だけが元）<\/span>/g, (_, pre, s) => (used.add(s), pre ? `<span class="nl">（${pre}${mark(s)}）</span>` : mark(s)));
  if (!used.size) return html;
  const nav = '<nav class="bands">';
  if (!out.includes('</head>') || out.split(nav).length !== 2) throw new Error('出どころの印：説明を入れる所（目次の前）が決まらない');
  const key = `<p class="note srckey">小さい印は、片方の資料だけが元の情報に付けています。${Object.keys(MARK).filter(s => used.has(s)).map(s => `<b>[${MARK[s]}]</b>＝${s}だけが元`).join('、')}。</p>\n`;
  return out.replace('</head>', () => CSS + '</head>').replace(nav, () => key + nav);
}
