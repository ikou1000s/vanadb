// 変わったページの住所を IndexNow（Bing・Yandex など。Google には効かない）へ知らせる（2026-12-26・Addness fc1958b6）
// 使い方：node src/indexnow.mjs [indexnow.json] 。公開（deploy）の後に動かす。送るのは公開済みのページの住所だけ
// 失敗しても公開は止めない。一度に多く変わった日は、一覧・説明のページを先に、最大 MAX 件まで
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
export const INDEXNOW_KEY = '83d12fca4be559908fa825c01fa43ac0';
const HOST = 'vanadb.com', MAX = 2000;
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = JSON.parse(fs.readFileSync(process.argv[2] || 'indexnow.json', 'utf8')).filter(u => u.startsWith('https://' + HOST + '/'));
  const rank = u => /\/item\//.test(u) ? 1 : 0;
  const urlList = all.sort((a, b) => rank(a) - rank(b)).slice(0, MAX);
  if (!urlList.length) console.log('IndexNow：変わったページなし');
  else {
    const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: INDEXNOW_KEY, keyLocation: `https://${HOST}/${INDEXNOW_KEY}.txt`, urlList }), signal: AbortSignal.timeout(60000) });
    console.log('IndexNow：', r.status, urlList.length, '/', all.length, '件', (await r.text()).slice(0, 300));
    if (!r.ok) process.exitCode = 1; // 200＝受け取り、202＝受け取り（鍵の確認待ち）
  }
}
