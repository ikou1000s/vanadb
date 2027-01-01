// 装備一式の合計（set.html・2026-12-26）：部位ごとに装備を選ぶと、性能の合計と上限までの残りを出す。データは「性能で探す」と同じ items.json と、比べる表と同じ augset.json
(async function () {
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // [鍵, 見せる名前, 部位の印（ゲームのデータの番号）]。左右の耳・指は、どちらにも着けられる
  const SLOTS = [['main', 'メイン', 1], ['sub', 'サブ', 2], ['range', '遠隔', 4], ['ammo', '矢弾', 8], ['head', '頭', 16], ['neck', '首', 512], ['ear1', '左耳', 6144], ['ear2', '右耳', 6144], ['body', '胴', 32], ['hands', '両手', 64], ['ring1', '左指', 24576], ['ring2', '右指', 24576], ['back', '背', 32768], ['waist', '腰', 1024], ['legs', '両脚', 128], ['feet', '両足', 256]];
  const TWO = new Set(['gsword', 'gaxe', 'scythe', 'polearm', 'gkatana', 'staff']), CAPS = JSON.parse($('scaps').textContent), LINK = JSON.parse($('slink').textContent); // [性能, 上限, ひとこと]
  let data, raw;
  try { [data, raw] = await Promise.all(['items.json', 'augset.json'].map(f => fetch(f).then(r => { if (!r.ok) throw 0; return r.json(); }))); } catch { $('sload').textContent = 'データを読み込めませんでした。時間をおいて開き直してください。'; return; }
  const { meta } = data, STATS = meta.stats, idx = new Map(STATS.map(([n], i) => [n, i])), nameOf = k => STATS[k][0], pct = k => /%$/.test(nameOf(k)) ? '%' : '', pretty = k => nameOf(k).replace(/%$/, '');
  const items = new Map(data.rows.map(r => [r[0], { id: r[0], name: r[1], lv: r[2], il: r[3], jobs: r[4], slots: r[5], dmg: r[7], delay: r[8], st: new Map(r[9] ? r[9].split(',').map(p => p.split(':').map(Number)) : []), pet: r[10], cond: r[11], en: r[12], cat: r[13] >= 0 ? meta.cats[r[13]][0] : '' }]));
  // 説明に数字の無い効果の値（vague.mjs の vagueSum）を足す
  for (const [id, l] of Object.entries(JSON.parse($('svag').textContent))) { const it = items.get(Number(id)); if (it) for (const [n, v] of l) if (idx.has(n)) it.st.set(idx.get(n), (it.st.get(idx.get(n)) || 0) + v); }
  const augs = new Map(Object.entries(raw.i).map(([id, l]) => [Number(id), l.map(a => ({ lab: a[0], how: a[1], st: new Map(a[2] ? a[2].split(',').map(p => p.split(':')).filter(([k]) => idx.has(raw.k[k])).map(([k, v]) => [idx.get(raw.k[k]), Number(v)]) : []), d: a[3], rest: a[4], only: a[5] }))])); // 性能の名前で合わせる
  const mapSt = s => new Map(s ? s.split(',').map(p => p.split(':')).filter(([k]) => idx.has(raw.k[k])).map(([k, v]) => [idx.get(raw.k[k]), Number(v)]) : []);
  // アンバスケードのジョブマント：素材5種類ごとに1つずつ選ぶ。x.aug は [糸,金粉,水油,染料,樹脂] の番号（0＝付けない）
  const rare = new Set(raw.r), capes = new Set(raw.c.ids), MATS = raw.c.m.map(([mat, l]) => [mat, l.map(o => ({ text: o[0], st: mapSt(o[1]), rest: o[3], only: '' }))]);
  const readAug = (it, a) => { if (!capes.has(it.id)) return (augs.get(it.id) || [])[Number(a) - 1] ? Number(a) : 0; const l = String(a || '').split('-').map(Number), r = MATS.map(([, o], i) => o[l[i] - 1] ? l[i] : 0); return r.some(Boolean) ? r : 0; };
  const augList = x => !x || !x.aug ? [] : Array.isArray(x.aug) ? x.aug.map((n, i) => MATS[i][1][n - 1]).filter(Boolean) : [augs.get(x.it.id)[x.aug - 1]];
  const p = new URLSearchParams(location.search), okJob = id => meta.jobs.some(j => String(j[0]) === id);
  const parse = s => { const m = new Map(); for (const x of (s || '').split(',')) { const [k, id, a] = x.split('.'), sl = SLOTS.find(t => t[0] === k), it = items.get(Number(id)); if (sl && it && it.slots & sl[2]) m.set(k, { it, aug: readAug(it, a) }); } return m; };
  const S = { job: okJob(p.get('job')) ? p.get('job') : '', set: parse(p.get('s')), keep: p.get('b') !== null ? parse(p.get('b')) : null, sort: '', slot: '', q: '', lim: 40 };
  const ser = m => SLOTS.filter(s => m.has(s[0])).map(s => { const x = m.get(s[0]); return s[0] + '.' + x.it.id + (x.aug ? '.' + (Array.isArray(x.aug) ? x.aug.join('-') : x.aug) : ''); }).join(',');
  const save = () => { const u = new URLSearchParams(); if (S.job) u.set('job', S.job); if (S.set.size) u.set('s', ser(S.set)); if (S.keep) u.set('b', ser(S.keep)); const q = u.toString().replace(/%2C/g, ','); History.prototype.replaceState.call(history, null, '', location.pathname + (q ? '?' + q : '')); };
  const used = {}, ev = n => { if (!used[n] && typeof window.gtag === 'function') { used[n] = 1; window.gtag('event', n); } };
  const num = v => Math.round(v * 100) / 100, sg = (v, k) => (v > 0 && nameOf(k) !== '防' ? '+' : '') + num(v) + pct(k), isWeapon = it => (meta.cats.find(c => c[0] === it.cat) || [])[2] === 'weapon' && it.slots & 1;
  // その部位で効くオーグメントか（右耳だけ・メインだけの物がある）
  const augOk = (a, slot) => !a.only || (a.only.startsWith('右耳') ? slot === 'ear2' : slot === 'main');
  // 装備1つ分の性能。サブの武器の、その武器だけに効く物（武器種のスキル・魔命スキル・受け流しスキル・魔法剣ダメージ）は、合計に入れない。強化魔法スキルなどの魔法のスキルは入れる
  const OWN = /^(格闘|短剣|片手剣|両手剣|片手斧|両手斧|両手鎌|両手槍|片手刀|両手刀|片手棍|両手棍|魔命|受け流し|ガード)スキル$|^魔法剣ダメージ$/, own = (slot, it, k) => slot === 'sub' && isWeapon(it) && OWN.test(nameOf(k));
  function statsOf(slot, x) {
    const m = new Map(), skip = k => own(slot, x.it, k);
    for (const [k, v] of x.it.st) if (!skip(k)) m.set(k, v);
    for (const a of augList(x)) if (augOk(a, slot)) for (const [k, v] of a.st) if (!skip(k)) m.set(k, (m.get(k) || 0) + v);
    return m;
  }
  const NOTE2 = { '被物理ダメージII%': '上の−50%とは別に効きます', '被魔法ダメージII%': '上の−50%とは別に効きます', モクシャII: '「モクシャ」の上限50とは別に足されます（合わせて75まで）' };
  // 揃えると付く効果：着けている数（同じ品は1つと数える）で、届いている一番上の段
  const combos = raw.s.map(([ids, tiers, own1]) => ({ ids: new Set(ids), tiers: tiers.map(([n, s, rest]) => ({ n, st: mapSt(s), rest })), own1: own1 ? new Set(own1) : null }));
  function comboOf(set) {
    const worn = [...new Set([...set.values()].map(x => x.it.id))], r = [];
    for (const c of combos) { const l = worn.filter(i => c.ids.has(i)); if (l.length < 2 || (c.own1 && !l.some(i => c.own1.has(i)))) continue; const t = c.tiers.filter(q => q.n <= l.length).pop(); if (t) r.push({ n: l.length, t, name: items.get(l[0]).name }); }
    return r;
  }
  const MOVE = idx.get('移動速度%');
  function total(set) { // 性能 → [合計, [[部位, 値]…]]。移動速度は足されず、一番高い物だけ
    const t = new Map();
    for (const [key, ja] of SLOTS) if (set.has(key)) for (const [k, v] of statsOf(key, set.get(key))) { const o = t.get(k) || [0, []]; o[0] = k === MOVE ? Math.max(o[0], v) : o[0] + v; o[1].push([ja, v]); t.set(k, o); }
    for (const c of comboOf(set)) for (const [k, v] of c.t.st) { const o = t.get(k) || [0, []]; o[0] += v; o[1].push(['揃い', v]); t.set(k, o); }
    return t;
  }
  const ORD = JSON.parse($('sord').textContent).map(n => idx.get(n)).filter(k => k !== undefined), ordOf = k => { const i = ORD.indexOf(k); return i < 0 ? 999 + k : i; };
  const val = (t, n) => { const k = idx.get(n); return t.has(k) ? t.get(k)[0] : 0; };

  function paint() {
    $('slots').innerHTML = SLOTS.map(([key, ja]) => {
      const x = S.set.get(key); if (!x) return `<div class="sl"><span class="sln">${ja}</span><button type="button" class="slb none" data-open="${key}">＋ 選ぶ</button></div>`;
      const l = augs.get(x.it.id) || [], bad = S.job && !(x.it.jobs & (1 << Number(S.job)));
      return `<div class="sl"><span class="sln">${ja}</span><button type="button" class="slb" data-open="${key}" title="押すと選び直せます">${esc(x.it.name)}<small>${x.it.il ? 'IL' + x.it.il : 'Lv' + x.it.lv}${bad ? '　⚠ このジョブは装備できません' : ''}</small></button><button type="button" class="slx" data-del="${key}" aria-label="${ja}を外す">×</button>`
        + (l.length ? `<select class="agsel" data-aug="${key}" aria-label="${ja}のオーグメント"><option value="0">オーグメントを足さない</option>${l.map((a, i) => `<option value="${i + 1}"${x.aug === i + 1 ? ' selected' : ''}>${esc(a.lab + '（' + a.how + '）')}</option>`).join('')}</select>` : '') + (capes.has(x.it.id) ? `<div class="cape">${MATS.map(([mat, o], i) => `<label>${esc(mat)}<select data-cape="${i}" data-key="${key}"><option value="0">（付けない）</option>${o.map((q, n) => `<option value="${n + 1}"${x.aug && x.aug[i] === n + 1 ? ' selected' : ''}>${esc(q.text)}</option>`).join('')}</select></label>`).join('')}</div>` : '') + '</div>';
    }).join('');
    const t = total(S.set), b = S.keep ? total(S.keep) : null, warn = [];
    const mn = S.set.get('main'), sb = S.set.get('sub');
    if (mn && sb) { const two = TWO.has(mn.it.cat); if (mn.it.cat === 'h2h') warn.push('格闘武器を持っている時は、サブに何も装備できません。'); else if (two && sb.it.cat !== 'grip') warn.push('両手武器の時にサブへ装備できるのは、グリップだけです。'); else if (!two && sb.it.cat === 'grip') warn.push('グリップは、両手武器の時だけ装備できます。'); }
    for (const [key, ja] of SLOTS) { const x = S.set.get(key), no = x && raw.n[x.it.id]; if (no) for (const [k2, j2, m2] of SLOTS) if (no & m2 && S.set.has(k2) && k2 !== key) warn.push(`${ja}の${x.it.name}を着けると、${j2}には何も装備できません。`); }
    for (const [l, r, ja] of [['ear1', 'ear2', '耳'], ['ring1', 'ring2', '指'], ['main', 'sub', '手']]) if (S.set.has(l) && S.set.has(r) && S.set.get(l).it === S.set.get(r).it && rare.has(S.set.get(l).it.id)) warn.push(`左右の${ja}が同じ装備です。${S.set.get(l).it.name}はRareなので、1つしか持てません。`);
    for (const [key, ja] of SLOTS) { const x = S.set.get(key), a = augList(x).find(q => !augOk(q, key)); if (a) warn.push(`${ja}の${x.it.name}のオーグメントは、${a.only}に効くので、足していません。`); }
    const line = (nm, v, unit, cap, note, detail, old, key) => { // cap＝上限（マイナスは下がる向き）
      let c = ''; if (cap) { const left = num(cap > 0 ? cap - v : v - cap), hit = left <= 0; c = `<span class="${hit ? 'full' : ''}">上限${cap > 0 ? '+' : '−'}${Math.abs(cap)}${unit}　${hit ? (left < 0 ? `${-left}${unit} 余り` : 'ちょうど') : `あと${left}${unit}`}</span>`; }
      const d = b ? num(v - old) : 0; return `<tr><th>${LINK[key] ? `<a href="stat/${LINK[key]}">${esc(nm)}</a>` : esc(nm)}</th><td class="sv">${v > 0 && nm !== '防' ? '+' : ''}${num(v)}${unit}</td>${b ? `<td class="sd">${d ? (d > 0 ? '+' : '−') + Math.abs(d) + unit : '同じ'}</td>` : ''}<td class="stc">${c}${note ? `<small>${esc(note)}</small>` : ''}${detail ? `<small>${detail}</small>` : ''}</td></tr>`;
    };
    const rows = [...new Set([...t.keys(), ...(b ? b.keys() : [])])].filter(k => !/^(Ｄ|隔)$/.test(nameOf(k))).sort((x, y) => ordOf(x) - ordOf(y));
    const dt = [], capNote = {}; for (const c of CAPS) capNote[c[0]] = c[2];
    for (const [nm, part] of [['被物理ダメージの合計', '被物理ダメージ%'], ['被魔法ダメージの合計', '被魔法ダメージ%'], ['被ブレスダメージの合計', '被ブレスダメージ%']]) { const f = z => val(z, '被ダメージ%') + val(z, part); if (val(t, '被ダメージ%') || val(t, part) || (b && f(b))) dt.push(line(nm, f(t), '%', -50, '「被ダメージ」と「' + part.replace('%', '') + '」を足した物' + (part === '被魔法ダメージ%' ? '。シェルの分も合わせて50%まで' : ''), '', b ? f(b) : 0, part)); }
    const body = rows.map(k => { const n = nameOf(k), o = t.get(k) || [0, []], cs = CAPS.filter(c => c[0] === n), cap = (cs.find(c => c[1] < 0 === o[0] < 0) || cs[0] || [])[1] || 0; return line(pretty(k), o[0], pct(k), cap, k === MOVE ? '足されず、一番高い物だけが効きます' : NOTE2[n] || (cap ? capNote[n] || '' : ''), o[1].map(([ja, v]) => ja + sg(v, k)).join('　'), b ? (b.get(k) || [0])[0] : 0, n); });
    const cut = rows.filter(k => nameOf(k) === '防' || ordOf(k) < 999).length;
    $('sum').innerHTML = warn.map(w => `<p class="note swarn">⚠ ${esc(w)}</p>`).join('') + (rows.length ? `<div class="tw"><table class="grid stt"><thead><tr><th>性能</th><th>合計</th>${b ? '<th>控えとの差</th>' : ''}<th>上限と内訳</th></tr></thead><tbody>${dt.join('')}${body.join('')}</tbody></table></div>` : `<p class="note">${S.set.size ? '選んだ装備に、合計できる性能がありません。' : '部位を押して装備を選ぶと、ここに合計が出ます。下の「ブログの組から始める」から選ぶ事もできます。'}</p>`);
    const rest = SLOTS.filter(([k]) => S.set.has(k)).map(([k, ja]) => { const x = S.set.get(k), a = augList(x).filter(q => q.rest && augOk(q, k)).map(q => q.rest), l = []; if (a.length) l.push('オーグメント：' + a.join('　')); const o = [...x.it.st].filter(([n]) => own(k, x.it, n)); if (o.length) l.push('この武器だけに効く ' + o.map(([n, v]) => pretty(n) + sg(v, n)).join(' ')); if (x.it.pet) l.push('ペットの性能あり'); if (x.it.cond) l.push('条件付きの性能あり'); return l.length ? `<li>${ja} <a href="item/${x.it.id}.html">${esc(x.it.name)}</a>：${esc(l.join('・'))}</li>` : ''; }).join('') + comboOf(S.set).filter(c => c.t.rest).map(c => `<li>揃えると付く効果（${esc(c.name)}など${c.n}つ）：${esc(c.t.rest)}</li>`).join('');
    $('rest').innerHTML = rest ? '<h2>合計に入っていない性能</h2><ul>' + rest + '</ul>' : '';
    $('scount').innerHTML =  `<b>${S.set.size}</b>／16部位`; $('skeep').hidden = !S.set.size && !S.keep; $('skeep').textContent = S.keep ? '控えをやめる' : 'この組を控えて、差を見る'; $('sback').hidden = !S.keep; $('sundo').hidden = true; $('sclear').hidden = $('scopy').hidden = !S.set.size;
    save(); bar();
  }
  // 合計が画面の下にある間だけ、そこへ飛ぶボタンを出す
  const bar = () => { $('sbar').hidden = !S.set.size || $('sum').getBoundingClientRect().top < innerHeight - 60; };
  for (const e of ['scroll', 'resize']) window.addEventListener(e, bar, { passive: true });
  $('sbar').onclick = () => $('sum').previousElementSibling.scrollIntoView({ block: 'start' });
  // ── 装備を選ぶ画面
  const nrm = s => (s || '').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/[\s・'’]/g, '');
  const ymi = n => window.vdbY ? window.vdbY.of(n) : ''; // 漢字の名前の読み（find.js の vdbY。ひらがなで打たれた時だけ読み込む。2027-01-01）
  const dlg = $('pick');
  function best(it, slot, k, lower) { // その性能が一番よくなる型（0＝オーグメントなし）
    if (capes.has(it.id)) { const r = MATS.map(([, o]) => { let b = 0, bv = 0; o.forEach((q, n) => { const w = q.st.get(k) || 0; if (lower ? w < bv : w > bv) { bv = w; b = n + 1; } }); return [b, bv]; }), s = r.reduce((z, q) => z + q[1], 0), v0 = it.st.get(k); return s || v0 !== undefined ? [(v0 || 0) + s, s ? r.map(q => q[0]) : 0] : null; }
    let v = it.st.get(k), a = 0; (augs.get(it.id) || []).forEach((x, i) => { if (!x.st.has(k) || !augOk(x, slot)) return; const w = (it.st.get(k) || 0) + x.st.get(k); if (v === undefined || (lower ? w < v : w > v)) { v = w; a = i + 1; } }); return v === undefined ? null : [v, a];
  }
  function list() {
    if (window.vdbY) window.vdbY.need(S.q, () => { for (const it of items.values()) it.nq = ''; list(); });
    const [key, , mask] = SLOTS.find(s => s[0] === S.slot), q = S.q.split(/[\s　]+/).map(nrm).filter(Boolean), jm = S.job ? 1 << Number(S.job) : 0, k = S.sort === '' ? -1 : parseInt(S.sort, 10), low0 = k >= 0 && (/[+-]$/.test(S.sort) ? S.sort.endsWith('-') : !!STATS[k][2]), l = [];
    for (const it of items.values()) { if (!(it.slots & mask) || (jm && !(it.jobs & jm))) continue; if (q.length) { it.nq = it.nq || nrm(it.name) + '|' + nrm(it.en) + '|' + ymi(it.name); if (!q.every(w => it.nq.includes(w))) continue; } const b = k < 0 ? [0, 0] : best(it, key, k, low0); if (b) l.push([it, b]); }
    const low = low0 ? 1 : -1; l.sort((a, b) => (a[1][0] - b[1][0]) * low || b[0].il - a[0].il || b[0].lv - a[0].lv || b[0].id - a[0].id);
    $('pn').textContent = l.length.toLocaleString() + '件';
    $('pl').innerHTML = l.slice(0, S.lim).map(([it, [v, a]]) => { const ag = Array.isArray(a) ? { lab: '素材' } : a ? augs.get(it.id)[a - 1] : null; return `<button type="button" class="pi" data-id="${it.id}" data-a="${Array.isArray(a) ? a.join('-') : a}"><b>${esc(it.name)}</b> <small>${it.il ? 'IL' + it.il : 'Lv' + it.lv}</small>${k >= 0 ? `<b class="hit">${esc(pretty(k))}${sg(v, k)}</b>${ag ? `<small>（${esc(ag.lab)}のオーグメント込み）</small>` : ''}` : ''}<span>${[...it.st].map(([n, x]) => esc(pretty(n)) + sg(x, n)).join(' ')}</span></button>`; }).join('') + (l.length > S.lim ? '<button type="button" class="chip" id="pm">もっと見る</button>' : l.length ? '' : '<p class="note">合う装備がありません。</p>');
  }
  function open(key) { S.slot = key; S.q = ''; S.lim = 40; $('pq').value = ''; $('pt').textContent = SLOTS.find(s => s[0] === key)[1] + 'を選ぶ'; list(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); $('pl').scrollTop = 0; }
  const close = () => dlg.close ? dlg.close() : dlg.removeAttribute('open');
  for (const [g, l] of JSON.parse($('sgen').textContent)) { const og = document.createElement('optgroup'); og.label = g; for (const n of l) if (n === '敵対心') og.append(new Option('敵対心＋（高い順）', idx.get(n) + '+'), new Option('敵対心−（低い順）', idx.get(n) + '-')); else if (idx.has(n)) og.append(new Option(n, String(idx.get(n)))); $('ps').append(og); }
  for (const [id, , ja] of meta.jobs) $('sjob').append(new Option(ja, String(id))); $('sjob').value = S.job;
  $('sjob').onchange = () => { S.job = $('sjob').value; paint(); };
  $('ps').onchange = () => { S.sort = $('ps').value; S.lim = 40; list(); $('pl').scrollTop = 0; }; $('pq').addEventListener('input', () => { S.q = $('pq').value; S.lim = 40; list(); }); $('pc').onclick = close;
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  $('pl').addEventListener('click', e => { if (e.target.id === 'pm') { const n = S.lim; S.lim += 80; list(); const b = $('pl').children[n]; if (b) b.focus({ preventScroll: true }); return; } const b = e.target.closest('.pi'); if (!b) return; { const it = items.get(Number(b.dataset.id)); S.set.set(S.slot, { it, aug: readAug(it, b.dataset.a) }); } close(); paint(); const o = document.querySelector(`[data-open="${S.slot}"]`); if (o) o.focus({ preventScroll: true }); ev('use_set'); });
  $('slots').addEventListener('click', e => { const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]'); if (o) open(o.dataset.open); else if (d) { S.set.delete(d.dataset.del); paint(); document.querySelector(`[data-open="${d.dataset.del}"]`).focus({ preventScroll: true }); } });
  $('slots').addEventListener('change', e => { const c = e.target.closest('[data-cape]'); if (c) { const x = S.set.get(c.dataset.key), l = x.aug ? [...x.aug] : MATS.map(() => 0); l[c.dataset.cape] = Number(c.value); x.aug = l.some(Boolean) ? l : 0; paint(); const n = document.querySelector(`[data-cape="${c.dataset.cape}"]`); if (n) n.focus({ preventScroll: true }); return; } const s = e.target.closest('[data-aug]'); if (s) { const key = s.dataset.aug; S.set.get(key).aug = Number(s.value); paint(); const n = document.querySelector(`[data-aug="${key}"]`); if (n) n.focus({ preventScroll: true }); } });
  $('skeep').onclick = () => { S.keep = S.keep ? null : new Map([...S.set].map(([k, x]) => [k, { ...x }])); if (S.keep) ev('use_setkeep'); paint(); };
  $('sback').onclick = () => { const n = S.set; S.set = S.keep; S.keep = n; paint(); };
  let undo = null;
  $('sclear').onclick = () => { undo = S.set; S.set = new Map(); paint(); $('sundo').hidden = false; $('sundo').focus({ preventScroll: true }); };
  $('sundo').onclick = () => { S.set = undo; undo = null; paint(); $('sclear').focus({ preventScroll: true }); };
  $('scopy').onclick = async () => { const b = $('scopy'), t = b.textContent; try { await navigator.clipboard.writeText(location.href); b.textContent = 'コピーしました'; } catch { b.textContent = '上の住所の欄からコピーしてください'; } setTimeout(() => { b.textContent = t; }, 2500); };
  $('sload').hidden = true; $('sapp').hidden = false; paint();
})();
