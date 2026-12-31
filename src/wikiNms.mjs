// LandSandBoat（data/mobs.json の nms）に無いNMを足す（2026-12-10 ボス「詳細は最悪足りなくても、項目は全部載せる勢いに」）。
// 元は FFXIclopedia（CC BY-SA 3.0）の Category:Notorious Monsters の各ページ（tools/nms/fetch.mjs → src/wiki_nms.json）。
// 12/10 はじめはアドゥリン以後（エリア番号 256 以上）と Sortie の〔Ｕ２〕だけ。同じ日に、アドゥリン以前のエリアにも広げた。
// 足さない物：同じエリアに同じ名前のNM（エミネンスの記録・名前の後ろの「(NM)」「(Dark Knight)」のような括弧書きの違いを含む）がある物、
//   期間限定のイベントだけで出る物（e）、今は出ない物（x）、NMが呼び出す手下（p）。
// 中身の分類（デュナミス・カンパニエ・ビシージなど＝そのエリアに常にいるNMではない物）は札（nmWikiKind）を付けて見分ける。
// mobsData を直す：nms[エリア] に名前を足し、nmWiki['エリア|名前'] = [落とす物のアイテム番号...]、nmWikiKind['エリア|名前'] = '札' を置く（地図ページで ※印・札・出典の注記に使う）
import fs from 'node:fs';
import path from 'node:path';
import { NY2 } from './contentnm.mjs';

