// 上位バトルフィールドの一覧の元を作る → src/hightier.json（印章BFの★の部屋の戦利品は src/sealbf.json にも入れる）
// 使い方：node tools/nmlist/hightier.mjs <用語辞典の記事 30383.html・33938.html を置いたフォルダ>
// 部屋・だいじなもの・メリットポイント・場所・ボス＝FF11用語辞典の表、戦利品＝品のページの入手方法（src/obtain.json・FFXIclopedia）に「★部屋の名前」とある物
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from '../../src/lua.mjs';
import { tables } from './table.mjs';
const D = process.argv[2], items = readLua('data/items.lua'), O = JSON.parse(fs.readFileSync('src/obtain.json', 'utf8')), ki = new Map([...readLua('data/key_items.lua').values()].map(k => [k.ja, k.id]));
const EN = { 'アーク・ガーディアン1': 'Ark Angels 1', 'アーク・ガーディアン2': 'Ark Angels 2', 'アーク・ガーディアン3': 'Ark Angels 3', 'アーク・ガーディアン4': 'Ark Angels 4', 'アーク・ガーディアン5': 'Ark Angels 5', デルクフの塔再び: "Return to Delkfutt's Tower", 宿星の座: 'The Celestial Nexus', 猛き者たちよ: 'The Savage', 武士道とは: "The Warrior's Path", 少女の傀儡: 'Puppet in Peril', 亡国の遺産: 'Legacy of the Lost', ランク5ミッション: 'The Shadow Lord', 向かい風: 'Head Wind', '畏れよ、我を': 'One to be Feared', 暁: 'Dawn', 翼もつ女神: 'Maiden of the Dusk', 神竜: 'The Wyrm God', 勾玉の輝き: "The Orb's Radiance", '天よ聴け 魂の返歌': 'Ode of Life Bestowing', 神威: 'Divine Might',
  火の試練: 'Trial by Fire', 氷の試練: 'Trial by Ice', 風の試練: 'Trial by Wind', 土の試練: 'Trial by Earth', 雷の試練: 'Trial by Lightning', 水の試練: 'Trial by Water', 月の導き: 'The Moonlit Path', 笑み曲ぐ夢魔と: 'Waking Dreams', 神在月: 'Waking the Beast', 修羅の道: 'A Stygian Pact', '暁よりの使者、再び': 'Champion of the Dawn', 白き神: 'Divine Interference' };
