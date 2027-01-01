// 薬品・使う物：使うとどうなるか（回復の量・効果時間・開くと出る数）。品のページの節と、一覧のページ（2026-12-25・Addness fc1958b6）
// 元：src/med_fx.json（tools/medfx/make.mjs。l＝効果の文、g＝開くと出る品 [品番, 数, 数の上]）。使う時間は data/items.lua の cast_time
import fs from 'node:fs';
const D = JSON.parse(fs.readFileSync(new URL('./med_fx.json', import.meta.url), 'utf8'));
const ONE = { w: '外のウィキ', d: '有志の公開データ' };
const NOTE = '数値は、有志が公開しているデータと外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）を照らした物で、参考です。';
export function medFx({ items, esc, BASE, ilink }) {
  const pack = new Map(); for (const [k, o] of Object.entries(D)) for (const [i, n, m] of o.g || []) { if (!pack.has(i)) pack.set(i, []); pack.get(i).push([+k, n, m]); }
  const q = (n, m) => (m ? `${n}〜${m}` : `${n}`), it = id => items.get(id) || {};
  const html = id => { const o = D[id]; let h = '';
    if (o && o.f) h += `<h2 id="eat">食べた時の効果</h2><p><b>${o.f.map(esc).join('　')}</b>${o.t ? `（${o.t}）` : ''}</p>${o.who ? `<p>そのまま食べられるのは、基本は${o.who}だけです。</p>` : ''}<p class="note">ゲーム内の説明には出ない効果です。${o.x === 'k' ? '公式の告知（2016年6月）から。' : o.x ? '外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）から。' : NOTE}<a href="${BASE}items/raw-food.html">食材をそのまま食べた時の効果の一覧</a></p>`;
    if (o && (o.l || o.g)) { const li = (o.l || []).map(x => `<li>${esc(x)}</li>`); if (o.s) li.push(`<li>この数字は、${ONE[o.s]}だけで確かめた物です</li>`); if (o.g) li.push(...o.g.map(([i, n, m]) => `<li>使うと、${ilink(i)} が <b>${q(n, m)}</b> 個になる</li>`)); if (it(id).cast_time > 1) li.push(`<li>使い終わるまで ${it(id).cast_time}秒</li>`);
      h += `<h2 id="eff">使うとどうなるか</h2><ul class="acq">${li.join('')}</ul><p class="note">${o.g && !o.l ? '数値は参考です。' : NOTE}<a href="${BASE}items/medicine-effect.html">薬品の回復量・効果の一覧</a></p>`; }
    const p = pack.get(id); if (p) h += `<h2 id="pack">この品をまとめた物</h2><ul class="acq">${p.map(([k, n, m]) => `<li>${ilink(k)}（使うと ${q(n, m)}個）</li>`).join('')}</ul>`;
    return h; };
  return { D, html, q };
}
// 一覧では、名前も効き目も同じで番号だけ違う品（釣った魚と重ねて持てない魚・古びた矢筒の8種など）を1行にまとめる。品のページはそのまま（2026-12-30）
const oneRow = (l, items, key) => { const seen = new Set(); return l.filter(x => { const k = (items.get(x.id) || {}).ja + '|' + key(x); return seen.has(k) ? false : seen.add(k); }); };
export function writeMedFx({ M, items, ilink, itemCatOf, head, foot, esc, BASE, ORIGIN, write, crumb, SITE_SHORT }) {
  const all = oneRow(Object.entries(M.D).map(([k, o]) => ({ id: +k, o, t: (o.l || []).join('／') })).filter(x => itemCatOf.has(x.id) && (x.o.l || x.o.g)).sort((a, b) => a.id - b.id), items, x => JSON.stringify([x.o.l, x.o.g, x.o.s, x.o.c])), used = new Set();
  const amt = x => { const m = /(?:HP|MP|TP)が ?(?:最大値の)? ?([\d,]+)/.exec(x.t); return m ? +m[1].replace(/,/g, '') : /全部回復/.test(x.t) ? 1e6 : 0; }, pct = x => /最大値の|全部回復/.test(x.t);
  const G = [['temp', '一時的に強くなる薬・身を守る薬（猛者の薬・勇者の薬など）', x => x.o.c === 'temp'], ['hp', 'HPを回復', x => /HPが/.test(x.t) && !/MPが|3秒|ペット/.test(x.t)], ['mp', 'MPを回復', x => /MPが/.test(x.t) && !/HPが|3秒|ペット/.test(x.t)], ['both', 'HPとMPを両方回復', x => /HPが/.test(x.t) && /MPが/.test(x.t) && !/3秒/.test(x.t)], ['regen', '少しずつ回復', x => /3秒ごとに[HM]Pが/.test(x.t)], ['tp', 'TPがたまる', x => /TPが/.test(x.t)], ['cure', '状態異常を治す', x => /治す/.test(x.t)], ['guard', '状態異常を防ぐ', x => /防ぐ/.test(x.t)], ['reraise', 'リレイズ', x => /リレイズ/.test(x.t)], ['costume', '姿が変わる', x => /姿が変わる/.test(x.t)], ['stat', '能力が上がる', x => /(STR|DEX|VIT|AGI|INT|MND|CHR|最大HP|最大MP) \+/.test(x.t)], ['etc', 'そのほか', x => x.o.l], ['pack', 'まとめた物（矢筒・胴乱・忍だすきなど）', x => x.o.g]];
  const secs = G.map(([k, ja, f]) => { const l = all.filter(x => !used.has(x.id) && f(x)); l.forEach(x => used.add(x.id)); l.sort((a, b) => pct(a) - pct(b) || amt(a) - amt(b) || a.id - b.id); return [k, ja, l]; }).filter(s => s[2].length), n = secs.reduce((a, s) => a + s[2].length, 0);
  write('items/medicine-effect.html', head(`薬品の回復量・効果の一覧（${n}品）｜ポーション・エーテル・猛者の薬・矢筒｜${SITE_SHORT}`, `FF11の薬品と使う物${n}品。ポーションやエーテルが何ポイント回復するか、猛者の薬・勇者の薬などでどれだけ強くなるか、効果時間、次の薬品を使えるまでの時間、矢筒や胴乱から出る数を、小さい順の表で。`, `${ORIGIN}/items/medicine-effect.html`)
    + `<main class="wide">${crumb(`<a href="${BASE}items/medicine.html">薬品・使う物</a>`, '回復量・効果')}<h1>薬品の回復量・効果の一覧 <span class="cnt">${n}品</span></h1><p class="lead">ゲーム内の説明では「少量回復」としか分からない薬品の、回復する量と効果時間をまとめました。回復する物は、量の小さい順です。</p>
<nav class="catnav"><div><span class="lbl">効果</span>${secs.map(([k, ja, l]) => `<a href="#m-${k}">${ja.replace(/（.*/, '')}<span>${l.length}</span></a>`).join('')}</div></nav>
${secs.map(([k, ja, l]) => `<h2 id="m-${k}">${ja} <span class="cnt">${l.length}品</span></h2><div class="tbl simple2"><div class="r h"><div class="c-n">品</div><div class="c-fx">使うと</div></div>${l.map(x => `<div class="r"><div class="c-n">${ilink(x.id)}</div><div class="c-fx">${x.o.s ? '※' : ''}${[...(x.o.l || []).map(esc), ...(x.o.g || []).map(([i, a, b]) => `${ilink(i)} ×${M.q(a, b)}`)].join('<br>')}</div></div>`).join('')}</div>`).join('')}
<p class="note">${NOTE}2つの資料で効果時間が違う物は、時間を書いていません。※は、片方の資料だけで確かめた物です。食事の効果は<a href="${BASE}food.html">食事の一覧</a>へ。</p></main>` + foot);
  // 食材をそのまま食べた時の効果（items/raw-food.html）
  const eat = oneRow(Object.entries(M.D).filter(([k, o]) => o.f && itemCatOf.has(+k)).map(([k, o]) => ({ id: +k, o })).sort((a, b) => a.id - b.id), items, x => JSON.stringify([x.o.f, x.o.t, x.o.who, x.o.x])), sum = o => o.f.reduce((a, s) => a + (/^(STR|DEX|VIT|AGI|INT|MND|CHR)\+(\d+)/.exec(s) || [0, 0, 0])[2] * 1, 0);
  const S2 = [['fish', '生魚・貝など（ミスラだけ）', x => x.o.who === 'ミスラ'], ['meat', '生肉（ガルカだけ）', x => x.o.who === 'ガルカ'], ['any', 'だれでも食べられる物', x => !x.o.who && !x.o.x], ['wiki', '食べられる種族を確かめていない物（外のウィキ・公式の告知から）', x => x.o.x]].map(([k, ja, f]) => [k, ja, eat.filter(f).sort((a, b) => sum(b.o) - sum(a.o) || a.id - b.id)]).filter(s => s[2].length);
  if (eat.length) write('items/raw-food.html', head(`食材をそのまま食べた時の効果（${eat.length}品）｜生魚・生肉・果物｜${SITE_SHORT}`, `FF11の生魚・生肉・果物・野菜など${eat.length}品を、そのまま食べた時の効果の一覧。ゲーム内の説明には出ない、ミスラ・ガルカだけが食べられる物も。`, `${ORIGIN}/items/raw-food.html`)
    + `<main class="wide">${crumb(`<a href="${BASE}food.html">食事</a>`, '食材をそのまま食べる')}<h1>食材をそのまま食べた時の効果 <span class="cnt">${eat.length}品</span></h1><p class="lead">生魚・生肉・果物などは、料理しなくても食べられる物があります。ゲーム内の説明には効果が出ないので、上がる能力の大きい順にまとめました。食べられるのは、基本は生魚がミスラだけ、生肉がガルカだけです。</p>
<nav class="catnav"><div><span class="lbl">種類</span>${S2.map(([k, ja, l]) => `<a href="#f-${k}">${ja.replace(/（.*/, '')}<span>${l.length}</span></a>`).join('')}</div></nav>${S2.map(([k, ja, l]) => `<h2 id="f-${k}">${ja} <span class="cnt">${l.length}品</span></h2><div class="tbl simple2"><div class="r h"><div class="c-n">品</div><div class="c-fx">効果（時間）</div></div>${l.map(x => `<div class="r"><div class="c-n">${ilink(x.id)}</div><div class="c-fx">${x.o.f.map(esc).join('　')}${x.o.t ? `（${x.o.t}）` : ''}</div></div>`).join('')}</div>`).join('')}<p class="note">${NOTE}2つの資料で効果が違う品は載せていません。</p></main>` + foot);
  return n;
}
