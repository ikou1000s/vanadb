// リンバスの免罪装備（スペリア付き・2025年12月と2026年6月に追加）：系統・段階・解呪の元と輝石の対応（2026-12-20 ボス「レベレブレーなどのリンバス関係の免罪装備を探すのが難しい」・Addness 9f3a5fc5）
// 入手方法の元データ（src/obtain.json）は、防具75件が「情報なし」のまま。対応は用語辞典 526（リンバス）・5553（免罪装備）・39780〜39784（輝石）・40058（五光の輝石）・2974（呪われた装備）で確かめた
// 品番の並び：防具は 系統15件ずつ（頭・胴・両手・両脚・両足 × NQ・HQ1・HQ2）で、解呪の元は +75。武器・盾・グリップは英語名の頭で拾い、解呪の元は -3
const ARMOR = [
  // [先頭の品番, 段階ごとの名前, 解呪の元の頭の語, 輝石の品番, 輝石の元の欠片の品番]
  [24120, ['ホープ', 'パーフェク', 'レベレ'], ['無知', '不覚', '無明'], 10001, 10006],
  [24135, ['トラスト', 'プレステ', 'スオーン'], ['驕慢', '慢心', '不遜'], 10002, 10007],
  [24150, ['ブレーブ', 'イントレ', 'インドム'], ['怯懦', '虚無', '絶望'], 10003, 10008],
  [24165, ['ジャスト', 'マグニ', 'ドゥーテ'], ['嫉妬', '羨忌', '怨恨'], 10004, 10009],
  [24180, ['慈悲', '慈愛', '寵愛'], ['憎悪', '怨念', '怨嗟'], 10005, 10010],
];
const WEAPON = /^(Auge|Daduchos|Telopanos) /;
const WG = ['Auge', 'Daduchos', 'Telopanos'];
export const GRADE = ['NQ', 'HQ1', 'HQ2'];
const STONE = { 10001: '天啓の輝石', 10002: '盟友の輝石', 10003: '不屈の輝石', 10004: '天命の輝石', 10005: '寵愛の輝石', 10006: '希望の欠片', 10007: '信頼の欠片', 10008: '勇気の欠片', 10009: '正義の欠片', 10010: '慈悲の欠片', 10023: '五光の輝石' };

export function makeAbsolved({ equip, esc, BASE }) {
  const byId = new Map(equip.map(e => [e.id, e]));
  const info = new Map(); // 品番 → { g 段階, line 系統, from 解呪の元 }
  const lines = ARMOR.map(([id0, names, dark, stone, shard], n) => {
    const l = { key: 'abs' + (n + 1), names, dark, stone, shard, kind: '防具', list: [] };
    for (let i = 0; i < 15; i++) {
      const e = byId.get(id0 + i), c = byId.get(id0 + i + 75), g = i % 3;
      // 品番の並びが思った物と違ったら、黙って別の装備を載せずに止める
      if (!e || !e.it.ja.startsWith(names[g]) || !c || !c.it.ja.startsWith(dark[g])) throw new Error(`免罪装備：品番 ${id0 + i} の名前が合わない（${e && e.it.ja}・${c && c.it.ja}）`);
      info.set(e.id, { g, line: l, from: c }); l.list.push(e);
    }
    return l;
  });
  const w = { key: 'abs6', names: ['アウゲー（五光）', 'ダデュコ（聖光）', 'テロパノ（極光）'], dark: ['五闇'], stone: 10023, shard: 0, kind: '武器・盾・グリップ', list: [] };
  for (const e of equip) {
    const m = (e.it.en || '').match(WEAPON); if (!m) continue;
    const c = byId.get(e.id - 3);
    info.set(e.id, { g: WG.indexOf(m[1]), line: w, from: c && !c.it.jobs ? c : null }); w.list.push(e);
  }
  if (w.list.length < 45) throw new Error(`免罪装備：武器が ${w.list.length} 件しかない`);
  lines.push(w);
  const to = new Map(); for (const [id, x] of info) if (x.from) to.set(x.from.id, byId.get(id));
  const a = (id, ja) => `<a href="${BASE}item/${id}.html">${esc(ja)}</a>`;
  const stone = id => a(id, STONE[id]);
  const page = t => `<a href="${BASE}gear/absolved.html">${t}</a>`;
  // 装備のページの「入手方法」に出す欄
  const html = id => {
    const x = info.get(id), t = to.get(id);
    if (x) return `<h3>リンバスの免罪装備（${GRADE[x.g]}）</h3><p>${x.from ? a(x.from.id, x.from.it.ja) : '解呪の元の装備'}と${stone(x.line.stone)}を、リンバスの入口（テメナス・アポリオンのエントランス）にいる Temenos Furnace か Apollyon Furnace にトレードすると手に入ります。同じ輝石とテメナス粒子・アポリオン粒子で、オーグメントを付けて強化できます。</p><p class="same">${page('リンバスの免罪装備の一覧（系統と輝石の表つき）')}</p>`;
    if (t) { const y = info.get(t.id); return `<h3>解呪すると</h3><p>${stone(y.line.stone)}と一緒に、リンバスの入口にいる Temenos Furnace か Apollyon Furnace にトレードすると、${a(t.id, t.it.ja)}になります。この装備は合成で作ります（このままでは装備できません）。</p><p class="same">${page('リンバスの免罪装備の一覧')}</p>`; }
    return '';
  };
  return { lines, info, html, a, stone, shardName: id => STONE[id] };
}