const EN2 = { 地獄の尻尾: 'Tails of Woe', 地竜大王: "The Worm's Turn", 居候妖精: 'Steamed Sprouts', 人形工房: 'Factory Rejects', 潜行特務隊: 'Amphibian Assault', 特命介錯人: 'Jungle Boogymen', 蒼の血族: 'Kindred Spirits', 攻城剛力組: 'Demolition Squad', ドーフェ兄弟: "Brothers D'Aurphe", 第11軍団独立支隊: 'Legion XI Comitatensis', 八つ裂き旅団: 'Dismemberment Brigade', 鉄甲突撃隊: 'Grimshell Shocktroopers', 天誅六人衆: 'Divine Punishers' };
const key = s => s.toLowerCase().replace(/^the /, '').replace(/ark angels? /, 'ark angels ').replace(/\b(hm|tt|mr|ev|gk)\b/, m => ({ hm: 1, tt: 2, mr: 3, ev: 4, gk: 5 })[m]).replace(/\biii\b/, '3').replace(/\bii\b/, '2').replace(/\biv\b/, '4').replace(/\bi$/, '1').replace(/\bv$/, '5').replace('maiden of dusk', 'maiden of the dusk').replace(/[^a-z0-9]/g, '');
const L = new Map(), un = new Set(), all = new Set([...Object.values(EN), ...Object.values(EN2)].map(key));
for (const [id, secs] of Object.entries(O)) for (const [h, lines] of secs) { if (/event|campaign/i.test(h)) continue; for (const l of lines) for (const m of l.matchAll(/★\s*([^\[\]|"(<:]+)/g)) { const k = key(m[1].trim()); if (/during the/i.test(l)) continue; if (!all.has(k)) { un.add(m[1].trim()); continue; } if (!L.has(k)) L.set(k, new Set()); L.get(k).add(+id); } }
// 見出しが High-Tier Mission Battlefield の節は、★の無い書き方（[[Ark Angel HM]]・[[Divine Might II]]・[[Maiden of the Dusk (…)]]）も読む
const put = (k, id) => { if (!L.has(k)) L.set(k, new Set()); L.get(k).add(+id); }, plain = Object.values(EN).filter(e => !/^Ark/.test(e));
for (const [id, secs] of Object.entries(O)) for (const [h, lines] of secs) { if (!/High-Tier Mission Battlefield/i.test(h)) continue; for (const l of lines) { if (/during the|campaign/i.test(l)) continue;
  for (const m of l.matchAll(/Ark Angel (HM|TT|MR|EV|GK)/g)) put(key('Ark Angel ' + m[1]), id); if (/Divine Might/.test(l)) put(key('Divine Might'), id); for (const e of plain) if (l.includes('[[' + e) || l.includes('★' + e)) put(key(e), id); } }
const loot = en => [...(L.get(key(en)) || [])].sort((a, b) => a - b), rows = [];
const clean = c => (c || []).map(s => s.replace(/注釈\d+.*$/, '').trim()).filter(s => s && !/バージョンアップ/.test(s));
const add = (kind, r, o) => { const ja = r[0][0].replace(/^★/, ''), en = EN[ja]; if (!en) throw new Error('英語名が無い ' + ja); const kn = 'ファントムクォーツ' + clean(r[1]).join('').replace('ファントムクォーツ', ''), k = ki.get(kn); if (!k) throw new Error('だいじなもの ' + kn); rows.push({ kind, ja, en, ki: k, mp: +clean(r[2])[0], ...o, loot: loot(en) }); };
const A = tables(fs.readFileSync(path.join(D, '30383.html'), 'utf8')), B = tables(fs.readFileSync(path.join(D, '33938.html'), 'utf8'));
for (const [i, n] of [[0, 6], [1, 18]]) for (const r of A[i].rows) if (/^★/.test(r[0][0])) { const z = clean(r[3]); add('ミッション', r, { zone: z[0], sub: z.slice(1).join('').replace(/[（）]/g, ''), hp: clean(r[4]).join(''), boss: clean(r[5]), n }); }
for (const r of B[0].rows) if (/^★/.test(r[0][0])) add('召喚獣', r, { zone: clean(r[3])[0], sub: '', hp: '', boss: clean(r[4]), n: 6 });
const titles = {}; for (const T of [A, B]) for (const t of T) for (const r of t.rows) if (/^★/.test(r[0][0]) && r.length === 3) titles[r[0][0].slice(1)] = (T === A ? r[1][0] : r[2][0]);
for (const r of rows) r.title = titles[r.ja] || '';
fs.writeFileSync('src/hightier.json', '[\n' + rows.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log(rows.length, '戦利品なし', rows.filter(r => !r.loot.length).map(r => r.ja), '称号なし', rows.filter(r => !r.title).map(r => r.ja), '当てはめられない★', [...un]);
for (const r of rows) console.log(r.ja, r.ki, r.mp, r.zone, r.sub, r.hp, r.boss.join('/'), '|', r.loot.map(i => (items.get(i) || {}).ja).join('・'));
const S = JSON.parse(fs.readFileSync('src/sealbf.json', 'utf8')); let f = 0; for (const r of S) { const n = r.ja.replace(/^★/, ''); if (!/^★/.test(r.ja) || !EN2[n]) continue; const l = loot(EN2[n]); console.log('印章', r.ja, r.en, '今', r.loot.length, '→', l.map(i => items.get(i).ja).join('・')); if (l.length && !r.loot.length) { r.loot = l; r.src = 2; f++; } }
if (process.argv[3] === '--seal') { const raw = fs.readFileSync('src/sealbf.json', 'utf8'); fs.writeFileSync('src/sealbf.json', raw.startsWith('[\n') ? '[\n' + S.map(x => JSON.stringify(x)).join(',\n') + '\n]\n' : JSON.stringify(S)); } console.log('印章BFに足せる部屋', f, '残り', S.filter(r => !r.loot.length).map(r => r.ja));
