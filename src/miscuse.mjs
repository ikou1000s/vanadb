// 品のページに、一覧のページにだけ出ていた物を足す（2026-12-26・Addness 62ef583c）
// ・モグガーデンの種と肥料（元は src/moggarden.json と src/moggarden.mjs の FERT）・フェローの作戦書（元は src/fellow.mjs の「戦い方の種類」）・モンストロスの「◯◯の知識」（ゲーム内の説明文）
import fs from 'node:fs';
import { FERT } from './moggarden.mjs';
import { vwCellUse } from './voidwatch.mjs';
import { chipUse } from './contents.mjs';
import { instinctList, WANT } from './instincts.mjs';
export function miscUse({ items, desc, hasPage, esc, BASE }) {
  const M = new Map(), nm = new Map(), a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, add = (id, h) => { if (id == null) return; if (!M.has(id)) M.set(id, ''); M.set(id, M.get(id) + h); };
  for (const [id, it] of items) if (it.ja && !nm.has(it.ja)) nm.set(it.ja, id);
  const il = id => { const n = esc((items.get(id) || {}).ja || ''); return n && hasPage(id) ? a(`item/${id}.html`, n) : n; };
  const G = JSON.parse(fs.readFileSync(new URL('./moggarden.json', import.meta.url), 'utf8')), cnt = { 種: 0, 肥料: 0, 作戦書: 0, 知識: 0 };
  for (const s of G.seed) { if (typeof s.id !== 'number') continue; cnt.種++; add(s.id, `<h2 id="moguse">使い道（モグガーデン）</h2><p>${a('moggarden.html#field', 'モグガーデンの畑')}に植えます。できるまで<b>${s.t}</b>${s.n > 1 ? `・${s.n}回とれる` : ''}${s.q ? `・1回に${s.q}個` : ''}。</p><p>とれる物：${s.get.map(il).filter(Boolean).join('・')}</p>`); }
  for (const [where, l] of Object.entries(FERT)) for (const [n, e, c] of l) { cnt.肥料++; if (!nm.has(n)) console.log('肥料：名前が無い', n); add(nm.get(n), `<h2 id="moguse">使い道（モグガーデン）</h2><p>${a('moggarden.html#fert', 'モグガーデンの肥料')}（${where}）：${e}。1つの場所に効くのは1種類だけで、採った時に効きます。</p><p>もらい方：${c}${/^同盟戦績/.test(c) ? '（西アドゥリン J-9 の Ceciliotte と交換）' : ''}</p>`); }
  for (const [n, s, t] of [['防戦', '鉄壁', '盾に加えて、ケアルも使う'], ['力戦', '猛攻', '攻撃に、ストアTPと命中の上昇が付く'], ['持久戦', '治癒', '減ったHPに合わせてケアルを選ぶ']]) { cnt.作戦書++; add(nm.get('作戦書：' + n), `<h2 id="feluse">使い道（フェロー）</h2><p>親密度65で、これを持ってランデブーポイントに行くと、フェローが戦い方「<b>${s}</b>」を覚えます（${t}）。</p><p>作戦書は、クエスト「カメレオンのまやかしを」で3つから1つ選べます。ほかの戦い方は${a('fellow.html#style', 'フェローの戦い方の種類')}に。</p>`); }
  for (const [id, h] of vwCellUse({ BASE })) add(id, h); // ヴォイドウォッチの真輝管（2027-01-01）
  for (const [id, h] of chipUse(BASE)) add(id, h); // 謎の装置に渡すチップ（2027-01-01）
  // 公式の告知から（2027-01-01）：失くした矢弾の入れ物・チョコボ試乗券・桃色輪舞曲
  { const by = n => { const id = nm.get(n); if (id == null) console.log('公式から足す品：名前が無い', n); return id; };
    for (const [q, w] of [['箙【与一】', '与一の弓'], ['箙【アルテミス】', 'ガーンデーヴァ'], ['箙【クロノ】', 'アキヌフォート'], ['矢筒【クェリング】', 'ガストラフェテス'], ['胴乱【エラデケト】', 'アナイアレイター'], ['胴乱【ライヴ】', 'デスペナルティ'], ['胴乱【デベステト】', 'アルマゲドン'], ['胴乱【クロノ】', 'フォーマルハウト']]) add(by(q), `<h2 id="reget">失くした時</h2><p>ジュノ港（E-6）の Munitions Moogle に、${il(by(w))}をトレードすると、1回だけもらい直せます。</p>`);
    add(by('ノパル'), '<h2 id="shop2">店でも買える</h2><p>ウィンダス水の区（E-8）の Chomo Jinjahl が、9,088ギルで売っています（調理ギルドの「印可」から。公式の告知・2017年5月）。</p>');
    add(by('ネクサスケープ'), '<h2 id="nexus">飛べる場所</h2><p>パーティリーダーの所へ移動します。2017年12月から、プロマシア・アトルガン・過去・アドゥリンなどのエリアにも飛べます。</p><ul><li>リーダーの所でなく、決まった場所に着くエリア：タブナジア地下壕・アルザビ・アトルガン白門・ナシュモ・過去の三国・大工房・天の塔・アドゥリンの街とフィールド・リファーリア</li><li>ワジャーム樹林・ゼオルム火山・カダーバの浮沼は、リーダーがバトルフィールドなどの特殊な場所にいると、決まった場所に着きます。</li></ul><p class="note">公式の告知（2017年12月のバージョンアップ）から。</p>');
    // ルブリカントの回復の量（2015年6月の告知 47480。2016〜2026年の告知に、変えた物は無い）
    { const L = [['ルブリカント', 20, 15], ['ルブリカント+1', 40, 30], ['ルブリカント+2', 60, 45], ['ルブリカント+3', 80, 60]];
      for (const [n] of L) add(by(n), `<h2 id="oil">リペアーで使った時の回復</h2><p>からくり士の<b>リペアー</b>で使うと、オートマトンのHPをすぐに回復し、そのあとも3秒ごとに回復します。下は、3秒ごとの回復の量と続く時間です。</p><div class="tw"><table class="grid fitn"><tr><th>品</th><th>3秒ごと</th><th>続く時間</th></tr>${L.map(([m, h, t]) => `<tr><th>${m === n ? esc(m) : il(by(m))}</th><td>${h}</td><td>${t}秒</td></tr>`).join('')}</table></div><p class="note">公式の告知（2015年6月）の数字です。装備やメリットポイントで増える分は入っていません。フラッシングで使うと、オートマトンの状態異常を治します（治せる数は品で変わり、最大4つ）。</p>`); }
    // カレーはパーティの人数で効果が上がる（2016年6月の告知 50759。説明文は1人の時の値だけ）
    { const row = (t, v) => `<tr><th>${t}</th><td>${v}</td></tr>`, tb = (r, n) => `<h2 id="curry">パーティの人数で上がる効果</h2><p>ゲーム内の説明に出ているのは、1人の時の効果です。人数が多いと、次の効果に変わります。</p><div class="tw"><table class="grid wrap"><tr><th>人数</th><th>効果</th></tr>${r}</table></div><p class="note">公式の告知（2016年6月）の数字です。${n}</p>`;
      for (const n of ['グリーンカレー', 'グリーンカレーパン']) add(by(n), tb(row('2〜3人', 'VIT+2　AGI+3　ヒーリングHP+4　ヒーリングMP+2　飛命+8%（最大25）　防+11%（最大170）　レジストスリープ+4') + row('4人以上', 'VIT+3　AGI+4　ヒーリングHP+6　ヒーリングMP+3　飛命+10%（最大25）　防+13%（最大180）　レジストスリープ+5'), ''));
      for (const n of ['イエローカレー', 'イエローカレーパン']) add(by(n), tb(row('4人以上', 'HP+30　STR+5　VIT+2　AGI+3　INT−2　ヒーリングHP+6　ヒーリングMP+3　攻・飛攻+22%（最大85）　レジストスリープ+5　レジストスタン+6'), '2〜3人の時の値は、この告知には書かれていません。')); }
    // アブダルスの焼印（50759・51932・56242）・エクスカリバー（38098）・売れるようになった宝石（62058）。2027-01-01
    add(by('アブダルスの焼印'), '<h2 id="keep">効果が消えない場面</h2><ul class="acq"><li>戦闘不能になっても消えません（2016年6月から）。</li><li>アンバスケードを時間切れで出ても続きます（2017年1月から）。</li><li>効果が残っている間は、もう1つ使えません（2019年12月から）。</li></ul>');
    add(by('アブダルスの写本'), '<h2 id="keep">重ねて使えるか</h2><p>効果が残っている間は、もう1つ使えません（2019年12月から）。</p>');
    for (const [id, it] of items) if (it.ja === 'エクスカリバー' && /追加効果/.test((desc.get(id) || {}).ja || '')) add(id, '<h2 id="en">エン系の魔法と一緒に使う時</h2><p>エンサンダーなどのエン系の魔法がかかっていても、エクスカリバーの追加効果が出た時は、そちらが優先されます（公式の告知・2013年11月）。</p>');
    for (const n of ['カザナルサファイア', '大冥宮の星']) add(by(n), '<h2 id="sell">余った時</h2><p>2024年9月から、店に売れるようになりました。</p>');
    add(by('チョコボ試乗券'), '<h2 id="ride">乗れる時間</h2><p>15分です（2026年4月に、3分から延びました）。</p>');
    add(by('インプの霧笛'), `<h2 id="bf">使い道（桃色輪舞曲）</h2><p>これを持って、アラパゴ暗礁域（H-8）の Cutter を調べ、「桃色輪舞曲」を選んで入ります。中で使うと戦いが始まります。3〜6人で、フェイスは呼べません。入れるのは地球時間で1日1回です。倒すと、${il(by('ギモーヴの肉'))}をもらえる事があります。</p>`);
    add(by('ギモーヴの肉'), '<h2 id="bf">使い道（桃色輪舞曲）</h2><p>ナシュモ（H-6）の Shelu-Mapelu にトレードすると、品と交換してもらえます。</p>'); }
  const { G: IG, all } = instinctList({ items, desc }), rank = new Map();
  for (const [ja, re] of WANT) { const l = all.map(o => { const m = re.exec(o.fx); return m && o.cost < 255 ? [o, +m[1]] : null; }).filter(Boolean).sort((x, y) => y[1] - x[1] || x[0].cost - y[0].cost); if (l.length < 3) continue; for (const [o, v] of l) { if (!rank.has(o.id)) rank.set(o.id, []); rank.get(o.id).push(`${ja}+${v}：${l.length}件のうち${l.filter(x => x[1] > v).length + 1}番目に大きい`); } }
  for (const [b, l] of IG) for (const o of l) { cnt.知識++; const r = rank.get(o.id) || []; if (l.length < 2 && !r.length) continue;
    add(o.id, `<h2 id="inst">モンストロスで付ける知識</h2>${l.length > 1 ? `<ul class="acq">${l.map(x => `<li><b>${x.id === o.id ? esc(x.step || b) : a(`item/${x.id}.html`, esc(x.step || b))}</b> ${x.cost >= 255 ? '' : `コスト${x.cost} `}${esc(x.fx)}</li>`).join('')}</ul>` : ''}${r.length ? `<p>知識の中での大きさ — ${r.join('／')}</p>` : ''}<p class="note">効果とコストはゲーム内の説明文のとおりです。欲しい効果から探すなら${a('monstrosity-instincts.html', '知識の一覧')}。</p>`); }
  return { size: M.size, cnt, ids: [...M.keys()], html: id => M.get(id) || '' };
}
