// アイテム・装備のページの「BG-Wiki（英語）」のリンク。向こうにページが無い品は出さず、名前の書き方が違う品は正しい名前へ直す
// 2026-12-29、名前に「+」が付く4,500品を向こうのAPIで全部照らした結果（無い30・書き方違い6）。「+」の無い品は400品の標本で0件
const NAME = { 10969: 'Vigilance Mantle +1', 17227: 'Heavy Crossbow +1', 18509: 'Tewhatewha +1', 18556: 'Sectum Sickle +1', 11393: "Dancer's Toe Shoes +1", 11394: "Dancer's Toe Shoes +1" };
const NONE = new Set([10033, 10034, 10035, 10040, 10041, 10043]);
for (let i = 6541; i <= 6564; i++) NONE.add(i);
export const bgLink = (id, en) => NONE.has(+id) ? '' : `<a href="https://www.bg-wiki.com/ffxi/${encodeURIComponent((NAME[id] || en || '').replace(/ /g, '_'))}" rel="noopener" target="_blank">BG-Wiki（英語）</a>`;
