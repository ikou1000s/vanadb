// バージョンアップで増えた品に、入手方法が出ているか（読むだけ）： node src/build.mjs のあと node tools/check/newacq.mjs
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs';
const I = readLua('data/items.lua'), U = JSON.parse(fs.readFileSync('data/updates.json', 'utf8')); let bad = 0;
for (const u of U) { const no = []; for (const id of u.ids) { const x = I.get(id); if (!x || x.category === 'Maze' || x.category === 'Instinct') continue; const f = `site/item/${id}.html`; if (!fs.existsSync(f)) continue; const h = fs.readFileSync(f, 'utf8'), i = h.indexOf('<h2>入手方法</h2>'); const j = h.indexOf('<h2', i + 10), seg = i < 0 ? '' : h.slice(i + 13, j < 0 ? i + 3000 : j); if (!/<h3|<li>|<details/.test(seg)) no.push(x.ja); }
  bad += no.length; console.log(u.label, '全', u.ids.length, '入手なし', no.length, [...new Set(no)].join('、')); }
console.log('合計', bad);
