// 装備の入手方法（FFXIclopedia・CC BY-SA 3.0 の「How to Obtain」。src/obtain.json・tools/obtain/fetch.mjs）を、日本語の名前に置き換えて出す
// 見出し（入手の種類）は日本語に、地名・アイテム名・だいじなものは日本語の名前に（地名は地図へリンク）。説明の文は英語のまま。
// 文を消した所に、字数だけ残す。検索に載せるかの判定（build.mjs）が、注記の長さで変わらないように足し戻す（12/26）
export const cutNote = (cut, html) => cut ? `<!--n${html.replace(/<[^>]+>/g, '').replace(/\s+/g, '').length}-->` : html;
export const NOTE_CUT = 42; // 出典の注記を短くした字数
import { acqLeft } from './acqleft.mjs';
import { pieces, isRfSec } from './reforge.mjs';
import { fixQuests, JA_FIX } from './quest_fix.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { enIndex } from './itemkey.mjs';
import { famKeys, famJa } from './family.mjs';

const HEAD = {
  "17th vana'versary": '17周年の催し', 'physical goods bonus': '商品の特典', '10th anniversary concert': '10周年のコンサート', 'adoulin ring upgrade': 'アドゥリンの指輪の強化',
  'odyssey': 'オデシー', 'sortie': 'ソーティ', 'ambuscade': 'アンバスケード', 'omen': 'オーメン', 'dynamis': 'デュナミス', 'dynamis - divergence': 'デュナミス-ダイバージェンス', 'dynamis divergence': 'デュナミス-ダイバージェンス',
  'adventurer gratitude campaign': '冒険者さん大感謝キャンペーン', 'anniversary events': '周年の催し', 'mog bonanza': 'モグボナンザ', 'high-tier mission battlefields': '上位ミッションバトルフィールド', 'high-tier battlefields': '上位バトルフィールド', 'unity concord': 'ユニティ', 'unity': 'ユニティ', 'unity wanted battles': 'ユニティ・ウォンテッド',
  'sparks': 'スパークス', 'sparks of eminence': 'スパークス', 'records of eminence': 'エミネンス・レコード', 'domain invasion': 'ドメインベージョン', 'geas fete': 'ギアスフェット', 'escha': 'エスカ', 'reisenjima': '醴泉島',
  'vagary': 'ベガリー', 'skirmish': 'スカーム', 'voidwatch': 'ヴォイドウォッチ', 'abyssea': 'アビセア', 'assault': 'アサルト', 'salvage': 'サルベージ', 'nyzul isle': 'ナイズル島', 'nyzul isle investigation': 'ナイズル島',
  'einherjar': 'エインヘリヤル', 'limbus': 'リンバス', 'campaign': 'カンパニエ', 'wildskeeper reives': 'ワイルドキーパー・レイヴ', 'reives': 'レイヴ', 'coalition assignments': '傭兵の依頼',
  'quest': 'クエスト', 'quests': 'クエスト', 'mission': 'ミッション', 'missions': 'ミッション', 'synthesis': '合成', 'crafting': '合成', 'desynthesis': '合成分解', 'synergy': '錬成',
  'purchased from': 'お店', 'vendor': 'お店', 'vendors': 'お店', 'npc': 'NPC', 'tutorial npc': 'チュートリアルのNPC', 'tutorial npcs': 'チュートリアルのNPC', 'dropped from': 'ドロップ', 'drop': 'ドロップ', 'drops': 'ドロップ', 'stolen from': 'ぬすむ', 'treasure casket': '宝箱（トレジャーキャスケット）', 'treasure chests': '宝箱', 'chests': '宝箱',
  'aeonic weapons': 'イオニックウェポン', 'mythic weapons': 'ミシック', 'relic weapons': 'レリック', 'empyrean weapons': 'エンピリアン', 'ergon weapons': 'エルゴン', 'magian trials': 'メイジャンの試練', 'magian': '魔法試練',
  'reforged artifact armor': 'AF（リフォージ）', 'reforged relic armor': 'レリック装束（リフォージ）', 'reforged empyrean armor': 'エンピリアン装束（リフォージ）', 'reforged artifact armor +2': 'AF＋2（リフォージ）', 'reforged artifact armor +3': 'AF＋3（リフォージ）',
  'reforged relic armor +2': 'レリック装束＋2', 'reforged relic armor +3': 'レリック装束＋3', 'reforged empyrean armor +2': 'エンピリアン装束＋2', 'reforged empyrean armor +3': 'エンピリアン装束＋3',
  'login campaign': 'ログインキャンペーン', 'kupon': 'クーポン', 'gobbie mystery box': 'ゴブリンの不思議箱', 'mog garden': 'モグガーデン', 'fishing': '釣り', 'chocobo digging': 'チョコボ掘り', 'helm': '採集',
  'battlefield': 'バトルフィールド', 'bcnm': '印章BF（BCNM）', 'ksnm': '印章BF（KSNM）', 'enm': 'ENM', 'hennetiel': 'ヘンネ', 'delve': 'メナスインスペクター', 'master trials': 'マスタートライアル', 'ambuscade armor': 'アンバスケード装束',
  'auction house': '競売', 'bazaar': 'バザー', 'trade': 'トレード', 'exchange': '交換', 'conquest points': '個人戦績', 'imperial standing': '軍票', 'allied notes': '戦績', 'bayld': 'ベヤルド', 'gallimaufry': 'ガリモーフリ',
  'dropped by': 'ドロップ', 'trial of the magians': 'メイジャンの試練', 'merchants': 'お店', 'guild merchants': 'ギルドのお店', 'special event': 'イベント', 'special events': 'イベント', 'dealer moogle': 'ディーラーモーグリ', 'guild merchant': 'ギルドのお店', 'contests': 'コンテスト', 'contest': 'コンテスト', 'community event': 'コミュニティイベント', 'community events': 'コミュニティイベント',
  'abjuration': '呪物（アブジュレーション）', 'ambuscade rewards': 'アンバスケード', "aurix's relic reforging service": 'レリックの強化（Aurix）', 'unity concord wanted battles': 'ユニティ・ウォンテッド', 'walk of echoes': 'ウォークオブエコーズ', 'domain points exchange': 'ドメインポイントの交換',
  'reforged relic armor +4': 'レリック装束＋4', 'reforged artifact armor +4': 'AF＋4', 'reforged empyrean armor +1': 'エンピリアン装束＋1', 'reforged relic armor +1': 'レリック装束＋1', 'reforged artifact armor +1': 'AF＋1', 'meeble burrows': 'ミーブル・バローズ', 'tenshodo coffer': '天晶堂の箱',
  'nyzul isle uncharted area survey': 'ナイズル島（未踏査区域）', 'festive moogle': 'フェスティブモーグリ', "peacekeepers' coalition": 'ピースキーパー・ワークス', 'repeat login campaigns': 'ログインキャンペーン', 'repeat login campaign': 'ログインキャンペーン', 'curio vendor moogle': 'よろず屋モーグリ', 'legion': 'レギオン',
  'notes': 'メモ', 'prime weapon tempering': 'プライム武器の鍛錬', 'other': 'そのほか', 'assault points': '作戦戦績', 'limbus rewards': 'リンバス', 'battle trophies': '戦利品', 'gold sturdy pyxis': '頑丈な箱（金）', 'wildskeeper reive': 'ワイルドキーパー・レイヴ', 'garrison': '駐屯軍（ガリスン）',
  // 合成の種類・ギルドポイント・クルオ（値段の行「150,000 Smithing Guild Points」などに出る。12/3）
  'guild points': 'ギルドポイント', 'cruor': 'クルオ', 'smithing': '鍛冶', 'goldsmithing': '彫金', 'woodworking': '木工', 'clothcraft': '裁縫',
  'leathercraft': '革細工', 'bonecraft': '骨細工', 'alchemy': '錬金術', 'cooking': '調理',
  // 見出しに英語のまま残っていた種類（12/3。サイトの他の表と同じ言い方：採掘・伐採・収穫・発掘・潮干狩り・ぶんどる）
  'dynamis-divergence': 'デュナミス-ダイバージェンス', 'mining': '採掘', 'logging': '伐採', 'harvesting': '収穫', 'excavating': '発掘', 'excavation': '発掘', 'clamming': '潮干狩り',
  'sold by': 'お店', 'contained in': '中から出る', 'dispensed from': '出てくる所', 'dispensed by': '出てくる所', 'despoiled from': 'ぶんどる', 'besieged': 'ビシージ', 'seasonal events': '季節のイベント', 'seasonal event': '季節のイベント',
  'mini-quest': 'ミニクエスト', 'historical background': '名前の由来', 'derivations': '名前の由来', 'cruor points': 'クルオ', 'treasure caskets': '宝箱（トレジャーキャスケット）', 'chocobuck exchange centers': 'チョコボレースの交換所（VCS）',
  'high-tier mission battlefield': '上位ミッションバトルフィールド', 'unity wanted notorious monster': 'ユニティ・ウォンテッド', 'salvage upgrade': 'サルベージ装備の強化', 'ambuscade equipment upgrades': 'アンバスケード装備の強化', 'skirmish armor upgrades': 'スカーム装備の強化',
  'skcnm': '印章BF（魔神印章）', 'voidwatch notorious monsters': 'ヴォイドウォッチ', 'moblin maze mongers': 'メイズモンガー', 'alluvion skirmish': 'アルビオン・スカーム', 'mellidopt wing exchange': 'メリドプトの羽根の交換', 'merchant': 'お店', 'quest rewards': 'クエスト', 'mission rewards': 'ミッション',
  // サイト内で言い方が決まっている物（12/3。栽培＝栽培の表、カンパニエ＝上の campaign、エスカッション・インカージョン・クラフターポイント＝obtain_ja.json の訳）
  'gardening': '栽培', 'campaign ops': 'カンパニエops', 'campaign unions': 'カンパニエ・ユニオン', 'campaign union': 'カンパニエ・ユニオン', 'escutcheons': 'エスカッション', 'escutcheon': 'エスカッション',
  'crafter points': 'クラフターポイント', 'incursion': 'インカージョン', 'data mining': 'データ解析',
  // 見出し [[Monster Rearing#Collect Items|Collected From]]（12/4。中の行は飼育のモンスター名。操作名「アイテム採取」は用語辞典 31583）
  'collected from': 'モンスター飼育（アイテム採取）',
  // 英語のまま残っていた見出しのうち、表の既存の言い方に揃えられる物と公式名の決まっている物（12/4。ユニティポイント＝32088、軍票・ビシージ・サルベージ・スカーム・ギルドのお店・バトルフィールドは上の言い方、蝕世のエンブリオ・チョコボ育成・モンストロス・プレッジは公式名）
  'unity accolades': 'ユニティポイント', 'imperial standing accolades exchange': '軍票の交換', 'besieged rewards': 'ビシージ', 'salvage ii upgrade': 'サルベージII装備の強化', 'salvage ii upgrades': 'サルベージII装備の強化',
  'skirmish weapon upgrades': 'スカーム武器の強化', 'skirmish weapon upgrade': 'スカーム武器の強化', 'relic armor upgrade': 'レリック装束の強化', 'artifact armor upgrade': 'AFの強化', 'armor exchange': '防具の交換', 'event': 'イベント', 'guild vendor': 'ギルドのお店',
  'battlefields': 'バトルフィールド', 'enm reward exchange': 'ENMの報酬の交換', 'chocobo raising': 'チョコボ育成', 'the voracious resurgence missions': 'ミッション「蝕世のエンブリオ」', 'monstrosity': 'モンストロス・プレッジ', 'upgrading': '強化', 'prime weapon forging': 'プライム武器の作成',
  // 公式の日本語を FF11用語辞典（wiki.ffo.jp）で確かめた物（12/3。宝探し＝公式名「宝探し」・用語辞典の記事名読みに The Chocobo Hot and Cold Game）
  'monster rearing': 'モンスター飼育', 'green thumb moogle': 'グリーンサム・モーグリ', 'the chocobo hot and cold game': '宝探し', 'chocobo hot and cold game': '宝探し',
  'sinister reign': 'シニスターレイン', 'ballista': 'バリスタ', 'dominion ops': 'ドミニオンオプス', 'dominion op': 'ドミニオンオプス',
};
// 説明の文の訳：名前・テンプレート・数字を穴にした「型」ごとの日本語（src/obtain_ja.json）
// ジョブ名も穴に（「Enter 〜 as Monk」など、ジョブだけが違う文を1つの型に）。訳の表を作る道具（tools/obtain/tpl.mjs）と同じ決まり
const JOB_EN = ['Warrior', 'Monk', 'White Mage', 'Black Mage', 'Red Mage', 'Thief', 'Paladin', 'Dark Knight', 'Beastmaster', 'Bard', 'Ranger', 'Samurai', 'Ninja', 'Dragoon', 'Summoner', 'Blue Mage', 'Corsair', 'Puppetmaster', 'Dancer', 'Scholar', 'Geomancer', 'Rune Fencer'];
const JOB_JA = ['戦士', 'モンク', '白魔道士', '黒魔道士', '赤魔道士', 'シーフ', 'ナイト', '暗黒騎士', '獣使い', '吟遊詩人', '狩人', '侍', '忍者', '竜騎士', '召喚士', '青魔道士', 'コルセア', 'からくり士', '踊り子', '学者', '風水士', '魔導剣士'];
const JRE = new RegExp('\\b(' + JOB_EN.join('|') + ')\\b', 'g');
// ウィキの HTML の札（<u>・<font>・<nowiki>・<ref>…</ref>・<youtube>…</youtube> など）は札ごと消す（12/4まで「&lt;u&gt;」などが文字のまま約90か所に出ていた）
const wikiTags = s => s.replace(/<\/br\s*>/gi, ' ').replace(/<level>/gi, '？').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '').replace(/<references\s*\/?>/gi, '').replace(/<youtube[^>]*>[\s\S]*?<\/youtube>/gi, '')
  .replace(/<\/?(nowiki|u|b|i|font|center|small|big|tt|span|includeonly|noinclude|onlyinclude|sup|sub|div|p)\b[^>]*>/gi, '');
const clean = l => wikiTags(l).replace(/^[*#:]+\s*/, '').replace(/'''|''/g, '').replace(/<ref[\s\S]*?<\/ref>/gi, '').replace(/<br\s*\/?>/gi, ' ').replace(/&nbsp;/gi, ' ').replace(/<\/?font[^>]*>/gi, '').replace(/==\s*Notes\s*==|__NOTOC__/gi, '').replace(/\[https?:[^\s\]]+\s+([^\]]+)\]/g, '$1').trim();
const toTpl = l => {
  const N = [], T = [], D = [], J = [];
  let s = clean(l);
  s = s.replace(/\[\[[^\]]*\]\]/g, m => { N.push(m); return '\u0001N' + N.length + '\u0002'; });
  s = s.replace(/\{\{[^}]*\}\}/g, m => { T.push(m); return '\u0001T' + T.length + '\u0002'; });
  s = s.replace(JRE, m => { J.push(m); return '\u0001J' + J.length + '\u0002'; });
  s = s.replace(/\d[\d,.]*/g, (m, off, str) => { if (/[NTJ]/.test(str[off - 1])) return m; D.push(m); return '\u0001D' + D.length + '\u0002'; });
  s = s.replace(/\u0001([NTJD]\d+)\u0002/g, '{$1}').replace(/\s+/g, ' ').trim();
  return [s, { N, T, D, J }];
};
const EL = { fire: '火', ice: '氷', wind: '風', earth: '土', lightning: '雷', thunder: '雷', water: '水', light: '光', dark: '闇' };

// 属性の名前のリンク（[[Fire]]・[[Wind]] など）は、魔法の名前（ファイア）や英語のまま出ていた → 属性の字で出す（12/24）。
// 後ろに +7 などの数字が続く行は耐性（耐火+7）、[[Light|{{Light|Light}}]] elements: は連携の光、[[Weather|{{Ice|Ice Weather}}]] は氷の天候
const EL_RE = 'Fire|Ice|Wind|Earth|Lightning|Thunder|Water|Light|Dark';
const elPre = s => s
  .replace(/\[\[Light\|\{\{Light\|Light\}\}\]\](?= elements:)/g, '[[Light (Skillchain)|Light]]')
  .replace(new RegExp('\\[\\[(' + EL_RE + ')\\|\\{\\{(?:' + EL_RE + ')\\|[^{}]*\\}\\}\\]\\]', 'g'), '[[$1 (Element)|$1]]')
  .replace(new RegExp('\\[\\[Weather\\|\\{\\{(' + EL_RE + ')\\|[^{}]*\\}\\}\\]\\]', 'g'), '[[$1 (Weather)|$1]]')
  .replace(new RegExp('\\[\\[(' + EL_RE + ')\\]\\](?=\\s*[+\\-]\\s*\\d)', 'g'), '[[$1 (Resist)|$1]]')
  .replace(new RegExp('\\[\\[(' + EL_RE + ')\\]\\]', 'g'), '[[$1 (Element)|$1]]');
// 能力の行（[[Evasion]] +5・Accuracy +3~5）の名前を、ゲーム内の装備の表記に（12/24）。表記に自信のある物だけ。無い名前は今までどおり
const STAT_JA = { accuracy: '命中', acc: '命中', evasion: '回避', enmity: '敵対心', strength: 'STR', str: 'STR', dexterity: 'DEX', vitality: 'VIT', agility: 'AGI', intelligence: 'INT', mind: 'MND', charisma: 'CHR',
  'ranged accuracy': '飛命', 'ranged attack': '飛攻', attack: '攻', defense: '防', def: '防', 'magic accuracy': '魔命', 'magical accuracy': '魔命', 'magic attack bonus': '魔攻', dmg: 'Ｄ', delay: '隔',
  'subtle blow': 'モクシャ', haste: 'ヘイスト', 'store tp': 'ストアTP', 'conserve mp': 'コンサーブMP', 'fast cast': 'ファストキャスト', 'critical hit rate': 'クリティカルヒット', 'triple attack': 'トリプルアタック',
  'treasure hunter': 'トレジャーハンター', gilfinder: 'ギルファインダー', regen: 'リジェネ', refresh: 'リフレシュ', snapshot: 'スナップショット', zanshin: '残心',
  'hp recovered while healing': 'ヒーリングHP', 'mp recovered while healing': 'ヒーリングMP',
  'resist stun': 'レジストスタン', 'resist poison': 'レジストポイズン', 'resist silence': 'レジストサイレス', 'resist slow': 'レジストスロウ', 'resist paralyze': 'レジストパライズ', 'resist petrify': 'レジストペトリ',
  'resist curse': 'レジストカーズ', 'resist blind': 'レジストブライン', 'resist gravity': 'レジストグラビティ', 'resist charm': 'レジストチャーム',
  'dark magic skill': '暗黒魔法スキル', 'blue magic skill': '青魔法スキル', 'summoning magic skill': '召喚魔法スキル', 'enhancing magic skill': '強化魔法スキル', 'divine magic skill': '神聖魔法スキル', 'healing magic skill': '回復魔法スキル', 'shield skill': '盾スキル',
  // 12/24 続き：ゲーム内の装備の説明文（data/item_descriptions.lua）に同じ言い方がある物だけ。Pet: の行は「ペット:」を前に付ける
  hp: 'HP', mp: 'MP', int: 'INT', mnd: 'MND', chr: 'CHR', dex: 'DEX', agi: 'AGI', vit: 'VIT', damage: 'Ｄ', counter: 'カウンター', 'double attack': 'ダブルアタック',
  'magic critical hit rate': '魔法クリティカルヒット', 'magic critical hit damage': '魔法クリティカルヒットダメージ', 'crit. hit damage': 'クリティカルヒットダメージ', 'critical hit damage': 'クリティカルヒットダメージ',
  'cure potency': 'ケアル回復量', 'cure spellcasting time': 'ケアル詠唱時間', 'spell interruption rate': '詠唱中断率', 'skillchain damage': '連携ダメージ', 'weapon skill damage': 'ウェポンスキルのダメージ', 'weapon skill accuracy': 'ウェポンスキルの命中',
  'magic damage taken': '被魔法ダメージ', 'magic dmg. taken': '被魔法ダメージ', 'phys. dmg. taken': '被物理ダメージ', 'breath dmg. taken': '被ブレスダメージ', 'enemy crit. hit rate': '被クリティカルヒット',
  'waltz potency': 'ワルツ回復量', 'blood pact ability delay': '契約の履行使用間隔', 'blood pact damage': '契約の履行ダメージ', 'blood pact recast time ii': '契約の履行使用間隔II', 'shield mastery': 'シールドマスタリー', 'lightning resist': '耐雷', 'light resistance': '耐光' };
