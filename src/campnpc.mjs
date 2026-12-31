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
//    1390 天つ水影流（Tenzen だけの技）／382 ブガード／330 カーディアン／1353 フワボ／611 クゥダフ／2099 ウィヴル／804 アダマンタス／2193 ピクシー／334 蜂／478 スケルトン／2178 レディバグ／437 ヘクトアイズ／659 フライ／1821 フラン／374 ラプトル
const BORROW = { 1390: ['165|Crimson Grimoire', '116|Rw Nw Prt M Hrw', '25|Alsha', '84|Menechme', '179|Counselor Gadalar', '179|Counselor Najelith'], 382: ['111|Slackjawed Mukdrom'], 330: ['197|Mellonia'], 1353: ['143|Mind-warped Scorpion'], 611: ['270|Livid Umbril'],
  2099: ['65|Firedance Magmaal Ja'], 804: ['13|Hume Automaton', '13|Elvaan Automaton', '13|Tarutaru Automaton', '13|Mithran Automaton', '13|Galkan Automaton'], 2193: ['291|Ascended Porxie'], 334: ['291|Ascended Mosquito'], 478: ['291|Ascended Naraka'], 437: ['259|Balamor'], 659: ['56|Magic Shields', '135|Animated Shield', '135|Satellite Shield'], 1821: ['118|Botulus Rex', '291|Zerde', '291|Zerdes Drisheen', '291|Zerdes Haupia', '291|Zerdes Kacamak', '183|Paramount Botulus', '287|Paramount Botulus'], 374: ['263|Tenacious Panopt', '291|Ascended Panopt'], 2178: ['291|Ascended Lucani'] };
