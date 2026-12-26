// 過去の世界の25エリアの NM の一覧から Maat を外す（2026-12-27・Addness fc1958b6）
// 元データ（LandSandBoat）では、この25エリアの Maat だけ鍵が「Maat_campaign」で、カンパニエの戦闘用・呼び出された時だけ出る印。限界突破の試練のバトルフィールドの Maat（139・144・146・168・206）とは別の物。
// 前後に並ぶのもカンパニエに来る人物で、ふだんは出ず、落とす物も無い。印が NM なので、地図のページに「条件で出るNM」として出ていた
const Z = [80, 81, 82, 83, 84, 85, 87, 88, 89, 90, 91, 92, 94, 95, 96, 97, 98, 99, 136, 137, 138, 155, 164, 171, 175];
export const dropCampNpc = M => { for (const z of Z) { if (M.nms && M.nms[z]) M.nms[z] = M.nms[z].filter(n => n !== 'Maat'); if (M.nmInfo) delete M.nmInfo[z + '|Maat']; } return M; };
