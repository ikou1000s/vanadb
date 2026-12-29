// 召喚魔法の「覚え方」：召喚獣と契約できるクエストと、精霊の契約書（2026-12-25・Addness fc1958b6）
// 元：FFXIclopedia（CC BY-SA 3.0）の各召喚獣のページの How to Obtain。[一覧のキー, 英語名（行の番号に使う）, 日本語名]
const T = (k, en, ja, who, at, fame) => [`${at}で受ける。「${ja}・改」は、召喚士だけが受けられ、町の名声は2からでよい。「${ja}」は名声${fame}から。どちらも、${who}に勝つと契約できる。`, [[k, `Trial by ${en}`, ja], [k, `Trial-Size Trial by ${en}`, ja + '・改']]];
const Q = {
  296: ['「カーバンクルの紅玉」を手に入れて進める、召喚士になるためのクエスト。クリアすると、ジョブと一緒に覚える。', [['windurst', 'I Can Hear a Rainbow', '7色の光を！']]],
  297: ['先に6体の神獣（イフリート・タイタン・リヴァイアサン・ガルーダ・シヴァ・ラムウ）の「ささやき」を集め、満月の泉でフェンリルに勝つ。報酬で契約を選べる。', [['windurst', 'The Moonlit Path', '月の導き']]],
  298: T('outlands', 'Fire', '火の試練', 'イフリート', 'カザム', 6), 299: T('bastok', 'Earth', '土の試練', 'タイタン', 'バストゥーク港', 6), 300: T('outlands', 'Water', '水の試練', 'リヴァイアサン', 'ノーグ', 4), 301: T('outlands', 'Wind', '風の試練', 'ガルーダ', 'ラバオ', 5), 302: T('sandoria', 'Ice', '氷の試練', 'シヴァ', '北サンドリア', 6), 303: T('other', 'Lightning', '雷の試練', 'ラムウ', 'マウラ', 6),
  304: ['プロマシアの呪縛の「神を名乗りて」を終えて、ウィンダスの名声が3以上になると受けられる。ディアボロスに勝つと、報酬で契約を選べる。', [['windurst', 'Waking Dreams', '笑み曲ぐ夢魔と']]],
  305: ['次の順に進めるクエストで、オーディンに勝つ。報酬で契約を選べる。', [['whitegate', 'The Rider Cometh', '冥途の紋'], ['whitegate', 'Unwavering Resolve', '冥路の磁針'], ['whitegate', 'A Stygian Pact', '修羅の道']]],
  306: ['アレキサンダーに勝つと、報酬で契約を選べる。2つ目は、1つ目をクリアした後にくり返せる方。', [['whitegate', 'Waking the Colossus', 'アトルガンの守護者'], ['whitegate', 'Divine Interference', '白き神']]],
  307: ['報酬で契約を選べる。2つ目は、1つ目をクリアした後にくり返せる方。', [['crystal', 'Champion of the Dawn', '★暁よりの使者、再び'], ['crystal', 'The Dawn Also Rises', '暁に燃ゆる拳']]],
  355: ['クエストを進めると覚える。', [['adoulin', 'The Silent Forest', '静かなる森']]], 847: ['クエストを進めると覚える。', [['crystal', 'A Forbidden Reunion', '禁断の再会']]],
};
export function smnAcq(id, { esc, BASE, ilink, acqShort }) {
  if (id >= 288 && id <= 295) { const it = 4608 + id, w = acqShort ? acqShort(it, false).replace(/^<small class="acq1"><b>入手<\/b>|<\/small>$/g, '') : ''; return `<h2 id="learn">覚え方</h2><ul class="acq"><li>${ilink(it)} を使う${w ? `（入手：${w}）` : ''}</li></ul>`; }
  const q = Q[id]; if (!q) return '';
  return `<h2 id="learn">覚え方（契約のしかた）</h2><p>${esc(q[0])}</p><ul class="acq">${q[1].map(([k, en, ja]) => `<li>クエスト <b><a href="${BASE}quest/${k}.html#r-${encodeURIComponent(k + ':' + en)}">${esc(ja)}</a></b></li>`).join('')}</ul><p class="note">外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）から。受ける場所・条件・進め方は、クエストの一覧にあります。</p>`;
}
// 召喚魔法の一覧（magic/summon.html）の下に出す「召喚獣の契約のしかた」の表
export function smnTable({ esc, BASE, name, ilink }) {
  const q = ([k, en, ja]) => `<a href="${BASE}quest/${k}.html#r-${encodeURIComponent(k + ':' + en)}">${esc(ja)}</a>`;
  return `<h2 id="pact" data-a="召喚獣の契約・召喚獣の取り方・召喚獣の覚え方・召喚獣の入手・召喚魔法の覚え方・試練改・カーバンクルの契約・イフリートの契約・タイタンの契約・リヴァイアサンの契約・ガルーダの契約・シヴァの契約・ラムウの契約・フェンリルの契約・ディアボロスの契約・オーディンの契約・アレキサンダーの契約・ケットシーの契約・セイレーンの契約・アトモスの契約">召喚獣の契約のしかた</h2><p>カーバンクルは、召喚士になるクエストで一緒に覚えます。次は、火・土・水・風・氷・雷の6体の「試練・改」が、早くから受けられます（要るレベルは、FF11用語辞典では15、外のウィキでは20）。</p><div class="tbl simple2"><div class="r h"><div class="c-n">召喚獣</div><div class="c-fx">クエストと、契約のしかた</div></div>${Object.entries(Q).map(([id, [t, l]]) => `<div class="r"><div class="c-n"><a href="${BASE}spell/${id}.html">${esc(name(+id).replace(/召喚$/, ''))}</a></div><div class="c-fx"><b>${l.map(q).join('・')}</b><br>${esc(t)}</div></div>`).join('')}<div class="r"><div class="c-n">精霊8種</div><div class="c-fx">${Array.from({ length: 8 }, (_, i) => ilink(4896 + i)).join('・')}<br>契約書を使うと覚えます。入手先は、それぞれの品のページにあります。</div></div></div><p class="note">外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）から。</p>`;
}
