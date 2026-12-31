// 性能ごとの装備一覧（stat/◯◯.html）：部位ごとの上位と、ジョブごとに各部位の最大を足した合計（2026-12-25・Addness fc1958b6）
//  「ファストキャスト 装備」のように性能の名前で探す人が読む固定のページ。それまでは search.html（ボタンを押すと出る）しか無く、検索から中身が見えなかった
//  元は build.mjs の equip（ゲーム内の説明文を分解した物）だけ。オーグメント・セット効果・条件付きの性能は入らない。毎日自動で作り直す
//  上限の数字は src/caps.mjs（上限のページ）と同じ
import fs from 'node:fs'; import path from 'node:path'; import { vagueStat } from './vague.mjs'; import { STAT_HOW, statHow } from './stathow.mjs';
// [ページ名, 性能の鍵, 見出しの名前, 組, 向き(1=大きい順 -1=小さい順), 呼び名, 上限(合計と比べる数・無ければ 0), ひとこと, 合計の表を出すか]
export const STAT_PAGES = [
  ['hp', 'HP', 'HP', 'base', 1, 'HP装備・HPブースト・最大HP', 0, '', 1],
  ['mp', 'MP', 'MP', 'base', 1, 'MP装備・MPブースト・最大MP', 0, '', 1],
  ['str', 'STR', 'STR', 'base', 1, 'STR装備・STRブースト', 0, '', 1],
  ['dex', 'DEX', 'DEX', 'base', 1, 'DEX装備・DEXブースト', 0, '', 1],
  ['vit', 'VIT', 'VIT', 'base', 1, 'VIT装備・VITブースト', 0, '', 1],
  ['agi', 'AGI', 'AGI', 'base', 1, 'AGI装備・AGIブースト', 0, '', 1],
  ['int', 'INT', 'INT', 'base', 1, 'INT装備・INTブースト', 0, '', 1],
  ['mnd', 'MND', 'MND', 'base', 1, 'MND装備・MNDブースト', 0, '', 1],
  ['chr', 'CHR', 'CHR', 'base', 1, 'CHR装備・CHRブースト', 0, '', 1],
  ['haste', 'ヘイスト%', 'ヘイスト', 'phys', 1, 'ヘイスト装備・装備ヘイスト・攻撃間隔', 25, '装備のヘイストの上限は25%です。魔法や歌の分は、別の枠で足されます。', 1],
  ['store-tp', 'ストアTP', 'ストアTP', 'phys', 1, 'STP・ストアTP装備・得TP', 0, '', 1],
  ['double-attack', 'ダブルアタック%', 'ダブルアタック', 'phys', 1, 'DA・ダブルアタック装備', 0, '', 1],
  ['triple-attack', 'トリプルアタック%', 'トリプルアタック', 'phys', 1, 'TA・トリプルアタック装備', 0, '', 1],
  ['ws-damage', 'ウェポンスキルのダメージ%', 'ウェポンスキルのダメージ', 'phys', 1, 'WSダメージ・WSD・WSダメージアップ', 0, '', 1],
  ['critical', 'クリティカルヒット%', 'クリティカルヒット', 'phys', 1, 'クリティカル率・クリティカルヒット率アップ', 0, '', 1],
  ['critical-damage', 'クリティカルヒットダメージ%', 'クリティカルヒットダメージ', 'phys', 1, 'クリティカルダメージアップ', 0, '', 1],
  ['dual-wield', '二刀流', '二刀流', 'phys', 1, '二刀流効果アップ', 0, '攻撃間隔の短縮は、ヘイストと二刀流を合わせて80%までです。', 1],
  ['accuracy', '命中', '命中', 'phys', 1, '命中装備', 0, '', 1],
  ['attack', '攻', '攻', 'phys', 1, '攻撃力・攻撃装備', 0, '', 1],
  ['damage-limit', '物理ダメージ上限%', '物理ダメージ上限', 'phys', 1, 'ダメージ上限アップ・PDL', 0, '', 1],
  ['skillchain', '連携ボーナス', '連携ボーナス', 'phys', 1, '連携ダメージ', 50, '装備やジョブ特性などを合わせて、上限は50%です。', 1],
  ['tp-bonus', 'TPボーナス', 'TPボーナス', 'phys', 1, 'TPボーナス装備', 0, '', 0],
  ['quadruple-attack', 'クワッドアタック%', 'クワッドアタック', 'phys', 1, 'QA・クワッドアタック装備', 0, '', 1],
  ['regain', 'リゲイン', 'リゲイン', 'phys', 1, 'オートリゲイン・TPが自動で増える装備', 0, '', 1],
  ['zanshin', '残心', '残心', 'phys', 1, '残心装備', 0, '', 1],
  ['kick-attacks', '蹴撃', '蹴撃', 'phys', 1, '蹴撃装備・モンクの蹴り', 0, '', 1],
  ['ranged-accuracy', '飛命', '飛命', 'rng', 1, '飛命装備・遠隔命中', 0, '', 1],
  ['ranged-attack', '飛攻', '飛攻', 'rng', 1, '飛攻装備・遠隔攻撃力', 0, '', 1],
  ['snapshot', 'スナップショット', 'スナップショット', 'rng', 1, 'スナップ・遠隔攻撃の構え時間', 70, '装備・魔法・アビリティなどを全部合わせて70%までです。', 1],
  ['rapid-shot', 'ラピッドショット', 'ラピッドショット', 'rng', 1, 'ラピッド', 0, '', 1],
  ['fast-cast', 'ファストキャスト%', 'ファストキャスト', 'mag', 1, 'FC・ファストキャスト装備・詠唱短縮', 80, '詠唱時間の短縮は、ジョブ特性なども合わせて80%までです。', 1],
  ['magic-attack', '魔攻', '魔攻', 'mag', 1, '魔法攻撃力・魔攻装備', 0, '', 1],
  ['magic-accuracy', '魔命', '魔命', 'mag', 1, '魔法命中率・魔命装備', 0, '「魔命スキル」は別の性能なので、ここには入りません。', 1],
  ['magic-damage', '魔法ダメージ', '魔法ダメージ', 'mag', 1, '魔法ダメージ装備', 0, '', 1],
  ['magic-burst', 'マジックバーストダメージ', 'マジックバーストダメージ', 'mag', 1, 'MBダメージ・MBボーナス・マジックバースト', 40, '上限は40%です。「マジックバーストダメージII」は、これとは別に足されます。', 1],
  ['magic-burst-ii', 'マジックバーストダメージII', 'マジックバーストダメージII', 'mag', 1, 'MBダメージII', 0, '「マジックバーストダメージ」の上限40%とは、別に足されます。', 1],
  ['cure-potency', 'ケアル回復量%', 'ケアル回復量', 'mag', 1, 'ケアル回復量アップ・回復量装備', 50, '上限は50%です。「ケアル回復量II」は、別に30%まで足されます。', 1],
  ['refresh', 'リフレシュ', 'リフレシュ', 'mag', 1, 'オートリフレシュ・MP回復装備', 0, '', 1],
  ['conserve-mp', 'コンサーブMP', 'コンサーブMP', 'mag', 1, 'コンサーブ', 0, '', 1],
  ['enhancing-duration', '強化魔法の効果時間%', '強化魔法の効果時間', 'mag', 1, '強化延長・強化魔法効果時間アップ', 0, '', 1],
  ['spell-interruption', '詠唱中断率%', '詠唱中断率ダウン', 'mag', -1, '詠唱中断・アクアベール', 0, '', 1],
  ['enhancing-skill', '強化魔法スキル', '強化魔法スキル', 'mag', 1, '強化スキル', 0, '', 1],
  ['enfeebling-skill', '弱体魔法スキル', '弱体魔法スキル', 'mag', 1, '弱体スキル', 0, '', 1],
  ['elemental-skill', '精霊魔法スキル', '精霊魔法スキル', 'mag', 1, '精霊スキル', 0, '', 1],
  ['healing-skill', '回復魔法スキル', '回復魔法スキル', 'mag', 1, '回復スキル', 0, '', 1],
  ['dark-skill', '暗黒魔法スキル', '暗黒魔法スキル', 'mag', 1, '暗黒スキル', 0, '', 1],
  ['divine-skill', '神聖魔法スキル', '神聖魔法スキル', 'mag', 1, '神聖スキル', 0, '', 1],
  ['summoning-skill', '召喚魔法スキル', '召喚魔法スキル', 'mag', 1, '召喚スキル', 0, '', 1],
  ['blue-skill', '青魔法スキル', '青魔法スキル', 'mag', 1, '青スキル', 0, '', 1],
  ['blood-pact', '契約の履行使用間隔', '契約の履行使用間隔の短縮', 'mag', -1, '履行間隔・履行短縮', 0, '', 1],
  ['cure-cast', 'ケアル詠唱時間%', 'ケアル詠唱時間の短縮', 'mag', -1, 'ケアル詠唱短縮・ケアルFC', 80, 'ファストキャストなどと合わせて、短縮は80%までと考えられています。', 1],
  ['waltz-potency', 'ワルツ回復量%', 'ワルツ回復量', 'mag', 1, 'ワルツ・ワルツ回復量アップ', 0, '', 1],
  ['singing-skill', '歌唱スキル', '歌唱スキル', 'mag', 1, '歌スキル', 0, '', 1],
  ['ninjutsu-skill', '忍術スキル', '忍術スキル', 'mag', 1, '忍術スキル装備', 0, '', 1],
  ['avatar-perpetuation', '召喚獣維持費', '召喚獣維持費の軽減', 'mag', -1, '維持費・召喚維持費・維持費軽減', 0, '', 1],
  ['hmp', 'ヒーリングMP', 'ヒーリングMP', 'mag', 1, 'hMP・ヒーリング装備・休憩のMP回復', 0, '', 1],
  ['damage-taken', '被ダメージ%', '被ダメージダウン', 'def', -1, '被ダメージカット・DT・被ダメージ装備・ダメージカット装備', 50, '装備の上限は−50%です。被物理ダメージ・被魔法ダメージも、それぞれ合わせて−50%までです。', 1],
  ['physical-damage-taken', '被物理ダメージ%', '被物理ダメージダウン', 'def', -1, '被物理カット・PDT', 50, '「被ダメージ」と合わせて、上限は−50%です。', 1],
  ['magic-damage-taken', '被魔法ダメージ%', '被魔法ダメージダウン', 'def', -1, '被魔法カット・MDT', 50, '「被ダメージ」などと合わせて、上限は−50%です。', 1],
  ['magic-evasion', '魔回避', '魔回避', 'def', 1, '魔法回避率・魔回避装備・レジスト', 0, '', 1],
  ['evasion', '回避', '回避', 'def', 1, '回避装備', 0, '', 1],
  ['subtle-blow', 'モクシャ', 'モクシャ', 'def', 1, 'モクシャ装備', 50, '上限は50です。「モクシャII」は、合わせて75まで足されます。', 1],
  ['counter', 'カウンター', 'カウンター', 'def', 1, 'カウンター装備', 0, '', 1],
  ['regen', 'リジェネ', 'リジェネ', 'def', 1, 'オートリジェネ・HP回復装備', 0, '', 1],
  ['enmity-up', '敵対心', '敵対心アップ', 'def', 1, 'ヘイト装備・敵対心+', 200, '装備の上限は＋200です。', 1],
  ['enmity-down', '敵対心', '敵対心ダウン', 'def', -1, '敵対心マイナス・ヘイトを下げる装備', 50, '装備の上限は−50です。', 1],
  ['movement', '移動速度%', '移動速度', 'etc', 1, '足が速くなる装備・移動速度アップ・移動が早い装備・移動早い', 0, '移動速度アップの装備は、いちばん高い物だけが効きます。', 0],
  ['treasure-hunter', 'トレジャーハンター', 'トレジャーハンター', 'etc', 1, 'トレハン・TH・トレハン装備', 0, '', 0],
];
export const statUrl = (k, v = 1) => { const p = STAT_PAGES.find(x => x[1] === k && (v < 0) === (x[4] < 0)); // 向きが逆の装備（ヘイスト−など）は一覧に入らないので、リンクもしない
  return p ? `stat/${p[0]}.html` : ''; };
