// 印章BF（オーブで入るバトルフィールド）の一覧の元を作る： node tools/sealbf/make.mjs <LSBのscripts/battlefieldsを「エリア__名前.lua」で置いたフォルダ> <用語辞典3827の保存したHTML> → src/sealbf.json（2026-12-25）
// 部屋の日本語名・人数・時間・追加日＝FF11用語辞典「印章BF」。敵と戦利品＝LandSandBoat scripts/battlefields（GPL-3.0。出やすさは持ってこない）。無い所は外のウィキの入手方法（src/obtain.json・CC BY-SA 3.0）
import fs from 'node:fs'; import path from 'node:path';
const [dir, htmlF] = process.argv.slice(2), RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
const enumOf = t => new Map([...t.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(\d+)\s*,/gm)].map(m => [m[1], +m[2]])), item = enumOf(await (await fetch(RAW + 'scripts/enum/item.lua')).text());
const k = s => s.toLowerCase().replace(/&#39;/g, "'").replace(/^(the|an|a) /, '').replace(/[^a-z0-9]/g, '');
const lua = new Map(); for (const f of fs.readdirSync(dir)) { const t = fs.readFileSync(path.join(dir, f), 'utf8'), orb = /requiredItems\s*=\s*\{\s*xi\.item\.([A-Z]+_ORB)\b/.exec(t); if (!orb) continue;
  const en = (/^-- (?!-)(.+)$/m.exec(t) || [])[1].trim(), one = re => +(re.exec(t) || [])[1] || 0, names = new Set();
  for (const m of t.matchAll(/(?:addEssentialMobs\(\s*\{|mobs\s*=\s*\{)([^}]*)\}/g)) for (const q of m[1].matchAll(/'([^']+)'|"([^"]+)"/g)) names.add((q[1] || q[2]).replace(/_/g, ' '));
  const part = !names.size; if (part) for (const m of t.matchAll(/\w+ID\.mob\.([A-Z][A-Z0-9_]+)/g)) names.add(m[1].split('_').map(w => w[0] + w.slice(1).toLowerCase()).join(' ').replace(/ (Of|The|And) /g, x => x.toLowerCase())); // 名前でなく番号で書いてある物
  const v = { f, orb: item.get(orb[1]), max: one(/maxPlayers\s*=\s*(\d+)/), min: one(/timeLimit\s*=\s*utils\.minutes\((\d+)\)/), cap: one(/levelCap\s*=\s*(\d+)/), part, mobs: [...names].map(n => n.replace('Chahnameeds', "Chahnameed's")), loot: [...new Set([...t.matchAll(/itemId\s*=\s*xi\.item\.([A-Z0-9_]+)/g)].map(m => m[1]))].filter(n => n !== 'NONE' && n !== 'GIL').map(n => { if (!item.get(n)) throw new Error('番号なし ' + n); return item.get(n); }) }; lua.set(k(en), v); lua.set(k(f.replace(/^.*?__|\.lua$/g, '').replace(/_/g, ' ')), v); }
const OB = JSON.parse(fs.readFileSync('src/obtain.json', 'utf8')), JA = new Map([...fs.readFileSync('data/items.lua', 'utf8').matchAll(/^\s*\[(\d+)\] = \{id=\d+,en="(?:[^"\\]|\\.)*",ja="([^"]*)"/gm)].map(m => [+m[1], m[2]]));
const orbId = n => [...JA].find(x => x[1] === n)[0];
const cl = s => s.replace(/<sup[\s\S]*?<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
const h = fs.readFileSync(htmlF, 'utf8'), out = [], bad = []; let sec = null, zone = '';
for (const m of h.matchAll(/<div class="row h\d">([\s\S]*?)<\/div>|<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
  if (m[1] != null) { const s = /(\S{2}印章)(\d+)・(\S+?オーブ)戦[(（](.+?)[)）]/.exec(cl(m[1])); sec = s ? { seal: s[1], n: +s[2], orb: s[3], cap: +(/Lv(\d+)/.exec(s[4]) || [])[1] || 0 } : null; zone = ''; continue; }
  if (!sec) continue; const td = [...m[2].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(x => cl(x[1]).replace(/注釈\d[\s\S]*/, '').trim()), i = td.findIndex(x => /^★?.+\(.+\)$/.test(x)); if (i < 0) continue;
  if (i > 0) zone = td[0]; const q = /^(★?)(.+?)\((.+)\)$/.exec(td[i]), lim = /(\d+)分制限\/(\d+)人制限/.exec(td.slice(i + 1).join(' ')), star = q[1] === '★', L = star ? null : lua.get(k(q[3]));
  const r = { ...sec, orb: orbId(sec.orb), zone, ja: q[1] + q[2], en: q[3], min: lim ? +lim[1] : 0, max: lim ? +lim[2] : 0, mobs: L ? L.mobs : [], loot: L ? L.loot : [], src: L ? 1 : 0, ...(L && L.part ? { part: 1 } : {}) };
  if (L && (L.orb !== r.orb || L.min !== r.min || L.max !== r.max || (r.cap && L.cap !== r.cap))) bad.push(`${r.ja} 辞典 ${r.min}分${r.max}人Lv${r.cap}／データ ${L.min}分${L.max}人Lv${L.cap} オーブ${L.orb === r.orb}`);
  if (!L && !star) { const w = '[[' + q[3] + ']]'; for (const [id, v] of Object.entries(OB)) if (JSON.stringify(v).includes(w) && !/オーブ$|印章$/.test(JA.get(+id) || 'オーブ')) r.loot.push(+id); if (r.loot.length) r.src = 2; }
  out.push(r); if (L) L.used = 1;
}
{ const F = JSON.parse(fs.readFileSync('src/loot_fill.json', 'utf8')).sealbf; for (const r of out) if (!r.loot.length && F[r.ja]) Object.assign(r, F[r.ja]); } // 手で確かめた戦利品（2026-12-26）
fs.writeFileSync('src/sealbf.json', '[\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
const c = {}; for (const r of out) c[r.seal + r.n + ' ' + JA.get(r.orb)] = (c[r.seal + r.n + ' ' + JA.get(r.orb)] || 0) + 1;
console.log(out.length, c, '食い違い', bad, '辞典に無い', [...new Set(lua.values())].filter(x => !x.used).map(x => x.f), '戦利品なし', out.filter(x => !x.loot.length).length, '敵なし', out.filter(x => x.src === 1 && !x.mobs.length).map(x => x.ja), '分なし', out.filter(x => !x.min).map(x => x.ja), [...new Set(out.map(x => x.zone))].join('・'), 'ウィキから', out.filter(x => x.src === 2).map(x => x.ja + x.loot.length).join(' '));
