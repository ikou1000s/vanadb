// ジョブのページの「ジョブポイントのギフト」の節（data/jpgifts.json・fetch_jpgifts.mjs）
// 見出しは英語の説明を自分の言葉で短く日本語にした物（ゲーム内の表記とは違うことがある）。無い物は英語のまま
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = path.join(ROOT, 'data', 'jpgifts.json');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const JA = {
  'physical defense bonus': '防御力', 'attack bonus': '攻撃力', 'ranged attack bonus': '飛攻', 'accuracy bonus': '命中', 'ranged accuracy bonus': '飛命',
  'magic attack bonus': '魔法攻撃力', 'magic defense bonus': '魔法防御力', 'magic accuracy bonus': '魔法命中', 'magic evasion bonus': '魔法回避', 'physical evasion bonus': '回避',
  'capacity point bonus': 'キャパシティポイントの獲得量', superior: 'スペリア（装備できる段階）', '1 hour delay': 'SPアビリティの再使用時間の短縮',
  'critical damage bonus': 'クリティカルのダメージ', 'critical hit bonus': 'クリティカルヒット率', 'critical defense bonus': '被クリティカルの軽減',
  'dark magic skill bonus': '暗黒魔法スキル', 'enhancing magic skill bonus': '強化魔法スキル', 'elemental magic skill bonus': '精霊魔法スキル', 'elemental skill bonus': '精霊魔法スキル',
  'healing magic skill bonus': '回復魔法スキル', 'divine magic skill bonus': '神聖魔法スキル', 'enfeebling magic skill bonus': '弱体魔法スキル', 'summoning magic skill bonus': '召喚魔法スキル',
  'blue magic skill bonus': '青魔法スキル', 'ninjutsu skill bonus': '忍術スキル', 'singing skill bonus': '歌唱スキル', 'string instrument skill bonus': '弦楽器スキル',
  'wind instrument skill bonus': '管楽器スキル', 'handbell skill bonus': '風水鈴スキル', 'geomancy skill bonus': '風水魔法スキル', 'guarding skill bonus': 'ガードスキル',
  'skillchain bonus': '連携のダメージ', 'magic damage bonus': '魔法ダメージ', 'magic burst damage bonus': 'マジックバーストのダメージ',
  'weapon skill damage': 'ウェポンスキルのダメージ', 'weapon skill damage bonus': 'ウェポンスキルのダメージ',
  'true shot effect': 'トゥルーショットの効果', 'dead aim effect': 'デッドエイムの効果', 'velocity shot effect': 'ベロシティショット中の遠隔攻撃の間隔の短縮', 'snapshot effect': '遠隔攻撃の間隔の短縮（スナップショット）',
  'barrage effect': '乱れ撃ちの弾数', 'reduced ammunition consumption': '矢弾を減らさない率', 'quick draw delay': 'クイックドローの再使用時間の短縮',
  'fencer effect': 'フェンサーのTPボーナス', 'enhances fencer effect': 'フェンサーの効果', 'double attack effect': 'ダブルアタック率', 'double attack chance': 'ダブルアタック率', 'healing magic cast time': '回復魔法の詠唱時間の短縮', 'familiar attribute bonus': 'ペットの能力値', 'conserve tp effect': 'コンサーブTPの効果', 'zanshin chance': '残心の効果', 'hasso and seigan effect': '八双の残心・星眼のカウンターが出る確率の上限', "avatar's favor effect": '神獣の加護の効果', 'triple attack chance': 'トリプルアタック率', 'triple attack bonus': 'トリプルアタック率',
  'counter effect': 'カウンター率', 'counter damage': 'カウンターのダメージ', 'martial arts effect': '格闘の攻撃間隔の短縮（マーシャルアーツ）', 'dual wield effect': '二刀流の効果',
  'subtle blow effect': 'モクシャ', 'subtle blow effect bonus': 'モクシャ', 'store tp effect': 'ストアTPの効果', 'conserve tp effect bonus': 'コンサーブTPの効果',
  'zanshin effect': '残心の効果', 'zanshin effect bonus': '残心の効果', 'zanshin chance bonus': '残心の効果', 'third eye effect': '心眼で避けられる回数',
  'daken effect': '打剣の効果', 'ninjutsu effect duration': '忍術の効果時間', 'inquartata effect': 'インクァルタタの効果', 'shield mastery effect': 'シールドマスタリーの効果',
  'protect effect': 'プロテスの効果', 'cure potency bonus': 'ケアルの回復量', 'regen bonus': 'リジェネの回復量', 'healing magic cast time decrease': '回復魔法の詠唱時間の短縮',
  'fast cast effect': 'ファストキャスト', 'enhanced fast cast effect': 'ファストキャスト', 'enspell damage': 'エン系魔法のダメージ', 'enhanced weapon enchantment damage': 'エン系魔法のダメージ',
  'elemental celerity effect': '精霊魔法の詠唱時間の短縮', 'stratagem recast time': '戦術魔道書の再使用時間の短縮',
  'enhancing magic received duration': '受ける強化魔法の効果時間', 'enh. magic received duration': '受ける強化魔法の効果時間',
  'song effect duration': '歌の効果時間', 'song spellcasting time': '歌の詠唱時間の短縮', 'blue magic effect': '青魔法の効果', 'job trait bonus': '青魔法でつくジョブ特性の段階（ギルスティール・ダブルアタック・オートリフレシュは除く）', 'jobs trait bonus': '青魔法でつくジョブ特性の段階（ギルスティール・ダブルアタック・オートリフレシュは除く）',
  'dread spikes effect': 'ドレッドスパイクの効果', 'blood pact recast time': '契約の履行の再使用時間の短縮',
  'treasure hunter bonus': 'トレジャーハンター', 'maximum treasure hunter value': 'トレジャーハンターの上限', 'maximum finishing moves bonus': 'フィニシングムーブの上限',
  'avatar/spirit mag. atk. & def. bonus': '召喚獣の魔法攻撃力・魔法防御力', 'avatar/spirit phys. acc. & eva. bonus': '召喚獣の命中・回避', 'avatar/spirit phys. atk. & def. bonus': '召喚獣の攻撃力・防御力',
  'avatar/spirit mag. acc. & eva. bonus': '召喚獣の魔法命中・魔法回避', 'avatar/spirit mac. acc. & eva. bonus': '召喚獣の魔法命中・魔法回避', 'spirit/avatar mag. acc. & eva. bonus': '召喚獣の魔法命中・魔法回避',
  'familiar phys. acc. and eva. bonus': 'ペットの命中・回避', 'familiar phys. atk. and def. bonus': 'ペットの攻撃力・防御力', 'familiar physical attack and physical defense bonus': 'ペットの攻撃力・防御力',
  'familiar tp bonus': 'ペットのTPボーナス', 'pet attribute bonus': 'ペットの能力値', 'sic and ready recast time': 'ほんきだせ・しじをさせろの再使用時間の短縮',
  'wyvern phys. acc. and eva. bonus': '飛竜の命中・回避', 'wyvern mag. acc. and eva. bonus': '飛竜の魔法命中・魔法回避', 'wyvern attribute increase effect': '飛竜のステータスアップ1回ごとの、自分が2回攻撃する確率', 'restoring/smiting breath delay': 'ブレスの再使用時間の短縮',
  'automaton mag. acc. and eva. bonus': 'オートマトンの魔法命中・魔法回避', 'automation mag. acc. and eva. bonus': 'オートマトンの魔法命中・魔法回避',
  'automaton mag. atk. and def. bonus': 'オートマトンの魔法攻撃力・魔法防御力', 'automation mag. atk. and def. bonus': 'オートマトンの魔法攻撃力・魔法防御力',
  'automaton phys. atk. and def. bonus': 'オートマトンの攻撃力・防御力', 'automation phys. atk. and def. bonus': 'オートマトンの攻撃力・防御力', 'automaton physical attack and defense bonus': 'オートマトンの攻撃力・防御力',
  'automaton phys. acc. and eva. bonus': 'オートマトンの命中・回避', 'automation phys. acc. and eva. bonus': 'オートマトンの命中・回避', 'automaton physical accuracy and physical evasion bonus': 'オートマトンの命中・回避',
  'automaton elemental capacity bonus': 'オートマトンの属性の容量', 'automation elemental capacity bonus': 'オートマトンの属性の容量',
};
export const giftJa = k => JA[k] || k;
// 単位・覚える魔法・誤りの直しは、公式の「ギフト一覧」（2021年6月10日時点・forum.square-enix.com/ffxi/threads/45363）から（2027-01-01・全22ジョブを照らした）
const PCT = new Set(['capacity point bonus', 'critical hit bonus', 'double attack chance', 'critical damage bonus', 'weapon skill damage bonus', 'counter effect', 'counter damage', 'regen bonus', 'magic burst damage bonus', 'treasure hunter bonus', 'triple attack chance', 'protect effect', 'dread spikes effect', 'song effect duration', 'true shot effect', 'dead aim effect', 'hasso and seigan effect', 'store tp effect', 'skillchain bonus', 'daken effect', 'ninjutsu effect duration', 'wyvern attribute increase effect', 'blue magic effect', 'reduced ammunition consumption', 'enh. magic received duration', 'inquartata effect']);
const DOWN = { 'subtle blow effect': '%', 'healing magic cast time': '%', 'elemental celerity effect': '%', 'fast cast effect': '%', 'critical defense bonus': '%', 'velocity shot effect': '%', 'snapshot effect': '%', 'song spellcasting time': '%', 'sic and ready recast time': '秒', 'restoring/smiting breath delay': '秒', 'blood pact recast time': '秒', 'quick draw delay': '秒', 'stratagem recast time': '秒', '1 hour delay': '分', 'martial arts effect': '' };
const amount = (k, v) => (k in DOWN ? ` ${v}${DOWN[k]}` : ` +${v}${PCT.has(k) ? '%' : ''}`);
// 有志のデータに無い「魔法を覚える」ギフト：[ジョブ, JP, 魔法]
const LEARN = [[3, 100, 'リレイズIV'], [3, 1200, 'フルケア'], [4, 100, 'ファイア・ブリザド・エアロ・ストーン・サンダー・ウォータのVI'], [4, 550, 'アスピルIII'], [4, 1200, 'デス'], [5, 100, 'ファイア・ブリザド・エアロ・ストーン・サンダー・ウォータのV'], [5, 550, 'アドルII・ディストラIII・フラズルIII'], [5, 1200, 'リフレシュIII・ストライII'], [7, 100, 'エンライトII'], [8, 100, 'エンダークII'], [8, 550, 'ドレインIII'], [10, 100, '各属性のスレノディII'], [13, 100, '空蝉の術:参'], [20, 100, '各属性の陣II（砂塵の陣IIなど）'], [20, 1200, '各属性の計II（土門の計IIなど）'], [21, 100, 'ファイア・ブリザド・エアロ・ストーン・サンダー・ウォータのV'], [21, 550, 'アスピルIII'], [21, 1200, 'ファイラ・ブリザラ・エアロラ・ストンラ・サンダラ・ウォタラのIII'], [22, 550, 'ストライ']];
// 有志のデータの誤り：[ジョブ, JP, 効果, 元の値, 正しい値]。同じ効果の並びは 10・15・20・25
const FIX = [[14, 500, 'wyvern mag. acc. and eva. bonus', 10, 15]];

