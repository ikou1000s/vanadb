// クエスト・ミッションの題名の誤り・抜けの直し（2026-12-25・Addness fc1958b6）。data/quests.json を読む所は、必ずこの fixQuests を通す
// 元データは、同じ英語名の別の物の日本語名が入っている所（バストゥークの「Ghosts of the Past」にアトルガンミッションの題名）と、空の所がある。
// どれも用語辞典の各記事で、日本語名と英語名の両方を確かめた。鍵は「区分|英語名」
import fs from 'node:fs';
// 受ける場所の座標の直し：[区分, 英語名, 正しい座標]。用語辞典と FFXIclopedia の人物の場所が一致し、元データだけが違う物（tools/quests/loc.mjs が作る）
const LOC = JSON.parse(fs.readFileSync(new URL('./quest_loc.json', import.meta.url), 'utf8')), LOCM = new Map(LOC.map(([a, en, g]) => [a + '|' + en, g]));
export const JA_FIX = { 'outlands|Divine Might (Repeat)': '神威（2回目から）', 'bastok|Ghosts of the Past': 'さまよえる亡霊', 'adoulin|"Always more," Quoth the Ravenous': 'ただの食いしん坊のごとく', "adoulin|A Pioneer's Best (Imaginary) Friend": '開拓支援の不思議な力', 'whitegate|Promotion: Captain': '昇進試験～大尉',
    'whitegate|VW Op. 050: Aht Urhgan Assault': 'VW作戦第050計画 西アトルガン地方', 'whitegate|VW Op. 068: Subterranean Skirmish': 'VW作戦第068計画 エジワ蘿洞', 'crystal|VW Op. No. 126: Qufim Incursion': 'VW作戦第126計画 クフィム島', 'jeuno|VW Op. No. 115: Valkurm Duster': 'VW作戦第103計画 バルクルム砂丘', 'jeuno|VW Op. No. 118: Buburimu Squall': 'VW作戦第118計画 ブブリム半島',
    'crystal|Her Memories: Verdure Footfalls': '彼女の想ひ出～翠の足跡', 'jeuno|Beam Me Up... No, Not There!': 'ストレンジワープ', 'jeuno|Lure of the Wildcat': '山猫の招待', 'jeuno|Mixed Signals': '心のシグナル', 'jeuno|Past Reflections': '双対の力', 'other|Glittering Gals': 'たね★うえ？' };
