// 性能で探す（items.json を読んで、ジョブ・防具の部位・武器の種類・性能で絞り、表で並べる）
(async function () {
  const $ = id => document.getElementById(id);
  const data = await fetch('items.json').then(r => r.json());
  const { meta } = data;
  const STATS = meta.stats; // [名前, 件数, 低い方が良い]
  const CATS = meta.cats; // [key, 日本語, armor|weapon]
  const items = data.rows.map(r => {
    const st = {}, order = [];
    if (r[9]) for (const p of r[9].split(',')) { const [k, v] = p.split(':'); st[k] = Number(v); order.push(k); }
    return { id: r[0], name: r[1], lv: r[2], il: r[3], jobs: r[4], dmg: r[7], delay: r[8], st, order, pet: r[10], cond: r[11], en: r[12], cat: r[13] >= 0 ? CATS[r[13]][0] : '' };
  });
  const ALLJ = meta.jobs.reduce((a, [id]) => a | (1 << id), 0); // 全ジョブ装備できる物の印
  const catJa = new Map(CATS.map(([k, ja]) => [k, ja]));
  // 古いリンク（slot=頭 / skill=片手剣）も読めるように
  const params = new URLSearchParams(location.search);
  const fromOld = [...(params.get('slot') || '').split(','), params.get('skill') || ''].filter(Boolean)
    .map(ja => (CATS.find(c => c[1] === ja || (ja === '釣り' && c[0] === 'fishing')) || [])[0]).filter(Boolean);
  const state = {
    jobs: new Set((params.get('job') || '').split(',').filter(Boolean)),
    cats: new Set([...(params.get('cat') || '').split(',').filter(Boolean), ...fromOld]),
    stat: params.get('stat') || '', dir: params.get('dir') || '',
    lvmin: Number(params.get('lvmin') || 1), lvmax: Number(params.get('lvmax') || 99), pet: Number(params.get('pet') || 0), il: params.get('il') === '1', all: params.get('all') === '1', q: params.get('q') || '',
  };

  // 選択肢（ジョブ・防具・武器はボタン）
  for (const [id, s, ja] of meta.jobs) chip($('jobs'), s, ja, state.jobs, String(id));
  for (const [k, ja, kind] of CATS) chip($(kind === 'armor' ? 'cats-armor' : 'cats-weapon'), ja, ja, state.cats, k);
  // 性能はジャンルごとのボタン（ふぁいなびの分け方を手本に）。そのほかはプルダウン
  const idxOf = new Map(STATS.map(([n], i) => [n, i]));
  const GENRES = [
    ['基本', ['HP', 'MP', 'STR', 'DEX', 'VIT', 'AGI', 'INT', 'MND', 'CHR', 'HP%', 'MP%']],
    ['物理（近接）', ['命中', '攻', 'ヘイスト%', 'ダブルアタック%', 'トリプルアタック%', 'クワッドアタック%', 'ストアTP', '二刀流', 'クリティカルヒット%', 'クリティカルヒットダメージ%', 'ウェポンスキルのダメージ%', 'ウェポンスキルの命中', 'TPボーナス', '物理ダメージ上限%', '連携ボーナス', 'モクシャ', 'リゲイン', 'カウンター']],
    ['遠隔', ['飛命', '飛攻', 'スナップショット', 'ラピッドショット', 'ダブルショット%', 'トリプルショット%', 'トゥルーショット']],
    ['魔法', ['魔命', '魔攻', '魔法ダメージ', 'マジックバーストダメージ', 'マジックバーストダメージII', 'ファストキャスト%', '魔法クリティカルヒット%', 'コンサーブMP', 'ケアル回復量%', 'ケアル回復量II%', 'ケアル詠唱時間%', '精霊魔法の詠唱時間%', '強化魔法の効果時間%', '歌の詠唱時間%', '全歌', '詠唱中断率%']],
    ['防御・盾', ['防', '回避', '魔回避', '魔防', '被ダメージ%', '被物理ダメージ%', '被物理ダメージII%', '被魔法ダメージ%', '被ブレスダメージ%', '敵対心', '盾発動率']],
    ['回復・移動', ['リフレシュ', 'リジェネ', 'ヒーリングHP', 'ヒーリングMP', '移動速度%', '召喚獣維持費']],
  ];
  const used = new Set(GENRES.flatMap(([, l]) => l));
  const auto = (name, test) => { const l = STATS.filter(([n, c]) => c >= 5 && !used.has(n) && test(n)).map(([n]) => n); l.forEach(n => used.add(n)); return [name, l]; };
  GENRES.push(auto('スキル', n => /スキル$/.test(n)));
  GENRES.push(auto('耐性', n => /^耐|レジスト|全状態異常/.test(n)));
  const statBtns = new Map();
  const pick = $('statpick');
  const pretty = n => n.replace(/%$/, '');
  for (const [g, list] of GENRES) {
    const ok = list.filter(n => idxOf.has(n));
    if (!ok.length) continue;
    const row = document.createElement('div'); row.className = 'sg';
    row.innerHTML = '<span class="sgl">' + g + '</span>';
    for (const n of ok) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip';
      b.textContent = pretty(n) + (/%$/.test(n) ? '%' : ''); b.title = STATS[idxOf.get(n)][1] + '件';
      b.onclick = () => setStat(state.stat === String(idxOf.get(n)) ? '' : String(idxOf.get(n)));
      statBtns.set(String(idxOf.get(n)), b); row.append(b);
    }
    pick.append(row);
  }
  const other = document.createElement('div'); other.className = 'sg';
  other.innerHTML = '<span class="sgl">そのほか</span>';
  const sel = document.createElement('select'); sel.id = 'stat';
  sel.append(new Option('（選ぶ）', ''));
  STATS.forEach(([n, c], i) => { if (c >= 5 && !used.has(n)) sel.append(new Option(pretty(n) + (/%$/.test(n) ? '（%）' : '') + '　' + c + '件', String(i))); });
  sel.onchange = () => setStat(sel.value);
  other.append(sel); pick.append(other);
  function setStat(v) {
    state.stat = v;
    statBtns.forEach((b, k) => b.classList.toggle('on', k === v));
    sel.value = statBtns.has(v) ? '' : v;
    $('dir').value = v && STATS[v][2] ? 'asc' : 'desc';
    render(true);
  }
  // あわせて付いていてほしい性能（いくつでも。2026-12-26）
  state.also = (params.get('with') || '').split(',').filter(n => idxOf.has(n)).map(n => String(idxOf.get(n)));
  const alsoSel = $('also');
  for (const [g, l] of [...GENRES, ['そのほか', STATS.filter(([n, c]) => c >= 5 && !used.has(n)).map(([n]) => n)]]) {
    const og = document.createElement('optgroup'); og.label = g;
    for (const n of l) if (idxOf.has(n)) og.append(new Option(pretty(n) + (/%$/.test(n) ? '%' : ''), String(idxOf.get(n))));
    if (og.children.length) alsoSel.append(og);
  }
  function paintAlso() {
    $('alsobox').replaceChildren(...state.also.map(k => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip on'; b.textContent = pretty(STATS[k][0]) + (/%$/.test(STATS[k][0]) ? '%' : '') + ' ×'; b.title = '押すと外れます';
      b.onclick = () => { state.also = state.also.filter(x => x !== k); paintAlso(); render(true); };
      return b;
    }));
  }
  alsoSel.onchange = () => { const v = alsoSel.value; alsoSel.value = ''; if (v && !state.also.includes(v)) { state.also.push(v); paintAlso(); render(true); } };
  paintAlso();
  if (state.stat && !/^\d+$/.test(state.stat)) state.stat = idxOf.has(state.stat) ? String(idxOf.get(state.stat)) : '';
  statBtns.forEach((b, k) => b.classList.toggle('on', k === state.stat));
  if (!statBtns.has(state.stat)) sel.value = state.stat;
  $('dir').value = state.dir || (state.stat && STATS[state.stat][2] ? 'asc' : 'desc');
  if (!state.q && $('q').value.trim()) state.q = $('q').value.trim(); // items.json を読む前に打った字は捨てずに使う
  // Lv・IL・全ジョブ・ペットも、読み込みを待つ間に変えた物は捨てずに使う（2026-12-27）
  for (const id of ['lvmin', 'lvmax']) if ($(id).value !== $(id).defaultValue) state[id] = Number($(id).value) || state[id];
  if ($('il').checked) state.il = true; if ($('alljob').checked) state.all = true; if ($('pet').value) state.pet = Number($('pet').value);
  $('lvmin').value = state.lvmin; $('lvmax').value = state.lvmax; $('il').checked = state.il; $('alljob').checked = state.all; $('q').value = state.q; $('pet').value = state.pet ? String(state.pet) : '';

  function chip(box, label, title, set, val) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip' + (set.has(val) ? ' on' : ''); b.textContent = label; b.title = title;
    b.onclick = () => { set.has(val) ? set.delete(val) : set.add(val); b.classList.toggle('on'); render(true); };
    box.append(b);
  }
  for (const id of ['dir', 'lvmin', 'lvmax', 'il', 'alljob', 'q', 'pet']) $(id).addEventListener(id === 'q' ? 'input' : 'change', () => render(true));

  // 絞り込みの語と名前を同じ形にそろえる：ひらがな→カタカナ、全角英数→半角、大文字→小文字、空白・中黒は無視。空白で区切った語は全部を含む物（2026-12-26。名前で探す find.js の norm と同じ考え）
  const nrm = s => (s || '').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/[\s・'’]/g, '');
  const ymi = n => window.vdbY ? window.vdbY.of(n) : ''; // 漢字の名前の読み（find.js の vdbY。ひらがなで打たれた時だけ読み込む。2027-01-01）
  const wordsOf = q => q.split(/[\s　]+/).map(nrm).filter(Boolean);
  let shown = 0, result = [];
  const byId = new Map(items.map(it => [it.id, it]));
  state.cmp = [...new Set((params.get('cmp') || '').split(',').map(s => parseInt(s, 10)))].filter(id => byId.has(id)).slice(0, 6); state.diff = false;
  // 比べる表で足すオーグメント：?cmp=番号.何番目の型（2026-12-26）。中身（augset.json）は、比べる時だけ読む
  state.aug = new Map((params.get('cmp') || '').split(',').map(s => s.split('.').map(Number)).filter(([id, n]) => n > 0 && state.cmp.includes(id)));
  let augs = null, augLoad = null;
  const loadAug = () => augLoad || (augLoad = fetch('augset.json').then(r => r.json()).then(d => { const to = d.k.map(n => idxOf.get(n)); for (const l of Object.values(d.i)) for (const a of l) a[2] = a[2].split(',').filter(Boolean).map(p => p.split(':')).filter(([k]) => to[k] !== undefined).map(([k, v]) => to[k] + ':' + v).join(','); augs = d.i; paintCmp(); }).catch(() => { augLoad = null; }));
  const augOf = id => (augs && state.aug.has(id) && (augs[id] || [])[state.aug.get(id) - 1]) || null; // [型, 付け方, 性能, Ｄ, 文字のまま出す分, 条件]
  const jobCells = m => {
    const js = meta.jobs.filter(([id]) => m & (1 << id));
    if (js.length >= 22) return '<span class="jb all">全ジョブ</span>';
    return '<span class="jb">' + meta.jobs.map(([id, s, ja]) => (m & (1 << id) ? `<b title="${ja}">${s}</b>` : `<i>${s}</i>`)).join('') + '</span>';
  };

  function render(reset) {
    state.dir = $('dir').value; state.il = $('il').checked; state.all = $('alljob').checked; state.q = $('q').value.trim();
    state.lvmin = Number($('lvmin').value) || 1; state.lvmax = Number($('lvmax').value) || 99; state.pet = Number($('pet').value) || 0;
    const jm = [...state.jobs].reduce((a, j) => a | (1 << Number(j)), 0);
    const q = wordsOf(state.q); if (window.vdbY) window.vdbY.need(state.q, () => { items.forEach(it => { it.nq = ''; }); render(true); });
    const sk = state.stat; $('dir').disabled = sk === '';
    // skip＝その条件だけ外して数える時の名前（0件の時の案内で使う）
    const match = (it, skip) =>
      (skip === 'job' || !jm || it.jobs & jm) && (skip === 'cat' || !state.cats.size || state.cats.has(it.cat)) &&
      (skip === 'lv' || (it.lv >= state.lvmin && it.lv <= state.lvmax)) && (skip === 'il' || !state.il || it.il) && (skip === 'all' || !state.all || (it.jobs & ALLJ) === ALLJ) &&
      (skip === 'q' || !q.length || (it.nq = it.nq || nrm(it.name) + '|' + nrm(it.en) + '|' + ymi(it.name), q.every(w => it.nq.includes(w)))) && (skip === 'stat' || sk === '' || sk in it.st) &&
      state.also.every(k => skip === 'with' + k || k in it.st) && (skip === 'pet' || !state.pet || it.pet & state.pet);
    result = items.filter(it => match(it, ''));
    const asc = state.dir === 'asc';
    result.sort(sk === '' ? (a, b) => b.il - a.il || b.lv - a.lv || b.id - a.id
      : (a, b) => (asc ? a.st[sk] - b.st[sk] : b.st[sk] - a.st[sk]) || b.il - a.il || b.lv - a.lv);
    if (reset) {
      shown = 0; saveUrl();
      const vh = sk !== '' ? `<div class="c-v">${esc(STATS[sk][0].replace(/%$/, ''))}</div>` : '';
      $('list').innerHTML = `<div class="r h${sk !== '' ? ' hasv' : ''}"><div class="c-n">名前</div><div class="c-lv">Lv</div><div class="c-il">IL</div><div class="c-df">種類</div><div class="c-jb">装備できるジョブ</div>${vh}<div class="c-fx">性能</div></div>`;
    }
    const next = result.slice(shown, shown + 80);
    $('list').insertAdjacentHTML('beforeend', next.map(row).join(''));
    shown += next.length; paintCmp();
    $('count').innerHTML = `<b>${result.length.toLocaleString()}</b>件（全${items.length.toLocaleString()}件）${sk !== '' ? `　<b>${esc(pretty(STATS[sk][0]))}</b> の${state.dir === 'asc' ? '小さい' : '大きい'}順` : ''}`;
    if (reset) augHint();
    if (reset && !result.length) hint(match);
    $('more').hidden = shown >= result.length;
    paintRes();
  }
  $('more').onclick = () => render(false);
  // 表の値は装備そのものだけなので、選んだ性能がオーグメントで付く装備を、件数と上位3つで知らせる（例：侍・背・ストアTPのアンバスケードのマント・2026-12-31）。augbest.json は性能を選んだ時だけ読む
  let best = null, bestLoad = null;
  const AUGN = { '詠唱中断率%': '詠唱中断率ダウン' };
  function augHint() {
    const p = $('augh'), k = state.stat; p.hidden = true; p.innerHTML = '';
    if (k === '' || state.also.length || state.pet || (STATS[k][0] !== '敵対心' && state.dir !== (STATS[k][2] ? 'asc' : 'desc'))) return;
    if (!best) { bestLoad = bestLoad || fetch('augbest.json').then(r => r.json()).then(d => { best = d; augHint(); }).catch(() => { bestLoad = null; }); return; }
    const s = STATS[k][0], n = s === '敵対心' ? s + (state.dir === 'asc' ? '-' : '+') : [s, pretty(s), AUGN[s]].find(x => x && best[x]); if (!n || !best[n]) return;
    const jm = [...state.jobs].reduce((a, j) => a | (1 << Number(j)), 0), q = wordsOf(state.q), sign = n === '詠唱中断率ダウン' ? -1 : 1;
    const l = best[n].split(',').map(x => x.split(':').map(Number)).map(([id, v]) => [byId.get(id), v * sign]).filter(([it]) => it && (!jm || it.jobs & jm) && (!state.cats.size || state.cats.has(it.cat)) && it.lv >= state.lvmin && it.lv <= state.lvmax
      && (!state.il || it.il) && (!state.all || (it.jobs & ALLJ) === ALLJ) && (!q.length || q.every(w => (nrm(it.name) + '|' + nrm(it.en) + '|' + ymi(it.name)).includes(w)))).map(([it, v]) => [it, v, v + (it.st[k] || 0)]);
    if (!l.length) return;
    l.sort((a, b) => (state.dir === 'asc' ? a[2] - b[2] : b[2] - a[2]) || b[0].il - a[0].il || b[0].lv - a[0].lv);
    const u = new URLSearchParams({ stat: n, sort: 'sum' }); if (state.jobs.size) u.set('job', [...state.jobs].join(',')); if (state.cats.size === 1) u.set('cat', [...state.cats][0]); if (state.il) u.set('il', '1'); if (state.q) u.set('q', state.q);
    const pc = /%$/.test(s) ? '%' : '';
    p.innerHTML = '下の表の値は装備そのものだけです。<b>オーグメント</b>で「' + esc(pretty(s)) + '」が付く装備が <b>' + l.length + '</b>品あります。装備の値と、付いた時の最大の値を足して、良い物から：' + l.slice(0, 3).map(([it, v, t]) => '<a href="item/' + it.id + '.html">' + esc(it.name) + '</a> <b class="hit">' + fmt(t) + pc + '</b>' + (t !== v ? '（うちオーグメント' + fmt(v) + pc + '）' : '')).join('・') + '　<a href="augstat.html?' + esc(u.toString()) + '">一覧を見る</a>';
    p.hidden = false;
  }
  // 0件の時：どの条件を外すと何件出るかをボタンで出す（2026-12-26）
  function hint(match) {
    const off = id => $(id).querySelectorAll('.on').forEach(b => b.classList.remove('on'));
    const nm = k => pretty(STATS[k][0]);
    const conds = [
      state.jobs.size && ['job', 'ジョブ', () => { state.jobs.clear(); off('jobs'); }], state.cats.size && ['cat', '部位・武器', () => { state.cats.clear(); off('cats-armor'); off('cats-weapon'); }],
      state.stat !== '' && ['stat', nm(state.stat), () => setStat('')], ...state.also.map(k => ['with' + k, nm(k), () => { state.also = state.also.filter(x => x !== k); paintAlso(); }]),
      (state.lvmin !== 1 || state.lvmax !== 99) && ['lv', '装備Lv', () => { $('lvmin').value = 1; $('lvmax').value = 99; }], state.il && ['il', 'IL装備だけ', () => { $('il').checked = false; }],
      state.all && ['all', '全ジョブ装備できる物だけ', () => { $('alljob').checked = false; }], state.pet && ['pet', 'ペット', () => { $('pet').value = ''; }], state.q && ['q', '名前', () => { $('q').value = ''; }],
    ].filter(Boolean).map(c => [...c, items.filter(it => match(it, c[0])).length]).filter(c => c[3]).sort((a, b) => b[3] - a[3]);
    const p = document.createElement('p'); p.className = 'note hint0';
    p.append(conds.length ? '合う装備がありません。1つ外すと出ます：' : '合う装備がありません。条件を2つ以上外してみてください。');
    for (const [, ja, undo, n] of conds) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = '「' + ja + '」を外す（' + n.toLocaleString() + '件）'; b.onclick = () => { undo(); render(true); }; p.append(b); }
    $('list').append(p);
  }

  function row(it) {
    const sk = state.stat;
    const v = sk !== '' ? `<div class="c-v">${fmt(it.st[sk])}${/%$/.test(STATS[sk][0]) ? '%' : ''}</div>` : '';
    const st = it.order.map(k => [k, it.st[k]]).map(([k, val]) => {
      const n = STATS[k][0];
      const t = esc(n === '防' ? `防${val}` : `${n.replace(/%$/, '')}${fmt(val)}${/%$/.test(n) ? '%' : ''}`);
      return k === sk || state.also.includes(k) ? `<b class="hit">${t}</b>` : t; // 選んだ性能は目立たせる
    }).join(' ');
    return `<div class="r${sk !== '' ? ' hasv' : ''}"><div class="c-n"><a href="item/${it.id}.html">${esc(it.name)}</a><small>${esc(it.en)}</small><button type="button" class="cmpb" data-id="${it.id}">比べる</button></div>`
      + `<div class="c-lv">${it.lv}</div><div class="c-il">${it.il || ''}</div><div class="c-df">${esc(catJa.get(it.cat) || '')}${it.dmg ? `<br>D${it.dmg} 隔${it.delay}` : ''}</div>`
      + `<div class="c-jb">${jobCells(it.jobs)}</div>${v}<div class="c-fx">${st}${it.pet ? ' <b class="tag">' + petTag(it.pet) + 'の性能あり</b>' : ''}${it.cond ? ' <b class="tag">条件付きの性能あり</b>' : ''}</div></div>`;
  }
  const PET_JA = [[1, 'ペット'], [2, '召喚獣'], [4, 'オートマトン'], [8, '飛竜'], [16, '羅盤']];
  const petTag = m => PET_JA.filter(([b]) => m & b).map(([, ja]) => ja).join('・');
  const fmt = v => (v > 0 ? '+' : '') + v;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const sk0 = () => state.stat !== '' && STATS[state.stat][2]; // 小さい方が良い性能か
  const cmpQ = () => state.cmp.map(id => id + (state.aug.has(id) ? '.' + state.aug.get(id) : '')).join(',');
  function saveUrl() {
    const p = new URLSearchParams();
    if (state.jobs.size) p.set('job', [...state.jobs].join(','));
    if (state.cats.size) p.set('cat', [...state.cats].join(','));
    if (state.stat !== '') p.set('stat', STATS[state.stat][0]);
    if (state.also.length) p.set('with', state.also.map(k => STATS[k][0]).join(','));
    if (state.stat !== '' && state.dir !== (sk0() ? 'asc' : 'desc')) p.set('dir', state.dir); // 並びを手で変えた時も、戻った時に同じ並びで出す
    if (state.lvmin !== 1) p.set('lvmin', state.lvmin);
    if (state.lvmax !== 99) p.set('lvmax', state.lvmax);
    if (state.il) p.set('il', '1');
    if (state.all) p.set('all', '1');
    if (state.q) p.set('q', state.q);
    if (state.pet) p.set('pet', state.pet);
    if (state.cmp.length) p.set('cmp', cmpQ());
    History.prototype.replaceState.call(history, null, '', p.toString() ? '?' + p : location.pathname);
  }
  // 操作欄が長い画面（スマホ）では、選んでも下の結果が見えない。結果がまだ画面の下にある間だけ、件数と結果へのボタンを出す（2026-12-26）
  function paintRes() { const resBelow = $('count').getBoundingClientRect().top > innerHeight; const any = [...new URLSearchParams(location.search).keys()].some(k => k !== 'cmp'); $('resbar').hidden = !resBelow || !any; $('resbar').textContent = result.length.toLocaleString() + '件 ▼ 結果を見る'; }
  let resWait = 0; const resCheck = () => { if (!resWait) resWait = requestAnimationFrame(() => { resWait = 0; paintRes(); }); }; // 一気に飛んだ時も合うよう、動くたびに位置を見る
  window.addEventListener('scroll', resCheck, { passive: true }); window.addEventListener('resize', resCheck);
  $('resbar').addEventListener('click', () => $('q').closest('.row').scrollIntoView({ block: 'start' })); // 名前の欄も見える位置へ（2026-12-30）
  // ── 選んだ装備を横に並べて比べる（6品まで。?cmp=番号,番号 で同じ画面を開ける・2026-12-26）
  const ORD = ['防', ...GENRES.flatMap(([, l]) => l)], ordOf = k => { const i = ORD.indexOf(STATS[k][0]); return i < 0 ? 999 : i; }; // 並びは上のボタンと同じ順
  let cmpSeen = false; // 表が見えている間は、下の「表を見る」を隠す
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { cmpSeen = es[es.length - 1].isIntersecting; $('cmpbar').hidden = !state.cmp.length || cmpSeen; }).observe($('cmp'));
  function paintCmp() {
    const box = $('cmp'), bar = $('cmpbar'), its = state.cmp.map(id => byId.get(id)), n = its.length;
    document.querySelectorAll('.cmpb').forEach(b => { const on = state.cmp.includes(Number(b.dataset.id)); b.classList.toggle('on', on); b.textContent = on ? '比べる ✓' : '比べる'; });
    box.hidden = !n; bar.hidden = !n || cmpSeen; if (!n) { box.innerHTML = ''; return; }
    bar.textContent = '比べる ' + n + '品：表を見る'; if (!augs) loadAug();
    const ag = its.map(it => augOf(it.id)), agSt = ag.map(a => new Map(a && a[2] ? a[2].split(',').map(p => p.split(':').map(Number)) : []));
    const keys = [...new Set([...its.flatMap(it => it.order), ...agSt.flatMap(m => [...m.keys()])].map(Number))].sort((a, b) => ordOf(a) - ordOf(b) || a - b);
    const cell = (k, v) => v === undefined ? '—' : (STATS[k][0] === '防' ? v : fmt(v)) + (/%$/.test(STATS[k][0]) ? '%' : '');
    const line = k => { // 敵対心は、上げたい人と下げたい人がいるので色を付けない
      const vs = its.map((it, i) => agSt[i].has(k) ? (it.st[k] || 0) + agSt[i].get(k) : it.st[k]), num = vs.map(v => v || 0), best = STATS[k][2] ? Math.min(...num) : Math.max(...num), diff = num.some(v => v !== num[0]);
      return diff || !state.diff ? `<tr><th>${esc(pretty(STATS[k][0]))}</th>${vs.map((v, i) => `<td>${diff && v !== undefined && v === best && !/敵対心$/.test(STATS[k][0]) ? `<b class="hit">${cell(k, v)}</b>` : cell(k, v)}${agSt[i].has(k) ? `<small class="ag">うち${cell(k, agSt[i].get(k)).replace(/^(?=\d)/, '+')}</small>` : ''}</td>`).join('')}</tr>` : '';
    };
    const info = (ja, f) => { const vs = its.map((it, i) => f(it, i)); return vs.some(Boolean) ? `<tr><th>${ja}</th>${vs.map(v => `<td>${v || '—'}</td>`).join('')}</tr>` : ''; };
    const tw0 = box.querySelector('.tw'), left = tw0 ? tw0.scrollLeft : 0, onDiff = (document.activeElement || {}).id === 'cmpd'; // 作り直しても、横に送った位置と「違う所だけ」のカーソルを保つ（2026-12-27）
    box.innerHTML = `<h2>装備を比べる（${n}品）</h2>${n < 2 ? '<p class="note">下の一覧で、もう1つ「比べる」を押すと、性能が横に並びます（6品まで）。</p>' : ''}
<div class="tw"><table class="grid cmpt"><thead><tr><th>性能</th>${its.map(it => `<th><a href="item/${it.id}.html">${esc(it.name)}</a><button type="button" class="chip" data-off="${it.id}" aria-label="${esc(it.name)}を外す">外す</button></th>`).join('')}</tr></thead><tbody>${info('オーグメント', it => { const l = (augs && augs[it.id]) || []; return l.length ? `<select class="agsel" data-id="${it.id}" aria-label="${esc(it.name)}に足すオーグメント"><option value="">足さない</option>${l.map((a, i) => `<option value="${i + 1}"${state.aug.get(it.id) === i + 1 ? ' selected' : ''}>${esc(a[0] + '（' + a[1] + '）')}</option>`).join('')}</select>` : ''; })}${info('種類', it => esc(catJa.get(it.cat) || ''))}${info('Lv／IL', it => it.lv + (it.il ? '／' + it.il : ''))}${info('D／隔', (it, i) => it.dmg ? it.dmg + (ag[i] ? ag[i][3] : 0) + '／' + it.delay + (ag[i] && ag[i][3] ? `<small class="ag">うち${fmt(ag[i][3])}</small>` : '') : '')}${info('ジョブ', it => { const js = meta.jobs.filter(([id]) => it.jobs & (1 << id)); return js.length >= 22 ? '全ジョブ' : js.map(j => esc(j[1])).join(' '); })}${keys.map(line).join('')}${info('オーグメントのほかの性能', (it, i) => ag[i] ? [ag[i][4], ag[i][5] && '（' + ag[i][5] + '）'].filter(Boolean).map(esc).join('<br>') : '')}${info('ほか', it => [it.pet ? petTag(it.pet) + 'の性能あり' : '', it.cond ? '条件付きの性能あり' : ''].filter(Boolean).join('<br>'))}</tbody></table></div>
<p class="cmpo"><label class="ck"><input type="checkbox" id="cmpd"${state.diff ? ' checked' : ''}>違う所だけ</label> <button type="button" class="chip" data-off="all">全部外す</button> <small>色の付いた数字が一番よい値。装備そのものの値です。上の「オーグメント」で型を選ぶと、最大まで強化した時の値を足します（ランダムに付く物は選べません。装備のページで見られます）。セット効果・条件付きは入りません。</small></p>`;
    if (left && box.querySelector('.tw')) box.querySelector('.tw').scrollLeft = left;
    if (onDiff) $('cmpd').focus({ preventScroll: true });
  }
  // 使われたかを数える印（GA4のイベント。PVには入らない・1回開くごとに1度だけ・中身は送らない）
  const usedEv = {}, used1 = n => { if (!usedEv[n] && typeof window.gtag === 'function') { usedEv[n] = 1; window.gtag('event', n); } };
  function toggleCmp(id) {
    if (state.cmp.includes(id)) { state.cmp = state.cmp.filter(x => x !== id); state.aug.delete(id); }
    else if (state.cmp.length >= 6) { alert('比べられるのは6品までです。どれかを外してください。'); return; } else state.cmp.push(id);
    paintCmp(); saveUrl(); if (state.cmp.length > 1) used1('use_compare');
  }
  $('also').addEventListener('change', () => { if (state.also.length) used1('use_with'); });
  $('resbar').addEventListener('click', () => used1('use_resbar'));
  $('list').addEventListener('click', e => { const b = e.target.closest('.cmpb'); if (b) toggleCmp(Number(b.dataset.id)); });
  $('cmp').addEventListener('click', e => { const b = e.target.closest('[data-off]'); if (!b) return; if (b.dataset.off === 'all') { state.cmp = []; state.aug.clear(); paintCmp(); saveUrl(); } else toggleCmp(Number(b.dataset.off)); });
  $('cmp').addEventListener('change', e => { const s = e.target.closest('.agsel'); if (s) { const id = Number(s.dataset.id); if (s.value) state.aug.set(id, Number(s.value)); else state.aug.delete(id); paintCmp(); saveUrl(); used1('use_cmpaug'); const t = $('cmp').querySelector(`.agsel[data-id="${id}"]`); if (t) t.focus({ preventScroll: true }); return; } if (e.target.id === 'cmpd') { state.diff = e.target.checked; paintCmp(); } });
  // 「よく使う」を押しても、比べる物は残す
  document.querySelectorAll('.quick a').forEach(a => a.addEventListener('click', () => { const u = new URL(a.href); if (state.cmp.length) u.searchParams.set('cmp', cmpQ()); else u.searchParams.delete('cmp'); a.href = u.href; }));
  $('cmpbar').addEventListener('click', () => $('cmp').scrollIntoView({ block: 'start' }));
  render(true);
  // 比べる表のリンク（?cmp=）で開いた時は、表の所から見せる。戻る・進むで来た時は、ブラウザが戻す位置のまま
  const nav = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  if (state.cmp.length > 1 && !(nav && nav.type !== 'navigate')) $('cmp').scrollIntoView({ block: 'start' });
})();
