// エミネンス・レコードの「成長の目標」と報酬 → roe-goals.html（2026-12-25・Addness fc1958b6）
// 元：src/roe.json（tools/roe/make.mjs。用語辞典 30979・40250）。自動で受領される決まりは公式の 2026.5.11 バージョンアップ情報
import fs from 'node:fs';
import { fitTables } from './fittable.mjs';
import path from 'node:path';
export function writeRoe({ SITE, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const D = JSON.parse(fs.readFileSync(new URL('./roe.json', import.meta.url), 'utf8')), ids = new Map(), miss = [], a = (h, t) => `<a href="${BASE}${h}">${t}</a>`;
  for (const [id, x] of items) if (x.ja && (!ids.has(x.ja) || (!hasPage(ids.get(x.ja)) && hasPage(id)))) ids.set(x.ja, id);
  const seg = s => { const m = /^「?(.*?)」?(?:×(\d+)個)?$/.exec(s), id = m && ids.get(m[1]); if (id == null) return null; return (hasPage(id) ? a(`item/${id}.html`, esc(m[1])) : esc(m[1])) + (m[2] ? ` ${m[2]}個` : ''); };
  const split = r => { const rw = [], nt = []; for (const s of r[5].split('／').map(x => x.trim()).filter(Boolean)) { if (/^↑/.test(s)) { const w = /「(.+?)」/.exec(s); nt.push(w ? `「${w[1]}」を終えると出る` : '前の目標の次に出る'); continue; } if (s === '特別報酬') continue; if (s === '10ディード') { rw.push('10ディード'); continue; } if (/大典/.test(s)) { rw.push('だいじなもの' + s); continue; } if (/解放$|Lvアップ$/.test(s)) { rw.push(s.replace('フェイスアセンド枠', '枠').replace('#1Lvアップ', '#1がレベルアップ').replace('#2Lvアップ', '#2がレベルアップ').replace('#3Lvアップ', '#3がレベルアップ').replace(/#(\d)解放/, '#$1が使える')); continue; } const h = seg(s); if (h) rw.push(h); else { nt.push(s.replace(/^※/, '')); if (/^(クーポン|盟|袋|大袋)/.test(s)) miss.push(s); } } return [rw, nt]; };
  const do1 = r => esc(r[1].replace(/^左記の通り$/, 'レベル99になる').replace(/左記コンテンツ/g, 'このコンテンツ').replace(/エミネンス・レコード案内人/g, '案内人').replace(/[，,]/g, '、').replace(/指定数/g, r[2] + (/倒す/.test(r[1]) ? '体' : '回')));
  const tb = (l, first) => `<div class="tbl simple2"><div class="r h"><div class="c-n">目標</div><div class="c-fx">する事と、報酬</div></div>${l.map(r => { const [rw, nt] = split(r); return `<div class="r"><div class="c-n"><b>${esc(r[0])}</b></div><div class="c-fx">${do1(r)}<div><small>報酬</small> ${rw.length ? `<b>${rw.join('・')}</b>・` : ''}エミネンス${r[4]}</div>${nt.length ? `<div><small>メモ</small> ${nt.map(esc).join('・')}</div>` : ''}</div></div>`; }).join('')}</div>`;
  const il = n => seg(n) || esc(n), big = [['クーポンA-sAF+3', 'AF119+3を1部位', 'AF119+3を1つ作って、装備して案内人に話す'], ['クーポンA-sRel+3', 'レリック装束119+3を1部位', 'レリック装束119+3を1つ作る'], ['クーポンA-sEmp', 'エンピリアン装束119を1部位', 'エンピリアン装束119を1つ手に入れる'], ['クーポンA-sEmp+3', 'エンピリアン装束119+3を1部位', 'エンピリアン装束119+3を1つ作る']];
  const n = Object.values(D).reduce((s, l) => s + l.length, 0), rel = 'roe-goals.html';
  const html = head(`エミネンス・レコードの成長の目標と報酬（${n}件）｜装束の引換クーポン・フェイス・枠の広げ方｜${SITE_SHORT}`, 'FF11のエミネンス・レコードの「チュートリアル」の基礎編・応用編・応用編2と、フェイスアセンドの枠の目標。する事と、もらえる報酬（AF119+3・レリック119+3・エンピリアン119+3の引換クーポンなど）を順番に並べました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › エミネンス・レコードの成長の目標</p><h1>エミネンス・レコードの成長の目標と報酬 <span class="cnt">${n}件</span></h1>
<p class="lead">装備を強くしたり、コンテンツに初めて入ったりするだけで、1回ずつ報酬がもらえます。2026年5月に増えた「応用編2」では、+3の装束と引き換えられるクーポンが手に入ります。</p>
<nav class="bands"><a href="#big">大きい報酬</a><a href="#basic">基礎編</a><a href="#mid">応用編</a><a href="#adv">応用編2</a><a href="#grow">成長要素解放</a><a href="#slot">フェイスアセンドの枠</a></nav>
<h2 id="big" data-a="エミネンス・レコードの報酬・引換クーポン・AF+3のクーポン・クーポンA・目標の報酬">先に見る：装束の引換クーポン</h2>
<div class="tw"><table class="grid"><tr><th>もらえる物</th><th>引き換えられる装束</th><th>する事</th></tr>${big.map(([c, w, d]) => `<tr><th>${il(c)}</th><td>${w}</td><td>${d}</td></tr>`).join('')}</table></div>
<ul><li>始めるには、最初の目標「始まりの軌跡」を受けて、案内人に話します。案内人は、南サンドリア（G-10）の Rolandienne、バストゥーク商業区（E-11）の Isakoth、ウィンダス森の区（J-10）の Fhelm Jobeizat、西アドゥリン（H-11）の Eternal Flame です。</li><li>2026年5月11日から、成長の目標は自動で受領されます。自分で受ける30個の枠は使いません。</li><li>「装備して話す」目標は、その装備を付けたまま案内人に話すと終わります。</li><li>かばんがいっぱいだと、報酬の品は保留になります。空きを作ってから、オファーリストでその目標を選び、「報酬を受け取る」を選びます。</li></ul>
<h2 id="basic" data-a="エミネンス・レコード 基礎編・始まりの軌跡・チュートリアル 基礎編">基礎編 <span class="cnt">${D.basic.length}件</span></h2>${tb(D.basic)}
<h2 id="mid" data-a="エミネンス・レコード 応用編・チュートリアル 応用編">応用編 <span class="cnt">${D.mid.length}件</span></h2>${tb(D.mid)}
<h2 id="adv" data-a="エミネンス・レコード 応用編2・チュートリアル 応用編2">応用編2 <span class="cnt">${D.adv.length}件</span></h2><p>応用編を「アンバスケードをクリアする」まで終えると、目標に出てきます。もらったクーポンは、サンドリア港（I-9）・バストゥーク港（L-8）・ウィンダス港（F-6）などの Dealer Moogle に渡して、品と交換します。</p>${tb(D.adv)}
<h2 id="grow" data-a="クエスト(成長要素解放)・ジョブポイント解放・マスターレベル解放">クエスト（成長要素解放） <span class="cnt">${D.grow.length}件</span></h2>${tb(D.grow)}
<h2 id="slot" data-a="フェイスアセンド枠・フェイスアセンド枠拡張・セレスタイトの枠を増やす">フェイスアセンドの枠 <span class="cnt">${D.slot.length}件</span></h2><p>${a('trust-ascend.html', 'セレスタイト')}を付ける枠と、枠のレベルを増やす目標です。セレスタイトを使えるようにすると出ます。はじめに受けられるのは「枠拡張1」と「枠#1Lv2」だけです。</p>${tb(D.slot)}
<p class="same">${a('roe-list.html', 'エミネンス・レコードの目標の一覧')}${a('jobsets.html', 'AF・レリック・エンピリアン装束の一覧')}${a('trust-ascend.html', 'フェイスアセンド')}${a('daily.html', '日課・週課のまとめ')}</p>
<p class="note">「FF11用語辞典」の目標の一覧（2026年12月10日まで）が元です。自動で受領される決まりは、公式の「2026.5.11 バージョンアップ情報」です。公式では、報酬の中身までは確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (miss.length) console.log('成長の目標：見つからない品', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), fitTables(html));
  return { urls: [`${ORIGIN}/${rel}`], count: n, tile: tile(`${BASE}${rel}`, 'エミネンス・レコードの成長の目標と報酬', n, 'エ', 'ex') };
}
