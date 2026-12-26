// 出入り口（zl.json）から、全エリアのつながりと、屋外・街のエリアのおおよその位置を src/world.json にする
// 2026-11-29 作り直し（ボス 11/28「つながり地図の精度が悪い。実際はリージョンごとにどこかで全部つながっている」）：
//   前は屋外・街で地図のあるエリアの間の線だけ（ダンジョンを通るつながりを捨てていた）→ ダンジョン・地図の無いエリアも含めて全部の出入り口を線にする
// 使い方（tools/world で）：node get.mjs → node layout.mjs → ../../src/world.json
// world.json：{ links: [[エリア番号, エリア番号], ...]（向きなし・重複なし）, types: { 番号: 'o'屋外|'c'街|'d'ダンジョンほか }, pos: { 番号: [x, z, 広さ, 塊] }（屋外・街だけ。座標は同じ塊の中でだけ比べられる） }
import fs from 'node:fs';
const ZL = JSON.parse(fs.readFileSync('zl.json'));
// エリアのフォルダ名 → エリア番号（LSB の zone_settings の名前と同じ）
const key = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const zs = await (await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/sql/zone_settings.sql')).text();
const idOf = {}; for (const m of zs.matchAll(/^INSERT INTO `zone_settings` VALUES \((\d+),'[^']*',\d+,'([^']+)'\)/gm)) idOf[key(m[2])] = Number(m[1]);
const id = n => idOf[key(n)];
const miss = Object.keys(ZL).filter(n => id(n) == null); if (miss.length) console.log('番号の無いエリア', miss);

// つながり：どちらかの zone.yaml に出入り口があれば線（片方にしか書いていない物もある）
const seen = new Set(), links = [];
for (const [a, z] of Object.entries(ZL)) for (const l of z.lines) {
  const x = id(a), y = id(l.to); if (x == null || y == null || x === y) continue;
  const k = Math.min(x, y) + '-' + Math.max(x, y); if (seen.has(k)) continue; seen.add(k); links.push([Math.min(x, y), Math.max(x, y)]);
}
const types = {}; for (const [n, z] of Object.entries(ZL)) if (id(n) != null) types[id(n)] = /city/.test(z.type) ? 'c' : /outdoors/.test(z.type) ? 'o' : 'd';

// 屋外・街の位置：出入り口の from（A の座標）と at（B の座標）の差＝ B の原点のずれ。屋外・街どうしの線だけでたどる
const out = n => /outdoors|city/.test((ZL[n] || {}).type || '');
const adj = new Map(); const add = (a, b, dx, dz) => (adj.get(a) || adj.set(a, []).get(a)).push([b, dx, dz]);
for (const [a, z] of Object.entries(ZL)) if (out(a)) for (const l of z.lines) if (out(l.to) && ZL[l.to]) { const dx = l.from[0] - l.at[0], dz = l.from[2] - l.at[2]; add(a, l.to, dx, dz); add(l.to, a, -dx, -dz); }
const P = new Map(); let comp = 0; const compOf = new Map();
for (const s of [...adj.keys()].sort()) {
  if (P.has(s)) continue; P.set(s, [0, 0]); compOf.set(s, comp); const q = [s];
  while (q.length) { const a = q.shift(); const [ax, az] = P.get(a); for (const [b, dx, dz] of adj.get(a)) if (!P.has(b)) { P.set(b, [ax + dx, az + dz]); compOf.set(b, comp); q.push(b); } }
  comp++;
}
// 広さ：そのエリアの出入り口の座標の範囲（中心をずらす）
const ext = n => { const p = []; for (const l of ZL[n].lines) p.push(l.from); for (const z of Object.values(ZL)) for (const l of z.lines) if (l.to === n) p.push(l.at); if (!p.length) return [0, 0, 0, 0]; const xs = p.map(v => v[0]), zz = p.map(v => v[2]); return [Math.min(...xs), Math.max(...xs), Math.min(...zz), Math.max(...zz)]; };
const pos = {};
for (const [n, [ox, oz]] of P) { if (id(n) == null) continue; const [x0, x1, z0, z1] = ext(n); pos[id(n)] = [Math.round(ox + (x0 + x1) / 2), Math.round(oz + (z0 + z1) / 2), Math.round(Math.max(x1 - x0, z1 - z0, 300)), compOf.get(n)]; }
// 公開データの出入り口に無いつながり（用語辞典の隣接エリアで確かめた物・2026-12-26。記事 1205・1203・1199・1204・18・3710・3707・29673・30638・1210・1213・1214・28070・28504・2078）
for (const [x, y] of [[25, 29], [25, 30], [50, 51], [50, 52], [157, 158], [157, 184], [231, 233], [239, 240], [239, 242], [257, 284], [267, 274]]) if (!links.some(l => l[0] === x && l[1] === y)) links.push([x, y]);
links.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
fs.writeFileSync('../../src/world.json', JSON.stringify({ links, types, pos }));
console.log('つながり', links.length, '本・エリア', Object.keys(types).length, '・位置', Object.keys(pos).length, '（塊', comp, '）');