// 受けるエリアの直し：[区分, 英語名, [正しいエリア, 座標（null なら元のまま）, 依頼する人（null なら元のまま）]]。用語辞典と FFXIclopedia が一致し、元データだけが違う物
const ZONE_FIX = new Map([
  ["outlands|Soul Searching",["The Sanctuary of Zi'Tah",null,null]], // 地名の頭の The が落ちていて、日本語にもエリアの地図にもつながらなかった（2026-12-27）
  ["outlands|Divine Might",["The Shrine of Ru'Avitau",null,null]],
  ["outlands|Divine Might (Repeat)",["The Shrine of Ru'Avitau",null,null]],
  ["whitegate|Waking the Colossus",["Aht Urhgan Whitegate",null,null]],
  ["whitegate|Divine Interference",["Aht Urhgan Whitegate",null,null]],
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
  ["crystal|Her Memories: Homecoming Queen",["Southern San d'Oria","","Lilisette"]],
  ["crystal|Her Memories: Operation Cupid",["Batallia Downs (S)","","Lilisette"]],
  ["crystal|The Price of Valor",["Southern San d'Oria (S)","(E-7)","Rholont"]],
]);
// 報酬の直し（2026-12-26）：元データが外のウィキと食い違い、用語辞典の記事がウィキと同じだった物。「風の試練」は報酬の欄に条件（ラバオの名声2）が入っていた。「不滅」の上限は80でなく75
const REWARD_FIX = new Map([
  ["sandoria|Escort for Hire (San d'Oria)","10,000 gil once, Memoirs each time"],
  ["bastok|Escort for Hire (Bastok)","10,000 gil once, Memoirs each time"],
  ["windurst|Escort for Hire (Windurst)","10,000 gil once, Memoirs each time"],
  ["outlands|Trial by Wind","Ability to summon Garuda or, 10,000g or, Bubbly Water or, Wind Belt or, Wind Ring or, Garuda's Dagger"],
  ["sandoria|Trial by Ice","Ability to summon Shiva or, 10,000g or, Rust 'B' Gone or, Ice Belt or, Ice Ring or, Shiva's Claws"],
  ["bastok|Trial by Earth","Ability to summon Titan or, 10,000g or, Desert Light or, Earth Belt or, Earth Ring or, Titan's Cudgel"],
  ["sandoria|Thick Shells","750 gil"],
  ["sandoria|To Cure a Cough","Scroll of Treasure, 3,000 gil"],
  ["sandoria|A Taste For Meat","150 gil, Grilled Hare"],
  ["sandoria|Her Majesty's Garden","Map of the Northlands Area, 2,000 gil, 2,000 EXP"],
  ["crystal|Burden of Suspicion","Elixir, title: Assistant Detective"],
  ["jeuno|Path of the Bard","Bard job, 3,000 gil"],
  ["jeuno|Northward","Map of Castle Zvahl, 2,000 gil, 2,000 EXP"],
  ["jeuno|The Antique Collector","Map of Delkfutt's Tower, 2,000 gil, 2,000 EXP"],
  ["other|The Sand Charm","Map of Bostaunieux Oubliette, 2,000 gil, 2,000 EXP"],
  ["crystal|Lost in Translocation","Map of Grauberg, 2,000 gil, 2,000 EXP"],
  ["whitegate|The Beast Within","Raises level cap to 75, Scroll of Instant Warp"],
  ["other|VW Op. 026: Tavnazian Terrors","Hyacinth stratum abyssite II"],
  ["other|VW Op. 004: Bibiki Bombardment","Loot dropped by Bismarck"],
  ["outlands|Chasing Dreams","Venerer Ring, 4,000 gil"],
  ["outlands|The Search for Goldmane","Deluxe Carbine, 3,000 gil"],
  ["outlands|The Kuftal Tour","8,000 gil"],
  // 2026-12-31：全件を FFXIclopedia と BG-Wiki の2つと照らし、2つがそろっていて、こちらだけ足りない・違う物
  ["sandoria|Exit the Gambler","Map of King Ranperre's Tomb, 2,000 EXP"],
  ["bastok|A Foreman's Best Friend","Map of the Gusgen Mines, 2,000 EXP"],
  ["windurst|One Good Deed?","Map of the Attohwa Chasm (key item), 3,200 gil, 2,000 EXP"],
  ["sandoria|The Rivalry/The Competition","Lu Shang's Fishing Rod, Testimonial (key item)"],
  ["whitegate|Embers of His Past","500 Imperial Standing, Imperial Gold Piece, Trust: Gadalar"],
  ["whitegate|A Taste of Honey","Irmik Helvasi, Irmik Helvasi recipe"],
  ["whitegate|Promotion: Chief Sergeant","Chief Sergeant Wildcat badge, Imperial Mythril Piece, Imperial Gold Piece"],
  ["whitegate|What Friends Are For","Map of Aydeewa Subterrane, 2,000 XP, 2,000 gil, Imperial Bronze Piece (if chosen)"],
  ["outlands|Don't Forget the Antidote","Dotanuki (first time), 1,800 gil (repeats)"],
]);
// 依頼する人の直し（2026-12-26）：用語辞典の手順と FFXIclopedia が一致し、元データだけが違う物
const NPC_FIX = { 'crystal|The Flipside of Things': 'Rarcasmeault', 'outlands|A Question of Taste': 'Etteh Sulaej' };
// 条件の抜け（2026-12-26）：用語辞典と FFXIclopedia の両方に書いてあり、元データに無い物だけを足す。「Lv71 WSNM ◯◯」などの日本語は src/quest_req.mjs の PART
const REQ_ADD = {
  "outlands|The Kuftal Tour": "Kuftal Tour party of 2 or more", // 用語辞典 4763（2015年6月25日に6人から緩和・12/26）
  "sandoria|Methods Create Madness": "Lv71 WSNM Polearm",
  "sandoria|Old Wounds": "Lv71 WSNM Sword",
  "sandoria|Souls in Shadow": "Lv71 WSNM Scythe",
  "windurst|From Saplings Grow": "Lv71 WSNM Archery",
  "outlands|Cloak and Dagger": "Lv71 WSNM Dagger",
  "sandoria|Healing the Land": "Level 10",
  "sandoria|Advanced Teamwork": "Level 10",
  "bastok|Faded Promises": "Ninja Lv20 at offer",
  "other|A Generous General?": "Level 60",
  "outlands|Stop Your Whining": "Level 10",
  "outlands|The Missing Piece": "Level 10",
  "other|Picture Perfect": "Fellow Lv50",
  // 2026-12-31：FFXIclopedia と BG-Wiki の両方にあり、元データに無い物
  "bastok|Guest of Hauteur": "Level 31",
  "outlands|Secret of the Damp Scroll": "Level 10",
  "outlands|It's Not Your Vault": "Level 5",
  "outlands|The Sacred Katana": "Lv.40+ SAM",
  "outlands|Yomi Okuri": "Lv.50+ SAM",
  "outlands|A Thief in Norg!?": "Lv.50+ SAM",
};
// 条件の書き直し（2026-12-31）：元データの「Lv.25+」は、Lv25以上でなくレベル制限25（FFXIclopedia と BG-Wiki が一致）。ほかの2国の「退魔の報酬」と同じ形にする
const REQ_SET = { "windurst|Eco-Warrior (Windurst)": "Windurst Fame 1, Level Cap: 25, Eco-Warrior",
  // 名声の値：2つの資料が同じ値で、元データだけ違うか空の物（用語辞典と食い違う A Timely Visit は入れない）
  "windurst|Reap What You Sow": "Fame 1", "windurst|Hat in Hand": "Rise of Zilart required, Windurst Fame 1", "other|The Sand Charm": "Fame 4 (Windurst)", "other|Fisherman's Heart": "Fame 2 (Windurst)", "outlands|The Firebloom Tree": "Fame 6 (Kazham)" };
