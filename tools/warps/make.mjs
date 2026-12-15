// src/warps.json を作り直す（リポジトリ直下で node tools/warps/make.mjs）。2026-12-16 クロド
// どのエリアの何番があるか＝有志が公開しているゲームのデータ（GPLv3）の homepoint.lua・survival_guide_map.lua。
// マス目・地図の番号・(A)(E)(M) の印・地方の分け方＝FF11用語辞典 16739（Home Point）・30094（Survival Guide）の一覧。
// 両方にあるエリア・番号だけを載せ、合わない物は最後に書き出す（黙って落とさない）。
// 形：{ hp: [[地方, エリア番号, 番号, 印, 地図の番号, マス目]], sg: [[地方, エリア番号, 地図の番号, マス目]] }
import fs from 'fs';
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/scripts/';
const get = async u => { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); };
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const zid = new Map([...(await get(RAW.replace('scripts/', 'sql/') + 'zone_settings.sql')).matchAll(/^INSERT INTO `zone_settings` VALUES \((\d+),'[^']*',\d+,'([^']+)'\)/gm)].map(m => [norm(m[2]), +m[1]]));
const byJa = new Map([...fs.readFileSync('data/zones.lua', 'utf8').matchAll(/\[(\d+)\] = \{id=\d+,en="[^"]*",ja="([^"]*)"/g)].filter(m => m[2] !== 'unknown').map(m => [m[2], +m[1]]));
const ja = new Map([...byJa].map(([n, z]) => [z, n]));
const gameHp = new Set(), gameSg = new Set();
for (const m of (await get(RAW + 'globals/homepoint.lua')).matchAll(/xi\.zone\.([A-Z0-9_]+)\s*\}\s*\}\s*,?\s*--.*?#(\d+)/g)) gameHp.add(zid.get(norm(m[1])) + '#' + m[2]);
for (const m of (await get(RAW + 'globals/teleports/survival_guide_map.lua')).matchAll(/zoneId\s*=\s*xi\.zone\.([A-Z0-9_]+)/g)) gameSg.add(zid.get(norm(m[1])));
const lines = async id => (await get(`https://wiki.ffo.jp/html/${id}.html`)).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<br\s*\/?>/g, '\n').replace(/<\/(p|li|h\d|tr|td|th|div|dt|dd)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').split('\n').map(s => s.trim()).filter(Boolean);
const G = /^\(([A-Z]-\d+|\?-\?)\)$/, MAP = /MAP\[(\d+)\]/;
// 一覧の行を読む。エリアの行の1つ前が、エリアの名前でも座標でも備考でもない短い行なら地方の名前
const read = async (id, from, regions) => {
  const L = await lines(id), out = []; let a = L.lastIndexOf(from), reg = '', zone = 0, num = '';
  for (let i = a + 1; i < L.length && L[i] !== '歴史' && L[i] !== '利用のメリット'; i++) {
    const s = L[i];
    if (regions.has(s) || /(王国|共和国|連邦|大公国|侯国|地方|諸島|戦線|傭兵団領|蕃国|群島)$/.test(s)) { reg = s; continue; }
    if (byJa.has(s)) { zone = byJa.get(s); num = ''; continue; }
    const n = /^#(\d)(?:\(([AEM])\))?$/.exec(s); if (n) { num = [n[1], n[2] || '']; continue; }
    const g = G.exec(s); if (g && zone) { const mp = MAP.exec(L[i + 1] || ''); out.push([reg, zone, num, mp ? +mp[1] : 0, g[1] === '?-?' ? '' : g[1]]); }
  }
  return out;
};
const REG = new Set(['ロンフォール', 'ザルクヘイム', 'ノルバレン', 'グスタベルグ', 'デルフラント', 'サルタバルタ', 'コルシュシュ', 'アラゴーニュ', 'フォルガンディ', 'バルドニア', 'クフィム', 'リ・テロア', 'クゾッツ', 'ヴォルボー', '低地エルシモ', '高地エルシモ', 'トゥー・リア', 'ムバルポロス', 'ルモリア', 'ラ・カザナル', 'ウルブカ大陸']);
const hp = (await read(16739, '備考', REG)).filter(x => x[2]).map(([r, z, n, mp, g]) => [r, z, +n[0], n[1], mp, g]);
const sg = (await read(30094, '実装日', REG)).map(([r, z, , mp, g]) => [r, z, mp, g]);
const inHp = new Set(hp.map(x => x[1] + '#' + x[2])), inSg = new Set(sg.map(x => x[1]));
const nm = k => { const [z, n] = String(k).split('#'); return (ja.get(+z) || z) + (n ? '#' + n : ''); };
console.log('辞典に無い', [...gameHp].filter(k => !inHp.has(k)).map(nm), [...gameSg].filter(k => !inSg.has(k)).map(nm));
console.log('データに無い', [...inHp].filter(k => !gameHp.has(k)).map(nm), [...inSg].filter(k => !gameSg.has(k)).map(nm));
const out = { hp: hp.filter(x => gameHp.has(x[1] + '#' + x[2])), sg: sg.filter(x => gameSg.has(x[1])) };
fs.writeFileSync('src/warps.json', JSON.stringify(out));
console.log('HP', out.hp.length, '/', gameHp.size, 'SG', out.sg.length, '/', gameSg.size, '地方', [...new Set([...out.hp, ...out.sg].map(x => x[0]))].join(' '));
