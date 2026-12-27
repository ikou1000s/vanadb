// 過去の世界（〔S〕のエリア）の敵の出し方 → src/pastnm.json（2026-12-27・Addness fc1958b6）
// 使い方：node tools/nmlist/pastnm.mjs <出し方の無い敵の一覧 list.json（[{z,nm,has,i}]）>
// 元：FF11用語辞典の記事（部隊の表 13755〜13758・ベルフリー 15636・シージターレット 15637・マントレット 16326・連合軍戦績NM 17267・とある契約 17687・アビセアン 19626・カンパニエの任務 16026・16029・16031・19680 と、NMごとの記事）と、FFXIclopedia の同じ名前の記事
// 出力の1件：{ z, h, en:[名前], q?:[quest か mission, 組, 題], v?:1（元データの湧き直しの時間の代わりに、この文を出す） }。文の {{ページ|文字}} はサイトの中のリンク
import fs from 'node:fs';
import { ANNM, BOX } from '../../src/annm.mjs';
const L = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).filter(x => !x.has), D = new Map(), kind = {}, used = new Set(), out = new Map(), left = [];
// def：種類・文・名前（配列）・エリア（無ければ全部）・追加の印
const def = (k, h, names, zs, o = {}) => { for (const n of [names].flat()) for (const z of zs || ['*']) { const q = z + '|' + n; if (D.has(q)) throw new Error('重なり ' + q); D.set(q, { k, h, ...o }); } };
const CB = '{{mission/campaign.html|カンパニエ}}バトル';
// 1 攻めてくる獣人軍：[軍, 隊長, 隊長と一緒の物, 兵士]
const ARMY = [
  ['オーク帝国軍', 'Conqueror Bakgodek', 'Steelhide Protector'], ['オーク帝国軍', 'One-eyed Gwajboj', 'Gutrender Trooper'], ['オーク帝国軍', 'Dirtyhanded Gochakzuk', 'Gravemaker Mesmerizer'], ['オーク帝国軍', 'Deathlord Rojgnoj', 'Spinebeak Neckchopper'], ['オーク帝国軍', 'Three-eyed Prozpuz', 'Throatripper Predator'], ['オーク帝国軍', 'Jagidbod of Clan Reaper', 'Clan Reaper Grunt'], ['オーク帝国軍', 'Steelbiter Gudrud', 'Bloodwing Impaler'], ['オーク帝国軍', 'Battlemaster Vatgit', 'Clan Longtooth Pillager'], ['オーク帝国軍', 'Poisonhand Gnadgad', 'Dismemberment Grappler'], ['オーク帝国軍', 'Alpha Gnole Anders', 'Moonfang Warrior'],
  ['クゥダフ兵団', "Di'Dha Adamantfist", "Di'Dha's Elite Guard"], ['クゥダフ兵団', "Gi'Ghi Rockchopper", "Gi'Ghi's Elite Guard"], ['クゥダフ兵団', "No'Mho Crimsonarmor", "No'Mho's Elite Guard"], ['クゥダフ兵団', "Go'Bhu Herohunter", "Go'Bhu's Elite Raider"], ['クゥダフ兵団', "Go'Dha Jademaiden", "Go'Dha's Elite Raider"], ['クゥダフ兵団', "Bi'Gho Headtaker", 'Qulun Heavyshell'], ['クゥダフ兵団', "Bo'Dho Hundredfist", 'Waughroon Heavyshell'], ['クゥダフ兵団', "De'Vyu Headhunter", 'Beadeaux Vanguard'], ['クゥダフ兵団', "Do'Bho Venomtail", 'Dadough Vanguard'], ['クゥダフ兵団', "Ga'Dho Softstep", 'Vhuud Vanguard'],
  ['ヤグード教団軍', 'Vee Qiqa the Decreer', 'Divine Templar'], ['ヤグード教団軍', 'Yuu Mjuu the Awakened', 'Divine Sentinel'], ['ヤグード教団軍', 'Moo Ouzi the Swiftblade', 'Divine Disseminator'], ['ヤグード教団軍', 'Muu Buxu the Elusive', 'Divine Assassin'], ['ヤグード教団軍', 'Dee Xalmo the Grim', 'Divine Ascetic'], ['ヤグード教団軍', 'Vaa Oozu the Redolent', 'Divine Inciter'], ['ヤグード教団軍', 'Yaa Haqa the Pious', 'Divine Liturgist'], ['ヤグード教団軍', 'Vee Seju the Consumed', 'Divine Martyr'], ['ヤグード教団軍', 'Vuu Puqu the Beguiler', 'Divine Inspirer'], ['ヤグード教団軍', 'Kazan the Peerless', 'Plenilune Ronin'],
  ['闇の王親衛隊', 'Shadowhorn', 'Shadowhorn Stormer'], ['闇の王親衛隊', 'Shadowhand', 'Shadowhand Cuirassier'], ['闇の王親衛隊', 'Shadowfang', 'Shadowfang Void'], ['闇の王親衛隊', 'Shadoweye', 'Shadoweye Gnat'], ['闇の王親衛隊', 'Shadowwing', 'Shadowwing Infuriator'], ['闇の王親衛隊', 'Shadowsoul', 'Shadowsoul Devourer'], ['闇の王親衛隊', 'Shadowclaw', 'Shadowclaw Devastator'], ['闇の王親衛隊', 'Shadowbreath', 'Shadowbreath Defiler'],
];
for (const [a, b, m] of ARMY) { def('攻めてくる軍の隊長', `${CB}に出る。${a}の部隊の隊長`, b); def('攻めてくる軍の兵士', `${CB}に出る。${a}の兵士で、隊長は ${b}`, m); }
def('攻めてくる軍の兵士', `${CB}に出る。オーク帝国軍の Jagidbod of Clan Reaper の隊の戦闘機械`, "Jagidbod's Warmachine");
def('隊長が呼ぶ物', `${CB}で、Alpha Gnole Anders が呼び出す`, "Anders's Guard"); def('隊長が呼ぶ物', `${CB}で、Gi'Ghi Rockchopper が呼び出す`, "Gi'Ghi's Peiste"); def('隊長が呼ぶ物', `${CB}で、Vaa Oozu the Redolent が呼び出す`, "Vaa Oozu's Scolopendrid");
def('獣人軍に加わる者', `${CB}に、闇の王親衛隊の側で出ることがある`, ['Boodlix', "Raigegue R d'Oraguille"]);
def('獣人軍に加わる者', `${CB}に、Boodlix と一緒に出ることがある`, 'Goblin Lansquenet'); def('獣人軍に加わる者', `${CB}に、Raigegue R d'Oraguille と一緒に出ることがある`, 'Ancient Royal Knight'); def('獣人軍に加わる者', `${CB}で、Eurytos が率いている`, 'Gigas Mercenary');
def('獣人軍に加わる者', '獣人血盟軍が支配するエリアの拠点に居て、獣人軍を強化・回復する', 'Fiendish Leechkeeper');
// 2 兵器と、兵器から出る敵
def('兵器', `${CB}で、攻めてきた獣人血盟軍の技術力が高いと建つことがある。壊すまで、援軍を呼び続ける`, 'Confederate Belfry');
def('兵器', '獣人血盟軍が支配するエリアを守る時に、技術力が高いと建つことがある。まわりの獣人軍を回復する。壊せる', 'Confederate Mantelet');
for (const [t, a, m] of [['Orcish Turret', 'オーク帝国軍', 'War Smilodon'], ['Quadav Turret', 'クゥダフ兵団', 'War Ajattara'], ['Yagudo Turret', 'ヤグード教団軍', 'War Lynx'], ['Siege Turret', '闇の王親衛隊', 'Skeleton Escort']]) def('兵器', `${CB}で、攻めてきた${a}の技術力が高いと建つことがある。拠点を砲撃し、時間がたつごとに ${m} を出す`, t);
const TUR = t => `${CB}で、獣人軍の兵器“${t}”から出てくる`;
def('兵器から出る敵', TUR('Quadav Turret'), 'War Ajattara'); def('兵器から出る敵', TUR('Siege Turret'), 'Skeleton Escort'); def('兵器から出る敵', TUR('Orcish Turret'), 'War Smilodon', [84]);
def('いつも居る敵', 'いつも居る敵。カンパニエバトルでは、獣人軍の兵器“Orcish Turret”からも出てくる', 'War Smilodon', [82, 175]); def('いつも居る敵', 'いつも居る敵（J-6）。カンパニエバトルでは、獣人軍の兵器“Yagudo Turret”からも出てくる', 'War Lynx', [97]); def('いつも居る敵', 'いつも居る敵', 'War Lynx', [99]);
for (const [n, a] of [['Orcish Strongarm', 'オーク帝国軍'], ['Khroma Quadav', 'クゥダフ兵団'], ['Yagudo Genja', 'ヤグード教団軍'], ['Allotaur', '闇の王親衛隊']]) def('兵器から出る敵', `${CB}で、${a}が建てた“Confederate Belfry”が呼び寄せる援軍`, n);
// 3 補給・工作の部隊
def('補給・工作の部隊', `${CB}で、獣人軍の補給や工作をする部隊。拠点へまっすぐ向かう`, ['Clan Bear Fighter', "Bo'Dho's Shieldwarrior", 'Divine Pilgrim', 'Shadowhind Machinator']);
for (const [a, r] of [['オーク帝国軍', 'Orcish'], ['クゥダフ兵団', 'Quadav'], ['ヤグード教団軍', 'Yagudo']]) { def('補給・工作の部隊', `${a}がエリアを支配している時だけ出る。${r} Guard と一緒に拠点へ向かい、着くと消える`, r + ' Transporter'); def('補給・工作の部隊', `${a}がエリアを支配している時だけ出る。${r} Transporter を守って拠点へ向かい、着くと消える`, r + ' Guard'); }
// 4 カンパニエの任務の戦い
const op = (n, m) => `カンパニエの任務「${`{{mission/campaign.html|${n}}}`}」の戦いに出る${m || ''}`;
def('カンパニエの任務', op('黒太子討伐', '。ボス'), 'Darkheir Grradhod'); def('カンパニエの任務', op('黒太子討伐', '。Darkheir Grradhod の味方で、倒しても約1分で湧き直す'), ['Malicearm Razbhobb', 'Slitherword Razghogg', 'Gorepledge Rozzbrezz']);
def('カンパニエの任務', op('金剛王討伐', '。ボスの味方で、倒しても約1分で湧き直す'), ["Di'Mho Platekeeper", "Zi'Bhe Gauntletkeeper", "Zo'Bha Helmkeeper"]);
def('カンパニエの任務', op('即身成神討伐', '。ボス'), 'Soo Luma the Ascended'); def('カンパニエの任務', op('即身成神討伐', '。Soo Luma the Ascended の味方で、倒しても約1分で湧き直す'), ['Roo Beju the Eulogizer', 'Zjaa Bao the Wrathherald', 'Jii Xai the Rimebladed']);
def('カンパニエの任務', op('無影大王討伐', '。ボス'), 'Shadow Lord', [156]); def('カンパニエの任務', op('巡回任務', '。“???”を調べる'), 'Goblin Picaroon');
// 5 連合軍戦績NM（src/annm.mjs）
const ZN = { 81: '東ロンフォール', 82: 'ジャグナー森林', 83: 'ブンカール浦', 84: 'バタリア丘陵', 175: 'エルディーム古墳', 88: '北グスタベルグ', 89: 'グロウベルグ', 90: 'パシュハウ沼', 91: 'ロランベリー耕地', 171: 'クロウラーの巣', 95: '西サルタバルタ', 96: 'カルゴナルゴ城砦', 97: 'メリファト山地', 98: 'ソロムグ原野', 164: 'ガルレージュ要塞' };
ANNM.forEach(([z, pos, boss, sub], i) => { const id = +Object.keys(ZN).find(k => ZN[k] + '〔Ｓ〕' === z); if (!id) throw new Error('エリア ' + z); const p = boss === 'Feeorin' ? 'F-7。G-7 とする資料もある' : pos.replace(/^地図(\d) /, '$1枚目の地図の ');
  def('連合軍戦績NM', `{{enm.html#annm|連合軍戦績NM}}。連合軍が支配している時に、だいじなもの「${BOX[Math.floor(i / 5)][1]}」を持って“Shredded Label”（${p}）を調べる`, boss, [id]); def('連合軍戦績NM', `{{enm.html#annm|連合軍戦績NM}}の ${boss} と一緒に出る`, sub, [id]); });