// {{stat|名前|数字}} の名前（魔法試練の行など）。言い方はゲーム内の装備の説明文（data/item_descriptions.lua）と同じ（2026-12-26）
const STAT_MORE = { mab: '魔攻', mdb: '魔防', hmp: 'ヒーリングMP', 'magic evasion': '魔回避', 'physical damage taken': '被物理ダメージ', 'critical hit chance': 'クリティカルヒット', 'additional effect': '追加効果', 'occasionally deals double damage': '時々2倍撃', 'spell interruption rate down': '詠唱中断率ダウン' };
const ADD_EFF = { 'lowers magic defense': '魔法防御力ダウン', 'lowers magic accuracy': '魔法命中率ダウン', 'lowers magic evasion': '魔法回避率ダウン', 'lowers magic attack': '魔法攻撃力ダウン', 'weakens defense': '防御力ダウン', 'weakens attack': '攻撃力ダウン', 'lowers accuracy': '命中率ダウン', 'impairs evasion': '回避率ダウン' };
const statRow = s => {
  const m = /^\s*[*#:]*\s*(.+?)\s*:?\s*(~?\s*[+\-]\s*\d[\d~%+\- ]*)$/.exec(s.replace(/'''?/g, '')); if (!m) return '';
  // 名前の部分：リンクは見せる文字（無ければ行き先。行き先で引くと「recast time II」が II 無しの名前になる）、かぎかっこ（"Counter"）は外す。名前に英字・空白・点・コロン以外が残る行（文）は能力の行としない
  let n = m[1].replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/\[\[([^\]|]+)\]\]/g, '$1').replace(/"/g, '').trim();
  if (!/^[A-Za-z][A-Za-z .:]*$/.test(n)) return '';
  const pet = /^pet:?\s+/i.test(n); if (pet) n = n.replace(/^pet:?\s+/i, '');
  const j = STAT_JA[n.replace(/:$/, '').trim().toLowerCase()];
  return j ? (pet ? 'ペット:' : '') + j + ' ' + m[2].trim() : '';
};
import { roeRewardIds } from './roelist.mjs';
const ROE_IDS = roeRewardIds();
// 出す直前に、残った決まり文句を日本語にする（2026-12-26）。フェイスゲットキャンペーンは2025年2月が最後（用語辞典 31577 の実施一覧とBG-Wiki。2025年4月からはログインキャンペーンで数種類ずつ）。
// 再開の告知が出たら、下の「2025年2月が最後」を直す
// 終わった催しの名前（2026-12-26）。日本語名と年は用語辞典で英語名か開催期間が合った物だけ（19136 ノマドモグボナンザの開催履歴・27854・30136・27841・6584・6586・1161・10349・29650・30118・37145・37982・36922・28980）。
// 毎年ある催しは年だけ、1回きりの物は「（◯年に終了）」。名前を確かめられない物（Fan Festival など）は英語名のまま
const OLD_EV = { 'mog bonanza homecoming': 'おかえり！モグボナンザ（2013年に終了）', 'moggy new year bonanza 2011': '初夢モグボナンザ2011', 'summerfest 2004': '夏祭り（2004年に終了。翌年からは「あますず祭り」）',
  'azimuth circle': 'アジマスサークル（2005年に終了）', 'azimuth circle ii': 'アジマスサークルII（2006年に終了）', 'three-day-only campaign': '11周年記念特別キャンペーン（2014年に終了）', 'premium mooblin battle': 'プレミアムモグゴブバトル（2018年に終了）',
  'anniversary mmo collaboration': 'アニバーサリー企画 コラボレーションイベント（不定期）', 'dragon quest x online crossover': '「ドラゴンクエストX」コラボレーションイベント（第1弾・2014年1月に終了）', 'dragon quest x online crossover ii': '「ドラゴンクエストX」コラボレーションイベント（第2弾・2014年）',
  'final fantasy xiv: a realm reborn crossover': '「ファイナルファンタジーXIV」コラボレーションイベント（第1弾・2014年1月に終了）', 'final fantasy xiv: a realm reborn crossover ii': '「ファイナルファンタジーXIV」コラボレーションイベント（第2弾・2014年）',
  'mandragora mania': 'マンドラ★', 'mandragora mania 2020': 'マンドラ★（2020年の催し）', 'mandragora mania 2021': 'マンドラ★（2021年の催し）', 'adoulin dial campaign': 'アドゥリンダイヤルキャンペーン', 'wanted dial campaign': 'ウォンテッドダイヤルキャンペーン',
  'my favourite npc screenshot campaign': '推しNPCスクリーンショットキャンペーン', 'remembrance screenshot campaign': '想い出スクリーンショットキャンペーン', 'blazing buffaloes screenshot campaign': 'ブレイジングバッファロー スクリーンショットキャンペーン',
  // 36922 の募集の時期か、記事の英語名（37013・37651）で合わせた物
  'all dolled up screenshot campaign': '〇〇なひなまつり スクリーンショットキャンペーン（2018年に終了）', "welcome back to vana'diel screenshot campaign": 'ナウいヴァナ スクリーンショットキャンペーン', "reunion in vana'diel screenshot campaign": '出会いと絆のスクリーンショットキャンペーン', "vana'diel's monstar screenshot campaign": '推しモン！スクリーンショットキャンペーン（2019年に終了）', "destination vana'diel screenshot campaign": 'えいっ！プリる！ スクリーンショットキャンペーン',
  'go all to pieces—the mog tablet quest unearthed! 2009': 'オーパーツ！？ モグタブレットを探せ！（2009年に終了）', 'the green festival': 'グリーンフェスティバル', 'green festival': 'グリーンフェスティバル' };
// 見出し（催しの種類）
const EV_HEAD = { 'live event': 'ファンの催し', 'code redemption': '特典コード', 'social media event': 'SNSの催し', 'collaboration event': 'コラボの催し', 'physical goods bonus': '商品の特典', 'square-enix account sign-up promotion': 'アカウント移行の特典', '10th anniversary concert': '10周年コンサート', "17th vana'versary": '17周年の催し',
  'special promotion': '特別な特典', 'recurring campaigns': 'くり返し行われるキャンペーン', 'adventurer support campaigns': '冒険者の応援キャンペーン', 'content campaigns': 'コンテンツのキャンペーン', 'pictlogica event': 'ピクトロジカのイベント', 'mog gardens campaign': 'モグガーデンキャンペーン', 'shield design contest': 'シールドデザインコンテスト' };
