// 装備のオーグメントの最大値（FFXIclopedia・CC BY-SA 3.0。src/augwiki.json・tools/augwiki/）を日本語にする
// 性能名は、ゲーム内の装備の説明文か、FF11用語辞典のその装備の記事で同じ言い方を確かめた物だけ。無い名前は英語のまま出す
const NAME = {
  attack: '攻', accuracy: '命中', 'ranged attack': '飛攻', 'ranged accuracy': '飛命', 'magic accuracy': '魔命', mab: '魔攻', mdb: '魔防', def: '防', dmg: 'Ｄ', evasion: '回避', 'magic evasion': '魔回避', enmity: '敵対心',
  hp: 'HP', mp: 'MP', str: 'STR', dex: 'DEX', vit: 'VIT', agi: 'AGI', int: 'INT', mnd: 'MND', chr: 'CHR', 'all attributes': 'ALLBP', 'all attr.': 'ALLBP',
  'store tp': 'ストアTP', 'tp bonus': 'TPボーナス', 'subtle blow': 'モクシャ', 'subtle blow ii': 'モクシャII', 'double attack': 'ダブルアタック', 'triple attack': 'トリプルアタック', 'quadruple attack': 'クワッドアタック',
  '"double attack" damage': 'ダブルアタックダメージ', '"triple attack" damage': 'トリプルアタックダメージ', 'critical hit rate': 'クリティカルヒット', 'weapon skill damage': 'ウェポンスキルのダメージ', 'weapon skill accuracy': 'ウェポンスキルの命中',
  'physical damage limit': '物理ダメージ上限', 'damage taken': '被ダメージ', 'magic damage': '魔法ダメージ', 'magic burst damage ii': 'マジックバーストダメージII', counter: 'カウンター', daken: '打剣', recycle: 'リサイクル', snapshot: 'スナップショット', 'true shot': 'トゥルーショット',
  refresh: 'リフレシュ', regen: 'リジェネ', '"regen" potency': 'リジェネ回復量', 'cure potency': 'ケアル回復量', '"waltz" potency': 'ワルツ回復量', '"drain" and "aspir" potency': 'ドレインとアスピル吸収量', 'increases "blood pact" damage': '契約の履行ダメージ',
  'enfeebling magic skill': '弱体魔法スキル', 'chance of successful block': '盾発動率', 'skillchain damage': '連携ダメージ', 'special attack damage': '特殊技ダメージ',
  haste: 'ヘイスト', 'physical damage taken': '被物理ダメージ', 'magic damage taken': '被魔法ダメージ', 'conserve mp': 'コンサーブMP', 'fast cast': 'ファストキャスト', 'rapid shot': 'ラピッドショット', 'dual wield': '二刀流', 'cure spellcasting time': 'ケアル詠唱時間', 'potency of cure effect received': '被ケアル回復量',
  'all songs': '全歌', 'blood boon': 'ブラッドブーン', 'automaton melee skill': '白兵戦スキル', 'automaton ranged skill': '射撃戦スキル', 'automaton magic skill': '魔法戦スキル',
  'dark magic skill': '暗黒魔法スキル', 'healing magic skill': '回復魔法スキル', 'elemental magic skill': '精霊魔法スキル', 'enhancing magic skill': '強化魔法スキル', 'summoning magic skill': '召喚魔法スキル', 'blue magic skill': '青魔法スキル', 'string instrument skill': '弦楽器スキル', 'wind instrument skill': '管楽器スキル',
  'increases resistance to all status ailments': '全状態異常のレジスト', 'occasionally increases resistance to status ailments': '全状態異常のレジスト',
};
Object.assign(NAME, { // ユニティの分（用語辞典の段の表と、ゲーム内の説明文で確かめた言い方）
  'sword enhancement spell damage': '魔法剣ダメージ', 'magic burst damage': 'マジックバーストダメージ', 'parrying skill': '受け流しスキル', 'shield skill': '盾スキル', 'potency of cure effects received': '被ケアル回復量',
  'avatar perpetuation cost': '召喚獣維持費', 'enhancing magic received duration': '被強化魔法効果時間', 'resist bind': 'レジストバインド', 'resist silence': 'レジストサイレス',
});
Object.assign(NAME, { // Oboro の分（用語辞典の段の表の言い方。WSの名前はゲーム内の表記）
  'chance of double damage': 'オートアタック2倍撃確率', 'occasionally deals double damage': 'オートアタック2倍撃確率', 'chance of follow-up attack': 'オートアタック追撃確率', 'ranged double damage': '遠隔2倍撃確率', 'ranged follow-up attack': '遠隔追撃確率',
  'song spellcasting time': '歌の詠唱時間', 'song effects: double attack': '歌数:ダブルアタック', 'elemental weapon skill damage': '属性ウェポンスキルダメージ', 'chain affinity recast': 'ブルーチェーン再使用時間', 'burst affinity recast': 'ブルーバースト再使用時間',
  'additional ammo damage': '矢弾追加ダメージ', 'additional ammo accuracy': '矢弾追加命中', 'mana wall': 'マナウォール', 'magic burst accuracy': 'マジックバースト命中', 'drain and aspir potency': 'ドレインとアスピル吸収量', 'regen potency': 'リジェネ回復量',
  'tp during evasion': '回避時TP', 'phantom roll duration': 'ファントムロール効果時間', 'phantom roll xi: recover hp and mp': 'ファントムロール11:HPとMP回復', 'phantom roll': 'ファントムロール',
  'ffo magic burst': 'マジックバースト', 'kick attacks': '蹴撃', 'enhancing magic effect duration': '強化魔法効果時間', 'enfeebling magic effect duration': '弱体魔法効果時間', 'helix effect duration': '計略魔法効果時間', 'luopan duration': '羅盤効果時間', 'absorbs dt': '被ダメージ吸収率',
  'ws:shijin spiral': '四神円舞:ダメージ', 'ws:exenterator': 'エクゼンテレター:ダメージ', 'ws:requiescat': 'レクイエスカット:ダメージ', 'ws:upheaval': 'アップヒーバル:ダメージ', 'ws:stardiver': 'スターダイバー:ダメージ', 'ws:entropy': 'エントロピー:ダメージ',
  'ws:blade: shun': '瞬:ダメージ', 'ws:tachi: shoha': '十二之太刀・照破:ダメージ', 'ws:realmrazer': 'レルムレイザー:ダメージ', 'ws:shattersoul': 'シャッターソウル:ダメージ', 'ws:resolution': 'レゾルーション:ダメージ', 'ws:ruinator': 'ルイネーター:ダメージ',
});
Object.assign(NAME, { // Divainy-Gamainy（アーケイン・グリプト）の分。用語辞典のスカーミッシュの装備の記事にある言い方
  'waltz potency': 'ワルツ回復量', 'ninjutsu skill': '忍術スキル', 'magic critical hit rate': '魔法クリティカルヒット', souleater: 'ソウルイーター',
});
Object.assign(NAME, { 'conserve tp': 'コンサーブTP', 'critical hit damage': 'クリティカルヒットダメージ' }); // 錬成（アブダルスコア）の分。用語辞典の錬成レシピの欄の言い方
Object.assign(NAME, { // 錬成（免罪符の断片・四神の印章の欠片）の分。ゲーム内の説明文か、用語辞典の錬成レシピの欄の言い方
  'breath damage taken': '被ブレスダメージ', 'shield mastery': 'シールドマスタリー', 'enemy critical hit rate': '被クリティカルヒット', 'occasionally quickens spellcasting': 'クイックマジック', 'quick draw ability delay': 'クイックドロー使用間隔', 'ninja tool expertise': '忍具の知識', 'mp recovered while healing': 'ヒーリングMP', 'hp recovered while healing': 'ヒーリングHP',
  'marksmanship skill': '射撃スキル', 'dagger skill': '短剣スキル', 'sword skill': '片手剣スキル', 'axe skill': '片手斧スキル', 'great axe skill': '両手斧スキル', 'polearm skill': '両手槍スキル', 'scythe skill': '両手鎌スキル',
  'resist sleep': 'レジストスリープ', 'resist blind': 'レジストブライン', 'resist stun': 'レジストスタン', 'resist virus': 'レジストウィルス', 'resist gravity': 'レジストグラビティ', 'resist slow': 'レジストスロウ', 'resist poison': 'レジストポイズン', 'resist paralyze': 'レジストパライズ',
  'res:fire': '耐火', 'res:ice': '耐氷', 'res:wind': '耐風', 'res:earth': '耐土', 'res:lightning': '耐雷', 'res:water': '耐水', 'res:light': '耐光', 'res:dark': '耐闇',
  'any primary stat': 'STR〜CHRのどれか', 'any elemental resist': '耐属性（火〜闇）のどれか', 'any status resist': '状態異常のレジストのどれか',
});
Object.assign(NAME, { // アビセアの討伐証と交換する防具の分。ゲーム内の説明文か、用語辞典のその装備の記事にある言い方（歌再詠唱時間はメデーリタムの記事）
  delay: '隔', zanshin: '残心', 'resist petrify': 'レジストペトリ', 'resist charm': 'レジストチャーム', 'resist curse': 'レジストカーズ', 'song recast delay': '歌再詠唱時間', 'magic critical hit damage': '魔法クリティカルヒットダメージ', 'divine magic skill': '神聖魔法スキル', 'blood pact ability delay': '契約の履行使用間隔',
});
Object.assign(NAME, { 'club skill': '片手棍スキル', 'great sword skill': '両手剣スキル', slow: 'スロウ' }); // 天晶堂の宝箱から出る首と背の分（2026-12-27。言い方は用語辞典のバリウストルクの記事）
const WHO = { pet: 'ペット:', avatar: '召喚獣:', automaton: 'オートマトン:', wyvern: '飛竜:', luopan: '羅盤:' };
export const unknown = new Map(); // 日本語にできなかった性能名（組み立ての記録に出す）
export const statJa = ([who, n, v]) => {
  const k = n.toLowerCase(), pre = WHO[who] || '';
  if (k === 'spell interruption rate down') return `${pre}詠唱中断率${v.replace(/[+\-%]/g, '')}%ダウン`;
  let j = NAME[k]; if (who && k === 'dmg') j = 'ダメージ'; // ペットの DMG は武器のＤではなく与えるダメージ
  if (!j) { unknown.set(n, (unknown.get(n) || 0) + 1); j = `${n} `; }
  if (v === '?') return `${pre}${j.trim()}（値は未確認）`;
  return `${pre}${j}${v}`;
};
// 1行（同じ対象が続く時は、対象の名前を最初だけに付ける）
export const lineJa = l => l.map((t, i) => statJa(i && l[i - 1][0] === t[0] ? ['', ...t.slice(1)] : t)).join(' ');
