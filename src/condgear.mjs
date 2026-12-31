// 場所・曜日・天候・相手など、決まった条件で強くなる装備 → condgear.html（2026-12-25・Addness fc1958b6）
// 元はゲームの性能の文の「デュナミス:」「土曜日:」「対ビースト:」など、条件が書かれている物だけ。条件が書かれていない物（潜在能力など）は latent.html
import fs from 'node:fs';
import path from 'node:path';
const EL = '(?:火|氷|風|土|雷|水|光|闇)';
const G = [
  ['場所・コンテンツ', 'place', '支配地域の装備・デュナミス用装備・レイヴ装備・ビシージ装備・サルベージ装備', /^(自国支配地域|他国支配地域|レイヴ|デュナミス(〔Ｄ〕)?|ビシージ|カンパニエ|アサルト|ドメインベージョン|サルベージ|ソーティ|レギオン|ガリスン|アビセア|オーメン|ダイバージェンス|アンバスケード|コンクェスト|所属国)$/],
  ['曜日・時間・天候', 'time', '曜日の装備・天候の装備・夜間の装備・日中の装備', new RegExp(`^(日中|夜間|晴天|満月|新月|夕方～早朝|曜日|天候|曜日/天候|${EL}曜日(or${EL}曜日)*|${EL}属性天候|.{1,4}の天候)$`)],
  ['相手の種類', 'vs', '特効装備・対ビースト・対アンデッド', /^対(?!.*追加効果).{2,10}$/],
  ['自分の状態', 'state', '状態異常で強くなる装備', /^(麻痺|静寂|睡眠|毒|暗闇|呪い|石化|スロウ|バインド|ヘヴィ|病気|衰弱)$/],
  ['所属・仲間', 'party', 'ユニティランク・フェイス強化・国民の装備', /^(ユニティランク|フェイス|フェロー|.{2,6}国民)$/],
];
export function writeCondGear({ items, desc, hasPage, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile }) {
  const by = new Map(), all = new Set();
  for (const [id, it] of items) {
    if (!['Weapon', 'Armor'].includes(it.category) || !it.ja || !hasPage(id)) continue;
    let cond = null, buf = []; const put = () => { if (cond && buf.length) { const t = buf.join(' '); if (!by.has(cond)) by.set(cond, new Map()); const m = by.get(cond); if (!m.has(t)) m.set(t, []); if (!m.get(t).some(x => x[0] === id)) m.get(t).push([id, it]); all.add(id); } cond = null; buf = []; };
    for (const line of String((desc.get(id) || {}).ja || '').split('\n')) {
      for (const tk of line.split(/[\s　]+/).filter(Boolean)) { // 条件は、同じ行の次の「◯◯:」までに効く
        const m = /^([^:]{2,14}):(.*)$/.exec(tk);
        if (m) { put(); if (G.some(g => g[3].test(m[1]))) { cond = m[1]; if (m[2]) buf.push(m[2]); } } else if (cond) buf.push(tk);
      }
      put();
    }
  }
  if (all.size < 300) throw new Error('条件で強くなる装備の数が少なすぎる：' + all.size);
  const lv = it => it.item_level || it.level, a = ([id, it]) => `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a><small>（${it.item_level ? 'IL' + it.item_level : 'Lv' + it.level}）</small>`;
  const size = m => new Set([...m.values()].flat().map(x => x[0])).size;
  const cell = m => { const h = [...m].map(([t, l]) => [t, l.sort((x, y) => lv(y[1]) - lv(x[1]) || x[0] - y[0])]).sort((x, y) => lv(y[1][0][1]) - lv(x[1][0][1]) || y[1].length - x[1].length), f = ([t, l]) => `<b>${esc(t)}</b>　${l.map(a).join('・')}`, cut = h.length > 10;
    return h.slice(0, cut ? 8 : 10).map(f).join('<br>') + (cut ? `<details class="abmore"><summary>残りの${h.length - 8}通りを見る</summary>${h.slice(8).map(f).join('<br>')}</details>` : ''); };
  const L = G.map(([ja, id, al, re]) => [ja, id, al, [...by].filter(([k]) => G.find(g => g[3].test(k))[1] === id).sort((x, y) => size(y[1]) - size(x[1]))]).filter(g => g[3].length), kinds = by.size;
  const html = head(`決まった条件で強くなる装備の一覧｜場所・曜日・天候・相手ごと${kinds}種類｜${SITE_SHORT}`, `FF11の、デュナミス・レイヴ・支配地域などの場所、曜日・天候・昼夜、相手の種類、ユニティランクなど、決まった条件の時に性能が上がる装備${all.size}品を条件ごとに探せる一覧。`, `${ORIGIN}/condgear.html`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 決まった条件で強くなる装備</p><h1>決まった条件で強くなる装備 <span class="cnt">${all.size}品</span></h1>
<p class="lead">性能の文に「デュナミス:」「土曜日:」「対ビースト:」のように条件が書かれた装備を、条件ごとに集めました。太字は、その条件の時に付く性能です。</p>
<p class="note">「潜在能力」のように、ゲームの性能の文に条件が書かれていない装備は <a href="${BASE}latent.html">条件つきで効く装備（潜在能力など）</a> にまとめています。今の曜日や天候は <a href="${BASE}time.html">ヴァナ時間</a> で見られます。「自国支配地域」「他国支配地域」がどこの事かは、<a href="${BASE}signet.html#cq-gear">コンクェスト</a>にあります。</p>
<nav class="bands">${L.map(([ja, id, , l]) => `<a href="#${id}" data-band="${esc(ja)}">${esc(ja)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="row"><label>条件・性能・名前</label><input type="search" class="tfilter" data-for="cog" placeholder="条件や性能の一部で絞る（例：レイヴ・夜間・対ドラゴン）"></div>
<div class="tbl simple2" id="cog"><div class="r h"><div class="c-n">条件</div><div class="c-fx">付く性能と、その装備</div></div>${L.map(([ja, id, , l]) => `<div class="band" id="${id}" data-band="${esc(ja)}">${esc(ja)} <span>${l.length}種類</span></div>${l.map(([k, m]) => `<div class="r"><div class="c-n"><b>${esc(k)}</b><small>${size(m)}品</small></div><div class="c-fx">${cell(m)}</div></div>`).join('')}`).join('')}</div>
<p class="same"><a href="${BASE}latent.html">条件つきで効く装備（潜在能力など）</a><a href="${BASE}abgear.html">アビリティ・特性・魔法を強化する装備</a><a href="${BASE}search.html">性能で探す</a></p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, 'condgear.html'), html);
  return { count: all.size, kinds, by: L.map(g => g[0] + g[3].length).join('・'), urls: [`${ORIGIN}/condgear.html`], tile: tile(`${BASE}condgear.html`, '決まった条件で強くなる装備（場所・曜日・相手）', all.size, '条', 'ex hot') };
}