const G = [['base', '基本の能力'], ['phys', '近接攻撃'], ['rng', '遠隔攻撃'], ['mag', '魔法'], ['def', '守り・敵対心'], ['etc', 'そのほか']], TOP = 15;
export const statNav = (BASE, esc, cur) => `<nav class="catnav">${G.map(([g, ja]) => `<div><span class="lbl">${ja}</span>${STAT_PAGES.filter(p => p[3] === g).map(p => (p[0] === cur ? `<b>${esc(p[2])}</b>` : `<a href="${BASE}stat/${p[0]}.html">${esc(p[2])}</a>`)).join('')}</div>`).join('')}</nav>`;
export function writeStatPages({ raceShort, SITE, equip, catOf, ALL_CATS, JOB_LIST, acq, coverOf, qs, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile, asof }) {
  fs.mkdirSync(path.join(SITE, 'stat'), { recursive: true });
  const perJob = new Map(JOB_LIST.map(j => [j.id, []])); // ジョブのページに出す合計
  const badHow = Object.keys(STAT_HOW).filter(k => !STAT_PAGES.some(p => p[0] === k)); if (badHow.length) throw new Error('効き方：性能のページに無い名前 ' + badHow.join());
  const urls = [], ARM = ALL_CATS.filter(c => c[3] === 'armor' && c[0] !== 'shield'), all = JOB_LIST.reduce((a, j) => a | (1 << j.id), 0);
  const jobs = m => ((m & all) === all ? '全ジョブ' : JOB_LIST.filter(j => m & (1 << j.id)).map(j => j.jas).join('')), lv = it => (it.item_level ? `IL${it.item_level}` : `Lv${it.level}`);
  const link = e => `<a href="${BASE}item/${e.id}.html">${esc(e.it.ja)}</a>`, slot = e => (catOf.get(e.id) || [])[0];
  for (const [slug, k, ja, , dir, alias, cap, memo, sum] of STAT_PAGES) {
    const pc = /%$/.test(k) ? '%' : '', fmt = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}${pc}`, val = e => e.st.main[k];
    const list = equip.filter(e => val(e) && Math.sign(val(e)) === dir && catOf.get(e.id)).sort((a, b) => (val(b) - val(a)) * dir || (b.it.item_level || 0) - (a.it.item_level || 0) || b.it.level - a.it.level || b.id - a.id);
    if (list.length < 5) { console.log('性能ごとの一覧：装備が少ないので作らない', k, list.length); continue; }
    const secs = [...ARM.map(c => [c[0], c[1], list.filter(e => slot(e) === c[0])]), ['shield', '盾', list.filter(e => slot(e) === 'shield')], ['weapon', '武器・矢弾・グリップ', list.filter(e => (catOf.get(e.id) || [])[3] === 'weapon')]].filter(x => x[2].length);
    const row = e => `<div class="r hasv"><div class="c-n">${link(e)}<small>${lv(e.it)}・${esc(jobs(e.it.jobs || 0))}${raceShort(e.it.races) ? `・${esc(raceShort(e.it.races))}` : ''}</small></div><div class="c-v">${fmt(val(e))}</div><div class="c-fx">${esc(e.text.replace(/\n+/g, '　'))}${acq(e.id)}</div></div>`;
    // ジョブごと：防具の10部位で、いちばん大きい物を足す（耳と指は違う品を2つ）
    const byJob = !sum ? [] : JOB_LIST.map(j => { const pick = ARM.flatMap(c => { const n = c[0] === 'ear' || c[0] === 'ring' ? 2 : 1, out = [], nm = new Set(); for (const e of list) { if (slot(e) !== c[0] || !((e.it.jobs || 0) & (1 << j.id)) || nm.has(e.it.ja) || coverOf(e.id).length) continue; nm.add(e.it.ja); out.push([c[1], e]); if (out.length === n) break; } return out; }); return { j, pick, t: pick.reduce((a, [, e]) => a + val(e), 0) }; }).filter(x => x.pick.length).sort((a, b) => (b.t - a.t) * dir);
    for (const x of byJob) if (x.pick.length >= 2) perJob.get(x.j.id).push([slug, ja, STAT_PAGES.find(p => p[0] === slug)[3], fmt(x.t), cap && Math.abs(x.t) >= cap ? 1 : 0, x.pick.length]);
    const jt = byJob.length ? `<h2 id="job">ジョブごとの合計の目安</h2><p>自分の装備で計算する時は<a href="${BASE}set.html">装備一式の合計</a>へ。</p><p>そのジョブが装備できる物から、頭・胴・両手・両脚・両足・首・腰・背・耳2つ・指2つで、いちばん${dir > 0 ? '大きい' : '効果の大きい'}物を選んで足した数です。武器・盾・オーグメント・セット効果・条件付きの性能は入れていません。性能の文に数字の書いていない装備（「効果アップ」とだけある物）も足していないので、実際はこれより上げられることがあります。ほかの部位もふさぐ装備（胴と両脚が一体の物など）も除いています。${cap ? `上限（${dir < 0 ? '−' : ''}${cap}${pc}）を超えた分は効きません。` : ''}</p><div class="tbl foods"><div class="r h hasv"><div class="c-n">ジョブ</div><div class="c-v">合計</div><div class="c-fx">選んだ装備</div></div>${byJob.map(x => `<div class="r hasv"><div class="c-n"><a href="${BASE}search.html?${qs({ job: x.j.id, stat: k })}">${esc(x.j.ja)}</a></div><div class="c-v">${fmt(x.t)}${cap && Math.abs(x.t) >= cap ? '<small>上限に届く</small>' : ''}</div><div class="c-fx">${x.pick.map(([s, e]) => `${s}：${link(e)}（${fmt(val(e))}）`).join('、')}</div></div>`).join('')}</div>` : '';
    const url = `${ORIGIN}/stat/${slug}.html`; urls.push(url);
    const best = secs.filter(s => s[0] !== 'weapon').map(([, s, l]) => [s, l[0]]).sort((a, b) => (val(b[1]) - val(a[1])) * dir).slice(0, 3);
    fs.writeFileSync(path.join(SITE, 'stat', `${slug}.html`), head(`${ja}の装備一覧（${list.length.toLocaleString()}件）｜部位ごとの上位${byJob.length ? '・ジョブ別の合計' : ''}｜${SITE_SHORT}`,
      `FF11で「${ja}」が付いた装備${list.length.toLocaleString()}件を、部位ごとに効果の大きい順で並べました。${best.map(([s, e]) => `${s}は${e.it.ja}の${fmt(val(e))}`).join('、')}など。${memo}`, url)
      + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}search.html">性能で探す</a> › ${esc(ja)}</p><h1>${esc(ja)}の装備一覧 <span class="cnt">${list.length.toLocaleString()}件</span></h1>
<p class="lead" data-a="${esc(alias)}">「${esc(k.replace(/%$/, ''))}」が付いた装備を、部位ごとに効果の大きい順で上から${TOP}件まで並べました。${esc(memo)}</p>
<p>数字は、ゲーム内の説明文にある、いつでも効く分です。オーグメントで付く分は<a href="${BASE}augstat.html">オーグメントの性能から探す</a>、上限の決まりは<a href="${BASE}caps.html">上限（キャップ）の一覧</a>へ。</p>${statHow(slug, ja, esc)}${vagueStat(slug, BASE)}
<nav class="catnav"><div><span class="lbl">このページ</span>${secs.map(([id, s, l]) => `<a href="#${id}">${s}<span class="cnt">${l.length}</span></a>`).join('')}${jt ? '<a href="#job">ジョブごとの合計</a>' : ''}</div></nav>
${secs.map(([id, s, l]) => `<h2 id="${id}">${s} <span class="cnt">${l.length}件${l.length > TOP ? `中 ${TOP}件` : ''}</span></h2><div class="tbl foods"><div class="r h hasv"><div class="c-n">名前</div><div class="c-v">${esc(ja)}</div><div class="c-fx">性能（ゲーム内の表記）</div></div>${l.slice(0, TOP).map(row).join('')}</div><!--aug:${id}-->${l.length > TOP ? `<p class="more"><a href="${BASE}search.html?${qs(id === 'weapon' ? { stat: k } : { cat: id, stat: k })}">${id === 'weapon' ? '全部の部位' : s}の残りも性能で探す</a></p>` : ''}`).join('\n')}
${jt}
<h2 id="others">ほかの性能の装備一覧</h2>${statNav(BASE, esc, slug)}<p class="note">${esc(asof.note)}の装備です。</p></main>` + foot);
  }
  // ジョブのページ（job/◯◯.html）の「部位ごとの上位」の後に、性能ごとの合計の目安を足す（ジョブのページはこの後に書き出すので、build.mjs がその後に呼ぶ）
  const toJobs = () => { let nj = 0; for (const j of JOB_LIST) { const f = path.join(SITE, 'job', `${j.ens.toLowerCase()}.html`), l = perJob.get(j.id); if (!fs.existsSync(f) || !l.length) continue; const h = fs.readFileSync(f, 'utf8'), mk = '<h2 id="jb-ab"', nv = '<a href="#jb-ab">'; if (h.split(mk).length !== 2) { console.log('性能ごとの合計：入れる所が無い', j.ja); continue; }
    const t = `<h2 id="jb-sum">${esc(j.ja)}の性能ごとの合計の目安</h2><p>${esc(j.ja)}が装備できる防具と装身具で、部位ごとにいちばん効果の大きい物を選んで足した数です（耳と指は2つずつ）。武器・盾・オーグメント・セット効果・条件付きの性能と、ほかの部位もふさぐ装備（オンカスーツなど）は入れていません。選んだ装備は、性能の名前を押すと出る一覧の下にあります。</p>${G.map(([g, gj]) => { const r = l.filter(x => x[2] === g); return r.length ? `<h3>${gj}</h3><ul class="chips">${r.map(x => `<li><a href="${BASE}stat/${x[0]}.html#job">${esc(x[1])}</a> <b>${x[3]}</b>${x[4] ? '<small>（上限に届く）</small>' : ''}</li>`).join('')}</ul>` : ''; }).join('')}`;
    fs.writeFileSync(f, h.replace(mk, () => t + mk).replace(nv, () => '<a href="#jb-sum">性能ごとの合計</a>' + nv)); nj++; }
    console.log('ジョブのページに性能ごとの合計', nj); if (nj !== JOB_LIST.length) throw new Error('性能ごとの合計が入らないジョブのページがある ' + nj); };
  // 部位ごとの表の下に、オーグメントで付く装備の上位を足す（表は装備そのものの値だけなので、背のアンバスケードのマントなどが抜けて見える・2026-12-31）。オーグメントの集計（augstat.mjs）はこの後に出来るので、build.mjs がその後に呼ぶ
  const toAug = best => { const by = new Map(equip.map(e => [e.id, e])), CAPE = new Set(Object.keys(JSON.parse(fs.readFileSync(new URL('./augcape.json', import.meta.url), 'utf8')).ids).map(Number)); let n = 0; // アンバスケードのジョブマント22品はどれも同じ値なので、1つにまとめて書く
    for (const [slug, k, , , dir] of STAT_PAGES) { const f = path.join(SITE, 'stat', `${slug}.html`); if (!fs.existsSync(f)) continue; const pc = /%$/.test(k) ? '%' : '', fmt = v => `${v > 0 ? '+' : '−'}${Math.abs(v)}${pc}`;
      const nm = k === '敵対心' ? k + (dir < 0 ? '-' : '+') : [k, k.replace(/%$/, ''), k === '詠唱中断率%' ? '詠唱中断率ダウン' : ''].find(x => x && best.has(x)), sg = nm === '詠唱中断率ダウン' ? -1 : 1;
      const l = [...(best.get(nm) || [])].map(([id, v]) => { const e = by.get(+id); return e && catOf.get(e.id) ? [e, v * sg, v * sg + (e.st.main[k] || 0)] : 0; }).filter(x => x && Math.sign(x[1]) === dir && Math.sign(x[2]) === dir).sort((a, b) => (b[2] - a[2]) * dir || (b[0].it.item_level || 0) - (a[0].it.item_level || 0) || b[0].it.level - a[0].it.level || b[0].id - a[0].id);
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/<!--aug:([a-z0-9]+)-->/g, (_, c) => { const s = l.filter(([e]) => c === 'weapon' ? catOf.get(e.id)[3] === 'weapon' : slot(e) === c); if (!s.length) return ''; n++;
        const cs = s.filter(([e]) => CAPE.has(e.id)), same = cs.length > 1 && cs.every(x => x[2] === cs[0][2]), u = same ? s.filter(x => !CAPE.has(x[0].id) || x === cs[0]) : s, rest = u.slice(5).reduce((a, x) => a + (same && x === cs[0] ? cs.length : 1), 0);
        return `<p class="note"><b>オーグメントで付く装備</b>（装備の値と、付いた時の最大の値を足した数）：${u.slice(0, 5).map(([e, , t]) => `${same && e === cs[0][0] ? `<a href="${BASE}augment.html#cape">アンバスケードのジョブマント</a><small>（${cs.length === 22 ? '全ジョブに1つずつ' : cs.length + '品'}）</small>` : `${link(e)}<small>（${esc(jobs(e.it.jobs || 0))}）</small>`} <b>${fmt(t)}</b>`).join('・')}${rest ? ` ほか${rest}品` : ''}　<a href="${BASE}augstat.html?${esc(qs({ stat: nm, ...(c === 'weapon' ? {} : { cat: c }), sort: 'sum' }))}">${c === 'weapon' ? '全部の部位の' : ''}一覧を見る</a></p>`; })); }
    console.log('性能ごとの一覧に足したオーグメントの行', n); };
  console.log('性能ごとの装備一覧', urls.length);
  return { urls, toJobs, toAug, tile: tile(`${BASE}stat/haste.html`, '性能ごとの装備一覧', urls.length, '性', 'it hot') };
}
