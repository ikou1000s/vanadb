// オーグメントの性能から装備を探す（augstat.json を読んで、最大の値の大きい順に並べる）
(function () {
  var $ = function (id) { return document.getElementById(id); }, first = $('alist').innerHTML, D = null, by = {}, lim = 60;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var p = new URLSearchParams(location.search), st = { stat: p.get('stat') || '', jobs: (p.get('job') || '').split(',').filter(Boolean), cat: p.get('cat') || '', il: p.get('il') === '1', sort: p.get('sort') === 'sum' ? 'sum' : '' }, btns = [], sel;
  $('aq').value = p.get('q') || ''; $('ail').checked = st.il; $('asort').value = st.sort;
  var num = function (r) { return +r[1].replace('%', ''); }, sum = function (r) { var a = num(r), b = r[4] || 0; return a + b; };
  fetch('augstat.json').then(function (r) { return r.json(); }).then(function (d) { D = d; build(); render(); }).catch(function () { $('acount').textContent = 'データを読み込めませんでした。時間をおいて開き直してください。'; });
  function chip(box, label, title, on, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (on ? ' on' : ''); b.textContent = label; b.title = title; b.onclick = function () { fn(b); lim = 60; render(); }; box.appendChild(b); return b; }
  function mark() { btns.forEach(function (x) { x[1].classList.toggle('on', x[0] === st.stat); }); sel.value = sel.querySelector('option[value="' + CSS.escape(st.stat) + '"]') ? st.stat : ''; }
  function build() {
    st.il = $('ail').checked; st.sort = $('asort').value; // 読み込みを待つ間に選んだ物も使う（2026-12-27）
    D.stats.forEach(function (s) { by[s[0]] = s; }); if (!by[st.stat]) st.stat = '';
    var used = {}, add = function (g, l) { l = l.filter(function (n) { return by[n]; }); if (!l.length) return; var row = document.createElement('div'); row.className = 'sg'; row.innerHTML = '<span class="sgl">' + esc(g) + '</span>'; l.forEach(function (n) { used[n] = 1; btns.push([n, chip(row, n.replace(/^ペット:/, ''), by[n][1] + '品', false, function () { st.stat = st.stat === n ? '' : n; mark(); })]); }); $('apick').appendChild(row); };
    D.genres.forEach(function (g) { add(g[0], g[1]); });
    add('ペット', D.stats.filter(function (s) { return /^ペット:/.test(s[0]) && s[1] >= 10; }).map(function (s) { return s[0]; }));
    var row = document.createElement('div'); row.className = 'sg'; row.innerHTML = '<span class="sgl">そのほか</span>'; sel = document.createElement('select'); sel.setAttribute('aria-label', 'そのほかの性能'); sel.append(new Option('（選ぶ）', ''));
    D.stats.forEach(function (s) { if (!used[s[0]]) sel.append(new Option(s[0] + '　' + s[1] + '品', s[0])); }); sel.onchange = function () { st.stat = sel.value; mark(); lim = 60; render(); }; row.append(sel); $('apick').append(row); mark();
    D.jobs.forEach(function (j) { chip($('ajobs'), j[1], j[2], st.jobs.indexOf(String(j[0])) >= 0, function (b) { var k = String(j[0]), i = st.jobs.indexOf(k); if (i < 0) st.jobs.push(k); else st.jobs.splice(i, 1); b.classList.toggle('on', i < 0); }); });
    D.cats.forEach(function (c) { $('acat').append(new Option(c[1], c[0])); }); $('acat').value = st.cat; if ($('acat').value !== st.cat) st.cat = '';
    $('acat').onchange = function () { st.cat = this.value; lim = 60; render(); }; $('ail').onchange = function () { st.il = this.checked; lim = 60; render(); }; $('asort').onchange = function () { st.sort = this.value; lim = 60; render(); }; $('aq').addEventListener('input', function () { lim = 60; render(); }); $('amore').onclick = function () { lim += 120; render(); };
  }
  // 絞り込みの語と名前を同じ形にそろえる：ひらがな→カタカナ、全角英数→半角、大文字→小文字、空白・中黒は無視。空白で区切った語は全部を含む物（2026-12-26。名前で探す find.js の norm と同じ考え）
  var nrm = s => (s || '').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/[\s・'’]/g, '');
  const ymi = n => window.vdbY ? window.vdbY.of(n) : ''; // 漢字の名前の読み（find.js の vdbY。ひらがなで打たれた時だけ読み込む。2027-01-01）
  function render() {
    if (window.vdbY) window.vdbY.need($('aq').value, render);
    var u = new URL(location.href), q = $('aq').value.trim(), ql = q.split(/[\s　]+/).map(nrm).filter(Boolean); [['stat', st.stat], ['job', st.jobs.join(',')], ['cat', st.cat], ['il', st.il ? '1' : ''], ['sort', st.sort], ['q', q]].forEach(function (x) { if (x[1]) u.searchParams.set(x[0], x[1]); else u.searchParams.delete(x[0]); }); History.prototype.replaceState.call(history, null, '', u.pathname + u.search);
    if (!st.stat) { $('alist').innerHTML = first; $('amore').hidden = true; $('acount').innerHTML = st.jobs.length || st.cat || st.il || q ? '性能を1つ選ぶと、絞り込みの結果が出ます。' : ''; return; }
    var mask = st.jobs.reduce(function (a, k) { return a | (1 << k); }, 0), ci = D.cats.findIndex(function (c) { return c[0] === st.cat; });
    var l = by[st.stat][2].filter(function (r) { var x = D.items[r[0]]; return (!mask || (x[4] & mask)) && (!st.cat || x[5] === ci) && (!st.il || x[2] >= 119 || (!x[2] && x[3] >= 99)) && (!q || (function (t) { return ql.every(function (w) { return t.indexOf(w) >= 0; }); })(nrm(x[0]) + '|' + ymi(x[0]) + '|' + nrm(x[1]) + '|' + nrm(D.secs[r[2]][1]))); });
    if (st.sort) l = l.slice().sort(function (a, b) { return Math.abs(sum(b)) - Math.abs(sum(a)) || Math.abs(num(b)) - Math.abs(num(a)); });
    var n = {}; l.forEach(function (r) { n[r[0]] = 1; });
    $('acount').innerHTML = '<b>' + Object.keys(n).length + '</b>品　オーグメントの<b>' + esc(st.stat) + '</b>の、' + (st.sort ? '装備そのものとの合計が大きい順' : '最大の値が大きい順');
    $('alist').innerHTML = '<div class="r h hasv"><div class="c-n">装備</div><div class="c-v">' + esc(st.stat) + '</div><div class="c-fx">付け方</div></div>' + (l.length ? '' : '<p class="note">この条件に合う装備はありません。</p>') + l.slice(0, lim).map(function (r) {
      var x = D.items[r[0]], s = D.secs[r[2]], t = D.labs[r[3]];
      return '<div class="r hasv"><div class="c-n"><a href="item/' + r[0] + '.html#' + s[0] + '">' + esc(x[0]) + '</a><small>' + esc(x[1]) + '・' + (x[2] ? 'IL' + x[2] : 'Lv' + x[3]) + '・' + esc(D.cats[x[5]][1]) + '</small></div><div class="c-v">' + esc(r[1]) + (r[4] ? '<small>装備' + (r[4] > 0 ? '+' : '') + r[4] + '　合計' + (sum(r) > 0 ? '+' : '') + sum(r) + '</small>' : '') + '</div><div class="c-fx">' + esc(s[1]) + (t ? '<small class="nl">（' + esc(t) + '）</small>' : '') + '</div></div>';
    }).join('');
    $('amore').hidden = l.length <= lim;
  }
})();
