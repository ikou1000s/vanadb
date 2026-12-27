// アドゥリンのNMと箱（蜘騎士の古箱・箱）→ src/orvail.json（手で回す・2026-12-25・Addness fc1958b6）
// 使い方：node tools/orvail/make.mjs <作業フォルダ>　作業フォルダに ffo_index.json・mg/記事番号.html（用語辞典の 蜘騎士の古箱のカギ・蜘騎士の箱のカギ・セレスタイト）
// 装備ごとに FFXIclopedia の「Orvail Box／Orvail Chest」のNMと照らし、食い違いを全部出す
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs'; import { tables } from '../nmlist/table.mjs';
const W = process.argv[2], X = JSON.parse(fs.readFileSync(W + '/ffo_index.json')), I = readLua('data/items.lua'), by = new Map(), miss = [];
for (const [id, x] of I) if (x.ja) (by.get(x.ja) || by.set(x.ja, []).get(x.ja)).push(id);
const Z = new Map([...readLua('data/zones.lua')].map(([id, z]) => [z.ja, id])), out = { box: [], chest: [], cel: {} };
for (const [k, n] of [['box', '蜘騎士の古箱のカギ'], ['chest', '蜘騎士の箱のカギ']]) for (const t of tables(fs.readFileSync(`${W}/mg/${X[n]}.html`, 'utf8'))) if ((t.rows[0] || []).flat().includes('装備品')) for (const r of t.rows.slice(1)) {
  const j = c => (c || []).join(' ').replace(/注釈\d+/g, '').trim(), z = Z.get(j(r[0])), ids = (r[3] || []).map(s => { const l = by.get(s.trim()); if (!l) { miss.push(s); return null; } return l[0]; }).filter(Boolean), cel = j(r[4]), rest = (r[5] || []).join('／'); if (z == null) miss.push(j(r[0]));
  const pop = /抽選/.test(rest) ? (/^(.*?)の抽選ポップ/.exec(rest) || [])[1] : '', where = rest.replace(/^.*?ポップ(（約?20分間隔）)?／?/, '').replace(/^（18～18分30秒間隔）／?/, '').replace(/MAP\[(\d)\]/g, '地図$1 ').replace(/テンキー\d/g, '').replace(/[()]/g, m => (m === '(' ? '' : ''));
  out[k].push([z, j(r[1]), j(r[2]).replace(/\s*\(.*\)/, ''), ids, cel, pop, where]); }
for (const t of tables(fs.readFileSync(`${W}/mg/${X['セレスタイト']}.html`, 'utf8'))) if (/増加量/.test((t.rows[0] || []).flat().join())) for (const r of t.rows.slice(1)) out.cel[r[0].join('')] = [(r[2] || []).join('').replace(/？/g, '?'), /ショップ/.test((r[3] || []).join('')) ? 'shop' : /最初から/.test((r[3] || []).join('')) ? 'first' : ''];
// 装備の照らし合わせ
const nm = {}; for (const k of ['box', 'chest']) for (const r of out[k]) for (const id of r[3]) (nm[id] ||= []).push(r[1]);
const T = s => s.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' '), q = Object.keys(nm); let ok = 0; const bad = [], none = [];
await Promise.all([0, 1, 2].map(async () => { while (q.length) { const id = +q.shift(), t = T(I.get(id).en); const r = await fetch('https://ffxiclopedia.fandom.com/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&redirects=1&titles=' + encodeURIComponent(t), { headers: { 'User-Agent': 'Mozilla/5.0' } }); const x = Object.values((await r.json()).query.pages)[0].revisions?.[0]?.slots?.main?.['*'] || ''; const i = x.search(/===\s*Orvail/); const l = i < 0 ? [] : [...x.slice(i).matchAll(/\{\{NM\|([^}|]+)/g)].map(m => m[1]); if (!l.length) none.push(I.get(id).ja); else if (l.every(n => nm[id].includes(n))) { ok++; if (l.length < nm[id].length) none.push(`${I.get(id).ja}（英語は${l.length}/${nm[id].length}体）`); } else bad.push(`${I.get(id).ja} 辞典${nm[id]} 英語${l}`); } }));
// 一覧の記事では「?」のままの2つは、それぞれの記事（用語辞典 40282・40283）の値にする（2026-12-27）
out.cel['速唱のセレスタイト'] = ['0.10/0.15/0.20', '']; out.cel['蓄技のセレスタイト'] = ['10/14/18', ''];
fs.writeFileSync('src/orvail.json', JSON.stringify(out).replace(/\],\[(?=\d+,")/g, '],\n[')); console.log('古箱', out.box.length, '箱', out.chest.length, '装備', Object.keys(nm).length, 'セレスタイト', Object.keys(out.cel).length, '引けない', miss, '\n英語の資料と一致', ok, '食い違い', bad, '\n英語に無い', none.join('、'));
for (const k of ['box', 'chest']) for (const r of out[k]) console.log(k, r.slice(0, 3).join('|'), r[3].map(i => I.get(i).ja).join('・'), r[4], '|', r[5], '|', r[6]);
