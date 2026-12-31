// オーグメントの性能から装備を探す（augstat.html・2026-12-25）。装備ページに出しているオーグメントの節（augment.mjs の pageHtml）を読み直して、性能 → 装備の逆引きにする
// 入れない節：メイジャンの試練（Ｄが付いた後の合計で出ている・段が多い）・アビセアの箱・レリック装束（名前だけの効果）・値が未確認の物
import fs from 'node:fs';
import path from 'node:path';

const ALIAS = { ウェポンスキルダメージ: 'ウェポンスキルのダメージ', ドレインとアスピルの吸収量: 'ドレインとアスピル吸収量', 魔法詠唱中断率ダウン: '詠唱中断率ダウン', 歌再詠唱間隔: '歌再詠唱時間', 歌の再詠唱間隔: '歌再詠唱時間', Ｄに: 'Ｄ', 全状態異常のレジスト効果アップ: '全状態異常のレジスト' };
export const GENRES = [
  ['基本', ['HP', 'MP', 'STR', 'DEX', 'VIT', 'AGI', 'INT', 'MND', 'CHR', 'ALLBP']],
  ['物理（近接）', ['Ｄ', '命中', '攻', 'ストアTP', 'ダブルアタック', 'トリプルアタック', 'クワッドアタック', 'クリティカルヒット', 'クリティカルヒットダメージ', 'ウェポンスキルのダメージ', 'ウェポンスキルの命中', '連携ダメージ', '物理ダメージ上限', 'TPボーナス', 'ヘイスト', '二刀流', 'モクシャ', 'モクシャII', 'カウンター', '蹴撃', '残心', '打剣']],
  ['遠隔', ['飛命', '飛攻', 'スナップショット', 'ラピッドショット', 'リサイクル']],
  ['魔法', ['魔命', '魔攻', '魔法ダメージ', 'マジックバーストダメージ', 'マジックバーストダメージII', '魔法クリティカルヒット', '魔法クリティカルヒットダメージ', 'ファストキャスト', 'クイックマジック', 'コンサーブMP', '詠唱中断率ダウン', 'ケアル回復量', 'ケアル詠唱時間', '被ケアル回復量', 'リジェネ回復量', '強化魔法効果時間', 'ドレインとアスピル吸収量']],
  ['防御', ['防', '回避', '魔回避', '魔防', '被ダメージ', '被物理ダメージ', '被魔法ダメージ', '被ブレスダメージ', '被クリティカルヒット', '敵対心+', '敵対心-', '盾発動率', '受け流し率', '全状態異常のレジスト', '被ファランクス']],
  ['回復', ['リフレシュ', 'リジェネ', 'ヒーリングHP', 'ヒーリングMP', 'セーブTP']],
  ['ジョブ', ['ワルツ回復量', '契約の履行ダメージ', '契約の履行使用間隔', '召喚獣維持費', 'ブラッドブーン', 'エレメントサイフォン', 'リペアー回復量', '歌の詠唱時間', '歌再詠唱時間', '全歌', 'トレジャーハンター', 'あやつる']],
];
const TOP = ['ストアTP', 'ダブルアタック', 'ウェポンスキルのダメージ', '魔攻', '魔命', 'マジックバーストダメージ', 'ファストキャスト', '被ダメージ', '被物理ダメージ', 'ケアル回復量', 'スナップショット', 'ペット:ダブルアタック']; // 何も選んでいない時に出す上位

