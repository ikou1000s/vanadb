// 一覧ページ：ジョブで絞る（?job=番号）＋チェック欄（やり忘れ・取り忘れの確認。チェックはこのブラウザに残る）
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
  var store = {
    get: function (ns) { try { return JSON.parse(localStorage.getItem('vanadb:ck:' + ns) || '{}'); } catch (e) { return {}; } },
    set: function (ns, v) { try { localStorage.setItem('vanadb:ck:' + ns, JSON.stringify(v)); } catch (e) {} },
  };
  try { mode = localStorage.getItem('vanadb:ckmode') || 'all'; } catch (e) {}

  // チェック欄を足す
  tables.forEach(function (t) {
    var ns = t.getAttribute('data-ck'), saved = store.get(ns);
    t.classList.add('cktbl');
    [].forEach.call(t.querySelectorAll('.r[data-id]'), function (r) {
      var c = document.createElement('input');
      c.type = 'checkbox'; c.className = 'ckb'; c.title = 'チェック（このブラウザに残ります）';
      c.checked = !!saved[r.getAttribute('data-id')];
      r.classList.toggle('done', c.checked);
      c.addEventListener('change', function () {
        var s = store.get(ns);
        if (c.checked) s[r.getAttribute('data-id')] = 1; else delete s[r.getAttribute('data-id')];
        store.set(ns, s); r.classList.toggle('done', c.checked); apply();
      });
      var n = r.querySelector('.c-n'); if (n) n.insertBefore(c, n.firstChild);
    });
  });

  // チェックのバー（件数・表示の切り替え）
  var bar = null;
  if (tables.length) {
    bar = document.createElement('div');
    bar.className = 'ckbar';
    bar.innerHTML = '<span class="ckn"></span><button type="button" data-mode="all">全部</button><button type="button" data-mode="todo">まだの物だけ</button><button type="button" data-mode="done">チェック済みだけ</button><span class="ckio"><button type="button" class="cksave" title="このサイトの全部のチェックを1つのファイルに保存します">記録をファイルに保存</button><button type="button" class="ckload" title="保存したファイルからチェックを戻します（今のチェックは消えません）">ファイルから戻す</button><input type="file" accept=".json,application/json" hidden></span><span class="ckh">チェックはこのブラウザに残ります。キャッシュを消す前や、別の端末・ブラウザに移す時は「記録をファイルに保存」</span>';
    var first = tables[0];
    (document.querySelector('.bands:not(.sbands)') || first).insertAdjacentElement('beforebegin', bar);
    // チェックの記録をファイルに保存・ファイルから戻す（このサイトの全部のページの分をまとめて）
    bar.querySelector('.cksave').addEventListener('click', function () {
      var data = {}, n = 0;
      try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('vanadb:ck:') === 0) { var v = JSON.parse(localStorage.getItem(k) || '{}'); data[k.slice(10)] = v; n += Object.keys(v).length; } } } catch (x) {}
      if (!n) { alert('まだチェックがありません。'); return; }
      var d = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; };
      var blob = new Blob([JSON.stringify({ app: 'vanadb-check', ver: 1, saved: d.toISOString(), count: n, data: data }, null, 1)], { type: 'application/json' });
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
        if (!j || j.app !== 'vanadb-check' || !j.data) { alert('ヴァナDBのチェックの記録ファイルではないようです。'); return; }
        var add = 0;
        Object.keys(j.data).forEach(function (ns) {
          if (!/^[\w-]+$/.test(ns)) return;
          var cur = store.get(ns), v = j.data[ns] || {};
          Object.keys(v).forEach(function (id) { if (!cur[id]) { cur[id] = 1; add++; } });
          store.set(ns, cur);
        });
        alert('チェックを ' + add + ' 件戻しました（もともと付いていた物はそのままです）。');
        location.reload();
      };
      rd.readAsText(f);
    });
    bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || !b.hasAttribute('data-mode')) return; mode = b.getAttribute('data-mode'); try { localStorage.setItem('vanadb:ckmode', mode); } catch (x) {} apply(); });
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
  var tf = {};
  [].forEach.call(document.querySelectorAll('.tfilter'), function (inp) {
    inp.addEventListener('input', function () { tf[inp.getAttribute('data-for')] = inp.value.trim().toLowerCase(); apply(); });
  });
  function apply() {
    var bit = job ? (1 << Number(job)) : 0, shown = 0, total = 0, done = 0;
    [].forEach.call(document.querySelectorAll('.tbl .r:not(.h)'), function (r) {
      var okJob = !bit || !r.hasAttribute('data-j') || (Number(r.getAttribute('data-j')) & bit);
      var t = r.parentNode, q = t && t.id ? tf[t.id] : '';
      var okQ = !q || r.textContent.toLowerCase().indexOf(q) >= 0;
      var isDone = r.classList.contains('done');
      if (okJob && r.hasAttribute('data-id')) { total++; if (isDone) done++; }
      var okMode = mode === 'all' || !r.hasAttribute('data-id') || (mode === 'done' ? isDone : !isDone);
      r.hidden = !(okJob && okMode && okQ && okIl(r)); if (!r.hidden) shown++;
    });
    // シリーズの早見表（gear/）も同じジョブで絞る
    [].forEach.call(document.querySelectorAll('.sertbl [data-j]'), function (r) { r.hidden = !!bit && !(Number(r.getAttribute('data-j')) & bit); });
    // 帯ごとの件数と、空の帯を隠す
    [].forEach.call(document.querySelectorAll('.tbl .band'), function (b) {
      var n = 0, el = b.nextElementSibling;
      while (el && !el.classList.contains('band')) { if (!el.hidden && el.classList.contains('r')) n++; el = el.nextElementSibling; }
      b.hidden = !n; var sp = b.querySelector('span'); if (sp) sp.textContent = n + '件';
      [].forEach.call(document.querySelectorAll('.bands a'), function (a) { if (a.getAttribute('data-band') === b.getAttribute('data-band')) { a.hidden = !n; a.querySelector('span').textContent = n; } });
    });
    if (box) [].forEach.call(box.querySelectorAll('button'), function (x) { x.classList.toggle('on', x.getAttribute('data-job') === (job || '')); });
    if (bar) {
      bar.querySelector('.ckn').innerHTML = 'チェック済み <b>' + done + '</b> / ' + total + '件';
      [].forEach.call(bar.querySelectorAll('button'), function (x) { x.classList.toggle('on', x.getAttribute('data-mode') === mode); });
    }
    capped.forEach(function (c) {
      var filtered = !!tf[c.t.id] || !!bit, n = 0, rest = 0, all = 0;
      [].forEach.call(c.t.querySelectorAll('.r:not(.h)'), function (r) {
        all++; if (r.hidden) return; n++;
        if (!c.open && !filtered && n > CAP && !r.classList.contains('me')) { r.hidden = true; rest++; shown--; }
      });
      c.btn.hidden = !rest;
      if (rest) c.btn.innerHTML = '残り ' + rest.toLocaleString() + ' 件を表示（全 ' + all.toLocaleString() + ' 件）<small>上の窓で名前を入れると、全件から探します</small>';
    });
    var none = document.querySelector('.none'); if (none) none.hidden = shown > 0;
  }
  if (box) box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; job = b.getAttribute('data-job') || '';
    var u = new URL(location.href); if (job) u.searchParams.set('job', job); else u.searchParams.delete('job');
    history.replaceState(null, '', u.pathname + u.search + u.hash); apply();
  });
  if (ilBox) ilBox.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; il = b.getAttribute('data-il') || '';
    [].forEach.call(ilBox.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); }); apply();
  });
  job = new URLSearchParams(location.search).get('job') || '';
  apply();
  openHash();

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
        if (r.classList.contains('done') !== on) { r.classList.toggle('done', on); changed = true; }
        if (on && !s[id]) { s[id] = 1; dirty = true; }
      });
      if (dirty) store.set(ns, s);
    });
    if (changed) apply();
  }
  setTimeout(function () { sync(false); }, 0);
  window.addEventListener('load', function () { setTimeout(function () { sync(false); }, 0); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) setTimeout(function () { sync(true); }, 0); });
})();
