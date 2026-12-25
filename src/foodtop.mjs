// 食事の効果で探す（food.html）の下に、効果ごとの上位の表を最初から出す（2026-12-25・Addness fc1958b6）
//  上の並べ替えはボタンを押した後にブラウザが作るので、押す前と検索の読み取りでは中身が見えなかった
//  並べ方は food.js と同じ：上限（最大）の大きい順、同じなら割合の大きい順。同じ名前・同じ効果の品は1つにまとめる
const N = 8, MIN = 4, SKIP = /キラー|そのほか/;
const TT = ['基本', '物理', '遠隔', '魔法', '防御', '回復'];
export function foodTop({ foods, genres, esc, BASE }) {
  const nm = k => k.replace(/%$/, '') + (/%$/.test(k) ? '（％）' : '');
  const tx = (k, a) => `${esc(k.replace(/%$/, ''))}${a[0] > 0 ? '+' : ''}${a[0]}${/%$/.test(k) ? '%' : ''}${a[1] != null ? `（最大${a[1]}）` : ''}`;
  const nav = [], out = []; let i = 0;
  for (const [g, l] of genres) {
    if (SKIP.test(g) || !TT.includes(g)) continue; const ch = [];
    for (const [k] of l) {
      const seen = new Set(), a = foods.filter(f => f.s[k] && f.s[k][0] > 0).sort((x, y) => { const p = x.s[k], q = y.s[k]; return (q[1] ?? q[0]) - (p[1] ?? p[0]) || q[0] - p[0] || x.i - y.i; })
        .filter(f => { const t = f.n + JSON.stringify(f.s); if (seen.has(t)) return false; seen.add(t); return true; });
      if (a.length < MIN) continue; const id = 't' + ++i;
      ch.push(`<a href="#${id}">${esc(nm(k))}</a>`);
      out.push(`<h3 id="${id}">${esc(nm(k))}が上がる食事の上位 <span class="cnt">${a.length}品中 ${Math.min(N, a.length)}品</span></h3><div class="tbl simple2"><div class="r h"><div class="c-n">名前</div><div class="c-fx">効果</div></div>${a.slice(0, N).map(f => `<div class="r"><div class="c-n"><a href="${BASE}item/${f.i}.html">${esc(f.n)}</a>${f.t ? `<small>${f.t}</small>` : ''}</div><div class="c-fx"><b>${tx(k, f.s[k])}</b>${Object.entries(f.s).filter(([o]) => o !== k).map(([o, v]) => '・' + tx(o, v)).join('')}</div></div>`).join('')}</div>`);
    }
    if (ch.length) nav.push(`<div><span class="lbl">${esc(g)}</span>${ch.join('')}</div>`);
  }
  return `<h2 id="top">効果ごとの上位</h2><p>よく探される効果ごとに、大きい順で上から${N}品です。割合の物は上限（最大）の大きい順に並べています。上限に届くかは、元の数値しだいです。名前の横の時間は効果時間で、2つの資料で同じ値だった物だけに付けています。生魚や果物などは<a href="${BASE}items/raw-food.html">食材をそのまま食べた時の効果</a>へ。</p><nav class="catnav">${nav.join('')}</nav>${out.join('')}`;
}
