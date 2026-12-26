// 入手方法に残っていた英語の仕上げ（2026-12-27・Addness fc1958b6）。タグの外の文字だけを置き換える
// 呼び名が資料で確かめられない物（催しの点の名前など）は、無理に訳さず説明の形にしている
const ALL = [
  ['このtemporary itemが', 'このテンポラリアイテムが'], ['「Common items (all ranks)」の2ページ目', '「どの階級でも交換できる品」の2ページ目'],
  ['クルードアロー', '野矢'], ['crude arrow', '野矢'], ['Dropped from Mobs', 'モンスターが落とす'], ['Dropped from From', 'モンスターが落とす'], ['Chests &amp; Coffers', '宝箱'],
  ['近くのイベントのmoogle', '近くのイベントのモーグリ'], ['その後Moogleに', 'その後モーグリに'],
];
const ONE = {
  22047: [['mandy Chacharoon×30。', 'マンドラゴラマニアの点30で、Chacharoonと交換。']], 22048: [['mandy Chacharoon×30。', 'マンドラゴラマニアの点30で、Chacharoonと交換。']], 22049: [['mandy Chacharoon×30。', 'マンドラゴラマニアの点30で、Chacharoonと交換。']],
  10033: [['Silver Tier during Round 7（2025年11月）', '第7回（2025年11月）のシルバーの賞品']],
  10162: [['Blurple Behemoth Bashing 101: achieve Heroic rank.', '催しの「Blurple Behemoth Bashing 101」で、「Heroic」の段階まで進める。']],
  10288: [['Can be randomly obtained while redeeming Phantom Wizened Worms.', 'ミーブル・バローズの虫（Phantom Wizened Worm）を交換した時に、ランダムで手に入る。']],
  10841: [['30,000 Research marks after Researcher rank', '「Researcher」の位になった後、リサーチの点30,000']],
  10852: [['Wizened phantom worm exchange', 'ミーブル・バローズの虫（Phantom Wizened Worm）との交換']],
  10924: [['Rank 3 prize as of', '次の回からは3等の賞品']], 9182: [['Common Rank 3 price after 2021', '2021年より後は、よくある3等の賞品']],
  11062: [['Instructor Expedition - 25,000 Research Marks upon completion', '「Instructor」の遠征を終えた後、リサーチの点25,000']],
  28531: [['26,000 Research Marks - Must have completed all Instructor Expeditions in Batallia Downs.', 'リサーチの点26,000。バタリア丘陵の「Instructor」の遠征を全部終えている事が条件。']],
  1135: [['great blue', '']], 569: [['Click on &quot;Clay&quot; at', '「Clay」を調べる：'], ['Click on "Clay" at', '「Clay」を調べる：']],
  3654: [['くわしくはguideを参照。', 'ヴァレンティオン・デーの催しでもらえた品。']],
  13229: [['Put down Snoll', 'モンスター飼育のスノールを手放す']], 1780: [['Used for ENMS', 'ENMで使う']],
  15238: [['「Just wanted to chat」を選ぶ', '世間話の選択肢を選ぶ']], 15533: [['VCS memberに', 'VCSの係員に']],
  15839: [['Probably from a Vermin made Liquidation Team.', 'ヴァーミン類で作った「Liquidation Team」の迷宮から出るとみられる。']],
  15937: [['だいじなものTonberry keyで', 'だいじなもの「トンベリ座のカギ」で']], 15938: [['だいじなものTonberry keyが', 'だいじなもの「トンベリ座のカギ」が']],
  16273: [['Obtained through Chocobo Official Races, by winning Monster Race #5 (&quot;Lethal Race&quot;).', 'チョコボレースの公式レースで、モンスターレースの5番目に勝つともらえる。']],
  17299: [['Varies ~2,500 gil', '約2,500ギル（変わる）']], 18722: [['12 for 2 Jettons', 'ジェトン2枚で12個']], 18824: [['15 minutes', '15分'], ['3 - 6', '3〜6人']],
  18879: [['Items were distributed within FINAL FANTASY XI via the Mog House Management Union (MHMU)&#39;s delivery service.', 'ゲームの中の宅配で配られた。'], ["Items were distributed within FINAL FANTASY XI via the Mog House Management Union (MHMU)'s delivery service.", 'ゲームの中の宅配で配られた。']],
  1894: [['「Other mystery box」', '中身の分からない箱（そのほか）']], 25777: [['「mystery box」', '中身の分からない箱']], 25778: [['「mystery box」', '中身の分からない箱']],
  19021: [['(Common items)', '（どの階級でも買える品）']], 20762: [['だいじなものSparkling tail feather', 'だいじなもの「Sparkling tail feather」']],
  21509: [['tiptrusポイントを10,000', '催しの点を10,000']], 23805: [['From the black-haired Cafe Maid, 2022 onwards.', '2022年から。黒い髪のカフェの店員（Cafe Maid）から。']],
  23866: [['Mini-event. Beat the qualifying time in any beginner zone.', '（ミニイベント）。初級のエリアのどれかで、決められた時間より早く終える。']],
  25604: [['(30 bovine brands)', '（牛の焼き印30個）']], 26944: [['「whatever the master deems」を', '「おまかせ」にあたる選択肢を']],
  28398: [['Possible spoils while defeating an HNM-class while participating as a Gladiator.', 'モンストロスの対戦で、HNM級を倒した時の戦利品として出ることがある。']],
  29313: [['All cities, towns and Mog Garden see Porter Moogle page', '三国・ジュノなどの街とモグガーデン']], 3503: [['50,000 hallmarks', 'ホールマーク50,000']],
  3707: [['Reward for buying Memorial Book.', '記念の本を買った人へのコードの特典。']], 3888: [['wizened worm', 'ミーブル・バローズの虫']], 3889: [['wizened worm', 'ミーブル・バローズの虫']], 3890: [['wizened worm', 'ミーブル・バローズの虫']], 3891: [['wizened worm', 'ミーブル・バローズの虫']],
  3976: [['(Possible evaluation drop)', '（評価の戦利品として出る可能性）']], 4100: [['Goblins (armored)', 'ゴブリン（鎧を着た種類）']], 4309: [['「Content level 125」の2ページ', 'コンテンツレベル125の2ページ目']], 4474: [['bluefishのエサ', 'この魚のエサ']],
  5301: [['Using the', ''], ['creates a Redbook Page.', 'を使うと手に入る。']], 5303: [['Using the', ''], ['creates a Whitebook Page.', 'を使うと手に入る。']], 5324: [['Using the', ''], ['creates a Bluebook Page.', 'を使うと手に入る。']],
  6103: [['SW corner of', '南西の角：']], 6104: [["Go through Ordelle&#39;s Caves (use Proto-Waypoint warp if available) use exit 3 on Southeastern side.", 'オルデール鍾乳洞を通り、南東の3番の出口から出る（使えるなら、プロトウェイポイントで近くへ）。'], ["Go through Ordelle's Caves (use Proto-Waypoint warp if available) use exit 3 on Southeastern side.", 'オルデール鍾乳洞を通り、南東の3番の出口から出る（使えるなら、プロトウェイポイントで近くへ）。']], 6117: [['(in canyon in hills by H-7)', '（H-7の近くの、丘の間の谷）']],
  6606: [['Blazing Buffaloes cowbellの', '催しの牛の鈴の']], 6700: [['Limit Tier prize from round 8 onwards.', '第8回から、いちばん上の段階（Limit Tier）の賞品。']], 6715: [['別の点（plaudits）', '別の点']],
  8714: [['First distribution', '1回目の配布'], ['Second distribution', '2回目の配布']], 9168: [['May 2026: Receive 3 as a Bronze Tier reward.', '2026年5月：ブロンズの賞品として3個。']], 9895: [['Open Gates #B1~#B6 in order in', '#B1〜#B6の扉を順に開ける：']],
  604: [['subjob', 'サポートジョブ']], 6489: [['(Darkness bubble)', '（黒い泡の中）'], ['（Darkness bubble）', '（黒い泡の中）']], 9216: [['(Darkness bubble)', '（黒い泡の中）'], ['（Darkness bubble）', '（黒い泡の中）']],
  17074: [['(for 500 points)', '（500点）']], 17386: [['（broken rodが要る）', '（折れた太公望の釣竿が要る）']], 10052: [['(500 grind)', '']],
  5916: [['Chocolate rarab tail', 'チョコレートのララブのしっぽ']], 5920: [['Chocolate rarab tail', 'チョコレートのララブのしっぽ']],
};
// 古い宝箱の装備に付くオーグメント（性能の言い方はゲームの文に合わせる）
const AUG_IDS = new Set([11878, 12293, 12602, 12731, 13054, 13200, 13207, 13464, 13595, 13597, 13643, 13712, 13783, 13922, 14182, 14420, 15931, 15932, 16008, 16252, 16253, 16255, 16256, 16263, 16286, 16287, 16289, 16290, 16295, 16423, 16485, 16971, 17054, 18875, 28630]);
const AUG = [[/Pet: Attack, Ranged Attack/g, 'ペット：攻・飛攻'], [/Pet: ?/g, 'ペット：'], [/Spell interruption rate(?: down)? ?-?(\d+)(?:~-(\d+))?%/gi, (m, a, b) => '詠唱中断率-' + a + (b ? '〜-' + b : '') + '%'], [/Enemy Critical Hit Rate/g, '敵のクリティカルヒット率'], [/Conserve MP/g, 'コンサーブMP'], [/Magic Attack Bonus/g, '魔攻'], [/Magic Defense(?: Bonus)?/g, '魔防'], [/Magic Accuracy/g, '魔命'], [/Ranged Accuracy/g, '飛命'], [/Ranged Attack/g, '飛攻'], [/Enha\.mag\. skill/g, '強化魔法スキル'], [/Enfeebling Magic Skill/g, '弱体魔法スキル'], [/Elemental Magic Skill/g, '精霊魔法スキル'], [/Blue Magic Skill/g, '青魔法スキル'], [/Divine Magic(?: Skill)?/g, '神聖魔法スキル'], [/Wind Instrument Skill/g, '管楽器スキル'], [/Great Axe Skill/g, '両手斧スキル'], [/Great Sword Skill/g, '両手剣スキル'], [/Great Katana Skill/g, '両手刀スキル'], [/Polearm Skill/g, '両手槍スキル'], [/Marksmanship Skill/g, '射撃スキル'], [/Archery Skill/g, '弓術スキル'], [/Sword Skill/g, '片手剣スキル'], [/Shield Skill/g, '盾スキル'], [/Club Skill/g, '片手棍スキル'], [/HP recovered while healing/g, 'ヒーリングHP'], [/MP recovered while healing/g, 'ヒーリングMP'], [/Resist Paralyze/g, 'レジストパライズ'], [/Resist Gravity/g, 'レジストグラビティ'], [/Resist Bind/g, 'レジストバインド'], [/Resist Curse/g, 'レジストカーズ'], [/Resist Virus/g, 'レジストウィルス'], [/Resist Silence/g, 'レジストサイレス'], [/Subtle Blow/g, 'モクシャ'], [/Physical Damage Taken/g, '被物理ダメージ'], [/Damage Taken/g, '被ダメージ'], [/Skillchain(?=ダメージ)/g, '連携'], [/Enmity/g, '敵対心'], [/Evasion/g, '回避'], [/Accuracy/g, '命中'], [/Attack/g, '攻'], [/Defense/g, '防'], [/Strength/g, 'STR'], [/Charisma/g, 'CHR'], [/Mind/g, 'MND'], [/Intelligence/g, 'INT'], [/ ?\|\}/g, '']];
export const acqHit = new Set();
export function acqLeft(id, h) {
  const one = ONE[id] || [], aug = AUG_IDS.has(+id);
  const r = h.split(/(<[^>]*>)/).map(t => {
    if (t[0] === '<' || !/[A-Za-zク]/.test(t)) return t;
    for (const [a, b] of ALL) if (t.includes(a)) t = t.replaceAll(a, b);
    for (const [a, b] of one) if (t.includes(a)) { t = t.replaceAll(a, b); acqHit.add(id + a); }
    if (aug) for (const [a, b] of AUG) t = t.replace(a, b);
    return t;
  }).join('');
  return r.replace(/<li>\s*<\/li>/g, '');
}
export const acqMiss = () => Object.entries(ONE).filter(([id, l]) => !l.some(([a]) => acqHit.has(id + a))).map(([id]) => id);
