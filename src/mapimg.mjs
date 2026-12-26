// ゲーム内の地図の画像を出すかどうかの切り替え（2026-12-26 ボス「地図は残していいんじゃない？　地図を貼ってるページから　広告だけなくすんじゃないの？」・Addness 62ef583c）
// 地図の画像があるページは、build.mjs の終わりで広告を外す（true の間ずっと）。false にすると画像を外し、広告は全ページに出る
export const MAP_IMG = true;
export const mi = (on, off) => (MAP_IMG ? on : off); // 画像がある時の文、無い時の文
export const AREA = mi('地図', 'エリア情報'); // maps/ のページの呼び名（名前で探すの分類・パンくずなど）
