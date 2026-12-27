// 花鳥風月（ゼニNM）の進め方 → znm.html（2026-12-25・Addness fc1958b6）
// 名前・系統・割符・塩＝FF11用語辞典「花鳥風月」1155・「割符」15442。トリガー・証明の品・割符の対応は有志の公開データ（LSB scripts/globals/znm_data.lua）と31体とも一致
// 場所・レベル・戦利品はビルドの時に data/mobs.json と src/wiki_nms.json から
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
// [段階, 日本語名, 英語名, トリガー, 渡す戦利品, もらえる割符]
export const LINES = [
  ['マムージャ蕃国の系統', '偃月の塩', 'ワジャーム樹林', [[1, 'ヴルパングエ', 'Vulpangue', '地獄蝶々', 'ヴルパングエの翅', '蒸栗の割符'], [1, 'チャムロッシュ', 'Chamrosh', '花蜜', 'チャムロッシュの嘴', '蒸栗の割符'], [1, 'チーズマニアのギギルン', 'Cheese Hoarder Gigiroon', 'ラットチーズ', 'ギギルンのケープ', '蒸栗の割符'],
    [2, 'イリズイマ', 'Iriz Ima', 'セニョリータパママ', 'イリズイマの毛皮', '萌葱の割符'], [2, '怒根のアムーシャ', 'Lividroot Amooshah', '膏血', 'アムーシャのつる', '萌葱の割符'], [2, 'イリリサマリリ', 'Iriri Samariri', 'サマリリの遺髪', 'イリリハット', '萌葱の割符'],
    [3, 'アームドギア', 'Armed Gears', 'フェライト', 'アームドギアの破片', '薄墨の割符'], [3, '芳香のゴトージャ', 'Gotoh Zha the Redolent', 'シープボトフライ', 'ゴトージャの襟巻', '烏羽の割符'], [3, 'ディー', 'Dea', 'オルジリアカクタス', 'ディーの角', '小豆の割符'],
    [4, 'ティンニン', 'Tinnin', '猿酒', 'ティンニンの牙', '竜胆の割符']]],
  ['ハルブーン傭兵団領の系統', '銀海の塩', 'ゼオルム火山', [[1, 'ブラスボーラー', 'Brass Borer', '陰葉', 'ブラスボーラーの繭', '臙脂の割符'], [1, 'クラレット', 'Claret', 'ペクチン', 'ミニクラレット', '臙脂の割符'], [1, 'オブ', 'Ob', '減摩油', 'オブの手', '臙脂の割符'],
    [2, 'アナンタボガ', 'Anantaboga', '野牛の鮮肉', 'アナンタボガの心臓', '東雲の割符'], [2, 'リアクトン', 'Reacton', '骸炭', 'リアクトンの灰', '東雲の割符'], [2, 'デクストロース', 'Dextrose', '粗目糖', 'デクストロースの肉', '東雲の割符'],
    [3, 'ノスフェラトゥ', 'Nosferatu', '紅血', 'ノスフェラトゥの爪', '滅紫の割符'], [3, '金敷のブーボーロー', 'Khromasoul Bhurborlor', 'ビネガーパイ', 'ブーボーローの腕甲', '黄金の割符'], [3, 'アカモート', 'Achamoth', '石蜜', 'アカモートの触角', '柿渋の割符'],
    [4, 'サーラメーヤ', 'Sarameya', '野牛の屍肉', 'サーラメーヤの皮', '瑠璃の割符']]],
  ['アラパゴ諸島の系統', '暗碧の塩', 'カダーバの浮沼', [[1, 'ヴェリオニス', 'Velionis', '金歯', 'ヴェリオニスの骨', '木賊の割符'], [1, 'リルアプカル', "Lil' Apkallu", '油魚', 'リルアプカルの卵', '木賊の割符'], [1, 'チガー', 'Chigre', '腥血', 'チガー', '木賊の割符'],
    [2, 'ウルガル', 'Wulgaru', 'オパルス', 'ウルガルの頭', '山吹の割符'], [2, '法悦のザリクル', 'Zareehkl the Jubilant', 'メロー11号の抜け殻', 'ザリクルの首飾り', '山吹の割符'], [2, 'ヴェルデレト', 'Verdelet', 'ミントドロップ', 'ヴェルデレトの翼', '山吹の割符'],
    [3, '惨痛のマジュラエフ', 'Mahjlaef the Paintorn', '破魔の書', 'マジュラエフの杖', '朽葉の割符'], [3, 'ラミアEX', 'Experimental Lamia', 'ミルラ', 'ラミアEXの腕輪', '黒橡の割符'], [3, 'ヌン', 'Nuhn', 'ローズスカンピ', 'ヌンのランプ', '胡桃の割符'],
    [4, 'ティガー', 'Tyger', '野牛の燔肉', 'ティガーの尾', '紫苑の割符']]],
];
export const LAST = [5, 'パンデモニウム', 'Pandemonium Warden', '万魔殿の鍵', '', ''];
const nk = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export function writeZnm({ SITE, DATA, ROOT, items, hasPage, mobsData, mobName, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const rel = 'znm.html', miss = [], Z = readLua(path.join(DATA, 'zones.lua')), KI = [...readLua(path.join(DATA, 'key_items.lua')).values()], mapZ = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1]));
  const ids = new Map(); for (const [id, it] of items) if (it.ja && hasPage(id) && !ids.has(it.ja)) ids.set(it.ja, id);
  const item = n => { const id = ids.get(n); if (id == null) { miss.push(n); return esc(n); } return `<a href="${BASE}item/${id}.html">${esc(n)}</a>`; };
  const kiPage = {}; for (const f of fs.readdirSync(path.join(SITE, 'ki'))) for (const m of fs.readFileSync(path.join(SITE, 'ki', f), 'utf8').matchAll(/data-id="(\d+)"/g)) kiPage[m[1]] = f;
  const ki = n => { const k = KI.find(k => k.ja === n); if (!k) { miss.push(n); return esc(n); } return kiPage[k.id] ? `<a href="${BASE}ki/${kiPage[k.id]}#r-${k.id}">${esc(n)}</a>` : esc(n); };
  const zoneOf = new Map(), info = new Map(); for (const [k, v] of Object.entries(mobsData.nmInfo || {})) { const [z, n] = k.split('|'); if (!zoneOf.has(nk(n))) { zoneOf.set(nk(n), +z); info.set(nk(n), v); } }
  const wn = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'wiki_nms.json'), 'utf8')), wAll = wn.nms || wn; for (const [n, v] of Object.entries(wAll)) if (v && v.z && !zoneOf.has(nk(n))) { const z = [...Z.values()].find(z => v.z.some(x => nk(x) === nk(z.en))); if (z) zoneOf.set(nk(n), z.id); }
  const drop = new Map(); for (const [id, l] of Object.entries(mobsData.drops || {})) for (const v of l) { const k = nk(mobName(v[0])); if (!drop.has(k)) drop.set(k, new Set()); drop.get(k).add(+id); }
  const zl = z => { const n = (Z.get(z) || {}).ja || ''; return n ? (mapZ.has(z) ? `<a href="${BASE}maps/${z}.html">${esc(n)}</a>` : esc(n)) : ''; };
  const zn = n => { const z = [...Z.values()].find(z => z.ja === n); if (!z) { miss.push(n); return esc(n); } return zl(z.id); };
  const line = (k, v) => (v ? `<div><small>${k}</small> ${v}</div>` : ''), STEP = ['', '第一段階', '第二段階', '第三段階', '第四段階', '第五段階'];
  const row = r => { const k = nk(r[2]), v = info.get(k), eq = [...(drop.get(k) || [])].filter(id => { const it = items.get(id); return it && (it.category === 'Weapon' || it.category === 'Armor') && hasPage(id); }); if (!zoneOf.has(k)) miss.push('場所 ' + r[2]);
    return `<div class="r"><div class="c-n"><b>${esc(r[1])}</b><small>${esc(r[2])}</small></div><div class="c-fx">${line('段階', STEP[r[0]])}${line('トリガー', item(r[3]))}${line('場所', zl(zoneOf.get(k)))}${v && v.lv && v.lv[1] ? line('レベル', v.lv[0] === v.lv[1] ? v.lv[0] : `${v.lv[0]}〜${v.lv[1]}`) : ''}${r[4] ? line('渡す品', `${item(r[4])} → ${ki(r[5])}`) : ''}${line('装備', eq.map(id => item(items.get(id).ja)).join('・'))}</div></div>`; };
  const need = (l, s) => [...new Set(l.filter(r => r[0] === s).map(r => r[5]))].map(ki);
  const flow = LINES.map(([ja, salt, z, l]) => `<div class="r"><div class="c-n"><b>${esc(ja)}</b></div><div class="c-fx"><div><small>第一段階のどれか1体</small> → ${need(l, 1).join('・')}</div><div><small>第二段階のどれか1体</small> → ${need(l, 2).join('・')}</div><div><small>第三段階の3体とも</small> → ${need(l, 3).join('・')}</div><div><small>第四段階</small> ${esc(l[9][1])} → ${ki(l[9][5])}</div></div></div>`).join('');
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, N = LINES.reduce((s, x) => s + x[3].length, 1);
  const html = head(`花鳥風月（ゼニNM）の進め方｜割符・トリガー・NM${N}体の一覧｜${SITE_SHORT}`, `FF11の花鳥風月（ゼニNM・ZNM）の進め方。第一段階からパンデモニウムまで、どのトリガーでどのNMを呼び出し、何を渡すとどの割符がもらえるかを系統ごとに。場所、レベル、戦利品の装備も。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › 花鳥風月の進め方</p><h1>花鳥風月（ゼニNM）の進め方 <span class="cnt">NM${N}体</span></h1>
<p class="lead">ゼニでトリガーをもらい、NMを倒して「割符」を集め、次の段階のNMへ進みます。3つの系統を最後まで進めると、パンデモニウムに挑めます。</p>
<nav class="bands secnav"><a href="#flow">流れ</a><a href="#zeni">ゼニ</a>${LINES.map((x, i) => `<a href="#l${i}">${esc(x[0].replace(/の系統$/, ''))}<span>${x[3].length}</span></a>`).join('')}<a href="#l3">最後</a></nav>
<h2 id="flow" data-a="割符の一覧・割符の集め方・ゼニNMの順番・ZNMの流れ">割符の流れ</h2>
<p>系統ごとに、下の順で進みます。割符は、次のトリガーをもらうと無くなります。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">系統</div><div class="c-fx">倒す相手 → もらえる割符</div></div>${flow}<div class="r"><div class="c-n"><b>最後</b></div><div class="c-fx">${LINES.map(x => ki(x[3][9][5])).join('・')} の3枚 → ${item(LAST[3])} → ${esc(LAST[1])}</div></div></div>
<h2 id="zeni" data-a="ゼニの貯め方・封獣板・獣写器・サンラク・リョウ・浮島への渡り方">ゼニと決まり</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">知りたい事</div><div class="c-fx">答え</div></div>
<div class="r"><div class="c-n">始め方</div><div class="c-fx">${zn('アトルガン白門')}（E-8）の Sanraku と Ryo に話します。</div></div>
<div class="r"><div class="c-n">ゼニの貯め方</div><div class="c-fx">${item('獣写器')}を遠隔武器、${item('獣影板')}を矢弾の所に着けてモンスターを写し、できた「封獣板」を Sanraku に渡します。どちらも${zn('コロセウム')}の Zandjarl が、ジェトン2個で交換してくれます（獣影板は12枚で2個）。獣写器は12回で使い切りなので、無くなったらもらい直します。ジェトンも Zandjarl が、アトルガン青銅貨1枚を1個、白銀貨1枚を10個に替えてくれます。ほかの人が戦っている相手を写すと、ほとんどゼニになりません。Sanraku の話が先へ進まない時は、封獣板を1枚渡します。渡せるのはヴァナ・ディールの1日に10枚までです（${ki('星唄の煌めき【三奏】')}があると制限なし）。</div></div>
<div class="r"><div class="c-n">トリガーの値段</div><div class="c-fx">第一段階は1,000、第二段階は2,000と、段階×1,000ゼニが基本です。ほかの人が交換するたびに上がり、時間がたつと下がります。</div></div>
<div class="r"><div class="c-n">第四段階の場所</div><div class="c-fx">浮島に出ます。${LINES.map(x => `${zn(x[2])}（${({ ワジャーム樹林: 'H-13', ゼオルム火山: 'I-10', カダーバの浮沼: 'I-6' })[x[2]] || ''}）の Engraved Tablet は${ki(x[1])}`).join('、')}で渡れます。塩は1つ500ゼニ（${ki('星唄の煌めき【三奏】')}があると50）で、行く人の全員が要ります。先に Ryo から浮島の話を聞いておかないと、Sanraku の所に塩の項目が出ません。</div></div>
<div class="r"><div class="c-n">もう一度戦う時</div><div class="c-fx">トリガーを渡す「???」は、NMを倒した1分後にまた出ます。</div></div></div>
<h2 id="list">NMの一覧</h2>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="znl" placeholder="NM・トリガー・場所・装備で絞る（例：猿酒・ゼオルム火山）"></div>
<div class="tbl simple2" id="znl"><div class="r h"><div class="c-n">NM</div><div class="c-fx">トリガー・場所・もらえる物</div></div>${LINES.map((x, i) => `<div class="band" id="l${i}" data-band="${esc(x[0])}">${esc(x[0])} <span>${x[3].length}件</span></div>${x[3].map(row).join('')}`).join('')}<div class="band" id="l3" data-band="最後">最後 <span>1件</span></div>${row(LAST)}</div>
<p class="same">${a('gear/znm.html', '花鳥風月の装備を性能で見比べる')}${a('rema.html#mythic', 'ミシックウェポンの一覧')}${a('currency.html', '通貨とポイント')}${a('contents.html#zeni', 'バトルコンテンツの入口')}</p>
<p class="note">名前・割符・決まりは「FF11用語辞典」の花鳥風月と割符の記事、場所・レベル・装備は有志が公開しているゲームのデータ（GPL-3.0）と外のウィキ（FFXIclopedia・CC BY-SA 3.0）が元です。トリガー・渡す品・割符の対応は、2つの元で全部一致しました。装備の出やすさは載せていません。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (miss.length) console.log('花鳥風月：見つからない名前', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: N, tile: tile(`${BASE}${rel}`, '花鳥風月（ゼニNM）の進め方', N, '花', 'ex') };
}
