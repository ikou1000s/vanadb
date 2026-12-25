// クエスト・ミッションの題名の誤り・抜けの直し（2026-12-25・Addness fc1958b6）。data/quests.json を読む所は、必ずこの fixQuests を通す
// 元データは、同じ英語名の別の物の日本語名が入っている所（バストゥークの「Ghosts of the Past」にアトルガンミッションの題名）と、空の所がある。
// どれも用語辞典の各記事で、日本語名と英語名の両方を確かめた。鍵は「区分|英語名」
import fs from 'node:fs';
// 受ける場所の座標の直し：[区分, 英語名, 正しい座標]。用語辞典と FFXIclopedia の人物の場所が一致し、元データだけが違う物（tools/quests/loc.mjs が作る）
const LOC = JSON.parse(fs.readFileSync(new URL('./quest_loc.json', import.meta.url), 'utf8')), LOCM = new Map(LOC.map(([a, en, g]) => [a + '|' + en, g]));
export const JA_FIX = { 'bastok|Ghosts of the Past': 'さまよえる亡霊', 'adoulin|"Always more," Quoth the Ravenous': 'ただの食いしん坊のごとく', "adoulin|A Pioneer's Best (Imaginary) Friend": '開拓支援の不思議な力', 'whitegate|Promotion: Captain': '昇進試験～大尉',
    'whitegate|VW Op. 050: Aht Urhgan Assault': 'VW作戦第050計画 西アトルガン地方', 'whitegate|VW Op. 068: Subterranean Skirmish': 'VW作戦第068計画 エジワ蘿洞', 'crystal|VW Op. No. 126: Qufim Incursion': 'VW作戦第126計画 クフィム島', 'jeuno|VW Op. No. 115: Valkurm Duster': 'VW作戦第103計画 バルクルム砂丘', 'jeuno|VW Op. No. 118: Buburimu Squall': 'VW作戦第118計画 ブブリム半島',
    'crystal|Her Memories: Verdure Footfalls': '彼女の想ひ出～翠の足跡', 'jeuno|Beam Me Up... No, Not There!': 'ストレンジワープ', 'jeuno|Lure of the Wildcat': '山猫の招待', 'jeuno|Mixed Signals': '心のシグナル', 'jeuno|Past Reflections': '双対の力', 'other|Glittering Gals': 'たね★うえ？' };
// 受けるエリアの直し：[区分, 英語名, [正しいエリア, 座標（null なら元のまま）, 依頼する人（null なら元のまま）]]。用語辞典と FFXIclopedia が一致し、元データだけが違う物
const ZONE_FIX = new Map([
  ["bastok|A Discerning Eye (Bastok)",["Port Bastok",null,null]],
  ["bastok|Achieving True Power",["Bastok Markets",null,null]],
  ["bastok|The First Meeting",["Port Bastok",null,null]],
  ["bastok|True Strength",["Metalworks",null,null]],
  ["bastok|Shady Business",["Port Bastok",null,null]],
  ["bastok|A Foreman's Best Friend",["Port Bastok",null,null]],
  ["bastok|The Stars of Ifrit",["Port Bastok",null,null]],
  ["bastok|Blade of Evil",["Beadeaux",null,null]],
  ["bastok|Chips",["Lower Jeuno",null,null]],
  ["sandoria|A Purchase of Arms",["Southern San d'Oria",null,null]],
  ["windurst|Making Headlines",["Windurst Waters",null,null]],
  ["windurst|Scooped!",["Windurst Waters",null,null]],
  ["windurst|Magicked Astrolabe",["Windurst Waters",null,null]],
  ["other|VW Op. 004: Bibiki Bombardment",["Tavnazian Safehold","(H-6)",null]],
  ["crystal|Message on the Wind",["Metalworks","(K-9)",null]],
  ["crystal|Her Memories: Grave Resolve",["Chateau d'Oraguille","(I-9)",null]],
  ["crystal|Her Memories: Of Malign Maladies",["Southern San d'Oria","(G-6)",null]],
  ["crystal|Her Memories: Homecoming Queen",["Southern San d'Oria","",null]],
  ["crystal|Her Memories: Operation Cupid",["Batallia Downs (S)","",null]],
  ["crystal|The Price of Valor",["Southern San d'Oria (S)","(E-7)","Rholont"]],
]);
export function fixQuests(Q) {
  // 外のウィキの「A Discerning Eye」は国別の4つ（元データにある）のまとめなので、一覧には出さない（2026-12-26）
  for (const a of Q.quests || []) if (a.list) a.list = a.list.filter(x => x.en !== 'A Discerning Eye');
  for (const a of Q.quests || []) for (const x of a.list || []) { const z = ZONE_FIX.get(a.key + '|' + x.en); if (!z) continue; const g = z[1] ?? ((/\([A-P]-\d{1,2}\)/.exec(x.loc || '') || [''])[0]); x.zone = z[0]; x.loc = (z[0] + ' ' + g).trim(); if (z[2]) x.npc = z[2]; }
  for (const a of Q.quests || []) for (const x of a.list || []) { const j = JA_FIX[a.key + '|' + x.en]; if (j) x.ja = j; const g = LOCM.get(a.key + '|' + x.en); if (g && x.loc) x.loc = x.loc.replace(/[A-P]-\d{1,2}/, g); }
  if (Q.missions) {
    const M = k => (Q.missions.find(m => m.key === k) || { list: [] }).list, set = (k, no, en, ja) => { const m = M(k).find(x => x.no === no); if (m) Object.assign(m, { en, ja }); else console.log('題名の直し：見つからないミッション', k, no); };
    set('roz', 2, 'The New Frontier', '新たなる世界'); set('asa', 4, 'Enemy of the Empire (I)', 'アルド暗殺計画　その1'); set('asa', 5, 'Enemy of the Empire (II)', 'アルド暗殺計画　その2');
    set('rov', 130, 'Eddies of Despair', '害毒の渦'); set('rov', 232, 'Eddies of Despair', '迷宮の渦');
    // モグ祭りの夜：元データの6・7番目に別のシナリオの題名が入り、本来の6番目と13番目が抜けている（用語辞典 16528 の一覧は14本）
    set('mkd', 6, 'Shock! Arrant Abuse of Authority', '愕然！今日から借金王'); const L = M('mkd'), i7 = L.findIndex(x => x.no === 7 && !x.ja); if (i7 >= 0) L.splice(i7, 1);
    const i14 = L.findIndex(x => x.no === 14); if (i14 >= 0 && !L.some(x => /Malevolent/.test(x.en))) L.splice(i14, 0, { no: 113, en: 'Smash! A Malevolent Menace', ja: '砕け！邪なる者の野望' });
  }
  return Q;
}
