// 一覧ページ：ジョブで絞る（?job=番号）＋チェック欄（やり忘れ・取り忘れの確認。チェックはこのブラウザに残る）
// ☑の使い方は2通り（2026-12-23 ボス「ある程度進めてる人は、抜けに☑を付けたい」）：
//   got＝済んだ物に付ける（記録 vanadb:ck:・行の印 done）／miss＝抜けに付ける（記録 vanadb:ng:・行の印 miss）。記録は別々で、切り替えても消えない
(function () {
  var tables = [].slice.call(document.querySelectorAll('.tbl[data-ck]'));
  var box = document.querySelector('.jfilter');
  var job = '', mode = 'all', il = '';
  var ilBox = document.querySelector('.ilfilter'); // IL・Lv で絞る（gear/・2026-12-20）
  function okIl(r) {
    if (!il || !r.hasAttribute('data-id')) return true;
    var a = r.querySelector('.c-il'), b = r.querySelector('.c-lv'), v = Number((a && a.textContent) || 0) || Number((b && b.textContent) || 0), p = il.split('-');
    return v >= Number(p[0]) && v <= Number(p[1]);
  }
  var use = 'got', lastUse = '', useAt = 'vanadb:ckuse-at:' + location.pathname;
  try { use = localStorage.getItem('vanadb:ckuse') === 'miss' ? 'miss' : 'got'; } catch (e) {}
  try { lastUse = sessionStorage.getItem(useAt) || ''; } catch (e) {} // このタブでこのページを前に出した時の使い方（下の sync で使う）
  function pre(u) { return (u || use) === 'miss' ? 'vanadb:ng:' : 'vanadb:ck:'; }
  function cls() { return use === 'miss' ? 'miss' : 'done'; }
  var store = {
    get: function (ns, u) { try { return JSON.parse(localStorage.getItem(pre(u) + ns) || '{}'); } catch (e) { return {}; } },
    set: function (ns, v, u) { try { localStorage.setItem(pre(u) + ns, JSON.stringify(v)); } catch (e) {} },
  };
  function readMode() {
    mode = 'all';
    try { mode = localStorage.getItem(use === 'miss' ? 'vanadb:ngmode' : 'vanadb:ckmode') || 'all'; } catch (e) {}
    if (use === 'miss' && mode === 'todo') mode = 'all';
  }
  readMode();
  // 今の使い方の記録を、☑と行の印に映す
  function paint() {
    tables.forEach(function (t) {
      var s = store.get(t.getAttribute('data-ck'));
      t.classList.toggle('missmode', use === 'miss');
      [].forEach.call(t.querySelectorAll('.r[data-id]'), function (r) {
        var c = r.querySelector('.ckb'), on = !!s[r.getAttribute('data-id')];
        if (c) { c.checked = on; c.title = use === 'miss' ? '抜け（まだの物）に付ける印（このブラウザに残ります）' : 'チェック（このブラウザに残ります）'; }
        r.classList.toggle('done', use === 'got' && on);
        r.classList.toggle('miss', use === 'miss' && on);
      });
    });
    try { sessionStorage.setItem(useAt, use); } catch (e) {}
  }

  // チェック欄を足す
  tables.forEach(function (t) {
    var ns = t.getAttribute('data-ck');
    t.classList.add('cktbl');
    [].forEach.call(t.querySelectorAll('.r[data-id]'), function (r) {
      var c = document.createElement('input');
      c.type = 'checkbox'; c.className = 'ckb';
      c.addEventListener('change', function () {
        var s = store.get(ns);
        if (c.checked) s[r.getAttribute('data-id')] = 1; else delete s[r.getAttribute('data-id')];
        store.set(ns, s); r.classList.toggle(cls(), c.checked); apply();
      });
      var n = r.querySelector('.c-n'); if (n) n.insertBefore(c, n.firstChild);
    });
  });
  paint();

  // チェックのバー（件数・表示の切り替え）
  var bar = null;
  if (tables.length) {
    bar = document.createElement('div');
    bar.className = 'ckbar';
    bar.innerHTML = '<span class="ckuse">☑の使い方<button type="button" data-use="got" title="取った物・済んだ物に☑を付けていく使い方">済んだ物に付ける</button><button type="button" data-use="miss" title="だいたい済んでいる人向け。抜けている物にだけ☑を付けて、抜けだけを並べます。済んだ物の☑とは別に残ります">抜けに付ける</button></span><span class="ckn"></span><button type="button" data-mode="all">全部</button><button type="button" data-mode="todo">まだの物だけ</button><button type="button" data-mode="done">チェック済みだけ</button><span class="ckio"><button type="button" class="cksave" title="このサイトの全部のチェックを1つのファイルに保存します">記録をファイルに保存</button><button type="button" class="ckload" title="保存したファイルからチェックを戻します（今のチェックは消えません）">ファイルから戻す</button><input type="file" accept=".json,application/json" hidden></span><span class="ckh"></span>';
    var first = tables[0];
    // 目次（.bands）のあるページは、名前で絞る欄 → 目次 → ☑のバー の順（スマホの1画面目に、探す入口を先に出す。2026-12-30）
    var bnav = document.querySelector('.bands:not(.sbands)');
    if (bnav) bnav.insertAdjacentElement('afterend', bar); else first.insertAdjacentElement('beforebegin', bar);
    // チェックの記録をファイルに保存・ファイルから戻す（このサイトの全部のページの分をまとめて）
    bar.querySelector('.cksave').addEventListener('click', function () {
      var data = {}, miss = {}, n = 0;
      try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i), to = !k ? null : k.indexOf('vanadb:ck:') === 0 ? data : k.indexOf('vanadb:ng:') === 0 ? miss : null; if (to) { var v = JSON.parse(localStorage.getItem(k) || '{}'); to[k.slice(10)] = v; n += Object.keys(v).length; } } } catch (x) {}
      if (!n) { alert('まだチェックがありません。'); return; }
      var d = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; };
      var blob = new Blob([JSON.stringify({ app: 'vanadb-check', ver: 1, saved: d.toISOString(), count: n, data: data, miss: miss }, null, 1)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = 'vanadb-check-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    });
    var fileIn = bar.querySelector('input[type=file]');
    bar.querySelector('.ckload').addEventListener('click', function () { fileIn.value = ''; fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var j; try { j = JSON.parse(rd.result); } catch (x) { j = null; }
        if (!j || j.app !== 'vanadb-check' || !(j.data || j.miss)) { alert('ヴァナDBのチェックの記録ファイルではないようです。'); return; }
        var add = 0;
        [['got', j.data], ['miss', j.miss]].forEach(function (p) { // data＝済んだ物の☑、miss＝抜けの☑（古いファイルには miss が無い）
          Object.keys(p[1] || {}).forEach(function (ns) {
            if (!/^[\w-]+$/.test(ns)) return;
            var cur = store.get(ns, p[0]), v = p[1][ns] || {};
            Object.keys(v).forEach(function (id) { if (!cur[id]) { cur[id] = 1; add++; } });
            store.set(ns, cur, p[0]);
          });
        });
        alert('チェックを ' + add + ' 件戻しました（もともと付いていた物はそのままです）。');
        location.reload();
      };
      rd.readAsText(f);
    });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-use')) { // ☑の使い方を切り替える（記録は別々なので、どちらも消えない）
        use = b.getAttribute('data-use') === 'miss' ? 'miss' : 'got';
        try { localStorage.setItem('vanadb:ckuse', use); } catch (x) {}
        readMode(); paint(); apply(); return;
      }
      if (!b.hasAttribute('data-mode')) return;
      mode = b.getAttribute('data-mode'); try { localStorage.setItem(use === 'miss' ? 'vanadb:ngmode' : 'vanadb:ckmode', mode); } catch (x) {} apply();
    });
  }

  // 長い一覧（400件超・帯なし・チェック欄なし）は、絞っていない時は先頭200件だけ出し、残りはボタンで出す
  // （スマホで画面数百枚分の長さにしない。名前で絞ると全件から探す。#の行へ飛んで来た時は全部出す）
  var CAP = 200, capped = [];
  [].forEach.call(document.querySelectorAll('.tbl[id]'), function (t) {
    if (t.hasAttribute('data-ck') || t.querySelector('.band') || t.querySelectorAll('.r:not(.h)').length <= 400) return;
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'more-rows';
    t.parentNode.insertBefore(btn, t.nextSibling);
    var c = { t: t, btn: btn, open: false }; capped.push(c);
    btn.addEventListener('click', function () { c.open = true; apply(); });
  });
  // #n-名前（検索から、data-id の無い表の行へ来た時）。find.js の rowByName と同じ探し方
  function rowByName(nm) {
    var rs = document.querySelectorAll('.tbl .r:not(.h)');
    for (var i = 0; i < rs.length; i++) { var c = rs[i].querySelector('.c-n'), b = c && (c.querySelector('b,a,code') || c); if (b && b.textContent.trim() === nm) return rs[i]; }
    return null;
  }
  function openFor(el) { if (!el) return; capped.forEach(function (c) { if (c.t.contains(el)) c.open = true; }); }
  function openHash() {
    var h = location.hash; if (!h || !capped.length) return;
    var m = h.match(/^#r-(.+)$/), n = h.match(/^#n-(.+)$/), el = null;
    try { el = m ? document.querySelector('.r[data-id="' + CSS.escape(decodeURIComponent(m[1])) + '"]') : n ? rowByName(decodeURIComponent(n[1])) : document.getElementById(decodeURIComponent(h.slice(1))); } catch (e) {}
    if (el) { openFor(el); apply(); }
  }
  window.addEventListener('hashchange', openHash);

  // 名前で絞る（input.tfilter の data-for＝表の id）
  // 絞り込みの語と名前を同じ形にそろえる：ひらがな→カタカナ、全角英数→半角、大文字→小文字、空白・中黒は無視。空白で区切った語は全部を含む物（2026-12-26。名前で探す find.js の norm と同じ考え）
  var nrm = s => (s || '').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/[\s・'’]/g, '');
  // 行の字＋中の名前（リンク・太字・1つ目の欄）の読み
  const ymi = n => window.vdbY ? window.vdbY.of(n) : ''; // 漢字の名前の読み（find.js の vdbY。ひらがなで打たれた時だけ読み込む。2027-01-01）
  function textOf(r) { var t = nrm(r.textContent), y = ''; if (window.vdbY) [].forEach.call(r.querySelectorAll('a, b, .c-n, td:first-child'), function (e) { var v = ymi(e.textContent.trim()); if (v) y += '|' + v; }); return t + y; }
  function needY(q, f) { if (window.vdbY) window.vdbY.need(q, function () { [].forEach.call(document.querySelectorAll('.tbl .r, table.grid tr, .sertbl [data-j]'), function (r) { r._q = ''; }); f(); }); }
  var tf = {};
  [].forEach.call(document.querySelectorAll('.tfilter'), function (inp) {
    inp.addEventListener('input', function () { tf[inp.getAttribute('data-for')] = inp.value.split(/[\s　]+/).map(nrm).filter(Boolean); apply(); needY(inp.value, apply); });
  });
  // 「戻る」や再読み込みで、ブラウザが欄の字だけを戻した時：字に合わせて絞り直す（字があるのに全件が出ていた。2026-12-27）
  function refill() {
    var hit = false;
    [].forEach.call(document.querySelectorAll('.tfilter'), function (inp) { var k = inp.getAttribute('data-for'), w = inp.value.split(/[\s　]+/).map(nrm).filter(Boolean); if (w.join(' ') !== (tf[k] || []).join(' ')) { tf[k] = w; hit = true; } });
    if (hit) { apply(); [].forEach.call(document.querySelectorAll('.tfilter'), function (inp) { needY(inp.value, apply); }); }
  }
  setTimeout(refill, 0); window.addEventListener('load', function () { setTimeout(refill, 0); });
  // 絞る欄（.tfilter）の無い長い一覧（60行以上）には、ここで欄を足す。ページの中の表を全部まとめて絞る（2026-12-26）
  var af = [], afN = null, afT = [].slice.call(document.querySelectorAll('.tbl'));
  // 横に送る枠など、表1つだけを包む入れ物がある時は、その枠ごと扱う
  // 表（table.grid）の行を絞り、残った件数を返す。行をまたぐ欄のある表は、くずれるので触らない
  function gridBy(w) {
    var c = 0;
    [].forEach.call(document.querySelectorAll('main table.grid'), function (t) {
      if (t.querySelector('[rowspan]')) return;
      var on = 0; [].forEach.call(t.rows, function (r) { if (!r.querySelector('td')) return; r._q = r._q || textOf(r); var ok = w.every(function (x) { return r._q.indexOf(x) >= 0; }); r.hidden = !ok; if (ok) on++; });
      var h = headOf(t), off = w.length && !on; boxOf(t).style.display = off ? 'none' : ''; if (h) h.style.display = off ? 'none' : ''; c += on;
    });
    return c;
  }
  var gridN = 0;
  function boxOf(t) { while (t.parentNode && t.parentNode.tagName === 'DIV' && t.parentNode.children.length === 1) t = t.parentNode; return t; }
  function headOf(t) { var h = boxOf(t).previousElementSibling; return h && /^H[2-4]$/.test(h.tagName) ? h : null; }
  function addFilter(at, fn) {
    var row = document.createElement('div'), inp = document.createElement('input'), lab = document.createElement('label');
    row.className = 'row afrow'; lab.textContent = '名前で絞る'; lab.htmlFor = 'afq'; inp.type = 'search'; inp.id = 'afq'; inp.autocomplete = 'off';
    inp.placeholder = '名前や中身の一部（ひらがな可・空白区切りで両方）';
    afN = document.createElement('span'); afN.className = 'afn'; row.appendChild(lab); row.appendChild(inp); row.appendChild(afN);
    at.parentNode.insertBefore(row, at);
    var go = function () { fn(inp.value.split(/[\s　]+/).map(nrm).filter(Boolean)); }; inp.addEventListener('input', function () { go(); needY(inp.value, go); });
  }
  if (!document.querySelector('.tfilter')) {
    if (document.querySelectorAll('.tbl .r:not(.h)').length >= 60) addFilter(document.querySelector('.bands') || document.querySelector('.ckbar') || headOf(afT[0]) || afT[0], function (w) { af = w; gridN = gridBy(w); apply(); });
    else (function () { // 表（table.grid）の長い一覧（150行以上・行をまたぐ欄の無い物）。ページの中の表を全部絞る
      var ts = [].slice.call(document.querySelectorAll('main table.grid')), n = document.querySelectorAll('main table.grid tr').length;
      if (n < 150 || document.querySelector('main table.grid [rowspan]')) return;
      addFilter(headOf(ts[0]) || boxOf(ts[0]), function (w) {
        var c = gridBy(w);
        afN.textContent = w.length ? c.toLocaleString() + '件' : '';
      });
    })();
  }
  function apply() {
    var bit = job ? (1 << Number(job)) : 0, shown = 0, total = 0, done = 0;
    [].forEach.call(document.querySelectorAll('.tbl .r:not(.h)'), function (r) {
      var okJob = !bit || !r.hasAttribute('data-j') || (Number(r.getAttribute('data-j')) & bit);
      var t = r.parentNode, q = t && t.id && tf[t.id] || af;
      var okQ = !q.length || (r._q = r._q || textOf(r), q.every(function (w) { return r._q.indexOf(w) >= 0; }));
      var isDone = r.classList.contains(cls());
      if (okJob && r.hasAttribute('data-id')) { total++; if (isDone) done++; }
      var okMode = mode === 'all' || !r.hasAttribute('data-id') || (mode === 'done' ? isDone : !isDone);
      r.hidden = !(okJob && okMode && okQ && okIl(r)); if (!r.hidden) shown++;
    });
    // シリーズの早見表（gear/）も同じジョブで絞る
    // 名前で絞っている時（gridBy が隠した行）は、ここで出し直さない（2026-12-26）
    [].forEach.call(document.querySelectorAll('.sertbl [data-j]'), function (r) {
      var okN = !af.length || r.tagName !== 'TR' || !!r.closest('table').querySelector('[rowspan]') || (r._q = r._q || textOf(r), af.every(function (w) { return r._q.indexOf(w) >= 0; }));
      r.hidden = !okN || (!!bit && !(Number(r.getAttribute('data-j')) & bit));
    });
    // 帯ごとの件数と、空の帯を隠す
    [].forEach.call(document.querySelectorAll('.tbl .band'), function (b) {
      var n = 0, nc = 0, el = b.nextElementSibling; // nc：帯の全部に共通の行（class com）。件数には入れない
      while (el && !el.classList.contains('band')) { if (!el.hidden && el.classList.contains('r')) { n++; if (el.classList.contains('com')) nc++; } el = el.nextElementSibling; }
      b.hidden = !n; var sp = b.querySelector('span'); if (sp) sp.textContent = (n - nc) + '件';
      [].forEach.call(document.querySelectorAll('.bands a'), function (a) { if (a.getAttribute('data-band') === b.getAttribute('data-band')) { a.hidden = !n; a.querySelector('span').textContent = n; } });
    });
    if (box) [].forEach.call(box.querySelectorAll('button'), function (x) { x.classList.toggle('on', x.getAttribute('data-job') === (job || '')); });
    if (bar) {
      var ms = use === 'miss';
      bar.classList.toggle('missmode', ms);
      bar.querySelector('.ckn').innerHTML = ms ? '抜け <b>' + done + '</b>件（全 ' + total + '件）' : 'チェック済み <b>' + done + '</b> / ' + total + '件';
      [].forEach.call(bar.querySelectorAll('button[data-mode]'), function (x) { x.classList.toggle('on', x.getAttribute('data-mode') === mode); });
      [].forEach.call(bar.querySelectorAll('button[data-use]'), function (x) { x.classList.toggle('on', x.getAttribute('data-use') === use); });
      bar.querySelector('[data-mode=todo]').hidden = ms;
      bar.querySelector('[data-mode=done]').textContent = ms ? '抜けだけ' : 'チェック済みだけ';
      bar.querySelector('.ckh').textContent = (ms ? '抜けている物に☑を付け、取れたら外します。' : '') + 'チェックはこのブラウザに残ります。キャッシュを消す前や、別の端末・ブラウザに移す時は「記録をファイルに保存」';
    }
    capped.forEach(function (c) {
      var filtered = !!(tf[c.t.id] || af).length || !!bit, n = 0, rest = 0, all = 0;
      [].forEach.call(c.t.querySelectorAll('.r:not(.h)'), function (r) {
        all++; if (r.hidden) return; n++;
        if (!c.open && !filtered && n > CAP && !r.classList.contains('me')) { r.hidden = true; rest++; shown--; }
      });
      c.btn.hidden = !rest;
      if (rest) c.btn.innerHTML = '残り ' + rest.toLocaleString() + ' 件を表示（全 ' + all.toLocaleString() + ' 件）<small>上の窓で名前を入れると、全件から探します</small>';
    });
    if (afN && afT.length) {
      afN.textContent = af.length ? (shown + gridN).toLocaleString() + '件' : '';
      // 当たる行の無い表は、すぐ上の見出しごと隠す
      afT.forEach(function (t) { var off = !!af.length && !t.querySelector('.r:not(.h):not([hidden])'), h = headOf(t); t.style.display = off ? 'none' : ''; if (h) h.style.display = off ? 'none' : ''; });
    }
    var none = document.querySelector('.none'); if (none) none.hidden = shown > 0;
  }
  if (box) box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; job = b.getAttribute('data-job') || '';
    var u = new URL(location.href); if (job) u.searchParams.set('job', job); else u.searchParams.delete('job');
    History.prototype.replaceState.call(history, null, '', u.pathname + u.search + u.hash); apply();
  });
  if (ilBox) ilBox.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; il = b.getAttribute('data-il') || '';
    [].forEach.call(ilBox.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); }); apply();
  });
  job = new URLSearchParams(location.search).get('job') || '';
  apply();
  openHash();

  // 上に貼り付く目次の高さの分だけ、飛び先を下げる（目次が2行以上になるページで、見出しが隠れていた。2026-12-25）
  (function () {
    var nav = document.querySelector('nav.bands'); if (!nav) return;
    function set() { document.documentElement.style.setProperty('--bh', nav.offsetHeight + 'px'); }
    set(); window.addEventListener('resize', set);
  })();

  // #帯の名前 へ飛んだ時：画面の外の行は高さが後から決まり（content-visibility）、飛び先が手前にずれるので、落ち着くまで合わせ直す（2026-12-20）
  // 読む人が自分で動かしたら、そこでやめる
  var settleNo = 0;
  function settleBand() {
    var el = null, no = ++settleNo, n = 0, ok = 0;
    try { el = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
    if (!el || !el.classList.contains('band')) return;
    (function step() {
      if (no !== settleNo || el.hidden || n++ > 20) return;
      var y = window.scrollY; el.scrollIntoView({ block: 'start', behavior: 'instant' });
      ok = Math.abs(window.scrollY - y) < 2 ? ok + 1 : 0;
      if (ok < 5) setTimeout(step, 100);
    })();
  }
  ['wheel', 'touchstart', 'mousedown', 'keydown'].forEach(function (k) { window.addEventListener(k, function () { settleNo++; }, { passive: true }); });
  window.addEventListener('hashchange', settleBand);
  if (document.readyState === 'complete') settleBand(); else window.addEventListener('load', settleBand);

  // ブラウザを閉じて開き直すと、ブラウザ自身が前の ☑ の見た目を後から戻すことがあり、
  // 見た目は ☑ なのに行の印（done）と記録が付かず「チェック済みだけ」に出なかった（12/10 ボス）。
  // 読み込みの後：記録 ∪ 見た目の ☑ を付けた状態にそろえる（別のタブで付けたチェックを消さないよう、外す方向には動かさない。外すのは手で外した時だけ）。
  // 戻る/進むで戻った時（pageshow の persisted）：その間に別のタブで変わったかもしれないので、記録に合わせる。
  function sync(fromStore) {
    var changed = false;
    tables.forEach(function (t) {
      var ns = t.getAttribute('data-ck'), s = store.get(ns), dirty = false;
      [].forEach.call(t.querySelectorAll('.r[data-id] .ckb'), function (c) {
        var r = c.closest('.r'), id = r.getAttribute('data-id');
        var on = fromStore ? !!s[id] : (!!s[id] || c.checked);
        if (c.checked !== on) c.checked = on;
        if (r.classList.contains(cls()) !== on) { r.classList.toggle(cls(), on); changed = true; }
        if (on && !s[id]) { s[id] = 1; dirty = true; }
      });
      if (dirty) store.set(ns, s);
    });
    if (changed) apply();
  }
  // ブラウザが戻す ☑ の見た目は、前にこのページを出した時の使い方（済んだ物／抜け）の物。今と違う使い方の時は混ぜず、記録に合わせる
  var stale = !!lastUse && lastUse !== use;
  setTimeout(function () { sync(stale); }, 0);
  window.addEventListener('load', function () { setTimeout(function () { sync(stale); }, 0); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) setTimeout(function () { sync(true); }, 0); });
})();