const oldEv = t0 => {
  { const y = /^(\d+)(?:st|nd|rd|th) vana'versary$/i.exec(String(t0 || '').trim()); if (y) return `${y[1]}周年の催し`; }
  const t = String(t0 || '').replace(/_/g, ' ').replace(/#.*$/, '').replace(/\s*\/?\s*guide$/i, '').replace(/ details$/i, '').trim(); let m;
  if (OLD_EV[t.toLowerCase()]) return OLD_EV[t.toLowerCase()];
  if ((m = /^nomad mog bonanza (2010|2012)$/i.exec(t))) return `ノマドモグボナンザ（${m[1]}年の回・終了）`;
  if ((m = /^nomad mog bonanza (\d{4})$/i.exec(t))) return `ノマドモグボナンザ（${m[1]}年の回）`;
  if ((m = /^(\d+)(?:st|nd|rd|th) vana'versary nomad mog bonanza (\d{4})$/i.exec(t))) return `${m[1]}周年記念ノマドモグボナンザ（${m[2]}年）`;
  if ((m = /^i dream of mog bonanza (2014|2015|2017|2018|2019|2020)$/i.exec(t))) return '初夢モグボナンザ' + m[1];
  if ((m = /^adventurer appreciation campaigns?(?: (\d{4}))?$/i.exec(t))) return '冒険者さんありがとうキャンペーン' + (m[1] ? `（${m[1]}年）` : '');
  // 第1回＝2013年7月〜第12回＝2014年6月、通算13回目からは「2014年7月ログインキャンペーン」の形（用語辞典 28980・31580。月に1回ずつ）
  if ((m = /^repeat login campaign no\. ?(\d+)(?: prizes)?$/i.exec(t)) && +m[1] >= 1 && +m[1] <= 24) { const n = +m[1] + 5; if (+m[1] > 12) return `${2013 + Math.floor(n / 12)}年${n % 12 + 1}月ログインキャンペーン`; return `第${+m[1]}回継続ログインキャンペーン（${2013 + Math.floor(n / 12)}年${n % 12 + 1}月）`; }
  return '';
};
const MON_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const monN = m => MON_EN.indexOf(m.toLowerCase()) + 1;
const MON_RE = 'January|February|March|April|May|June|July|August|September|October|November|December';
// リンクになっていない所（文の中・見出し）に残った催しの名前
const FEST = { 'Starlight Celebration': '星芒祭', 'Sunbreeze Festival': 'あますず祭り', 'Harvest Festival': 'ハロウィン', 'Happy New Year': '謹賀新年', 'Blazing Buffaloes': 'ブレイジングバッファロー', 'Doll Festival': 'ひなまつり', 'Sunshine Seekers?': 'サンシャインシーカー' };
const lateEv = x => (oldEv(x) || EV_HEAD[x.toLowerCase()] || x)
  .replace(/(（\d{4}年）)\s*\/?\s*Guide$/, '$1')
  .replace(new RegExp('^(' + MON_RE + '|Febuary) (\\d{4}) Repeat Login Campaign$', 'i'), (m, a, y) => `${y}年${monN(a) || 2}月ログインキャンペーン`).replace(new RegExp('^Repeat Login Campaign (' + MON_RE + ') (\\d{4})$', 'i'), (m, a, y) => { const n = (+y - 2013) * 12 + monN(a) - 6; return oldEv('Repeat Login Campaign No. ' + n) || m; })
  .replace(new RegExp('\\((' + MON_RE + ') (\\d{1,2}), (\\d{4}) to (' + MON_RE + ') (\\d{1,2}), (\\d{4})\\):? ?', 'g'), (m, a, d, y, b, e, z) => `（${y}年${monN(a)}月${d}日〜${z}年${monN(b)}月${e}日）`)
  .replace(new RegExp(' ?\\((' + MON_RE + ') (\\d{4})\\)', 'g'), (m, a, y) => `（${y}年${monN(a)}月）`).replace(/（(\d{1,2})月(\d{4})）/g, '（$2年$1月）')
  .replace(new RegExp('^(' + MON_RE + ') (\\d{4})(?=に追加された)'), (m, a, y) => `${y}年${monN(a)}月`)
  .replace(/^Doll Festival 2007\/Fan Art Contest$/, 'ひなまつり（2007年）のファンアートコンテスト').replace(/^The 7th Anniversary Fan Art Contest$/, '7周年のファンアートコンテスト').replace(/Valentione's Day Mog House Decoration Contest/, 'ヴァレンティオン・デーのモグハウスデコレーションコンテスト')
  .replace(new RegExp('\\b(?:The )?(' + Object.keys(FEST).join('|') + ')(?: (\\d{4})\\b| \\((\\d{4})\\)|(?![\\w ]))(?! (?:Event Moogle|Celebration))', 'g'), (m, a, y, z) => (FEST[a] || FEST['Sunshine Seekers?']) + (y || z ? `（${y || z}年）` : ''))
  .replace(/^2026 version of the event(?=の)/, '2026年の同じ催し').replace(/Mog Gardens Campaign Flotsam/, 'モグガーデンキャンペーンの漂着物').replace(/VanaFest(?:a)? (20\d\d)/g, 'ヴァナ★フェス$1（$1年に終了）').replace(/^Mog Bonanza 2010$/, 'モグボナンザ（2010年）').replace(/^Nomad Mog Bonanza(?=（)/, 'ノマドモグボナンザ')
  .replace(/\(Obtain from Superheroine Stage Show\)/, '（アイドル戦士ミュモル★ヒロインショーでもらえる）').replace(/^✝ Only during the Pictlogica Final Fantasy Collaboration event\.$/, '✝ 「ピクトロジカ ファイナルファンタジー」とのコラボイベントの間だけ（2017年11月が最後）')
  .replace(/^Round One: ?/, '第1回：').replace(/^第(\d+)回 and 第/, '第$1回と第').replace(/キャンペーンs$/, 'キャンペーン').replace(/^(.+（\d{4}年）) \(\1\)$/, '$1').replace(/（(\d{4})年）〜現在$/, '（$1年〜現在）').replace(/（(\d{4})年） \+：/, '（$1年から）：').replace(/キャンペーン \((\d{4})\)$/, 'キャンペーン（$1年）')
  .replace(/^(あますず祭り（\d{4}年）)'s Street Shop Mini-Games &amp; Goldfishing Mini-Game» .*$/, '$1の露店のミニゲームと金魚すくい：')
  .replace(/アジマスサークル（2005年に終了） II 2005/g, 'アジマスサークル（2005年に終了）').replace(/アジマスサークル（2005年に終了） II 2006/g, 'アジマスサークルII（2006年に終了）')
  .replace(new RegExp('\\b(' + MON_RE + ') (\\d{4}) Version Update\\b', 'gi'), (m, a, y) => `${y}年${monN(a)}月のバージョンアップ`)
  .replace(new RegExp('^(' + MON_RE + ') (\\d{4}) Login Points$', 'i'), (m, a, y) => `${y}年${monN(a)}月のログインポイント`)
  .replace(/Final Fantasy XI Fan Festival (\d{4})/g, 'Final Fantasy XI Fan Festival $1（$1年に終了した海外の催し）')
  .replace(/Special FINAL FANTASY XI Eleventh Anniversary Campaign/g, '11周年記念特別キャンペーン（2014年に終了）')
  .replace(/Eleventh Vana'versary Mog Bonanza/g, '11周年記念モグボナンザ（2013年に終了）').replace(/Mog Bonanza Homecoming 2013/g, 'おかえり！モグボナンザ（2013年に終了）').replace(/Nomad Mog Bonanza ?2010(?!年)/g, 'ノマドモグボナンザ（2010年の回・終了）')
  .replace(/Adventurer Appreciation Campaigns? (\d{4})/g, '冒険者さんありがとうキャンペーン（$1年）').replace(/Adventurer Appreciation Campaigns?/g, '冒険者さんありがとうキャンペーン')
  .replace(/Pumpkin Hunt Screenshot Campoaign \((\d{4})\)/g, 'カボチャを探そう！スクリーンショットキャンペーン（$1年）').replace(/Pumpkin Hunt Screenshot Campaign/g, 'カボチャを探そう！スクリーンショットキャンペーン').replace(/Blazing Buffaloes Screenshot Campaign/g, 'ブレイジングバッファロー スクリーンショットキャンペーン')
  .replace(/^Screenshot (?:Campaigns?|Competition)$/, 'スクリーンショットキャンペーン');
// 個人戦績の行「国 ・ 順位 ・ ランク ・ 点」に残った英語（2026-12-26）。2nd だけなどの、決められない書き方はそのまま
const NAT = { "san d'oria": 'サンドリア', bastok: 'バストゥーク', windurst: 'ウィンダス', 'all nations': '三国' };
const cpRow = x => { const q = x.replace(/&#39;/g, "'"), n = /^(San d'Oria|Bastok|Windurst|All Nations)(?= ・ |のどの)/.exec(q); if (!n) return x;
  const c = q.slice(n[1].length).split(' ・ '); if (c.length === 4 && /個人戦績/.test(c[3])) {
    c[1] = /^(any(?: rank| standing| placement)?|all)$/i.test(c[1]) ? '順位問わず' : /^1st$/.test(c[1]) ? '1位' : /^3rd$/.test(c[1]) ? '3位' : /^1st, ?2nd$/.test(c[1]) ? '2位以上' : c[1];
    c[2] = /^(any(?: rank)?|all)$/i.test(c[2]) ? 'ランク問わず' : c[2].replace(/^(?:Rank )?(\d+)(\*?)$/, 'ランク$1$2').replace(/^(\d+)(?:st|nd|rd|th) Rank$/, 'ランク$1'); }
  return NAT[n[1].toLowerCase()] + c.join(' ・ ').replace(/^のどのConquest Overseerでも$/, 'のどのガードでも'); };
// カンパニエの交換品の行「軍 ・ 個別の勲章 ・ 勲章の種類 ・ 点」に残った英語（2026-12-27）。Ribbon＝連合従軍章・Star＝剣勲章・Emblem＝戦功水晶章・Wings＝勲功翼章・Medal＝暁勲章（だいじなものの英語名と、用語辞典 14225・13931 の「◯◯受勲者用」・点数が合う）。( )の中はほかの軍に所属している人の点（1.5倍・13931）
const ARMY = { 'iron rams': '鉄羊騎士隊', 'fourth division': '第四共和軍団', 'fourth divison': '第四共和軍団', 'fighting fourth': '第四共和軍団', 'cobra unit': 'コブラ傭兵団' };
const MEDAL = { ribbon: '連合従軍章', star: '剣勲章', emblem: '戦功水晶章', wing: '勲功翼章', medal: '暁勲章' };
const alRow = x => { const q = x.replace(/&#39;/g, "'"), n = /^(Iron Rams|Fourth Divisi?on|Fighting Fourth|Cobra Unit) \((San d'Oria|Bastok|Windurst)\) ・ /i.exec(q); if (!n) return x;
  const c = q.slice(n[0].length).split(' ・ '), pt = /^([\d,]+) ?(?:\(([\d,]+)\))? ?戦績$/.exec(c.pop() || ''); if (!pt) return x;
  const nf = s => (+s.replace(/,/g, '')).toLocaleString('en-US'), home = { 'iron rams': "san d'oria", 'fourth division': 'bastok', 'fourth divison': 'bastok', 'fighting fourth': 'bastok', 'cobra unit': 'windurst' }[n[1].toLowerCase()] === n[2].toLowerCase();
  const l = c.filter(s => s && !/^any$/i.test(s)).map(s => (s === 'Bronze Ribbon' ? '「二級連合従軍章」' : s === 'Bronze Star' ? '「青銅剣勲章」' : MEDAL[s.toLowerCase().replace(/s$/, '')] || s.replace(/^だいじなもの(?=「)/, '')));
  const own = l.some(s => /^「/.test(s)) ? l.filter(s => /^「/.test(s)) : l; // 個別の勲章の名前がある時は、種類の名前は要らない
  if (own.some(s => /[A-Za-z]{3}/.test(s.replace(/<[^>]*>/g, '')))) return x;
  return home ? `${ARMY[n[1].toLowerCase()]}（${NAT[n[2].toLowerCase()]}） ・ ${own.join(' ・ ')} ・ 連合軍戦績${nf(pt[1])}${pt[2] ? `（ほかの軍に所属している人は${nf(pt[2])}）` : ''}`
    : `${NAT[n[2].toLowerCase()]}で交換（${ARMY[n[1].toLowerCase()]}に所属している人） ・ ${own.join(' ・ ')} ・ 連合軍戦績${nf(pt[1])}`; };
const late = x0 => lateEv(alRow(cpRow(x0))).replace(/^Alter Ego Extravaganzas?$/, 'フェイスゲットキャンペーン（2025年2月が最後。今はログインキャンペーンの交換品に数種類ずつ出る）')
  .replace(/\(Alter Ego Extravaganza(?: Set [AB])? only\)/g, '（フェイスゲットキャンペーンの間だけだった）').replace(/Alter Ego Extravaganzas?/g, 'フェイスゲットキャンペーン（2025年2月が最後）')
  .replace(/^Price: ?Varies(?: greatly)?$/i, '値段：まちまち').replace(/^Price: ?/, '値段：').replace(/^Varies ・ Many locations ・ Conquest Overseer$/, '各地のガード');
// 外のウィキの表の空欄を、読める形にする（2026-12-26）：Lvが「？」の欄と、行の終わりの「・」を消す。敵の名前が無くLvから始まる行は、名前の記載が無いと書く（推測で前の敵につなげない）
// 日本語にした名前の後ろに残った、英語の複数形の s（道程s・レイヴs）も落とす
// 訳の言い回しの直し（多くのページに同じ形で出る物・2026-12-31。根拠：用語辞典の各記事）
const wkFix = x => { let h = String(x);
  if (/モグボナンザ|Mog Bonanza/.test(h)) h = h.replace(/（ランク(\d+)）/g, '（$1等）').replace(/ランク(\d+)の(?:賞品|値段)/g, '$1等の賞品').replace(/：ランク(\d+)$/, '：$1等');
  return h.replace(/だいじなもの((?:<a [^>]*>)?(?:クーポン[^<かと。「」]+|星唄の煌めき【[^】]+】)(?:<\/a>)?)/g, 'だいじなもの「$1」')
    .replace(/値段：([\d,]+) ((?:<a [^>]*>)?[^<\s]+(?:<\/a>)?) ?(?:アサルトの戦績|作戦戦績)/g, '値段：$2の作戦戦績 $1').replace(/値段：([\d,]+) ?(?:アサルトの戦績|作戦戦績)/g, '値段：作戦戦績 $1')
    .replace(/^Quarry(?=（|$)/, 'ペトラ掘り').replace(/からリフォージ？$/, 'を解呪').replace(/「Unity \(RoE\)」の|Unity \(RoE\)の/g, 'ユニティの').replace(/傭兵ランクFirst Lieutenant/g, '傭兵階級「山猫中尉」')
    .replace(/(\([A-P]-\d+\)<\/a>)\/10(?= ・)/g, '$1')
    .replace(/(〔Ｕ〕(?:<\/a>)?)\*/g, '$1').replace(/ユニティポイント×/g, 'ユニティポイント').replace(/イーサリアルイングレス/g, 'エテリアルイングレス')
    .replace(/\(([^()]+?) Kills ?x(\d+) While wearing ([^()]+?)\)/i, '（$3を装備して$1を$2体倒す）').replace(/^Contained in (.+?), from (.+)$/, '$1に入っている（$2から出る）').replace(/slime coin (\d+)枚/g, 'スライムコイン$1枚').replace(/ and\s*$/, '').replace(/値段：(\d+) for (\d+) クルオ/, '値段：$1個で$2クルオ').replace(/^Put down (?=\S)/, '命を絶つ：').replace(/VCSの会員/g, 'VCSの係員').replace(/^Obtaining your Chocobo Whistle$/, 'チョコボホイッスルをもらうクエスト'); };
const wkClean = x => String(x).replace(/([ぁ-んァ-ヶー一-龠々][^<>\x00-\x7f]?<\/a>|[ァ-ヶー])(?:es|s)(?=$|[\s<・、。（(,.])/g, '$1').replace(/ ・ [？?](?= ・|\s*$)/g, '').replace(/(?:\s*・\s*)+$/, '').replace(/^(\d{1,3}(?:\s*[-~～]\s*\d{1,3})?) ・ /, '（敵の名前の記載なし）Lv$1 ・ ').replace(/ ・ Various zones$/, ' ・ いろいろなエリア');
export function makeObtain(ctx) {
  const { ROOT, DATA, items, esc, BASE, hasPage, mapZs } = ctx;
  // 店の名前の下の「Closed on …day」は読む時に落とす（休みは2014年6月に無くなった・12/26）
  const f = path.join(ROOT, 'src', 'obtain.json');
  const data = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8').replaceAll('Mirage Jubbay', 'Mirage Jubbah').replaceAll('Kota Tekko', 'Koga Tekko').replaceAll('Ashtaerth the Gallvexed', 'Ashtaerh the Gallvexed').replace(/<br\s*\/?>\s*Closed on \w+day/gi, '')) : {};
  // アンバスケードの必要ポイント：外のウィキが2025年3月より前の数のままの物を、公式（フォーラム 62527・2025/3/10）の数に直す。[前, 後]、後が空なら行を出さない（マターの累計は公式に数が無い）
  const AMB = { 9270: [['1000, limit', '300, limit']], 9271: [['1000, limit', '300, limit']], 9785: [['*800 [[Hallmarks]]', '*1,200 [[Hallmarks]]'], ['*1,200 [[Total Hallmarks]]', '']], 9937: [['1,200', '750']], 9939: [['*400 [[Hallmarks]]', '*600 [[Hallmarks]]'], ['*600 [[Total', '*640 [[Total']], 9942: [['130 [[Total', '120 [[Total']] }, ambFixed = new Set();
  for (const [id, fx] of Object.entries(AMB)) for (const sec of data[id] || []) sec[1] = sec[1].map(l => { for (const [x, y] of fx) if (l.includes(x)) { ambFixed.add(+id); return y && l.replace(x, y); } return l; }).filter(Boolean);
  if (ambFixed.size < Object.keys(AMB).length) console.log('アンバスケードの必要ポイントの直し：当たらない品がある（ウィキが直ったら外す）', Object.keys(AMB).filter(k => !ambFixed.has(+k)).join('・'));
  // 外のウィキの品のページだけが古い・書き間違いの値段（2026-12-26）：21205＝公式 53241 で10分の1・用語辞典28189、9844＝同じウィキの Aurix のページと用語辞典36792・37314、8678＝桁の打ち間違い（用語辞典10435）。20962・21197＝公式 53241 で10分の1（同じ組のフォフロンボウは用語辞典29211で1,300）、21387＝引き下げの前の値段で、今の値段を確かめられていないので消す
  const PFIX = { 12023: ['20,000 [[Cruor]]', '5,000 [[Cruor]]'], 21205: ['20,000 [[Bayld]]', '500 [[Bayld]]'], 9844: ["[[Beastmen's Medal]]", "[[Kindred's Medal]]"], 8678: ['222,3000', '222,300'], 20962: ['13,000 bayld', '1,300 bayld'], 21197: ['13,000 bayld', '1,300 bayld'], 21387: ["'''Price: 30,000 [[bayld]]'''", ''] };
  for (const secs of Object.values(data)) for (const sec of secs) sec[1] = sec[1].map(l => /price/i.test(l) ? l.replace(/(\d{1,3})\.(\d{3})(?=\s*(?:-|gil))/gi, '$1,$2') : l); // 「38.190」＝38,190（2026-12-26）
  for (const sec of data[776] || []) sec[1] = sec[1].map(l => l.replace('[[Royal Jelly]]', '[[Royal Jelly (BCNM)|Royal Jelly]]')); // 印章BFの名前（噂のスライム・src/sealbf.json）。同じ名前の品ロイヤルゼリーに化けていた（2026-12-27）
  for (const [id, [x, y]] of Object.entries(PFIX)) for (const sec of data[id] || []) sec[1] = sec[1].map(l => l.replace(x, y)).filter(Boolean);
  // 資料によって中身が分かれる品の一言（どちらが正しいかは決めない）。23713＝用語辞典 37035・37134 はジュノ〔Ｄ〕、外のウィキはウィンダス〔Ｄ〕（2026-12-27）
  const SPLIT = { 23713: '落とすエリアは、資料によってジュノ〔Ｄ〕（FF11用語辞典）とウィンダス〔Ｄ〕（FFXIclopedia）に分かれています。' };
  const trF = path.join(ROOT, 'src', 'obtain_ja.json');
  const TR = fs.existsSync(trF) ? JSON.parse(fs.readFileSync(trF, 'utf8')) : {};
  let trHit = 0, trAll = 0;
  const low = s => String(s || '').trim().toLowerCase();
  const itemBy = enIndex(items, low); // 〜 of 外しの取り違えを防ぐ（src/itemkey.mjs・12/13）
  const Z = fs.existsSync(path.join(DATA, 'zones.lua')) ? readLua(path.join(DATA, 'zones.lua')) : new Map();
  const zoneBy = new Map(); for (const z of Z.values()) if (z.en && z.ja && z.ja !== 'unknown') zoneBy.set(low(z.en), z);
  const KI = fs.existsSync(path.join(DATA, 'key_items.lua')) ? readLua(path.join(DATA, 'key_items.lua')) : new Map();
  const kiBy = new Map(); for (const k of KI.values()) if (k.en && k.ja) kiBy.set(low(k.en), k.ja);
  // だいじなものの名前の後ろの「∮」（勲章の段）は、ウィキには無い。外した名前でも引く。書き方の違う2つも（2026-12-27）
  for (const [k, ja] of [...kiBy]) { const b = k.replace(/\s*∮+$/, ''); if (b !== k && !kiBy.has(b)) kiBy.set(b, ja); }
  for (const [a, b] of [["angler's almanac", "anglers' almanac"], ['purplish-grey seal', 'purplish grey seal']]) if (kiBy.has(b)) kiBy.set(a, kiBy.get(b));
  // ウィキの「Yorcia Weald (U)」は地名の表では「Yorcia Weald [U]」
  // 〔S〕〔D〕も同じ（「Jugner Forest (S)」「Dynamis - Windurst (D)」。12/4）
  // ウィキの綴りの揺れ「Crawler's Nest」「Eldieme Necropolis」（地名の表は Crawlers' Nest・The Eldieme Necropolis）は、先頭の The とアポストロフィを除いて引く（12/4 08:3x）
  const znorm = s => low(s).replace(/\s*\(([usd])\)$/, ' [$1]').replace(/^the /, '').replace(/['’]/g, '');
  const zoneByN = new Map(); for (const [k, z] of zoneBy) if (!zoneByN.has(znorm(k))) zoneByN.set(znorm(k), z);
  // ウィキの書き方の違いも引く（12/24）：「Riverne - Site B01」「Mine Shaft 2716」（# 抜け）、「Upper Delkfutt Tower」（'s 抜け）
  const zget0 = name => zoneBy.get(low(name)) || zoneBy.get(low(name).replace(/\s*\(([usd])\)$/, ' [$1]')) || zoneByN.get(znorm(name));
  const zget = name => zget0(name) || (/ [ab]?\d{2,4}$/i.test(String(name).trim()) && zget0(String(name).trim().replace(/ ([ab]?\d{2,4})$/i, ' #$1'))) || (/delkfutt tower/i.test(name) && zget0(String(name).replace(/delkfutt tower/i, "Delkfutt's Tower"))) || undefined;
  // 「December 2025 Login Campaign」→「2025年12月ログインキャンペーン」（FF11用語辞典の記事名の書き方。12/4）
  const MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const camp = t => { const m = /^([a-z]+) (\d{4}) login campaign(?: prizes)?$/i.exec(String(t).trim()); const i = m ? MON.indexOf(m[1].toLowerCase()) : -1; return i < 0 ? '' : `${m[2]}年${i + 1}月ログインキャンペーン`; };
  // 季節のイベント（用語辞典 6585 あますず祭り/Sunbreeze Festival・6588 星芒祭・12433 銀河祭）。「Sunbreeze Festival 2007」→「あますず祭り（2007年）」（12/4）
  // 続き（同日）：4924 練武祭/Feast of Swords・6089 ひなまつり/Doll Festival・6581 エッグハント/Egg Hunt・3737 ハロウィン（36766 の英語名 Spooktacular Harvest Festival）
  // モグガーデンの採集場所（用語辞典 29185 畑/Garden Furrow・29187 木立/Arboreal Grove・29186 鉱脈/Mineral Vein・29190 仕掛け網/Coastal Fishing Net。池と同じ言い方。12/4 08:1x）
  // 用語辞典 10344 冒険者紹介システム/Vana'diel Adventurer Recruitment Program・36552 ダイヤルキー＃ANV・21818〜21823 トラップ強化任務I/II～アットワ編・ミザレオ編・ブンカール編/Crimson Carpet I/II（…）。12/4 08:2x
  // 続き（同日 06:3x）：用語辞典の「記事名読み …/英語名」で確かめた17語（3837・4355・32068・4814・1338・15871・3939・28105・28106・1476・4813・10241・21517・12494・29184・18532）
  // 12/6 用語辞典で確かめた（軍団戦績＝26700「Legion Point」・インベンター・ワークス＝27999「Inventors' Coalition」）
  const LINK_JA = { 'conquest': 'コンクェスト', 'grounds of valor': 'グラウンド・オブ・ヴァラー', 'temporary item': 'テンポラリアイテム', 'temporary items': 'テンポラリアイテム', 'hallmarks': 'ホールマーク', 'hallmark': 'ホールマーク', 'total hallmarks': 'トータルホールマーク', 'gallantry': 'ガラントリー', 'ballista points': 'バリスタポイント', 'ballista point': 'バリスタポイント', 'chocobuck': 'チョココイン', 'chocobucks': 'チョココイン', 'legion': 'レギオン', 'a.m.a.n. trove': 'A.M.A.N. トローブ',
    'legion points': '軍団戦績', 'legion point': '軍団戦績', "inventors' coalition": 'インベンター・ワークス', "inventor's coalition": 'インベンター・ワークス', 'flotsam': '漂着物', 'targeting the captain': 'アシュタリフ号船長暗殺指令',
    'uninvited guests': '招かざる影たち', 'the goblin tailor': '仕立て屋ゴブリン', 'sunshine seeker': 'サンシャインシーカー', 'scouting the ashu talif': 'アシュタリフ号威力偵察',
    'inside the belly': 'ハラキリ', 'beast from the east': '美女と野獣', 'in the name of science': '古の秘術', 'colonization reive': 'コロナイズ・レイヴ', 'lair reive': 'レイア・レイヴ',
    'requiem of sin': '罪狩りたちの鎮魂歌', 'royal painter escort': '宮廷絵師護衛指令', 'brygid the stylist returns': 'ブリジッドのファッションチェックII', 'smoke over the coast': 'スモークオンザミザレオ',
    'moment of truth': '再会の暁', 'pond dredger': 'モグガーデンの池', 'garden furrow': 'モグガーデンの畑', 'arboreal grove': 'モグガーデンの木立', 'mineral vein': 'モグガーデンの鉱脈', 'coastal fishing net': 'モグガーデンの仕掛け網', "vana'diel adventurer recruitment program": "冒険者紹介システム", "dial key anv": "ダイヤルキー＃ANV", "crimson carpet i (attohwa)": "トラップ強化任務I～アットワ編", "crimson carpet i (misareaux)": "トラップ強化任務I～ミザレオ編", "crimson carpet i (vunkerl)": "トラップ強化任務I～ブンカール編", "crimson carpet ii (attohwa)": "トラップ強化任務II～アットワ編", "crimson carpet ii (misareaux)": "トラップ強化任務II～ミザレオ編", "crimson carpet ii (vunkerl)": "トラップ強化任務II～ブンカール編", "ward warden i (attohwa)": "防壁修復資材運搬任務I～アットワ編", "ward warden i (misareaux)": "防壁修復資材運搬任務I～ミザレオ編", "ward warden i (vunkerl)": "防壁修復資材運搬任務I～ブンカール編", "ward warden ii (attohwa)": "防壁修復資材運搬任務II～アットワ編", "ward warden ii (misareaux)": "防壁修復資材運搬任務II～ミザレオ編", "ward warden ii (vunkerl)": "防壁修復資材運搬任務II～ブンカール編",
    // 用語辞典 21806〜21811 防壁修復資材運搬任務I/II～◯◯編/Ward Warden I/II（…）、エインヘリヤルの部屋 15255〜15263 ◯◯の間・13163 オーディンの間・27099 オーディンの間-II。12/4 09:1x
    "rossweisse's chamber": "ロスヴァイセの間", "grimgerde's chamber": "グリムゲルデの間", "siegrune's chamber": "ジークルーネの間", "helmwige's chamber": "ヘルムヴィーゲの間", "schwertleite's chamber": "シュヴェルトライテの間", "waltraute's chamber": "ヴァルトラウテの間", "ortlinde's chamber": "オルトリンデの間", "gerhilde's chamber": "ゲルヒルデの間", "brunhilde's chamber": "ブリュンヒルデの間", "odin's chamber": "オーディンの間", "odin's chamber ii": "オーディンの間-II", 'aquatic depopulation team': 'ＭＭＭ水産課',
    // 上位ミッションバトルフィールド（★）の部屋名（12/4）：用語辞典の「★…/★英語名」の記事（37664・37676・37687・40166・37718・39386）か、
    // ★の無い元のミッションの記事の英語名で引き、「★日本語名」が 30383 上位ミッションバトルフィールドの表にある物だけ
    '★the shadow lord': '★ランク5ミッション', "★the warrior's path": '★武士道とは', '★legacy of the lost': '★亡国の遺産', "★return to delkfutt's tower": '★デルクフの塔再び',
    '★the celestial nexus': '★宿星の座', '★one to be feared': '★畏れよ、我を', '★puppet in peril': '★少女の傀儡', '★a stygian pact': '★修羅の道',
    '★champion of the dawn': '★暁よりの使者、再び', '★divine interference': '★白き神', '★the savage': '★猛き者たちよ', '★the wyrm god': '★神竜', '★head wind': '★向かい風',
    '★ode of life bestowing': '★天よ聴け　魂の返歌', '★maiden of the dusk': '★翼もつ女神', '★maiden of dusk': '★翼もつ女神',"★the orb's radiance": '★勾玉の輝き', '★divine might': '★神威',
    // 上位召喚獣バトルフィールド（用語辞典 33938）と上位バトルフィールド（31918）の★名、元の試練・クエスト（6091・7574・7571・7572・7573・5417・試練・改 6092・9375・11429・10707・11430・5418、5276・4606・7569・8225・4985・11508・11506）。12/4
    'trial by fire': '火の試練', '★trial by fire': '★火の試練', 'trial size trial by fire': '火の試練・改', 'trial by ice': '氷の試練', '★trial by ice': '★氷の試練', 'trial size trial by ice': '氷の試練・改', 'trial by wind': '風の試練', '★trial by wind': '★風の試練', 'trial size trial by wind': '風の試練・改', 'trial by earth': '土の試練', '★trial by earth': '★土の試練', 'trial size trial by earth': '土の試練・改', 'trial by lightning': '雷の試練', '★trial by lightning': '★雷の試練', 'trial size trial by lightning': '雷の試練・改', 'trial by water': '水の試練', '★trial by water': '★水の試練', 'trial size trial by water': '水の試練・改', 'waking the beast': '神在月', '★waking the beast': '★神在月', 'waking dreams': '笑み曲ぐ夢魔と', '★waking dreams': '★笑み曲ぐ夢魔と', 'the moonlit path': '月の導き', '★the moonlit path': '★月の導き', 'tails of woe': '地獄の尻尾', '★tails of woe': '★地獄の尻尾', 'dismemberment brigade': '八つ裂き旅団', '★dismemberment brigade': '★八つ裂き旅団', 'legion xi comitatensis': '第11軍団独立支隊', '★legion xi comitatensis': '★第11軍団独立支隊', 'grimshell shocktroopers': '鉄甲突撃隊', '★grimshell shocktroopers': '★鉄甲突撃隊',
    // 上位バトルフィールドの★名の続き（12/5）：用語辞典の「記事名読み …/英語名」（3499 暁/Dawn・11507 特命介錯人・11049 人形工房・3936 蒼の血族・8229 天誅六人衆・11462 攻城剛力組・8224 居候妖精・8223 地竜大王・11461 ドーフェ兄弟）で確かめ、「★日本語名」が 31918・30383 の★の表にある物だけ
    '★dawn': '★暁', '★jungle boogymen': '★特命介錯人', '★factory rejects': '★人形工房', '★kindred spirits': '★蒼の血族', '★divine punishers': '★天誅六人衆', '★demolition squad': '★攻城剛力組',
    '★steamed sprouts': '★居候妖精', "★the worm's turn": '★地竜大王', "★brothers d'aurphe": '★ドーフェ兄弟',
    // 本文のリンク [[Dominion Notes]]（値段の行）も見出しと同じドミニオン札に（12/5。用語辞典 22253）
    'dominion notes': 'ドミニオン札',
    // 曜日と天候（12/24。訳の文の中の {N} に英語のまま出ていた）
    'firesday': '火曜日', 'earthsday': '土曜日', 'watersday': '水曜日', 'windsday': '風曜日', 'iceday': '氷曜日', 'lightningday': '雷曜日', 'lightningsday': '雷曜日', 'lightsday': '光曜日', 'darksday': '闇曜日', 'weather': '天候' };
  const EVT = { 'sunbreeze festival': 'あますず祭り', 'starlight celebration': '星芒祭', 'celestial nights': '銀河祭', 'feast of swords': '練武祭', 'doll festival': 'ひなまつり', 'egg hunt egg-stravaganza': 'エッグハント', 'harvest festival': 'ハロウィン', 'happy new year': '謹賀新年', "valentione's day": 'ヴァレンティオン・デー', 'the doll festival': 'ひなまつり', 'blazing buffaloes': 'ブレイジングバッファロー' };
  // 「Dominion Op 05 (Altepa)」→「ドミニオンオプス No.5～アルテパ編」（用語辞典 22607：コンプリートリストに「ドミニオンオプス No.X～○○編」で載る。12/4）。用語辞典 32580 謹賀新年/Happy New Year も上の EVT に
  const DOM = { 'altepa': 'アルテパ', 'grauberg': 'グロウベルグ', 'uleguerand': 'ウルガラン', 'uleguerand range': 'ウルガラン' };
  const dom = t => { const m = /^dominion op (\d+) \((.+)\)$/i.exec(String(t).trim()); const z = m && DOM[low(m[2])]; return z ? `ドミニオンオプス No.${+m[1]}～${z}編` : ''; };
  const evt = t => { const m = /^(.+?)(?: (\d{4}))?$/.exec(low(t)); const j = m && EVT[m[1]]; return j ? (m[2] ? `${j}（${m[2]}年）` : j) : ''; };
  // ノマドモグボナンザの回の名前（用語辞典で 21〜24周年・新春2021/2022/2024/2025 を確かめた形。12/24）
  const nomad = t => { let m = /^(\d+)(?:st|nd|rd|th) vana'versary nomad mog bonanza$/i.exec(String(t).trim()); if (m) return `${m[1]}周年記念ノマドモグボナンザ`; m = /^new year's nomad mog bonanza (\d{4})$/i.exec(String(t).trim()); return m ? `新春ノマドモグボナンザ${m[1]}` : ''; };
  const zoneHtml = (name, grid) => { const z = zget(name); const ja = z ? z.ja : name; const t = esc(ja) + (grid ? ` (${esc(grid)})` : ''); return z && mapZs.has(z.id) ? `<a href="${BASE}maps/${z.id}.html">${t}</a>` : t; };
  // 用語の辞書（12/24）：リンクの名前が英語のまま出ていた物を、手元のデータの日本語名で引く。先に入れた名前が勝つ
  // ①ジョブ（data/jobs.lua）②クエスト・ミッション（data/quests.json）③用語辞典で確かめた名前（src/ki_quest_ja.json）④状態・アビリティは下に書いた名前だけ（data/buffs.lua・job_abilities.lua）
  // 入れない物：地域・魔法・状態の名前と重なるクエスト名（Jeuno・Requiem・Fly High）、称号・魔法（モンスターやNPCの名前と重なる）。NPC・モンスターの名前は日本語名のデータが無いので英語のまま
  // QLINK：名前 → クエスト・ミッションのページの場所（同じ名前が2つ以上ある物はリンクにしない）。MISJA：ミッションの名前（「Bastok Mission 9-2: …」を引く時に使う。2026-12-26）
  const mgf = path.join(ROOT, 'src', 'mogmon.json'), MOGMON = new Map(fs.existsSync(mgf) ? JSON.parse(fs.readFileSync(mgf, 'utf8')).filter(m => m.en && m.ja).map(m => [low(m.en), m.ja]) : []);
  const TERM = new Map(), NAMES = new Map(), QLINK = new Map(), MISJA = new Map(); let qLinkOn = false; {
    const ql = (en, ja, href) => { const k = low(en), o = QLINK.get(k); QLINK.set(k, o && o.href !== href ? { ja: '', href: '' } : { ja, href }); };
    const put = (en, ja) => { const k = low(en); if (k && ja && !TERM.has(k)) TERM.set(k, ja); };
    const luaF = n => fs.existsSync(path.join(DATA, n)) ? [...readLua(path.join(DATA, n)).values()] : [];
    for (const j of luaF('jobs.lua')) if (j.id > 0 && j.en !== 'Monstrosity') put(j.en, j.ja);
    const NOQ = new Set(['jeuno', 'requiem', 'fly high']);
    const qf = path.join(DATA, 'quests.json'); const Q = fs.existsSync(qf) ? fixQuests(JSON.parse(fs.readFileSync(qf, 'utf8'))) : {};
    const wqf = path.join(ROOT, 'src', 'quests_wiki.json'); if (fs.existsSync(wqf)) for (const g of JSON.parse(fs.readFileSync(wqf, 'utf8')).areas || []) for (const x of g.list || []) if (x.en && x.ja && /\s\S+\s/.test(x.en)) put(x.en, x.ja); // 外のウィキから足したクエスト（3語以上の名前だけ。2026-12-26）
    for (const k of ['quests', 'missions']) for (const g of Q[k] || []) for (const x of g.list || []) if (x.en && x.ja && !NOQ.has(low(x.en))) put(x.en, x.ja);
    for (const g of Q.missions || []) for (const x of g.list || []) if (x.en && x.ja) { MISJA.set(low(x.en), x.ja); ql(x.en, x.ja, `mission/${g.key}.html#r-${encodeURIComponent(g.key + ':' + x.no)}`); }
    const WQ = fs.existsSync(wqf) ? JSON.parse(fs.readFileSync(wqf, 'utf8')).areas || [] : [];
    for (const g of [...(Q.quests || []), ...WQ]) for (const x of g.list || []) { const ja = x.ja || JA_FIX[g.key + '|' + x.en]; if (x.en && ja) ql(x.en, ja, `quest/${g.key}.html#r-${encodeURIComponent(g.key + ':' + x.en)}`); }
    // 2語以下の名前のうち、入手方法の文でクエストとして出ている物（ほかの名前と重ならない事を見た物だけ。2026-12-26）
    const W2 = new Set(['epiphany', 'unwavering resolve', 'coastal chaos', 'pond probing', 'unlisted qualities', 'further founts', 'courtesy crustacean', 'finding faults', 'mixed signals',
      'hypnotic hospitality', 'geomancerrific', 'the communion', 'not-so-clean bill', 'titillating tomes', 'the clockmaster', 'mining missive', 'the requiem', 'lost memories', 'mirror, mirror'] /* 2026-12-27：クエストの見出しの下に名前だけで出ている10件 */);
    for (const g of WQ) for (const x of g.list || []) { const ja = x.ja || JA_FIX[g.key + '|' + x.en]; if (x.en && ja && W2.has(low(x.en))) put(x.en, ja); }
    const kf = path.join(ROOT, 'src', 'ki_quest_ja.json'); if (fs.existsSync(kf)) for (const [en, ja] of Object.entries(JSON.parse(fs.readFileSync(kf, 'utf8')))) put(en, ja);
    // ⑤用語辞典で英語名が一致した名前（src/names_ja.json：バトルフィールド・ENM・アビセアのクエスト・公式イベントなど。12/24）
    const nf = path.join(ROOT, 'src', 'names_ja.json'); if (fs.existsSync(nf)) for (const [en, ja] of Object.entries(JSON.parse(fs.readFileSync(nf, 'utf8')))) if (en !== '_説明') { put(en, ja); NAMES.set(low(en), ja); }
    // バトルフィールド・ENM・上位BFの名前（サイトのBFのページと同じ表。2026-12-26）
    for (const n of ['sealbf', 'enm', 'isnm', 'hightier']) for (const d of ['src', 'data']) { const bf = path.join(ROOT, d, n + '.json'); if (!fs.existsSync(bf)) continue;
      const walk = v => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (typeof v.en === 'string' && typeof v.ja === 'string' && v.ja) { if (n === 'hightier') put('★' + v.en, '★' + v.ja); else put(v.en, v.ja); } Object.values(v).forEach(walk); } }; walk(JSON.parse(fs.readFileSync(bf, 'utf8'))); }
    const pick = (n, names) => { for (const b of luaF(n)) if (b.en && names.includes(low(b.en))) put(b.en, b.ja); };
    pick('buffs.lua', ['signet', 'sanction', 'sigil', 'ionis', 'allied tags']); pick('job_abilities.lua', ['scavenge']); // ぬすむ・ぶんどるは「Despoiled」のように語尾が付く文があるので入れない
    // サイトのほかの所と同じ言い方（モグハウス・ゴブリンの不思議箱＝src/gobbie.mjs・楽な相手＝訳の文）
    put('Mog House', 'モグハウス'); put('Gobbie Mystery Box', 'ゴブリンの不思議箱'); put('Easy Prey', '楽な相手');
  }
  const MISS = new Map(); if (process.env.OBT_MISS) process.on('exit', () => fs.writeFileSync(process.env.OBT_MISS, [...MISS].sort((x, y) => y[1] - x[1]).map(x => x[1] + '\t' + x[0]).join('\n')));
  // 日本語名を、クエスト・ミッションのページへのリンクで出す（品のページの入手方法だけ。日本語名が違う物はリンクにしない。2026-12-26）
  const qA = (en, ja) => { const q = qLinkOn && QLINK.get(low(en)); return q && q.href && q.ja === ja ? `<a href="${BASE}${q.href}">${esc(ja)}</a>` : esc(ja); };
  // 見せる文字に国や番号が付いたミッション名、★の付いた名前、ウィキだけの呼び名（2026-12-26）
  const MIS_JA = { "san d'oria": 'サンドリア', bastok: 'バストゥーク', windurst: 'ウィンダス', zilart: 'ジラート', promathia: 'プロマシア', 'aht urhgan': 'アトルガン' };
  const KIND = { 'go on a walk': '散歩', 'chocobo raising/go on a walk': '散歩', 'rugged tree bark': '「硬い樹皮」', 'imperial standing accolades': '皇国軍戦績', 'tenshodo merchant': '天晶堂の店', 'standard merchant': 'ふつうの店', 'regional merchant': '地域の特産品の店', 'outpost vendor': 'アウトポストの店', 'guild merchant': 'ギルドの店', 'einherjar merchant': 'エインヘリヤルの店',
    'unity concord npc': 'ユニティ・コンコードの受付', 'guild. union rep.': 'ギルドポイントの交換係', 'tutorial npc': 'チュートリアルのNPC', 'mercenary rank': '傭兵階級', 'gms only': 'GM専用（プレイヤーは手に入らない）', "rhapsodies of vana'diel missions": '「ヴァナ・ディールの星唄」のミッション', 'intermediate tutorial': 'エミネンス・レコードの中級の課題', 'unity concord wanted battle': 'ユニティ・ウォンテッド',
    'hot spells': '熱波', 'heat waves': '灼熱波', 'spell interruption rate down': '詠唱中断率ダウン' };
  const qText = (t, text) => {
    const x = (text || t).trim(), tl = low(t);
    let m = /^(san d'oria|bastok|windurst|zilart|promathia|aht urhgan) mission ([\d-]+)(?::| -) (.+)$/i.exec(x), no = m && m[2], nm = m && m[3], c = m && m[1];
    if (!m && (m = /^(.+) \((san d'oria|bastok|windurst|zilart|promathia|aht urhgan) mission ([\d-]+)\)$/i.exec(x))) { nm = m[1]; c = m[2]; no = m[3]; }
    if (m && MISJA.has(low(nm))) return esc(MIS_JA[low(c)] + 'ミッション' + no) + '「' + qA(nm, MISJA.get(low(nm))) + '」';
    if ((m = /^wotg\d+: (.+)$/i.exec(x)) && MISJA.has(low(m[1]))) return qA(m[1], MISJA.get(low(m[1])));
    if (/^★/.test(t) && low('★' + x) === tl && (LINK_JA[tl] || TERM.get(tl))) return esc((LINK_JA[tl] || TERM.get(tl)).replace(/^★/, ''));
    if ((m = /^(.+) \(bcnm\)$/i.exec(t)) && low(m[1]) === low(x) && TERM.has(low(x))) return esc(TERM.get(low(x)));
    if (/^mine shaft$/i.test(t) && zget(x)) return zoneHtml(x);
    if (tl === "it's raining mannequins!") return linkHtml("It's Raining Mannequins"); // 用語辞典 7101
    m = /^a chocobo riding game \((san d'oria|kazham)\)$/i.exec(t); if (m) return esc('迷子のチョコボ（' + (low(m[1]) === 'kazham' ? 'カザム' : 'サンドリア') + '）'); // 用語辞典 8098（三国とカザムの乗り場で受ける、同じクエスト）
    if (tl === 'slip sliding away') return linkHtml("Slip Slidin' Away"); // 用語辞典 22891。報酬の型紙が同じ
    if ((m = /^:([^:]+)$/.exec(t)) && low(m[1]) === low(x) && TERM.has(low(x))) return qA(x, TERM.get(low(x))); // [[:The Art of War|…]]
    // 店やNPCの種類、説明だけの呼び名（ゲームの中の名前ではないので、役目が分かる日本語にする。2026-12-26）
    if (KIND[low(x)] && (tl === low(x) || /^(guildworker's union|:?category:|tutorial#|weather$|spell interruption rate|chocobo raising\/go on a walk$)/.test(tl))) return esc(KIND[low(x)]);
    if (/^nokkhi jinjahl's quivering mini-quest$/i.test(x)) return esc('Nokkhi Jinjahl に矢弾をまとめてもらう');
    if (tl === 'medal of altana') return esc('暁女神勲章'); // 用語辞典（Medal of Altana）
    if (tl === 'over capacity') return esc('もっと絆パワーですわ！'); // 用語辞典 37157
    if (tl === 'the voracious resurgence') return esc('蝕世のエンブリオ'); // 用語辞典 37995
    if (tl === "pirate's chart (quest)") return esc('海賊の海図（クエスト）'); // 用語辞典 1346
    if (tl === "brigand's chart (quest)") return esc('山師の海図（クエスト）'); // 用語辞典 1345
    m = /^beastmen treasure \((elshimo lowlands|elshimo uplands|kuzotz) region\)$/i.exec(t); // 用語辞典 7048
    if (m && low(x) === tl) return esc('獣人財宝（' + { 'elshimo lowlands': '低地エルシモ', 'elshimo uplands': '高地エルシモ', kuzotz: 'クゾッツ' }[low(m[1])] + '）');
    return '';
  };
  // 同じ英語名（「Seal of 〜」の of の前を外した名前も）の品に化けるのを止める。空は敵の名前なので英語のまま（ほかの敵と同じ）。
  // 例：「青龍印章 (NM) ・ ル・オンの庭」と出ていたのは、敵の Seiryu。src/obtain.json で、どれも敵の欄か、品でない意味でだけ使われている事を見た（2026-12-27）
  const NOT_ITEM = { ...Object.fromEntries(['darrcuiln', 'seiryu', 'suzaku', 'genbu', 'byakko', 'briareus', 'dawon', 'verthandi', 'antares', 'ochu', 'ixtab', 'chigre', 'bonfire', 'ten of cups', ...['five', 'six'].flatMap(n => ['batons', 'coins', 'cups', 'swords'].map(s => `${n} of ${s}`))].map(n => [n, ''])),
    trust: 'フェイス', ulbuka: 'ウルブカ', accuracy: '命中', deeds: 'ディード' };
  const linkHtml = (target, text) => {
    // 属性・耐性・連携・天候（elPre が付けた印と、ウィキの [[Fire (Element)|Fire]]・[[Darkness (Skillchain)|Darkness]]・[[Darkness|Dark]]。12/24）
    const em = /^(fire|ice|wind|earth|lightning|thunder|water|light|dark|darkness) \((element|resist|skillchain|weather)\)$/i.exec(String(target).replace(/_/g, ' ').trim());
    if (em) { const e = EL[low(em[1])] || '闇', k = low(em[2]); return k === 'resist' ? '耐' + e : k === 'weather' ? e + 'の天候' : e; }
    if (/^darkness$/i.test(String(target).trim()) && text && /^dark$/i.test(text.trim())) return '闇';
    // [[:category:Smithing|Smithing]] も名前で引く。見せる文字が違う物（[[:Category:Einherjar|Einherjar Merchant]]）は今までどおり文字のまま
    const isCat = /^:\s*category:/i.test(target);
    // 「Veridical Conflux 9」（ウォークオブエコーズの突入口の幽門石）→「第9ウォーク」（用語辞典 13678 ウォークオブエコーズ：第1〜第15ウォーク＝Veridical Conflux #01〜#15。12/4 09:3x）。[[Veridical Conflux #10]] の # も番号として読む
    const vc = /^veridical conflux #?(\d+)$/i.exec(target.replace(/_/g, ' ').trim()); if (vc && +vc[1] >= 1 && +vc[1] <= 15 && (!text || low(text) === low(target.trim()))) return esc(`第${+vc[1]}ウォーク`);
    { const tf = String(target).replace(/_/g, ' ').trim(); if (/#/.test(tf) && zget(tf)) return zoneHtml(tf); } // 「Riverne - Site #A01」「Mine Shaft #2716」は # までが名前（12/24）
    const t = target.replace(/#.*$/, '').replace(/_/g, ' ').replace(/^:\s*category:\s*/i, '').trim();
    // 「Relic Sword: Excalibur」（[[:Category:Relic Weapons#3|…]]）→「レリック：エクスカリバー」（用語辞典 21312 レリックウェポン/Relic Weapon。名前は品名の表。段階が複数あるのでリンクにしない。12/4）
    const rl = text && /^relic [a-z ]+: (.+)$/i.exec(text.trim()); const rid = rl && itemBy.get(low(rl[1])); if (rid && (items.get(rid) || {}).ja) return esc('レリック：' + items.get(rid).ja);
    if (isCat && text && low(text) !== low(t)) return esc(text);
    if (NOT_ITEM[low(t)] !== undefined) return esc(NOT_ITEM[low(t)] || text || t);
    const id = itemBy.get(low(t)); if (id) return hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc((items.get(id) || {}).ja || t)}</a>` : esc((items.get(id) || {}).ja || t);
    const z = zget(t); if (z) return zoneHtml(t);
    const k = kiBy.get(low(t)); if (k) return `「${esc(k)}」`;
    if (text && evt(t)) { const y = /^(\d{4})$/.exec(text.trim()); if (y) return y[1] + '年'; if (/^beyond$/i.test(text.trim())) return 'その後のイベントでも'; } // 「[[Valentione's Day 2007|2007]]」は年だけ（12/24）
    if (/\/\s*guide$|\dguide$/i.test(t) && !(text && oldEv(text))) { // 催しの案内のページ（「Starlight Celebration 2011/Guide」）：見せる文字の方の名前と年で出す
      const e = evt(String(text || t).replace(/\s*\/?\s*guide$/i, '')); if (e) return esc(e); if (text) return esc(text);
    }
    { // 終わった催し（oldEv）。見せる文字が年・月だけの物は年・月だけ、催しの名前の物は名前で
      const tx = (text || t).trim(), oe = oldEv(t), ym = /^([a-z]{3})[a-z]* (\d{4})$/i.exec(tx), mi = ym ? MON.findIndex(x => x.startsWith(low(ym[1]))) : -1;
      if (oe && /^\d{4}$/.test(tx)) return tx + '年';
      if (oe && /^beyond$/i.test(tx)) return 'その後のイベントでも';
      if (oe && mi >= 0) return `${ym[2]}年${mi + 1}月`;
      const o2 = oldEv(tx) || (/login campaign/i.test(tx) || low(tx) === low(t) ? oe : ''); if (o2) return esc(o2);
      const rd = /^seasonal event items return/i.test(t) && /^(?:rounds? )?(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$/i.exec(tx);
      if (rd) return `第${/^\d/.test(rd[1]) ? rd[1] : ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'].indexOf(low(rd[1])) + 1}回`;
    }
    const c = camp(t) || evt(t) || dom(t) || nomad(t); if (c) return esc(c);
    // 「Mog Bonanza 2018」「Mog Bonanza 2018-2」（ウィキのページ名。-2 はその年の2回目。12/24）
    const mb = /^mog bonanza (\d{4})(-2)?$/i.exec(t); if (mb && (!text || low(text) === low(t))) return esc(`モグボナンザ（${mb[1]}年${mb[2] ? '・2回目' : ''}）`);
    // ウィキの「Rem's Tale Chapter 4」は品名の表では「Rem's Tale Ch.4」（12/4）
    const ch = /^(.+) chapter (\d+)$/i.exec(t); const cid = ch && itemBy.get(low(`${ch[1]} Ch.${ch[2]}`)); if (cid) return linkHtml(`${ch[1]} Ch.${ch[2]}`);
    // リンクの名前を公式・ゲーム中の言い方に（12/4。用語辞典 29188「海（モグガーデン）」：ゲーム中は「漂着物」／4815 アシュタリフ号船長暗殺指令/Targeting the Captain）
    const lk = LINK_JA[low(t)]; if (lk && (!text || low(text) === low(t))) return esc(lk);
    // 見せる文字が決まった言い方のリンク（12/24）：[[Removed Content|no longer be obtained]]・[[Records of Eminence/…|Total Hallmarks]]・[[Chocobuck|Chocobuck Exchange Vendor]]。訳の表（obtain_ja.json）の側も「入手できなくなった」が入る前提の文にしてある
    if (text) { const dt = low(text.trim()); if (low(t) === 'removed content' && /^no longer (be obtained|obtainable|available)$/.test(dt)) return '入手できなくなった'; const dj = { 'total hallmarks': 'トータルホールマーク', 'chocobuck exchange vendor': 'チョココインの交換', 'chocobuck exchange center': 'チョココインの交換' }[dt]; if (dj) return esc(dj); }
    // 見せる文字が文の一部になっているリンク（[[Monster Rearing#Parting|parting with a monster]]）は文字のまま（12/3。ほかは今までどおり訳で出す）
    const h = HEAD[low(t)]; if (h) return (text && low(t) === 'monster rearing' && low(text) !== low(t)) ? esc(text) : esc(h);
    // 下位ページへのリンクで、見せる文字が地名そのもの（[[Garrison/Xarcabard|Xarcabard]]）は地名の表で引く（12/4。駐屯軍の節で英語のまま出ていた）
    const sub = /\/([^/]+)$/.exec(t); if (sub && text && low(sub[1]) === low(text) && zget(text)) return zoneHtml(text);
    // 「[[Kindred Spirits II|★Kindred Spirits]]」のように、見せる文字の方が★の部屋名の物は、見せる文字で引く（12/5）
    const lt = text && /^★/.test(text.trim()) && LINK_JA[low(text.trim())]; if (lt) return esc(lt);
    // ここまでで引けなかった名前を、手元の日本語名の表で引く（12/24。ジョブ・クエスト・ミッション・状態・アビリティ。見せる文字が名前そのものの時だけ）
    if (!text || low(text) === low(t)) { const tj = TERM.get(low(t)); if (tj) return qA(t, tj); }
    { const r = qText(t, text); if (r) return r; }
    if (text && low(text.trim()) !== low(t)) { const tx = text.trim(), a = low(t), b = low(tx);
      if (a.startsWith(b + '/') || a.replace(/#/g, '') === b.replace(/#/g, '') || (b === 'legion' && a === 'maquette abdhaljs-legion')) { const r = linkHtml(tx); if (r !== esc(tx) && r !== esc(tx.replace(/#.*$/, '').trim())) return r; } }
    if (text && NAMES.has(low(text.trim()))) return esc(NAMES.get(low(text.trim())));
    { const pm = !text && /^(.+?) \((?:[a-z' ]*mission [\d-]+|san d'oria|bastok|windurst|ksnm|bcnm|enm|quest|battlefield)\)$/i.exec(t); const pj = pm && TERM.get(low(pm[1])); if (pj) return qA(pm[1], pj); }
    if (process.env.OBT_MISS) { const mk = (text || t).trim(); MISS.set(mk, (MISS.get(mk) || 0) + 1); } // 訳の引けなかったリンクの名前を数える（OBT_MISS=出力先のファイル。12/24）
    return esc(text || t);
  };
  // ウィキの元の文にある文字の参照（&quot; &dagger; &ndash; &lt;ft&gt; など）を字に戻してから esc する（12/8 まで17ページで「&quot;Cure&quot;」のように文字のまま出ていた）
  const ENT = { quot: '"', apos: "'", lt: '<', gt: '>', dagger: '†', ddagger: '‡', ndash: '–', mdash: '—', hellip: '…', times: '×', deg: '°', rarr: '→', larr: '←' };
  // 元の文で二重になっている物（&amp;quot;）もあるので2回戻す
  const unent = s => unent1(unent1(s));
  const unent1 = s => s.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, k) => k[0] === '#' ? String.fromCodePoint(k[1] === 'x' || k[1] === 'X' ? parseInt(k.slice(2), 16) : Number(k.slice(1))) : (ENT[k.toLowerCase()] ?? m)).replace(/&amp;/gi, '&');
  // 1行の書き方（ウィキの記法）を HTML に
  // 訳や表の中で黙って消えていて、読んだ人が間違える記法を文字にする（2026-12-26。意味はウィキの Template:Merchant・Chocobo Digging・BastionItem・Resist の説明で確かめた）
  // お店の条件（国の順位・ギルドの位・催しの間だけ など）、チョコボ掘りの条件（アビリティ・エッグヘルム・夜）、オーグメント付き、能力のマイナスの数字、抵抗軍戦績の値段
  const NATION = x => /san d/i.test(x) ? 'サンドリア' : /bastok/i.test(x) ? 'バストゥーク' : /windurst/i.test(x) ? 'ウィンダス' : '';
  const RANK = { recruit: '見習', initiate: '徒弟', novice: '下級職人', apprentice: '名取', journeyman: '目録', craftsman: '印可' };
  const DIG = { burrow: '（掬い掘りを覚えたチョコボだけ）', bore: '（突っつき掘りを覚えたチョコボだけ）', 'egg helm': '（エッグヘルムをかぶっている時だけ）', night: '（夜だけ）' };
  const SHOPNOTE = [[/^\[\[Mog Gardens Campaign\]\] only$/i, 'モグガーデンのキャンペーンの間だけ'], [/^Requires the \[\[Astral Candescence\]\]$/i, '皇国が魔笛を持っている時だけ'], [/^\[\[Sheltering Doubt\]\] complete$/i, 'ミッション「[[Sheltering Doubt]]」のクリア後'], [/^Requires Recruit rank/i, 'ギルドの位が「見習」以上'], [/^Only available when players sell the scroll/i, 'プレイヤーが売った分がある時だけ'], [/^Refuses to sell items if \[\[Zafif\]\]/i, 'Zafifが捕まっている間は売ってくれない']];
  const marks = s => s
    .replace(/\{\{\s*stat\s*\|\s*Additional Effect\s*\}\}\s*:?\s*(?:\{\{\s*Resist\s*\|\s*([a-z]+)\s*\}\}\s*)?'''([^']+)'''/gi, (m, e, x) => e && EL[low(e)] && low(x) === 'damage' ? '追加効果:' + EL[low(e)] + 'ダメージ' : !e && ADD_EFF[low(x)] ? '追加効果:' + ADD_EFF[low(x)] : m)
    .replace(/\{\{\s*Merchant\s*([^{}]*)\}\}/gi, (m, a) => {
      const v = {}; for (const x of a.replace(/\[\[[^\]]*\]\]/g, y => y.replace(/\|/g, '\u0003')).split(/\s*[|・]\s*/)) { const e = /^\s*([a-z ]+?)\s*=\s*(.*?)\s*$/i.exec(x); if (e) v[low(e[1])] = e[2].replace(/\u0003/g, '|'); }
      const out = [], n = NATION(v.nation || ''), q = low(v.conquest);
      if (n && q === '1st') out.push(n + 'が1位の時、' + n + 'の人だけ'); else if (n && q === '2nd') out.push(n + 'が1位か2位の時'); else if (n && q === '2nd/3rd') out.push(n + 'が2位か3位の時');
      if (RANK[low(v.rank)]) out.push('ギルドの位が「' + RANK[low(v.rank)] + '」以上');
      if (v['key item'] && kiBy.get(low(v['key item']))) out.push('だいじなもの「' + kiBy.get(low(v['key item'])) + '」が要る');
      const nt = SHOPNOTE.find(([re]) => re.test(v.note || '')); if (nt) out.push(nt[1]);
      const ev = /Special Event\s*\|\s*([^|]+?)\s*$/i.exec(a), ej = ev && (low(ev[1]) === 'green festival' ? 'グリーンフェスティバル' : EVT[low(ev[1])]); if (ej) out.push(ej + 'の間だけ');
      return out.length ? '（' + out.join('・') + '）' : '';
    })
    .replace(/^All\s*(?=\{\{\s*Chocobo Digging)/i, 'すべてのエリア').replace(/\s*\{\{\s*Chocobo Digging\s*\|\s*([^{}|]+?)\s*\}\}/gi, (m, a) => DIG[low(a)] || m)
    .replace(/\s*\{\{\s*(Fire|Wind|Light|Dark)\s*\|\s*●\s*\}\}/gi, (m, e) => DIG[{ fire: 'burrow', wind: 'bore', light: 'egg helm', dark: 'night' }[low(e)]])
    .replace(/\{\{\s*(Fire|Ice|Wind|Earth|Lightning|Water|Light|Dark)\s*\|\s*Crystal\s*\}\}/g, '[[$1 Crystal]]')
    .replace(/^(\W*)\{\{\s*Augment(?:\|nc)?\s*\}\}\s*(\[\[[^\]]*\]\])/i, '$1$2（オーグメント付き）')
    .replace(/\]\]\s*\{\{\s*Augment(?:\|nc)?\s*\}\}(?!\s*\{\{)/gi, ']]（オーグメント付き）').replace(/^\s*\{\{\s*Augment(?:\|nc)?\s*\}\}\s*$/i, 'オーグメント付き')
    .replace(/\{\{\s*Color\s*\|[^{}]*\|\s*([+\-]\d+)\s*\}\}/gi, '$1')
    .replace(/\{\{\s*stat\s*\|\s*""\s*\|\s*([^{}|]+?)\s*\|\s*([^{}|]+?)\s*\}\}/gi, (m, a, b) => (STAT_JA[low(a)] || a) + ' ' + b)
    .replace(/\{\{\s*Resist\s*\|\s*([a-z]+)\s*\|\s*([+\-]?\d+)\s*\}\}/gi, (m, e, n) => EL[low(e)] ? '耐' + EL[low(e)] + n : m).replace(/\{\{\s*Resist ([a-z]+)\s*\}\}/gi, (m, e) => EL[low(e)] ? '耐' + EL[low(e)] : m)
    .replace(/\{\{\s*Drop Rate\s*\|\s*(\d+%)\s*\}\}/gi, '$1')
    .replace(/\{\{\s*(?:Bastion|Credits)Item\s*\|\s*(\d+)\s*(\|\s*temp\s*)?\}\}/gi, (m, n, t) => 'アビセアの Bastion Prefect で抵抗軍戦績' + n + 'と交換' + (t ? '（テンポラリアイテム）' : ''));
  // {{Location|場所|map = North|E-8}} は地図の指定が先に来て「(map = North)」と出て、座標が消えていた → 「北・E-8」。「exact pos x=3」などの数字の欄は出さない（2026-12-26）
  const MAPJA = { north: '北', south: '南', east: '東', west: '西', surface: '地上', at: '' };
  const locGrid = a => {
    const ps = String(a || '').split('|').map(x => x.trim()).filter(Boolean), KV = /^(map|exact pos [xy])\s*=\s*(.*)$/i;
    const mv = ps.map(x => KV.exec(x)).filter(x => x && /^map$/i.test(x[1])).map(x => x[2].trim())[0] || '';
    const g = ps.filter(x => !KV.test(x))[0] || '';
    const n = /^map (\d+)$/i.exec(mv), mj = n ? '地図' + n[1] : low(mv) in MAPJA ? MAPJA[low(mv)] : mv;
    return /\/$/.test(mj) ? mj + g : [mj, g].filter(Boolean).join('・'); // 「K-6/|K-7」は続けて書いた座標
  };
  const line = s => {
    s = elPre(marks(s));
    { const st = statRow(s); if (st) return esc(st); }
    // 画像の指定（[[File:…|thumb|説明]]）は、画像が無いのに「thumb|説明」と文に出ていた → 出さない。「？」の絵（Qmark.gif）は「？」に。[[:File:…|third floor]] は文の一部なので文字を残す（12/23）
    s = s.replace(/\[\[\s*(?:file|image):\s*qmark\.gif[^\]]*\]\]/gi, '？').replace(/\[\[\s*(?:file|image):[^\]]*\]\]/gi, '').replace(/\[\[:(?:file|image):[^\]|]*\|([^\]]*)\]\]/gi, '$1');
    // 座標（{{Location Tooltip|area=…|map=Map 3|pos=K-8}}）は消えていて、かっこだけ「()」と残っていた → 「地図3のK-8」。Wiki Map はウィキの中だけの番号なので座標だけ。text に地名がある物は地名も出す（12/23）
    s = s.replace(/\{\{\s*Location Tooltip\s*\|([^{}]*)\}\}/gi, (m, a) => {
      const v = Object.fromEntries(a.split('|').map(x => x.split('=')).filter(x => x.length > 1).map(([k, ...r]) => [k.trim().toLowerCase(), r.join('=').trim()]));
      if (!v.pos) return '';
      if (v.area && v.text && v.text.includes(v.area)) return '{{Location|' + v.area + '|' + v.pos + '}}';
      const mp = /^Map (\d+)$/i.exec(v.map || ''), fl = /^Floor (\d+)$/i.exec(v.map || '');
      return (mp ? '地図' + mp[1] + 'の' : fl ? fl[1] + '階の' : '') + v.pos;
    });
    // かっこの中のテンポラリアイテムの印（({{temp}})）も「()」と残っていた（12/23）
    s = s.replace(/\s*\(\s*\{\{temp(?:\|[^{}]*)?\}\}\s*\)/gi, '（テンポラリアイテム）');
    // ほかの言語のウィキへのリンク（[[de:…]]・閉じの欠けた [[ja:…]）、空の [[]]、改行の <br>、途中で切れた [[… は出さない（12/3まで文字のまま出ていた）
    s = wikiTags(s.replace(/\{\{NM\|([^\]{}|]+)\]\]\}\}/g, '{{NM|$1}}').replace(/(^|[^\[])\[([^\[\]]+)\]\]/g, '$1[[$2]]')).replace(/\[\[(de|fr|ja|es|it|pt|ru|zh|ko|pl|nl|category)[:;][^\]]*\]\]?/gi, '').replace(/\[\[\]\]|__NOTOC__/g, '').replace(/\[\[([^\[\]{}]+)\}\}/g, '[[$1]]').replace(/\[\[([^\[\]]+)\](?!\])/g, '[[$1]]').replace(/<br\s*\/?>/gi, ' ').replace(/\[\[[^\]]*$/, '');
    let h = esc(unent(s.replace(/&nbsp;/gi, ' '))); // ウィキの表の &nbsp; が文字のまま出ていた（12/3まで）
    h = h.replace(/\{\{KeyItem\}\}\s*/gi, 'だいじなもの');
    h = h.replace(/\{\{Location\|([^|}]+)(?:\|([^}]*))?\}\}/gi, (m, z, a) => '\u0000' + zoneHtml(z.replace(/&amp;/g, '&'), locGrid(a)) + '\u0001');
    // {{formatnum:15000}} と {{question}} は消さずに数字・「？」で出す（12/3まで値段の数字が消えていた）
    h = h.replace(/\{\{formatnum:\s*([\d,.]+)\s*\}\}/gi, (m, n) => Number(n.replace(/,/g, '')).toLocaleString()).replace(/\{\{question\}\}/gi, '？');
    h = h.replace(/\{\{Price\|([\d,]+)(?:\|([\d,]+))?[^}]*\}\}/gi, (m, n, x) => { const v = s => Number(s.replace(/,/g, '')).toLocaleString(); return v(n) + (x && v(x) !== v(n) ? '〜' + v(x) : '') + 'ギル'; }); // 店の値段の幅（2つ目の数）も出す（2026-12-31）
    // 通貨の値段の記法は消えていた（12/3まで。スパークス483品・よろず屋モーグリ269品など値段が出ていなかった）→ 値段で出す
    const num = n => Number(String(n).replace(/,/g, '')).toLocaleString();
    h = h.replace(/\{\{Sparks of Eminence\|\s*([\d,]+)\s*\}\}/gi, (m, n) => '値段：' + num(n) + 'スパークス');
    h = h.replace(/\{\{Curio Vendor Moogle\|\s*([\d,]+)[^}]*\}\}/gi, (m, n) => '値段：' + num(n) + 'ギル');
    h = h.replace(/\{\{Bayld\|\s*([\d,]+)\s*\}\}/gi, (m, n) => '値段：' + num(n) + 'ベヤルド');
    h = h.replace(/\{\{CruorItem\|\s*([\d,]+)[^}]*\}\}/gi, (m, n) => '値段：' + num(n) + 'クルオ');
    // 12/3まで消えていた記法（言い方は FF11用語辞典で確かめた：モンスター飼育 31583・ドミニオン札 22253・ユニティポイント 32088）
    const un = a => a.replace(/&amp;/g, '&').replace(/&#39;|&quot;/g, "'").trim();
    // モンスター飼育の報酬（{{Rearing Reward|Lamb|Collect}}・476行）。飼うモンスターの名前は、モンスター飼育のページと同じ日本語名で（src/mogmon.json・84種・2026-12-27）
    h = h.replace(/\[\[Monster Rearing\/([^\]|]+)(?:\|[^\]]*)?\]\]/g, (m, a) => MOGMON.get(low(a.replace(/&#39;/g, "'"))) || m);
    h = h.replace(/\{\{Rearing Reward\|([^|}]+)\|\s*([a-z ]+?)\s*\}\}/gi, (m, a, b) => { const w = { collect: 'アイテム採取', c: 'アイテム採取', 'put down': 'やむなく命を絶つ', p: 'やむなく命を絶つ', both: 'アイテム採取・やむなく命を絶つ', b: 'アイテム採取・やむなく命を絶つ' }[low(b)]; return w ? `モンスター飼育（${MOGMON.get(low(a)) || a.trim()}）：${w}で手に入ることがある` : m; });
    // グリーンサム・モーグリの値段とだいじなもの（{{Green Thumb Moogle|57|Buffalo calf memento}}・88行）
    h = h.replace(/\{\{Green Thumb Moogle\|\s*([^|}]*?)\s*(?:\|\s*([^|}]*?)\s*)?\}\}/gi, (m, n, k) => {
      const p = /^[\d,]+$/.test(n) ? num(n) + 'ギル' : '？';
      // だいじなものの名前は引用符つきの物がある（"Sakura and the Fountain"）→ 引用符あり・なしの両方で引く
      const kn = k ? k.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim() : '';
      const bare = kn.replace(/^"|"$/g, '');
      const kj = kn && !/^(\?\?\?|unknown)$/i.test(kn) ? (kiBy.get(low(kn)) || kiBy.get(low(bare)) || kiBy.get(low('"' + bare + '"')) || kiBy.get(low('\\"' + bare + '\\"')) || bare) : (kn ? '？' : '');
      return `グリーンサム・モーグリ（モグガーデン） 値段：${p}` + (kj ? `・だいじなもの${/^『/.test(kj) ? '' : '「'}${esc(kj)}${/』$/.test(kj) ? '' : '」'}が要る` : '') + '。';
    });
    // ユニティ・コンコードの強化（{{Unity Concord Upgrade|元|強化後|素材|数|ポイント}}・45行）
    h = h.replace(/\{\{Unity Concord Upgrade\|([^|}]*)\|([^|}]*)\|([^|}]*)\|([^|}]*)\|([^|}]*)\}\}/gi, (m, a, b, c, n, f) => {
      const L = x => un(x) ? '\u0000' + linkHtml(un(x)) + '\u0001' : '？';
      return `${L(a)}から、${L(c)}×${/^[\d,]+$/.test(n.trim()) ? num(n.trim()) : '？'}とユニティポイント${/^[\d,]+$/.test(f.trim()) ? num(f.trim()) : '？'}で${L(b)}に強化（ユニティ・コンコードのNPC）`;
    });
    // アビセアの Dominion Tactician でドミニオン札と交換（{{DominionItem|300|temp}}・5行）
    h = h.replace(/\{\{DominionItem\|\s*([\d,]*)\s*(\|\s*temp\s*)?\}\}/gi, (m, n, t) => `Dominion Tactician でドミニオン札${n ? num(n) : '？'}と交換` + (t ? '（テンポラリアイテム）' : ''));
    // 落とす割合（{{Drop Rate|2|56}}）は表の欄が空になっていた → 「3.6%（2/56）」
    h = h.replace(/\{\{Drop Rate\|\s*(\d+)\s*\|\s*(\d+)\s*\}\}/gi, (m, a, b) => Number(b) ? `${(a / b * 100).toFixed(1)}%（${a}/${b}）` : `${a}/${b}`);
    // 能力の記法（{{stat|hp|+3}}）は消えていた → 「HP+3」
    h = h.replace(/\{\{stat\|([^|}]+)(?:\|([^|}]*))?\}\}/gi, (m, a, b) => { a = a.trim(); b = (b || '').trim(); const k = low(a.replace(/&quot;|"/g, '')), oa = k === 'occasionally attacks' && /^(twice|\d[-~]\d times)$/i.exec(b); if (oa) return '時々' + (/^t/i.test(b) ? '2' : b.replace(/ times/i, '')) + '回攻撃 '; return (/^(hp|mp|str|dex|vit|agi|int|mnd|chr|tp)$/i.test(a) ? a.toUpperCase() : STAT_JA[k] || STAT_MORE[k] || a) + (!b || /^[+\-~]/.test(b) ? b : ' ' + b) + ' '; });
    // NPC の名前（{{NPCLoc|Chayaya}}）は消えていた → 名前で出す
    h = h.replace(/\{\{NPCLoc\|([^|}]+)[^}]*\}\}/gi, (m, a) => '\u0000' + esc(a.replace(/&amp;/g, '&').replace(/&#39;/g, "'").trim()) + '\u0001');
    h = h.replace(/\{\{Element\|([A-Za-z]+)[^}]*\}\}/gi, (m, e) => EL[low(e)] || e);
    h = h.replace(/\{\{Cl\|([^|}]+)(?:\|([^|}]+))?\}\}/gi, (m, a, b) => '\u0000' + linkHtml(a.replace(/&amp;/g, '&'), unent1(b || a)) + '\u0001');
    // NM の名前（{{NM|Wopket}}）と品の名前（{{IIn|Bronzite}}）は消さずに出す（12/2まで消えていた）
    h = h.replace(/\{\{NM\|([^|}]+)[^}]*\}\}/gi, (m, a) => '\u0000' + esc(a.replace(/&amp;/g, '&').replace(/&#39;/g, "'").trim()) + '\u0001');
    // {{In|Arthro's Coffer}} も {{IIn|…}} と同じ品の名前（12/3まで消えて「using an .」になっていた）
    h = h.replace(/\{\{I?In\|([^|}]+)(?:\|([^|}]+))?[^}]*\}\}/gi, (m, a, b) => '\u0000' + linkHtml(a.replace(/&amp;/g, '&').replace(/&#39;/g, "'").trim(), b && unent1(b)) + '\u0001');
    // 「[[Colonization Reive]]s」の複数形の s は、日本語に置き換えた名前（LINK_JA）の時だけ落とす（12/4）
    h = h.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\](s(?![a-z]))?/g, (m, a, b, s) => { const n = a.replace(/&amp;/g, '&').replace(/&#39;|&quot;/g, "'"); return '\u0000' + linkHtml(n, b && unent1(b)) + '\u0001' + (s && !b && (LINK_JA[low(n.replace(/_/g, ' ').trim())] || TERM.has(low(n.replace(/_/g, ' ').trim()))) ? '' : (s || '')); });
    // 名前の無い外のリンク（[http://forum…]）はURLが文字のまま出ていた（12/3まで）→ 出さない
    h = h.replace(/\[https?:[^\s\]]+\s+([^\]]+)\]/g, '$1').replace(/\s*\[https?:[^\s\]]+\]/g, '').replace(/\s*\(?\[https?:\S*$/, '').replace(/\{\{[^}]*\}\}/g, '').replace(/\{\{.*$/, '').replace(/^.*?\}\}/, '').replace(/'{2,}/g, '').replace(/\s*-\s*$/, '');
    // 「第9ウォーク Surged Walk only.」などの後ろの英語の注記を、訳の文と同じ言い方に（12/4 09:3x）
    h = h.replace(/(第\d+ウォーク)\u0001\s*(?:-\s*)?\(?\s*surged?(?:\s+walk)?\s+only\s*\)?\.?/gi, '$1\u0001（強化版のウォークだけ）').replace(/(第\d+ウォーク)\u0001\s*\(\s*surged\s*\)/gi, '$1\u0001（強化版）');
    return h.replace(/\u0000|\u0001/g, '').replace(/\s+/g, ' ').trim();
  };
  const head = s => { const t = wikiTags(s).replace(/\[\[:Category:([^\]|]+)\]\]/gi, '[[$1]]').replace(/\{\{cl\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1').replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1').replace(/'''|''/g, '')
    // 見出しの飾り（{{Gil Icon|h3}}）と閉じ方の崩れた記法（[[Curio Vendor Moogle}}・{Cl|…}}）が文字のまま出ていた（12/3まで）
    .replace(/\{\{[^}]*\}\}/g, '').replace(/^\s*(\[\[|\{\{?cl\|)/i, '').replace(/(\]\]|\}\})\s*$/, '').trim(); const k = low(t.replace(/\s*:\s*$/, '')); return HEAD_ONLY[k] || HEAD[k] || EVT[k] || LINK_JA[k] || t; };
  // 12/4 10:2x 見出しの後ろの「:」（<u>Dropped By:</u>）で訳が引けていなかった → 「:」を外して引く。季節のイベント名（Starlight Celebration など）は本文と同じ EVT の訳で
  // 見出しの時だけ訳す物（12/4。本文のリンク [[Union]] は「カンパニエのUnionのロット」のように文の中に入り、訳すと「カンパニエのカンパニエ・ユニオン」と重なる）
  // 12/4 用語辞典で確かめた（ヴァナ・バウト＝39684、畑＝29185、ピースキーパー・ワークス＝28155）。Curator Moogle・Geomantic Reservoir・Sturdy Pyxis は日本語版でも英語表記なのでそのまま
  const HEAD_ONLY = {
    // 一言に残っていた英語の見出し（2026-12-27 6時台。元の記事の中身で意味を確かめた。人の名前は日本語版でも英語表記なので残す）
    'sunshine seekers': 'サンシャインシーカー', 'adventurer appreciation campaign': '冒険者さんありがとうキャンペーン', '*reforged relic armor +1': 'レリック装束＋1（リフォージ）', 'fish ranking': '魚釣りランキング', 'peach power': 'Peach Powerのバトル',
    "curator moogle": '催しの品の交換（Curator Moogle）', "dominion tactician": 'ドミニオン札の交換（Dominion Tactician）', "cruor prospector": 'クルオの交換（Cruor Prospector）', "geomantic reservoir": '風水盤の調査（Geomantic Reservoir）', "detrovio": 'Detrovioに付けてもらう', "porter moogle": 'Porter Moogleから買う', "nokkhi jinjahl": 'Nokkhi Jinjahlにまとめてもらう', "quivering npc": 'Nokkhi Jinjahlにまとめてもらう', "quivering": 'Nokkhi Jinjahlにまとめてもらう', "ominous cloud": 'Ominous Cloudにまとめてもらう', "sturdy pyxis": 'アビセアの頑丈な箱（Sturdy Pyxis）', "gold pyxis": '頑丈な箱（金）', "emblazoned reliquary": 'エスカなどの宝箱（Emblazoned Reliquary）', "emblazoned reliquary (gold)": 'エスカなどの金の宝箱（Emblazoned Reliquary）', "emblazoned reliquary (brown)": 'エスカなどの茶色の宝箱（Emblazoned Reliquary）', "emblazoned reliquary (brown,gold)": 'エスカなどの茶色と金の宝箱（Emblazoned Reliquary）', "special": 'まとまった品を割る', "cluster": 'まとまった品を割る', "mandragora mania": 'マンドラ★', "soul pyres": 'Soul Pyre',  "synergy engineer": 'Synergy Engineerから買う', "greeter moogle": 'ログインポイントの交換（Greeter Moogle）', "green festival": 'グリーンフェスティバル', "code redemption": '特典コード', "peach power rewards": 'Peach Powerの報酬', "square-enix account sign-up promotion": 'アカウント移行の特典', "special promotion": '公式の催しの特典（2013年）', "social media event": 'ファンサイトの催しの賞品', "emporox": 'Emporoxと交換', "a.m.a.n. validator": 'ディードの報酬（A.M.A.N. Validator）', "shining bless special live concert": 'ライブの記念の催し', "morion worm exchange": 'ミーブル・バローズの虫の交換', "battle event": 'メナスインスペクターの報酬', "colonization reward": 'Reja Ygridhiからもらう', "bastion": '抵抗軍戦績の交換', "garden grove": 'モグガーデンの林', "gathering": 'Grmislightからもらう', "pilgrim moogle": 'Pilgrim Moogleと交換', "ballista and brenner": 'バリスタとブレンナー', "compensatory item": 'お詫びの品（2025年11月）', "hunt registry": 'ハントの登録（Hunt Registry）', "shami": 'Shamiに印章を渡す', "adventurer support campaigns": '冒険者の応援キャンペーン（2025年9月）', "shining stars": 'モグガーデンの星の交換', "ffxi beta": '製品版の前のテスト', "reforging": '打ち直し', "enchantment": '装備のエンチャントで出す', "scavenge": 'スカベンジ', "job ability": 'ジョブアビリティ', "luminian parts exchange": 'アルタユなどの敵の素材をMeretに渡す', "soul trapping": 'NMの魂を写す', "drop rates": 'ドロップ', "a challenge from lion": 'True Loveのドロップ', "oboro's jse weapons service": 'オボロに頼むジョブ専用武器', "oboro": 'オボロに頼むジョブ専用武器', "fields of valor augmenting": 'フィールド・オブ・ヴァラーのNM', "point of interest": 'エリアの中を調べる', "instructions": 'エリアの中を調べる',
    // 一覧の一言に英語のまま残っていた見出し（2026-12-27。中身の行で意味を確かめた物だけ。固有の名前は残す）
    'container': '入れ物から出す', 'ammunition container': '入れ物から出す', 'pouch': '入れ物から出す', 'card bundling': 'カードを束ねる', 'bundling': 'カードを束ねる', 'card case creation': 'カードを束ねる', 'adoulin dial campaign': 'アドゥリンダイヤルキャンペーン', 'live event': 'ファンの催し', 'screenshot competition': 'スクリーンショットのキャンペーン', 'screenshot campaign': 'スクリーンショットのキャンペーン', 'screenshot campaigns': 'スクリーンショットのキャンペーン', 'adventurer appreciation campaign 2010': '冒険者さんありがとうキャンペーン（2010年）', 'adventurer appreciation campaign 2012': '冒険者さんありがとうキャンペーン（2012年）', 'adventurer appreciation campaigns': '冒険者さんありがとうキャンペーン', 'geomancer relic armor quests': 'レリック装束のクエスト', 'commissioned rune fencer relic armor': 'レリック装束のクエスト', 'runeist attire commission': 'AFのクエスト', 'runeist attire commissions': 'AFのクエスト', 'salvage ii rewards': 'サルベージIIの報酬', 'level 99 salvage rewards': 'サルベージ装備の強化（Lv99）', 'mog bonanza 2010': 'モグボナンザ（2010年）', 'linkshells': 'リンクシェルの配布', 'linkshell distribution': 'リンクシェルの配布', 'linkshell concierges': 'リンクシェルの配布', 'ballista royale': 'バリスタの大会', 'chocobo breeding': 'チョコボ育成', 'einherjar rewards': 'エインヘリヤルの報酬', 'nyzule isle uncharted area survey': 'ナイズル島（未踏査区域）', 'wedding': '結婚式', 'weddins masters': '結婚式', 'wedding services': '結婚式', 'wedding masters': '結婚式', 'sinster reign': 'シニスターレイン', 'unimplemented content': '未実装', 'starting character': 'キャラクター作成時', 'starting equipment': 'キャラクター作成時', 'telepoint': 'テレポイント', 'login points': 'ログインポイント', 'merit point exchange': 'メリットポイントと交換', 'potpourri exchange': 'ポプリと交換', 'furniture': '調度品', 'pictlogica event': 'ピクトロジカのイベント', 'collaboration event': 'コラボの催し', 'brown casket': '宝箱（トレジャーキャスケット・茶）', 'oztroja coffer': '宝箱', 'garlaige coffer': '宝箱', 'tenshodo treasure coffer': '宝箱', 'abjurations': '呪物（アブジュレーション）', 'ancient beastcoin exchange': '古代獣人貨と交換', 'escha bead exchange': 'エスカビーズと交換', 'bayld purchase': 'ベヤルドと交換', 'item exchange': '品の交換', 'assaults': 'アサルト', 'relic armpr upgrade': 'レリック装束の強化', 'dominion': 'ドミニオンオプス', 'trial of the magians: sword trials': 'メイジャンの試練', 'skirmish weapon +1': 'スカーム（武器の強化）', 'delve rewards': 'メナスインスペクターの報酬', 'artifact armor reforging': 'AF（リフォージ）', 'relic armor reforging': 'レリック装束（リフォージ）', 'high tier mission battlefield': '上位ミッションバトルフィールド', 'side quest': 'クエスト', 'side quests': 'クエスト', 'pankration rewards': 'パンクラティオンの報酬', 'recurring campaigns': 'くり返し行われるキャンペーン', 'recurring events': 'くり返し開かれるイベント', 'job-specific weapons': 'ジョブ専用の武器',
    // 英語のまま残っていた見出しの続き（2026-12-27。中身の行で意味を確かめた物だけ。書き間違いの見出し Nonster・Dymamis・Gease・Scavange・Condord も）
    'unity concord wanted battle': 'ユニティ・ウォンテッド', 'unity concord wanted battles': 'ユニティ・ウォンテッド', 'unity condord wanted battles': 'ユニティ・ウォンテッド', 'unity concored wanted battles': 'ユニティ・ウォンテッド', 'unity wanted': 'ユニティ・ウォンテッド', 'unity wanted nms': 'ユニティ・ウォンテッド', 'unity nm': 'ユニティ・ウォンテッド', 'unity wanted nm coffer': 'ユニティ・ウォンテッド', 'unity wanted coffers': 'ユニティ・ウォンテッド', 'wanted nm coffers': 'ユニティ・ウォンテッド',
    'nonster rearing': 'モンスター飼育', 'gease fete': 'ギアスフェット', 'dymamis': 'デュナミス', 'dynamis - valkurm': 'デュナミス-バルクルム', 'dynamis - qufim': 'デュナミス-クフィム', 'mog gardens': 'モグガーデン', 'scavange': 'スカベンジ', 'choco digging': 'チョコボ掘り', 'goldfish scooping': '金魚すくい', 'reclamation marks': 'リクレームマーク', 'copper voucher': '互助会引換券・銅',
    'campaign op': 'カンパニエops', 'campaign battles': 'カンパニエバトル', 'unions': 'カンパニエ・ユニオン', 'union coffers': 'カンパニエ・ユニオン', 'union casket': 'カンパニエ・ユニオン', 'campaign union coffer': 'カンパニエ・ユニオン', 'campaign battle union': 'カンパニエ・ユニオン', 'colonization reives': 'コロナイズ・レイヴ',
    'coffers': '宝箱', 'coffer/chest': '宝箱', 'dropped': 'ドロップ', 'quests/missions': 'クエスト・ミッション', 'appraised from': '鑑定', 'possible appraisal results': '鑑定で出る物', 'dropped from bcnms': '印章BF（BCNM）', 'htbf': '上位ミッションバトルフィールド', 'high-tier mission battlefields': '上位ミッションバトルフィールド', 'merit points': 'メリットポイント', 'alter egos': 'フェイス',
    'crafted': '合成', 'harvested from': '収穫', 'union spoils': 'カンパニエ・ユニオン', ':high-tier mission battlefields': '上位ミッションバトルフィールド', 'blue treasure casket': '宝箱（トレジャーキャスケット・青）', 'blue treasure caskets': '宝箱（トレジャーキャスケット・青）', "fishing guild's comment": '釣りギルドの人の話', 'adventurer campaign': 'キャンペーン', 'adventurer campaigns': 'キャンペーン', 'curio vendor moogles': 'よろず屋モーグリ', 'coalition merchant': 'ワークスのお店',
    'crafting guild membership': '合成ギルドに入る', 'guild membership': '合成ギルドに入る', 'vagary key item redemption': 'ベガリーのだいじなものと交換', 'exchange npcs': '交換してくれる人', 'chocobo walk': 'チョコボの散歩',
    'strange apparatus': '謎の装置', 'strange apparatuses': '謎の装置' /* 用語辞典 3216 */, 'walk of echoes battlefields': 'ウォークオブエコーズ', 'item': 'アイテム', 'items': 'アイテム', 'union': 'カンパニエ・ユニオン', "vana'bout": 'ヴァナ・バウト', 'garden furrow': 'モグガーデンの畑', "peacekeeper's coalition": 'ピースキーパー・ワークス', 'deeds of heroism': 'ディード', 'appraisal': '鑑定', 'quiver': '矢筒・箙', 'happy new year': '新年のイベント',
    'also found in': 'ほかの入手先', 'login campaigns': 'ログインキャンペーン', 'reive': 'レイヴ', 'character creation': 'キャラクター作成時', 'treasure chest': '宝箱', 'chests/coffers': '宝箱', 'zeni notorious monsters': '花鳥風月',
    // 12/4 10:5x 見出しに英語で残っていた物（言い方はサイトの他の表と同じ：宝箱・お店・レリック装束＋1・AF＋1・ユニティ・ウォンテッドなど。種類の説明だけの物は日本語の言い方に）
    'chest/coffer': '宝箱', 'brown treasure casket': '宝箱（トレジャーキャスケット・茶）', 'chocobo racing': 'チョコボレース', 'special event merchants': 'イベントのお店', 'purchase': 'お店',
    // 英語のまま残っていた見出しのうち、サイトのほかの所に決まった言い方がある物（2026-12-27）
    "hkcnm": '印章BF（魔王印章）', "isnm": '皇国軍戦績BF（ISNM）', "annm": '連合軍戦績NM（ANNM）', "scnm": '過去の獣人拠点の討伐戦（SCNM）', "znm": '花鳥風月', "field of valor: elite training": '特殊訓練（フィールド・オブ・ヴァラー）', "fields of valor: elite training": '特殊訓練（フィールド・オブ・ヴァラー）', "domain points": 'ドメインポイントの交換', "datamining": 'データ解析', "obtained from enm": 'ENM', "battlefield (meeble burrows)": 'ミーブルバローズ', "allied notes exchange": '連合軍戦績の交換', "soultrappers": 'パンクラティオン', "pankration": 'パンクラティオン', "maze voucher 05": 'メイズバウチャー05', "temple of uggalepih": 'ウガレピ寺院', "attohwa chasm": 'アットワ地溝', "pirate's chart quest": 'クエスト：海賊の海図', "brigand's chart quest": 'クエスト：山師の海図', "beastmen treasures quest": '獣人財宝', "other sources": 'ほかの入手先',
    "oboro's relic weapon reforging service": 'オボロに頼むレリック武器の強化', "oboro's empyrean weapon reforging service": 'オボロに頼むエンピリアン武器の強化', "oboro's empyrean reforging service": 'オボロに頼むエンピリアン武器の強化', "oboro's aeonic weapon reforging service": 'オボロに頼むイオニックウェポンの強化', "walk of echoes weapon skill trials": 'ウォークオブエコーズのウェポンスキルの試練',    'relic weapon upgrade': 'レリックの強化', 'relic armor +1': 'レリック装束＋1', 'artifact armor +1': 'AF＋1', 'relic armor upgrades': 'レリック装束の強化', 'unity wanted notorious monsters': 'ユニティ・ウォンテッド',
    'assault (nyzul isle uncharted area survey)': 'ナイズル島（未踏査区域）', 'furniture quest': '家具のクエスト', 'anniversary event': '周年イベント', 'item code': 'アイテムコード', 'day 1': '1日目', 'day 2': '2日目',
    'colonization/lair reive': 'コロナイズ・レイヴ／レイア・レイヴ', 'voidwalker notorious monsters': 'ヴォイドウォーカー', 'pictologica event': 'ピクトロジカのイベント', "valentione's day": 'ヴァレンティオン・デー',
    // 12/4 11:2x 用語辞典で確かめた（採掘＝29282・伐採＝28557・収穫＝28561・潮干狩り＝3357・ビシージ＝24797・スカーム＝31667・インカージョン＝31752・アンバスケード＝35476・クルオ＝20274・シニスターレイン＝34043・バリスタ＝9944・サルベージ＝6979・カンパニエops＝13969・デュナミス～ダイバージェンス～＝36771）。
    // 日本語名に自信の無い物（Despoiled From・Escutcheons・Dominion Ops・Hot and Cold Game・Excavating・High-Tier Mission Battlefield など）は残す
    'mining': '採掘', 'logging': '伐採', 'harvesting': '収穫', 'clamming': '潮干狩り', 'besieged': 'ビシージ', 'incursion': 'インカージョン', 'cruor points': 'クルオ', 'sinister reign': 'シニスターレイン', 'ballista': 'バリスタ',
    'skirmish armor upgrades': 'スカーム（防具の強化）', 'skirmish weapon upgrades': 'スカーム（武器の強化）', 'ambuscade equipment upgrades': 'アンバスケード装備の強化', 'salvage upgrade': 'サルベージ装備の強化', 'salvage ii upgrade': 'サルベージII装備の強化',
    'campaign ops': 'カンパニエops', 'campaign unions': 'カンパニエ・ユニオン', 'dynamis-divergence': 'デュナミス～ダイバージェンス～', 'treasure caskets': '宝箱（トレジャーキャスケット）', 'relic armor upgrade': 'レリック装束の強化',
    'trial of the magian': 'メイジャンの試練',
    // 12/26 21時台 見出しに英語で残っていた物の続き
    'purchased': 'お店', 'events': 'イベント', 'coffer': '宝箱', 'jobs': 'ジョブ', 'mini-game': 'ミニゲーム', 'mog house': 'モグハウス', "let's go! vana'diel day!": 'いこう！ヴァナ・ディールの日', 'high tier mission battlefields': '上位ミッションバトルフィールド', 'the voracious resurgence': 'ミッション「蝕世のエンブリオ」', 'obtained from ksnm': 'KSNM', 'toolbag creation': '忍具の詰め合わせを作る', 'reforged empyrean armor upgrade': 'エンピリアン装束の打ち直し', 'reforged artifact armor quest': 'AFの打ち直し', 'salvage armor upgrades': 'サルベージ装備の強化', 'lv. 99 limbus rewards': 'リンバス（レベル99）の報酬', 'ancient currency exchange': '旧貨幣との交換', 'seal exchange': '印章との交換', 'unity concord rewards': 'ユニティの報酬', 'item recovery service': 'アイテムの復旧サービス', 'escha areas': 'エスカのエリア',
     'registering your chocobo to chocobo whistle': 'チョコボを笛に登録する', 'recharging': '回数を戻す', 'reward for completing the final toau mission': 'アトルガンの最後のミッションの報酬', 'trade a mog pell (green) to the festive moogle in': 'モグチケット【緑】をフェスティブモーグリに渡す（次の場所）', 'legion rewards': '軍団戦績', 'about the geomantic reservoir': 'Geomantic Reservoir の場所', 'exchanged by': '交換してくれる人', 'prime weapons': 'プライムウェポン', 'day of the shadow lord': 'やみおーの日', "strange happenings in vana'diel": 'ヴァナ・ディールの異変を調査せよ', 'macrocosmic orb campaign': 'コスミックオーブキャンペーン', 'data mining': 'データ解析', 'unity wanted notorious monster': 'ユニティ・ウォンテッド', 'sold by': 'お店', 'guild vendor': 'ギルドのお店', 'guild points': 'ギルドポイント', 'seasonal events': '季節のイベント', 'event': 'イベント', 'mini-quest': 'ミニクエスト',
    // 12/4 11:5x 用語辞典で確かめた（ドミニオン札＝22253・抵抗軍戦績＝21479・クーポン＝30153・フェローポイント＝15357・モグタブレット＝17442・真界＝26546・忍だすき＝8222・胴乱＝20252ほか・エスカッション＝35992・宝探し＝9173）。Dominion Tactician はNPC名で日本語版でも英語表記なのでそのまま
    'dominion notes': 'ドミニオン札', 'resistance credits': '抵抗軍戦績', 'mog kupon': 'クーポン', 'fellow points': 'フェローポイント', 'mog-tablets': 'モグタブレット', 'mog tablets': 'モグタブレット',
    'provenance': '真界', 'toolbag': '忍だすき', 'bullet pouch': '胴乱', 'escutcheons': 'エスカッション', 'escutcheon': 'エスカッション', 'hot and cold game': '宝探し', 'chocobo hot and cold game': '宝探し',
    // 12/4 22:5x 用語辞典で確かめた（マッマーズ・ワークス＝27997・チョコボサーキット＝10952・カンパニエバトル＝13928・抵抗軍の工作任務＝21479 の本文）。
    // 「Resistance OPs」の見出しは中身がドミニオンオプスの時もある（元のウィキの書き方の揺れ）ので、両方を含む言い方に。Linkshell Distributors・Treasure Coffer は種類の説明なのでサイトの言い方に
    // まだ残す：Item Recovery Service・Adventurer Campaign（用語辞典で引けていない）。Legion Points・Inventors' Coalition は 12/6 に LINK_JA へ
    "mummers' coalition": 'マッマーズ・ワークス', "mummer's coalition": 'マッマーズ・ワークス', "adoulin mummers' coalition": 'マッマーズ・ワークス', 'chocobo circuit': 'チョコボサーキット', 'campaign battle': 'カンパニエバトル',
    'resistance ops': 'アビセアの任務（工作任務・ドミニオンオプス）', 'linkshell distributors': 'リンクシェルのお店', 'linkshell distributor': 'リンクシェルのお店', 'treasure coffer': '宝箱', 'treasure coffers': '宝箱' };
  // 入手方法ではない節（名前の由来・神話や歴史の豆知識・動画・ほかのページへの案内）と文は出さない（12/23まで英語の読み物のまま出ていた）
  const NOT_OBTAIN = /^(?:Background(?: Info)?|(?:Historical|Historic|Factual) Background|Derivations?|History|Video|See Also|Name|What is Manji\?)$/i;
  const NOT_LINE = /^(?:=+[^=]+=+$|Tabi \(足袋\) are|Ochimusha and Ochiudo|Ochi- more to|The Heishi Shorinken \(|What fascinates me|'*The sections that follow need|Details about the cap and distribution can|Crysta donation page can|A working link: |A habit is a distinctive|Shield Design Contest \[http|This letter was written by the - still|I would like to see a list|"Moogle : |"I have something to tell|"Think of it as a holiday|"Some years ago there existed|Though many oceanic species dwelled|I myself traveled to Derfland|But the claws of war plunged|Were I to recite my failures|Moogle Pie was at one time|"Ah, many a traveler has|An otherwise nondescript weaver|A blade of the purest silver|The young lad fainted from|The more superstitious of the common|Fie, I say\.|But for such a piscine|Serpents are said to guard|These keepers of the gates|Those selfsame keepers claim|"Even the most budding of|The twinkling light in their|Yet even such mystical legends|Errant troubadours spin tales|Perhaps they are naught more|Deep within lightless ruins|<!-- Old how to obtain|Note:\*\* With a scroll of Cure V|This new body piece adds|It appears that not just any VCS|Information Gathered from Testimonials|.*TO FLAG (?:ARK|DIVINE)|Each of the Item-slot items dropped)/;
  // 催しの枠（{{Special Event|名前|year = 2005|year 2 = 2006…}}）は何行にもまたがり、丸ごと読み飛ばされて見出しだけが残っていた（12/24まで・61か所）→ 1行にまとめて「エッグハント（2005〜2018年）」
  // 名前：冒険者さんありがとうキャンペーンは src/ki_quest_ja.json と同じ。モグボナンザ・サンシャインシーカーは LINK_JA と同じ
  const SEVT = { 'adventurer appreciation campaign': '冒険者さんありがとうキャンペーン', 'adventurer gratitude campaign': '冒険者さん大感謝キャンペーン', 'mog bonanza': 'モグボナンザ', 'sunshine seeker': 'サンシャインシーカー', 'sunshine seekers': 'サンシャインシーカー' };
  const sevText = body => {
    const ps = body.split('|').map(x => x.trim()).filter(Boolean); const nm = ps[0] || '';
    const ys = [...new Set(ps.slice(1).map(p => /^year\s*\d*\s*=\s*(\d{4})$/i.exec(p)).filter(Boolean).map(m => +m[1]))].sort((a, b) => a - b);
    const run = ys.length > 1 && ys[ys.length - 1] - ys[0] === ys.length - 1;
    const y = !ys.length ? '' : ys.length === 1 ? `（${ys[0]}年）` : run ? `（${ys[0]}〜${ys[ys.length - 1]}年）` : `（${ys.join('・')}年）`;
    return (EVT[low(nm)] || SEVT[low(nm)] || nm) + y;
  };
  const sevJoin = ls => {
    if (!ls.some(l => /\{\{\s*Special Event/i.test(l))) return ls;
    const out = [];
    for (let i = 0; i < ls.length; i++) {
      let l = ls[i];
      if (/\{\{\s*Special Event/i.test(l)) {
        let d = (l.match(/\{\{/g) || []).length - (l.match(/\}\}/g) || []).length;
        while (d > 0 && i + 1 < ls.length) { const n = ls[++i]; l += ' ' + n; d += (n.match(/\{\{/g) || []).length - (n.match(/\}\}/g) || []).length; }
        l = l.replace(/\{\{\s*Special Event\s*\|([^{}]*)\}\}/gi, (m, b) => sevText(b))
          .replace(/\s*-\s*Available for free from the \[\[Treasure Coffer \(Anniversary\)\]\] by the event Moogle\.?\s*$/i, '：イベントのモーグリのそばの宝箱から無料でもらえる')
          .replace(/\s*\(Rank (\d)\)\s*$/i, '（$1等）');
      }
      out.push(l);
    }
    return out;
  };
  // 仕上げに残る決まった形（2026-12-27）：試練の番号・TPボーナス・住所の記号のままの「'」・パンクラティオンの通貨（用語辞典 13115）
  const WTRIAL = { 'Hand-to-Hand': '格闘', Dagger: '短剣', Sword: '片手剣', 'Great Sword': '両手剣', Axe: '片手斧', 'Great Axe': '両手斧', Scythe: '両手鎌', Polearm: '両手槍', Katana: '片手刀', 'Great Katana': '両手刀', Club: '片手棍', Staff: '両手棍', Archery: '弓術', Marksmanship: '射撃', Instrument: '楽器', Feet: '両足' }; // メイジャンの試練の種類（2026-12-27）
  const tidy = h => typeof h === 'string' ? h.replace(/ ?\b[Tt]rials? (\d{1,5})(?!\d)/g, 'メイジャンの試練$1').replace(/\bZeni Notorius Monsters/g, '花鳥風月').replace(/\bZeni(?![a-z])|ゼニー/g, 'ゼニ').replace(/(くわしくは|詳しくは)ZNM/g, '$1花鳥風月').replace(/だいじなものAmber Seal/g, 'だいじなもの「山吹の割符」').replace(/Walk of Echoes Weapon Skill Trials/g, 'ウォークオブエコーズのウェポンスキルの試練').replace(/\b(Hand-to-Hand|Great Sword|Great Axe|Great Katana|Dagger|Sword|Axe|Scythe|Polearm|Katana|Club|Staff|Archery|Marksmanship|Instrument|Feet) Trials\b/g, (m, k) => WTRIAL[k] + 'の試練').replace(/\b([A-Z][A-Za-z']+(?: [A-Z][A-Za-z']+)?) \((119-\d)\)/g, (m, n, l) => { const it = items.get(itemBy.get(low(n))); return it && it.ja ? it.ja + '（' + l + '）' : m; }).replace(/(?:"|&quot;)TP Bonus(?:"|&quot;) ?\+/g, 'TPボーナス+').replace(/TP Bonus: \+ ?/g, 'TPボーナス+').replace(/%27(?=s )/g, '&#39;').replace(/\bjetton(?=×)/g, 'ジェトン').replace('（Lv135〜125）', '（Lv125・135）') : h;
  // 「次の系統の敵が落とす」の並び（クリスタル8品）は、英語の複数形の系統名を、系統のページ（mob/◯◯.html）の日本語名とリンクに（2026-12-30）。
  // 単数形にしてページのファイル名に合わせ、合わない物だけ src/fam_en.json で引く。どちらにも無い物は英語のまま
  const FAM_HD = /^[*#:\s]*Dropped by (?:these|the following monster) families:\s*$/i, FAM_EN = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'fam_en.json'), 'utf8'));
  let _fk = null; const famPages = () => { if (!_fk) { const J = f => { const p = path.join(DATA, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}; }; _fk = famKeys(J('lsb.json'), J('mobs.json')); } return _fk; };
  const famOf = en => { const k = low(en).replace(/[ -]+/g, '_'), x = FAM_EN[en.trim()], f = x ? x.fam : [k, k.replace(/s$/, ''), k.replace(/es$/, ''), k.replace(/ies$/, 'y')].find(y => famPages().has(y)); return f && famPages().has(f) ? { f, ja: x && x.ja } : null; };
  // h＝訳した1行。名前の所だけを替え、後ろの条件（「of Swords」だけ など）は残す
  const famRow = (h, cat, show) => { const r = famOf(cat); if (!r) return h; const n = esc(show.replace(/\s*\([^()]*\)\s*$/, '')); if (!h.startsWith(n)) return h;
    const a = `<a href="${BASE}mob/${r.f}.html">${esc(famJa(r.f))}</a>`; return (r.ja ? `${esc(r.ja)}（${a}の系統）` : a) + h.slice(n.length).replace(/^\s*\(armored\)/, FAM_EN['(armored)']); };
  // 遊び方の説明がある入手先は、見出しか先頭の名前から説明へ（2027-01-01）
  const guideLink = h => h.replace(/<(h4|li)>A\.M\.A\.N\. トローブ/g, `<$1><a href="${BASE}contents.html#trove">A.M.A.N. トローブ</a>`).replace('<h4>ハントの登録（Hunt Registry）</h4>', `<h4><a href="${BASE}synergy.html#hunt">ハントの登録（Hunt Registry）</a></h4>`);
  // トローブの戦利品から外れた品（公式の2025年11月のバージョンアップ情報。forum.square-enix.com/ffxi/threads/63503）。ウィキの欄には残っている（2027-01-01）
  const TROVE_OUT = new Set([6541, 6543, 6545, 6547, 6549, 6551, 6553, 6555, 6557, 6559, 6561, 6563]); // 袋【鋭い・細い・薄い・丸い × 白・緑・黒石+1】
  const troveOut = (id, h) => TROVE_OUT.has(+id) ? h.replace(/(<li>(?:<a [^>]*>)?A\.M\.A\.N\. トローブ(?:<\/a>)?)([^<]*)/, '$1$2（2025年11月に戦利品から外れた）') : h;
  // 催しの品の交換（Curator Moogle）の「第14回」だけでは、いつの事か分からないので年月を足す（2027-01-02）。元は公式トピックス：第4回 22778・第12回 40374・第13回 40409・第14回 40446・第15回 40481。ほかの回は、ウィキの各品の欄にある期間
  const CUR_YM = { 1: '2025年6〜7月', 2: '2025年8〜9月', 3: '2025年9〜10月', 4: '2025年10〜11月', 5: '2025年11〜12月', 6: '2025年12月〜2026年1月', 7: '2026年2〜3月', 8: '2026年3〜4月', 9: '2026年3〜4月', 10: '2026年6〜7月', 11: '2026年7〜8月', 12: '2026年8〜9月', 13: '2026年9〜10月', 14: '2026年10〜11月', 15: '2026年11〜12月' };
  // バルクルム・クフィムの弱体アイテム6品は、ウィキでは第3回だが、公式（22778）では第4回から（第3回はブブリムの品）
  const CUR_4 = new Set([5895, 5896, 5897, 5903, 5904, 5905]);
  const curRound = (id, h) => h.replace(/(<h4>催しの品の交換（Curator Moogle）<\/h4><ul[^>]*>)([\s\S]*?)(<\/ul>)/, (m, a, b, c) => a + b.replace(/第\d+回(?:(?:, and |, | and )第\d+回)+/g, x => x.replace(/, and |, | and /g, '・')).replace(/第(\d+)回(?!：?（\d)/g, (x, n) => { const k = CUR_4.has(+id) && n === '3' ? 4 : +n; return CUR_YM[k] ? `第${k}回（${CUR_YM[k]}）` : x; }) + c);
  const html = (id, hasOwn) => { qLinkOn = true; try { const h = tidy(html0(id, hasOwn)); return typeof h === 'string' ? curRound(id, troveOut(id, guideLink(acqLeft(id, h)))) : h; } finally { qLinkOn = false; } }; // クエストへのリンクは品のページだけ
  const html0 = (id, hasOwn) => {
    const secs = data[id]; if (!secs) return ''; const rf = pieces(items).get(+id);
    const body = secs.map(([hd, ls]) => {
      if (NOT_OBTAIN.test(hd.trim())) return ''; if (rf && /^Updated/i.test(hd.trim())) return ''; // 「2017年12月から預けられるようになった」だけの欄（5品）
      if (isRfSec(rf, hd, ls)) return ''; if (/Prime Weapon Tempering/.test(hd)) return ''; /* どの段階も第2段階の素材になっている。段階ごとの表は src/sortieuse.mjs */ // AF・レリックの打ち直しは src/reforge.mjs の表を出す
      // エミネンス・レコードの報酬は、日本語の目標名つきで別に出す（src/roelist.mjs・2026-12-25）。英語の目標名の行は外し、エミネンスとの交換だけ残す
      if (ROE_IDS.has(+id) && /Records.of.Eminence/i.test(hd)) { ls = ls.filter(l => /^\W*\{\{Sparks of Eminence\|/.test(l)); if (!ls.length) return ''; }
      // ウィキの表：{| |} ! の行は外し、|- で行を区切り、| の行のセルを「・」でつなぐ
      const rows = []; let cur = [];
      const flush = () => { if (cur.length) rows.push(cur.join(' ・ ')); cur = []; };
      let hs = []; // 表の見出し。「Max#」の欄の数字は、そのままだと何の数か分からないので言葉を付ける（2026-12-27）
      let depth = 0; // 何行にもまたがる {{ … }} は読み飛ばす
      let com = false; // ウィキのコメント（<!-- … -->）は出さない。何行にもまたがる物も（12/24・8197）
      for (let l of sevJoin(ls)) {
        if (com) { if (!/-->/.test(l)) continue; com = false; l = l.replace(/^[\s\S]*?-->/, ''); }
        l = l.replace(/<!--[\s\S]*?-->/g, '');
        if (/<!--/.test(l)) { com = true; l = l.replace(/<!--[\s\S]*$/, ''); }
        if (!l.trim()) continue;
        if (/^(?:(?:class|style|valign|align|width|colspan|rowspan|bgcolor)="[^"]*"\s*)+$/i.test(l.trim())) { flush(); continue; } // 表の行の飾りだけの行が文字のまま出ていた（12/24・4097・18428）
        const open = (l.match(/\{\{/g) || []).length, close = (l.match(/\}\}/g) || []).length;
        if (depth > 0) { depth += open - close; continue; }
        if (open > close) { depth = open - close; continue; }
        l = l.replace(/^[*#:]+\s*(?=\{\||\||!)/, '');
        if (/^\{\||^\|\}|^!/.test(l)) { if (/^\|\}/.test(l)) flush(); if (/^!/.test(l)) hs.push(...l.slice(1).split('!!').map(x => x.split('|').pop().trim())); else hs = []; continue; }
        if (/^\|-/.test(l)) { flush(); continue; }
        if (/^<\/?(includeonly|noinclude|onlyinclude)>\s*$|<section (begin|end)=/i.test(l)) continue; // ウィキの部品が文字のまま出ていた（12/3まで）
        if (/^\s*\[\[[a-z]{2}(-[a-z]+)?:[^\]]*\]\]\s*$/i.test(l)) continue; // ほかの言語のウィキへのリンク（[[de:Spannfeder]]）が「de:Spannfeder」と出ていた（12/3まで）
        if (/^\|/.test(l)) {
          for (const c of l.slice(1).split('||')) { const parts = c.split('|'); const v = parts.length > 1 && /=/.test(parts[0]) && !/\[\[|\{\{/.test(parts[0]) ? parts.slice(1).join('|') : c; if (v.trim()) cur.push(/^max\s*#?$/i.test(hs[cur.length] || '') && /^\d+$/.test(v.trim()) ? '一度に最大' + v.trim() + '個' : v.trim()); }
          continue;
        }
        if (NOT_LINE.test(l.replace(/^[*#:]+\s*/, ''))) continue;
        flush(); rows.push(l);
      }
      flush();
      const bfCond = h => (/\d+[ -]?min(ute)?s?\b/i.test(h) && /\b(members?|players?|people|level|uncapped|restriction)\b/i.test(h) && h.length < 400) ? h
        .replace(/\bno level (?:cap|limit|restriction)s?\b|\bno restrictions?\b|\buncapped\b|\b(?:level any|any level)\b/gi, 'レベル制限なし')
        .replace(/\blevel (\d+)(?: cap)?\b/gi, 'レベル制限$1')
        .replace(/(\d+(?:\s*-\s*\d+)?)[ -]?(?:member party|members?|player limit|players?|people)\b/gi, '$1人')
        .replace(/(\d+)[ -]?min(?:ute)?s?(?: time)?(?: limit| timer)?\b/gi, '$1分') : h;
      // テンポラリアイテムの印（{{temp}}）は、訳を当てると消えて普通の品がもらえるように読めた → 文の終わりに出す（2026-12-26）
      const ja = raw => { const r = ja0(raw); return r && /\{\{\s*temp\s*(?:\||\}\})/i.test(raw) && !/テンポラリ|temporary/i.test(r) && r.replace(/<[^>]*>/g, '').trim() ? r.replace(/。?\s*$/, '') + '（テンポラリアイテム）' : r; };
      const ja0 = raw => {
        if (/^\s*\{\{(?:Fire|Wind|Light|Dark)\|●\}\}\s*=/.test(raw)) return ''; // チョコボ掘りの印の説明（●＝Burrow）。印の所に条件をそのまま出すので要らない
        // 末尾に注記の記法（{{…}}）が付くと訳の表に引けなかった（12/3まで）→ 末尾の {T最後} を外して引き直す
        let [t, p] = toTpl(raw); let j = TR[t];
        // 先頭の注記（{{Temp|nc}}）も同じ。外した分だけ {T} の番号を詰める
        if (!j && p.T.length) {
          const nT = p.T.length, endT = '{T' + nT + '}';
          for (const [lead, trail] of [[0, 1], [1, 0], [1, 1]]) {
            if (lead && !t.startsWith('{T1}')) continue; if (trail && !t.endsWith(endT)) continue; if (lead && trail && nT < 2) continue;
            if ((lead && line(p.T[0])) || (trail && line(p.T[nT - 1]))) continue; // 表に何か出る記法（{{KeyItem}}＝だいじなもの など）は外さない
            let u = t; if (trail) u = u.slice(0, -endT.length).trimEnd(); if (lead) u = u.slice(4).trimStart().replace(/\{T(\d+)\}/g, (m, n) => '{T' + (n - 1) + '}');
            if (TR[u]) { t = u; j = TR[u]; if (lead) p = { ...p, T: p.T.slice(1) }; break; }
          }
        }
        // 材料を並べただけの行（[[A]] x3, [[B]] x2, and [[C]]）は「A×3・B×2・C」に（12/23。型が並びごとに違うので、訳の表でなくここで）
        if (!j && /^\{N1\}(?: x ?\{D\d+\})?(?:,? (?:and )?\{N\d+\}(?: x ?\{D\d+\})?)+\.?$/.test(t) && /\band\b| x ?\{D/.test(t)) j = t.match(/\{[ND]\d+\}/g).map((x, i) => x[1] === 'D' ? '×' + x : (i ? '・' : '') + x).join('');
        // 表の1行は、欄ごとに訳を引く（行まるごとの型は店や場所の並びごとに違うため。訳のある欄がある時だけ。2026-12-26）
        if (!j && raw.includes(' ・ ')) { const cs = raw.split(' ・ '); if (cs.some(c => TR[toTpl(c)[0]])) return cs.map(ja).join(' ・ '); }
        if (/[a-z]{3}/i.test(t.replace(/\{[NTD]\d+\}/g, ''))) { trAll++; if (j) trHit++; }
        if (!j) return bfCond(line(raw)); // 訳の無い行でも、バトルフィールドの条件（レベル制限・人数・時間）だけは日本語に（12/24。サイトのほかの所と同じ「レベル制限なし・6人・30分」の言い方）
        return esc(j).replace(/\{([NTJD])(\d+)\}/g, (m, k, n, at, all) => { const v = p[k][Number(n) - 1]; if (v == null) return ''; if (/^\{\{\s*Augment\b/i.test(v) && /^\s*\{T/.test(all.slice(at + m.length))) return ''; return k === 'D' ? esc(v.replace(/[,.]$/, '')) : k === 'J' ? esc(JOB_JA[JOB_EN.indexOf(v)] || v) : /^\{\{\s*(Information Needed|Price\|?)\s*\}\}$/i.test(v) ? '？' : /^\{\{\s*PAGENAME\s*\}\}$/.test(v) ? esc((items.get(+id) || {}).ja || '') : /^\{\{\s*Rare\b/i.test(v) ? 'Rare' : /^\{\{\s*Exclusive\b/i.test(v) ? 'Ex' : /^\{\{stat\|/i.test(v) ? line(v) + ' ' : line(v); }).replace(/ +(：|$)/g, '$1'); // 能力（{{stat|…}}）が続く所は空白で区切る // 値段の空欄（{{Information Needed}}・{{Price|}}）は「？」で出す（12/3まで「値段：ギル」と数字が抜けていた）
      };
      // 区切りだけの行（ウィキの横線「----」が「---」、中身の消えた表の行が「 ・  ・ 」）は出さない（12/3まで262ページに出ていた）
      const wkLi = x => `<li>${wkFix(late(wkClean(x)))}</li>`, wkList = l => `<ul class="acq wk">${l.join('')}</ul>`;
      let fam = false; // 系統の並びの中か
      const items_ = rows.map(l => { const h = ja(l.replace(/^[*#:;]+\s*/, '')); if (FAM_HD.test(l)) { fam = true; return h; } const m = fam && /^[*#:\s]*\[\[:category:([^\]|]+)(?:\|([^\]]*))?\]\]/i.exec(l); if (!m) { fam = false; return h; } return famRow(h, m[1], m[2] || m[1]); }).filter(x => x && x.replace(/<[^>]*>/g, '').replace(/[\s・\-–—:：|]/g, '')).map(x => /Monster Rearing#Collect Items/i.test(hd) ? MOGMON.get(low(x.replace(/<[^>]*>/g, ''))) || x : x);
      if (!items_.length && !hd) return '';
      if (hd === 'Fishing' && !items_.length) return '';
      const rest = items_.slice(30).map(wkLi).filter(x => !x.includes('敵の名前の記載なし')); // 続きでは、名前の無い行は出さない
      return `${hd ? `<h4>${late(esc(head(hd)))}</h4>` : ''}${items_.length ? wkList(items_.slice(0, 30).map(wkLi)) + (rest.length ? `<details><summary>ほか${rest.length}件</summary>${wkList(rest)}</details>` : '') : ''}`; // 31件目からが断りなく消えていた（66品・2026-12-31）
    }).join('');
    if (!body) return '';
    const note = `${SPLIT[id] ? `<p class="note">${SPLIT[id]}</p>` : ''}<p class="note">出典：<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>（<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>・日本語に訳して使用。この欄も同じ条件で使えます）${ambFixed.has(+id) ? '。必要なポイントは、2025年3月の公式のバージョンアップ情報の数に直しています' : ''}</p>`;
    return hasOwn ? `<details class="wkobt"><summary>ほかの入手方法（外のウィキから）</summary>${body.replace(/\*May only be purchased after examining the Ergon Locus at the location listed\./, '＊値段の横の場所にある「エルゴン・ローカス」を調べた後に買えます。')}${note}</details>` : `<h3>入手方法（外のウィキから）</h3>${body.replace(/\*May only be purchased after examining the Ergon Locus at the location listed\./, '＊値段の横の場所にある「エルゴン・ローカス」を調べた後に買えます。')}${note}`;
  };
  // 打ち直し品の見出しは、元が「Quest」だけの物が多い。一覧の一言が「クエスト」だけになり何の事か分からないので、中の1行目（Reforged ◯◯ Armor +N）が品の名前の +N と同じ時は、その名前に替える。
  // AF・レリックの+2・+3は番号で分かる（src/reforge.mjs）ので、見出しが割れていても（1日目・2日目、デュナミス-ダイバージェンスなど）同じ言い方にそろえる（2026-12-27）
  // 見出しが「Quest」だけの打ち直し・強化の品も、同じ種類のほかの品の見出しと同じ言い方にする（2026-12-27）
  const rfHd2 = (id, ls) => { const l0 = String((ls || [])[0] || ''), en = (items.get(+id) || {}).en || '', n = +(/\+(\d)$/.exec(en) || [])[1] || 0, all = (ls || []).join('\n');
    const r = /^[:*'\s]*\[\[:?(?:Category:)?Reforged (?:(?:Artifact|Relic|Empyrean) )?Armor\b[^\]]*\]\]/.exec(l0), k = r && /Reforged (Artifact|Relic|Empyrean) Armor/.exec(r[0]);
    if (k) return `[[Reforged ${k[1]} Armor${n ? ' +' + n : ''}]]`;
    if (/\[\[Monisette\]\]/.test(all) && afRf.has(+id)) return `[[Reforged Artifact Armor${n ? ' +' + n : ''}]]`;
    if (n === 1 && /\[\[Sagheera\]\]/.test(all) && /^(?:[:*\s]*\[\[Artifact Armor \+1\]\]|[:*\s]*(?:Obtained by trading|Trade) the following items )/.test(l0)) return / -1\]\]/.test(all) ? '[[Relic Armor +1]]' : '[[Artifact Armor +1]]'; // レリックの方だけ、材料に「-1」の品が要る
    if (/^[:*\s]*\[\[(?::category:)?Trial of the Magians\b/i.test(l0) || /\[\[Great Axe Trials\]\]/.test(l0)) return '[[Trial of the Magians]]';
    if (/^[:*\s]*\[\[:Category:Relic Weapons\b/.test(l0)) return '[[:Category:Relic Weapons|Relic Weapon Upgrade]]';
    if (/\[\[Escutcheons\]\]/.test(l0)) return '[[Escutcheons]]';
    return ''; };
  // AF（リフォージ）の番号：＋2の表（src/reforge.mjs）がたどる「＋1」と、そのすぐ前に同じ順で並ぶ元の品
  const afRf = new Set(); for (const p of pieces(items).values()) if (p.kind === 'af' && p.st === 2 && p.base) { afRf.add(p.base); const j = Number(items.get(p.base).jobs), s = Number(items.get(p.base).slots); for (let i = p.base - 1; i > p.base - 24; i--) { const x = items.get(i); if (x && Number(x.jobs) === j && Number(x.slots) === s && !/\+\d$/.test(x.en || '')) afRf.add(i); } }
  const rfHd = (id, h, ls) => { if (!/^\W*Quests?\W*$/i.test(h || '')) return h; const h2 = rfHd2(id, ls); if (h2) return h2; const m = /^[:*'\s]*\[\[:?(?:Category:)?(Reforged (?:Artifact|Relic|Empyrean) Armor \+(\d))\b/.exec((ls || [])[0] || ''), n = /\+(\d)$/.exec((items.get(+id) || {}).en || ''); return m && n && m[2] === n[1] ? `[[${m[1]}]]` : h; };
  const kinds = id => { const pc = data[id] && pieces(items).get(+id); if (pc) return [pc.kind === 'af' ? `AF＋${pc.st}（リフォージ）` : `レリック装束＋${pc.st}`]; const secs = data[id] && data[id].map(([h, ls]) => [rfHd(id, h, ls)]); return secs ? [...new Set(secs.map(([h]) => h && !NOT_OBTAIN.test(h.trim()) && !/^Updated/i.test(h.trim()) && head(h)).filter(Boolean).map(k => k.replace(/^Alter Ego Extravaganzas?$/, 'フェイスゲットキャンペーン（2025年2月が最後）')))] : []; };
  // だいじなものの一覧の一言（2026-12-23）。型の訳（src/ki_obtain_ja.json）がある文は日本語で、無い文は出てくる名前だけを「関連：」で並べる（英語の文は出さない）
  // nameJa：クエスト・ミッションの英語名 → 日本語名（無ければ ''）
  const kiTrF = path.join(ROOT, 'src', 'ki_obtain_ja.json');
  const KTR = fs.existsSync(kiTrF) ? JSON.parse(fs.readFileSync(kiTrF, 'utf8')) : {};
  const kiLine = (raw, nameJa) => {
    const [t, p] = toTpl(raw);
    const nm = v => { const m = /^\[\[([^\]|#]+)/.exec(v); const j = m && nameJa ? nameJa(m[1].trim()) : ''; return j ? '「' + esc(j) + '」' : line(v); };
    const j = KTR['=' + raw] || KTR[t]; // 「=」で始まる鍵は、元の文がまるごと同じ時だけ使う訳（名前1つだけの行など、型にすると別の物にも当たる文・2026-12-27）
    if (j) return esc(j).replace(/\{([NDJ])(\d+)\}/g, (m, k, n) => { const v = p[k][Number(n) - 1]; return v == null ? '' : k === 'D' ? esc(v.replace(/[,.]$/, '')) : k === 'J' ? esc(JOB_JA[JOB_EN.indexOf(v)] || v) : nm(v); });
    // 名前だけ並べる時は、絵のファイル・分類・一般の語（Key Item・Party・Alliance など）へのリンクを外す
    const junk = v => /^\[\[\s*:?\s*(file|image|category)\s*:/i.test(v) || /^\[\[\s*(key items?|temporary key items?|permanent key items?|party|alliance|weakness|notorious monsters?|nm|gil|quests?|missions?)\s*(\||\]\])/i.test(v);
    const ns = [...new Set(p.N.filter(v => !junk(v)).map(nm).filter(Boolean))].slice(0, 4);
    const nk = ns.filter(n => !/^Talk:|^Discussion page$/.test(n)); // 外のウィキの話し合いのページへのリンクは、入手先ではないので出さない（12/27）
    return nk.length ? '関連：' + nk.join('・') : '';
  };
  // だいじなもの・称号の一言にある「クエスト名」「ミッション名」を、そのクエスト・ミッションの所へのリンクにする（出す時だけ。同じ日本語名が2つ以上ある物と、「◯◯ (Bastok)」のように街ごとに分かれた物はしない。2026-12-30。前は字だけで、免許証からクエストへ行けなかった）
  let jaHref = null;
  const linkJa = h => { if (!h) return h;
    if (!jaHref) { jaHref = new Map(); const ks = [...QLINK.keys()]; for (const [k, { ja, href }] of QLINK) if (ja && href && !ks.some(x => x.startsWith(k + ' ('))) jaHref.set(ja, jaHref.has(ja) && jaHref.get(ja) !== href ? '' : href); }
    return h.replace(/(?<=クエスト|ミッション|関連：|」・)「([^「」<]+)」/g, (m, n) => { const u = jaHref.get(n.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')); return u ? `「<a href="${BASE}${u}">${n}</a>」` : m; }); };
  return { html, linkJa, kinds, secs: id => data[id], kiLine, count: Object.keys(data).length, trStat: () => [trHit, trAll] };
}
