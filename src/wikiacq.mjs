// お店・HELM の、LandSandBoat（data/shops.json・data/helm.json）に無い分を、外のウィキ（FFXIclopedia・CC BY-SA 3.0）から足す
// LSB はアドゥリン以後（東アドゥリン・ウルブカなど）・アビセア・アトルガンの一部のお店とHELMを持っていない（2026-12-10 ボス「項目は全部載せる勢いに」）。
// 1. 各アイテムのページの入手方法（src/obtain.json）の「Merchants」「Logging」などの欄 → 品・値段・NPC・エリア
// 2. エリアのページ（src/wiki_zones.json・tools/wikizones/fetch.mjs）の商人のNPC・HELMの種類 → 1で品の分からない店・場所も項目として載せる
// 足した物は wiki: true（お店の品は4つ目に 1、ギル以外の値段は5つ目に「50 ベヤルド」などの字）を付け、表示側で※と出典を出す。値段が読めない品は値段 0
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { HELM_ADD, fixShops } from './ffofix.mjs';

const low = s => String(s || '').trim().toLowerCase();
const znorm = s => low(s).replace(/_/g, ' ').replace(/\s*\(([usd])\)$/, ' [$1]').replace(/^the /, '').replace(/['’]/g, '').replace(/\s+/g, ' ');
const npcKey = s => low(s).replace(/\s*\([^)]*\)\s*$/, '');

let cache = null;
function load(DATA) {
  if (cache) return cache;
  const src = path.join(path.dirname(DATA), 'src');
  const rd = f => (fs.existsSync(path.join(src, f)) ? JSON.parse(fs.readFileSync(path.join(src, f), 'utf8')) : null);
  const zones = fs.existsSync(path.join(DATA, 'zones.lua')) ? readLua(path.join(DATA, 'zones.lua')) : new Map();
  const zoneBy = new Map(); for (const z of zones.values()) if (z.en && z.ja && z.ja !== 'unknown' && !zoneBy.has(znorm(z.en))) zoneBy.set(znorm(z.en), z.id);
  const items = fs.existsSync(path.join(DATA, 'items.lua')) ? readLua(path.join(DATA, 'items.lua')) : new Map();
  const itemJa = new Map(); for (const it of items.values()) for (const k of [it.en, it.enl]) if (k && it.ja && it.ja !== '.' && it.category !== 'Gil' && !itemJa.has(low(k))) itemJa.set(low(k), it.ja);
  cache = { data: rd('obtain.json') || {}, zw: rd('wiki_zones.json') || { helm: {}, merchants: [] }, zoneBy, itemJa, fix: rd('shop_price_fix.json') || {} };
  return cache;
}
const zid = (zoneBy, name) => { const k = znorm(String(name).replace(/&amp;/g, '&')); return zoneBy.has(k) ? zoneBy.get(k) : null; };

// ギル以外の支払い（ベヤルド・クルオなど）。アイテムの物は items.lua の日本語名にする
const CUR_JA = { bayld: 'ベヤルド', 'moblin marble': 'モブリンマーブル', 'therion ichor': '闇血のアンプル', 'mweya plasm': 'メナスプラズム', cruor: 'クルオ', gil: 'ギル', 'conquest points': '個人戦績', 'imperial standing': '皇国軍戦績', 'allied notes': '戦績', 'dominion notes': 'ドミニオン札', 'resistance credits': '抵抗軍戦績', sparks: 'スパークス', accolades: 'ユニティポイント', jettons: 'ジェトン', jetton: 'ジェトン', 'resistance points': 'レジスタンス戦績', chocobuck: 'チョココイン', hallmark: 'ホールマーク', gallantry: 'ガラントリー', 'legion point': 'レギオンポイント', 'ballista point': 'バリスタポイント', // 12/24：src/obtain.mjs の LINK_JA と同じ名前
 
  woodworking: '木工ギルドポイント', smithing: '鍛冶ギルドポイント', goldsmithing: '彫金ギルドポイント', clothcraft: '裁縫ギルドポイント', leathercraft: '革細工ギルドポイント', bonecraft: '骨細工ギルドポイント', alchemy: '錬金術ギルドポイント', cooking: '調理ギルドポイント' };
// 「Price:''' 1,800 - 2,200 gil」「{{Price|1800|2200}}」「500 [[Bayld]]」「''3 x [[Montiont Silverpiece]]s''」→ [ギルの値段, ギル以外の字]
// 「price」の字が無い書き方（2026-12-25）：表のマスの「| 40,000 [[bayld]]*」「| 8 gil」と、文の「for 1 [[Demon's Medal]].」
function cellPrice(row, itemJa) {
  const m = /^\|\s*(\d[\d,]*)\s*(?:\[\[([^\]|]+)(?:\|[^\]]*)?\]\]|(gil))s?\s*\*?\s*$/im.exec(row) || /\}\}\s*for\s+(\d[\d,]*)\s+(?:\[\[([^\]|]+)(?:\|[^\]]*)?\]\]|(gil))s?\.?\s*$/im.exec(row);
  if (m) { const n = Number(m[1].replace(/,/g, '')), w = low(m[2] || m[3]); if (w === 'gil') return [n, '']; const ja = CUR_JA[w] || CUR_JA[w.replace(/s$/, '')] || itemJa.get(w) || itemJa.get(w.replace(/s$/, '')); if (ja) return [0, `${n.toLocaleString()} ${ja}`]; }
  return null;
}
function parsePrice(row0, itemJa) {
  const row = row0.replace(/(\d{1,3})\.(\d{3})(?=\s*(?:-|gil))/gi, '$1,$2'); // 「38.190」＝38,190（2026-12-26。38ギルと出ていた）
  const t = /(?:\{\{price\|\s*(\d[\d,]*)|price[^0-9\n{]{0,25}~?\s*(?:\{\{price\|\s*)?(\d[\d,]*))([^\n]{0,80})/i.exec(row);
  if (!t) return cellPrice(row, itemJa);
  const n = Number((t[1] || t[2]).replace(/,/g, ''));
  if (t[1]) return [n, ''];
  const rest = t[3].replace(/'''?|''/g, '').replace(/^\s*(?:\|\s*\d[\d,]*\s*\}\})?\s*(?:[-~]\s*~?\s*\d[\d,]*\s*~?)?\s*(?:x\s+)?/i, '');
  const link = /^\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/.exec(rest);
  const word = link ? link[1] : (/^([A-Za-z][A-Za-z' ]*?)(?=\s*(?:\(|$|<|\.|,|''|requires|\s-\s))/i.exec(rest) || [])[1] || '';
  const w = low(word).replace(/s$/, '');
  if (!w || /^(gil|g|varie|information needed|question|not automatically|automatically|requires?|free of charge)/.test(w) || /^gil\b/.test(low(word))) return [/^(free)/.test(low(rest)) ? 0 : n, ''];
  const ja = CUR_JA[low(word)] || CUR_JA[w] || itemJa.get(low(word)) || itemJa.get(w) || word.trim();
  return [0, `${n.toLocaleString()} ${ja}`];
}

// 店の欄：見出しの値段と、行ごとの [[NPC]] と {{Location|エリア|位置}}
const SHOP_SEC = /^(\[\[)?(merchants?|guild merchants?|guild vendor|guild item merchant|vendors|coalition merchant|merchant:|\{\{gil icon\|h3\}\} guild merchant)(\]\])?:?$/i;
const SKIP_ROW = /\b(event|festival|campaign|egg hunt|sunbreeze|starlight|mog bonanza|only during)\b/i;
const NOT_NPC = /^(file|category|image|de|fr|ja|standard merchant|guild merchant|merchant|chocobo)\b|:/i;
// 入荷の無い店の印（restocked = false／no、値段の行の「Not automatically restocked」）。誰かがその品を店に売った時だけ並ぶので、「お店で買える」には入れない（2026-12-26・Addness fc1958b6。用語辞典の「入荷なし。売却時のみ」と照らした）
const NO_STOCK = /restock(?:ed)?\s*=\s*(?:false|no)\b/i, NO_STOCK_HEAD = /not automatically (?:re)?stocked/i;
export function wikiShopRows(DATA) {
  const { data, zoneBy, itemJa, fix } = load(DATA); // fix：src/shop_price_fix.json（2026-12-26・Addness fc1958b6。用語辞典・外のウィキ・公式で確かめた値段。用語辞典の記事：キット31538・31544、職人ベルト11852、ベヤルドの品28140〜29960、アタッチメント9585〜12225、Aurix 36792・37011・37315）
  const rows = [];
  for (const [sid, secs] of Object.entries(data)) {
    const id = Number(sid);
    for (const [title, lines] of secs) {
      if (!SHOP_SEC.test(title.trim())) continue;
      const text = lines.join('\n');
      const evSec = SKIP_ROW.test(text);
      let price = [0, '']; const noHead = NO_STOCK_HEAD.test(text);
      // 行の区切り：表の「|-」、箇条書きの「*」
      for (const row of text.split(/\n\|-[^\n]*|\n(?=\*)/)) {
        const pp = parsePrice(row, itemJa); if (pp) price = pp;
        const lm = /\{\{Location\|([^|}]+)([^}]*)\}\}/i.exec(row); if (!lm) continue;
        const z = zid(zoneBy, lm[1]); if (z == null) continue;
        const links = [...row.slice(0, lm.index).matchAll(/\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]/g)].map(m => m[1].trim()).filter(n => !NOT_NPC.test(n) && zid(zoneBy, n) == null);
        const npc = links.pop(); if (!npc) continue;
        if (SKIP_ROW.test(row) || (evSec && /moogle/i.test(npc))) continue;
        const pos = (/\|\s*([A-L]-\d{1,2})\s*$/i.exec(lm[2]) || [])[1] || '';
        rows.push({ id, z, no: noHead || NO_STOCK.test(row), npc: npc.replace(/\s*\([^)]*\)\s*$/, ''), price: price[0], label: price[1] || (!price[0] && /\{\{Merchant\|\s*Guild\s*[|}]/i.test(row) ? 'ギルドの店（値段は在庫で変わる）' : ''), pos });
      }
    }
  }
  // 値段が読めない品と、ウィキの値段が古い品（old）だけ、手で確かめた値段を当てる（数＝ギル、字＝ギル以外）
  for (const r of rows) if (((!r.price && !r.label) || fix.old?.includes(+r.id)) && r.id in fix) { if (typeof fix[r.id] === 'number') r.price = fix[r.id]; else r.label = fix[r.id]; }
  return rows;
}

// HELM の欄：「Logging」「Mining」などの見出しの下の表・箇条書きの [[エリア]]
const HELM_SEC = [[/^(\[\[)?logging/i, 'LOGGING'], [/^(\[\[)?mining/i, 'MINING'], [/^(\[\[)?harvest(ing|ed)/i, 'HARVESTING'], [/^(\[\[)?excavat/i, 'EXCAVATION']];
export function wikiHelmRows(DATA) {
  const { data, zoneBy, zw } = load(DATA);
  const rows = [], seen = new Set();
  const add = (id, z, type) => { const k = type + '|' + z + '|' + id; if (!seen.has(k)) { seen.add(k); rows.push({ id, z, type }); } };
  for (const [sid, secs] of Object.entries(data)) {
    for (const [title, lines] of secs) {
      const t = HELM_SEC.find(([re]) => re.test(title.trim())); if (!t || /festival/i.test(title)) continue;
      for (const m of lines.join('\n').matchAll(/\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]/g)) { const z = zid(zoneBy, m[1]); if (z != null) add(Number(sid), z, t[1]); }
    }
  }
  for (const [k, ids] of Object.entries(zw.helm || {})) { const [type, z] = k.split('|'); for (const id of ids) add(id, Number(z), type); }
  return rows;
}

// LSB のお店に、ウィキにしか無い（品・エリア）とNPCを足した一覧。同じエリアの同じ名前のNPCがLSBにあればその店に、無ければ新しい店（wiki: true）に
export function mergedShops(DATA, items) {
  const sF = path.join(DATA, 'shops.json');
  const shops = fixShops(fs.existsSync(sF) ? (JSON.parse(fs.readFileSync(sF, 'utf8')).shops || []) : []); // 公式で値段が変わった物の直し：src/ffofix.mjs
  const lsbShops = shops.length, lsbItems = shops.reduce((s, x) => s + x.items.length, 0);
  const have = new Set(); for (const s of shops) for (const [id] of s.items) have.add(id + '|' + s.z);
  const byNpc = new Map(shops.map(s => [s.z + '|' + npcKey(s.npc), s]));
  const shopFor = (z, npc, pos) => { const k = z + '|' + npcKey(npc); let s = byNpc.get(k); if (!s) { s = { z, npc, nation: false, wiki: true, pos, items: [] }; byNpc.set(k, s); shops.push(s); } return s; };
  const noStock = new Map(); // 品 → [[店のNPC, エリア番号]]：入荷が無く、誰かが売った時だけ並ぶ店
  for (const r of wikiShopRows(DATA)) {
    if (have.has(r.id + '|' + r.z)) continue;
    const own = byNpc.get(r.z + '|' + npcKey(r.npc));
    if (r.no || (own && own.no && own.no.includes(r.id))) { if (!noStock.has(r.id)) noStock.set(r.id, []); const l = noStock.get(r.id); if (!l.some(x => x[0] === r.npc && x[1] === r.z)) l.push([r.npc, r.z]); continue; }
    const it = items && items.get(r.id); if (items && (!it || it.category === 'Gil')) continue;
    shopFor(r.z, r.npc, r.pos).items.push(r.label ? [r.id, 0, 0, 1, r.label] : [r.id, r.price, 0, 1]); have.add(r.id + '|' + r.z);
  }
  // エリアのページにだけ出てくる商人（品は分からない）も、店として載せる
  const { zw } = load(DATA);
  for (const [z, npc, type, pos] of zw.merchants || []) { if (/special event|goldfish/i.test(type)) continue; const s = shopFor(z, npc, pos); if (s.wiki && !s.type) s.type = type; }
  shops.sort((a, b) => a.z - b.z || a.npc.localeCompare(b.npc));
  const wikiShops = shops.filter(s => s.wiki).length, wikiItems = shops.reduce((n, s) => n + s.items.filter(x => x[3]).length, 0);
  return { shops, noStock, stats: { noStock: noStock.size, lsbShops, lsbItems, wikiShops, wikiItems, emptyShops: shops.filter(s => !s.items.length).length } };
}

const helmTold = new Set(); // 組み立ての間に何度も呼ばれるので、同じ知らせは1回だけ
export function mergedHelm(DATA, items) {
  const hF = path.join(DATA, 'helm.json');
  const helm = fs.existsSync(hF) ? (JSON.parse(fs.readFileSync(hF, 'utf8')).helm || []) : [];
  const lsbPlaces = helm.length, lsbItems = helm.reduce((s, x) => s + x.items.length, 0);
  const have = new Set(); for (const x of helm) for (const id of x.items) have.add(x.type + '|' + x.z + '|' + id);
  const byZT = new Map(helm.map(x => [x.type + '|' + x.z, x]));
  const place = (type, z) => { const k = type + '|' + z; let x = byZT.get(k); if (!x) { x = { type, z, items: [], wiki: true }; byZT.set(k, x); helm.push(x); } return x; };
  let wikiItems = 0;
  for (const r of wikiHelmRows(DATA)) {
    const k = r.type + '|' + r.z; if (have.has(k + '|' + r.id)) continue;
    if (items && !items.get(r.id)) continue;
    const x = place(r.type, r.z); (x.wikiItems || (x.wikiItems = [])).push(r.id); x.items.push(r.id); have.add(k + '|' + r.id); wikiItems++;
  }
  // 用語辞典と BG-Wiki の両方にある品（src/ffofix.mjs）
  for (const [type, z, ids] of HELM_ADD) for (const id of ids) {
    const k = type + '|' + z + '|' + id; if (have.has(k)) { if (!helmTold.has(k)) { helmTold.add(k); console.log('採集の足しが要らなくなった（元データにある）：', k); } continue; }
    if (items && !items.get(id)) continue;
    const x = place(type, z); (x.wikiItems || (x.wikiItems = [])).push(id); x.items.push(id); have.add(k); wikiItems++;
  }
  // エリアのページで採集ポイントがあると分かる場所（品は分からない物も）
  for (const k of Object.keys(load(DATA).zw.helm || {})) { const [type, z] = k.split('|'); place(type, Number(z)); }
  const T = ['HARVESTING', 'EXCAVATION', 'LOGGING', 'MINING', 'CLAMMING'];
  helm.sort((a, b) => a.z - b.z || T.indexOf(a.type) - T.indexOf(b.type));
  return { helm, stats: { lsbPlaces, lsbItems, wikiPlaces: helm.filter(x => x.wiki).length, wikiItems, emptyPlaces: helm.filter(x => !x.items.length).length } };
}

export const WIKI_SRC = '外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener" target="_blank">CC BY-SA 3.0</a>）';
// 採集の※の元（FFXIclopedia と、src/ffofix.mjs の HELM_ADD）
export const HELM_SRC = WIKI_SRC + 'の各アイテムの入手方法・エリアのページと、FF11用語辞典の採集の記事（BG-Wiki とも一致した物だけ）';

// ウィキの店の種類（エリアのページの Type）→ 日本語の短い注記。分からない物は英語のまま
const TYPE_JA = [[/guild/i, 'ギルドの店'], [/map/i, '地図の店'], [/imperial/i, '皇国軍戦績の店'], [/salvage/i, 'サルベージ'], [/bayld/i, 'ベヤルドの店'], [/gobbie mystery/i, 'ゴブリンの不思議箱'], [/outpost/i, 'アウトポストの店'], [/tenshodo/i, '天晶堂'], [/regional/i, '地方の店'], [/abyssite/i, 'アビサイトの店'], [/voidwatch/i, 'ヴォイドウォッチ'], [/coalition/i, '互助会の店'], [/skirmish/i, 'スカーム'], [/library/i, '図書館'], [/omen/i, 'オーメン'], [/boat|ticket/i, '乗船券'], [/rhapsod/i, 'よろず屋'], [/traveling/i, '旅の商人'], [/^(standard |npc )?(merchant|vendor)s?$/i, '']];
const NPC_SELLS = JSON.parse(fs.readFileSync(new URL('./npc_sells.json', import.meta.url), 'utf8'));
export function wikiShopNote(s) {
  if (!s.wiki) return s.note || '';
  if (!s.items.length && NPC_SELLS[s.npc]) return NPC_SELLS[s.npc];
  const t = String(s.type || '').replace(/<br\s*\/?>/gi, ' ').trim();
  const hit = TYPE_JA.find(([re]) => re.test(t));
  const ty = hit ? hit[1] : t;
  return [ty, s.items.length ? '' : '品は未確認'].filter(Boolean).join('・');
}