export const dropCampNpc = M => {
  for (const z of Z) { if (M.nms && M.nms[z]) M.nms[z] = M.nms[z].filter(n => !ALLY.has(n)); if (M.nmInfo) for (const n of ALLY) delete M.nmInfo[z + '|' + n]; }
  // Macro Test：装備やマクロを試すための、倒せないカーディアン（用語辞典 39398・FFXIclopedia「Macro Test」）。何者かを src/nmhand.json の文で出すため、印を付ける（2026-12-27）
  for (const z of [105, 110, 120]) { const v = (M.nmInfo || {})[z + '|Macro Test']; if (v && !v.how) v.how = 'scr'; }
  // ブンカール浦〔Ｓ〕（83）の Lv74〜78 のモルボルが「Dire Bat」（コウモリの名前）になっている。外のウィキのエリアのページでは、モルボルは Demonic Rose（Lv74〜76・10体）で、Dire Bat は Lv61〜63 のコウモリ（FFXIclopedia「Vunkerl Inlet (S)」・2026-12-27）
  for (const v of ((M.fams || {}).morbol || {})[83] || []) if (v[0] === 'Dire Bat') v[0] = 'Demonic Rose';
  // 3. 番号のつなぎ先が別の物になっている NM（2026-12-27。見た目の番号・系統・落とす品を機械で比べて見つけた）。元データが直ったら何もしない
  //    系統：Do'Bho Venomtail＝オークになっているがクゥダフ（見た目の番号はグスタベルグ〔Ｓ〕の同じ名前の敵と同じ。技もオークの組なので出さない）／Hazhalm Bats＝3匹組のコウモリ／Balrahn（エインヘリヤル）＝ソウルフレア（FFXIclopedia の各記事）
  for (const [k, was, fam, sk] of [["172|Do'Bho Venomtail", 'orc', 'quadav', 1], ['78|Hazhalm Bats', 'bat', 'flock_bat'], ['78|Balrahn', 'fomor', 'soulflayer']]) { const v = (M.nmInfo || {})[k]; if (v && v.fam === was) { v.fam = fam; if (sk) delete v.sk; } }
  //    落とす品：ナイズル島の Tumbling Truffle（キノコ）と Peallaidh（ヒツジ）にボムの品の組／Hedetet（サソリ）に、合成でしか手に入らないリザードヘルム+1（12480）
  const cut = (o, id, n, z) => { if (!o || !o[id]) return; o[id] = o[id].filter(x => !(x[0] === n && +x[1] === z)); if (!o[id].length) delete o[id]; };
  for (const n of ['Tumbling Truffle', 'Peallaidh NI']) { for (const id of [928, 17316, 18139]) cut(M.drops, id, n, 77); cut(M.steal, 17316, n, 77); }
  cut(M.drops, 12480, 'Hedetet', 45);
  //    NM の印（ドロップの4つ目）が付いていない NM。用語辞典と FFXIclopedia の両方が NM としている、同じ名前・同じエリアの物だけ（2026-12-27。ふつうの敵の印の敵のうち、用語辞典に記事のある127種の記事を読んだ）
  //    用語辞典に無い物は、FFXIclopedia がNMとし、BG Wiki の同じエリアの行でもNMと確かめた物を足した（Bahamut から後ろの15件。両ウィキのNMの分類と全件照らした・2026-12-27）
  //    片方だけの物（Mammet-800・デュナミスの石像・ゼオルム遺構の First〜Fourth Rampart・Psycheflayer・Hieracosphinx・Mountain Worm など）はそのまま
  const NMK = new Set(['253|Anemic Aloysius', '86|Lambton Worm', '93|Lambton Worm', '129|Lambton Worm', '195|Lich C Magnus', '75|Reactionary Rampart', '61|Giant Orobon', '57|Giant Orobon', '46|Gugru Orobon', '47|Gugru Orobon', '76|Dekka', '15|Guimauve', '73|Jakko', '73|Poroggo Madame', '75|Demented Jalaawa', '46|Northern Piranu', '47|Southern Piranu', '216|Flame Skimmer',
    '29|Bahamut', '76|Don Poroggo', '75|Gate Widow', '74|Qiqirn Astrologer', '51|Dark Esquire', '52|Dark Esquire', '61|Dark Esquire', '74|Qiqirn Treasure Hunter', '73|Bull Bugard', '77|Gem Heister Roorooroon', '77|Quick Draw Sasaroon', '77|Stealth Bomber Gagaroon', '75|Wandering Wamoura', '74|Staggering Sapling', '74|Sabotender Maestro']);
  for (const l of Object.values(M.drops || {})) for (const v of l) if (NMK.has(v[1] + '|' + v[0])) v[3] = 1;
  //    この3体は、外のウィキから足す NM の一覧にも入らず、エリアのページの NM の欄に出ないので、名前を足す（足さないと、落とす物がエリアのページから消える）
  for (const [z, n] of [[253, 'Anemic Aloysius'], [216, 'Flame Skimmer'], [57, 'Giant Orobon']]) if (M.nms) { const l = M.nms[z] = M.nms[z] || []; if (!l.includes(n)) l.push(n); }
  // 4. ジョブと魔法が、実際の動きと合わない NM（2026-12-27・FFXIclopedia の各記事に、使うアビリティや魔法が具体的に書いてある物だけ）。前の値の時だけ直す
  //    Merrow No.5＝ソウルボイスと歌（元データは青魔道士）／Canis Dirus＝黒魔道士でファイガIIIなど3つ（元データは暗黒騎士）／Bo'Dho Hundredfist＝マイティストライクと百烈拳を使う戦士・モンク（元データは暗黒騎士の魔法の組）／Hee Mida the Meticulous＝狩人なのに忍術の組
  for (const [k, v] of Object.entries(M.nmInfo || {})) {
    const n = k.slice(k.indexOf('|') + 1), j = (v.job || [])[0];
    if (n === 'Merrow No5' && j === 'blu') { v.job = ['brd', 'brd']; v.sp = [373, 376, 382, 387, 392, 397, 420, 422, 432, 434, 442, 466]; }
    if (k === '182|Canis Dirus' && j === 'drk') { v.job = ['blm', 'rdm']; v.sp = [176, 356, 366]; }
    if (n === 'BoDho Hundredfist' && j === 'drk') { v.job = ['war', 'mnk']; delete v.sp; }
    if (n === 'Hee Mida the Meticulous' && j === 'rng' && (v.sp || [])[0] === 322) delete v.sp;
  }
  // 5. ジョブとレベルが、FFXIclopedia と BG Wiki の両方と違う NM（2026-12-31・4,965件を機械で照らし、両方の記事を読んで確かめた物だけ）。前の値の時だけ直す
  //    ジョブは、使うSPアビリティなどの記述も合う物だけ（King Arthro・Seiryu＝百烈拳、Nosferatu＝暗黒魔法とアストラルフロウ、Tee Zaksa＝微塵がくれなど。前の3体は用語辞典も同じ）。レベルは「約」や「？」の付いた物を入れない。記事に同じエリアの記述が無いナイズル島の分はそのまま
  const nk = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''), at = new Map(Object.keys(M.nmInfo || {}).map(k => [k.slice(0, k.indexOf('|') + 1) + nk(k.slice(k.indexOf('|') + 1)), k]));
  const fix = (z, name, key, was, now) => { const v = (M.nmInfo || {})[at.get(z + '|' + nk(name))]; if (v && v[key] && v[key].join() === was.join()) v[key] = now; };
  for (const [z, name, was, now] of [[86, 'King Arthro', ['pld', 'war'], ['mnk', 'mnk']], [104, 'King Arthro', ['pld', 'war'], ['mnk', 'mnk']], [130, 'Seiryu', ['war', 'rdm'], ['mnk', 'mnk']], [178, 'Seiryu', ['war', 'rdm'], ['mnk', 'mnk']], [68, 'Nosferatu', ['smn', 'smn'], ['drk', 'smn']],
    [187, 'Tee Zaksa the Ceaseless', ['pld', 'pld'], ['nin', 'pld']], [185, 'Bladeburner Rokgevok', ['blm', 'war'], ['war', 'blm']], [186, "Zo'Pha Forgesoul", ['blm', 'sam'], ['sam', 'blm']], [204, 'Southern Shadow', ['rdm', 'blm'], ['blm', 'blm']]]) fix(z, name, 'job', was, now);
  // 同じ照らしの残り（2026-12-31 の2回目）。使う技・魔法や用語辞典の記述も合う物だけ（Mimas＝百烈拳、Porphyrion＝イーグルアイなど）。2つの資料のジョブ欄だけが根拠の12体は直していない（Addness fc1958b6）。
  //    直していない物：Woodland Sage（女神の祝福を使い、用語辞典も白魔道士タイプ）、Gerwitz's Scythe（ブラッドウェポンを使う）、ル・メトの園の Ix'aern（暗黒騎士と竜騎士の2体が居る）
  for (const [z, name, was, now] of [[62, 'Big Bomb', ['war', 'blm'], ['blm', 'blm']], [93, 'Cait Sith Ceithir', ['rdm', 'whm'], ['blm', 'rdm']], [150, 'Bugaboo', ['war', 'blm'], ['blm', 'blm']], [158, 'Mimas', ['war', 'war'], ['mnk', 'mnk']], [158, 'Porphyrion', ['war', 'war'], ['rng', 'rng']], [166, 'Taisaijin', ['war', 'blm'], ['blm', 'rdm']], [178, 'Olla Pequena', ['rdm', 'war'], ['blm', 'blm']],
    [188, 'Jabkix Pigeonpecs', ['rdm', 'rdm'], ['mnk', 'mnk']], [198, 'Argus', ['war', 'blm'], ['blm', 'blm']], [204, 'Miser Murphy', ['rdm', 'blm'], ['blm', 'rdm']], [212, 'Baobhan Sith', ['war', 'blm'], ['blm', 'war']], [212, 'Renfred', ['sam', 'sam'], ['nin', 'nin']], [263, 'Jovial Ahriman', ['war', 'rdm'], ['rdm', 'drk']]]) fix(z, name, 'job', was, now);
  for (const [z, name, a, b, c, d] of [[7, 'Feeler Antlion', 78, 78, 73, 75], [34, 'Qnaern rdm', 80, 80, 77, 77], [34, 'Qnaern whm', 80, 80, 77, 77], [54, 'Bukki', 72, 72, 70, 70], [68, 'Bluestreak Gyugyuroon', 80, 80, 82, 82], [68, 'Lizardtrap', 71, 72, 74, 75], [81, 'Myradrosh', 53, 53, 51, 51], [92, "Ea'Tho Cruelheart", 78, 78, 80, 81],
    [99, 'Duu Masa the Onecut', 80, 80, 83, 83], [103, 'Metal Shears', 22, 23, 25, 30], [105, 'Skirling Liger', 42, 43, 40, 40], [112, 'Biast', 67, 67, 70, 70], [121, 'Doomed Pilgrims', 68, 68, 70, 70], [126, 'Dosetsu Tree', 35, 35, 38, 40], [128, 'Adamantoise', 70, 70, 72, 74], [159, 'Death from Above', 57, 59, 62, 62], [159, 'Nio-A', 72, 72, 70, 70], [159, 'Nio-Hum', 72, 72, 70, 70],
    [160, 'Bistre-hearted Malberry', 71, 73, 75, 75], [160, 'Rancor Torch', 69, 73, 66, 66], [173, 'Dame Blanche', 34, 35, 37, 39], [173, 'Morion Worm', 28, 28, 30, 32], [205, 'Ash Dragon', 82, 82, 85, 85], [212, 'Bune', 83, 83, 80, 80], [212, 'Goblinsavior Heronox', 51, 52, 55, 59]]) fix(z, name, 'lv', [a, b], [c, d]);
  if (M.nmInfo) for (const [s, l] of Object.entries(BORROW)) for (const k of l) { const v = M.nmInfo[k]; if (v && v.sk && v.sk[0] === +s) delete v.sk; }
  return M;
};
