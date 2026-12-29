// 変わったページの住所を IndexNow（Bing・Yandex など。Google には効かない）へ知らせる（2026-12-26・Addness fc1958b6）
// 使い方：node src/indexnow.mjs [indexnow.json] 。公開（deploy）の後に動かす。送るのは公開済みのページの住所だけ
// 失敗しても公開は止めない。一覧・説明のページを先に、MAX 件ずつに分けて全部送る（1回に1万件まで：https://www.indexnow.org/faq）
// 2026-12-30 までは2,000件で切って残りを捨てていて、延べ約1.8万件（ほとんどが装備・アイテム）が送られていなかった
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
export const INDEXNOW_KEY = '83d12fca4be559908fa825c01fa43ac0';
const HOST = 'vanadb.com', MAX = 10000, API = process.env.INDEXNOW_API || 'https://api.indexnow.org/indexnow'; // INDEXNOW_API は試す時だけ
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = JSON.parse(fs.readFileSync(process.argv[2] || 'indexnow.json', 'utf8')).filter(u => u.startsWith('https://' + HOST + '/'));
  const rank = u => /\/item\//.test(u) ? 1 : 0;
  all.sort((a, b) => rank(a) - rank(b));
  if (!all.length) console.log('IndexNow：変わったページなし');
  for (let i = 0; i < all.length; i += MAX) {
    const urlList = all.slice(i, i + MAX);
    if (i) await new Promise(s => setTimeout(s, 10000));
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: INDEXNOW_KEY, keyLocation: `https://${HOST}/${INDEXNOW_KEY}.txt`, urlList }), signal: AbortSignal.timeout(60000) });
    console.log('IndexNow：', r.status, i + urlList.length, '/', all.length, '件', (await r.text()).slice(0, 300));
    if (!r.ok) { process.exitCode = 1; break; } // 200＝受け取り、202＝受け取り（鍵の確認待ち）
  }
}
