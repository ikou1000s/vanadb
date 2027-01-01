// お店で買える物（LandSandBoat scripts/zones/*/npcs/*.lua の stock・GPLv3）→ data/shops.json
// 店のNPCのファイルの一覧は src/shop_npcs.json（GitHub のコード検索「xi.shop」で集めた物。2026-11-28）
// 1行は { アイテム（番号か xi.item.名前）, 値段, 国の店なら順位 }。国の店（xi.shop.nation）は3つ目が「国の順位が◯位以内の時に買える」
import { itemEnumText } from './fetch_itemnames.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
// 通信が一時的に切れる（ECONNRESET）ことがあるので、3回まで待って取り直す
const get = async f => { for (let i = 0; ; i++) { try { const r = await fetch(RAW + f); return r.ok ? await r.text() : ''; } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };

const files = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'shop_npcs.json'), 'utf8'));
// xi.item.名前 → アイテム番号
const idByName = new Map();
for (const m of (await itemEnumText()).matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(\d+)\s*,/gm)) idByName.set(m[1], Number(m[2]));
// エリアのフォルダ名 → エリア番号
const zoneIdByDir = new Map();
for (const m of (await get('sql/zone_settings.sql')).matchAll(/^INSERT INTO `zone_settings` VALUES \((\d+),'[^']*',\d+,'([^']+)'\)/gm)) zoneIdByDir.set(m[2].toLowerCase().replace(/[^a-z0-9]/g, ''), Number(m[1]));

// 共通の店の表（scripts/globals/shop.lua）：地方の店・ギルドの店・よろず屋モーグリは、NPCのファイルではなくここに品がある
const shopLua = await get('scripts/globals/shop.lua');
const blockAfter = (t, name) => { const i = t.indexOf(name); if (i < 0) return ''; const s = t.indexOf('{', i); let d = 0; for (let k = s; k < t.length; k++) { if (t[k] === '{') d++; else if (t[k] === '}' && --d === 0) return t.slice(s + 1, k); } return ''; };
// [xi.○○.KEY] = { ... } の並び → Map(KEY → 中身)
const entries = t => { const out = new Map(); for (const m of t.matchAll(/\[\s*xi\.[a-zA-Z.]+\.([A-Za-z0-9_]+)\s*\]\s*=\s*\{/g)) { let d = 1, k = m.index + m[0].length; for (; k < t.length && d; k++) { if (t[k] === '{') d++; else if (t[k] === '}') d--; } out.set(m[1], t.slice(m.index + m[0].length, k - 1)); } return out; };
const tuples = t => [...t.matchAll(/\{\s*xi\.item\.([A-Z0-9_]+)\s*,\s*(\d+)\s*(?:,\s*xi\.craftRank\.([A-Z]+))?[^{}]*\}/g)].map(r => [idByName.get(r[1]), Number(r[2]), r[3] || '']).filter(x => x[0] && x[1]);
const regionVendor = new Map([...blockAfter(shopLua, 'local regionalVendorTable').matchAll(/\['([^']+)'\s*\]\s*=\s*\{\s*xi\.region\.([A-Z_]+)/g)].map(m => [m[1], m[2]]));
const regionStock = entries(blockAfter(shopLua, 'local regionalStockTable'));
const guildStock = entries(blockAfter(shopLua, 'xi.shop.generalGuildStock ='));
const curioStock = entries(blockAfter(shopLua, 'xi.shop.curioVendorMoogleStock ='));
const RANKS = ['AMATEUR', 'RECRUIT', 'INITIATE', 'NOVICE', 'APPRENTICE', 'JOURNEYMAN', 'CRAFTSMAN', 'ARTISAN', 'ADEPT', 'VETERAN'];
// shop.lua の関数の中の local stock = { ... } → [[番号, 値段], ...]
const fnStock = name => { const i = shopLua.indexOf(name); return i < 0 ? [] : uniq(tuples(blockAfter(shopLua.slice(i), 'local stock'))).map(x => [x[0], x[1]]); };
const uniq = l =>{ const s = new Set(); return l.filter(x => !s.has(x[0]) && s.add(x[0])); };

const shops = [];
const queue = [...files];
const work = async () => {
  while (queue.length) {
    const f = queue.shift();
    const m = /^scripts\/zones\/([^/]+)\/npcs\/([^/]+)\.lua$/.exec(f); if (!m) continue;
    const z = zoneIdByDir.get(m[1].toLowerCase().replace(/[^a-z0-9]/g, '')); if (z == null) continue;
    const src = await get(f); if (!/xi\.shop\./.test(src)) continue;
    const npc = m[2].replace(/_/g, ' ');
    // 地方の店：その地方を自国が支配している時だけ開く（region は enum の名前。表示側で日本語にする）
    if (/handleRegionalShop/.test(src)) { const r = regionVendor.get(m[2]); const l = r && regionStock.get(r) ? uniq(tuples(regionStock.get(r))).map(x => [x[0], x[1]]) : []; if (l.length) shops.push({ z, npc, nation: false, region: r, items: l }); continue; }
    // ギルドの店：3つ目はその品を買えるギルドの位（0＝素人〜。分からない位は付けない）
    const gk = /guildSkillId\s*=\s*xi\.skill\.([A-Z]+)/.exec(src) || /generalGuildStock\[\s*xi\.skill\.([A-Z]+)\s*\]/.exec(src);
    if (gk && guildStock.get(gk[1])) { const l = uniq(tuples(guildStock.get(gk[1]))).map(x => { const i = RANKS.indexOf(x[2]); return i >= 0 ? [x[0], x[1], i] : [x[0], x[1]]; }); if (l.length) shops.push({ z, npc, nation: false, guild: gk[1], items: l }); continue; }
    // よろず屋モーグリ：全部の分類を1つの店にまとめる（品はだいじなもの「星唄の煌めき」で増える）
    if (/curioVendorMoogleStock/.test(src)) { const l = uniq([...curioStock.values()].flatMap(tuples)).map(x => [x[0], x[1]]); if (l.length) shops.push({ z, npc, nation: false, curio: true, items: l }); continue; }
    // Valeriano 一座：その国が国の順位1位の時だけ来る旅の一座（品は shop.lua の handleValerianoShop の中）
    if (/handleValerianoShop/.test(src)) { const l = fnStock('xi.shop.handleValerianoShop'); if (l.length) shops.push({ z, npc, nation: false, valeriano: true, items: l }); continue; }
    // 祝いの箱（Celebratory Chest）：花火などのお祝いの品（品は shop.lua の xi.shop.celebratory の中）
    if (/xi\.shop\.celebratory\s*\(/.test(src)) { const l = fnStock('xi.shop.celebratory ='); if (l.length) shops.push({ z, npc, nation: false, celebratory: true, items: l }); continue; }
    const nation = /xi\.shop\.nation\s*\(/.test(src);
    const items = [], seen = new Set(), jobLv = [];
    // 3つ目は国の店の順位（数）か、買える条件の表 { job = xi.job.○○, level = ◯ }
    for (const r of src.matchAll(/\{\s*(xi\.item\.([A-Z0-9_]+)|\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+|\{[^{}]*\})\s*)?,?\s*\}/g)) {
      const id = r[2] ? idByName.get(r[2]) : Number(r[1]); const price = Number(r[3]);
      if (!id || !price || seen.has(id)) continue; seen.add(id);
      const jr = r[4] && /job\s*=\s*xi\.job\.([A-Z]+)[^}]*level\s*=\s*(\d+)/.exec(r[4]); if (jr) jobLv.push([jr[1], Number(jr[2])]);
      items.push(nation && r[4] && /^\d+$/.test(r[4]) ? [id, price, Number(r[4])] : [id, price]);
    }
    // 店を開く条件（getJobLevel(xi.job.○○) < ◯ なら閉じる）と、品ごとのジョブLv
    const open = /getJobLevel\(\s*xi\.job\.([A-Z]+)\s*\)\s*<\s*(\d+)/.exec(src);
    const job = open ? { job: open[1], open: Number(open[2]) } : null;
    const j = job || (jobLv.length ? { job: jobLv[0][0] } : null);
    if (j && jobLv.length) { const lv = jobLv.map(x => x[1]); j.min = Math.min(...lv); j.max = Math.max(...lv); }
    if (items.length) shops.push(j ? { z, npc, nation, job: j, items } : { z, npc, nation, items });
  }
};
await Promise.all(Array.from({ length: 8 }, work));
// ギルドの店（在庫と営業時間のある店。scripts/data/guild_shops.lua・2026-12-25）。NPCのいるエリアは src/guildshop_npcs.json
// 値段は在庫で変わる。毎日補充される品だけを、ふだんの在庫（targetStock）の時の値段で載せる（式は scripts/globals/guild_shops.lua の calcBuyPrice と同じ。外のウィキの値段と一致：蒸留水9・ポポトイモ36・セルビナミルク45）
{ const G = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'guildshop_npcs.json'), 'utf8')), t = await get('scripts/data/guild_shops.lua'), stock = new Map(), al = []; let cur = null;
  // 元データの holiday（休みの曜日）は出さない：2014年6月17日のバージョンアップで、ギルド・天晶堂・リンクシェル・チップの店の休みは全部無くなった（用語辞典 3563・3492・曜日の各記事、BG-Wiki 2014年。12/26）
  const cost = (b, f, m, s) => { if (f <= 0) return b; const k = 2 / 3 * f; return s <= k ? Math.floor(b * (125 - Math.floor(150 * s / f)) / 125) : Math.floor(b * (200 - Math.floor(100 * (s - k) / (m - k))) / 1000); };
  for (const l of t.split('\n')) { let m;
    if ((m = /^    \['([^']+)'\]/.exec(l))) { const a = /sharedStock = '([^']+)'/.exec(l); if (a) { al.push([m[1], a[1]]); cur = null; } else stock.set(m[1], cur = { items: [] }); continue; }
    if (!cur) continue;
    if ((m = /hours\s*=\s*\{\s*(\d+),\s*(\d+)/.exec(l))) cur.h = [Number(m[1]), Number(m[2])];
    if (!(m = /id = xi\.item\.([A-Z0-9_]+)/.exec(l)) || /hidden\s*=\s*true/.test(l)) continue;
    const g = k => { const x = new RegExp(k + '\\s*=\\s*([\\d.]+)').exec(l); return x ? Number(x[1]) : null; }, id = idByName.get(m[1]), mx = g('maxStock'), b = g('buyMax');
    if (id && b && !(g('restockRate') > 0)) (cur.no ||= []).push(id); // 入荷の無い品（誰かが売った時だけ並ぶ）。外のウィキから「買える」と足さないための一覧（src/wikiacq.mjs・2026-12-26）
    if (id && b && mx && g('restockRate') > 0) cur.items.push([id, cost(b, g('priceFloor') ?? mx * 3 / 4, mx, g('targetStock'))]); }
  for (const [n, a] of al) if (stock.has(a)) stock.set(n, stock.get(a));
  let n = 0; for (const [npc, s] of stock) { const p = G[npc]; if (!p) { console.log('ギルドの店：いる場所の分からないNPC', npc); continue; } if (!s.items.length) continue;
    for (const d of p.z) { const z = zoneIdByDir.get(d.toLowerCase().replace(/[^a-z0-9]/g, '')); if (z == null) continue; n++;
      shops.push({ z, npc: npc.replace(/_/g, ' '), nation: false, stock: true, items: s.items, ...(s.no ? { no: s.no } : {}), note: [(p.g ? p.g + 'ギルドの店' : p.s || '在庫のある店') + (p.c ? '（' + p.c + '）' : ''), s.h ? s.h[0] + '〜' + s.h[1] + '時' : '', '在庫が減ると高くなる'].filter(Boolean).join('・') }); } }
  console.log('ギルドの店（在庫つき）', n, '店'); if (n < 20) throw new Error('ギルドの店が少ない ' + n); }
// 表示用の注記（日本語）。地方名は src/mapsPage.mjs の地方の表と同じ呼び方
const REGION_JA = { RONFAURE: 'ロンフォール', ZULKHEIM: 'ザルクヘイム', NORVALLEN: 'ノルバレン', GUSTABERG: 'グスタベルグ', DERFLAND: 'デルフラント', SARUTABARUTA: 'サルタバルタ', KOLSHUSHU: 'コルシュシュ', ARAGONEU: 'アラゴーニュ', FAUREGANDI: 'フォルガンディ', VALDEAUNIA: 'バルドニア', QUFIM_ISLAND: 'クフィム', LITELOR: 'リ・テロア', KUZOTZ: 'クゾッツ', VOLLBOW: 'ヴォルボー', ELSHIMO_LOWLANDS: '低地エルシモ', ELSHIMO_UPLANDS: '高地エルシモ', TULIA: 'トゥー・リア', MOVALPOLOS: 'ムバルポロス', TAVNAZIAN_ARCHIPELAGO: 'タブナジア群島' };
const GUILD_JA = { WOODWORKING: '木工', SMITHING: '鍛冶', GOLDSMITHING: '彫金', CLOTHCRAFT: '裁縫', LEATHERCRAFT: '革細工', BONECRAFT: '骨細工', ALCHEMY: '錬金術', COOKING: '調理', FISHING: '釣り' };
const JOB_JA = { WAR: '戦士', MNK: 'モンク', WHM: '白魔道士', BLM: '黒魔道士', RDM: '赤魔道士', THF: 'シーフ', PLD: 'ナイト', DRK: '暗黒騎士', BST: '獣使い', BRD: '吟遊詩人', RNG: '狩人', SAM: '侍', NIN: '忍者', DRG: '竜騎士', SMN: '召喚士', BLU: '青魔道士', COR: 'コルセア', PUP: 'からくり士', DNC: '踊り子', SCH: '学者', GEO: '風水士', RUN: '魔導剣士' };
for (const s of shops) {
  if (s.stock) continue;
  if (s.region) s.note = (REGION_JA[s.region] || s.region) + '地方の店（その地方を自国が支配している時だけ）';
  else if (s.guild) s.note = (GUILD_JA[s.guild] || s.guild) + 'ギルドの店';
  else if (s.curio) s.note = 'よろず屋モーグリ（だいじなもの「星唄の煌めき」で品が増える）';
  else if (s.valeriano) s.note = 'ヴァレリアーノ一座（その国が国の順位1位の時だけ来る）';
  else if (s.celebratory) s.note = 'お祝いの品（花火など）の箱';
  else if (s.job) { const jn = JOB_JA[s.job.job] || s.job.job; s.note = [s.job.open ? `${jn}Lv${s.job.open}以上で開く店` : '', s.job.min ? `品は${jn}Lv${s.job.min}${s.job.max > s.job.min ? '〜' + s.job.max : ''}から` : ''].filter(Boolean).join('・'); }
}
shops.sort((a, b) => a.z - b.z || a.npc.localeCompare(b.npc));
if (shops.length > 50) fs.writeFileSync(path.join(DATA, 'shops.json'), JSON.stringify({ shops }));
console.log('お店', shops.length, '店', shops.reduce((s, x) => s + x.items.length, 0), '品');
