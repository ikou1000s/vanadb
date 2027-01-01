// 食事の効果で探す（window.FOOD を読んで、効果の大きい順に表で並べる）
(function () {
  var F = window.FOOD, $ = function (id) { return document.getElementById(id); };
  var cur = { k: '', pet: false };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var pretty = function (k) { return k.replace(/%$/, ''); };
  var fmt = function (k, a) { return (a[0] > 0 ? '+' : '') + a[0] + (/%$/.test(k) ? '%' : '') + (a[1] != null ? '<small>（最大' + a[1] + '）</small>' : ''); };
  // 絞り込みの語と名前を同じ形にそろえる：ひらがな→カタカナ、全角英数→半角、大文字→小文字、空白・中黒は無視。空白で区切った語は全部を含む物（2026-12-26。名前で探す find.js の norm と同じ考え）
  var nrm = s => (s || '').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/[\s・'’]/g, '');
  var btns = [];
  function addRow(label, list, pet) {
    var row = document.createElement('div'); row.className = 'sg';
    row.innerHTML = '<span class="sgl">' + label + '</span>';
    list.forEach(function (x) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip';
      b.textContent = pretty(x[0]) + (/%$/.test(x[0]) ? '%' : ''); b.title = x[1] + '品';
      b.onclick = function () { var same = cur.k === x[0] && cur.pet === pet; cur = same ? { k: '', pet: false } : { k: x[0], pet: pet }; mark(); render(); };
      b._k = x[0]; b._pet = pet; btns.push(b); row.appendChild(b);
    });
    $('fpick').appendChild(row);
  }
  F.genres.forEach(function (g) { addRow(g[0], g[1], false); });
  if (F.pet.length) addRow('ペット', F.pet, true);
  function mark() { btns.forEach(function (b) { b.classList.toggle('on', b._k === cur.k && b._pet === cur.pet); }); }
  var p = new URLSearchParams(location.search);
  if (p.get('stat')) { cur = { k: p.get('stat'), pet: p.get('pet') === '1' }; mark(); }
  if (p.get('q')) $('fq').value = p.get('q');
  $('fq').addEventListener('input', render);

  const ymi = n => window.vdbY ? window.vdbY.of(n) : ''; // 漢字の名前の読み（find.js の vdbY。ひらがなで打たれた時だけ読み込む。2027-01-01）
  function render() {
    if (window.vdbY) window.vdbY.need($('fq').value, function () { F.foods.forEach(function (f) { f.q = ''; }); render(); });
    var q = $('fq').value.trim(), ql = q.split(/[\s　]+/).map(nrm).filter(Boolean), k = cur.k, pet = cur.pet;
    // 何も選んでいない時は、下の「効果ごとの上位」を見せる（全品を名前の順に並べても探せないため）
    var idle = !k && !q; $('ftop').hidden = !idle; $('flist').hidden = idle; if (idle) { $('fcount').textContent = ''; $('flist').innerHTML = ''; History.prototype.replaceState.call(history, null, '', location.pathname + location.hash); return; }
    var list = F.foods.filter(function (f) {
      var m = pet ? f.p : f.s;
      return (!k || m[k]) && (!q || (f.q = f.q || nrm(f.n) + '|' + nrm(f.e) + '|' + ymi(f.n), ql.every(function (w) { return f.q.indexOf(w) >= 0; })));
    });
    if (k) list.sort(function (a, b) {
      var x = (pet ? a.p : a.s)[k], y = (pet ? b.p : b.s)[k];
      var cx = x[1] != null ? x[1] : x[0], cy = y[1] != null ? y[1] : y[0];
      return (cy - cx) || (y[0] - x[0]) || a.n.localeCompare(b.n, 'ja');
    });
    else list.sort(function (a, b) { return a.n.localeCompare(b.n, 'ja'); });
    var head = '<div class="r h' + (k ? ' hasv' : '') + '"><div class="c-n">名前</div>' + (k ? '<div class="c-v">' + esc((pet ? 'ペット：' : '') + pretty(k)) + '</div>' : '') + '<div class="c-fx">効果（ゲーム内の表記）</div></div>';
    $('flist').innerHTML = head + list.map(function (f) {
      var m = pet ? f.p : f.s;
      return '<div class="r' + (k ? ' hasv' : '') + '"><div class="c-n"><a href="item/' + f.i + '.html">' + esc(f.n) + '</a><small>' + esc(f.e || '') + (f.t ? '　効果時間 ' + esc(f.t) : '') + '</small></div>'
        + (k ? '<div class="c-v">' + fmt(k, m[k]) + '</div>' : '') + '<div class="c-fx">' + esc(f.d) + '</div></div>';
    }).join('');
    $('fcount').innerHTML = '<b>' + list.length + '</b>品（全' + F.foods.length + '品）' + (k ? '　<b>' + esc((pet ? 'ペット：' : '') + pretty(k)) + '</b> の大きい順' : '');
    var u = new URL(location.href);
    if (k) { u.searchParams.set('stat', k); if (pet) u.searchParams.set('pet', '1'); else u.searchParams.delete('pet'); } else { u.searchParams.delete('stat'); u.searchParams.delete('pet'); }
    if (q) u.searchParams.set('q', q); else u.searchParams.delete('q');
    History.prototype.replaceState.call(history, null, '', u.pathname + u.search);
  }
  render();
})();