// 前提の直し（2026-12-26）：全クエストの前提を FFXIclopedia と照らし、足りないか違う物のうち、用語辞典の記事も同じだった物
const PRE_FIX = {
  "sandoria|Chasing Quotas": "A Craftsman's Work", // 元データは竜騎士になるクエスト（The Holy Crest）
  "other|Picture Perfect": "A Pose by Any Other Name",
  "other|The Real Gift": "The Gift, The Sand Charm",
  "other|Survival of the Wisest": "Seeing Blood-red, Riding on the Clouds",
  "outlands|The Search for Goldmane": "Chasing Dreams",
  "whitegate|The Beast Within": "Transformations, Riding on the Clouds",
  "whitegate|Breaking the Bonds of Fate": "Against All Odds, Riding on the Clouds",
  "whitegate|Ode to the Serpents": "Saga of the Skyserpent", // 元データの2つは、このクエストを受けた後に出る物
};
// くり返せるのに印が無かった物（2026-12-26）：全クエストを FFXIclopedia と照らし、違う30件のうち、用語辞典の記事も「くり返せる」だった8件。残りは用語辞典に記述が無いか、逆（「釣り人の心」は今は1回だけ）なので、そのまま
const REP_FIX = new Set(["windurst|Teacher's Pet", "windurst|A Feather in One's Cap", 'other|Test My Mettle', 'other|Uninvited Guests', 'other|Waking the Beast', 'other|A Generous General?', 'outlands|The Firebloom Tree', 'crystal|Seeing Spots']);
// アーティファクト（AF）のクエスト（2026-12-26）：くり返せるのは、6部位そろえた後に、ジュノ下層（H-9）の Vingijard に10,000ギルを払って取り直す形だけ（FFXIclopedia と BG-Wiki が一致）。元データは48件＋吟遊詩人などのジュノの6件のうち、10件と、ボルグヘルツの失われた魔手（手のクエスト）4件だけ「くり返し可」が抜けていた
const AF_REP = new Set(["jeuno|Scattered Into Shadow", "jeuno|A New Dawn", "jeuno|Painful Memory", "jeuno|The Requiem", "jeuno|The Road to Divadom", "jeuno|Comeback Queen", "sandoria|The Crimson Trial", "sandoria|Messenger from Beyond", "sandoria|Sharpening the Sword", "sandoria|A Boy's Dream", "sandoria|A Craftsman's Work", "sandoria|Chasing Quotas", "sandoria|Enveloped in Darkness", "sandoria|Peace for the Spirit", "sandoria|Prelude of Black and White", "sandoria|Pieuje's Decision", "sandoria|Under Oath", "sandoria|Knight Stalker", "bastok|Ghosts of the Past", "bastok|The Doorman", "bastok|The Talekeeper's Truth", "bastok|The Talekeeper's Gift", "bastok|The First Meeting", "bastok|True Strength", "bastok|Dark Legacy", "bastok|Dark Puppet", "bastok|Blade of Evil", "windurst|The Three Magi", "windurst|Recollections", "windurst|The Root of the Problem", "windurst|Class Reunion", "windurst|Carbuncle Debacle", "windurst|Sin Hunting", "windurst|Fire and Brimstone", "windurst|Unbridled Passion", "windurst|The Tenshodo Showdown", "windurst|As Thick as Thieves", "windurst|Hitting the Marquisate", "jeuno|Wings of Gold", "jeuno|The Circle of Time", "outlands|The Sacred Katana", "outlands|Yomi Okuri", "outlands|A Thief in Norg!?", "outlands|20 in Pirate Years", "outlands|I'll Take the Big Box", "outlands|True Will", "whitegate|Beginnings", "whitegate|Omens", "whitegate|Transformations", "whitegate|Equipped for All Occasions", "whitegate|The Wayward Automaton", "whitegate|Operation Teatime", "whitegate|Puppetmaster Blues", "crystal|On Sabbatical"]);
// くり返しの直し・その2（2026-12-31）：FFXIclopedia と BG-Wiki の両方が「くり返せる」（1日1回・コンクェストの集計ごとに1回などを含む）で、印が無かった物。「釣り人の心」は用語辞典が逆なので入れない。外のウィキから足した分は1回目の呼び出しに無いので、件数は見ない
const REP_FIX2 = new Set(['bastok|Chips', 'windurst|A Crisis in the Making', 'windurst|A Chocobo Riding Game (Windurst)', 'other|Secrets of Ovens Lost', 'other|Mithran Delicacies', 'whitegate|Finding Faults', 'whitegate|The Art of War', 'crystal|The Dawn Also Rises', 'abyssea|A Mightier Martello (Tahrongi)', 'abyssea|Help Not Wanted', 'abyssea|Sisters in Crime', 'abyssea|Weapons, Not Worries', 'adoulin|Cafe...teria', 'adoulin|Granddaddy Dearest']);
const REP_OFF = new Set([]); // 逆に、1回だけの物（An Explorer's Footsteps は、用語辞典がくり返しの受け方を書いているので入れない）
export function fixQuests(Q) {
  for (const a of Q.quests || []) for (const x of a.list || []) { if (REP_FIX2.has(a.key + '|' + x.en)) x.rep = true; if (REP_OFF.has(a.key + '|' + x.en)) x.rep = false; }
  for (const a of Q.quests || []) for (const x of a.list || []) if (AF_REP.has(a.key + '|' + x.en) || /^Borghertz's .+ Hands$/.test(x.en)) { x.rep = true; x.af = true; }
  { let n = 0; for (const a of Q.quests || []) for (const x of a.list || []) if (REP_FIX.has(a.key + '|' + x.en)) { x.rep = true; n++; } if (n && n !== REP_FIX.size) console.log('くり返しの直し：見つからないクエスト', n, '/', REP_FIX.size); }
  // 前提が要らない物：土と氷の試練。用語辞典（土）と FFXIclopedia（土・氷）は名声だけ。元データだけが「◯の試練・改」を前提にしている（2027-01-01）
  for (const a of Q.quests || []) for (const x of a.list || []) if (/^Trial by (Earth|Ice)$/.test(x.en) && /^Trial-Size Trial by/.test(x.prereq)) x.prereq = '';
  for (const a of Q.quests || []) for (const x of a.list || []) { const p = PRE_FIX[a.key + '|' + x.en]; if (p) x.prereq = p; }
  for (const a of Q.quests || []) for (const x of a.list || []) { const r = REQ_SET[a.key + '|' + x.en]; if (r) x.req = r; }
  for (const a of Q.quests || []) for (const x of a.list || []) { const r = REQ_ADD[a.key + '|' + x.en]; if (r && !String(x.req || '').includes(r)) x.req = [x.req, r].filter(Boolean).join(', '); }
  for (const a of Q.quests || []) for (const x of a.list || []) for (const k in x) if (typeof x[k] === 'string') x[k] = x[k].replaceAll("Healer's Briault", "Healer's Bliaut"); // 元のつづり違い（ヒーラーブリオー）
  for (const a of Q.quests || []) for (const x of a.list || []) { const n = NPC_FIX[a.key + '|' + x.en]; if (n) x.npc = n; }
  for (const a of Q.quests || []) for (const x of a.list || []) { const r = REWARD_FIX.get(a.key + '|' + x.en); if (r) x.reward = r; }
  for (const a of Q.quests || []) for (const x of a.list || []) if (x.en === 'A Discerning Eye (Kazham)') x.rep = true; // 国別の4つとも中身は同じで、くり返せる（用語辞典 10709）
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
