// アルビオン・スカームの装備41品（防具25・武器14・楽器・盾）に、石の種類ごとに付く性能の最高値を src/augalluvion.json にする
// 使い方：node tools/augwiki/alluvion.mjs　（FF11用語辞典のまとめの記事を2つだけ読む。毎日の自動作成では動かさない）
// 防具は系統（ヨリウムなど5つ）ごと、武器は4つのグループごとに共通の表。武器のＤだけは品ごとの上限
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const items = readLua('data/items.lua'), un = s => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const read = async n => {
  await new Promise(z => setTimeout(z, 1100));
  const r = await fetch(`https://wiki.ffo.jp/html/${n}.html`, { headers: { 'User-Agent': 'gear-check/1.0' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status + ' ' + n);
  const t = un((await r.text()).replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<\/(td|th)>/gi, ' | ').replace(/<\/?(br|tr|p|div|li|h\d|table)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')).split('\n').map(x => x.trim()).filter(Boolean).join('\n');
  return t.slice(t.indexOf('アーケイン・グリプト最高値')).replace(/\n注釈\d+\n[^\n|]*(?=\n\|)/g, '').replace(/\n(?=\|)/g, ' ').split('\n'); // 注釈で切れた行をつなぐ
};
const id = n => { const x = [...items.values()].find(y => y.ja === n); if (!x) throw new Error('品番が無い ' + n); return x.id; };
const REP = [['WSダメージアップ+％', 'ウェポンスキルのダメージ+%'], ['連携ダメージ+％', '連携ダメージ+%'], ['連携ダメージアップ', '連携ダメージ+'], ['クリティカルダメージ+', 'クリティカルヒットダメージ+'], ['クリティカル+', 'クリティカルヒット+'], ['魔法クリティカルヒットダメージ+(%)', '魔法クリティカルヒットダメージ+%'], ['魔法クリティカル', '魔法クリティカルヒット+'], ['契約の履行ダメージアップ', '契約の履行ダメージ+'], ['履行ダメージ', '契約の履行ダメージ+'], ['ペット:被ダメ-', 'ペット:被ダメージ-'], ['ペット:ブレス効果', 'ペット:ブレス+'], ['隔', '隔-%']];
const fmt = (n0, v) => {
  let n = n0.replace(/＆/g, '&').replace(/：/g, ':').replace(/防御/g, '防'); const r = REP.find(([a]) => a === n); if (r) n = r[1];
  if (n === '隔-%') v = String(Math.round(v * 100)); if (n === '詠唱中断率ダウン') return `詠唱中断率${v}%ダウン`;
  const pet = n.startsWith('ペット:') ? 'ペット:' : ''; return pet + n.slice(pet.length).split('&').map(y => { const m = /^(.*?)([+-]?)(%?)$/.exec(y); return `${m[1]}${m[2] || '+'}${v}${m[3]}`; }).join(' ');
};
const parse = (L, cols) => { // → { 石: [[表示, 列ごとの値の有無]…] }
  const o = cols.map(() => ({})); let st = '', n = 0;
  for (const l of L) {
    const c = l.split('|').map(x => x.trim()); if (/^(鋭い|細い|薄い|丸い)(白|緑|黒)石$/.test(c[0])) st = c.shift(); else if (/^(白石|緑石|黒石|アイテム|関連項目|D\+最大値)/.test(c[0])) { st = c[0] === 'D+最大値' ? 'end' : ''; continue; }
    if (!st || st === 'end' || c.length < cols.length + 1 || /^D\+$/.test(c[0])) continue;
    const v = c.slice(1, cols.length + 1); if (v.some(x => !/^(\d+(\.\d+)?|-+|)$/.test(x))) throw new Error('読めない行 ' + l); n++;
    v.forEach((x, i) => { if (/\d/.test(x)) (o[i][st] = o[i][st] || []).push(fmt(c[0], x)); });
  } return [o, n];
};
const out = { arm: 'https://wiki.ffo.jp/html/32806.html', wep: 'https://wiki.ffo.jp/html/32807.html', g: [], ids: {} };
const HEAD = ['ヨリウム', 'アクロ', 'テーオン', 'テルキネ', 'ヘリオス'], PART = { ヨリウム: ['バルブータ', 'キュイラス', 'ガントレ', 'クウィス', 'サバトン'], アクロ: ['ヘルム', 'サーコート', 'ガントレット', 'ブリーチズ', 'レギンス'], テーオン: ['シャポー', 'タバード', 'グローブ', 'タイツ', 'ブーツ'], テルキネ: ['キャップ', 'シャジュブ', 'グローブ', 'ブラコーニ', 'ピガッシュ'], ヘリオス: ['バンド', 'ジャケット', 'グローブ', 'スパッツ', 'ブーツ'] };
const [a, na] = parse(await read(32806), HEAD); a.forEach((x, i) => { out.g.push({ n: HEAD[i] + '装備', s: x }); for (const p of PART[HEAD[i]]) out.ids[id(HEAD[i] + p)] = [i]; });
const wl = await read(32807), [w, nw] = parse(wl, ['格闘・片手', '両手・遠隔', 'リノス', 'スヴェル']); w.forEach((x, i) => out.g.push({ n: ['格闘・片手の武器', '両手・遠隔の武器', 'リノス', 'スヴェル'][i], s: x }));
const TWO = ['マカバイン', 'スヴァルガ', 'イナンナ', 'オリンディクス', '祢々切丸', 'ケラウノス', 'ファオスフェリア', 'ドゥームズデイ']; let d = 0;
for (const l of wl.slice(wl.findIndex(x => /^D\+最大値/.test(x)))) { const m = /^(\S+) \| (\d+) \|/.exec(l); if (m && m[1] !== '装備') { out.ids[id(m[1])] = [TWO.includes(m[1]) ? 6 : 5, +m[2]]; d++; } }
out.ids[id('リノス')] = [7]; out.ids[id('スヴェル')] = [8];
if (d !== 14 || Object.keys(out.ids).length !== 41) throw new Error('41品にならない ' + d + ' ' + Object.keys(out.ids).length);
fs.writeFileSync('src/augalluvion.json', JSON.stringify(out) + '\n'); console.log('防具の行', na, '武器の行', nw); for (const g of out.g) console.log('##', g.n, Object.entries(g.s).map(([k, l]) => k + '：' + l.join('｜')).join('\n   '));
