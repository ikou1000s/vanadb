// だいじなものの「説明」（何に使うか・どんな効果か）。2026-12-25・Addness fc1958b6
// ①手で書いた文 src/ki_fx.json（番号 → 文。元はFF11用語辞典）②モンスター飼育の応援（src/mogmon.json の cheer と同じ）③名前の型で決まる物
import fs from 'node:fs'; import { cheers } from './moggarden.mjs';
export function kiFx({ keyItems, esc, BASE }) {
  const J = f => { const u = new URL(f, import.meta.url); return fs.existsSync(u) ? JSON.parse(fs.readFileSync(u, 'utf8')) : null; }, H = J('./ki_fx.json') || {}, M = J('./mogmon.json') || [], byMon = new Map(M.map(m => [m.ja, m]));
  const a = (u, t) => `<a href="${BASE}${u}">${esc(t)}</a>`;
  const ch = m => { const c = cheers(m); return [c.own.map(esc).join('・'), c.fel.length ? 'フェイス：' + c.fel.map(esc).join('・') : ''].filter(Boolean).join('・'); };
  return id => { const n = (keyItems.get(id) || {}).ja || ''; let h = '';
    const c = /^チャチャルンの応援：(.+)$/.exec(n), o = /^(.+)の思い出$/.exec(n), m = byMon.get((c || o || [])[1]);
    if (H[id]) h = esc(H[id]);
    else if (c && m) h = `${ch(m)}（${a('mogmonster.html', 'モンスター飼育')}の応援）`;
    else if (o && m) h = `${a('mogmonster.html', 'モンスター飼育')}の「${esc(m.ja)}」からもらう。応援「${ch(m)}」が使えるようになる`;
    else if (/^オーケストリオン譜：/.test(n)) h = 'モグハウスの調度品「オーケストリオン」で流せる曲が増える';
    else if (/^ジョブエモーション：/.test(n)) h = `「/jobemote」で、${esc(n.split('：')[1])}のエモーションができる`;
    return h ? `<small class="acq1"><b>説明</b>${h}</small>` : ''; };
}
