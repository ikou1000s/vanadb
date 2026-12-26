// 元データ（data/mobs.json）の NM の印と技の組のうち、そのままでは間違って見える物を直す（2026-12-27・Addness fc1958b6）
// 1. 過去の世界の NM の一覧から、倒す相手ではない物を外す
//    Maat：25エリアだけ鍵が「Maat_campaign」。カンパニエに来る人物。限界突破の試練の Maat（139・144・146・168・206）とは別の物
//    Allied Armored Belfry：カンパニエで味方（アルタナ連合軍）が敵のエリアに建てる攻城の塔（FFXIclopedia の同名の記事・Campaign Battle）
//    Time Bomb：味方が敵の砦に仕掛ける爆弾。ワールンの祠（144）の印章BFの NM は別の物なので残す（FFXIclopedia「Time Bomb」）
//    Ace of 〜（4体）：カンパニエで味方のゾンパジッパが呼び出すカーディアン。満月の泉（170）のミッションの敵は残す（FFXIclopedia「Ace of Cups (S)」「Zonpa-Zippa (S)」）
//    どれも、いつもは出ず、落とす物も無い
const Z = [80, 81, 82, 83, 84, 85, 87, 88, 89, 90, 91, 92, 94, 95, 96, 97, 98, 99, 136, 137, 138, 155, 164, 171, 175];
const ALLY = new Set(['Maat', 'Allied Armored Belfry', 'Time Bomb', 'Ace of Batons', 'Ace of Coins', 'Ace of Cups', 'Ace of Swords']);
// 2. 別の敵の技の組が仮に入っている NM は、技を出さない（元データで、まだ作っていない NM に手近な組を当てた物）
//    最後の数字＝その組の先頭の技。元データが直って組が変わったら、自動で出るようになる
//    1390 天つ水影流（Tenzen だけの技）／382 ブガード／330 カーディアン／1353 フワボ／611 クゥダフ／2099 ウィヴル／804 アダマンタス／2193 ピクシー／334 蜂／478 スケルトン／2178 レディバグ
const BORROW = { 1390: ['165|Crimson Grimoire', '116|Rw Nw Prt M Hrw', '25|Alsha', '84|Menechme', '179|Counselor Gadalar', '179|Counselor Najelith'], 382: ['111|Slackjawed Mukdrom'], 330: ['197|Mellonia'], 1353: ['143|Mind-warped Scorpion'], 611: ['270|Livid Umbril'],
  2099: ['65|Firedance Magmaal Ja'], 804: ['13|Hume Automaton', '13|Elvaan Automaton', '13|Tarutaru Automaton', '13|Mithran Automaton', '13|Galkan Automaton'], 2193: ['291|Ascended Porxie'], 334: ['291|Ascended Mosquito'], 478: ['291|Ascended Naraka'], 2178: ['291|Ascended Lucani'] };
export const dropCampNpc = M => {
  for (const z of Z) { if (M.nms && M.nms[z]) M.nms[z] = M.nms[z].filter(n => !ALLY.has(n)); if (M.nmInfo) for (const n of ALLY) delete M.nmInfo[z + '|' + n]; }
  if (M.nmInfo) for (const [s, l] of Object.entries(BORROW)) for (const k of l) { const v = M.nmInfo[k]; if (v && v.sk && v.sk[0] === +s) delete v.sk; }
  return M;
};
