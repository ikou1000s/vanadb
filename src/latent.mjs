// 潜在能力などの「効く条件」を日本語にする（fetch_lsb.mjs の lsb.latent＝LSB sql/item_latents.sql・2026-12-01）
// 条件の番号は LSB data/enums/latent.yaml、生態は data/ecosystems.yaml、ペットは scripts/enum/pet_id.lua で確かめた。
// ゲーム内の説明文は「潜在能力:命中+5」のように条件を書かない物が多いので、条件だけを足す（効果の中身は説明文に任せる）。
export const LATENT_GROUPS = [
  ['hp', 'HP・MP・TP の量'], ['job', 'ジョブ・Lv'], ['status', '状態・食事'], ['time', '曜日・時間・月齢・天候'],
  ['place', '場所・国'], ['party', 'パーティー・ペット'], ['weapon', '武器・装備の欄'], ['vs', '相手の種類'], ['craft', '合成・釣り'], ['other', 'そのほか'],
];
const GROUP = {
  hp: [0, 1, 2, 3, 4, 5, 6, 7, 43, 45, 46, 55, 56], job: [8, 22, 38, 39, 50, 51, 62], status: [13, 14, 25, 49, 57],
  time: [26, 27, 28, 29, 30, 31, 32, 34, 35, 36, 37, 42, 52], place: [12, 17, 18, 19, 20, 23, 44, 48, 53, 54, 58, 63, 64, 65, 66],
  party: [9, 15, 16, 21], weapon: [10, 11, 40, 41, 47], vs: [59, 60, 61], craft: [24],
};
export const latentGroup = id => Object.keys(GROUP).find(k => GROUP[k].includes(id)) || 'other';

const PET = { 0: 'ファイアスピリット', 1: 'アイススピリット', 2: 'エアロスピリット', 3: 'アーススピリット', 4: 'サンダースピリット', 5: 'ウォータースピリット', 6: 'ライトスピリット', 7: 'ダークスピリット',
  8: 'カーバンクル', 9: 'フェンリル', 10: 'イフリート', 11: 'タイタン', 12: 'リヴァイアサン', 13: 'ガルーダ', 14: 'シヴァ', 15: 'ラムウ', 16: 'ディアボロス', 17: 'アレキサンダー', 18: 'オーディン', 19: 'アトモス', 20: 'ケット・シー', 76: 'セイレーン' };
const ECO = { 1: 'アモルフ', 2: 'アクアン', 3: 'アルカナ', 4: 'アーケイックマシン', 5: 'ビースト', 6: '獣人', 7: 'バード', 8: 'デーモン', 9: 'ドラゴン', 10: 'エレメンタル', 11: 'エンプティ',
  12: 'ヒューマノイド', 13: 'リザード', 14: 'ルミニアン', 15: 'ルミニオン', 16: 'プラントイド', 18: 'アンデッド', 19: 'ヴァーミン', 20: 'ヴォラージアン' };
const DAY = { 28: '火', 29: '土', 30: '水', 31: '風', 32: '闇', 34: '氷', 35: '雷', 36: '光' };
const MOON = ['新月', '三日月（満ちる途中）', '上弦の月', '満ちる途中の月', '満月', '欠ける途中の月', '下弦の月', '三日月（欠ける途中）'];
const ELEM = { 1: '火', 2: '氷', 3: '風', 4: '土', 5: '雷', 6: '水', 7: '光', 8: '闇' };
const WEATHER = ['なし', '快晴', '晴れ', '霧', '熱波', '灼熱波', '雨', 'スコール', '砂塵', '砂嵐', '風', '暴風', '雪', '吹雪', '雷', '雷雨', 'オーロラ', '強い光', '妖霧', '闇'];
const NATION = ['サンドリア', 'バストゥーク', 'ウィンダス'];
const CRAFT = { 48: '釣り', 49: '木工', 50: '鍛冶', 51: '彫金', 52: '裁縫', 53: '革細工', 54: '骨細工', 55: '錬金術', 56: '調理' };
const SLOT = { 0: 'メインウェポン', 1: 'サブウェポン', 2: '遠隔武器', 3: '矢弾' };

