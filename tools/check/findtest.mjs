// 名前で探す（src/find.js の検索の部分）を手元の site/find.json・find-x.json で回す（読むだけ）。語は1行に1つ
// 使い方：node tools/check/findtest.mjs <語の一覧.txt>　→ 件数・語・上の3件。語が多い時は一覧を分けて同時に走らせる（1語 約10〜20ミリ秒）
// 大きな点検：用語辞典の記事名（tools/augwiki/fetch_ffo.mjs が作る ffo_index.json のキー）を流し、0件の語から「サイトにあるのに引けない名前」を拾う（2026-12-25 に3.9万語で実施）
import fs from 'node:fs';
const s = fs.readFileSync('src/find.js', 'utf8'), at = x => { const i = s.indexOf(x); if (i < 0) throw new Error('find.js の形が変わった：' + x); return i; };
const J = f => JSON.parse(fs.readFileSync('site/' + f, 'utf8'));
globalThis.window ||= globalThis; // find.js が window に読みの道具を置くため（2027-01-01）
const run = new Function('J', `let data=null;${s.slice(at('const norm ='), at('const tag ='))}\n${s.slice(at('const prep ='), at('const load ='))}
data=J('find.json');prep(data);const x=J('find-x.json');prep(x);data.kinds=x.kinds;data.rows=data.rows.concat(x.rows);
return q=>{const r=search(q);return [r.length,q,(near?'(近)':'')+r.slice(0,3).map(r=>r[2]+'['+data.kinds[r[4]]+']').join(' / ')].join('\\t')}`)(J);
for (const q of fs.readFileSync(process.argv[2], 'utf8').split(/\r?\n/).map(x => x.trim()).filter(Boolean)) console.log(run(q));