let byJob = null;
const load = () => {
  if (byJob) return byJob;
  byJob = new Map();
  if (!fs.existsSync(F)) return byJob;
  for (const [job, jp, key, v0] of JSON.parse(fs.readFileSync(F, 'utf8')).list) {
    const fx = FIX.find(x => x[0] === job && x[1] === jp && x[2] === key && x[3] === v0), v = fx ? fx[4] : v0;
    if (!byJob.has(job)) byJob.set(job, []);
    byJob.get(job).push({ jp, key, v });
  }
  return byJob;
};

// { n: 段の数, html } を返す（データが無ければ n: 0）
export function giftSection(jobId) {
  const l = load().get(jobId) || [];
  if (!l.length) return { n: 0, html: '' };
  const sup = { n: 0 };
  const steps = new Map();
  for (const g of l) {
    const ja = giftJa(g.key);
    let txt;
    if (g.key === 'superior') { sup.n += g.v; txt = `スペリア${sup.n}（Su${sup.n}の装備を着けられる）`; } else txt = `${ja}${amount(g.key, g.v)}`;
    if (!steps.has(g.jp)) steps.set(g.jp, []);
    steps.get(g.jp).push(txt);
  }
  for (const [j, jp, m] of LEARN) if (j === jobId) steps.set(jp, [`${m}を覚える`, ...(steps.get(jp) || [])]);
  const rows = [...steps].sort((a, b) => a[0] - b[0]).map(([jp, t]) => `<div class="r"><div class="c-n"><b>${jp.toLocaleString()} JP</b></div><div class="c-fx">${t.map(esc).join('、')}</div></div>`).join('');
  return {
    n: steps.size,
    html: `<div class="tbl simple2"><div class="r h"><div class="c-n">使ったJP</div><div class="c-fx">貰える効果</div></div>${rows}</div>
<p class="src">どの段も、前の段の分に足されます（公式の説明はどれも「+◯します」の書き方です）。Lv99の時だけ効きます。数字は有志が公開しているゲームのデータ（GPLv3）で、2027年1月1日に公式の<a href="https://forum.square-enix.com/ffxi/threads/45363" rel="noopener" target="_blank">ギフト一覧</a>（2021年6月時点）と全部の段を照らし、単位と覚える魔法を足しました。効果の名前は短く書き直した物で、ゲーム内の表記とは違うことがあります。</p>`,
  };
}
