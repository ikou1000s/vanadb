// 宝箱（Treasure Chest・Treasure Coffer）とカギ → chest.html と、地図のページの「このエリアの宝箱」（2026-12-25・Addness fc1958b6）
// 元：data/treasure.json（src/fetch_treasure.mjs）・落とす敵は data/mobs.json・店の値段は mergedShops。
// 開け方の決まりと、どの箱でどのジョブのAFの箱開けをするかは FF11用語辞典の Treasure Chest 938・Treasure Coffer 939・カギ 3804・シーフツール 3806（想定レベルと主な中身は元データと一致。公式では確かめていない）
import { AREA } from './mapimg.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { mergedShops } from './wikiacq.mjs';
const GEM = id => id >= 784 && id <= 815; // 宝石。どの箱にも入るので後ろに並べる
const JA = { CHEST: '木箱', COFFER: '宝箱' }, EN = { CHEST: 'Treasure Chest', COFFER: 'Treasure Coffer' };
// エリア番号 → [AFが入っているジョブ, 「古びた小手」（AFの両手を作る元）のジョブ]。どれも Treasure Coffer
const AF = { 150: ['黒・暗・狩', 'シ'], 147: ['モ・ナ・獣', '白'], 151: ['シ・赤・暗・吟', ''], 195: ['黒', '戦・赤・ナ・暗'], 197: ['戦・白・吟・狩', 'モ・獣'], 200: ['赤・モ・白・ナ・獣', '黒・狩'], 161: ['戦・シ', '吟'], 176: ['忍', '召'], 159: ['侍・召', ''], 208: ['侍・竜', ''], 205: ['竜', '忍'], 174: ['', '侍'], 169: ['召', ''], 153: ['忍', '竜'] };
export function loadChest(DATA) { const f = path.join(DATA, 'treasure.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).list || [] : []; }
const mobsOf = (x, mobsData, mobName) => { const all = (mobsData.drops || {})[x.key] || [], here = [...new Set(all.filter(v => v[1] === x.z).map(v => mobName(v[0])))].sort(); return { here, else: [...new Set(all.map(v => v[1]).filter(z => z !== x.z))] }; };
const lootOf = (x, ilink) => { const l = [...x.loot].sort((a, b) => GEM(a) - GEM(b)); return l.map(ilink).filter(Boolean); };
const afText = z => { const a = AF[z]; return a ? [a[0] && `AF（${a[0]}）`, a[1] && `古びた小手（${a[1]}）`].filter(Boolean).join('・') : ''; };

// カギのページの「使い道」：どのエリアのどの箱を開けるか（2026-12-25）
let _kl = null; export function keyUse(id, { DATA, items, mapZs, zoneJa, esc, BASE }) {
  const l = (_kl ||= loadChest(DATA)).filter(x => x.key === id); if (!l.length) return '';
  const ja = i => { const it = items.get(i); return it && it.ja && it.ja !== '.' ? `<a href="${BASE}item/${i}.html">${esc(it.ja)}</a>` : ''; };
  return `<h2 id="use">使い道</h2><ul class="acq">${l.map(x => `<li><b>${mapZs.has(x.z) ? `<a href="${BASE}maps/${x.z}.html#chest">${esc(zoneJa(x.z))}</a>` : esc(zoneJa(x.z))}</b> の ${EN[x.t]}（${JA[x.t]}）を開ける <span class="nl">（想定レベル${x.lv}）</span><br>中身：${lootOf(x, ja).join('・')}・ギル${x.t === 'COFFER' && AF[x.z] ? `<br>${esc(afText(x.z))}の箱開けにも使う` : ''}</li>`).join('')}</ul><p class="note">開け方とほかのエリアの箱は <a href="${BASE}chest.html">宝箱とカギの一覧</a> に。</p>`;
}

// 地図のページの節
export function chestOfZone(list, z, { esc, BASE, ilink, kiJa, mobsData, mobName }) {
  const l = list.filter(x => x.z === z); if (!l.length) return '';
  return `<h3 id="chest">このエリアの宝箱 <span class="cnt">${l.length}種類</span></h3>${l.map(x => { const m = mobsOf(x, mobsData, mobName), af = x.t === 'COFFER' ? afText(z) : '';
    return `<h4>${EN[x.t]}<small>（${JA[x.t]}）</small></h4><p>カギ：${ilink(x.key) || ''}${m.here.length ? `<br>カギを落とす敵：${m.here.map(esc).join('・')}` : ''}${x.map ? `<br>地図：${esc(kiJa(x.map))}` : ''}${af ? `<br>${esc(af)}` : ''}</p><ul class="chips">${lootOf(x, ilink).map(i => `<li>${i}</li>`).join('')}<li><span>ギル</span></li></ul>`; }).join('')}<p class="note">開け方とほかのエリアの箱は <a href="${BASE}chest.html">宝箱とカギの一覧</a> に。</p>`;
}

// 敵を倒した時に出る Treasure Casket のエリア（公式のゲームマニュアル 060100 の一覧。用語辞典 16611 と一致・2027-01-01）：[屋外, ダンジョン]
// 後ろの番号＝そのエリアの箱だけから出る装備（用語辞典 16611 の一覧64品。品名は items.lua と全部合い、FFXIclopedia の入手方法ともエリアが全部合った・2027-01-01）
const CASKET = [{ '西ロンフォール': [15834], '東ロンフォール': [19157], 'ラテーヌ高原': [15835], 'バルクルム砂丘': [16367], 'ジャグナー森林': [15927], 'バタリア丘陵': [18451], '北グスタベルグ': [11312], '南グスタベルグ': [15926], 'コンシュタット高地': [19223], 'パシュハウ沼': [19222], 'ロランベリー耕地': [11401], 'ボスディン氷河': [16280], 'ザルカバード': [15042], '西サルタバルタ': [19221], '東サルタバルタ': [16279], 'タロンギ大峡谷': [16007], 'ブブリム半島': [18599], 'メリファト山地': [18503], 'ソロムグ原野': [16368], 'クフィム島': [18762], 'ベヒーモスの縄張り': [11402], '聖地ジ・タ': [18075], 'ロ・メーヴ': [11486], 'ユタンガ大森林': [17760], 'ヨアトル大森林': [18953], '東アルテパ砂漠': [16251], '西アルテパ砂漠': [19114], 'テリガン岬': [17965], '慟哭の谷': [18867], 'ル・オンの庭': [16284] }, { 'ラングモント峠': [11575], 'ボストーニュ監獄': [11920], 'トライマライ水路': [11576], 'ツェールン鉱山': [11677], '龍王ランペールの墓': [10924], 'ダングルフの涸れ谷': [11769], '内ホルトト遺跡': [18624], 'オルデール鍾乳洞': [11767], '外ホルトト遺跡': [10925], 'エルディーム古墳': [18812], 'グスゲン鉱山': [10926], 'クロウラーの巣': [11823], 'シャクラミの地下迷宮': [11768], 'ガルレージュ要塞': [18784], 'フェ・イン': [16202], 'ボヤーダ樹': [11038,10948], 'コロロカの洞門': [11039], 'クフタルの洞門': [18816], 'ヴェ・ルガノン宮殿': [10954], 'ル・アビタウ神殿': [11040,10951], 'イフリートの釜': [10949], 'グスタフの洞門': [11041,10955], 'オンゾゾの迷路': [18817], 'デルクフの塔下層': [11043], 'デルクフの塔中層': [11042], 'デルクフの塔上層': [19779], 'ウガレピ寺院': [10953], '怨念洞': [10991,10950], '海蛇の岩窟': [19780], '流砂洞': [10952] }].map(o => Object.entries(o));
export function writeChest({ SITE, DATA, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, mobsData, mobName, tile, ROOT, VER }) {
  const list = loadChest(DATA); if (list.length < 30) return { urls: [], tile: '', count: 0 };
  const Z = readLua(path.join(DATA, 'zones.lua')), KI = readLua(path.join(DATA, 'key_items.lua')), mapZ = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1]));
  const ilink = id => { const it = items.get(id); return it && it.ja && it.ja !== '.' ? (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja)) : ''; };
  const zja = z => (Z.get(z) || {}).ja || '', zlink = z => (mapZ.has(z) ? `<a href="${BASE}maps/${z}.html">${esc(zja(z))}</a>` : `<b>${esc(zja(z))}</b>`), kja = id => (KI.get(id) || {}).ja || '';
  const price = new Map(); for (const s of mergedShops(DATA, items).shops) if (/Curio Vendor/i.test(s.npc)) for (const [id, p] of s.items) if (p && !price.has(id)) price.set(id, p);
  // 店で買うのに要るだいじなもの（星唄の煌めき【◯奏】）。src/curio_need.json（用語辞典と FFXIclopedia の Curio Vendor Moogle の表で一致した品だけ・2026-12-27）。品のページの色（{{Curio Vendor Moogle|値段|色}}）は古いので使わない
  const NEED = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'curio_need.json'), 'utf8'));
  const needOf = id => (NEED[id] ? `星唄の煌めき【${NEED[id]}奏】` : '');
  const n = x => x.toLocaleString('en-US'), row = (l, b) => `<div class="r"><div class="c-n">${l}</div><div class="c-fx">${b}</div></div>`;
  const tbl = (a, b, rows, id = '') => `<div class="tbl simple2"${id ? ` id="${id}"` : ''}><div class="r h"><div class="c-n">${a}</div><div class="c-fx">${b}</div></div>${rows.join('')}</div>`;
  const line = (k, v) => (v ? `<div><small>${k}</small> ${v}</div>` : '');
  const sec = t => list.filter(x => x.t === t).sort((a, b) => a.lv - b.lv || zja(a.z).localeCompare(zja(b.z), 'ja')).map(x => { const m = mobsOf(x, mobsData, mobName);
    return row(`${zlink(x.z)}<small>想定レベル${x.lv}</small>`, line('カギ', ilink(x.key) + (price.has(x.key) ? `<small>（店で${n(price.get(x.key))}ギル${needOf(x.key) ? `・要る物：${esc(needOf(x.key))}` : ''}）</small>` : '')) + line('落とす敵', m.here.map(esc).join('・') || `<span class="nl">このエリアでは未確認</span>`)
      + line('中身', lootOf(x, ilink).join('・') + '・ギル') + line('地図', x.map ? `<b>${esc(kja(x.map))}</b>` : '') + line('AF', t === 'COFFER' && AF[x.z] ? esc(afText(x.z)) : '')); });
  const maps = [...new Set(list.filter(x => x.map).map(x => x.map))].map(k => { const xs = list.filter(x => x.map === k); return row(`<b>${esc(kja(k))}</b>`, `${zlink(xs[0].z)}　${xs.map(x => ilink(x.key)).join('　または　')}`); });
  const loot = new Map(); for (const x of list) for (const id of x.loot) if (!GEM(id)) { if (!loot.has(id)) loot.set(id, []); loot.get(id).push(x); }
  const gear = [...loot].filter(([id]) => ilink(id)).sort((a, b) => a[1][0].lv - b[1][0].lv).map(([id, xs]) => row(ilink(id), [...new Set(xs.map(x => `${zlink(x.z)}<small>（${JA[x.t]}）</small>`))].join('・')));
  const cnt = t => list.filter(x => x.t === t).length, rel = 'chest.html', a = (h, t) => `<a href="${BASE}${h}">${t}</a>`;
  const czone = z => { const h = [...Z].find(([, v]) => v.ja === z); if (!h) throw new Error('Treasure Casket のエリア名が見つからない ' + z); return zlink(h[0]); };
  const crows = l => l.map(([z, ids]) => row(czone(z), ids.map(id => { const s = ilink(id); if (!s) throw new Error('Treasure Casket の品が見つからない ' + id); return s; }).join('・')));
  const html = head(`宝箱とカギの一覧｜箱のカギを落とす敵・中身・地図・AFの箱｜${SITE_SHORT}`, `FF11のダンジョンの宝箱（Treasure Chest・Treasure Coffer）をエリアごとに一覧に。使うカギ、カギを落とす敵、店での値段、中身、手に入る地図、AFの箱開けの場所と、シーフツールでの開け方。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › 宝箱とカギの一覧</p><h1>宝箱とカギの一覧</h1>
<p class="lead">ダンジョンにある宝箱を、エリアごとに並べました。どのカギで開くか、カギはどの敵が落とすか、何が入っているかが分かります。</p>
<nav class="bands secnav"><a href="#chest">木箱（Chest）<span>${cnt('CHEST')}</span></a><a href="#coffer">宝箱（Coffer）<span>${cnt('COFFER')}</span></a><a href="#map">地図<span>${maps.length}</span></a><a href="#gear">装備・巻物<span>${gear.length}</span></a><a href="#open">開け方</a><a href="#casket">敵を倒すと出る箱（Casket）</a></nav>
<h2 id="open" data-a="箱開け・宝箱の開け方・鍵開け・シーフツール・ミミック・幻の宝箱">開け方</h2>
${tbl('知りたい事', '答え', [
    row('カギの種類', '「〜の<b>箱</b>のカギ」は Treasure Chest（木箱）、「〜の<b>宝</b>のカギ」は Treasure Coffer 用です。カギはエリアごとに違い、使うと無くなります。'),
    row('カギの手に入れ方', `そのエリアの敵が落とします。${price.size ? `三国の港にいる Curio Vendor Moogle からも買えます。値段と、買うのに要るだいじなもの（星唄ミッションで手に入る「星唄の煌めき」）は、下の表のカギの横に書いています。` : ''}`),
    row('箱の場所', '決まったいくつかの場所のどれかに出ます。誰かが開けると、しばらくして別の場所に出直します。'),
    row('開けられない時', '衰弱中とインビジ中は開けられません。カギを使うと、スニークとデオードは切れます。'),
    row('幻の宝箱', '誰かがギルやアイテムを取ってからしばらくの間は、箱が幻になって消えます（カギは減りません）。地図・だいじなもの・AFが目当ての時は、幻になりません。'),
    row('ソ・ジヤの偽物', 'ボスディン氷河（G-9）から入る塔の中には、木箱にそっくりのモンスターがいます。名前も同じ Treasure Chest で、調べても見分けがつかず、カギを使うと襲ってきます。本物は必ず偽物と並んでいるので、1つだけの箱はほぼ偽物です。'),
    row('シーフの場合', `メインジョブがシーフなら、カギの代わりに${[1022, 1023, 1115].map(ilink).join('・')}で開けられます。失敗すると衰弱になることがあり、Treasure Coffer ではミミックが出ることもあります。表の「想定レベル」よりシーフのレベルが低いと、失敗しやすくなります。`),
    row('ギルの分け方', '同じエリアにいるパーティで分けます。フェイスも人数に数えるので、1人の時は呼んでから開けた方が多くもらえます。')])}
<h2 id="casket" data-a="トレジャーキャスケット・Treasure Casket・キャスケット・青い箱・茶色い箱・青箱・茶箱・敵を倒すと出る箱・謎の木箱・箱の数字・2桁の数字">敵を倒すと出る箱（Treasure Casket）</h2>
<p>決まったエリアで敵を倒すと、たまに出る箱です。上のカギで開ける箱とは別の物で、このページの一覧にも入っていません。</p>
<div class="tw"><table class="grid wrap"><tr><th>色</th><th>カギ</th><th>中身</th></tr><tr><th>青</th><td>かかっていない</td><td>${a('basics.html#temp', 'テンポラリアイテム')}（そのエリアだけで使える薬など）</td></tr><tr><th>茶</th><td>2桁の数字を当てると開く</td><td>装備・薬・素材など。エリアごとに違う</td></tr></table></div>
<ul><li>出てから3分で消えます。カギを開けても、延びません。</li>
<li>ほかの人が出した箱は、開けられません。箱が出た後でパーティに入った人も、開けられません。</li>
<li>${a('contents.html#gov', 'グラウンド・オブ・ヴァラー')}の一時技能「トレジャーキャスケット発見率アップ」で、出やすくなります。</li></ul>
<h3 id="casket-open">茶色い箱の数字の当て方</h3>
<p>答えは、10から99のどれかです。入れられる回数は、箱ごとに4回から6回です。</p>
<ul><li>数字を入れて外れると、答えがそれより大きいか小さいかが分かります。残った範囲の真ん中を入れていくと、早く絞れます。最初なら55あたりです。</li>
<li>数字を入れる代わりに、ヒントも聞けます。1回分を使います。「1桁目は偶数」「2桁目は7、8、9のどれか」「どちらかの桁は3」「41より大きく、64より小さい」のような物です。</li>
<li>1桁目は右の数字、2桁目は左の数字です。</li>
<li>ヒントの「41より大きい」は、41も答えに入ります。</li>
<li>メインジョブがシーフなら、${ilink(1022)}などの道具で、回数を減らさずに範囲のヒントを聞けます。何も分からない事もあります。</li></ul>
<h3 id="casket-zone">出るエリアと、そのエリアだけの装備</h3>
<p>茶色い箱からは、エリアごとに決まった装備も出ます。ほかのエリアの箱からは出ません。</p>
<p><b>屋外</b>（${CASKET[0].length}）</p>${tbl('エリア', 'そのエリアだけの装備', crows(CASKET[0]))}
<p><b>ダンジョン</b>（${CASKET[1].length}）</p>${tbl('エリア', 'そのエリアだけの装備', crows(CASKET[1]))}
<p class="note">エリアと2種類の箱の中身は、公式のゲームマニュアルが元です。エリアだけの装備は、用語辞典と <a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a> で一致した物です。数字の当て方・消える時間は、用語辞典が元で、別の有志のウィキや BG-Wiki とも照らしました。後から入った人が開けられない事と、1桁目が右の数字である事は、用語辞典だけが元です。ヒントの「64より小さい」に64が入るかと、強い敵ほど出やすいかは、資料が割れています。</p>
<h2 id="chest" data-a="トレジャーチェスト・Treasure Chest・木箱・箱のカギ・チェスト">Treasure Chest（木箱） <span class="cnt">${cnt('CHEST')}か所</span></h2>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="chl" placeholder="エリア・カギ・敵・中身で絞る（例：ダボイ）"></div>
${tbl('エリア', 'カギと中身', sec('CHEST'), 'chl')}
<h2 id="coffer" data-a="トレジャーカファー・トレジャーコッファー・Treasure Coffer・コッファー・宝のカギ・AFの箱開け・AF取り・古びた小手">Treasure Coffer（宝箱） <span class="cnt">${cnt('COFFER')}か所</span></h2>
<p class="note">「AF」は、そのジョブのアーティファクトのクエストで開ける箱です。クエストを受けた後、そのジョブで開けると手に入ります。「古びた小手」は、AFの両手を作るクエストの品です。こちらは、クエストを受けた時と別のジョブで開けても手に入ります。</p>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="cfl" placeholder="エリア・カギ・敵・中身で絞る（例：クロウラー・バラード）"></div>
${tbl('エリア', 'カギと中身', sec('COFFER'), 'cfl')}
<h2 id="map" data-a="宝箱から出る地図・魔法の地図の取り方">宝箱から出る地図 <span class="cnt">${maps.length}件</span></h2>
<p>まだ持っていない人が開けると、最初に地図が手に入ります。</p>
${tbl('地図', 'エリア　／　使うカギ', maps)}
<h2 id="gear" data-a="宝箱の装備・箱から出る装備">宝箱から出る装備・巻物など <span class="cnt">${gear.length}件</span></h2>
${tbl('アイテム', '出るエリア', gear)}
<p class="same">${a('ki/maps.html', '地図のだいじなもの')}${a('jobsets.html', 'AF・レリック・エンピリアン装束の一覧')}${a('steal.html', 'ぬすむで取れる物')}${a('level.html', 'レベルから敵とエリアを探す')}${a('maps/index.html', AREA)}</p>
<p class="note">カギ・中身・落とす敵は、有志が公開しているゲームのデータ（GPL-3.0）から作っています。敵の名前はゲームの中と同じ英語の表記です。開け方の決まりとAFのジョブは「FF11用語辞典」の Treasure Chest・Treasure Coffer・カギ・シーフツールを参考にしました。公式では確かめていません。出やすさは載せていません。礼拝堂の設計図など、クエストやミッションでだけ出る物は入れていません。アビセアやデュナミス、ソーティなどの箱は別の仕組みです。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: list.length, gear: gear.length, maps: maps.length, priced: price.size, tile: tile(`${BASE}${rel}`, '宝箱とカギの一覧（中身・落とす敵）', list.length, '箱', 'ex hot') };
}
