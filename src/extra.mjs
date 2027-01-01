// そのほかの一覧（Windower Resources・BSD）：称号・マウント・メリットポイント・ジョブポイント・ジョブ特性・状態・モンスターの技・モンストロス・エリア
import { joinWrap } from './gametext.mjs';
import { mi } from './mapimg.mjs';
import fs from 'node:fs';
import { enName, mergeSkills, namedFam } from './family.mjs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { buffFx } from './buffx.mjs';
import { mobSkillFx } from './mobskill.mjs';
import { dropCampNpc } from './campnpc.mjs';

export function writeExtra(ctx) {
  const { BLOG_JOB, mobName, JOB_LIST, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile, items, desc, latent, titleAcq, linkJa, lsb: lsbIn } = ctx;
  const urls = [];
  const write = (rel, html) => { const f = path.join(SITE, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); urls.push(`${ORIGIN}/${rel}`); };
  const load = f => (fs.existsSync(path.join(DATA, f + '.lua')) ? [...readLua(path.join(DATA, f + '.lua')).values()].filter(x => x.ja && x.ja !== '.') : []);
  const crumb = (...p) => `<p class="crumb"><a href="${BASE}">トップ</a>${p.map(x => ` › ${x}`).join('')}</p>`;
  const ffo = ja => `https://wiki.ffo.jp/search.cgi?CCC=%E6%84%9B&amp;Command=Search&amp;qf=${encodeURIComponent(ja)}&amp;order=match&amp;ffotype=title&amp;type=title`;
  const jobById = new Map(JOB_LIST.map(j => [j.id, j]));
  const filterBox = id => `<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="${id}" placeholder="名前の一部で絞る（日本語・英語）"></div>`;
  const page = (rel, title, desc, h1, cnt, body, scripts = true) => write(rel, head(`${title}｜${SITE_SHORT}`, desc, `${ORIGIN}/${rel}`)
    + `<main class="wide">${crumb(esc(h1))}<h1>${esc(h1)} <span class="cnt">${cnt}</span></h1>${body}</main>${scripts ? `<script src="${BASE}list.js?v=${VER['list.js']}"></script>` : ''}` + foot);
  const counts = {};

  // 称号（チェックリスト）
  const titles = load('titles').filter(t => t.id).sort((a, b) => a.id - b.id);
  counts.titles = titles.length;
  // 分け方（fetch_lsb.mjs の titleGroup＝称号を変えるNPCの場所ごと。無い物は名前の型で討伐／そのほか）
  const tgF = path.join(DATA, 'lsb.json');
  const tg = (fs.existsSync(tgF) && JSON.parse(fs.readFileSync(tgF, 'utf8')).titleGroup) || null;
  const TG = [['sandoria', 'サンドリア（南サンドリアで変える）'], ['bastok', 'バストゥーク（バストゥーク港で変える）'], ['windurst', 'ウィンダス（ウィンダス石の区で変える）'],
    ['jeuno', 'ジュノ（ジュノ下層で変える）'], ['outpost', '辺境の町（カザム・ノーグ・ラバオ・マウラ・セルビナで変える）'], ['hnm', '討伐：HNM（カザム・ラバオ・マウラ・セルビナで変える）'],
    ['portjeuno', '討伐：アビセア（ジュノ港で変える）'], ['cop', 'プロマシア（タブナジア地下壕で変える）'], ['toau', 'アトルガン（アトルガン白門で変える）'],
    ['wotg', 'アルタナ（過去のクエスト・ミッションで付く）'], ['soa', 'アドゥリン（クエスト・ミッションで付く）'], ['rov', '星唄（ミッションで付く）'],
    ['nm', '討伐：アドゥリン以降など（NMの名前の称号）'], ['other', 'そのほか（アドゥリン以降のクエスト・ミッションなど）']];
  const tKey = t => (tg && tg[t.id]) || (/^[ァ-ヴー・　\s]+$/.test(t.ja) ? 'nm' : 'other');
  const tGroups = tg ? TG.map(([k, ja], i) => [ja, `tt${i + 1}`, titles.filter(t => tKey(t) === k)]).filter(g => g[2].length) : null;
  // 変える所と料金・付く条件（src/title_change.json。tools/titles/change.mjs・2026-12-25）
  const tcF = new URL('./title_change.json', import.meta.url), TC = JSON.parse(fs.readFileSync(tcF, 'utf8'));
  const TW = [['S', '南サンドリア', 'K-6', 'Moozo-Koozo'], ['B', 'バストゥーク港', 'I-7', 'Styi Palneh'], ['W', 'ウィンダス石の区', 'H-10', 'Burute-Sorute'], ['J', 'ジュノ下層', 'I-8（吟遊詩人の酒場の2階）', 'Tuh Almobankha'], ['P', 'ジュノ港', 'J-8', 'Zuah Lepahnyu'], ['s', 'セルビナ', 'I-9', 'Yulon-Polon'], ['m', 'マウラ', 'I-8', 'Willah Maratahya'], ['r', 'ラバオ', 'G-8', 'Shupah Mujuuk'], ['k', 'カザム', 'G-7', 'Eron-Tomaron'], ['n', 'ノーグ', 'G-7', 'Quntsu-Nointsu'], ['t', 'タブナジア地下壕', '2階 H-9', 'Aligi-Kufongi'], ['a', 'アトルガン白門', 'E-9', 'Koyol-Futenol'], ['x', '南サンドリア〔Ｓ〕', 'L-8', 'Tamba-Namba'], ['y', 'バストゥーク商業区〔Ｓ〕', 'I-9', 'Bhio Fehriata'], ['z', 'ウィンダス水の区〔Ｓ〕', '北 G-10', 'Cattah Pamjah'], ['d', '西アドゥリン', 'H-8', 'Debadle-Levadle']];
  const twN = new Map(TW.map(x => [x[0], x[1]])), zId = new Map(load('zones').map(z => [z.ja, z.id]));
  const tWhere = id => { const o = TC[id]; if (!o || !o[0].length) return ''; const k = o[0].join(''); if (k === 'c') return '<small class="acq1"><b>変える所</b>ジュノ下層（H-9）の Chatnachoq・モブリンマーブル1</small>';
    const set = new Set(o[0]), ps = []; for (const [g, n] of [['SBW', '3つの国'], ['smrk', 'セルビナ・マウラ・ラバオ・カザム'], ['xyz', '過去の3つの国']]) if ([...g].every(c => set.has(c))) { ps.push(n); [...g].forEach(c => set.delete(c)); }
    for (const [c, n] of twN) if (set.has(c)) ps.push(n); return `<small class="acq1"><b>変える所</b>${ps.join('・')}${o[1] ? `・${o[1]}ギル` : ''}</small>`; };
  // 「入手」が分からない称号だけ、付く条件を用語辞典の一覧から（注の「※」から後ろは出さない）
  const tHow = id => { const o = TC[id]; if (!o || !o[2].length) return ''; const s = o[2].slice(0, 2).map(x => { const m = /^(\S+回) (お世話|モンスター飼育)/.exec(x); return (m ? (m[2] === 'お世話' ? `モンスター飼育で、モンスターに触る：累計${m[1]}` : `モンスター飼育を終える：累計${m[1]}`) : x.replace(/^(?:※|-\s)/, '').replace(/※.*$/, '').replace(/^(\S+) (.*?)(?:総?数)?が?、?累計で左記の.*$/, '$2：累計$1').replace(/（?要検証）?/g, '（目安）').replace(/（（目安）/g, '（目安').replace(/([^（])\?$/, '$1（未確認）')).replace(/「\s*([^」]*?)\s*」/g, '「$1」').trim().replace(/^「?([A-Z][A-Za-z' .-]+)」?$/, '$1を倒す'); }).filter(Boolean); return s.length ? `<small class="acq1"><b>入手</b>${esc(s.join('・'))}</small>` : ''; };
  const tWho = `<h2 id="bard" data-a="称号を変える人・称号の変え方・称号変更NPC・称号変更・旅する吟遊詩人・Traveling Bard・Title Changer">称号を変える人（旅する吟遊詩人）の場所</h2><p>一度もらった称号には、ギルを払うと、いつでも付け替えられます。変えられる称号と料金は人ごとに違い、下の一覧の「変える所」に書いてあります。リストを見るだけなら無料です。ヴァナ時間の1日に1回は、無料で「おまかせ」にもできます（どれになるかは運です）。</p><ul class="chips">${TW.map(([k, z, g, n]) => { const i = zId.get(z); if (i == null) console.log('称号を変える人：無いエリア', z); return `<li>${i != null ? `<a href="${BASE}maps/${i}.html">${z}</a>` : z} <small>${g}・${n}</small></li>`; }).join('')}</ul>`;
  const tRow = t => `<div class="r" data-id="${t.id}"><div class="c-n"><b>${esc(t.ja)}</b></div><div class="c-fx">${esc(t.en)}${(h => (!h || (/<\/b>関連：[^・<]*<\/small>/.test(h) && tHow(t.id)) ? tHow(t.id) : linkJa(h)))(titleAcq ? titleAcq(t.id) : '')}${tWhere(t.id)}</div><div class="c-x"><a href="${ffo(t.ja)}" rel="noopener" target="_blank">見る</a></div></div>`;
  page('titles.html', `称号の一覧（${titles.length}件）・チェックリスト`, `FF11の称号${titles.length}件の一覧（日本語名・英語名）。付く条件、付け替えられる場所と料金、称号を変えるNPCの場所も。持っている称号にチェックを付けて、取り忘れを確認できます。`, '称号', `${titles.length}件`,
    `<p class="lead">持っている称号にチェックを付けると、「まだの物だけ」で取り忘れが分かります（チェックはこのブラウザに残ります）。${tGroups ? '分け方は、ゲームの中で称号を変えるNPCの場所ごとの組です。変えるNPCに出ない物は、付くクエスト・ミッションが分かる物をアルタナ・アドゥリン・星唄に、残りは名前の型で討伐とそのほかに分けた目安です。' : ''}</p>${tWho}<h2 id="list">称号の一覧</h2>${tGroups ? `<nav class="bands">${tGroups.map(([ja, id, l]) => `<a href="#${id}" data-band="${esc(ja)}">${esc(ja.replace(/（.*/, ''))}<span>${l.length}</span></a>`).join('')}</nav>` : ''}${filterBox('tt')}
<div class="tbl simple" id="tt" data-ck="tt"><div class="r h"><div class="c-n">称号</div><div class="c-fx">英語名</div><div class="c-x">用語辞典</div></div>${tGroups ? tGroups.map(([ja, id, l]) => `<div class="band" id="${id}" data-band="${esc(ja)}">${esc(ja)} <span>${l.length}件</span></div>${l.map(tRow).join('')}`).join('') : titles.map(tRow).join('')}</div><p class="note">「変える所」と、英語の資料に無い称号の「入手」は「FF11用語辞典」の称号の一覧が元です。料金は、有志が公開しているデータと FFXIclopedia を合わせた3つのうち、2つ以上で合う物を使い、割れた物は出していません。公式では確かめていません。</p>${titleAcq && titles.some(t => titleAcq(t.id)) ? '<p class="note">「入手」の欄は、FFXIclopedia（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Titles" rel="noopener" target="_blank">Category:Titles</a>）の各称号のページを元に、名前を日本語にした物です（分かる物だけ。元のページが無い物・欄が空の物は出していません）。この欄は <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a> で使えます。今のゲームと違う所があり得ます。</p>' : ''}`);

  // マウント（チェックリスト・説明つき）
  const mounts = load('mounts').sort((a, b) => a.id - b.id);
  counts.mounts = mounts.length;
  // 入手のしかた（src/mount_get.json・マウントの名前 → 文。元はFF11用語辞典「マウント」と各マウントの記事。手で回す・2026-12-25）
  // 最近の回：アイテム「♪◯◯」のページの入手欄（毎日作り直す・外のウィキ）から、いちばん新しいログインキャンペーンとポイント、モグチケット【銀】を読む
  const mtItem = new Map([...items.values()].filter(x => /^♪/.test(x.ja || '')).map(x => [x.ja.slice(1), x.id]));
  const mtLast = n => { const id = mtItem.get(n), f = id && path.join(SITE, 'item', `${id}.html`); if (!f || !fs.existsSync(f)) return '';
    const h = fs.readFileSync(f, 'utf8'), l = [...((/<h4>ログインキャンペーン<\/h4><ul[^>]*>([\s\S]*?)<\/ul>/.exec(h) || [])[1] || '').matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => m[1]); let p = 0, best = null;
    for (const t of l) { let m; if ((m = /^ログインポイント([\d,]+)$/.exec(t))) { p = +m[1].replace(/,/g, ''); continue; }
      if (/まで毎年|毎年/.test(t)) { const mo = /毎年(\d+)月/.exec(t), ys = [...t.matchAll(/(\d{4})年/g)].map(x => +x[1]); m = mo && ys.length ? [0, Math.max(...ys), mo[1]] : null; } else m = /(\d{4})年(\d+)月/.exec(t);
      if (m && p) { const k = +m[1] * 12 + +m[2]; if (!best || k > best.k) best = { k, y: +m[1], m: +m[2], p }; } }
    const o = []; if (best) o.push(`最近の回：${best.y}年${best.m}月（${best.p}ポイント）`); if (/<h4>フェスティブモーグリ<\/h4><ul[^>]*>(?:(?!<\/ul>)[\s\S])*モグチケット【銀】/.test(h) && !/モグチケット/.test(MGET[n] || '')) o.push('モグチケット【銀】とも交換できる');
    return (o.length ? `<br><small>${o.join('。')}</small>` : '') + `<br><small><a href="${BASE}item/${id}.html">「♪${esc(n)}」のページ</a></small>`; };
  const MGET = JSON.parse(fs.readFileSync(new URL('./mount_get.json', import.meta.url), 'utf8')), MQ = {"古代の飛翔機":"quest/jeuno.html#r-jeuno%3AThe%20Flying%20Machine%20of%20Eld","ライドオン！":"quest/jeuno.html#r-jeuno%3AFull%20Speed%20Ahead!","マウ★ント！":"quest/other.html#r-other%3ASally%20Forth!","たね★うえ？":"quest/other.html#r-other%3AGlittering%20Gals","月の導き":"quest/windurst.html#r-windurst%3AThe%20Moonlit%20Path"}, mgT = t => esc(t).replace(/「([^」]+)」/g, (m, q) => MQ[q] ? `「<a href="${BASE}${MQ[q]}">${q}</a>」` : m);
  page('mounts.html', `マウントの一覧（${mounts.length}種）と入手方法・チェックリスト`, `FF11のマウント${mounts.length}種の入手方法（クエスト・イベント・キャンペーンなど）の一覧。持っているマウントにチェックを付けられます。`, 'マウント', `${mounts.length}種`,
    `<p>マウントに乗るには、まずジュノのクエスト「<a href="${BASE}${MQ['ライドオン！']}">ライドオン！</a>」をクリアします（報酬はラプトル）。継続ログインキャンペーンやイベントでもらえるアイテム「♪◯◯」は、ジュノ上層のチョコボ厩舎にいる Mapitoto に渡すと、呼べるようになります。</p><p>乗ってから1分間は、乗り直せません。敵に狙われている間も乗れません。30分たつと自動で降ります。</p><p>イベントやキャンペーンの物は、いつでも手に入るわけではありません。今の交換品は、公式のお知らせで確かめてください。</p><p>育てたチョコボは「マイチョコボ」として呼べます。育て方と、マウントにする手順は <a href="${BASE}chocobo.html#whistle">チョコボ育成</a> へ。</p><div class="tbl simple" data-ck="mt"><div class="r h"><div class="c-n">マウント</div><div class="c-fx">入手のしかた</div><div class="c-x">用語辞典</div></div>${mounts.map(m => `<div class="r" data-id="${m.id}"><div class="c-n"><b>${esc(m.ja)}</b><small>${esc(m.en)}</small></div><div class="c-fx">${MGET[m.ja] ? mgT(MGET[m.ja]) : esc(m.jadesc || '')}${/交換品|モグチケット/.test(MGET[m.ja] || '') ? mtLast(m.ja) : ''}</div><div class="c-x"><a href="${ffo(m.ja)}" rel="noopener" target="_blank">見る</a></div></div>`).join('')}</div><p class="note">「最近の回」は、外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の記録で一番新しい回です。書き足されていない回があるかもしれません。</p>`);

  // メリットポイント（共通の項目 → ジョブごとに1群・2群をまとめて → ウェポンスキル）
  const merits = load('merit_points');
  // [並びの番号, 帯の名前, 群（ジョブの項目だけ 1/2）]
  const meritCat = id => {
    const k = id >> 6 << 6;
    const base = { 64: 'HP・MP', 128: '能力値', 192: '戦闘スキル', 256: '魔法スキル', 320: 'その他' };
    if (base[k]) return [k, base[k], 0];
    if (k === 1664) return [99999, 'ウェポンスキル', 0];
    let j = 0, g = 0;
    if (k >= 384 && k <= 1600) { j = (k - 384) / 64 + 1; g = 1; } else if (k === 1728) { j = 21; g = 1; } else if (k === 1792) { j = 22; g = 1; }
    else if (k >= 2048 && k <= 3264) { j = (k - 2048) / 64 + 1; g = 2; } else if (k === 3392) { j = 21; g = 2; } else if (k === 3456) { j = 22; g = 2; }
    if (j) return [10000 + j, (jobById.get(j) || {}).ja || '?', g];
    return [99998, 'そのほか', 0];
  };
  const mGroups = new Map();
  for (const m of merits) { const [k, ja, g] = meritCat(m.id); if (!mGroups.has(k)) mGroups.set(k, [ja, []]); mGroups.get(k)[1].push([g, m]); }
  const mSorted = [...mGroups].sort((a, b) => a[0] - b[0]);
  const mRow = m => `<div class="r" data-id="${m.id}"><div class="c-n"><b>${esc(m.ja)}</b><small>${esc(m.en)}</small></div><div class="c-fx">${esc(joinWrap(m.jadesc)).replace(/\n/g, '<br>')}${m.en === 'Blade Bash' ? '<br><small>（説明文は「両手刀」ですが、両手武器なら種類を問わず使えます）</small>' : ''}</div></div>`;
  const mBody = l => {
    l.sort((a, b) => (a[0] - b[0]) || (a[1].id - b[1].id));
    if (!l[0][0]) return l.map(([, m]) => mRow(m)).join('');
    return [1, 2].map(g => { const x = l.filter(e => e[0] === g); return x.length ? `<div class="subband">${g}群 <span>${x.length}件</span></div>${x.map(([, m]) => mRow(m)).join('')}` : ''; }).join('');
  };
  counts.merits = merits.length;
  page('merits.html', `メリットポイントの一覧（${merits.length}項目）`, `FF11のメリットポイント${merits.length}項目を、共通の項目とジョブごと（1群・2群）に、効果の説明つきで。`, 'メリットポイント', `${merits.length}項目`,
    `<section class="box"><h2 id="get" data-a="メリポのためかた・メリポ稼ぎ・メリポの稼ぎ方・メリットポイントの稼ぎ方・メリットポイントの貯め方・メリポの貯め方・リミットポイント・リミットブレーカー・メリットポイント振り方・メリットポイントの振り方・メリポ振り方・メリポの振り方">メリットポイントのためかた</h2><p>レベル75以上のジョブで敵を倒し、リミットポイントが10,000たまるごとに、メリットポイントが1つもらえます。</p><ul><li>始め方：レベル75になったら、ル・ルデの庭の Nomad Moogle に話しかけて、だいじなもの「リミットブレーカー」をもらいます。割り振りにはこれが要ります。</li><li>ためる：経験値が上限までたまると、自動でリミットポイントに切り替わります。メニューで、先に切り替えることもできます。</li><li>使う：モグハウスかレンタルハウスの中で割り振ります。下げることもできますが、上げるのに使ったポイントは戻りません。</li><li>分類ごとの上限：HP・MPは合わせて75、ステータスは105、戦闘スキルは152、魔法スキルは112段階まで上げられます（<a href="https://forum.square-enix.com/ffxi/threads/49064" rel="noopener" target="_blank">公式・2015年11月</a>）。</li></ul><p class="src">出典：外のウィキ（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Merit_Points" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）。<a href="https://www.bg-wiki.com/ffxi/Category:Merit_Points" rel="noopener" target="_blank">BG-Wiki</a> と照合して、同じだった物だけ（2026-12-25 に確認）。</p></section>` +
    `<p class="lead">共通の項目のあとに、ジョブごとに1群・2群をまとめて並べています。</p><p>どれに振るか迷ったら：姉妹ブログの装備の記事の先頭に、管理人が実際に使っている振り方（メリポ振り）を載せています。${JOB_LIST.filter(j => BLOG_JOB[j.ens]).map(j => `<a href="https://ff11ikou.blog.fc2.com/blog-entry-${BLOG_JOB[j.ens]}.html">${esc(j.ja)}</a>`).join('・')}</p><nav class="bands">${mSorted.map(([k, [ja, l]]) => `<a href="#m${k}" data-band="${esc(ja)}">${esc(ja)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="tbl simple2" data-ck="mr"><div class="r h"><div class="c-n">項目</div><div class="c-fx">効果（ゲーム内の表記）</div></div>${mSorted.map(([k, [ja, l]]) => `<div class="band" id="m${k}" data-band="${esc(ja)}">${esc(ja)} <span>${l.length}件</span></div>${mBody(l)}`).join('')}</div>`);

  // ジョブポイント（ジョブごと）
  const jps = load('job_points');
  const jGroups = new Map();
  for (const p of jps) { const j = p.id >> 6; if (!jGroups.has(j)) jGroups.set(j, []); jGroups.get(j).push(p); }
  counts.jp = jps.length;
  // ためかた（2026-12-25・Addness fc1958b6）：決まりは BG-Wiki と FFXIclopedia の Job Points・Capacity Points で一致した物だけ。増やす品はゲーム内の説明文から毎回読む
  const cpI = new Map(load('items').map(x => [x.id, x])), cpGear = load('item_descriptions').map(d => { const t = (d.ja || '').replace(/\n/g, ' '), m = /取得キャパシティポイントボーナス:?\+(\d+)%(?:.*最大ボーナス総量:(\d+))?/.exec(t); return m && cpI.has(d.id) ? { id: d.id, p: +m[1], max: +m[2] || 0 } : null; }).filter(Boolean).sort((x, y) => y.p - x.p || x.id - y.id);
  const cpLi = l => l.map(x => `<a href="${BASE}item/${x.id}.html">${esc(cpI.get(x.id).ja)}</a> +${x.p}%${x.max && x.max !== 30000 ? `（合計${x.max.toLocaleString()}まで）` : ''}`).join('、');
  const cpBox = `<section class="box" id="cpbox"><h2 id="cp" data-a="CP稼ぎ・CP・キャパシティポイント・ジョブポイントのためかた・ジョブポイントの始め方・ジョブポイントの解放・ジョブポイントの稼ぎ方・ジョブポイントの貯め方・ジョブポイント稼ぎ・ジョブブレーカー">ジョブポイントのためかた</h2><p>レベル99になった後、敵を倒してキャパシティポイント（CP）をためると、30,000ごとにジョブポイントが1つもらえます。</p><ul><li>始め方：レベル99になったら、ル・ルデの庭の Nomad Moogle に話しかけて、だいじなもの「ジョブブレーカー」をもらいます。</li><li>入る相手：レベル96以上で、経験値が入る敵。どこにいるかは<a href="${BASE}level.html">レベルから敵とエリアを探す</a>で。</li><li>持てるのは500まで。そのジョブでためた分は、そのジョブにしか使えません。</li><li>使う数：1つの項目を上げるたびに、要る数が1ずつ増えます（1段目は1、2段目は2）。</li><li>合わせて2,100使うと、ジョブマスターになります。使った数に応じて<b>ギフト</b>ももらえます。</li><li>敵のレベルが高いほど多く入ります。元の数は、レベル96で75、100で89、115で188、120で255、125で355。レベル100以上の敵を続けて倒すと、さらに増えます（この2つと、次のアビセアの話は、用語辞典だけにある情報）。</li><li>アビセアの敵とレイヴでは入りません（レイヴは、エミネンスの目標の報酬でもらえます）。</li><li>1回に入るのは最大65,535。パーティの人数が多いほど減りますが、減り方の小さいダンジョンもあり、フェイスを呼んでも減りません（フェイスの話は FFXIclopedia だけにある情報）。</li>${cpGear.length ? `<li>増やす装備（使うと効果が出る物。ふつうは合計30,000まで、最大12時間）：${cpLi(cpGear.filter(x => x.max))}。着けている間だけの物：${cpLi(cpGear.filter(x => !x.max))}。</li>` : ''}<li>ほかに、<a href="${BASE}mogmonster.html">モンスター飼育の応援</a>やコルセアズロールでも増えます。</li></ul><p class="src">出典：外のウィキ（<a href="https://ffxiclopedia.fandom.com/wiki/Job_Points" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0。<a href="https://www.bg-wiki.com/ffxi/Job_Points" rel="noopener" target="_blank">BG-Wiki</a> は照合だけ）、増やす装備はゲーム内の説明から（2026-12-25 に確認）。</p></section>`;
  page('jobpoints.html', `ジョブポイントの一覧（${jps.length}項目）`, `FF11のジョブポイント${jps.length}項目をジョブごとに、効果の説明つきで。ためかた（キャパシティポイント）と、増やす装備も。`, 'ジョブポイント', `${jps.length}項目`,
    cpBox + `<section class="box" id="mlbox"><h2 id="ml" data-a="ML・エクゼンプラーポイント・EP・マスターブレーカー・ジョブマスターの次">マスターレベル</h2><p>ジョブポイントを全部取ってジョブマスターになったジョブで、さらに上げられるレベルです（2021年11月に追加・今の上限は50）。</p><ul><li>始め方：メインジョブがLv99でジョブマスターの時に、ル・ルデの庭（H-5）の Nomad Moogle に話しかけて、だいじなもの「マスターブレーカー」をもらいます。</li><li>上げ方：マスターブレーカーを持ったまま「楽な相手だ」以上の敵を倒すと、エクゼンプラーポイントがたまって上がります。戦闘不能で少し減ります（レイズで一部戻ります）。</li><li>上がると：1つごとに、全部の基本パラメータ（自分とペット）とメインジョブのスキルの上限が+1、HP・MPも増えます。5つごとにサポートジョブのレベルの上限が+1（上限50で59）。</li></ul><p class="same"><a href="${BASE}masterlevel.html">必要なポイントの表・目標までの計算・稼ぐ敵のいるエリア</a></p><p class="src">出典：<a href="https://wiki.ffo.jp/html/38412.html" rel="noopener" target="_blank">FF11用語辞典「マスターレベル」</a>（2026-12-13 に確認）。</p></section><nav class="bands">${[...jGroups.keys()].sort((a, b) => a - b).map(j => `<a href="#j${j}" data-band="${esc((jobById.get(j) || {}).ja || j)}">${esc((jobById.get(j) || {}).ja || j)}<span>${jGroups.get(j).length}</span></a>`).join('')}</nav>
<div class="tbl simple2" data-ck="jp"><div class="r h"><div class="c-n">項目</div><div class="c-fx">効果（ゲーム内の表記）</div></div>${[...jGroups.keys()].sort((a, b) => a - b).map(j => `<div class="band" id="j${j}" data-band="${esc((jobById.get(j) || {}).ja || j)}">${esc((jobById.get(j) || {}).ja || j)} <span>${jGroups.get(j).length}件</span>${jobById.get(j) ? ` <a class="gf" href="${BASE}job/${jobById.get(j).ens.toLowerCase()}.html#jb-gf">ギフトを見る ›</a>` : ''}</div>${jGroups.get(j).sort((a, b) => a.id - b.id).map(p => `<div class="r" data-id="${p.id}"><div class="c-n"><b>${esc(p.ja)}</b><small>${esc(p.en)}</small></div><div class="c-fx">${esc(joinWrap(p.jadesc)).replace(/\n/g, '<br>')}</div></div>`).join('')}`).join('')}</div>`);

  // ジョブ特性・状態（強化／弱体）
  const traits = load('job_traits').sort((a, b) => a.id - b.id);
  counts.traits = traits.length;
  // 効果（src/trfx.json・元はFF11用語辞典・手で回す）と、覚えるジョブとLv（data/lsb.json の traits＝[特性, ジョブ, Lv, 段階, メリポ]・毎日取り直す）
  const TRFX = JSON.parse(fs.readFileSync(new URL('./trfx.json', import.meta.url), 'utf8')), trBy = new Map(); for (const [t, j, lv, , mp] of ((lsbIn && lsbIn.traits) || [])) { if (!trBy.has(t)) trBy.set(t, new Map()); const m = trBy.get(t); if (!m.has(j)) m.set(j, []); m.get(j).push(mp ? 'メリポ' : lv); }
  const trLv = id => (trBy.has(id) ? `<span class="lvs">${[...trBy.get(id)].sort((a, b) => a[0] - b[0]).map(([j, l]) => `<span class="lv1"><b>${esc((jobById.get(j) || {}).jas || (jobById.get(j) || {}).ja || '?')}</b>${[...new Set(l)].join('・')}</span>`).join('')}</span>` : '');
  // 元データに覚えるジョブが無い物（2026-12-26）：メリットポイント2群の特性はゲーム内のメリポの説明（merits.html）で、装備・食事だけの物は FFXIclopedia で確かめた
  const TR_ADD = { Inspiration: ['剣', 'メリポ'], 'Sleight of Sword': ['剣', 'メリポ'], 'Animus Solace': ['白', 'メリポ'], 'Animus Misery': ['白', 'メリポ'], 'Con Anima': ['詩', 'メリポ'], 'Con Brio': ['詩', 'メリポ'] }, TR_EQ = new Set(['Resist Curse', 'Resist Stun', 'Resist Charm']);
  const trMore = t => (trBy.has(t.id) ? '' : TR_ADD[t.en] ? `<span class="lvs"><span class="lv1"><b>${TR_ADD[t.en][0]}</b>${TR_ADD[t.en][1]}</span></span>` : TR_EQ.has(t.en) ? '覚えるジョブは無い（この効果のある装備や食事で付く）' : '');
  page('traits.html', `ジョブ特性の一覧（${traits.length}件）｜効果と覚えるジョブ・レベル`, `FF11のジョブ特性${traits.length}件の一覧。効果の説明と、覚えるジョブとレベルをまとめました。`, 'ジョブ特性', `${traits.length}件`,
    `<p class="lead">特性ごとに、効果と覚えるジョブを並べました。数字は覚えるレベルで、2つ以上ある時は、そのレベルごとに効果が強くなります。</p>${filterBox('tr')}<div class="tbl simple" id="tr"><div class="r h"><div class="c-n">特性</div><div class="c-fx">効果・覚えるジョブとLv</div><div class="c-x">用語辞典</div></div>${traits.map(t => `<div class="r"><div class="c-n"><b>${esc(t.ja)}</b><small>${esc(t.en)}</small></div><div class="c-fx">${[TRFX[t.id] ? esc(TRFX[t.id]) : '', t.ja === '二刀流' ? `<a href="${BASE}caps.html#dw">段階ごとの数字と、装備で要る「二刀流+」の早見表</a>` : t.ja === 'ストアTP' ? `<a href="${BASE}caps.html#tp">得TPの計算</a>` : '', trLv(t.id), trMore(t)].filter(Boolean).join('<br>') || '—'}</div><div class="c-x"><a href="${ffo(t.ja)}" rel="noopener" target="_blank">見る</a></div></div>`).join('')}</div>`);
  const buffsAll = load('buffs').sort((a, b) => a.id - b.id);
  // 強化・弱体・そのほか（分け方は fetch_lsb.mjs の buffKind。取れなかった時は分けずに1つの表）
  const lsbF = path.join(DATA, 'lsb.json');
  const bKind = (fs.existsSync(lsbF) && JSON.parse(fs.readFileSync(lsbF, 'utf8')).buffKind) || null;
  // どうなるか（src/buffx.mjs）
  const bFx = buffFx({ DATA, desc, BASE, esc, SITE });
  // 名前・分け方・どうなるかが全部同じ状態（番号だけが違う物）は1つにまとめる（2026-12-27）
  const bSeen = new Set(), buffs = buffsAll.filter(t => { const k = [t.ja, t.en, (bKind && bKind[t.id]) || '', bFx(t) || ''].join('|'); return bSeen.has(k) ? false : bSeen.add(k); });
  counts.buffs = buffs.length;
  const bRow = t => `<div class="r"><div class="c-n"><b>${esc(t.ja)}</b><small>${esc(t.en)}</small></div><div class="c-fx">${bFx(t) || '—'}</div><div class="c-x"><a href="${ffo(t.ja)}" rel="noopener" target="_blank">見る</a></div></div>`;
  const bGroups = bKind ? [['強化', 'bf1', buffs.filter(t => bKind[t.id] === 1)], ['弱体', 'bf2', buffs.filter(t => bKind[t.id] === 2)], ['そのほか（戦闘不能・食事・レベル制限・エリアの状態など）', 'bf3', buffs.filter(t => !bKind[t.id])]] : null;
  page('buffs.html', `状態（強化・弱体）の一覧（${buffs.length}件）`, `FF11の強化・弱体などの状態${buffs.length}件を、強化・弱体・そのほかに分けた一覧。アイコンの名前から、どうなる状態かを引けます。`, '状態（強化・弱体）', `${buffs.length}件`,
    `<p>キャラクターに付く強化や弱体の名前から、どうなる状態かを引く一覧です。ログや画面で見慣れない名前が出た時に、下の「名前の一部で絞る」の欄に入れて探せます。同じ名前の魔法がある物は、その魔法のページへも行けます。</p><p><a href="${BASE}status.html">状態異常の効果と治し方</a>に、毒・麻痺・石化などの治し方をまとめています。</p>${bGroups ? `<nav class="bands">${bGroups.map(([ja, id, l]) => `<a href="#${id}" data-band="${esc(ja)}">${esc(ja.replace(/（.*/, ''))}<span>${l.length}</span></a>`).join('')}</nav>` : ''}${filterBox('bf')}<div class="tbl simple" id="bf"><div class="r h"><div class="c-n">状態</div><div class="c-fx">どうなるか</div><div class="c-x">用語辞典</div></div>${bGroups ? bGroups.map(([ja, id, l]) => `<div class="band" id="${id}" data-band="${esc(ja)}">${esc(ja)} <span>${l.length}件</span></div>${l.map(bRow).join('')}`).join('') : buffs.map(bRow).join('')}</div>
${bGroups ? '<p class="src">強化・弱体の分け方は、有志が公開しているデータ（消せるか・ワルツで治るか・ディスペルで消えるか）と名前からの目安です。</p>' : ''}`);

  // モンスターの技（検索できる一覧）
  const mabAll = load('monster_abilities').sort((a, b) => a.id - b.id);
  const MFX = mobSkillFx(mabAll, (fs.existsSync(lsbF) && JSON.parse(fs.readFileSync(lsbF, 'utf8')).mabFam) || null); // どうなるか（src/mobskill.mjs）
  // 使うモンスターの系統（fetch_lsb.mjs の mabFam。日本語名は src/mob_families.json、無い物は英語のまま）
  const lsbAll = fs.existsSync(lsbF) ? JSON.parse(fs.readFileSync(lsbF, 'utf8')) : {};
  // 技 → 使うNM（系統から分からない技だけに出す）。[名前, エリア番号]
  const nmBySk = new Map();
  { const mF = path.join(DATA, 'mobs.json'); if (fs.existsSync(mF)) { const M = dropCampNpc(JSON.parse(fs.readFileSync(mF, 'utf8'))); mergeSkills(lsbAll, M);
    for (const [k, v] of Object.entries(M.nmInfo || {})) for (const s of v.sk || []) { const i = k.indexOf('|'), n = (mobName ? mobName(k.slice(i + 1)) : k.slice(i + 1)); if (/\?\?\?/.test(n)) continue; if (!nmBySk.has(s)) nmBySk.set(s, new Map()); if (!nmBySk.get(s).has(n)) nmBySk.get(s).set(n, +k.slice(0, i)); } } }
  const nmCell = id => { const l = [...(nmBySk.get(id) || [])].sort((a, b) => (a[0] < b[0] ? -1 : 1)); return l.length ? `<small>NM：${l.slice(0, 3).map(([n]) => esc(n)).join('・')}${l.length > 3 ? ` ほか${l.length - 3}` : ''}</small>` : ''; };
  const mabFam = lsbAll.mabFam || null;
  const FJ = JSON.parse(fs.readFileSync(new URL('./mob_families.json', import.meta.url), 'utf8'));
  
  const famJa = f => { const k = (lsbAll.famName || {})[f] || ''; return FJ.fam[k] || enName(k); };
  const ecoJa = f => { const k = (lsbAll.famEco || {})[f] || ''; return FJ.eco[k] || 'その他'; }; // 建造物・人造物など、日本語の大分類名が確かめられない物
  const famsOf = t => (mabFam && mabFam[t.id] ? mabFam[t.id].slice().sort((a, b) => famJa(a).localeCompare(famJa(b), 'ja')) : []);
  // 名前・効果・使う種族が全部同じ技（番号だけが違う物）は1つにまとめる（2026-12-27）
  const mabSeen = new Set(), mab = mabAll.filter(t => { const k = [t.ja, t.en, MFX[t.id] || '', [...new Set(famsOf(t).map(famJa))].join('・') || nmCell(t.id)].join('|'); return mabSeen.has(k) ? false : mabSeen.add(k); });
  counts.mab = mab.length;
  const mfxN = mab.filter(t => MFX[t.id]).length;
  const famCount = new Map(); if (mabFam) for (const t of mab) for (const f of famsOf(t)) famCount.set(f, (famCount.get(f) || 0) + 1);
  const ecoGroups = new Map(); for (const f of famCount.keys()) { const e = ecoJa(f); if (!ecoGroups.has(e)) ecoGroups.set(e, []); ecoGroups.get(e).push(f); }
  const famPick = mabFam ? `<div class="row"><label>種族</label><select class="fampick" onchange="var i=document.querySelector('.tfilter[data-for=ma]');i.value=this.value;i.dispatchEvent(new Event('input'))"><option value="">すべて</option>${[...ecoGroups].sort((a, b) => a[0].localeCompare(b[0], 'ja')).map(([e, fs2]) => `<optgroup label="${esc(e)}">${fs2.sort((a, b) => famJa(a).localeCompare(famJa(b), 'ja')).map(f => `<option value="${esc(famJa(f))}">${esc(famJa(f))}（${famCount.get(f)}）</option>`).join('')}</optgroup>`).join('')}</select></div>` : '';
  const withFam = mab.filter(t => famsOf(t).length).length;
  page('monster-abilities.html', `モンスターの技の一覧（${mab.length}件）`, `FF11のモンスターの技${mab.length}件。どうなるか（ダメージの種類・範囲・追加効果）${mabFam ? 'と、使うモンスターの種族' : ''}。名前${mabFam ? 'と種族' : ''}で絞り込めます。`, 'モンスターの技', `${mab.length}件`,
    `<p class="lead">「どうなるか」は${mfxN}件に付けました。有志が公開しているデータから読み取った目安で、同じ名前の技でも、NMや場所によって効果が違うことがあります。「分身」は、空蝉の術などの幻影のことです。</p>${mabFam ? `<p>「使う種族」は、その技を使うモンスターの系統です（2種類以上なら全部）。${withFam}件に付いています。系統から分からない技は、使うNMの名前を出しています。フェイス・ペット・イベントの技などは、たどれない物があり「—」です。</p>` : ''}${famPick}${filterBox('ma')}<div class="tbl simple${mabFam ? ' mab' : ''}" id="ma"><div class="r h"><div class="c-n">技</div><div class="c-fx">どうなるか</div>${mabFam ? '<div class="c-fam">使う種族</div>' : ''}<div class="c-x">用語辞典</div></div>${mab.map(t => `<div class="r"><div class="c-n"><b>${esc(t.ja)}</b><small>${esc(t.en)}</small></div><div class="c-fx">${esc(MFX[t.id] || '') || '—'}</div>${mabFam ? `<div class="c-fam">${famsOf(t).map(f => `<span class="fam">${esc(famJa(f))}</span>`).join('') || nmCell(t.id) || '<span class="nl">—</span>'}</div>` : ''}<div class="c-x"><a href="${ffo(t.ja)}" rel="noopener" target="_blank">見る</a></div></div>`).join('')}</div>`);

  // 系統ごとの耐性（fetch_lsb.mjs の famRes・mobRes＝LSB sql/mob_resistances.sql）
  const famRes = lsbAll.famRes || null, mobRes = lsbAll.mobRes || {};
  counts.mres = famRes ? Object.keys(famRes).filter(f => namedFam((lsbAll.famName || {})[f])).length : 0;
  if (famRes) {
    const fams2 = Object.keys(famRes).filter(f => namedFam((lsbAll.famName || {})[f])).sort((a, b) => ecoJa(a).localeCompare(ecoJa(b), 'ja') || famJa(a).localeCompare(famJa(b), 'ja'));
    const phys = v => { const x = 1 + v / 10000; return `<td class="${v > 0 ? 'rw' : v < 0 ? 'rs1' : 'r0'}">${v ? `×${+x.toFixed(3)}` : '—'}</td>`; };
    const rank = v => `<td class="${v >= 11 ? 'rim' : v >= 6 ? 'rs2' : v >= 1 ? 'rs1' : v <= -3 ? 'rw' : 'r0'}">${v >= 11 ? '無効' : v > 0 ? `+${v}` : v}</td>`;
    const EL = ['火', '氷', '風', '土', '雷', '水', '光', '闇'], EF = ['麻痺', 'バインド', '静寂', 'スロウ', '毒', '睡眠（光）', '睡眠（闇）', '暗闇', 'スタン', '重力'];
    const th = `<tr><th>系統</th><th>大分類</th>${['斬', '突', '格', '打'].map(s => `<th>${s}</th>`).join('')}${EL.map(s => `<th>${s}</th>`).join('')}${EF.map(s => `<th>${s}</th>`).join('')}</tr>`;
    const tr = f => { const [r, n, all] = famRes[f], v = mobRes[r]; return `<tr><th>${esc(famJa(f))}${n < all ? `<small class="nl">（${all}種中${n}種）</small>` : ''}</th><td class="r0">${esc(ecoJa(f))}</td>${v.slice(1, 5).map(phys).join('')}${v.slice(14, 22).map(rank).join('')}${v.slice(22, 32).map(rank).join('')}</tr>`; };
    page('mob-resist.html', `モンスターの系統ごとの耐性（${fams2.length}系統）`, `FF11のモンスター${fams2.length}系統の耐性の一覧。斬・突・格・打のダメージの倍率、火〜闇の属性の耐性ランク、麻痺・睡眠・スタンなど弱体の耐性ランク。`, 'モンスターの系統ごとの耐性', `${fams2.length}系統`,
      `<p class="lead">系統（ゴブリン・スケルトンなど）ごとの耐性です。<b>斬・突・格・打</b>は受けるダメージの倍率（×1.25＝よく効く、×0.5＝半分）。格は元の資料に数字が無い系統が多く、「—」には「分かっていない」も含みます。<b>属性と弱体</b>は耐性ランクで、−3が最も効きやすく、数字が大きいほど効きにくく、<b>無効</b>（ランク11）は弱体が入らず精霊魔法は1/4になります。</p>
<p class="note">同じ系統でもNMや場所で違うモンスターがいるので、系統で一番多い値を出しています（「◯種中◯種」は、系統の中でその値の種の数）。吸収（ボムの火など）・個別のNMの耐性はこの表に入りません。もとのデータは 有志が公開しているゲームのデータ（GPLv3） です。</p>
<div class="tw"><table class="grid mres" id="mr">${th}${fams2.map(tr).join('')}</table></div>`);
  }

  // 獣使いの呼び出しペット（fetch_lsb.mjs の pets・jug＝LSB sql/pet_list.sql と sql/item_weapon.sql）
  const pets = lsbAll.pets || null, jug = lsbAll.jug || {};
  counts.pets = pets ? Object.keys(pets).length : 0;
  if (pets && items) {
    const jugOf = {}; for (const [it, p] of Object.entries(jug)) (jugOf[p] ||= []).push(Number(it));
    const pName = s => s.replace(/\./g, '. ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim();
    // 日本語の名前は、壺の説明文（ゲーム内の表記）の「『◯◯』を呼び寄せます。」から（2026-12-25）
    const pJa = p => { for (const it of jugOf[p] || []) { const m = /『([^』]+)』/.exec((desc.get(it) || {}).ja || ''); if (m) return m[1]; } return ''; };
    const tm = s => (s % 3600 ? `${Math.floor(s / 60)}分` : `${s / 3600}時間`);
    const DT = { 1: '突', 2: '斬', 3: '打', 4: '格' };
    const ids = Object.keys(pets).map(Number).sort((a, b) => pets[a][1] - pets[b][1] || pets[a][2] - pets[b][2] || a - b);
    const PB = [['Lv75まで（壺の装備Lv23〜75）', 'pb1', p => pets[p][1] <= 75], ['Lv76〜99（壺の装備Lv76〜96）', 'pb2', p => pets[p][1] > 75 && pets[p][1] < 99], ['Lv99から（アドゥリン以降・上限が99より上）', 'pb3', p => pets[p][1] >= 99]]
      .map(([ja, id, f]) => [ja, id, ids.filter(f)]).filter(g => g[2].length);
    const jugCell = p => (jugOf[p] || []).map(it => { const x = items.get(it); return x ? `<a href="${BASE}item/${it}.html">${esc(x.ja)}</a>` : `#${it}`; }).join('・') || '<span class="nl">—</span>';
    const pRow = p => { const [n, mn, mx, t, d] = pets[p]; return `<div class="r" data-id="${p}"><div class="c-n"><b>${esc(pJa(p) || pName(n))}</b><small>${pJa(p) ? esc(pName(n)) : ''}</small><small>壺：${jugCell(p)}</small></div><div class="c-fx">装備Lv${mn}・ペットのLv上限${mx}・呼べる時間${tm(t)}${DT[d] ? `・攻撃は${DT[d]}` : ''}</div></div>`; };
    page('jug-pets.html', `獣使いの呼び出しペット（${ids.length}種）`, `FF11の獣使いが「よびだす」で呼べるペット${ids.length}種の一覧。使う壺、壺の装備Lv、ペットのLvの上限、呼べる時間、攻撃の種類。`, '獣使いの呼び出しペット', `${ids.length}種`,
      `<p class="lead">獣使いのアビリティ「よびだす」で呼べるペットです。壺（矢弾の欄に付ける物）ごとに呼べるペットが決まっています。「よびだす」を使うたびに、壺が1つ減ります。「しょうしゅう」（20分に1回）なら減りませんが、壺は付けておきます。<b>装備Lv</b>はその壺を付けられるLv、<b>ペットのLv上限</b>は呼んだペットがそれ以上には上がらないLv、<b>呼べる時間</b>は呼んでからいなくなるまでの時間です。</p>
<h2 id="il" data-a="獣使いのペットのアイテムレベル・ペットのレベル・汁ペットのレベル・ペットが弱い">ペットの強さと、メインウェポンのアイテムレベル</h2><ul><li>ペットをLv100以上の強さにするには、アイテムレベルの付いた武器をメインウェポンに着けます。強さは「武器のアイテムレベル」と「ペットのLv上限」の低い方までです。</li><li>ペットを出したまま武器を替えると、ペットのステータスもその武器に合わせて変わります。</li><li>Lv98以下で出てきたペットは、後から武器を替えても強くなりません。アイテムレベルの付いた武器を着けてから呼びます。</li></ul><p class="note">公式の告知（2013年）と「FF11用語辞典」の両方で確かめました。</p>
<p class="note">ペットの日本語の名前は、壺の説明文に出てくるゲーム内の表記です。Lvの上限（Lv99より上）はメリットポイント・装備で伸びる物があります。Lv75までの壺のペットの多くは、2014年12月10日のバージョンアップで、攻撃が格闘から打に変わりました（FF11用語辞典。今も斬と書いている資料があります）。もとのデータは 有志が公開しているゲームのデータ（GPLv3） です。</p>
<nav class="bands">${PB.map(([ja, id, l]) => `<a href="#${id}" data-band="${esc(ja)}">${esc(ja.replace(/（.*/, ''))}<span>${l.length}</span></a>`).join('')}</nav>${filterBox('jp2')}
<div class="tbl simple2" id="jp2"><div class="r h"><div class="c-n">ペット（壺）</div><div class="c-fx">Lv・時間</div></div>${PB.map(([ja, id, l]) => `<div class="band" id="${id}" data-band="${esc(ja)}">${esc(ja)} <span>${l.length}種</span></div>${l.map(pRow).join('')}`).join('')}</div>`);
  }

  // 条件つきで効く装備（fetch_lsb.mjs の latent＝LSB sql/item_latents.sql、条件の日本語は src/latent.mjs）。効果はゲーム内の説明文をそのまま添える
  const lt = lsbAll.latent || null;
  counts.latent = lt && items && latent ? Object.keys(lt).filter(i => items.get(Number(i))).length : 0;
  if (counts.latent) {
    const ids = Object.keys(lt).map(Number).filter(i => items.get(i))
      .sort((a, b) => (items.get(a).level || 0) - (items.get(b).level || 0) || items.get(a).ja.localeCompare(items.get(b).ja, 'ja'));
    const LB = latent.GROUPS.map(([k, ja], i) => [ja, `lt${i + 1}`, ids.filter(id => latent.group(lt[id][0][0]) === k)]).filter(g => g[2].length);
    const hasPage = id => fs.existsSync(path.join(SITE, 'item', `${id}.html`));
    // ジョブで絞る（装備できるジョブ＝items の jobs のビット。list.js の .jfilter と data-j で動く）
    const ltUsed = JOB_LIST.filter(j => ids.some(id => (items.get(id).jobs || 0) & (1 << Number(j.id))));
    const ltJobs = ltUsed.length > 1 ? `<div class="jfilter"><span class="lbl">ジョブで絞る：</span><button type="button" data-job="" class="on">すべて</button>${ltUsed.map(j => `<button type="button" data-job="${j.id}" title="${esc(j.ja)}">${esc(j.jas)}</button>`).join('')}</div>` : '';
    const dsc = id => { const d = desc && desc.get(id); return d && d.ja ? d.ja.replace(/\n/g, ' ') : ''; };
    const lRow = id => { const it = items.get(id); return `<div class="r" data-id="${id}" data-j="${it.jobs || 0}"><div class="c-n">${hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : `<b>${esc(it.ja)}</b>`}<small>${esc(it.en)}${it.level ? `・Lv${it.level}` : ''}</small></div><div class="c-fx"><b>${esc(latent.conds(id).join('／'))}</b>${dsc(id) ? `<br><small>${esc(dsc(id))}</small>` : ''}</div></div>`; };
    page('latent.html', `条件つきで効く装備・潜在能力の条件（${ids.length}品）`, `FF11の潜在能力などで、条件がそろった時だけ能力が働く装備${ids.length}品の一覧。HP・TP・サポートジョブ・曜日・天候・場所など、ゲーム内の説明文に書かれていない条件も分かります。`, '条件つきで効く装備（潜在能力など）', `${ids.length}品`,
      `<p class="lead">潜在能力などで、<b>条件がそろった時だけ</b>能力が働く装備です。ゲーム内の説明文は「潜在能力:命中+5」のように条件を書かない物が多いので、働く条件を太字で添えました。下の小さな字はゲーム内の説明文です。</p>
<p class="note">「TPが1000未満」は今のTP（0〜3000）の数え方です。条件が2つ以上ある装備は「／」で並べ、分け方は1つ目の条件で決めています。もとのデータは 有志が公開しているゲームのデータ（GPLv3） で、本物のゲームと違う所が残っていることがあります。</p>
<nav class="bands">${LB.map(([ja, id, l]) => `<a href="#${id}" data-band="${esc(ja)}">${esc(ja)}<span>${l.length}</span></a>`).join('')}</nav>${ltJobs}<div class="row"><label>名前・条件</label><input type="search" class="tfilter" data-for="ltn" placeholder="名前や条件の一部で絞る（例：曜日・サポ・TP）"></div>
<div class="tbl simple2" id="ltn"><div class="r h"><div class="c-n">装備</div><div class="c-fx">働く条件／ゲーム内の説明文</div></div>${LB.map(([ja, id, l]) => `<div class="band" id="${id}" data-band="${esc(ja)}">${esc(ja)} <span>${l.length}品</span></div>${l.map(lRow).join('')}`).join('')}</div>`);
  }

  // モンストロス（種族とTP技）
  const fams = load('monstrosity').sort((a, b) => a.id - b.id);
  const msk = new Map(load('monster_skills').map(s => [s.id, s]));
  counts.mon = fams.length;
  const moves = f => [...String(f.tp_moves || '').matchAll(/\[(\d+)\]\s*=\s*(\d+)/g)].map(m => [msk.get(Number(m[1])), Number(m[2])]).filter(([s]) => s).sort((a, b) => a[1] - b[1]).filter(([s, lv], i, l) => l.findIndex(x => x[0].ja === s.ja && x[1] === lv) === i); // 同じ名前・同じLvの技が2つの番号である種族（ノール族など）は1つにまとめる
  page('monstrosity.html', `モンストロスの種族とTP技（${fams.length}種族）`, `FF11モンストロスの${fams.length}種族と、覚えるTP技（Lv・TP）の一覧。`, 'モンストロス', `${fams.length}種族`,
    `<section class="box"><h2 id="start" data-a="モンストロスの始め方・星辰の指輪・モンストロス・プレッジ">モンストロスの始め方</h2><p>モンスターになって、ヴァナ・ディールを歩いたり戦ったりできる遊びです。</p><ul><li>始め方：パシュハウ沼（E-12）の Suspicious Hume から、クエスト「<a href="${BASE}quest/other.html">モンストロス・プレッジ</a>」を受けて終えると、だいじなもの「星辰の指輪」がもらえます。野兎の毛皮・トカゲの尻尾・マンドラゴラの双葉のどれか1つを、北サンドリア（L-8）の Suspicious Elvaan、バストゥーク港（K-12）の Suspicious Galka、ウィンダス港（M-4）の Suspicious Tarutaru の誰かに渡します。</li><li>入口：Odyssean Passage を調べると「魂の聖櫃」へ移ります。場所は、北サンドリア（L-8）・バストゥーク港（K-12）・ウィンダス港（M-4）・パシュハウ沼（E-12）。</li><li>気をつける所：入ると、シグネットや食事も含めて、かかっている強化が切れます。</li><li>最初に選べるのは、ウサギ・マンドラゴラ・トカゲの3つ。レベルを上げたり、蛮名値（英語では Infamy）と交換したりすると増えます。交換は魂の聖櫃の Teyrnon。蛮名値は、モンスターを倒して得た経験値の10分の1が入ります。</li><li>一部の亜種は、魂の聖櫃の Suibhne に品を渡すと選べるようになります。元の種族になり、要るレベルを満たしてから話すと、渡す品を教えてくれます。</li><li>出かけられるのは、行ったことのあるエリアだけです。モンスターの大きさでも変わります。</li><li>同じ系統の中で替えると経験値はそのままですが、違う系統に替えると、次のレベルまでの経験値が最初からになります。</li></ul><h3 id="gladiator" data-a="グラディエイター・グラディエイターの証・高名値">モンストロスの人と戦う「グラディエイター」</h3><ul><li>人の姿のまま、モンスターになっている人と戦う遊びです。クエスト「モンストロス・プレッジ」を終え、パシュハウ沼（E-12）の Suspicious Hume に話した後、上の三国の3人の誰かから、だいじなもの「グラディエイターの証」をもらいます。</li><li>戦えるのは、ブブリム半島（Lv30まで）・ザルカバード（Lv60まで）・ウルガラン山脈（Lv90まで）です。Lvがそれより高い人は、そのLvまで下がります。</li><li>モンスターになっている側は、魂の聖櫃の Aengus で「交戦を許可する」を選ぶと、グラディエイターと戦えます。</li><li>気をつける所：証を持っている間は、この3つのエリアに入るだけでLvが下がり、モンスターになっている人からも攻撃されます。同じ3人に話すと返せます。</li></ul><p class="src">出典：外のウィキ（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Monstrosity" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）。<a href="https://www.bg-wiki.com/ffxi/Category:Monstrosity" rel="noopener" target="_blank">BG-Wiki</a> と照合して、同じだった物だけ（2026-12-25 に確認）。蛮名値・亜種・出かけられるエリアは、公式の告知（2013年8月時点）から。グラディエイターは、公式の告知と「FF11用語辞典」から。</p></section>` +
    `<p class="same"><a href="${BASE}monstrosity-instincts.html">モンストロスの知識（インスティンクト）の一覧：効果とコスト</a></p>${filterBox('mo')}<div class="tbl simple2" id="mo" data-ck="mo"><div class="r h"><div class="c-n">種族</div><div class="c-fx">TP技（覚えるLv）</div></div>${fams.map(f => `<div class="r" data-id="${f.id}"><div class="c-n"><b>${esc(f.ja)}</b><small>${esc(f.en)}</small></div><div class="c-fx c-jl">${moves(f).map(([s, lv]) => `<span class="lv1"><b>Lv${lv}</b>${esc(s.ja)}</span>`).join('') || '<span class="nl">—</span>'}</div></div>`).join('')}</div>`);

  // エリア
  const zones = load('zones').filter(z => z.ja !== 'unknown').sort((a, b) => a.id - b.id);
  // 地図のあるエリア（src/maps.json）
  const mapZ = new Set(fs.existsSync(path.join(DATA, '..', 'src', 'maps.json')) ? JSON.parse(fs.readFileSync(path.join(DATA, '..', 'src', 'maps.json'), 'utf8')).map(x => x[1]) : []);
  counts.zones = zones.length;
  const flag = (b, t) => b ? `<span class="tag">${t}</span>` : '';
  page('zones.html', `エリアの一覧（${zones.length}件）`, `FF11のエリア${zones.length}件（日本語名・英語名）と、マウント・ペット・ネクサスの可否。`, 'エリア', `${zones.length}件`,
    `<p>FF11のエリアを、日本語名と英語名で並べました。「地図」の印があるエリアは、名前を押すと地図のページが開きます。</p><p>「マウント」は乗り物に乗れるエリア、「ペット」はペットを呼び出せるエリア、「ネクサス」は<a href="${BASE}item/11538.html">ネクサスケープ</a>が使えるエリアの印です。印は、有志が公開しているデータのとおりに付けています。</p><p>行き方は<a href="${BASE}travel.html">移動手段とワープのまとめ</a>、敵のレベルから場所を選ぶ時は<a href="${BASE}level.html">レベルから敵とエリアを探す</a>、出やすい天候は<a href="${BASE}weather.html">天候の早見表</a>へどうぞ。</p>${filterBox('zn')}<div class="tbl simple" id="zn"><div class="r h"><div class="c-n">エリア</div><div class="c-fx">英語名・できること</div><div class="c-x">用語辞典</div></div>${zones.map(z => `<div class="r"><div class="c-n">${mapZ.has(z.id) ? `<a href="${BASE}maps/${z.id}.html">${esc(z.ja)}</a> <span class="tag rep">${mi('地図', 'くわしく')}</span>` : `<b>${esc(z.ja)}</b>`}</div><div class="c-fx">${esc(z.en)} ${flag(z.can_mount, 'マウント')}${flag(z.can_pet, 'ペット')}${flag(z.can_nexus, 'ネクサス')}</div><div class="c-x"><a href="${ffo(z.ja)}" rel="noopener" target="_blank">見る</a></div></div>`).join('')}</div>`);

  const home = `<section class="box" id="more"><h2>そのほかの一覧</h2><div class="tiles">${[
    ['titles.html', '称号', counts.titles, '称'], ['mounts.html', 'マウント', counts.mounts, '騎'], ['merits.html', 'メリットポイント', counts.merits, 'メ'], ['jobpoints.html', 'ジョブポイント', counts.jp, 'JP'],
    ['traits.html', 'ジョブ特性', counts.traits, '特'], ['buffs.html', '状態（強化・弱体）', counts.buffs, '状'], ['monster-abilities.html', 'モンスターの技', counts.mab, '技'], ...(counts.mres ? [['mob-resist.html', 'モンスターの耐性', counts.mres, '耐']] : []), ...(counts.pets ? [['jug-pets.html', '獣使いの呼び出しペット', counts.pets, '獣']] : []), ...(counts.latent ? [['latent.html', '条件つきで効く装備', counts.latent, '潜']] : []),['monstrosity.html', 'モンストロス', counts.mon, '魔'], ['zones.html', 'エリア', counts.zones, '地'],
  ].map(([u, ja, n, ic]) => tile(`${BASE}${u}`, ja, n, ic, 'ex')).join('')}</div></section>`;
  const meritByJob = new Map(); for (const [k, [, l]] of mGroups) if (k > 10000 && k < 10100) meritByJob.set(k - 10000, l);
  const jpByJob = jGroups;
  return { home, urls, counts, meritByJob, jpByJob };
}
