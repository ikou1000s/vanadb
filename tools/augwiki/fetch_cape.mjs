// アンバスケードのジョブマント（22品）に付くオーグメントの表を、FF11用語辞典から読んで src/augcape.json を作る
// 使い方：node tools/augwiki/fetch_cape.mjs　（記事を1秒に1回ずつ6つ読む。毎日の自動作成では動かさない）
// まとめの記事（35791）の表と、素材ごとの記事5つの表が、候補も最大値も同じ時だけ書き出す
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const items = readLua('data/items.lua'), BASE = 'https://wiki.ffo.jp/html/';
const un = s => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const read = async n => {
  await new Promise(z => setTimeout(z, 1100));
  const r = await fetch(`${BASE}${n}.html`, { headers: { 'User-Agent': 'gear-check/1.0' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status + ' ' + n);
  return un((await r.text()).replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<\/?(br|tr|p|div|li|h\d|table)\b[^>]*>/gi, '\n').replace(/<\/t[dh]>/gi, '｜').replace(/<[^>]+>/g, '')).split('\n').map(x => x.trim()).filter(Boolean);
};
const MAT = [['アブダルスの糸', 35491], ['アブダルスの金粉', 35492], ['アブダルスの水油', 35493], ['アブダルスの染料', 35685], ['アブダルスの樹脂', 37138]];
// 「（素材｜）性能｜1つで増える値｜最大値｜」の並び → { 素材: [[性能, 増える値, 最大値]…] }
const table = t => { const o = {}; let m = ''; for (const l of t) { const h = MAT.find(([n]) => l.startsWith(n)); if (h && (l.length === h[0].length || l[h[0].length] === '｜')) m = h[0]; const r = /(?:^|｜)([^｜]+)｜\s*(\d+)｜\s*(\d+)｜$/.exec(l); if (m && r) (o[m] = o[m] || []).push([r[1].trim(), +r[2], +r[3]]); } return o; };
const main = await read(35791), all = table(main), ids = {};
for (const l of main) { const r = /^(\S+)｜(\S+)｜防\d+ /.exec(l); if (r) { const it = [...items.values()].find(x => x.ja === r[2]); if (!it) throw new Error('品番が無い ' + r[2]); ids[it.id] = r[1]; } }
if (Object.keys(ids).length !== 22) throw new Error('22品にならない ' + Object.keys(ids).length);
// 最大値をそれぞれの性能名の後ろに付ける（「命中+ 攻+」→「命中+20 攻+20」）
const max = (s, v) => s.replace(/([+\-])(?=\s|$|[^\d\s])/g, `$1${v} `).replace(/\s+/g, ' ').trim();
const mats = [];
for (const [n, no] of MAT) {
  const one = table(await read(no))[n]; if (!one || JSON.stringify(one) !== JSON.stringify(all[n])) throw new Error('記事どうしで違う ' + n);
  const cnt = new Set(one.map(x => x[2] / x[1])); if (cnt.size !== 1) throw new Error('数がそろわない ' + n);
  mats.push({ item: [...items.values()].find(x => x.ja === n).id, cnt: [...cnt][0], l: one.map(x => max(x[0], x[2])) });
}
fs.writeFileSync('src/augcape.json', JSON.stringify({ src: BASE + '35791.html', ids, mats }) + '\n');
console.log('ジョブマント', Object.keys(ids).length, '品'); for (const m of mats) console.log(m.item, m.cnt + '個', m.l.length + '種類', m.l.join('｜'));
