// エインヘリヤル・ナイズル島未開領域に出るNMの表 → contents.html の各節（2026-12-27・Addness fc1958b6）
// ハザルム試験場は地図が無く、エリアのページに NM の欄が出ないので、ここに出す。リンバスのNMは src/limbus.mjs（limbus.html）へ移した
// エインヘリヤル：用語辞典 12230・13163・27099 と FFXIclopedia の広間9つの記事。ナイズル島：用語辞典 26165 と FFXIclopedia「Nyzul Isle Uncharted Area Survey」
// 素材は、FFXIclopedia の同じウイングの広間の記事のうち2つ以上に、同じボスの物として出ている物だけ
const EIN = [['第Iウイング', 'ロスヴァイセ・グリムゲルデ・ジークルーネの間', [['Hakenmann', 'オロボン族', ['Orobon Meat']], ['Hildesvini', 'マーリド族', ['Marid Hair', 'Marid Hide']], ['Himinrjot', 'バッファロー族', ['Buffalo Hide', 'Buffalo Meat']], ['Hraesvelg', 'マンティコア族', ['Manticore Fang', 'Manticore Hair', 'Manticore Hide']], ['Morbol Emperor', 'モルボル族', ['Ameretat Vine', 'Lacquer Tree Log']], ['Nihhus', 'ウィヴル族', ['Wivre Horn', 'Wivre Hide', 'Wivre Maul']]]],
  ['第IIウイング', 'ヘルムヴィーゲ・シュヴェルトライテ・ヴァルトラウテの間', [['Andhrimnir', 'コース族', ['Corse Robe', 'Corse Bracelet']], ['Ariri Samariri', 'ポロッゴ族', ['Poroggo Hat']], ['Balrahn', 'ソウルフレア族', ['Soulflayer Tentacle', 'Soulflayer Staff', 'Soulflayer Robe']], ['Hrungnir', 'ゴーレム族', ['Golem Shard', 'Mythril Ore']], ['Mokkuralfi', 'フラン族', ['Flan Meat']], ['Tanngrisnir', 'ダハク族', []]]],
  ['第IIIウイング', 'オルトリンデ・ゲルヒルデ・ブリュンヒルデの間', [['Dendainsonne', 'ベヒーモス族', []], ['Freke', 'ケルベロス族', ['Cerberus Meat']], ['Gorgimera', 'キマイラ族', []], ['Motsognir', 'ドゥエルグ族', ['Demon Skull']], ['Stoorworm', 'ハイドラ族', ['Hydra Meat']], ['Vampyr Jarl', 'ヴァンピール族', []]]]];
