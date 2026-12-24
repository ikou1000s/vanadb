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
  'increases resistance to all status ailments': '全状態異常のレジスト', 'occasionally increases resistance to status ailments': '全状態異常のレジスト',
};
const WHO = { pet: 'ペット:', avatar: '召喚獣:', automaton: 'オートマトン:', wyvern: '飛竜:', luopan: '羅盤:' };
export const unknown = new Map(); // 日本語にできなかった性能名（組み立ての記録に出す）
export const statJa = ([who, n, v]) => {
  const k = n.toLowerCase(), pre = WHO[who] || '';
  if (k === 'spell interruption rate down') return `${pre}詠唱中断率${v.replace(/[+%]/g, '')}%ダウン`;
  let j = NAME[k]; if (who && k === 'dmg') j = 'ダメージ'; // ペットの DMG は武器のＤではなく与えるダメージ
  if (!j) { unknown.set(n, (unknown.get(n) || 0) + 1); j = `${n} `; }
  return `${pre}${j}${v}`;
};
// 1行（同じ対象が続く時は、対象の名前を最初だけに付ける）
export const lineJa = l => l.map((t, i) => statJa(i && l[i - 1][0] === t[0] ? ['', ...t.slice(1)] : t)).join(' ');
