// 名前で探す：全ページ上の検索窓と find.html の元になる索引（find.json）を作る
// build.mjs の最後で writeFind(ctx) を呼ぶ。出来上がった site/item・site/spell のページの見出しから読むので、ほかの作り方に依存しない
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { nmSlug } from './mapsPage.mjs';

export function writeFind(ctx) {
  const { SITE, ORIGIN, head, foot, SITE_SHORT, BASE, VER } = ctx;
  const kinds = [], kindIdx = new Map();
  const kindOf = k => { if (!kindIdx.has(k)) { kindIdx.set(k, kinds.length); kinds.push(k); } return kindIdx.get(k); };
  const rows = [];
  const pick = (t, re) => { const m = t.match(re); return m ? m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'") : ''; };
  // [t: 0=装備・アイテム（item/）, 1=魔法（spell/）, id, 日本語名, 英名, 分類の番号, Lv/IL の短い印]
  for (const [dir, t] of [['item', 0], ['spell', 1]]) {
    const d = path.join(SITE, dir);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!f.endsWith('.html')) continue;
      const html = fs.readFileSync(path.join(d, f), 'utf8');
      const i = html.indexOf('<section class="ihead">');
      const part = i >= 0 ? html.slice(i, i + 1500) : '';
      const ja = pick(part, /<h1>([^<]*)<\/h1>/);
      if (!ja) continue;
      const en = pick(part, /<\/h1><small>([^<]*)<\/small>/);
      const cat = pick(part, /class="bd cat"[^>]*>([^<]*)</) || (t ? '魔法' : 'アイテム');
      const il = pick(part, /<span class="bd il">(IL\d+)<\/span>/);
      const lv = pick(part, /<span class="bd">(Lv\d+)<\/span>/);
      rows.push([t, +f.slice(0, -5), ja, en, kindOf(cat), il || lv]);
    }
  }
  // 個別ページの無い物（だいじなもの・WS・アビリティ・クエスト・ミッション）は、一覧の行へ飛ぶ（#r-行のdata-id → find.js が光らせる）
  // [2, '一覧のURL#r-…', 日本語名, 英名, 分類の番号, 補足（ページの題）]
  const LISTS = [
    ['ki', 'だいじなもの', h => h.replace(/^だいじなもの：/, '')],
    ['ws', 'WS', () => ''],
    ['ability', 'アビリティ', () => ''],
    ['quest', 'クエスト', h => h.replace(/のクエスト$/, '')],
    ['mission', 'ミッション', h => h],
  ];
  const ROW = /<div class="r" data-id="([^"]+)">(?:<div class="c-no">[^<]*<\/div>)?<div class="c-n"><b>([^<]*)<\/b>(?:\s*<span class="tag[^"]*">[^<]*<\/span>)*(?:<small>([^<]*)<\/small>)?<\/div>(?:<div class="c-fx">([^<]*)<\/div>)?/g;
  const un = s => (s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  for (const [dir, kind, sub] of LISTS) {
    const d = path.join(SITE, dir);
    if (!fs.existsSync(d)) continue;
    const seen = new Set();
    for (const f of fs.readdirSync(d).sort()) {
      if (!f.endsWith('.html') || (f === 'index.html' && (dir === 'quest' || dir === 'mission'))) continue;
      const html = fs.readFileSync(path.join(d, f), 'utf8');
      const h1 = sub(un(pick(html, /<h1>([^<]*)/).trim()));
      for (const m of html.matchAll(ROW)) {
        const ja = un(m[2]); if (!ja || /^[＿_.．\s]*$/.test(ja)) continue;
        // 同じ名前のだいじなもの（トラバーサー石など）は1件に。クエスト・ミッションは場所ごとに別
        const key = kind + '|' + ja + (dir === 'ki' ? '' : '|' + f); if (seen.has(key)) continue; seen.add(key);
        rows.push([2, `${dir}/${f}#r-${encodeURIComponent(un(m[1]))}`, ja, un(m[3] || (dir === 'ki' ? m[4] : '')), kindOf(kind), h1]);
      }
    }
  }
  // NM（data/mobs.json の nms・roe）。名前は英語だけ。地図のあるエリアは地図ページの「このエリアのNM」の行へ、無いエリアはエリアの一覧へ
  // [2, URL, 名前, '', 分類の番号（NM／エミネンスのNM）, 補足（エリア名・「エミネンス」）]。補足の語でも当たるので「エミネンス」「ラテーヌ NM」で一覧にできる
  { const mF = path.join(ctx.ROOT, 'data', 'mobs.json'), zF = path.join(ctx.ROOT, 'data', 'zones.lua');
    if (fs.existsSync(mF)) {
      const M = JSON.parse(fs.readFileSync(mF, 'utf8')), Z = fs.existsSync(zF) ? readLua(zF) : new Map();
      const mn = n => n.replace(/\s(war|mnk|whm|blm|rdm|thf|pld|drk|bst|brd|rng|sam|nin|drg|smn|blu|cor|pup|dnc|sch|geo|run)$/i, '');
      const zja = z => { const x = Z.get(+z); return x && x.ja && x.ja !== 'unknown' ? x.ja : ''; };
      const roe = new Map(); for (const [no, n, zs, , , , uc] of M.roe || []) for (const z of zs) { const k = z + '|' + mn(n); roe.set(k, (roe.get(k) || '') + (uc ? 'u' : 'r')); }
      const all = new Map(); for (const [z, l] of Object.entries(M.nms || {})) for (const n of l) all.set(z + '|' + mn(n), [+z, mn(n)]);
      for (const [no, n, zs] of M.roe || []) for (const z of zs) if (!all.has(z + '|' + mn(n))) all.set(z + '|' + mn(n), [z, mn(n)]);
      for (const [k, [z, n]] of all) {
        const zj = zja(z); if (!zj) continue;
        const hasMap = fs.existsSync(path.join(SITE, 'maps', z + '.html'));
        const isRoe = roe.has(k), uc = isRoe && roe.get(k).includes('u');
        rows.push([2, hasMap ? `maps/${z}.html#r-${encodeURIComponent('nm-' + nmSlug(n))}` : 'zones.html', n, '', kindOf(isRoe ? 'NM（エミネンス）' : 'NM'), zj + (isRoe ? '・エミネンス' : '') + (uc ? '・ユニティ' : '')]);
      }
    } }
  rows.sort((a, b) => a[2].localeCompare(b[2], 'ja') || String(a[1]).localeCompare(String(b[1])));
  fs.writeFileSync(path.join(SITE, 'find.json'), JSON.stringify({ kinds, rows }));
  fs.copyFileSync(path.join(ctx.ROOT, 'src', 'find.js'), path.join(SITE, 'find.js'));

  fs.writeFileSync(path.join(SITE, 'find.html'), head(`名前で探す（装備・アイテム・魔法・だいじなもの・クエスト）｜${SITE_SHORT}`,
    `FF11の装備・アイテム・魔法・だいじなもの・WS・アビリティ・クエスト・ミッション${rows.length.toLocaleString()}件を、名前の一部（日本語・英語・ひらがな）で探せます。`, `${ORIGIN}/find.html`)
    + `<main class="wide finder"><p class="crumb"><a href="${BASE}">トップ</a> › 名前で探す</p><h1>名前で探す</h1>
<p class="lead">装備・アイテム・魔法・だいじなもの・WS・アビリティ・クエスト・ミッション ${rows.length.toLocaleString()}件から、名前の一部で探します。ひらがな・カタカナ・英語どれでも。空白で区切ると、すべてを含む物だけ出ます（例：「ニャメ 胴」）。分類や場所・ストーリーの名前でもまとめて出せます（例：「プロマシア」「バストゥーク クエスト」「白魔法 ケアル」）。NMはゲームの中と同じ英語の名前で探せます（例：「Jack」「西ロンフォール NM」、エミネンス・レコードで倒す相手のNMは「エミネンス」）。</p>
<form class="findbig" action="${BASE}find.html" method="get" role="search"><input id="fq" name="q" type="search" placeholder="例：モグスーツ、ニャメ、ケアル、トラバーサー石、fire crystal" autocomplete="off" autofocus><button type="submit">探す</button></form>
<div id="fkinds" class="chips"></div>
<p id="fcount" class="count"></p>
<div id="fres" class="tbl find"></div>
<noscript><p>名前で探すにはJavaScriptが要ります。</p></noscript>
</main>` + foot);
  return { count: rows.length, urls: [`${ORIGIN}/find.html`] };
}