// 6 アビセアン（VNM）：段階ごとの要るジェイド
const VW = [[[81, 82], ['Sunderclaw', 'Quagmire Pugil'], ['Capricornus', 'Yacumama'], 'Krabkatoa', '水色'], [[88, 90], ['Globster', 'Ground Guzzler'], ['Lamprey Lord', 'Shoggoth'], 'Blobdingnag', '橙色'], [[95, 97], ['Raker Bee', 'Rummager Beetle'], ['Jyeshtha', 'Farruca Fly'], 'Orcus', '茶色'], [[84, 91, 98], ['Aither', 'Deorc', 'Eorthe', 'Puretos', 'Pruina', 'Beorht', 'Thunor', 'Lacus'], ['Skuld', 'Urd'], 'Verthandi', '黄色'], [[136, 137], ['Gorehound', 'Gjenganger'], ['Erebus', 'Feuerunke'], 'Lord Ruthven', '紫色']];
const jade = c => `だいじなもの「${c}ジェイド」を持って、近くでヒーリングすると姿を現す`;
for (const [zs, a, b, c, col] of VW) { def('アビセアン（VNM）', jade('無色の') + '（ジェイドは、ル・ルデの庭 G-10 の Assai Nybaem から1,000ギル）', a, zs, { v: 1 }); def('アビセアン（VNM）', jade('変色') + '。倒されると、約1時間は出ない', b, zs, { v: 1 }); def('アビセアン（VNM）', jade(col + 'の') + '（ジェイドは無くなる）。倒されると、3〜4時間ほどは出ない', c, zs, { v: 1 }); }
def('NMが呼ぶ物', 'アビセアンの Blobdingnag が呼び出す', 'Septic Boil', [88, 90]);
// 7 クエスト・ミッション
const Q = (q, z, n, h) => def('クエスト・ミッション', h, n, [z], { q });
const S = ['quest', 'crystal', 'とある契約'], px = p => `“Watchful Pixie”（${p}）に話しかけて「敵に挑む」を選ぶと出る`;
for (const [z, p, boss, sub] of [[81, 'J-7', ['Faytrapper Vashgash'], ['Faygorger Ram', 'Faygorger Sheep']], [82, 'J-6', ['Treefeller Snogrog'], ['Tainted Treant', 'Pixietrap', 'Sentry Sapling']], [83, 'H-9', [], ['Glacial Wisp'], 'Almops・Edonus'], [84, 'F-7', ['Gnashfang Rahskhas'], []], [89, 'J-11', ["Ru'Bha Stonewall"], ['Sentinel Wivre']], [90, 'J-7', ["Go'Rha Sludgewater"], ['Swamp Muck']], [91, 'H-7', ["Bo'Gha Winterkill", "Du'Vha Grimwind", "Ea'Zhu Tremorcrag", "Gi'Rho Wrathstorm", "He'Dho Spatesurge"], []], [95, 'F-10', ['Poroggo Gourmand'], ["Poroggo's Toady"]], [96, 'G-7', ['Laa Vaqu the Sutler'], ['Pixiebane']], [97, 'I-6', ['Yii Haqi the Threnodist', 'Nuu Gazo the Dirgerimer'], ['Slate Scorpion', 'Ochre Scorpion']], [98, 'L-6', ['Laa Heha the Falconer'], ['Cinderwing', 'Gorebeak']], [137, 'J-8', ['Megalotaur', 'Torvotaur'], []]]) { Q(S, z, boss, px(p)); Q(S, z, sub, `${(boss.length ? boss : ['Almops', 'Edonus']).join('・')} と一緒に出る`); }
const H = ['quest', 'crystal', '星月、その姿は']; ['Yagudo Parivir', 'Giganotaur', 'Kindred Incantor', 'Blurry Eye'].forEach((n, i) => Q(H, 95, n, `“Windurstian Bulwark”を調べて始まる戦いの、${i + 1}組目に出る`));
Q(['quest', 'crystal', '朔北の爪牙'], 96, ['Count Furfur', 'Count Murmur'], '途中の戦いに出る（Count Furfur 1体と、Count Murmur と Tartalo が2体ずつ）');
Q(['quest', 'crystal', 'オーク軍団掃討作戦'], 82, 'Fingerfilcher Dradzad', '“???”（I-6）を調べると出る'); Q(['quest', 'crystal', '名誉の代償'], 83, 'Madthrasher Zradbodd', '“Underbrush”（F-13）を調べると出る'); Q(['quest', 'crystal', '禍つ闇、襲来'], 96, 'War Lynx', '“???”（I-9）を調べると出る。カンパニエバトルで、獣人軍の兵器“Yagudo Turret”から出てくる物もいる');
Q(['quest', 'jeuno', '未完成の円舞（ワルツ）'], 89, 'Migratory Hippogryph', '“???”（F-5）を調べると出る');
Q(['mission', 'wotg', '黒き奸計の尾'], 136, 'Count Halphas', '“Regal Pawprints”（H-9）を調べると出る'); Q(['mission', 'wotg', '黒き奸計の尾'], 136, 'Dark Demon', 'Count Halphas と一緒に出る');
// 8 ほかの敵が出す物・時間や抽選のNM
def('NMが呼ぶ物', 'Feeblescheme Bhogbigg が呼び出す', ["Bhogbigg's Grenade", "Bhogbigg's Vial"]); def('NMが呼ぶ物', 'Suu Xicu the Cantabile が呼び出す', 'Duu Nazo the Spryfooted'); def('NMが呼ぶ物', "Pallas が連れている。Pallas を倒すと消える", "Pallas's Tiger");
for (const [n, zs] of [['Goblin Pioneer', [84, 96, 89, 175]], ['Blifnix Oilycheeks', [92]], ['Goblin Skirmisher', [81, 88, 91, 95]], ['Goblin Picket', [82, 97]], ['Goblin Toxophilite', [90, 98, 83]]]) def('敵が置く物', `${n} が置く地雷`, 'Goblin Mine', zs);
def('時間・抽選のNM', 'まわりのナットが湧く時に、抽選で代わりに出る（E-7）', 'Hemodrosophila'); def('時間・抽選のNM', 'Orcish Champion が湧く時に、抽選で代わりに出る（G-6）', 'Shatterskull Mippdapp', [85]); def('時間・抽選のNM', '倒されて90分〜2時間ほどで湧き直す。場所は H-6（メリファト山地〔Ｓ〕へ出る所の近く）', 'Emela-ntouka');
def('場所だけ分かるNM', 'H-8 の中庭の2階のあたりに出る（湧く間隔は、資料に書かれていない）', 'Loo Kutto the Pensive'); def('場所だけ分かるNM', '1枚目の地図の H-9 の小部屋に出る（湧く間隔は、資料に書かれていない）', 'Vee Ladu the Titterer'); def('場所だけ分かるNM', 'I-8 の南の小部屋に出る（湧く間隔は、資料に書かれていない）', 'Maa Illmu the Bestower');
// 9 NMの印が付いているが、いつも居る敵
for (const [n, zs] of [['Adaman Quadav', [138, 92]], ['Magnes Quadav', [138, 92]], ['Star Ruby Quadav', [138, 92]], ['Orcish Warlord', [138, 85]], ['Yagudo Eradicator', [138, 97, 99]], ['Yagudo High Priest', [138, 97, 99]], ['Yagudo Knight Templar', [138, 97, 99]], ['Yagudo Missionary', [164, 98]], ['Yagudo Templar', [164]], ['Silver Quadav', [171, 89, 90, 91]], ['Nickel Quadav', [90]], ['Ruby Quadav', [90]], ['Zircon Quadav', [90]], ['Orcish Hexspinner', [83]], ['Yagudo Condottiere', [95]]]) def('いつも居る敵', 'いつも居る敵', n, zs);