// ウィキの地名の書き方 → data/zones.lua の英語名
const ZALIAS = {
  "outer ra'kaznar (u)": "outer ra'kaznar [u1]", "outer ra'kaznar (u1)": "outer ra'kaznar [u1]", "outer ra'kaznar (u2)": "outer ra'kaznar [u2]", "outer ra'kaznar (u3)": "outer ra'kaznar [u3]",
  'nyzul isle investigation': 'nyzul isle', 'mine shaft': 'mine shaft #2716', 'bibiki bay - purgonorgo isle': 'bibiki bay',
  'cs apollyon': 'apollyon', 'central apollyon': 'apollyon', 'ne apollyon': 'apollyon', 'nw apollyon': 'apollyon', 'se apollyon': 'apollyon', 'sw apollyon': 'apollyon',
};
// 形で当てる地名：エインヘリヤルの各部屋（Ortlinde's Chamber・Odin's Chamber など）＝ハザルム試験場、サルベージの「◯◯ Remnants II」＝その遺構、テメナスの各階
const ZPAT = [[/^[a-z]+'s chamber$/, 'hazhalm testing grounds'], [/^(.+ remnants) ii$/, '$1'], [/temenos/, 'temenos'], [/apollyon/, 'apollyon']];
// エリア自体がその中身の所（デュナミス・ナイズル島・遺構・ハザルム試験場・リンバス）は札を付けない（どれも同じになるので）
const KIND_JA = { dyn: 'デュナミス', camp: 'カンパニエ', salv: 'サルベージ', einh: 'エインヘリヤル', meeb: 'ミーブルバローズ', vw: 'ヴォイドウォッチ', unity: 'ユニティ', quest: 'クエスト', mis: 'ミッション', fov: 'フィールド・オブ・ヴァラー', reive: 'レイヴ', legion: 'レギオン', skir: 'スカーム', delve: 'メナスインスペクター' };
// デュナミス・サルベージ・エインヘリヤルの分類のあるページ（Chigoe・Imp・Leech のような種族のページを含む）は、その中身のエリアだけに足す。
// ほかのエリアに書かれているのは普通のモンスターとしての生息地なので（12/10 調べ：Chigoe がロランベリー耕地〔Ｓ〕など7エリアにNMとして出てしまった）
const KIND_ZONE = { dyn: /^dynamis/, salv: /remnants/, einh: /hazhalm/ };
const KIND_ORDER = ['dyn', 'camp', 'salv', 'einh', 'meeb', 'vw', 'reive', 'legion', 'skir', 'delve', 'mis', 'quest', 'unity', 'fov'];

// ウィキの記事名と元データでつづりが1〜2字違うだけの、同じエリアの同じNM（2行に割れていた・2026-12-27）。上の2体は FF11用語辞典（20775 と「あの頃のことは……」の記事）も元データと同じつづり
const SPELL = { 'Ashtaerth the Gallvexed': 'Ashtaerh the Gallvexed', 'Rainbringer Vjatvot': 'Rainbringer Yjatvot',
  // 単数・複数の違い（満月の泉のミッションの分身・リリスが呼ぶ足かせ）と、麒麟が呼ぶ玄武のつづり違い（2026-12-27）
  'Clone of Flame': 'Clone of Flames', 'Clone of Torrent': 'Clone of Torrents', 'Clone of Light': 'Clone of Lights', 'Elemental Gyve': 'Elemental Gyves', 'Xuan Wa': 'Xuan Wu' };

export function addWikiNms(mobsData, { ROOT, items, zones, mobName = n => n }) {
  const f = path.join(ROOT, 'src', 'wiki_nms.json');
  mobsData.nmWiki = {}; mobsData.nmWikiKind = {};
  if (!fs.existsSync(f) || !mobsData.nms) return 0;
  const W = JSON.parse(fs.readFileSync(f, 'utf8'));
  // ナイズル島未開領域のボスと「敵のヘッド」は、ウィキの記事のエリアの欄が読めず、どこにも出ていなかった（2026-12-27。用語辞典 26165・FFXIclopedia「Nyzul Isle Uncharted Area Survey」）
  for (const n of [...NY2.boss.flatMap(r => r[1].map(b => b[0])), ...NY2.head.flatMap(r => r[1].split('・'))]) if (W[n] && !W[n].z.length) W[n].z = ['Nyzul Isle'];
  // NMの記事の戦利品の欄に抜けていて、品の記事には「落とす」とある物（十姉妹・2026-12-28。FFXIclopedia「Jushimatsu」）。wiki_nms.json は取り直すと消えるので、ここで足す
  for (const [n, zn, d] of [['Muyingwa', 'Cirdas Caverns (U)', 'Jushimatsu']]) { const r = ((W[n] || {}).d || []).find(x => x[0] === zn); if (r && !r[1].includes(d)) r[1].push(d); }
  // 裏世界のふつうの石像3体（2026-12-28）。FFXIclopedia の記事が Notorious Monsters の分類に入っていないので、取り込みから漏れていた。
  // 足すのは、FFXIclopedia の記事と元データ（mobsData.drops）の両方に居るエリアだけ。戦利品は元データにある物だけ（Avatar Icon は、FFXIclopedia だと砂だけを落とす事になっていて、用語辞典の「石像」とも合わない）
  { const D = ['Dynamis - Valkurm', 'Dynamis - Buburimu', 'Dynamis - Qufim'], B = 'Dynamis - Beaucedine', coin = ['Gold Beastcoin', 'Mythril Beastcoin'], stone = ['Sparkling Stone', 'Infinity Core'], G = "Ginuva's Theory";
    for (const [n, job, c, city, dream] of [['Adamantking Effigy', 'Warrior', 'One Byne Bill', 'Dynamis - Bastok', D], ['Avatar Icon', 'Black Mage', 'Tukuku Whiteshell', 'Dynamis - Windurst', []], ['Serjeant Tombstone', 'Black Mage', 'Ordelle Bronzepiece', "Dynamis - San d'Oria", []]])
      if (!W[n]) W[n] = { z: [city, B, ...dream], d: [[city, [...coin, c, ...stone]], [B, [...coin, c, ...stone, G]], ...dream.map(z => [z, [...coin, c, G]])], job, fam: 'Statue', k: ['dyn'] }; }
  // FFXIclopedia の Notorious Monsters の分類に入っていないので取り込まれず、落とす物が抜けていた NM（2026-12-31。FFXIclopedia と BG Wiki の両方の記事にある品だけ）。アビセアの型紙と、ヴォイドウォッチの Sabotender Campeador（用語辞典も同じ）
  { const S = (p, l) => l.map(x => x + ' Seal: ' + p), T = 'Abyssea - ';
    for (const [n, z, d] of [['Aggressor Antlion', T + 'Attohwa', S('Head', ["Caller's", 'Goetia', "Aoidos'", 'Cirque'])], ['Amun', T + 'Attohwa', S('Head', ['Tantra', 'Iga', "Navarch's", 'Creed'])], ['Warbler', T + 'Attohwa', S('Head', ['Ferine', "Estoqueur's", "Savant's", 'Sylvan'])],
      ['Athamas', T + 'Misareaux', S('Legs', ['Charis', 'Iga', "Raider's", 'Tantra'])], ['Avalerion', T + 'Misareaux', S('Legs', ["Lancer's", "Aoidos'", "Savant's", 'Tantra'])], ['Flame Skimmer', T + 'Misareaux', S('Legs', ["Caller's", 'Cirque', 'Ferine', "Navarch's"])], ['Shaula', T + 'Altepa', S('Body', ["Raider's", "Lancer's", 'Orison', 'Sylvan'])],
      ['Blanga', T + 'Uleguerand', S('Body', ['Creed', "Aoidos'", 'Sylvan', "Raider's"])], ['Dhorme Khimaira', T + 'Uleguerand', S('Body', ["Ravager's", 'Mavi', 'Bale', "Savant's"])], ['Upas-Kamuy', T + 'Uleguerand', S('Hands', ['Sylvan', 'Creed', "Aoidos'", 'Mavi'])], ['Yaguarogui', T + 'Uleguerand', S('Body', ['Orison', "Estoqueur's", 'Iga', "Caller's"])],
      ['Sabotender Campeador', 'Western Altepa Desert', ['Psychist Shield', "Savateur's Gaiters", 'Silver Mirror']],
      // ナイズル島のキマイラ（60・80・100層のボス）：記事にサルベージの分類も付いていて、下の KIND_ZONE で飛ばされていた
      ['Khimaira (Nyzul Isle)', 'Nyzul Isle', ['Askar Manopolas', 'Denali Wristbands', 'Goliard Cuffs', 'Askar Korazin', 'Denali Jacket', 'Goliard Saio', 'Askar Zucchetto', 'Denali Bonnet', 'Goliard Chapeau']]]) if (!W[n]) W[n] = { z: [z], d: [[z, d]] }; }
  const low = s => String(s || '').trim().toLowerCase();
  const znorm = s => { let k = low(s).replace(/#/g, ''); k = ZALIAS[k] || k; for (const [re, to] of ZPAT) if (re.test(k)) { k = k.replace(re, to); break; } return k.replace(/\s*\(([a-z]\d?)\)$/, ' [$1]').replace(/^the /, '').replace(/['’]/g, ''); };
  const zoneBy = new Map(); for (const z of zones.values()) if (z.en && z.ja && z.ja !== 'unknown' && !zoneBy.has(znorm(z.en))) zoneBy.set(znorm(z.en), z.id);
  const zen = id => low((zones.get(id) || {}).en);
  const itemBy = new Map(); for (const it of items.values()) if (it.ja && it.ja !== '.' && it.category !== 'Gil') for (const k of [it.en, it.enl]) if (k && !itemBy.has(low(k))) itemBy.set(low(k), it.id);
  // 記号の違い（Rem's Tale Chapter 5 ⇔ Rem's Tale, Chapter 5）・後ろの (Item) (Card)・ウィキのつづり間違いで引けず、戦利品が黙って落ちていた約50件（2026-12-27）
  const DFIX = { 'antares (club)': 'antares', 'aqreaqa bomblet': 'aqreqaq bomblet', 'pelucid stone': 'pellucid stone', "artemis' medal": "artemis's medal", "titan's baselard": "titan's baselarde", 'dobson bandanna': 'dobson bandana', 'gazu bracelet': 'gazu bracelets', 'gazu bracelet +1': 'gazu bracelets +1', 'kholomodumo hide': "kholomodumo's hide", "velionis' bone": "velionis's bone", "zareehkl's neckpiece": "zareekhl's neckpiece", romphaia: 'rhomphaia', 'lamia armlet': 'lamian armlet', 'heavy metal plate': 'plate of heavy metal', 'linen purse (alexandrite)': 'linen coin purse', 'cotton purse (alexandrite)': 'cotton coin purse' };
  const sym = s => low(s).replace(/ \((?:item|weapon)\)$/, '').replace(/ \(card\)$/, ' card').replace(/[^a-z0-9+]/g, ''), symBy = new Map();
  for (const it of items.values()) if (it.ja && it.ja !== '.' && it.category !== 'Gil') for (const k of [it.en, it.enl]) { const q = k && sym(k); if (q) symBy.set(q, symBy.has(q) && symBy.get(q) !== it.id ? 0 : it.id); } // 2品に当たる名前は使わない
  let fixed = 0; const dropId = d => { const id = itemBy.get(low(d)); if (id) return id; const x = itemBy.get(DFIX[low(d)]) || symBy.get(sym(d)); if (x) fixed++; return x; };
  // 名前の突き合わせ：大文字・記号・後ろの括弧書き（(NM)・(Dark Knight)・(S) など）の違いは同じNMとみなす
  const nk = s => low(mobName(String(s).replace(/\s*\([^)]*\)\s*$/, ''))).replace(/[^a-z0-9]/g, '');
  const have = new Map(); const add = (z, n) => { if (!have.has(+z)) have.set(+z, new Set()); have.get(+z).add(nk(n)); };
  for (const [z, l] of Object.entries(mobsData.nms)) for (const n of l) add(z, n);
  for (const [, n, zs] of mobsData.roe || []) for (const z of zs) add(z, n);
  // ウィキのドロップをアイテムのページの「ドロップ」（mobsData.drops）にも入れる（2026-12-11 常駐・Addness 62ef583c）。
  // それまでは地図のページ用（nmWiki）だけで、LSB にもういるNMはドロップごと飛ばしていた＝ウィキにだけドロップがある品 約1,500品の入手方法が空だった。
  // 形は LSB と同じ [敵の名前, エリア, 出やすさ, NM=1] に、5番目に 'w'（外のウィキから）。出やすさはウィキに無いので空。LSB に同じ敵・エリアがあれば足さない。
  const lsbName = new Map(); for (const [z, l] of Object.entries(mobsData.nms)) for (const n of l) { const kk = +z + '|' + nk(n); if (!lsbName.has(kk)) lsbName.set(kk, n); }
  // レベルの突き合わせ（2026-12-25）：LSB のNMのレベルが、ウィキの同じ名前・同じエリアのレベルと4以上離れている時は、両方を出せるように lvw（ウィキの値）を付ける
  { const byK = new Map(); for (const [key, v] of Object.entries(mobsData.nmInfo || {})) { const i = key.indexOf('|'); byK.set(key.slice(0, i) + '|' + nk(key.slice(i + 1)), v); } let far = 0, ok = 0;
    for (const [t, o] of Object.entries(W)) for (const [zn, l] of Object.entries(o.lv || {})) { const v = byK.get(zoneBy.get(znorm(zn)) + '|' + nk(t)); if (!v || !v.lv || !l) continue; const [c, d] = Array.isArray(l) ? l : [l, l]; if (!(c > 0 && d > 0)) continue; if (v.lv[0] - d > 3 || c - v.lv[1] > 3) { v.lvw = [c, d]; far++; } else ok++; }
    console.log('NMのレベルをウィキと突き合わせ：合う', ok, '離れている', far); if (ok < far * 3) throw new Error('NMのレベルがウィキと合わない物が多すぎる：合う' + ok + '・離れている' + far); }
  mobsData.drops = mobsData.drops || {};
  const dropHave = new Map();
  const addDrop = (id, n, z) => {
    if (!dropHave.has(id)) dropHave.set(id, new Set((mobsData.drops[id] || []).map(([m, zz]) => +zz + '|' + nk(m))));
    const s = dropHave.get(id), dk = +z + '|' + nk(n); if (s.has(dk)) return; s.add(dk);
    (mobsData.drops[id] = mobsData.drops[id] || []).push([lsbName.get(dk) || n, +z, '', 1, 'w']);
  };
  let added = 0, infoAdded = 0;
  // ウィキのジョブ（Warrior・WAR・RUN/DRK）→ LSB の書き方（war）。最初の1つだけ。分からない物（Varies・???）は出さない
  const JOBS = { warrior: 'war', monk: 'mnk', 'white mage': 'whm', 'black mage': 'blm', 'red mage': 'rdm', thief: 'thf', paladin: 'pld', 'dark knight': 'drk', beastmaster: 'bst', bard: 'brd', ranger: 'rng', samurai: 'sam', ninja: 'nin', dragoon: 'drg', summoner: 'smn', 'blue mage': 'blu', corsair: 'cor', puppetmaster: 'pup', dancer: 'dnc', scholar: 'sch', geomancer: 'geo', 'rune fencer': 'run' };
  const jobOf = s => { const f = low(String(s || '').split('/')[0]); if (JOBS[f]) return JOBS[f]; return Object.values(JOBS).includes(f) ? f : ''; };
  // ウィキの系統（Quadav・Orcs・Slimes・Magic Pot）→ src/mob_families.json の系統の鍵（quadav・orc・slime・magic_pot）。当たらない物は出さない
  const FAM = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'mob_families.json'), 'utf8')).fam || {}));
  // ウィキの系統の呼び名が、こちらの鍵と違う物（2026-12-31）。鍵は、同じ系統の NM に元データが使っている物
  const FALIAS = { opoopo: 'opo_opo', sabotender: 'cactaur', kindred: 'demon', moblin: 'goblin', simulacrum: 'statue', simulacra: 'statue', bat_trio: 'flock_bat', giant_bat: 'bat', merrow: 'lamiae', lamia: 'lamiae', mamool_ja_knight: 'mamool_ja', toad: 'frog', tauri: 'taurus', roc: 'greater_bird', shadow_lord: 'shadow_lord' };
  const famOf = s => { const b = low(s).replace(/[^a-z ]/g, '').trim().replace(/ +/g, '_'); if (!b) return ''; for (const c of [b, b.replace(/ies$/, 'y'), b.replace(/es$/, ''), b.replace(/s$/, '')]) { if (FAM.has(c)) return c; if (FALIAS[c]) return FALIAS[c]; } return ''; };
  for (const [title, o] of Object.entries(W).sort((a, b) => a[0].localeCompare(b[0]))) {
    if (o.e || o.x || o.p) continue;
    // 表に出す名前：後ろの括弧書き（ウィキがページを分けるための「(NM)」「(Monster)」など）を外す
    const name0 = title.replace(/\s*\([^)]*\)\s*$/, '').trim(), name = SPELL[name0] || name0;
    for (const [zn, drops] of o.d) {
      let z = zoneBy.get(znorm(zn));
      // Sortie のNM（Aita・Leshonn など）はウィキでは Delve と同じ「Outer Ra'Kaznar (U)」。〔Ｕ２〕に置く
      if (o.s && /^outer ra'kaznar \(u\d?\)$/i.test(zn.trim())) z = 133;
      if (z == null) continue;
      if (Object.entries(KIND_ZONE).some(([c, re]) => (o.k || []).includes(c) && !re.test(zen(z)))) continue;
      const k = z + '|' + name;
      // LSB（か先に足した別の書き方）にもういるNM：表には足さず、ドロップだけアイテムのページへ
      const hv = have.get(z) || new Set(), known = !(k in mobsData.nmWiki) && (hv.has(nk(name)) || (name.includes(', ') && name.split(', ').every(n => hv.has(nk(n))))); // 「Bucca, Puca, Alpluachra」のように3体を1つの記事にした物は、3体とも居れば足さない（2026-12-27）
      if (!(k in mobsData.nmWiki) && !known) {
        (mobsData.nms[z] = mobsData.nms[z] || []).push(name); add(z, name); added++;
        mobsData.nmWiki[k] = [];
        // 札：ビシージ（アルザビ）・中身の分類。エリアの名前がその中身の所（Dynamis - ◯◯ など）は付けない
        const ze = zen(z); let kind = '';
        if (z === 48) kind = 'ビシージ';
        else for (const c of KIND_ORDER) if ((o.k || []).includes(c)) { kind = KIND_JA[c]; break; }
        if ((kind === 'デュナミス' && /^dynamis/.test(ze)) || (kind === 'サルベージ' && /remnants/.test(ze)) || (kind === 'エインヘリヤル' && /hazhalm/.test(ze))) kind = '';
        if (kind) mobsData.nmWikiKind[k] = kind;
        // NMの中身（2026-12-15 常駐・fc1958b6）：LSB に無いNMにも、ウィキの表のレベル・ジョブ・系統・称号を地図のページで出す（形は src/fetch_mobs.mjs の nmInfo と同じ）
        const info = {};
        const lv = (o.lv || {})[zn]; if (lv) info.lv = lv;
        const jb = jobOf(o.job); if (jb) info.job = [jb];
        const fm = famOf(o.fam); if (fm) info.fam = fm;
        if (o.ti) info.ti = o.ti;
        if (o.sp) info.wsp = o.sp; if (o.rt) info.wrt = o.rt; // 湧き方（tools/nms/spawn.mjs・12/15）
        if (Object.keys(info).length) { mobsData.nmInfo = mobsData.nmInfo || {}; if (!mobsData.nmInfo[k]) { mobsData.nmInfo[k] = info; infoAdded++; } }
      }
      for (const d of drops) {
        const id = dropId(d); if (!id) continue;
        if (!known && !mobsData.nmWiki[k].includes(id)) mobsData.nmWiki[k].push(id);
        for (const n of known && name.includes(', ') ? name.split(', ') : [name]) addDrop(id, n, z);
      }
    }
  }
  // ジョブ・系統が空の NM を、FFXIclopedia と BG Wiki の両方が同じ値の物だけ埋める（src/nm_fill.json・2026-12-31）。先にある値は変えない
  { const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'nm_fill.json'), 'utf8')), at = new Map(); let filled = 0;
    for (const k of Object.keys(mobsData.nmInfo || {})) { const i = k.indexOf('|'), q = k.slice(0, i) + '|' + nk(k.slice(i + 1)); if (!at.has(q)) at.set(q, []); at.get(q).push(k); }
    for (const f of ['job', 'fam']) for (const [val, l] of Object.entries(F[f])) for (const x of l) { const i = x.indexOf('|'), z = x.slice(0, i), q = z + '|' + nk(x.slice(i + 1)); if (!(have.get(+z) || new Set()).has(nk(x.slice(i + 1)))) continue;
      if (!at.has(q)) { mobsData.nmInfo[x] = {}; at.set(q, [x]); } for (const k of at.get(q)) if (!mobsData.nmInfo[k][f]) { mobsData.nmInfo[k][f] = f === 'job' ? [val] : val; filled++; } }
    console.log('空のジョブ・系統を埋めた', filled); }
  console.log('NMの戦利品：名前の書き方が違う物をつないだ', fixed);
  return added;
}
