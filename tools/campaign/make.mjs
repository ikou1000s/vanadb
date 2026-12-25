// src/campaign_ops.json を作り直す（リポジトリ直下で node tools/campaign/make.mjs）。2026-12-26 クロド・Addness fc1958b6
// カンパニエの任務246件の、種類・人数・報酬（大成功の時の経験値と連合軍戦績）を、FF11用語辞典の「カンパニエops」（13969）の表から読む。
// 外のウィキ（src/missions_fill.json の stars）の報酬は、増額される前の古い数字なので使わない。
import fs from 'node:fs';
const h = await (await fetch('https://wiki.ffo.jp/html/13969.html', { headers: { 'User-Agent': 'Mozilla/5.0' } })).text();
const tx = s => s.replace(/<sup[\s\S]*?<\/sup>/g, '').replace(/<br[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const table = (h.match(/<table[\s\S]*?<\/table>/g) || []).find(t => /戦略物資収集/.test(t) && /連合軍戦績/.test(t));
if (!table) throw new Error('表が見つからない');
// rowspan・colspan をほどいて、行×列の升にする
const grid = []; let r = 0;
for (const tr of table.match(/<tr[\s\S]*?(?=<tr|<\/table>)/g)) {
  grid[r] ||= []; let c = 0;
  for (const m of tr.matchAll(/<t[dh]([^>]*)>([\s\S]*?)(?=<t[dh][ >]|<\/tr>|$)/g)) {
    while (grid[r][c] !== undefined) c++;
    const n = k => +((new RegExp(k + '\\s*=\\s*"?(\\d+)').exec(m[1]) || [])[1] || 1), rs = n('rowspan'), cs = n('colspan'), v = tx(m[2]);
    for (let i = 0; i < rs; i++) for (let j = 0; j < cs; j++) { grid[r + i] ||= []; grid[r + i][c + j] = v; }
    c += cs;
  }
  r++;
}
const k = s => s.normalize('NFKC').replace(/\s/g, '');
const ops = JSON.parse(fs.readFileSync('data/quests.json', 'utf8')).missions.find(m => m.key === 'campaign').list, by = new Map(ops.map(x => [k(x.ja), x.no]));
const out = {}; const bad = [];
for (const g of grid) for (const c of g.slice(0, 5)) { const no = by.get(k(c || '')) || by.get(k((c || '').replace(/ I（/, '（'))); if (!no) { if (/（.*軍 ?）/.test(c || '')) bad.push(c); continue; } out[no] = g; }
if (process.argv.includes('--show')) { console.log(grid.slice(0, 4).map(g => g.join(' | ')).join('\n')); }
const res = {}; for (const [no, g] of Object.entries(out)) { const t = g.length; res[no] = { cat: g[0], n: g[t - 5], what: g[t - 4], eff: g[t - 3], exp: g[t - 2], an: g[t - 1] }; }
console.log('読めた', Object.keys(res).length, '/', ops.length, '名前が合わない', bad.length, bad.slice(0, 8).join('、'), '抜け', ops.filter(x => !res[x.no]).map(x => x.ja).slice(0, 12).join('、'));
fs.writeFileSync(process.argv[2]?.startsWith('-') || !process.argv[2] ? 'src/campaign_ops.json' : process.argv[2], JSON.stringify(res).replace(/\},"/g, '},\n"'));
