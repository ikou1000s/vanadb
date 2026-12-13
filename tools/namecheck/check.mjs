// 名前合わせの取り違えの点検（Addness e42f5108 ②・2026-12-13）
// obtain.mjs の itemBy（en・enl・enl の「〜 of 」外し）と、エリア名の znorm で、
// 先に入った物が勝つせいで別の物に吸い込まれる鍵を並べる。直すかは結果を見て決める。
import path from 'node:path';
import { readLua } from '../../src/lua.mjs';
const DATA = path.join(process.argv[2] || '.', 'data');
const low = s => String(s || '').trim().toLowerCase();
const items = readLua(path.join(DATA, 'items.lua'));
const claims = new Map(); // key -> [{id, ja, via}]
for (const it of items.values()) {
  const vs = [['en', it.en], ['enl', it.enl], ['of外し', (it.enl || '').replace(/^[a-z]+(?: [a-z]+)? of /, '')]];
  const seen = new Set();
  for (const [via, k] of vs) { if (!k) continue; const kk = low(k); if (seen.has(kk)) continue; seen.add(kk);
    if (!claims.has(kk)) claims.set(kk, []); claims.get(kk).push({ id: it.id, ja: it.ja, en: it.en, via }); }
}
let ofSteal = [], dupEn = [];
for (const [k, l] of claims) {
  if (l.length < 2) continue;
  const jas = new Set(l.map(x => x.ja)); if (jas.size < 2) continue;
  const w = l[0];
  if (l.some(x => x.via === 'of外し')) ofSteal.push({ k, win: `${w.ja}(${w.id},${w.via})`, lose: l.slice(1).map(x => `${x.ja}(${x.id},${x.via})`).join(' / ') });
  else dupEn.push({ k, win: `${w.ja}(${w.id})`, lose: l.slice(1).map(x => `${x.ja}(${x.id})`).join(' / ') });
}
// of外しの鍵が勝っていて、本来の en を持つ品が負けている＝取り違え
const bad = ofSteal.filter(x => /of外し\)$/.test(x.win.replace(/\(.*?,/, '(').replace(/^.*\(/, '(')) || x.win.includes(',of外し)'));
console.log('of外しが絡む衝突', ofSteal.length, '件（うち of外しの鍵が先に勝つ', bad.length, '件）');
for (const x of bad.slice(0, 40)) console.log('  ', x.k, '→', x.win, '｜負け', x.lose);
console.log('同じ英語名で日本語が違う', dupEn.length, '件（先頭20）');
for (const x of dupEn.slice(0, 20)) console.log('  ', x.k, '→', x.win, '｜負け', x.lose);
// エリア名
const Z = readLua(path.join(DATA, 'zones.lua'));
const znorm = s => low(s).replace(/_/g, ' ').replace(/\s*\(([usd])\)$/, ' [$1]').replace(/^the /, '').replace(/['’]/g, '').replace(/\s+/g, ' ');
const zc = new Map();
for (const z of Z.values()) if (z.en && z.ja && z.ja !== 'unknown') { const k = znorm(z.en); if (!zc.has(k)) zc.set(k, []); zc.get(k).push(`${z.ja}(${z.id})`); }
const zbad = [...zc].filter(([, l]) => new Set(l.map(s => s.replace(/\(\d+\)$/, ''))).size > 1);
console.log('エリア名の衝突（日本語が違う）', zbad.length, '件');
for (const [k, l] of zbad) console.log('  ', k, '→', l.join(' / '));
