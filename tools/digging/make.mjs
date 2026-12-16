// src/digging.json を作り直す（リポジトリ直下で node tools/digging/make.mjs）。2026-12-17 クロド
// チョコボの穴掘りで掘れる物：FF11用語辞典「チョコボの穴掘り（エリアデータ）」（35727）の表を、ゲームのデータ（data/zones.lua・items.lua）の名前で番号に直す。
// 照らし合わせ：有志の元データ（GPLv3）の穴掘りの表にある品が、辞典の同じエリアにもあるかを数えて出す（載せるのは辞典の物だけ）。出やすさは載せない。
import fs from 'fs';
const UA = { 'User-Agent': 'Mozilla/5.0' }, get = async u => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); };
const load = f => { const m = new Map(); for (const x of fs.readFileSync('data/' + f, 'utf8').matchAll(/\[(\d+)\] = \{id=\d+,en="(?:[^"\\]|\\.)*",ja="([^"]*)"/g)) { if (!m.has(x[2])) m.set(x[2], []); m.get(x[2]).push(+x[1]); } return m; };
const Z = load('zones.lua'), I = load('items.lua');
const t = (await get('https://wiki.ffo.jp/html/35727.html')).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<br\s*\/?>/g, '\n').replace(/<\/(td|th)>/g, ' | ').replace(/<\/(p|li|h\d|tr|div|dt|dd)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').split('\n').map(s => s.trim()).filter(Boolean).join('\n');
const miss = new Set(), multi = new Set(), ROM = ['I', 'II', 'III', 'IV', 'V'];
const one = raw => { // 「名前(注)」「名前III～V」→ [[名前, 番号, 注]…]
  const m = /^(.*?)(?:[(（]([^)）]*)[)）])?$/.exec(raw.trim()), nt = (m[2] || '').replace(/^極低確率.*/, '極めて低い確率'), r = /^(.*?)([IV]+)～([IV]+)$/.exec(m[1]);
  const ns = r ? ROM.slice(ROM.indexOf(r[2]), ROM.indexOf(r[3]) + 1).map(x => r[1] + x) : [m[1]];
  return ns.flatMap(n => { const id = I.get(n); if (!id) { miss.add(n); return []; } if (id.length > 1) multi.add(n + '=' + id); return [[n, id[0], nt]]; });
};
const clean = s => s.replace(/[(（].*$/, '').trim(), yes = s => s.includes('○') ? 1 : s.includes('塊') ? 2 : s.includes('-') ? 0 : -1; // -1＝表が空欄（未確認）
const zones = [];
let g = '';
const GRP = { 'オリジナルエリア': 'オリジナル', 'ジラートエリア': 'ジラート', 'プロマシアエリア': 'プロマシア', 'アトルガンエリア': 'アトルガン', 'アルタナエリア': 'アルタナ', 'アドゥリンエリア': 'アドゥリン' };
const L = t.split('\n');
for (let i = 0; i < L.length; i++) {
  if (GRP[L[i]]) { g = GRP[L[i]]; continue; }
  const a = /^(\S+) \| (\S.*)$/.exec(L[i]), b = L[i + 2] && /^(.+?) \| (.+?、.+?) \| (.*)$/.exec(L[i + 2]);
  if (!a || !b || !/系/.test(a[2]) || !/系/.test(L[i + 1])) continue;
  const z = Z.get(a[1]); if (!z) { miss.add('エリア：' + a[1]); continue; }
  const f = b[3].split('|').map(s => s.trim()), nm = /^謎の|^氷の石印/.test(b[1]) ? one(b[1]) : [];
  zones.push({ z: z[0], n: a[1], g, items: b[2].split('、').flatMap(one), burrow: clean(a[2]), bore: clean(L[i + 1]), night: nm, crystal: yes(f[0]), ore: yes(f[1]), gem: yes(f[2]) });
  i += 2;
}
const sets = {};
for (const l of L) { const m = /^((?:鉱石|原木|布材|骨材|獣人貨幣|キノコ|種|食材|クリスタル)系\d?)(?:[(（][^)）]*[)）])? \| (.+、.+?) \|$/.exec(l); if (m) sets[m[1]] = m[2].replace(/、○の塊.*$/, '').split('、').flatMap(one); }
for (const x of zones) for (const k of [x.burrow, x.bore]) if (!sets[k]) miss.add('組：' + k);
// 照らし合わせ
const R = 'https://raw.githubusercontent.com/LandSandBoat/server/base/scripts/';
const en = new Map([...(await get(R + 'enum/item.lua')).matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(\d+)\s*,/gm)].map(m => [m[1], +m[2]]));
let sec = null, lay = '', hit = 0, no = [];
const jaOf = new Map([...I].flatMap(([n, ids]) => ids.map(i => [i, n])));
for (const l of (await get(R + 'globals/hobbies/chocobo_digging/data.lua')).split('\n')) {
  let m; if ((m = /^\s{4}\[xi\.zone\.\w+\s*\]\s*=\s*-- (\d+)/.exec(l))) { sec = zones.find(x => x.z === +m[1]); if (!sec) no.push('エリア' + m[1]); }
  else if ((m = /layer\.(TREASURE|REGULAR|BURROW|BORE)\s*\]/.exec(l))) lay = m[1];
  else if (sec && (m = /xi\.item\.(\w+)/.exec(l))) { const id = en.get(m[1]), l2 = lay === 'BURROW' ? sets[sec.burrow] : lay === 'BORE' ? sets[sec.bore] : sec.items; if (l2.some(x => x[1] === id)) hit++; else no.push(`${sec.n}/${lay}/${jaOf.get(id) || m[1]}`); }
}
fs.writeFileSync('src/digging.json', JSON.stringify({ source: 'https://wiki.ffo.jp/html/35727.html', asof: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), zones, sets }));
console.log('エリア', zones.length, '品', zones.reduce((s, x) => s + x.items.length, 0), '組', Object.keys(sets).length, '\n名前が合わない', [...miss], '\n番号が複数', [...multi], '\n照合 一致', hit, '不一致', no.length, no);