const TIMED = /湧き直す|湧く時に|時間で湧く|夜に出る|どれか1つに湧く|話しかけると出る/; let timed = 0;
for (const x of L) { const k = D.has(x.z + '|' + x.nm) ? x.z + '|' + x.nm : D.has('*|' + x.nm) ? '*|' + x.nm : '', d = D.get(k);
  if (!d) { if (TIMED.test(x.i)) timed++; else left.push(x.z + ' ' + x.nm); continue; } used.add(k); kind[d.k] = (kind[d.k] || 0) + 1;
  const g = JSON.stringify([x.z, d.h, d.q, d.v]); if (!out.has(g)) out.set(g, { z: x.z, h: d.h, en: [], ...(d.q ? { q: d.q } : {}), ...(d.v ? { v: 1 } : {}) }); out.get(g).en.push(x.nm); }
// 現代の世界のアビセアン（用語辞典 19626・2026-12-27）：顔ぶれと段階は、同じ系統の過去の世界と同じ。ラテーヌ高原・コンシュタット高地・タロンギ大峡谷だけは現代にしか居ない
const NOW = { 81: [101, 104], 88: [106, 109], 95: [115, 119], 84: [105, 110, 120], 136: [111, 112] };
for (const [zs, a, b, c, col] of [...VW.map(v => [NOW[v[0][0]], ...v.slice(1)]), [[102, 108, 117], ['Prickly Sheep', 'Void Hare'], ['Chesma', 'Tammuz'], 'Dawon', '灰色']]) for (const z of zs) {
  const p = (h, en) => out.set('now' + z + h, { z, h, en: [].concat(en), v: 1 });
  p(jade('無色の') + '（ジェイドは、ル・ルデの庭 G-10 の Assai Nybaem から1,000ギル）', a); p(jade('変色') + '。倒されると、約1時間は出ない', b); p(jade(col + 'の') + '（ジェイドは無くなる）。倒されると、3〜4時間ほどは出ない', c);
}
fs.writeFileSync('src/pastnm.json', '[\n' + [...out.values()].map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log(kind, '足した', Object.values(kind).reduce((a, b) => a + b, 0), '時間・抽選が既に出ている', timed, '残した', left.length, left);
console.log('当たらなかった決まり', [...D.keys()].filter(k => !used.has(k)).join('、'));