// ctx: job(id)→名前, zone(id)→名前, buff(id)→名前, item(id)→名前, pet(id)→名前（呼び出しペットなど PET に無い番号）
// 47：奥義クエストで借りる武器（トライアル◯◯・試練の◯◯）は、WSポイントが300たまると潜在能力が消える。獣神印章30枚のBFの武器は逆に、500たまると潜在能力が出る（用語辞典 39417・1764。2026-12-31）
const TRIAL = new Set([16735, 16793, 16892, 16952, 17456, 17507, 17527, 17616, 17654, 17773, 17815, 17933, 18144, 18146]);
// 6：TP潜在武器（ワーグバグナウなど5品とペルデュ◯◯9品）は、ウェポンスキルを撃つ時も効く（用語辞典 2908・39366。2026-12-31）
const TP_WEP = new Set([16602, 16976, 17741, 17946, 18015, 18099, 18358, 18425, 18491, 18588, 18717, 18718, 18850, 18943]);
export function latentText(id, ps, ctx, item) {
  const p = ps[0], lo = Math.min(...ps), hi = Math.max(...ps), many = ps.length > 1;
  const list = f => [...new Set(ps.map(f).filter(Boolean))].join('・');
  const pet = x => PET[x] || (ctx.pet && ctx.pet(x)) || `ペット#${x}`;
  switch (id) {
    case 0: return many ? `HPが${hi}%以下（減るほど強くなる）` : p >= 100 ? 'ダメージを受けた時' : `HPが${p}%以下`; // 100%以下＝いつでも満たす値（ビガイルカラー。ゲームの説明文は「被ダメージ時」）
    case 1: return `HPが${p}%より多い`;
    case 2: return `HPが${hi === 76 ? '75' : hi}%以下でTPが1000未満`; // 76＝「76%未満」（ソーサラーリング。FFXIclopedia は < 76%）
    case 3: return `HPが${p}%より多くTPが1000以上`;
    case 4: return `MPが${hi}%以下`;
    case 5: return `MPが${p}未満`;
    case 6: return TP_WEP.has(+item) ? 'TPが1000未満の時と、ウェポンスキルを撃つ時' : p <= 1 ? 'TPが0の時' : `TPが${p}未満`;
    case 7: return p <= 2 ? 'TPがある時' : `TPが${p}より多い`;
    case 8: return many ? `サポートジョブで変わる（${list(ctx.job)}）` : `サポートジョブが${list(ctx.job)}`;
    case 9: return ps.length > 3 ? `呼んでいるペットの種類で変わる（${ps.length}種）` : `ペットが${list(pet)}`;
    case 10: return '武器を構えている時';
    case 11: return '武器をしまっている時';
    case 12: return 'シグネットの効果中（同じ強さまでの相手と戦う時）';
    case 13: return many ? `次の状態の時：${list(x => ctx.buff(x) || `状態#${x}`)}` : `${list(x => ctx.buff(x) || `状態#${x}`)}の状態の時`;
    case 14: return '食事の効果が無い時';
    case 15: return many ? `パーティーの人数で変わる（${lo}〜${hi}人）` : `パーティーが${p}人以上`;
    case 16: return many ? `同じエリアのパーティーの人数で変わる（${lo}〜${hi}人）` : `同じエリアにパーティーが${p}人以上`;
    case 17: return `ビシージの地域でHPが${p}%未満（サンクション）`;
    case 18: return `ビシージの地域でMPが${p}%未満（サンクション）`;
    case 19: return `アルタナの戦地でHPが${p}%未満（シギル）`;
    case 20: return `アルタナの戦地でMPが${p}%未満（シギル）`;
    case 21: return ps.includes(21) && ps.length === 1 ? 'パーティーの誰かが召喚獣を呼んでいる時' : `パーティーに${list(x => (x === 21 ? '召喚獣' : pet(x)))}がいる時`;
    case 22: return many ? `パーティーにいるジョブで変わる（${list(ctx.job)}）` : `パーティーに${list(ctx.job)}がいる時`;
    case 23: return `${list(x => ctx.zone(x) || `エリア#${x}`)}にいる時`;
    case 24: return `${list(x => CRAFT[x])}のスキルが40未満（サポート無し）`;
    case 25: return '歌かロールの効果中';
    case 26: return many ? '昼と夜で変わる' : list(x => ['昼間（6:00〜18:00）', '夜間（18:00〜6:00）', '夕方から明け方'][x]) || '時間帯';
    case 27: return 'ヴァナの時間帯';
    case 28: case 29: case 30: case 31: case 32: case 34: case 35: case 36: return `${DAY[id]}曜日`;
    case 37: return many ? '月齢で変わる' : MOON[p] || '月齢';
    case 38: case 39: return (p === 0 ? 'ジョブのLvが奇数' : p === 2 ? 'ジョブのLvが偶数' : `ジョブのLvが${p}の倍数`) + (id === 39 ? 'で夜間' : '');
    case 40: return `${list(x => SLOT[x] || `欄#${x}`)}に装備した時`;
    case 41: return 'WSを使う時';
    case 42: return `天候が${list(x => WEATHER[x])}の時`;
    case 43: return `武器を構えてHPが${p}%以下`;
    case 44: return `${list(x => NATION[x])}の国民`;
    case 45: return `MPが${p}%以下（見た目に出る装備のMPだけで数える）`;
    case 46: return `HPが${p}%以上（見た目に出る装備のHPだけで数える）`;
    case 47: return TRIAL.has(+item) ? 'WSポイントが300たまるまで（たまると消える）' : 'WSポイントを500ためた後（その後はずっと効く）';
    case 48: return 'デュナミスの中';
    case 49: return `${list(x => ctx.item(x) || `#${x}`)}を食べている時`;
    case 50: return `ジョブのLvが${hi - 1}以下`;
    case 51: return many ? `ジョブのLvで段階的に（Lv${lo}から）` : `ジョブのLvが${p}以上`;
    case 52: return many ? `天候の属性で変わる（${list(x => ELEM[x])}）` : `${list(x => ELEM[x])}の天候の時`;
    case 53: return list(x => ['自国が支配しているエリア', '自国が支配していないエリア'][x]);
    case 54: return '所属国の街にいる時';
    case 55: return `MPが${p}以上`;
    case 56: return p <= 2 ? '武器を構えている時（MPがある間）' : `武器を構えてMPが${p}より多い`;
    case 57: return 'コルセアのロールの出目が11の時';
    case 58: return 'アサルトの中';
    case 59: return `${list(x => ECO[x] || `生態#${x}`)}の相手に`;
    case 60: case 61: return '特定の種類の相手に';
    case 62: return `メインジョブが${list(ctx.job)}`;
    case 63: return 'アドゥリンの街にいる時';
    case 64: return many ? 'ガリスンの最中（Lvで段階的に）' : 'ガリスンの最中';
    case 65: return 'ビシージの地域（サンクションの食事の効果）';
    case 66: return 'アルタナの戦地（シギルの食事の効果）';
    default: return `条件#${id}`;
  }
}
