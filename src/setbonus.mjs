// 揃えると効果が付く装備（コンビネーション）→ setbonus.html（2026-12-25・Addness fc1958b6）
// 元はゲームの性能の文の「コンビネーション:」だけ。いくつ揃えると何が付くかは src/setfx.mjs（12/25に追加）
import fs from 'node:fs';
import path from 'node:path';
const G = [
  ['命中・攻撃・ダメージ', 'atk', 'セット効果の攻撃・WSダメージのセット', /命中|攻|ダメージ\+|アタック|クリティカル|攻撃力修正|ストアTP|モクシャ|マーシャルアーツ|カウンター|残心|二刀流|蹴撃|ラピッドショット|クイックドロー/],
  ['ヘイスト・詠唱', 'cast', 'ヘイスト装備のセット・ファストキャストのセット', /ヘイスト|ファストキャスト|コンサーブMP|グリモア/],
  ['回復・守り', 'def', 'リフレシュのセット・被ダメージのセット', /リフレシュ|リジェネ|リレイズ|ケアル|被|防|HP|MP|耐性|敵対心|回避/],
  ['ジョブの能力', 'job', 'ジョブ専用のセット効果', /性能アップ|効果アップ|召喚獣|契約|風水|歌|消費しない/],
  ['能力値', 'stat', 'STRのセット・能力値のセット', /STR|DEX|VIT|AGI|INT|MND|CHR/],
  ['そのほか', 'etc', '', /./],
];
// 上から順に見る前に、能力値だけの物とジョブの能力を先に分ける
const pick = e => (/^(?:(?:STR|DEX|VIT|AGI|INT|MND|CHR)\+\d*\s*)+$/.test(e) ? 'stat' : /性能アップ|風水魔法|契約の履行|^\(召喚獣/.test(e) ? 'job' : G.find(g => g[3].test(e))[1]);
export function writeSetBonus({ short, groupOf, items, desc, hasPage, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile }) {
  const by = new Map(); let n = 0;
  for (const [id, it] of items) {
    if (!['Weapon', 'Armor'].includes(it.category) || !it.ja || !hasPage(id)) continue;
    const m = /コンビネーション(\([^)]*\))?[:：](.*)$/.exec(String((desc.get(id) || {}).ja || '').replace(/\n/g, ' ')); if (!m) continue;
    const k = ((m[1] || '') + m[2]).replace(/\s+/g, ' ').trim(); if (!by.has(k)) by.set(k, []); by.get(k).push([id, it]); n++;
  }
  if (n < 1000) throw new Error('コンビネーションの装備の数が少なすぎる：' + n);
  const lv = it => (it.item_level ? 'IL' + it.item_level : 'Lv' + it.level), a = ([id, it]) => `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>`;
  const cell = l => { // 同じシリーズを1行にまとめる：日本語名が「ＡＮ…」のように略した形ならその2文字、ほかは英語名の頭の4文字。＋「+◯」・Lv・装備できるジョブ（英語名は同じ揃いでも略し方が違う）
    const g = new Map(); for (const x of l) { const e = x[1].en || '', k = ((/^[Ａ-Ｚ]{2}/.exec(x[1].ja) || [''])[0] || e.replace(/[^A-Za-z]/g, '').slice(0, 4)) + '|' + ((/\+\d$/.exec(e) || [''])[0]) + '|' + lv(x[1]) + '|' + x[1].jobs; if (!g.has(k)) g.set(k, []); g.get(k).push(x); }
    const s = [...g.values()].sort((x, y) => (y[0][1].item_level || y[0][1].level) - (x[0][1].item_level || x[0][1].level) || x[0][0] - y[0][0]);
    const big = s.filter(x => x.length >= 3), few = new Map(), one = [];
    // 部位ごとに英語名やLvが違ってまとまらなかった物は、揃える組（src/setfx.mjs）でまとめ直して値を出す（メガナダ・アヤモ・薄金改・アトスなど）
    for (const x of s.filter(x => x.length < 3).flat()) { const k = groupOf(x[0]) || ''; if (!few.has(k)) few.set(k, []); few.get(k).push(x); }
    for (const [k, x] of few) if (k && x.length >= 3 && short(x[0][0])) { big.push(x); } else one.push(...x);
    big.sort((x, y) => (y[0][1].item_level || y[0][1].level) - (x[0][1].item_level || x[0][1].level) || x[0][0] - y[0][0]);
    const lines = [...big.map(x => `<small>${[...new Set(x.map(z => lv(z[1])))].slice(0, 1).concat(new Set(x.map(z => lv(z[1]))).size > 1 ? ['ほか'] : []).join('')}</small> ${x.map(a).join('・')}${short(x[0][0]) ? `<br><small>${esc(short(x[0][0]))}</small>` : ''}`), ...(one.length ? [(big.length ? '<small>ほか</small> ' : '') + one.map(x => `${a(x)}<small>（${lv(x[1])}）</small>`).join('・')] : [])];
    return lines.length > 6 ? lines.slice(0, 4).join('<br>') + `<details class="abmore"><summary>残りの${lines.length - 4}組を見る</summary>${lines.slice(4).join('<br>')}</details>` : lines.join('<br>');
  };
  const L = G.map(([ja, id, al]) => [ja, id, al, [...by].filter(([k]) => pick(k) === id).sort((x, y) => Math.max(...y[1].map(z => z[1].item_level || z[1].level)) - Math.max(...x[1].map(z => z[1].item_level || z[1].level)) || y[1].length - x[1].length)]).filter(g => g[3].length);
  const show = k => esc(k.replace(/^\(召喚獣のみ\)/, '召喚獣のみ：'));
  const html = head(`揃えると効果が付く装備（コンビネーション）の一覧｜セット効果${by.size}種類｜${SITE_SHORT}`, `FF11の、決まった装備を揃えると効果が付く装備（コンビネーション）${n.toLocaleString()}品の一覧。命中・ヘイスト・リフレシュ・被ダメージなど、付く効果ごとに揃える装備が分かります。`, `${ORIGIN}/setbonus.html`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 揃えると効果が付く装備</p><h1>揃えると効果が付く装備（コンビネーション） <span class="cnt">${n.toLocaleString()}品</span></h1>
<p class="lead">性能の文に「コンビネーション」と書かれた装備は、決まった仲間といっしょに装備すると、その効果が付きます。付く効果ごとに分け、装備のレベルが高い順に並べました。</p>
<p class="note">ゲームの性能の文には数字の無い物が多いので、分かる物は「2つで いくつ 〜 5つで いくつ」を装備の下に書きました。同じ効果でも、別の揃いの装備どうしでは付かない物があります。途中の数の値と、どれが仲間になるかは、それぞれの装備のページにあります。※は、確かめられた資料が1つだけの値です。</p>
<nav class="bands">${L.map(([ja, id, , l]) => `<a href="#${id}" data-band="${esc(ja)}">${esc(ja)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="row"><label>効果・名前</label><input type="search" class="tfilter" data-for="setb" placeholder="効果や名前の一部で絞る（例：ヘイスト・リフレシュ・フラマ）"></div>
<div class="tbl simple2" id="setb"><div class="r h"><div class="c-n">付く効果</div><div class="c-fx">その効果が書かれている装備（1行に1シリーズ）</div></div>${L.map(([ja, id, , l]) => `<div class="band" id="${id}" data-band="${esc(ja)}">${esc(ja)} <span>${l.length}種類</span></div>${l.map(([k, x]) => `<div class="r"><div class="c-n"><b>${show(k)}</b><small>${x.length}品</small></div><div class="c-fx">${cell(x)}</div></div>`).join('')}`).join('')}</div>
<p class="same"><a href="${BASE}gear/index.html">装備をシリーズ・コンテンツから探す</a><a href="${BASE}search.html">性能で探す</a><a href="${BASE}augstat.html">オーグメントから探す</a></p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, 'setbonus.html'), html);
  return { count: n, kinds: by.size, by: L.map(g => g[0] + g[3].length).join('・'), urls: [`${ORIGIN}/setbonus.html`], tile: tile(`${BASE}setbonus.html`, '揃えると効果が付く装備（コンビネーション）', n, '揃', 'ex hot') };
}
