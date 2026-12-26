// ゲーム内の地図の画像を出すかどうかの切り替え（2026-12-26 ボス「じゃあ地図は外そうか」・Addness 62ef583c）
// 戻す時は、ここを true にして組み立て直すだけ。画像の元ファイルは src/maps/*.webp・src/regions/*.webp に残してある
export const MAP_IMG = false;
export const mi = (on, off) => (MAP_IMG ? on : off); // 画像がある時の文、無い時の文
export const AREA = mi('地図', 'エリア情報'); // maps/ のページの呼び名（名前で探すの分類・パンくずなど）
