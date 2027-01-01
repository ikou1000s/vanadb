// 品目の表（LandSandBoat data/items.yaml・GPLv3）：品名 → 品番、売値・印・競売の分類・見た目・調度品・オートマトンの部品
// 2026-12-31 に scripts/enum/item.lua と sql/item_basic.sql などが消えて items.yaml にまとまったので、ここから同じ形を作る（2027-01-01。消える直前の表と全品を照らし、値が同じ事を確かめた）
// 1回の取り込みで何度も使うので、読んだ物を使い回す。品が少ない時は止める（0件と数えて節が消えるのを防ぐ）
const URL_ = 'https://raw.githubusercontent.com/LandSandBoat/server/base/data/items.yaml';
const SLOT = { main: 1, sub: 2, ranged: 4, ammo: 8, head: 16, body: 32, hands: 64, legs: 128, feet: 256, neck: 512, waist: 1024, left_ear: 2048, right_ear: 4096, left_ring: 8192, right_ring: 16384, back: 32768 };
const ELEM = ['none', 'fire', 'ice', 'wind', 'earth', 'thunder', 'water', 'light', 'dark'], PLACE = { surface: 1, wall: 2, on_table: 3 }, PUP = { head: 1, frame: 2, attachment: 3 };
// 競売の分類のうち、合成の素材の分だけ（合成素材の一覧を職人ごとに分ける・2026-12-31）
const AH = { woodworking: 'wood', smithing: 'smith', goldsmithing: 'gold', clothcraft: 'cloth', leathercraft: 'leather', bonecraft: 'bone', alchemy: 'alchemy', ingredients: 'cook', cursed_items: 'cursed' };
// 印の A ＝ Ex でも、同じアカウントの別キャラへ宅配できる（ゲーム内のヘルプの「Alt」）。2027-01-01 に公式の告知の約550品と照らし、違いは次の8品だけ
// 元の表に印が無いが、公式の 2026-08-12 の「不具合修正」で宅配できるようになった8品（threads/64573）
const ALT_ADD = new Set([21600, 21739, 22189, 22190, 22311, 24305, 24306, 24307]);
let memo;
function parse(t) {
  const o = { names: [], sell: {}, flags: {}, ah: {}, look: {}, furn: [], puppet: [], jug: [], latent: [] };
  for (const b of t.split(/\r?\n(?=  [^\s:#]+:\s*\r?\n)/)) {
    const key = (/^  ([^\s:#]+):\s*$/m.exec(b) || [])[1], id = Number((/^    id:\s*(\d+)/m.exec(b) || [])[1]); if (!key || !id) continue;
    const one = (k, n = 4) => ((new RegExp('^ {' + n + '}' + k + ':\\s*(.+?)\\s*$', 'm').exec(b) || [])[1] || '').replace(/\s+#.*$/, '');
    const arr = s => s.replace(/[[\]]/g, '').split(',').map(x => x.trim()).filter(Boolean);
    const at = (m, v, w) => { if (!(v in m)) throw new Error(`items.yaml の知らない${w}：${v}（${key}）`); return m[v]; };
    o.names.push([key, id]);
    const s = Number(one('base_sell')); if (s > 0) o.sell[id] = s;
    const fl = arr(one('flags')), f = (fl.includes('rare') ? 'R' : '') + (fl.includes('exclusive') ? 'E' : '') + (fl.includes('no_auction') ? 'N' : '') + (fl.includes('exclusive') && (fl.includes('can_send_account') || ALT_ADD.has(id)) ? 'A' : ''); if (f) o.flags[id] = f;
    const a = AH[one('auction')]; if (a) o.ah[id] = a;
    const mid = Number(one('model', 6)), mask = k => arr(one(k, 6)).reduce((n, x) => n | at(SLOT, x, '部位'), 0);
    if (mid > 0) o.look[id] = [mid, mask('slots'), mask('remove_slots')];
    if (/^    furnishing:/m.test(b)) {
      const e = ELEM.indexOf(one('element', 6) || 'none'); if (e < 0) throw new Error(`items.yaml の知らない属性（${key}）`);
      const [x = 0, y = 0] = arr(one('size', 6)).map(Number);
      // [品番, ストレージ, モグハンスの名前, 属性, 属性値, 置き方, 横, 奥, 高さ]
      o.furn.push([id, Number(one('storage', 6) || 0), one('moghancement', 6), e, Number(one('aura', 6) || 0), one('placement', 6) ? at(PLACE, one('placement', 6), '置き方') : 0, x, y, Number(one('height', 6) || 0)]);
    }
    const jp = one('jug_pet', 6); if (jp) o.jug.push([id, jp]); // 壺 → 呼べるペットの名前（pets.yaml のキー）
    // 潜在能力などの条件（名前のまま。番号に直すのは fetch_latent.mjs）。値の無い条件もある
    const la = [...b.matchAll(/^        - condition:[ \t]*(\S+).*(?:\r?\n          param:[ \t]*(\S+))?/gm)].map(m => [m[1], m[2] ?? '']); if (la.length) o.latent.push([id, la]);
    if (/^    puppet:/m.test(b)) o.puppet.push([id, at(PUP, one('slot', 6), '部品の部位'), ...ELEM.slice(1).map(k => Number(one(k, 8) || 0))]);
  }
  // 歯止め：形がまた変わって読めなくなった時は止める
  const n = [o.names.length, Object.keys(o.sell).length, Object.keys(o.flags).length, Object.keys(o.look).length, Object.keys(o.ah).length, o.furn.length, o.puppet.length, o.jug.length, o.latent.length];
  if ([20000, 8000, 12000, 9000, 1400, 400, 100, 80, 700].some((m, i) => n[i] < m)) throw new Error('data/items.yaml の中身が少ない：' + n.join('・'));
  return o;
}
const load = async () => { for (let i = 0; ; i++) { try { const r = await fetch(URL_); if (!r.ok) throw new Error(`data/items.yaml: ${r.status}`); return parse(await r.text()); } catch (e) { if (i >= 2) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };
export const itemTable = () => (memo = memo || load());
export const itemNames = async () => (await itemTable()).names; // [[小文字の品名, 品番], …]
export const itemEnumText = async () => (await itemNames()).map(([k, v]) => `    ${k.toUpperCase().replace(/[^A-Z0-9_]/g, '_')} = ${v},`).join('\n'); // 前の item.lua と同じ「NAME = 番号,」
