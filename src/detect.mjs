// モンスターの感知（視覚・聴覚・魔法・生命・アビリティ）→ 系統のページの節と mob-detect.html（2026-12-25・Addness fc1958b6）
// 元：src/detect.json（tools/detect/make.mjs。用語辞典「感知」10720 の表と、公開データの系統ごとの値を照らした）。レベル差の表と強さの言い方は用語辞典 540・484・541 ほか
import fs from 'node:fs'; import path from 'node:path';
import { fitTables } from './fittable.mjs'; import { srcMarks } from './srcmark.mjs';
const D = JSON.parse(fs.readFileSync(new URL('./detect.json', import.meta.url), 'utf8'));
const W = { 視: '視覚', 聴: '聴覚', 魔: '魔法', 生: '生命', ア: 'アビリティ' }, HOW = { 視: '前にいると見つかる（インビジで防げる）', 聴: '近くにいると向きに関係なく見つかる（スニークで防げる）', 魔: '近くで魔法を唱えると見つかる', 生: 'HPが減っていると見つかる（インビジとスニークでは防げない）', ア: '近くでアビリティやウェポンスキルを使うと見つかる' }, ORD = [...'視聴魔生ア'];
const pick = l => ORD.filter(c => (l || []).some(x => x[0] === c)), nm = l => l.map(c => W[c]).join('・') || '記録なし';
// 2つの資料で割れた物のうち、外のウィキの敵の記事で3件以上の票があった物（tools/detect/vote.mjs）：f＝用語辞典が正しい l＝公開データが正しい
const VOTE = { bird: 'f', murex: 'f', poroggo: 'l', limule: 'l' };
export const detectOf = k => { const x = D[k]; if (!x) return null; const f = x.f && pick(x.f), l = x.l && pick(x.l), v = VOTE[k] === 'l' ? l : f && f.length ? f : l && l.length ? l : null; if (!v) return null; const s = (x.f || []).join(''); return { v, tm: /視明/.test(s) ? '昼' : /視暗/.test(s) ? '夜' : '', td: /み/.test(s), sc: (x.f || x.l || []).includes('嗅'), n: x.n || '', alt: f && f.length && l && l.length && f.join('') !== l.join('') && VOTE[k] !== 'f' ? nm(VOTE[k] === 'l' ? f : l) : '', one: !(f && f.length && l && l.length) }; };
const extra = d => [d.tm && `視覚は${d.tm}の方が広い`, d.td && 'インビジとスニークを見破る', d.sc && 'においで追ってくる'].filter(Boolean);
export function detectHtml(k, { esc, BASE }) {
  const d = detectOf(k); if (!d) return ''; const no = d.td;
  return `<h2 id="detect">見つかり方（感知）</h2><ul>${d.v.map(c => `<li><b>${W[c]}</b>：${no && /[視聴]/.test(c) ? HOW[c].replace(/（.*）/, '') : HOW[c]}</li>`).join('')}${extra(d).map(x => `<li>${x}</li>`).join('')}</ul><p class="note">${d.n ? esc(d.n.replace(/。$/, '')) + '。' : ''}${d.alt ? `別の資料では「${d.alt}」です。` : d.one ? '資料1つだけが元です。' : ''}自分から襲ってこない敵もいます。NMや場所で違うこともあります。<a href="${BASE}mob-detect.html">感知の種類と、絡まれるレベル差</a></p>`;
}
export function writeDetect({ SITE, list, ecoOf, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, rel = 'mob-detect.html', rows = list.map(m => [m, detectOf(m.k)]).filter(x => x[1] && !/^[\x00-\x7f]+$|ペット/.test(x[0].ja) && ecoOf(x[0]) !== '人'), ecos = [...new Set(rows.map(([m]) => ecoOf(m)))].filter(Boolean).sort((x, y) => x.localeCompare(y, 'ja')), o = '○';
  if (rows.length < 130) throw new Error('感知の表が少なすぎる：' + rows.length);
  const g = (h, r) => `<div class="tw"><table class="grid"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${r.map(q => `<tr><th>${q[0]}</th>${q.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const tr = ([m, d]) => [a(`mob/${m.k}.html#detect`, esc(m.ja)), ...ORD.map(c => (d.v.includes(c) ? (c === '視' && d.tm ? o + d.tm : o) : '')), d.td ? o : '', d.sc ? o : '', d.alt ? `別の資料では${d.alt}` : d.one ? '資料1つだけ' : ''];
  const lv = [['1から5', '絡まれない敵はいない'], ['6から20', '7つ下から'], ['21から30', '8つ下から'], ['31から40', '9つ下から'], ['41から50', '10下から'], ['51から60', '11下から'], ['61から70', '12下から'], ['71から99', '敵がレベル59まで']];
  const say = [['練習相手にもならない', '入らない', '座らなければ絡まれない'], ['楽な相手だ', '入る', '低い方は絡まれない'], ['丁度よい相手だ', '入る', '自分より少し下'], ['同じくらいの強さだ', '入る（1人で200）', '自分と同じレベル'], ['強そうだ', '入る', '自分より少し上'], ['とても強そうだ', '入る', '強そうだ、の上'], ['とてもとても強そうだ', '入る', 'どれだけ上でも、この言い方になる'], ['計り知れない強さ', '—', 'NMなど。強さは分からない']];
  const html = head(`敵の感知の一覧（${rows.length}系統）｜視覚・聴覚・魔法・生命感知と、絡まれるレベル差｜${SITE_SHORT}`, `FF11のモンスター${rows.length}系統の感知の一覧。視覚・聴覚・魔法・生命・アビリティのどれで見つかるか、見破り、においの追跡を系統ごとに並べました。絡まれないレベル差と、調べた時の強さの言い方も。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ${a('mob/index.html', 'モンスターの系統')} › 敵の感知</p><h1>敵の感知と、絡まれるレベル差 <span class="cnt">${rows.length}系統</span></h1>
<p class="lead">インビジが要る敵か、スニークが要る敵かは、系統で決まっています。通り抜ける前に見ておけます。</p>
<nav class="bands"><a href="#kind">感知の種類</a><a href="#level">絡まれるレベル差</a><a href="#check">強さの言い方</a>${ecos.map((e, i) => `<a href="#d${i}">${esc(e)}</a>`).join('')}</nav>
<h2 id="kind" data-a="感知・リンク・リンクの仕組み・リンク 仕組み・リンクする敵・リンクする・視覚感知・聴覚感知・魔法感知・生命感知・生体感知・アビリティ感知・嗅覚追尾・見破り・みやぶり・インスニ・インビジとスニーク・アクティブ・ノンアクティブ・絡まれる・MGS・魔法感知生物">感知の種類</h2>
${g(['種類', 'いつ見つかるか', '防ぎ方'], [['視覚', '敵の前にいる時。後ろや横は見えない', 'インビジ・プリズムパウダー・シーフの「かくれる」'], ['聴覚', '近くにいる時。向きは関係ない', 'スニーク・サイレントオイル'], ['魔法', '近くで魔法を唱えている間。歌・忍術・フェイスは入らない', '離れて唱える'], ['生命', 'HPの数字が黄色や赤の時。壁の向こうからも見つかる', 'HPを回復しておく'], ['アビリティ', '近くでアビリティやウェポンスキルを使った時', '離れて使う'], ['見破り', '視覚と聴覚の防ぎ方が効かない', '近づかない'], ['におい', '見つかった後、どこまでも追ってくる', 'デオード・デオドライザー。敵が水に入った時や、雨・雷雨・吹雪・砂嵐の時も切れる']])}
<ul><li>同じ系統の仲間が戦っているのに気づいて、加わる敵もいます（リンク）。</li><li>アンデッドは、ほとんどがリンクしません。シャドウはリンクします。</li></ul>
<h2 id="level" data-a="絡まれるレベル差・絡まない楽・絡まれないレベル・アクティブ レベル差・レベル差 絡まれる">絡まれるレベル差</h2>
<p>襲ってくる敵でも、自分よりレベルがずっと低ければ襲ってきません。ただし、座って回復している間は、低い敵にも襲われます。</p>
${g(['自分のレベル', '襲ってこない敵のレベル'], lv)}
<p class="note">ル・アビタウ神殿とヴェ・ルガノン宮殿のスフィアロイドや、一部のNMは、低くても襲ってきます。</p>
<h2 id="check" data-a="調べた時の強さ・強さの表記・強さの目安・練習相手にもならない・楽な相手だ・丁度よい相手だ・同じくらいの強さだ・強そうだ・とても強そうだ・とてもとても強そうだ・計り知れない強さ・おなつよ・とてとて・敵の強さ・敵の強さの調べ方・丁度いい相手・とてもとても強い相手">調べた時の、強さの言い方</h2>
${g(['言い方（弱い順）', '経験値', '目安'], say)}
<p class="note"><a href="${BASE}start.html#il">アイテムレベル</a>の付いた装備を着けていると、絡まれる相手でも「練習相手にもならない」と出て、経験値が入ることがあります。</p>
${ecos.map((e, i) => `<h2 id="d${i}">${esc(e)}</h2>${g(['系統', '視覚', '聴覚', '魔法', '生命', 'アビリティ', '見破り', 'におい', 'メモ'], rows.filter(([m]) => ecoOf(m) === e).map(tr))}`).join('')}
<p class="same">${a('mob/index.html', 'モンスターの系統の一覧')}${a('level.html', 'レベル上げの場所')}${a('exp.html', 'レベル上げと経験値')}</p>
<p class="note">「昼」「夜」は、その時間の方が遠くから見つかる敵です。「FF11用語辞典」の感知の表と、有志が公開しているデータを系統ごとに照らしました。食い違う系統は、メモに別の値を書きました。においの追跡、見破り、昼夜の違い、レベル差は用語辞典だけが元です。ゲームの中では確かめていません。</p></main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), srcMarks(fitTables(html)));
  return { urls: [`${ORIGIN}/${rel}`], count: rows.length, tile: tile(`${BASE}${rel}`, '敵の感知と、絡まれるレベル差', rows.length, '眼', 'ex') };
}

// 地図のページの「このエリアの敵」に付ける印（data/mobs.json の fams の5つ目：1＝襲う 2＝リンク 4＝見破る 16＝襲わない物もいる）
const beOf = m => [...m.values()].reduce((a, x) => a | (x[2] || 0), 0);
const seeText = (k, be) => { const d = detectOf(k); if (!d) return ''; return d.v.map(c => W[c] + (c === '視' && d.tm ? `（${d.tm}に広い）` : '')).join('・') + (d.td || be & 4 ? '・見破る' : ''); };
export function zoneMark(k, m) { const be = beOf(m); if (!be) return ''; const s = seeText(k, be); return be & 1 ? `<small><span class="tag nm" style="margin-left:0">襲ってくる</span>${be & 16 ? '（襲わない敵もいる）' : ''}${s ? ' ' + s : ''}${be & 2 ? '・リンク' : ''}</small>` : `<small>襲ってこない${be & 2 ? '・リンク' : ''}</small>`; }
// 通り抜ける時の早見：襲ってくる系統を、防ぎ方ごとに分ける
export function zonePass(L, { esc, BASE, famJa }) {
  const g = { inv: [], sne: [], both: [], td: [], oth: [], no: [] }; let any = 0;
  for (const [k, m] of L) { const be = beOf(m); if (!be) continue; any++; if (!(be & 1)) { g.no.push(k); continue; } const d = detectOf(k); if (!d) { g.oth.push(k); continue; } const v = d.v.includes('視'), h = d.v.includes('聴'); (d.td || be & 4 ? g.td : v && h ? g.both : v ? g.inv : h ? g.sne : g.oth).push(k); }
  if (!any) return ''; const n = l => l.map(k => esc(famJa(k))).join('・'), row = (t, l) => (l.length ? `<tr><th>${t}</th><td>${n(l)}</td></tr>` : '');
  const has = c => L.filter(([k, m]) => beOf(m) & 1 && (detectOf(k) || { v: [] }).v.includes(c)).map(x => x[0]), low = has('生'), mag = has('魔'), abi = has('ア'), unk = g.oth.filter(k => !mag.includes(k) && !abi.includes(k) && !low.includes(k));
  if (!(g.inv.length + g.sne.length + g.both.length + g.td.length + g.oth.length)) return '<p><b>自分から襲ってくる敵はいません</b>（NMを除く）。</p>';
  return `<div class="tw"><table class="grid pass"><tr><th>通り抜ける時</th><th>襲ってくる敵の系統</th></tr>${row('インビジで防げる', g.inv)}${row('スニークで防げる', g.sne)}${row('インビジとスニークの両方が要る', g.both)}${row('見破るので防げない', g.td)}${row('近くで魔法を唱えると見つかる', mag)}${row('近くでアビリティやウェポンスキルを使うと見つかる', abi)}${row('見つかり方が未確認', unk)}${row('HPが減っていると見つかる', low)}</table></div><p class="note">2つ以上の行に出ている敵は、どれか1つでも当てはまると見つかります。自分よりレベルがずっと低い敵は襲ってきません（<a href="${BASE}mob-detect.html#level">絡まれるレベル差</a>）。NMは入れていません。天候や夜だけ出る敵も混ざっています。襲ってくるかどうかは、2つの資料で照らせた分の97%が一致しました。割れた敵には印を付けています。</p>`;
}