const NYH = [['チャリオット族', 'Scutum Chariot・Bellum Chariot・Pistolium Chariot・Cornum Chariot'], ['フラン族', 'Groaty Custard・Caramel Custard・Cardamom Custard'], ['インプ族', 'Nukku・Nokko・Nekke'], ['ポロッゴ族', 'Uroro Samaroro・Iroro Samaroro・Aroro Samaroro'], ['ソウルフレア族', 'Abject Awiija・Abject Farzahd・Abject Kharoub'], ['キキルン族', 'Nerve Render Yiyiroon・Eye Piercer Fafaroon・Mad Miner Boboroon']];
const NYB = [['20・40・60', [['Stealthlord Haraal Ja', 'マムージャ族'], ['Stheno', 'ラミア族（メデューサの姿）'], ['Dabargar the Stoic', 'トロール族']], '3体のどれか1体'], ['80', [['Lord Vryko', 'ヴァンピール族']], 'いつも同じ'], ['100', [['Dvali Jonah', 'ドゥエルグ族']], 'いつも同じ']];
export const NMA = { einherjar: EIN.flatMap(w => w[2].map(b => b[0])).concat(['Huginn', 'Muninn', 'Heithrun', 'Saehrimnir']), nyzul2: NYB.flatMap(r => r[1].map(b => b[0])) };
export function contentNm(k, { items, link, esc, BASE }) {
  const by = en => { for (const [id, x] of items) if (x.en === en || (x.enl && x.enl.toLowerCase() === en.toLowerCase())) return link('gear', x.ja, [id]); throw new Error('contentnm：品名が無い ' + en); };
  const ja = n => { for (const [id, x] of items) if (x.ja === n) return link('gear', n, [id]); throw new Error('contentnm：品名が無い ' + n); };
  const row = (h, l) => `<tr><th>${h}</th>${l.map(([t, v]) => `<td data-h="${t}"><span>${v}</span></td>`).join('')}</tr>`, tb = (h, b, c = 'grid stack') => `<div class="tw"><table class="${c}"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${b}</table></div>`;
  if (k === 'limbus') return `<h3 id="limbus-nm">中での進み方とNM</h3><p>フロアごとの敵、宝箱の開け方と色、フェーズ1〜3のNMと出す条件、粒子の使い道は、<a href="${BASE}limbus.html">リンバスの進み方と宝箱</a>にまとめています。</p>`;
  if (k === 'einherjar') return `<h3 id="einherjar-nm">出てくるボス</h3><p>広間のボスは、ウイングごとに決まった6体のうちのどれか1体です。同じウイングなら、どの広間でも顔ぶれは同じです。</p>
${EIN.map(([w, r, l]) => `<h4>${w}（${r}）</h4>${tb(['ボス', '種族', 'ボスごとの素材'], l.map(([n, f, m]) => row(esc(n), [['種族', f], ['素材', m.length ? m.map(by).join('・') : '資料が少なく、はっきりしません']])).join(''))}`).join('')}
<h4>オーディンの間</h4><ul><li><b>オーディンの間</b>：Odin が1体。途中で、Grimgerde や Rossweisse など、戦乙女の名前のフォモルを呼びます。${['ホフド', 'バルキリーフォーク', 'ヴァルハラヘルム', 'ヴァルハラブレスト'].map(ja).join('・')}のどれか（出ないこともあります）と、免罪符が出ます。</li><li><b>オーディンの間-II</b>：強くなった Odin です。戦乙女は、Odin のHPを減らしても消えません。${['アイワツリング', 'ダガツリング', 'オティラサッシュ'].map(ja).join('・')}から1つまで、${['ヘイムダルドゥーム', 'ヘルヤフォーク', 'レイラドルヘルム', 'レイラドルブレスト'].map(ja).join('・')}から2つまでと、免罪符が出ます。</li></ul>
<h4>広間に途中で出る特別なNM</h4><ul><li><b>Huginn</b>（鳥）：倒すと、薬などの消耗品が入った箱を残します。</li><li><b>Heithrun</b>（ヒツジ）：4体の中でいちばん珍しく、倒すとボスの後の宝箱の中身が2倍になります。</li><li><b>Muninn</b>（鳥）：倒すと敵が弱くなるとされます。</li><li><b>Saehrimnir</b>（トラ）：倒さずに消えると、敵が強くなるとされます。</li></ul>
<p class="note">広間の分け方とオーディンの間は「FF11用語辞典」、広間のボス・素材・特別なNMは英語の資料（FFXIclopedia）の広間ごとの記事が元です。Muninn と Saehrimnir の効果は、英語の資料でも「確認が要る」とされています。</p>`;
  if (k === 'nyzul2') return `<h3 id="nyzul2-nm">出てくるボス</h3>${tb(['ブロック', 'ボス', '出方'], NYB.map(([f, l, h]) => row(f, [['ボス', l.map(([n, s]) => `${esc(n)}（${s}）`).join('・')], ['出方', h]])).join(''))}
<p>ボスを倒すと、装備が1〜3個出ます。20ブロックはレイク・ユクシン・テチアンの装束、40は「+1」、60は「+2」、80は「+3」、100はポルキス・タウマス・ナレスの装束です。</p>
<p>途中のブロックで目標が「敵のヘッドの駆逐」の時は、次の19体のどれかが1体だけ出ます。</p><ul>${NYH.map(([f, l]) => `<li><b>${f}</b>：${esc(l)}</li>`).join('')}</ul>
<p class="note">ボスと装備は「FF11用語辞典」と英語の資料（FFXIclopedia）の両方、途中の19体は FFXIclopedia が元です。ほかの途中のNMは<a href="${BASE}maps/77.html#nms">ナイズル島のNMの一覧</a>にあります。</p>`;
  return '';
}
export const NY2 = { boss: NYB, head: NYH };
