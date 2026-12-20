// まとめのページ用：一式を1枚の表で見せる（行＝性能・列＝部位と合計）。横長の性能文を縦に積むと見比べにくいため（2026-12-20 ボス「まとめのページは作りを変えてもいいかも」）
// 一覧（list・search・gear の表）は DB としてそのまま。これは一式をぱっと見る所だけに使う
const ATK = ['命中', '攻', '飛命', '飛攻', '魔命', '魔攻', '魔法ダメージ', '回避', '魔回避', '魔防'];
const BASE_ST = ['防', 'HP', 'MP', 'STR', 'DEX', 'VIT', 'AGI', 'INT', 'MND', 'CHR'];
const PART = { head: '頭', body: '胴', hands: '両手', legs: '両脚', feet: '両足' };
const fmt = (k, v) => (v > 0 && k !== '防' ? '+' : '') + v + (/%$/.test(k) ? '%' : '');
const petKey = k => (/^(召喚獣|オートマトン|飛竜|羅盤)の/.test(k) ? k : 'ペットの' + k);

// list＝[{ slot, e }]（部位1つに1件）。返り値は table の HTML
export function setTable({ list, esc, BASE }) {
  const cols = Object.keys(PART).map(s => [s, (list.find(x => x.slot === s) || {}).e]).filter(([, e]) => e);
  const val = new Map(); // 性能 → 部位ごとの値
  const add = (k, i, v) => { if (!val.has(k)) val.set(k, []); val.get(k)[i] = v; };
  cols.forEach(([, e], i) => { for (const [k, v] of Object.entries(e.st.main)) add(k, i, v); for (const [k, v] of Object.entries(e.st.pet)) add(petKey(k), i, v); });
  const keys = [...val.keys()], own = keys.filter(k => !ATK.includes(k) && !BASE_ST.includes(k));
  const cnt = k => val.get(k).filter(v => v != null).length;
  const groups = [['特徴', own.sort((a, b) => cnt(b) - cnt(a))], ['命中・回避など', ATK.filter(k => val.has(k))], ['基本の能力', BASE_ST.filter(k => val.has(k))]].filter(([, l]) => l.length);
  const row = k => { const v = val.get(k), sum = v.reduce((a, b) => a + (b || 0), 0); return `<tr><th>${esc(k.replace(/%$/, ''))}</th>${cols.map((_, i) => `<td>${v[i] == null ? '<i>－</i>' : fmt(k, v[i])}</td>`).join('')}<td class="sum">${fmt(k, sum)}</td></tr>`; };
  return `<div class="tw"><table class="grid settbl"><tr><th>部位</th>${cols.map(([s, e]) => `<th><small>${PART[s]}</small><a href="${BASE}item/${e.id}.html">${esc(e.it.ja)}</a></th>`).join('')}<th>合計</th></tr>${groups.map(([g, l]) => `<tr class="stg"><th colspan="${cols.length + 2}">${g}</th></tr>${l.map(row).join('')}`).join('')}</table></div>`;
}
// 武器の性能文から、どの武器にも付くスキル値と D・隔を除いた物
export const weaponText = t => t.replace(/Ｄ\d+|隔\d+|[^\s:：]+スキル\+\d+/g, ' ').replace(/メインウェポン[:：]\s*/g, '').replace(/\s+/g, ' ').trim();
