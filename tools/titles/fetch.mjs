// 称号の入手方法：FFXIclopedia（CC BY-SA 3.0）の称号のページの本文を集める → tools/titles/raw.json（手元の控え。公開しない）
// 手で回す（毎日の組み立てでは回さない）。使い方：node tools/titles/fetch.mjs
// 次に node tools/titles/make.mjs で、分かる物だけを src/title_obtain.json にする
//
// 称号は、だいじなものと違って「称号そのもののページ」がほとんど無い（{{Title Info}} の箱があるのは30件ほど）。集める物は3つ：
// ① 称号の名前で引いたページ（多くは転送）。称号のページだと分かる印がある物だけ kind を付ける：
//   T＝称号そのもののページ（{{Title Info …}}。type・obtained の欄）
//   Q＝クエストのページ（{{Quest …}} の title の欄にこの称号）
//   M＝ミッションのページ（{{Mission …}} の title の欄にこの称号）
//   N＝モンスターのページ（本文の「Title Obtained: この称号」）
//   B＝それ以外で、本文に「Title: この称号」「Title Granted: この称号」などがあるページ（バトルフィールド・エリアなど）
//   ''＝印が無い（同じ名前のアイテム・NPC・モンスターなど。make.mjs は使わない）。この時は「名前 (Title)」の題でも引き直す
// ② 称号の一覧のページ（Category:Titles）の本文＝吟遊詩人ごとの表「称号｜入手（クエスト名など）｜NPC・エリア｜値段」→ raw._cat
// ③ ②の表の入手の欄が名前1つだけの時、その名前のページの種類（Q・M・N・''）→ raw._link = { 名前: [ページの題, 種類] }
// 形：{ 称号の番号: [ページの題, 本文の先頭6000字, kind, 称号の名前が出る所の前後（先頭6000字より後ろにある時だけ）], _cat: 本文, _link: {…} }
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
import { nk, catRows, soleLink } from './make.mjs';
const T = readLua('data/titles.lua');
const list = [...T.values()].filter(x => x.id && x.ja && x.ja !== '.' && x.en && x.en !== 'N/A' && !/[|#<>\[\]{}]/.test(x.en));
const H = { 'User-Agent': 'vanadb/1.0 (+https://vanadb.com/)' };
const sleep = ms => new Promise(res => setTimeout(res, ms));
// 情報の箱の中の欄。入れ子の {{…}} があるので、行頭の「|欄=」で引く
const fld = (s, k) => { const m = new RegExp('^\\s*\\|\\s*' + k + '\\s*=[ \\t]*(.*)', 'mi').exec(s); return m ? m[1].trim() : ''; };
const isMob = s => /'''Family:'''|\{\{Color\|NM\||Category:\s*Bestiary|Category:\s*Notorious Monsters/i.test(s);
const boxKind = s => /\{\{\s*Zone[ _]Infobox/i.test(s) ? '' : /\{\{\s*(Gobbiebag[ _])?Quest\b/i.test(s) ? 'Q' : /\{\{\s*Mission\b/i.test(s) ? 'M' : isMob(s) ? 'N' : '';
const kindOf = (name, s) => {
  const n = nk(name);
  if (/\{\{\s*Title[ _]Info\b/i.test(s)) return 'T';
  const has = v => { v = v.replace(/\{\{[^}]*\}\}/g, '').replace(/'''?/g, ''); return nk(v) === n || v.split(/<br\s*\/?>|[,;\/]| or | and /i).some(x => nk(x.replace(/\(.*?\)/g, '')) === n); };
  const bk = boxKind(s);
  if ((bk === 'Q' || bk === 'M') && has(fld(s, 'title'))) return bk;
  const m = [...s.matchAll(/Titles?(?: Granted| Obtained| reward| earned with purchase)?:?\s*'*:?\s*(.*)/gi)];
  if (m.some(x => has(x[1]))) return /Titles? Obtained/i.test(s) && isMob(s) ? 'N' : 'B';
  if (has(fld(s, 'title'))) return 'B';
  return '';
};
const get = async titles => {
  for (let tries = 0; tries < 3; tries++) {
    try { const r = await (await fetch('https://ffxiclopedia.fandom.com/api.php?' + new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: [...new Set(titles)].join('|'), format: 'json' }), { headers: H })).json(); if (r && r.query) return r; } catch (e) { }
    await sleep(3000);
  }
  return null;
};
// 名前の並び → Map(名前 → [ページの題, 本文])（50件ずつ）
const pages = async (names, each) => {
  for (let i = 0; i < names.length; i += 50) {
    const part = names.slice(i, i + 50); const r = await get(part);
    if (r) {
      const norm = new Map((r.query.normalized || []).map(n => [n.from, n.to])); const red = new Map((r.query.redirects || []).map(n => [n.from, n.to]));
      const byT = new Map(Object.values(r.query.pages).filter(p => p.revisions).map(p => [p.title, p.revisions[0].slots.main['*']]));
      for (const nm of part) { let t = norm.get(nm) || nm; t = red.get(t) || t; const s = byT.get(t); if (s) each(nm, t, s); }
    }
    if ((i / 50) % 5 === 0) console.log(i, '/', names.length);
    await sleep(400);
  }
};
const out = {};
const put = (x, t, s) => {
  const kind = kindOf(x.en, s);
  if (out[x.id] && out[x.id][2] && !kind) return; // 前に採れた物を、採れない物で上書きしない
  const at = s.toLowerCase().indexOf(x.en.toLowerCase());
  out[x.id] = [t, s.slice(0, 6000), kind, at >= 6000 ? s.slice(Math.max(0, at - 300), at + 300) : ''];
};
// ① 称号の名前で引く
const byEn = new Map(); for (const x of list) { if (!byEn.has(x.en)) byEn.set(x.en, []); byEn.get(x.en).push(x); }
await pages([...byEn.keys()], (nm, t, s) => { for (const x of byEn.get(nm)) put(x, t, s); });
// 称号のページだと分からなかった物・ページが無かった物は「名前 (Title)」でも引く
const again = list.filter(x => !out[x.id] || !out[x.id][2]);
const byEn2 = new Map(); for (const x of again) { const k = x.en + ' (Title)'; if (!byEn2.has(k)) byEn2.set(k, []); byEn2.get(k).push(x); }
await pages([...byEn2.keys()], (nm, t, s) => { for (const x of byEn2.get(nm)) put(x, t, s); });
const nPage = Object.keys(out).length, c = {}; for (const v of Object.values(out)) c[v[2] || '?'] = (c[v[2] || '?'] || 0) + 1;
// ② 称号の一覧のページ
let cat = ''; await pages(['Category:Titles'], (nm, t, s) => { cat = s; });
out._cat = cat;
// ③ 一覧の入手の欄が名前1つだけの物 → その名前のページの種類
const want = [...new Set(catRows(cat).map(r => soleLink(r[1])).filter(Boolean))].filter(n => !/[|#<>\[\]{}]/.test(n));
const link = {}; await pages(want, (nm, t, s) => { link[nm] = [t, boxKind(s)]; });
out._link = link;
fs.writeFileSync('tools/titles/raw.json', JSON.stringify(out));
console.log('称号', list.length, '／ページあり', nPage, '／称号のページと分かった物', Object.values(c).reduce((a, b) => a + b, 0) - (c['?'] || 0), JSON.stringify(c));
console.log('一覧のページ', cat.length, '字／一覧の件数', catRows(cat).length, '／名前1つだけの入手の欄', want.length, '→ ページあり', Object.keys(link).length);
