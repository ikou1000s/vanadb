// 魔法の基本の効果時間（src/spell_dur.json）を作る。手で回す道具。使い方：node tools/spelldur/make.mjs [控えのフォルダ]
// 2つの資料（data/spells.lua の duration と、公開データの強化・弱体・歌・忍術の表）が同じ秒数の物だけを書く。食い違いは画面に出すだけで載せない
import fs from 'node:fs'; import path from 'node:path'; import { readLua } from '../../src/lua.mjs';
const B = 'https://raw.githubusercontent.com/LandSandBoat/server/base/scripts/globals/spells/', dir = process.argv[2];
const F = [['enhancing_spell', 5], ['enhancing_song', 0], ['enhancing_ninjutsu', 0], ['enfeebling_spell', 0]];
const txt = await Promise.all(F.map(async ([f]) => (dir ? fs.readFileSync(path.join(dir, f + '.lua'), 'utf8') : (await fetch(B + f + '.lua')).text())));
const T = new Map();
txt.forEach((t, i) => { let col = -1; const cd = t.match(/BASE_DURATION\s*=\s*(\d+)/); if (cd) col = cd[1] - 1;
  const song = F[i][0] === 'enhancing_song' && /local duration = 120\b/.test(t); // 歌の表には列が無く、計算の元が全部120秒
  for (const l of t.split('\n')) {
  const h = l.match(/\[spellId\]\s*=\s*\{([^}]*)\}/i); if (h) { const c = h[1].split(',').map(x => x.trim()); col = c.findIndex(x => /duration/i.test(x)); continue; }
  const m = l.match(/\[xi\.magic\.spell\.(\w+)\s*\]\s*=\s*\{([^}]*)\}/); if (m && (song || col >= 0)) { const v = song ? 120 : Number(m[2].split(',')[col]); if (v > 0 && !T.has(m[1])) T.set(m[1], v); }
} console.log(F[i][0], '列', col, '件', T.size); });
const key = e => String(e).toUpperCase().replace(/:\s*/g, '_').replace(/['.]/g, '').replace(/[^A-Z0-9]+/g, '_').replace(/_$/, '');
const out = {}, bad = [], alone = [];
for (const s of readLua('data/spells.lua').values()) { if (!s.duration || !s.ja || s.type === 'BlueMagic' || s.type === 'Trust') continue; const v = T.get(key(s.en)); if (v === undefined) alone.push(s.ja + s.duration); else if (v !== s.duration) bad.push(`${s.ja} ${s.duration}/${v}`); else out[s.id] = v; }
fs.writeFileSync('src/spell_dur.json', JSON.stringify(out)); console.log('一致', Object.keys(out).length, '\n食い違い', bad.length, bad.join('・'), '\n片方だけ', alone.length, alone.join('・').slice(0, 1500));
