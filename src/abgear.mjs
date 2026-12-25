// アビリティ・魔法を強化する装備 → abgear.html（2026-12-25・Addness fc1958b6）
// 元はゲームの性能の文だけ。「バーサク効果時間+15」のように、名前の後ろに効き目の言葉が続く物を拾う（名前だけの物・エンチャント・ストック・追加効果は拾わない）
// アビリティの行には、メリットポイント・ジョブポイントの同じ名前の項目も添える
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
const AFTER = '(?:(?:魔法)?(?:効果|性能|ダメージ|回復|命中|攻撃力|能力|成功率|使用|詠唱|再詠唱|消費|発動|範囲|強化|吸収|確率|時TP)|の(?:効果|ダメージ|詠唱|再詠唱|回復)|中|[+\\-]\\d|&|:|アップ|I{1,3}[+アップ])';
const PLAIN = new Set(['ヘイスト', 'リフレシュ', 'リジェネ', 'リレイズ', '回避', 'カウンター', 'スロウ']); // 能力の名前としても使われる物は「+5」だけでは拾わない（スロウ+は自分が遅くなる性能）
// 魔法の系統など、1つの名前でなくまとめて書かれる呼び名（性能の文に出る物を数えて選んだ。2026-12-25）
const WORDS = ['強化魔法', '弱体魔法', '精霊魔法', '暗黒魔法', '回復魔法', '属性耐性魔法', '状態異常耐性魔法', '相乗効果魔法', 'アブゾ系魔法', 'アブゾ系', 'スパイク系魔法', 'スパイク系', 'ゲイン系魔法', 'インデ系魔法', 'インデ系', 'サンバ', 'マニューバ', '魔法剣', '与ブレス', '全状態異常のレジスト'];
const PCT = new Set(['ダブルアタック', 'トリプルアタック', 'ファストキャスト']); // 性能で探すの側の名前に % が付く物
const MANY = 100; // これより多いジョブ特性（ストアTP・ダブルアタックなど）は、性能で探すのページへ案内する
const MAGIC = [['WhiteMagic', '白魔法'], ['BlackMagic', '黒魔法'], ['BardSong', '歌'], ['Ninjutsu', '忍術'], ['BlueMagic', '青魔法'], ['Geomancy', '風水魔法'], ['SummonerPact', '召喚魔法']];
export function writeAbGear({ items, desc, DATA, lsb, hasPage, JOB_LIST, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile }) {
  const load = f => [...readLua(path.join(DATA, f)).values()];
  const key = new Map(); // 名前 → { kind, job, lv, id }
  for (const a of load('job_abilities.lua')) { if (!a.ja || a.ja === '.' || a.type === 'Monster' || a.ja.length < 2) continue; const x = lsb.abil && lsb.abil[a.id]; if (!key.has(a.ja)) key.set(a.ja, { ab: 1, id: a.id, job: x ? x[0] : 0, lv: x ? x[1] : 0 }); }
  for (const s of load('spells.lua')) { const m = MAGIC.find(q => q[0] === s.type); if (!m || !s.ja || s.ja.length < 3 || key.has(s.ja)) continue; key.set(s.ja, { sp: m[1], id: s.id }); }
  // ジョブ特性（レジスト◯◯・◯◯キラーなど）と、性能の文だけに出る呼び名（強化魔法・サンバなど）
  for (const x of load('job_traits.lua')) if (x.ja && x.ja !== '.' && x.ja.length > 1 && !key.has(x.ja)) key.set(x.ja, { tr: 1, id: x.id });
  WORDS.forEach((w, i) => { if (!key.has(w)) key.set(w, { wd: 1, id: i }); });
  const q = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), names = [...key.keys()].sort((a, b) => b.length - a.length), byHead = new Map();
  for (const n of names) { if (!byHead.has(n[0])) byHead.set(n[0], []); byHead.get(n[0]).push([n, new RegExp('^' + q(n) + '(' + AFTER + '.*)')]); }
  const hit = new Map(); let used = new Set();
  for (const [id, it] of items) {
    if (!['Weapon', 'Armor'].includes(it.category) || !it.ja || !hasPage(id)) continue;
    for (let t of String((desc.get(id) || {}).ja || '').split(/[\s　]+/)) {
      if (/^(エンチャント|ストック|追加効果|アフターマス)/.test(t)) continue;
      const pre = /^(潜在能力|コンビネーション|召喚獣|ペット|飛竜|オートマトン|羅盤|[^:&]{1,8}天候|[^:&]{1,4}曜日|日中|夜間)(?:\([^)]*\))?:/.exec(t), body = pre ? t.slice(pre[0].length) : t;
      // 「不意打ち&だまし討ち性能アップ」は両方に入れる。「レジスト◯◯」は名前が頭に来ないので当たらない
      for (const part of body.split('&').map((_, i, a) => a.slice(i).join('&'))) {
        const f = (byHead.get(part[0]) || []).find(([, re]) => re.test(part)); if (!f) continue; const n = f[0];
        if (PLAIN.has(n) && new RegExp('^' + q(n) + '[+\\-:]').test(part)) continue;
        if (!key.get(n).ab && /:リジェネ$/.test(part)) continue; // 「バインド:リジェネ」＝バインド中だけ付く性能
        if (/^(魔法)?スキル/.test(part.slice(n.length))) continue;
        if (!hit.has(n)) hit.set(n, new Map()); const h = hit.get(n); if (!h.has(t)) h.set(t, []); if (!h.get(t).some(x => x[0] === id)) h.get(t).push([id, it]); used.add(id);
      }
    }
  }
  if (hit.size < 100) throw new Error('アビリティを強化する装備の数が少なすぎる：' + hit.size);
  const lvN = it => it.item_level || it.level, a = ([id, it]) => `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a><small>（${it.item_level ? 'IL' + it.item_level : 'Lv' + it.level}）</small>`;
  const merit = load('merit_points.lua'), jp = load('job_points.lua');
  const pts = n => [[merit, 'メリットポイント', 'merits'], [jp, 'ジョブポイント', 'jobpoints']].flatMap(([l, ja, u]) => l.filter(x => x.ja && x.ja.startsWith(n) && !names.some(o => o !== n && o.length > n.length && x.ja.startsWith(o))).map(x => `<a href="${BASE}${u}.html">${ja}</a>：${esc(x.ja)}${x.jadesc ? `<small>（${esc(String(x.jadesc).replace(/\n/g, ''))}）</small>` : ''}`));
  const row = n => {
    const k = key.get(n), h = [...hit.get(n)].map(([t, l]) => { // 同じ名前の段違いは、いちばんレベルの高い1つだけ
      const m = new Map(); for (const x of l) { const o = m.get(x[1].ja); if (!o || lvN(x[1]) > lvN(o[1])) m.set(x[1].ja, x); } return [t, [...m.values()].sort((x, y) => lvN(y[1]) - lvN(x[1]) || x[0] - y[0])]; }); // 数字だけ違う文を並べ（値の大きい順）、文の種類はいちばんレベルの高い装備の順
    const ROM = ['', 'II', 'III', 'IV', 'V', 'VI', 'VII'], base = s => s.replace(/\d+/g, '#').replace(/アップ[IV]+$/, 'アップ'), val = s => { const m = /[+\-](\d+)/.exec(s), o = /アップ([IV]+)$/.exec(s); return m ? +m[1] : o ? ROM.indexOf(o[1]) + 1 : 0; }, top = new Map();
    for (const [t, l] of h) top.set(base(t), Math.max(top.get(base(t)) || 0, lvN(l[0][1])));
    h.sort((x, y) => top.get(base(y[0])) - top.get(base(x[0])) || base(x[0]).localeCompare(base(y[0]), 'ja') || val(y[0]) - val(x[0]));
    const line = ([t, l]) => `<b>${esc(t)}</b>　${l.map(a).join('・')}`, cut = h.length > 7;
    const p = k.ab ? pts(n) : [];
    return `<div class="r" id="a-${k.ab ? 'j' : k.tr ? 't' : k.wd ? 'w' : 's'}${k.id}"><div class="c-n">${k.sp ? `<a href="${BASE}spell/${k.id}.html">${esc(n)}</a>` : `<b>${esc(n)}</b>`}${k.ab && k.lv ? `<small>Lv${k.lv}</small>` : ''}</div><div class="c-fx">${h.slice(0, cut ? 5 : 7).map(line).join('<br>')}${cut ? `<details class="abmore"><summary>残りの${h.length - 5}通りを見る</summary>${h.slice(5).map(line).join('<br>')}</details>` : ''}${p.length ? '<br>' + p.join('<br>') : ''}</div></div>`;
  };
  const num = n => new Set([...hit.get(n).values()].flat().map(x => x[0])).size, many = [...hit.keys()].filter(n => key.get(n).tr && num(n) > MANY).sort((x, y) => num(y) - num(x));
  const ns = [...hit.keys()].filter(n => !many.includes(n)), B = [...JOB_LIST.map(j => [j.ja, 'job-' + j.ens.toLowerCase(), ns.filter(n => key.get(n).ab && key.get(n).job === j.id).sort((x, y) => key.get(x).lv - key.get(y).lv || key.get(x).id - key.get(y).id)]),
    ['そのほかのアビリティ', 'job-etc', ns.filter(n => key.get(n).ab && !JOB_LIST.some(j => j.id === key.get(n).job))],
    ...MAGIC.map(([, ja], i) => [ja, 'mg-' + i, ns.filter(n => key.get(n).sp === ja).sort((x, y) => key.get(x).id - key.get(y).id)]),
    ['ジョブ特性', 'trait', ns.filter(n => key.get(n).tr).sort((x, y) => num(y) - num(x))], ['魔法の系統・そのほか', 'word', ns.filter(n => key.get(n).wd).sort((x, y) => key.get(x).id - key.get(y).id)]].filter(b => b[2].length);
  const html = head(`アビリティ・特性・魔法を強化する装備の一覧（ジョブごと）｜${ns.length}種類｜${SITE_SHORT}`, `FF11の、バーサク・かばう・黙想・ファランクス・ストンスキンなど、決まったアビリティ・ジョブ特性・魔法を強化する装備をまとめて探せる一覧。ジョブごと・魔法の種類ごとに${ns.length}種類。メリットポイントとジョブポイントの項目も載せました。`, `${ORIGIN}/abgear.html`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › アビリティ・特性・魔法を強化する装備</p><h1>アビリティ・特性・魔法を強化する装備 <span class="cnt">${ns.length}種類</span></h1>
<p class="lead">「バーサク効果時間+」のように、性能の文に決まったアビリティ・ジョブ特性・魔法の名前がある装備を、名前ごとに集めました。太字がゲームの性能の文です。</p>
<p class="note">「効果アップ」「性能アップ」だけの物は、何がどれだけ良くなるかが性能の文に書かれていません。装備のページから用語辞典などで確かめてください。同じ名前で段階のある装備は、いちばんレベルの高い物だけを載せています。オーグメントで付く分は <a href="${BASE}augstat.html">オーグメントの性能から探す</a> にあります。</p>
${many.length ? `<p class="note">${many.map(n => `<a href="${BASE}search.html?stat=${encodeURIComponent(n + (PCT.has(n) ? '%' : ''))}">${esc(n)}</a>`).join('・')} は付く装備が多いので、性能で探すのページで値の大きい順に見られます。</p>\n` : ''}<nav class="bands">${B.map(([ja, id, l]) => `<a href="#${id}" data-band="${esc(ja)}">${esc(ja)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="row"><label>名前・効果</label><input type="search" class="tfilter" data-for="abg" placeholder="アビリティ・魔法・装備の名前の一部で絞る（例：ジャンプ・ファランクス）"></div>
<div class="tbl simple2" id="abg"><div class="r h"><div class="c-n">アビリティ・特性・魔法</div><div class="c-fx">性能の文と、その装備</div></div>${B.map(([ja, id, l]) => `<div class="band" id="${id}" data-band="${esc(ja)}">${esc(ja)} <span>${l.length}種類</span></div>${l.map(row).join('')}`).join('')}</div>
<p class="same"><a href="${BASE}ability/index.html">アビリティの一覧</a><a href="${BASE}search.html">性能で探す</a><a href="${BASE}setbonus.html">揃えると効果が付く装備</a></p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, 'abgear.html'), html);
  // 入口：アビリティの一覧・ジョブのページの行の名前と、魔法のページ
  let link = 0; const at = n => `${BASE}abgear.html#a-${key.get(n).ab ? 'j' : 's'}${key.get(n).id}`;
  for (const f of ['ability/index.html', ...JOB_LIST.map(j => `job/${j.ens.toLowerCase()}.html`)]) {
    const p = path.join(SITE, f); if (!fs.existsSync(p)) continue; const t = fs.readFileSync(p, 'utf8');
    const u = t.replace(/(<div class="r" data-id="(\d+)">(?:<div class="c-no">[^<]*<\/div>)?<div class="c-n"><b>)([^<]+)(<\/b>)/g, (x, a1, id, ja, b1) => (hit.has(ja) && key.get(ja).ab && key.get(ja).id === +id ? (link++, `${a1}<a href="${at(ja)}" title="強化する装備を見る">${ja}</a>${b1}`) : x));
    if (u !== t) fs.writeFileSync(p, u);
  }
  for (const n of ns) { if (!key.get(n).sp) continue; const p = path.join(SITE, 'spell', key.get(n).id + '.html'); if (!fs.existsSync(p)) continue; const t = fs.readFileSync(p, 'utf8'); if (t.split('</main>').length !== 2) continue; link++;
    fs.writeFileSync(p, t.replace('</main>', () => `<p class="same"><a href="${at(n)}">${esc(n)}を強化する装備</a></p></main>`)); }
  return { count: ns.length, link, gear: used.size, by: B.map(b => b[0] + b[2].length).join('・'), urls: [`${ORIGIN}/abgear.html`], tile: tile(`${BASE}abgear.html`, 'アビリティ・特性・魔法を強化する装備', ns.length, '強', 'ex hot') };
}