export function writeAugStat(ctx) {
  const { ROOT, items, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile, pageHtml, catOf, cats, jobs, baseOf } = ctx;
  const un = s => s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').trim();
  const SKIP = /^aug(-(mg2|pyxis|relic|rel2|none|.*0))?$/, secs = [], secIx = new Map(), hit = []; // hit＝[性能, 品番, 数, 見せる値, 節, 選ぶ型]
  for (const [id, html] of pageHtml) {
    if (!items.get(id) || !catOf.get(id)) continue;
    for (const [, sec, h2, body] of html.matchAll(/<h2 id="(aug[^"]*)"[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2 |$)/g)) {
      if (SKIP.test(sec)) continue;
      const how = un(h2).replace(/^オーグメント（(.*)）$/, '$1').replace(/・(候補ごとの|石ごとの|報告された)?(最大の値|最高値|幅)$|・決まった値$|・2つ選べる$/, '').replace(/^選べる$/, '報酬を受け取る時に選べる'), k = sec + '\t' + how;
      if (!secIx.has(k)) { secIx.set(k, secs.length); secs.push([sec, how]); }
      for (const row of body.split('<div class="r').slice(1)) {
        const [a, b] = row.split('<div class="c-fx">'); if (!b) continue; const lab = un(a.slice(a.indexOf('>') + 1).replace(/<small>[\s\S]*?<\/small>/g, ''));
        for (const [, chip] of b.matchAll(/<span class="aug">([^<]*)<\/span>/g)) {
          let who = '';
          for (const p of un(chip).split(/ (?=[^+\-\d〜（(])/)) {
            const w = /^(ペット|召喚獣|オートマトン|飛竜|羅盤):/.exec(p); if (w) who = w[0];
            const t = w || !who ? p : who + p; // 「ペット:命中+20 飛命+20」の2つ目からは、対象の名前が省かれている
            const m = /^(.*?)([+-])(\d+)(?:〜[+-]?(\d+))?(%?)/.exec(t), d = /^(詠唱中断率)(?:\d+〜)?(\d+)%ダウン/.exec(t); if (!m && !d) continue;
            const name = d ? '詠唱中断率ダウン' : ALIAS[m[1]] || m[1], n = d ? +d[2] : +(m[4] || m[3]) * (m[2] === '-' ? -1 : 1); if (!name || /[（(]|^時々/.test(name)) continue; // 「時々2-3回攻撃」は値ではない
            hit.push([name, id, n, d ? d[2] + '%' : m[2] + (m[4] || m[3]) + m[5], secIx.get(k), lab]);
          }
        }
      }
    }
  }
  // 上がる物と下がる物が混ざる性能：敵対心は両方を別の性能にし、ほかは多い方の向きだけにする（少ない方は「下がる」おまけ）
  const dir = new Map(); for (const [n, , v] of hit) { const x = dir.get(n) || [0, 0]; x[v < 0 ? 1 : 0]++; dir.set(n, x); }
  const by = new Map();
  for (const [n0, id, v, show, s, lab] of hit) {
    const [p, q] = dir.get(n0); if (/敵対心$/.test(n0) ? false : (v < 0) !== (q > p)) continue; const n = /敵対心$/.test(n0) ? n0 + (v < 0 ? '-' : '+') : n0;
    if (!by.has(n)) by.set(n, new Map()); const m = by.get(n), key = id + ' ' + s, o = m.get(key); // 同じ装備・同じ付け方では一番大きい物だけ
    if (!o || Math.abs(v) > Math.abs(o[1])) m.set(key, [id, v, show, s, lab]);
  }
  // 装備そのものの値（ゲーム内の説明文から分けた物）。敵対心は上がる・下がるの向きが同じ時だけ。詠唱中断率は書き方が違うので出さない。Ｄは武器のＤ
  const base = (id, n) => { const m = baseOf(id), k = n.replace(/^(敵対心)[+-]$/, '$1'), v = k === 'Ｄ' ? items.get(id).damage || 0 : m[k] ?? m[k + '%'] ?? 0; return n === '敵対心+' ? Math.max(0, v) : n === '敵対心-' ? Math.min(0, v) : v; };
  const it = id => items.get(id), rank = (a, b) => Math.abs(b[1]) - Math.abs(a[1]) || (it(b[0]).item_level || 0) - (it(a[0]).item_level || 0) || it(b[0]).level - it(a[0]).level || a[0] - b[0];
  const stats = [...by].map(([n, m]) => [n, [...m.values()].sort(rank)]).map(([n, l]) => [n, l, new Set(l.map(x => x[0])).size]).sort((a, b) => b[2] - a[2]);
  const ids = [...new Set(stats.flatMap(([, l]) => l.map(x => x[0])))], cx = new Map(cats.map(([k], i) => [k, i])), labs = [], lx = new Map(), lab = s => { if (!lx.has(s)) { lx.set(s, labs.length); labs.push(s); } return lx.get(s); };
  const data = { jobs, cats, secs, items: Object.fromEntries(ids.map(id => { const x = it(id); return [id, [x.ja, x.en, x.item_level || 0, x.level, x.jobs || 0, cx.get(catOf.get(id)[0])]]; })), stats: stats.map(([n, l, c]) => [n, c, l.map(([id, v, show, s, t]) => { const b = base(id, n); return [id, show, s, lab(t), ...(b ? [b] : [])]; })]), labs, genres: GENRES };
  fs.writeFileSync(path.join(SITE, 'augstat.json'), JSON.stringify(data)); fs.copyFileSync(path.join(ROOT, 'src', 'augstat.js'), path.join(SITE, 'augstat.js'));
  // 装備検索（search.html）で性能を選んだ時の「オーグメントで付く装備」の案内用：性能 → 品番:一番大きい値（2026-12-31）
  const best = new Map(stats.filter(([n]) => !/^(ペット|召喚獣|オートマトン|飛竜|羅盤):/.test(n)).map(([n, l]) => { const m = new Map(); for (const [id, v] of l) if (!m.has(id)) m.set(id, v); return [n, m]; }));
  fs.writeFileSync(path.join(SITE, 'augbest.json'), JSON.stringify(Object.fromEntries([...best].map(([n, m]) => [n, [...m].map(x => x.join(':')).join(',')]))));
  const st = new Map(stats.map(x => [x[0], x])), link = n => `${BASE}augstat.html?stat=${encodeURIComponent(n)}`;
  const miss = [...GENRES.flatMap(g => g[1]), ...TOP].filter(n => !st.has(n)); if (miss.length) console.log('オーグメントの逆引き：データに無い性能名', miss.join('・'));
  const top = TOP.filter(n => st.has(n)).map(n => { const l = [], seen = new Set(); for (const r of st.get(n)[1]) if ((it(r[0]).item_level || 0) >= 119 || (!it(r[0]).item_level && it(r[0]).level >= 99)) { if (seen.has(r[0])) continue; seen.add(r[0]); l.push(r); if (l.length === 5) break; }
    return `<div class="r"><div class="c-n"><a href="${link(n)}">${esc(n)}</a><small>${st.get(n)[2]}品</small></div><div class="c-fx">${l.map(r => `<a href="${BASE}item/${r[0]}.html">${esc(it(r[0]).ja)}</a> <b>${esc(r[2])}</b>`).join('・')}</div></div>`; }).join('');
  const html = head(`オーグメントの性能から装備を探す（${ids.length.toLocaleString()}品）｜ストアTP・ダブルアタック・魔攻・被ダメージなど｜${SITE_SHORT}`,
    `FF11のオーグメントを、性能から逆に引けます。ストアTP・ダブルアタック・魔攻・ファストキャスト・被ダメージなど、付けたい性能を選ぶと、それが付く装備${ids.length.toLocaleString()}品を最大の値が大きい順に並べます。ジョブと部位でも絞れます。`, `${ORIGIN}/augstat.html`)
    + `<main class="finder"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}augment.html">オーグメント</a> › 性能から探す</p><h1>オーグメントの性能から装備を探す <span class="cnt">${ids.length.toLocaleString()}品・${stats.length}種類の性能</span></h1>
<p class="lead">付けたい性能のボタンを押すと、その性能がオーグメントで付く装備が、<b>付いた時の最大の値</b>の大きい順に並びます。「合計」は、装備そのものの値とオーグメントの最大の値を足した物です。オーグメントが付かない装備も含めて探す時は<a href="${BASE}search.html">性能で探す</a>へ。</p>
<div class="ctl"><div class="row"><label>性能</label><div class="statpick" id="apick"></div></div>
<div class="row"><label>ジョブ</label><div id="ajobs" class="chips"></div></div>
<div class="row"><label>部位・武器</label><select id="acat"><option value="">（全部）</option></select><label class="ck" style="width:auto;white-space:nowrap"><input id="ail" type="checkbox">IL119・Lv99の装備だけ</label></div>
<div class="row"><label>並び</label><select id="asort"><option value="">オーグメントの値が大きい順</option><option value="sum">装備そのものとの合計が大きい順</option></select></div>
<div class="row"><label>名前</label><input id="aq" type="search" placeholder="装備の名前・付け方の一部（例：ニャメ、オデシー）"></div></div>
<p id="acount" class="count"></p><div id="alist" class="tbl foods"><div class="r h"><div class="c-n">性能</div><div class="c-fx">一番大きい装備（IL119・Lv99から5つ）</div></div>${top}</div>
<p class="more"><button id="amore" hidden>もっと見る</button></p>
<noscript><p>絞り込みにはJavaScriptが要ります。</p></noscript>
<p class="note">Type A〜Dのように型を選ぶ装備や、候補の中からランダムに付く装備は、その性能が一番大きくなる時の値です（ほかの性能と一緒に付くとは限りません）。STRなどは「ALLBP」（全部の能力）で付く装備もあります。メイジャンの試練・アビセアの箱・レリック装束の分と、値を確かめられていない物は入れていません（<a href="${BASE}augment.html">オーグメント一覧</a>にあります）。「+10」と「+10%」が混ざるのは、元の資料に%が書かれているかどうかの違いです。元データは、それぞれの装備のページに書いています。</p></main><script src="${BASE}augstat.js?v=${VER['augstat.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, 'augstat.html'), html);
  return { best, count: ids.length, stats: stats.length, urls: [`${ORIGIN}/augstat.html`], tile: tile(`${BASE}augstat.html`, 'オーグメントの性能から探す', ids.length, '逆', 'ex hot') };
}

// 性能で探すの「比べる」で足すオーグメント（augset.json・2026-12-26）。1つの型を選べば、書いてある性能が全部一緒に付く節だけ（候補からランダムに付く節・いくつか選ぶ節は、足すと嘘になるので入れない）
const SET_SEC = /^aug-(oboro|unity|odyssey|abs|nolan|lim|ear|air|auge|hw)$/;
export function writeAugSet({ SITE, pageHtml, catOf, stats, descOf, isRare, combos, isOneJob }) {
  const un = s => s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').trim();
  const ix = new Map(stats.map((k, i) => [k, i])), ABL = ['STR', 'DEX', 'VIT', 'AGI', 'INT', 'MND', 'CHR'];
  const key = (n, pc) => pc ? ix.get(n + '%') ?? ix.get(n) : /^(ヘイスト|トリプルアタック)$/.test(n) ? ix.get(n + '%') : ix.get(n) ?? ix.get(n + '%'); // 元データは「%」を省いて書く事がある
  const out = {}; let n = 0;
  // 性能の文（span の中身）を、番号:値・Ｄ・文字のまま出す分に分ける
  const read = chips => {
    const sum = new Map(), rest = []; let d = 0; const add = (k, v) => sum.set(k, (sum.get(k) || 0) + v);
    for (const c0 of chips) {
      const c = un(c0); if (/[:：]|^時々/.test(c)) { rest.push(c); continue; } // ペットの性能・WSごとのダメージなどは、文字のまま出す
      for (const p of c.split(/ (?=[^+\-\d〜（(])/)) {
        const m = /^(.*?)([+-]\d+)(%?)$/.exec(p), s = /^(?:魔法)?詠唱中断率(?:(\d+)%ダウン|ダウン\+(\d+))$/.exec(p), v = m && Number(m[2]);
        if (s && ix.has('詠唱中断率%')) add(ix.get('詠唱中断率%'), -Number(s[1] || s[2]));
        else if (m && /^Ｄに?$/.test(m[1])) d += v;
        else if (m && m[1] === 'ALLBP') ABL.forEach(x => add(ix.get(x), v));
        else if (m && key(m[1], m[3]) !== undefined) add(key(m[1], m[3]), v);
        else rest.push(p);
      }
    }
    return [[...sum].map(([k, v]) => k + ':' + v).join(','), d, rest.join('　')];
  };
  const cape = { ids: [], m: [] }; // アンバスケードのジョブマント：5種類の素材ごとに1つずつ選ぶ（どのマントも候補は同じ）
  for (const [id, html] of pageHtml) {
    if (!catOf.get(id)) continue;
    for (const [, sec, h2, body] of html.matchAll(/<h2 id="(aug-[^"]*)"[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2 |$)/g)) {
      if (sec === 'aug-cape') { cape.ids.push(id); if (!cape.m.length) for (const row of body.split('<div class="r').slice(1)) { const [a, b] = row.split('<div class="c-fx">'), l = b ? [...b.matchAll(/<span class="aug">([^<]*)<\/span>/g)] : []; if (l.length) cape.m.push([un(a.slice(a.indexOf('>') + 1).replace(/<small>[\s\S]*?<\/small>/g, '')).replace(/^アブダルスの/, ''), l.map(x => [un(x[1]), ...read([x[1]])])]); } continue; }
      const T = un(h2); if (!SET_SEC.test(sec) && !(sec === 'aug-s3' && /アロイトニック|メイジャン/.test(T))) continue;
      const how = T.replace(/^オーグメント（(.*)）$/, '$1').replace(/・(最大の値|決まった値|ランク\d+の値)$/, ''), only = /メインウェポンに装備した時だけ/.test(body) ? 'メインに装備した時だけ' : /右耳に着けた時だけ/.test(body) ? '右耳に着けた時だけ' : '';
      for (const row of body.split('<div class="r').slice(1)) {
        const [a, b] = row.split('<div class="c-fx">'); if (!b) continue; const lab = un(a.slice(a.indexOf('>') + 1).replace(/<small>[\s\S]*?<\/small>/g, '')).replace(/^(\d+)(?=$|（)/, 'ランク$1');
        const [st, d, rest] = read([...b.matchAll(/<span class="aug">([^<]*)<\/span>/g)].map(x => x[1])); if (!st && !d && !rest) continue;
        (out[id] = out[id] || []).push([lab, how, st, d, rest, only]); n++;
      }
    }
  }
  // 着けるとほかの部位に装備できなくなる物（説明文の「頭装備不可」など）→ その部位の印
  const PART = { 頭: 16, 両手: 64, 両脚: 128, 両足: 256 }, no = {}; for (const id of catOf.keys()) for (const [, w] of descOf(id).matchAll(/([^\s　]*)装備不可(?!能)/g)) { const m = Object.entries(PART).reduce((a, [k, b]) => w.includes(k) ? a | b : a, 0); if (m) no[id] = (no[id] || 0) | m; else console.log('装備不可の部位が読めない', id, w); }
  console.log('ほかの部位に装備できなくなる物', Object.keys(no).length);
  // 揃えると付く効果（src/setfx.mjs の組）：[品, [[数, 番号:値, 足さずに文字で出す分]…], 1つのジョブ専用の品（この品が入っていない組は数えない）]。資料が1つだけの値・召喚獣だけに付く物は、足さずに文字で出す
  const MUST = new Set([16005, 16004]); // スプレマシーピアス・パラマウントピアス：この品が入って初めて付く組。プロフェテカ（22311）は、武器どうしの二刀流でも付くので入れない（用語辞典 40169・2026-12-26）（スプレマシー・パラマウントは「耳と武器」＝用語辞典 23620）
  // 資料によって違う段は、足さずに文字で出す（ルベウスの3つ・4つ、ティールの2〜4つ）
  const SPLIT = { S32: [[3, '', 'ファストキャスト+4%か+10%（資料によって違います）']], S13: [[2, '', 'ファストキャスト+10%（5つ全部の時。2〜4つでも付くかは、資料によって違います）']] };
  const cb = combos.map(g => {
    const pet = g.k.includes('(召喚獣のみ)'), tag = pet ? '（召喚獣だけ）' : g.v[1] && g.k[0] !== 'E' ? '（資料が1つだけの値）' : '';
    const tiers = g.v[0] ? g.v[0].map(([n, t]) => { if (tag || g.v[3]) return [n, '', (g.v[3] ? g.v[3] + ' ' : '') + t + tag]; const [st, , rest] = read([t.replace(/・/g, ' ').replace(/−/g, '-')]); return [n, st, rest]; }) : [[2, '', g.v[3] || g.v[2] || '付く量の資料は、まだ見つかっていません。']];
    if (SPLIT[g.k]) { tiers.push(...SPLIT[g.k]); tiers.sort((a, b) => a[0] - b[0]); }
    const must = g.ids.filter(i => MUST.has(i));
    return [g.ids, tiers, g.k[0] === 'A' ? g.ids.filter(i => isOneJob(i)) : must.length ? must : 0];
  });
  fs.writeFileSync(path.join(SITE, 'augset.json'), JSON.stringify({ k: stats, i: out, c: cape, n: no, r: [...catOf].filter(([id, c]) => /^(ear|ring|dagger|sword|axe|katana|club)$/.test(c[0]) && isRare(id)).map(([id]) => id), s: cb })); // k＝性能の名前。items.json と作った日が違っても、名前で合わせられるように
  return Object.keys(out).length + '品・' + n + '通り';
}

// 強化の素材（霊石・グレーリキッド・魂石など）のページに「この素材で強化できる装備」を入れる（2026-12-25）。装備ページの節の説明文にある素材へのリンクを逆にたどる
export function addAugMats(ctx) {
  const { items, esc, BASE, SITE, pageHtml, catOf, cats } = ctx, use = new Map(), byJa = new Map(); // 素材 → 節 → 装備
  for (const [id, x] of items) if (x.ja && !byJa.has(x.ja)) byJa.set(x.ja, id);
  for (const [id, html] of pageHtml) {
    if (!catOf.get(id)) continue;
    for (const [, sec, h2, body] of html.matchAll(/<h2 id="(aug-[^"]*)"[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2 |$)/g)) for (const m of body.matchAll(/\/item\/(\d+)\.html"[^>]*>[^<]*<\/a>(（\+1・\+2もあり）)?/g)) {
      const base = +m[1]; if (catOf.get(base) || !items.get(base)) continue;
      for (const mat of [base, ...(m[2] ? ['+1', '+2'].map(p => byJa.get(items.get(base).ja + p)) : [])]) { if (!mat) continue; if (!use.has(mat)) use.set(mat, new Map()); const u = use.get(mat); if (!u.has(sec)) u.set(sec, [h2.replace(/<[^>]*>/g, '').replace(/^オーグメント（(.*)）$/, '$1').replace(/・(候補ごとの|石ごとの|報告された)?(最大の値|最高値|幅)$|・決まった値$/, ''), new Set()]); u.get(sec)[1].add(id); }
    }
  }
  let n = 0; const ord = new Map(cats.map(([k], i) => [k, i]));
  for (const [mat, u] of use) {
    const f = path.join(SITE, 'item', mat + '.html'); if (!fs.existsSync(f)) continue; const t = fs.readFileSync(f, 'utf8'), i0 = t.search(/<h2[^>]*>入手方法/), at = i0 < 0 ? t.search(/<h2[^>]*>同じ分類/) : i0; if (at < 0) { console.log('素材のページに入れる場所が無い', mat); continue; }
    const all = new Set([...u.values()].flatMap(x => [...x[1]]));
    const html = `<h2 id="augmat">この素材で強化できる装備 <span class="cnt">${all.size}品</span></h2><p class="note">この素材を使うと、下の装備にオーグメント（追加の性能）を付けられます。付く性能と最大の値は、それぞれの装備のページにあります。<a href="${BASE}augstat.html">付けたい性能から探す</a></p>` + [...u].map(([, [how, ids]]) => {
      const g = new Map(); for (const id of ids) { const c = catOf.get(id); if (!g.has(c[0])) g.set(c[0], [c[1], []]); g.get(c[0])[1].push(id); }
      return `<div class="tbl foods"><div class="r h"><div class="c-n">部位・武器</div><div class="c-fx">${esc(how)}</div></div>${[...g].sort((a, b) => ord.get(a[0]) - ord.get(b[0])).map(([, [ja, l]]) => `<div class="r"><div class="c-n">${esc(ja)}<small>${l.length}品</small></div><div class="c-fx">${l.sort((a, b) => (items.get(b).item_level || 0) - (items.get(a).item_level || 0) || a - b).map(i => `<a href="${BASE}item/${i}.html">${esc(items.get(i).ja)}</a>`).join('・')}</div></div>`).join('')}</div>`;
    }).join('');
    fs.writeFileSync(f, t.slice(0, at) + html + t.slice(at)); n++;
  }
  return n;
}
