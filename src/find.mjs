// 名前で探す：全ページ上の検索窓と find.html の元になる索引（find.json）を作る
// build.mjs の最後で writeFind(ctx) を呼ぶ。出来上がった site/item・site/spell のページの見出しから読むので、ほかの作り方に依存しない
import { ROE_GONE } from './roegone.mjs';
import { mi, AREA } from './mapimg.mjs';
import { aliasYomi } from './yomi.mjs';
import fs from 'node:fs'; import { STAT_PAGES } from './statpages.mjs'; import { PET_PAGES } from './petstat.mjs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { nmSlug, readNmYomi } from './mapsPage.mjs';

export function writeFind(ctx) {
  const { SITE, ORIGIN, head, foot, SITE_SHORT, BASE, VER } = ctx;
  const kinds = [], kindIdx = new Map();
  const kindOf = k => { if (!kindIdx.has(k)) { kindIdx.set(k, kinds.length); kinds.push(k); } return kindIdx.get(k); };
  const rows = [];
  const pick = (t, re) => { const m = t.match(re); return m ? m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'") : ''; };
  // [t: 0=装備・アイテム（item/）, 1=魔法（spell/）, id, 日本語名, 英名, 分類の番号, Lv/IL の短い印]
  for (const [dir, t] of [['item', 0], ['spell', 1]]) {
    const d = path.join(SITE, dir);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!f.endsWith('.html')) continue;
      const html = fs.readFileSync(path.join(d, f), 'utf8');
      const i = html.indexOf('<section class="ihead">');
      const part = i >= 0 ? html.slice(i, i + 1500) : '';
      const ja = pick(part, /<h1>([^<]*)<\/h1>/);
      if (!ja) continue;
      const en = pick(part, /<\/h1><small>([^<]*)<\/small>/);
      const cat = pick(part, /class="bd cat"[^>]*>([^<]*)</) || (t ? '魔法' : 'アイテム');
      const il = pick(part, /<span class="bd il">(IL\d+)<\/span>/);
      const lv = pick(part, /<span class="bd">(Lv\d+)<\/span>/);
      rows.push([t, +f.slice(0, -5), ja, en, kindOf(cat), il || lv]);
    }
  }
  // 個別ページの無い物（だいじなもの・WS・アビリティ・クエスト・ミッション）は、一覧の行へ飛ぶ（#r-行のdata-id → find.js が光らせる）
  // [2, '一覧のURL#r-…', 日本語名, 英名, 分類の番号, 補足（ページの題）]
  const LISTS = [
    ['ki', 'だいじなもの', h => h.replace(/^だいじなもの：/, '')],
    ['ws', 'WS', () => ''],
    ['ability', 'アビリティ', () => ''],
    ['quest', 'クエスト', h => h.replace(/のクエスト$/, '')],
    ['mission', 'ミッション', h => h],
  ];
  const un = s => (s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const txt = s => un((s || '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')).replace(/[ \t\r\n]+/g, ' ').trim();
  // 一覧の行（<div class="r" …>）を読む。前は1本の正規表現で読んでいて、名前の後ろに「※（外のウィキから）」の印 <sup> が付いた行を
  // まるごと落としていた（アドゥリン・アビセアのクエストが192件中1件しか出ない等。2026-12-15 直した）。行ごとに切り出して欄を拾う形にした
  // 返す物：{ id（data-id。無い行は null）, ja（名前の欄の最初の b・a・code）, small（名前の欄の小さい字）, fx（2つ目の欄の字）, seg（行の後ろの文字）, band（その行の帯の名前） }
  const readRows = html => {
    const out = []; let band = '';
    const re = /<div class="band"[^>]*data-band="([^"]*)"|<div class="r"(?: data-id="([^"]*)")?[^>]*>/g;
    let m;
    while ((m = re.exec(html))) {
      if (m[1] != null) { band = un(m[1]); continue; }
      const seg = html.slice(m.index + m[0].length, m.index + m[0].length + 3000);
      const cn = (seg.match(/^(?:<div class="c-(?:no|lv)">[^<]*<\/div>)?<div class="c-n">([\s\S]*?)<\/div>/) || [])[1];
      if (cn == null) continue;
      const nm = cn.match(/<(b|a|code)\b[^>]*>([\s\S]*?)<\/\1>/);
      const ja = nm ? txt(nm[2]) : txt(cn.replace(/<(sup|small|span)\b[\s\S]*?<\/\1>/g, ''));
      const fx = ((seg.match(/<div class="c-fx[^"]*">([\s\S]*?)<\/div>/) || [])[1] || '').replace(/<small class="acq1"[^>]*>\s*<b>([^<]*)<\/b>/g, (m, t, i) => (i ? ' ／ ' : '') + t + '：'); // 英語の名前と「説明」などの見出しがくっついて「poster説明10周年…」と出ていた（2026-12-27）
      out.push({ id: m[2] == null ? null : un(m[2]), ja, small: txt((cn.match(/<small>([\s\S]*?)<\/small>/) || [])[1]), fx: txt(fx), seg, band });
    }
    return out;
  };
  const blank = s => !s || /^[＿_.．\s]*$/.test(s);
  // クエストの補足：依頼する人・受けるエリア・地域（「Sobane」「ジュノ港 クエスト」で出るように。2026-12-31）
  const questSub = (h1, seg) => { const row = seg.split(/<div class="r"/)[0], f = c => txt((row.match(new RegExp('<div class="c-' + c + '">([\\s\\S]*?)</div>')) || [])[1] || '').replace(/[※—]/g, '').replace(/ [A-Z]-\d+\b/g, '').trim(); return [...new Set([f('npc'), f('loc'), h1])].filter(Boolean).join('・'); };
  for (const [dir, kind, sub] of LISTS) {
    const d = path.join(SITE, dir);
    if (!fs.existsSync(d)) continue;
    const seen = new Set();
    for (const f of fs.readdirSync(d).sort()) {
      if (!f.endsWith('.html') || (f === 'index.html' && (dir === 'quest' || dir === 'mission')) || (dir === 'ws' && f !== 'index.html')) continue;
      const html = fs.readFileSync(path.join(d, f), 'utf8');
      const h1 = sub(un(pick(html, /<h1>([^<]*)/).trim()));
      for (const r of readRows(html)) {
        if (r.id == null || blank(r.ja)) continue;
        // 同じ名前のだいじなもの（トラバーサー石など）は1件に。クエスト・ミッションは場所ごとに別
        const key = kind + '|' + r.ja + (dir === 'ki' ? '' : '|' + f); if (seen.has(key)) continue; seen.add(key);
        rows.push([2, dir === 'ws' ? `ws/${r.id}.html` : `${dir}/${f}#r-${encodeURIComponent(r.id)}`, r.ja, r.small || (dir === 'ki' ? r.fx : ''), kindOf(kind), dir === 'quest' ? questSub(h1, r.seg) : h1]);
      }
    }
  }
  // NM（data/mobs.json の nms・roe）。名前は英語だけ。地図のあるエリアは地図ページの「このエリアのNM」の行へ、無いエリアはエリアの一覧へ
  // [2, URL, 名前, '', 分類の番号（NM／エミネンスのNM）, 補足（エリア名・「エミネンス」）]。補足の語でも当たるので「エミネンス」「ラテーヌ NM」で一覧にできる
  // 4つ目の欄はカタカナの読み（src/nm_yomi.json。「シムルグ」「ファヴニル」で出る。2026-12-17）
  { const mF = path.join(ctx.ROOT, 'data', 'mobs.json'), zF = path.join(ctx.ROOT, 'data', 'zones.lua');
    if (fs.existsSync(mF)) {
      const NY = readNmYomi(ctx.ROOT);
      const NM_ALT = { Genbu: '玄武', Seiryu: '青龍', Byakko: '白虎', Suzaku: '朱雀', 'Shadow Lord': '闇の王／闇王' }; // 漢字の呼び名でもNMが出るように（読みの後ろに「／」で足す。find.js の r.g。2026-12-31）
      const M = ctx.mobsData || JSON.parse(fs.readFileSync(mF, 'utf8')), Z = fs.existsSync(zF) ? readLua(zF) : new Map();
      const mn = ctx.mobName; // 名前の整え方は build.mjs の mobName と同じ物を使う（別々に持つと飛び先がずれる）
      const zja = z => { const x = Z.get(+z); return x && x.ja && x.ja !== 'unknown' ? x.ja : ''; };
      const roe = new Map(); for (const [no, n, zs, , , , uc] of M.roe || []) if (!ROE_GONE.has(n)) for (const z of zs) { const k = z + '|' + mn(n); roe.set(k, (roe.get(k) || '') + (uc ? 'u' : 'r')); }
      const all = new Map(); for (const [z, l] of Object.entries(M.nms || {})) for (const n of l) all.set(z + '|' + mn(n), [+z, mn(n)]);
      for (const [no, n, zs] of M.roe || []) for (const z of zs) if (!all.has(z + '|' + mn(n))) all.set(z + '|' + mn(n), [z, mn(n)]);
      for (const [k, [z, n]] of all) {
        const zj = zja(z); if (!zj) continue;
        const hasMap = fs.existsSync(path.join(SITE, 'maps', z + '.html'));
        const isRoe = roe.has(k), uc = isRoe && roe.get(k).includes('u');
        rows.push([2, hasMap ? `maps/${z}.html#r-${encodeURIComponent('nm-' + nmSlug(n))}` : 'zones.html', n, [NY[n], NM_ALT[n]].filter(Boolean).join('／'), kindOf(isRoe ? 'NM（エミネンス）' : 'NM'), zj + (isRoe ? '・エミネンス' : '') + (uc ? '・ユニティ' : '')]);
      }
    } }
  // オデシー「シェオル ジェール」のNM（data/odyssey_nms.json）。エリアの地図が無いので odyssey.html の「シェオル ジェールのNM」の行へ（12/10）
  { const oF = path.join(ctx.ROOT, 'data', 'odyssey_nms.json');
    if (fs.existsSync(oF)) { const kF = path.join(ctx.ROOT, 'data', 'key_items.lua'), K = fs.existsSync(kF) ? readLua(kF) : new Map();
      // 日本語名（だいじなもの「ンガイの記録」の「の記録」の前）でも英語でも当たるように
      for (const [n, ki] of JSON.parse(fs.readFileSync(oF, 'utf8')).nms) { const ja = ((K.get(ki) || {}).ja || '').replace(/の記録$/, ''); rows.push([2, `odyssey.html#r-${encodeURIComponent('nm-' + nmSlug(n))}`, ja || n, ja ? n : '', kindOf('NM'), 'シェオル ジェール（オデシー）']); } } }
  // エリアの地図のページ。「南サンドリア」「ジタ」とエリアの名前で打つと、NMの行しか出ず地図のページが出なかった（2026-12-07）
  // [2, maps/番号.html, エリアの名前, 英語の名前, 分類「地図」, '']
  { const zF = path.join(ctx.ROOT, 'data', 'zones.lua'), mD = path.join(SITE, 'maps');
    if (fs.existsSync(zF) && fs.existsSync(mD)) {
      const Z = readLua(zF);
      for (const f of fs.readdirSync(mD)) {
        const m = /^(\d+)\.html$/.exec(f); if (!m) continue;
        const x = Z.get(+m[1]); if (!x || !x.ja || x.ja === 'unknown') continue;
        const ZA = { 50: '白門', 33: '海・シー・Sea', 130: '空・四神・スカイ・Sky', 73: 'サルベージの遺構', 74: 'サルベージの遺構', 75: 'サルベージの遺構', 76: 'サルベージの遺構', 69: 'アサルトの作戦領域', 66: 'アサルトの作戦領域', 63: 'アサルトの作戦領域', 56: 'アサルトの作戦領域', 55: 'アサルトの作戦領域', 77: 'アサルトの作戦領域' }; // 舞台のエリア（2026-12-07）。「アサルト」「サルベージ」ちょうどの語では contents.html の節を上に出すため、呼び名は語の一部にする（地図は語を含む物として下に出る）
        const za = [ZA[+m[1]] || '', x.ja.startsWith('デュナミス') ? 'デュナミス・裏・' + (x.ja.includes('〔Ｄ〕') ? '新裏' : '旧裏') : ''].filter(Boolean).join('・');
        rows.push([2, `maps/${f}`, x.ja, [x.en || '', za].filter(Boolean).join('・'), kindOf(AREA), '']);
      }
    } }
  rows.push([2, 'item/26120.html#knowledge-rank', 'ナレッジランク', 'Mastery Rank・マスタリーランク・ホクスニピアスの上がり方・BP', kindOf('ページ'), '']); // 装備のページの中の節（src/krank.mjs・2026-12-25）
  // サイトの中のページ（一覧・ジョブ・解説）。「ジョブポイント」「称号」「メリポ」などページの名前や呼び名で打っても0件にならないように（2026-12-07）
  // [2, URL, ページの名前（題の最初の区切りまで・件数は外す）, 呼び名と題の続き, 分類「ページ」, '']
  { const ALIAS = { 'trust.html': 'フェイス5人・フェイス4人・フェイスの人数', 'dig.html': 'チョコボ金策・チョコボ掘りの金策', 'currency.html': 'デュナミス金策・裏金策', 'caps.html': '上限値・上限一覧・キャップ一覧', 'list/ammo.html': '矢弾・矢・弾・弾丸・ボルト', 'list/grip.html': '両手武器グリップ・両手武器のグリップ', 'glossary.html': '用語・用語集・用語一覧・略語・略語集・用語の意味・略語の意味・言葉の意味・初心者用語', 'search.html': '比べる・比較・装備比較・装備の比較・装備を比べる', 'warps.html': 'HPワープ・SGワープ・ホムポ・ホームポイントワープ・サバイバルガイドワープ', 'travel.html': 'デム石・ホラ石・メア石・ゲートクリスタル・ワープ', 'storage.html': 'モグ預かり・預かりモーグリ・荷物', 'genkai.html': 'レベル75・レベル上限・限界クエ・限界クエスト', 'sell.html': 'NPC売り・NPC売り 高い・ギル・ギル稼ぎ・金策・金稼ぎ・お金・お金稼ぎ・お金を稼ぐ・ギルの稼ぎ方・ソロの金策・金策 初心者・素材狩り・店売り・店売りの値段・売値・売却価格・いくらで売れる・売れる品・売れる物・高く売れる素材・高く売れる物', 'items/automaton-effect.html': 'アタッチメント・マニューバ', 'items/automaton-ws.html': 'マトンWS・マトンの技・オートマトンの技・オートマトンWS・マニューバ', 'items/medicine-effect.html': '飲み薬・秘薬・一時的に強くなる薬・無敵薬・物理無効・魔法無効・スニーク オイル・スニ薬・インビジ薬・ポーション・エーテル・回復薬・矢筒・胴乱', 'monstrosity-instincts.html': 'インスティンクト・Instinct・知識・モンストロス',
      'salvage-cells.html': 'サルベージ・セル・真輝管・しんきかん・エンカンバー・オメルタ・インペア・オブリビセンス・デビリテート',
      'nm-special.html': '天候NM・天候ポップ・放置ポップ・放置NM・時間ポップ・時間ポップNM・満月・新月・夜NM・釣りNM・HNM・ダークイクシオン・キングビネガールーン・ハティ・三龍',
      'popnm.html': 'トリガーNM・トリガー・四神・空NM・海NM・麒麟・HNM・キリン・ジェイラー・ファヴニル・ベヒーモス・ニーズヘッグ・キングベヒーモス・アスピドケロン・???に渡す・ポップ条件・沸かせ方', 'voidwatch-nm.html': 'ヴォイドウォッチNM・VWNM・VW・ヴォイドウォーカー・六芒星のジェイド・Planar Rift・ヴォイドストーン', 'abyssea-nm.html': 'アビセアNM・アビセアのトリガー・アートマ・アビセアン・エンシェントジェイド・ジェイド・剛腕のアートマ・HNM', 'wanted.html': 'ウォンテッド・ユニティ：ウォンテッド・ユニティNM・UNM・ウォンテッドのワープ・強化の素材・CL119・CL125・CL135', 'geas.html': 'ギアスフェット・ギアス・エスカNM・エスカのNM・醴泉島のNM・醴泉島NM・グリスリートリンケット・神符・四神・麒麟・アークエンジェル', 'hightier.html': '上位BF・ハイティアバトルフィールド・ハイティアBF・HTBF・上位ミッションBF・上位ミッションバトルフィールド・上位召喚獣・ファントムクォーツ・ファントムクオーツ・★の部屋・アーク・ガーディアン',
      'limbus.html': 'リンバス・Limbus・テメナス・アポリオン・アポリオンユニット・Temenos・Apollyon・新リンバス・北塔・西塔・東塔・中央塔・テメナス粒子・アポリオン粒子・ユニークデータ・マネキンNM・宝箱の色・マター・グレース・AF+4・レリック+4',
      'domain.html': 'ドメインベージョン・ドメインベーション・ドメインインベージョン・ドメベ・Domain Invasion・ドメインポイント・Domain Points・祈祷神符・Mireu・ミレウ・Azi Dahaka・Naga Raja・Quetzalcoatl・ケツァルコアトル・Zurim・ドメイン効果・ボルスパ・スパイクフレイル',
      'einherjar.html': 'エインヘリヤル・エインヘリアル・Einherjar・ハザルム試験場・煙の出ているランプ・灯されたランプ・戦乙女の羽・エインヘリヤルの証・闇血のアンプル・アンプル・オーディンの間・Odin・斬鉄剣・冥府の門番・Kilusha',
      'salvage.html': 'サルベージ・サルベージII・新サルベージ・Salvage・遺構・謎の証文・Zasshal・ゼオルム遺構・アラパゴ遺構・バフラウ遺構・銀海遺構・図案・赤の図案・青の図案・黄の図案・緑の図案・紫の図案・Ghanraam・Mrohk Sahjuuli・Runic Lamp・アレキサンドライト・アレキ・木綿の巾着・亜麻の巾着・15装備・25装備・35装備・45装備・千本ノック・Poroggo Madame',
      'nyzul.html': 'ナイズル・ナイズル島・ナイズル島踏査指令・ナイズル島未開領域踏査指令・新ナイズル・Nyzul Isle・トークン・鎮魂武器・天文盤・幻灯の円盤・幻灯のカギ・ランプの順番・Vending Box・アスカル・デナリ・ゴリアード・アレヴァトと龍・Archaic Gear・ポルキス・タウマス・ナレス',
      'divergence.html': 'JSE首・JSEネック・ジョブ首・ジョブ専用首・首の素材・デュナミス～ダイバージェンス～・ダイバージェンス・ダイバ・ダイバー・デュナミスD・デュナミス〔Ｄ〕・Dynamis Divergence・新裏・WAVE・石像の目・Squadron・Regiment・Volte・朽ちた',
      'relic-reforge.html': 'レリック+2・レリック+3・レリック119+2・レリック119+3・レリック装束の強化・打ち直し・破片・闇の面具・獣人勲章・獣神勲章・Aurix・オーリクス・ダイバージェンス', 'ambuscade.html': 'アンバスケード・Ambuscade・アンバス・ホールマーク・ガラントリー・アンバス装備の強化・アンバス武器・アブダルスメタル・アブダルスファイバ・焼印・大典・Gorpa-Masorpa・パルスアームズ', 'masterlevel.html': 'マスターレベル・ML・MLv・MLv50・Master Level・エクゼンプラーポイント・エグゼンプラーポイント・エグゼンプラー稼ぎ・エクゼンプラー稼ぎ・MEXP・マスターブレーカー・Nomad Moogle・ジョブマスター・Locus・Apex', 'sortie.html': 'ソーティ・エンピ+2・エンピ+3・エンピリアン装束+2・エンピリアン装束+3・Sortie・ソーティの宝箱・ガリモーフリー・ガリ・Gallimaufry・茶箱・青箱・赤箱・金箱・七支公・ミニ七支公・Ruspix・アミノン・Aminon・深い闇へ・大冥宮', 'omen.html': 'オーメン・Omen・オーメンの戦利品・飯盒・小札・ジョブカード・曲玉・王将・詰みルート・AF+2・AF+3・Incantrix・Coelestrox', 'rolls.html': 'ロール・ラッキーナンバー・アンラッキーナンバー・コルセア・出目・ダブルアップ・バスト・Phantom Roll', 'enmity.html': 'ヘイト・敵対心・揮発ヘイト・累積ヘイト・ヘイト管理・Enmity', 'mob-detect.html': '感知・視覚感知・聴覚感知・魔法感知・生命感知・インスニ・絡まれる・アクティブ・Detection・aggro', 'subquest.html': 'サブクエスト・サイドクエスト・カザムパス・飛空艇パス・獣人財宝・宝探し・Peddlestox・海賊の海図・山師の海図・サハギンのカギ・サハギン扉・バリスタライセンス・ハルブーンの扉・エルディーム古墳の扉・不思議な煌き・花のワープ・称号占い・Emila', 'fellow.html': 'フェロー・アドベンチャリングフェロー・フェローシップクエスト・ルト・ミュリラー・Luto Mewrilah・シグナルパール・親密度・フェローポイント・作戦書・Adventuring Fellow', 'signet.html': 'シグネット・サンクション・シギル・イオニス・認印・Signet・Sanction・Sigil・Ionis', 'roe-list.html': 'エミネンスの目標・エミネンス稼ぎ・エミネンスの稼ぎ方・エミネンス・レコードの一覧・目標・デイリー目標・RoE', 'roe-once.html': 'ジョブレベルの報酬・アチーブメント・レベル30の報酬・レベル99の報酬・エミネンスのミッション報酬', 'fame.html': '名声・サンドリアの名声・バストゥークの名声・ウィンダスの名声・ジュノの名声・アドゥリンの名声・名声上げ・名声の確認', 'roe-goals.html': 'エミネンス・レコード・エミネンス・エミレコ・目標一覧・応用編2・始まりの軌跡・引換クーポン・ROE・Records of Eminence・初心者', 'nm-adoulin.html': 'アドゥリンのNM・アドゥリンの新NM・新NM・新しいNM・蜘騎士・蜘騎士の箱・Orvail・ネロ・カリゴ・レイレス・スレート・ルーワ・オロルン・ンザメ・エグベス', 'ki/maps.html': '地図屋・地図の値段・地図を売る人・魔法の地図・地図販売NPC', 'mission/assault.html': 'アサルト作戦・傭兵階級・階級昇進・作戦戦績・公務代理店・Assault', 'craftguild.html': '職人・合成サポート・上級サポート・ギルドサポート・昇級試験・昇格試験・昇級認定試験・ギルドマスター・ギルドショップ・合成ギルド・木工ギルド・鍛冶ギルド・彫金ギルド・織工ギルド・裁縫ギルド・革工ギルド・骨工ギルド・錬金術ギルド・調理ギルド・漁師ギルド・印可返上・合成ランク返上', 'titles.html': '称号・称号変更・称号の変え方・称号を変える・旅する吟遊詩人・称号変更NPC', 'abjuration.html': '免罪符・解呪・呪われた装備・祟られた装備・怨まれた・憎まれた・嫉まれた・妬まれた・嫌われた・忌まれた・アブジュレーション・アブジュ・Abjuration・Alphollon', 'escutcheon.html': 'エスカッション・エスカッシャン・合成職人の盾・職人の盾・職人ポイント・クラフターポイント・努力の結晶・努力の極致・精魂度・シンフォII・Synthesis Focuser II・合成連携・幻珠・盾の合成・合成の盾・Mewk Chorosap・合成 最強装備', 'moggarden.html': 'モグガーデン・Mog Garden・モグガ・庭・菜園・モグガーデンの素材・モグガーデンの金策・モグガーデンの畑で栽培・漂着物・仕掛け網', 'mogmonster.html': 'モンスター飼育・飼育・応援・チャチャルンの応援・Cheer・ペット飼育', 'garrison.html': 'ガリスン・守備隊・アウトポストの戦い・ガリスンのトリガー', 'znm.html': '花鳥風月・ゼニNM・ZNM・割符・割符の順番・ゼニの貯め方・封獣板・浮島・パンデモニウム', 'training.html': '自主訓練・FoV・GoV・フィールドマニュアル・グラウンドトーム・Field Manual・Grounds Tome・タブ稼ぎ・レベル上げの本・乱獲', 'enm.html': '連合軍戦績NM・ANNM・ENM・エンプティーノートリアスモンスター・香盤・プロミヴォンのBF・風越の団扇・防毒面・帝龍の逆鱗', 'sealbf.html': 'ISNM・皇国軍戦績BF・印章BF・BCNM・BFNM・KSNM・オーブ・獣人印章BF・獣神印章BF・バトルフィールドの戦利品・印章の使い道', 'chest.html': '宝箱・箱のカギ・宝のカギ・トレジャーチェスト・トレジャーカファー・コッファー・箱開け・鍵・AFの箱', 'level.html': '狩り場・狩場・レベル上げの場所・レベリング・キャンプ・乱獲・スキル上げの場所', 'mob/index.html': 'モンスターの種族・弱点・敵の耐性・族', 'jobpoints.html': 'JP・JP稼ぎ・ジョブポ・ギフト・ジョブマスター・キャパポ・キャパシティポイント・CP・CP稼ぎ・ジョブポイント稼ぎ', 'merits.html': 'メリポ・リミットポイント', 'monstrosity.html': 'モンスターになって遊ぶ・モンストロス・モンプレ・モンスタープレイ',
      'trust-ascend.html': 'フェイスの強化', 'jobsets.html': 'JSE・AF・AF装束・AF防具・レリック防具・エンピリアン防具・アーティファクト・AF1・AF2・AF3・レリック装束・エンピ装束・エンピリアン装束・ジョブ専用装束・レリック119・エンピ119・打ち直し・IL119', 'odyssey.html': 'シェオル・Odyssey・報酬・装備', 'abyssea-guide.html': 'アビセア・Abyssea・アビセアの行き方・トラバーサー石・ビジタント・滞在時間・時間延長・クルオ・Cruor・発光・アビセアの光・青箱・赤箱・金箱・Sturdy Pyxis・禁断の宝のカギ・エンシェントジェイド・月のジェイド・審判のジェイド・アートマの付け方・人工アートマ・赤弱点・青弱点・黄弱点・アビセアの弱点・幽門石・マーテロー・バスティオン・抵抗軍戦績・ドミニオン・ドミニオンオプス・ドミニオン札・アビ乱獲・神竜・Shinryu・Joachim・Horst・Lame Deer', 'reives.html': 'レイヴ・Reive・Reives・コロナイズ・レイヴ・コロナイズレイヴ・レイア・レイヴ・レイアレイヴ・ワイルドキーパー・レイヴ・ワイルドキーパーレイヴ・WKR・コロナイズ・レート・開拓率・レイヴ・トロフィー・レイヴモメンタム・Reive Momentum・レイヴコンビネーション・サバイバルスキル・七支公・コルカブ・チャッカ・アチュカ・ユムカクス・フルカン・クムハウ・Colkhab・Tchakka・Achuka・Yumcax・Hurkan・Kumhau・Dimmian・クオーツ観測器Θ・防護ネット・転輪羅針儀・耐熱装備セット・再生抑制まさかり・アンチバーストタブレット・耐寒登山装備セット・七宝・古ぼけた紋章・高純度ベヤルド', 'magian.html': 'メイジャンの試練・メイジャン・マジアン・Trial of the Magians・Magian Moogle・メイジャンモーグリ・メイジャンの試練帖・メイジャンの練習帖・メイジャンの眼鏡・Trial log・Splintery Chest・Delivery Crate・刻印・試練・エンピリアンウェポンの作り方・レリックウェポンの強化・ミシックウェポンの強化・コイン武器・TPボーナスの武器・属性杖・ペットでとどめ・天候の試練・曜日の試練・ピクシーの解放・阿吽の試練・阿吽の首飾り・型紙・五行素材・ヘヴィメタル・リフトドロス・リフトシンダー・暁の幽魂・黄昏の幽魂・上弦の幽魂・下弦の幽魂・銀鏡・リフトサンド・石印・ダメイジャン・〆ノック', 'coalition.html': 'ワークスコール・Coalition Assignments・Imprimaturs・コールチケット・ワークスクエスト・ワークス・ワークスランク・個人評価・ルーキー・スタッフ・パートナー・アドバイザー・アーティスト・チーフ・マイスター・レジェンド・資材調達・進路確保・治安維持・巡回警備・戦線物資・資材宅配・拠点物資・地脈調査・素材探究・素材調達・物品捜索・生態研究・開拓応援・エルゴン・ローカス・Ergon Locus・Lost Article・Station Worker・Task Delegator・青銅つるはし勲章・白銀つるはし勲章・青銅スコップ勲章・白銀スコップ勲章・黄金スコップ勲章・W.ルーン・コアリション投票', 'pankration.html': 'パンクラティオン・Pankration・闘獣場・闘獣試合・コロセウム・The Colosseum・The Pit・魔獣・魔獣マスター・魔獣鏡・公式魔獣鏡・獣写器・高速獣写器・獣影板・高速獣影板・封獣・封獣板・獣性・フェラル・Feral Skill・FP・限界FP・訓練度・テンプラメント・気性・伝声管・コマンダールーム・エキシビジョンマッチ・ワールド・パンクラティオン・ジェトン・Jetton・Zandjarl・ゾラージャヘルム・ダートーゴーコイフ・３号ガーランド・カカルンフード', 'conflict.html': 'コンフリクト・Conflict・対人戦・PvP・バリスタ・Ballista・ブレンナー・Brenner・遠征軍・Expeditionary Force・EF・獣人旗・Beastmen\'s Banner・遠征軍参加証・遠征軍参加資格・遠征軍遊撃隊員・ペトラ・ペトラ掘り・ルーク・ゲートブリーチ・スカウト・スプリント・フランメ・フランメンブレンナー・Posten・Herald・ヘラルド・Pursuivant・パーシヴァント・Marshal・マーシャル・Afdeen・アフディーン・Tillecoe・ティルコー・バリスタポイント・Ballista Points・バリスタポイントランキング・交換券・襟章・城球襟章・バリスタ赤大典・バリスタ白大典・ブレンナー青大典・ブレンナー黒大典・アブダルスの箱庭・アブダルスの島・LSリーガ・バリスタスコップ・バリスタピアス・バリストバンド・ブレンナースコップ・ブレンナーバンド・/quarry・/sprint・/scout・/targetopp', 'mazemongers.html': 'モブリンズメイズモンガー・メイズモンガー・モンガー・MMM・ＭＭＭ・Moblin Maze Mongers・メイズの作り方・メイズタビュラ・メイズバウチャー・メイズルーン・Maze Tabula・Maze Voucher・Maze Rune・モブリンマーブル・Moblin Marbles・おたからポイント・Cave Conservation Points・Goldagrik・ゴルダグリック・Chatnachoq・チャトナチョック・Duplidoc・Maze Mongers Shopfront・Packapic・パカピック・Rediroq・Hoardbox・Lockbox・Maze Lurker・駆除部・駆除部1課・駆除部2課・駆除部3課・納品課・人事部研修課・第2営業部・傭兵課・水産課・警備課調練室・Chaperix・Sonchostiq・Filchaflik・Reelarik・Sadistiq・Shadhavar・おとしもの・四面楚歌の試練・修業の契約', 'legion.html': 'レギオン・Legion・レギオンの行き方・レギオンの入り方・軍団戦績・Legion Point・Legion Points・レギオンポイント・レギオン大典18章・レギオン大典36章・レギオン大典の一部・アブダルスの栞・Legion Pass・Legion Tome・Legion Portal・Legion Libretto・Saarlan・サーラン・Mayuyu・マユユ・天の間・地の間・風の間・雲の間・天衡の間・Hall of An・Hall of Ki・Hall of Im・Hall of Muru・Hall of Mul・レギオン勲章・レギオン凱旋証・アブダルスコア・アブダルス魔道大全・アブダルスの模型・Lofty Harpeia・Mired Mantis・Soaring Naraka・Veiled Ironclad・Paramount Gallu・Paramount Botulus・Auspicious Entity・ロフティレギオン・マイアーレギオン・ソアリングレギオン・ベールレギオン・パラマウントレギオン・サブジュゲーター・カルマ・ムステラ・マガバン', 'master.html': 'マスタートライアル・Master Trial・Master Trials・マスタートライアルの行き方・ツボチャージ・Potpourri・Emporox・エンポロックス・エンポロックスのツボ・白と黒・白と黒の書・暗晦の王・暗晦の玉・魔障の徒・魔障の鈴・宮司からの招待状・ヒロインズコンバットII・イロハからの手紙・水晶の楽園・盟約の剣・天帝の翼・フェルミオンソード・イレデアンブレード・アフリオンナックル・水影の薙刀・ヘドロンダガー・セレスチャルスピア・大量・再臨を食い止めし者・ルックス・エクス・テネブリス・トライアンファント・エブリーイルムヒロイン・ゼロイントゥヒロイン・復楽園・初代王の誇り・マスターオブオール・Runic Seal・Transcendental Radiance・Reisen Crystal・Celestial Gate・Ominous Postern・Valhallan Rift', 'echoes.html': 'ウォークオブエコーズ・エコーズ・WoE・Walk of Echoes・ウォーク・ウォークオブエコーズの行き方・クポフリート・クポフリート調査団バッジ・Kupofried・Veridical Conflux・Echo Disseminator・サージウォーク・サージ・エンダウウォーク・サージウォークキャンペーン・コイン武器・誕生のコイン・発展のコイン・栄華のコイン・衰退のコイン・滅亡のコイン・古い小袋・トリックダイス・リミナルレジデ・Caldera Crab・Morbid Molasses・Myrmeleontide・Harpimaira・Natrix・Canis Dirus・Anguis・Jebutoise・Anhanguera・Annihilative Adenium・Tapana・Ironclad Harbinger・Ironclad Vaporizer・Ligeia・Leucosia・Raidne・Barra Edinazu・Mingyi', 'burrows.html': 'ミーブル・バローズ・ミーブルバローズ・ミーブル・バローズ・Meeble Burrows・Meeble・モグラ・バローズの行き方・グリモアの支援・精励のグリモア・モブリンの臭い袋・耐臭ボックス・活動値・ワームの干物・魔道紙・初級プログラム・中級プログラム・上級プログラム・準特級プログラム・特級プログラム・破級プログラム・Burrow Researcher・Burrow Investigator・Goldwing・Silagilith・Surtr・Dreyruk・Samursk・Umagrhk・Izyx・Grannus・Svaha・Melisseus・Utrig・Sokrov', 'sinister.html': 'シニスターレイン・Sinister Reign・シニスター・シニスターレインの行き方・Malobra・マロブラ・髑髏蝶のシミューラクラム・Macabre simulacrum・Infernal Transposer・Infernal Transporser・決闘場帰巣蝶・包・包【イングリッド】・包【ダラクァルン】・包【アシェラ】・包【モリマー】・包【ロスレーシャ】・包【テオドール】・包【オーグスト】・包【ハーサーカ】・包【アシェラII】・Decanter・アシェラII・ハーサーカ・ディードの包', 'incursion.html': 'インカージョン・Incursion・インカージョンの行き方・ヴェルク族のお守り・ヴェルク・Velkk・Weathered Canvas・Rusted Transmitter・Grrk-Frut the Charlatan・Veldeth・インカージョンのCL・イムルの大箱・イグノアの大箱・ダルスの大箱・トリルの大箱・リッジの大箱・グラムクの大箱・ヴェルクの大箱・グラムク・ドルーグ・Gramk-Droog・ジョブマントの交換・Makel-Pakel・Detrovio・インカージョンキャンペーン', 'skirmish.html': 'スカーム・Skirmish・スカーム1・スカーム2・スカーム3・ララスカ・シルスカ・ヨルスカ・カザスカ・アルビオン・スカーム・アルビオンスカーム・Alluvion Skirmish・スタチューセグメント・シミューラクラム・ユデイモン・ビザジュ・O.フラッグメント・Oフラ・トランスラリー・レアトランスラリー・漆黒蝶の翅・Oston・Lola・Lorissa・Ornery Dhole・Mistmaw・Ars Monstrum・Puissance・Valiant', 'menace.html': 'メナスインスペクター・メナス・メナス1・メナス2・デルヴ・Delve・地下空洞・閉ざされた領域・ウィジャボード・珪化木・ユグ石の欠片・ユグ結晶・メナスプラズム・メナポ・Anomaly Expert・Forri-Porri・Muyingwa・Dakuwaqa・Tojil・Cailimh・Wopket・Utkux', 'besieged.html': 'ビシージ・Besieged・市街戦・皇都防衛戦・行軍レベル・五蛇将・モラルゲージ・蛇の鼓舞・魔笛・封魔堂・捕虜・皇都防衛値・皇国軍功績・古鏡・Archaic Mirror・Gulool Ja Ja・Gurfurlur the Menacing・Medusa', 'dynamis.html': 'デュナミス・裏・旧裏・新裏・裏世界・Dynamis・デュナミスの入り方・朧なる砂・煌く砂時計・Trail Markings・Hieroglyphics・Somnial Threshold・計り知れない石像・千魔図譜・己の巻・Arch Dynamis Lord・忘れ去られた・劣化した装束・裏の弱点・裏の貨幣', 'vagary.html': 'ベガリー・ベガリーインスペクター・Vagary・三魔君・模造魂魄の宝珠・奈落の水・Odyssean Passage・Palloritus・Putraxia・Rancibus・Perfidien・Plouton・Ominous Postern・Anomaly Trigger・エンピリアン装束119・記憶の頁・呪符・Monisette', 'odyssey-guide.html': 'オデシー・シェオル A・シェオル B・シェオル C・シェオル ジェール・ジェール・Sheol・Gaol・モグパケット・モグパケットII・モグセグメント・モグアンプ・イザット・Izzat・Translocator・Otherworldly Vortex・Ethereal Junction・Agon Halo・Veng・ヴェンジェンス・アトーンメント・リエンフォースポイント・ピルグリムモーグリの応援', 'rema.html': '最終武器・最強武器・RME・RMEA・REMA・レリック・ミシック・エンピリアン・エンピ武器・エルゴン・イオニック・プライム・レリック武器・ミシック武器・エンピリアン武器・エルゴンウェポン・エルゴン武器・イオニックウェポン・イオニック武器・プライム武器・作り方・強化の手順', 'contents.html': 'コンテンツ・バトルコンテンツ', 'latent.html': '潜在能力', 'time.html': '曜日・今何曜日・今日の曜日・時計・時報・現在時刻・ヴァナ時間・月齢・月の満ち欠け', 'mob-resist.html': '敵の耐性・耐性一覧・属性耐性・敵の属性耐性・属性耐性敵・打属性弱い・斬属性弱い・突属性弱い・レジストランク・耐性ランク・静寂効く・睡眠効く・麻痺効く・スロウ効く・敵の弱点・モンスターの耐性・スライム弱点・スケルトン弱点・骨弱点・アンデッド弱点・耐性・弱点・打属性・斬属性・突属性・格闘属性・物理属性・属性相性',
      'guild.html': 'ギルドポイント・GP・GP納品・ギルドの納品・指定生産品・ギルドポイントの貯め方', 'items/crystal.html': 'クリスタル・属性クリスタル', 'items/material.html': '素材・素材の使い道・素材の入手方法・素材一覧', 'commands.html': 'マクロ・着替えマクロ・マクロ着替え・コマンド・ロックスタイル・モグロッカー・モグサッチェル・モグサック・モグケース', 'augment.html': 'RP・RP稼ぎ・ランクポイント・装備強化・オグメ・魔法試練・マジアン', 'mb.html': '連携・連携のつなぎ方・連携 つなぎ方・連携とMB・連携表・技連携・マジックバースト・MB・核熱・分解・湾曲・重力・溶解・硬化・炸裂・切断・衝撃・振動・貫通・収縮', 'condgear.html': '特効装備・支配地域・曜日の装備・天候の装備・ユニティランク・レイヴ装備・夜間の装備', 'addeffect.html': '追加効果・HP吸収武器・MP吸収武器・睡眠武器・スタン武器・麻痺武器・属性ダメージ武器', 'abgear.html': 'アビリティ強化装備・ジョブ特性強化装備・レジスト装備・キラー装備・効果アップ・性能アップ・魔法強化装備・効果時間延長', 'setbonus.html': 'コンビネーション・セット効果・セットボーナス・セット装備・揃える装備', 'enchant.html': 'エンチャント・使う装備・テレポ装備・デジョンリング・経験値の指輪・経験値指輪・経験値 指輪・リレイズ装備・コスチューム', 'augstat.html': 'オグメ・オーグメント・逆引き',
      'weather.html': '天気予報・天気・天候・天候予報・熱波・灼熱波・スコール・砂塵・砂嵐・暴風・吹雪・雷雨・オーロラ・神光・妖霧・暗闇', 'nm-lottery.html': '抽選ポップ・抽選POP・抽選NM・リスポーン・再ポップ・NMの再出現・ポップ条件', 'magic/black.html': 'ガ系・精霊ガ系・弱体ガ系・古代魔法・スパイク系・アブゾ系', 'items/furnishing-mog.html': '家具 収納・家具の収納・収納の多い家具・収納 多い家具・家具のストレージ・調度品の収納', 'food.html': '食事 攻撃・食事攻撃・食事 命中・食事命中・食事 防御・食事防御・食事 魔攻・食事魔攻・食事 飛攻・食事の効果・食べ物・おすすめ食事・食事おすすめ・食事比較・料理・肉食・肉料理・寿司・スシ', 'new.html': '新装備・バージョンアップ・VU', 'zones.html': '地名',
      'buffs.html': 'ステータス', 'magic/white.html': '回復魔法・範囲回復・ケアル・エン系・エンスペル・バ系・属性バ系・状態バ系・状態異常回復・ゲイン系',  'jug-pets.html': '獣使い・ジャグペット・ジャグ・ペット', 'magic/summon.html': '召喚獣・アバター', 'mission/adoulin.html': 'アドゥリン・SoA・アドゥリンミッション', 'mission/cop.html': 'プロマシア・CoP・プロマシアミッション', 'mission/roz.html': 'ジラート・RoZ', 'mission/toau.html': 'アトルガン・ToAU・アトルガンミッション', 'mission/wotg.html': 'アルタナ・WotG・アルタナミッション', 'mission/rov.html': '星唄・RoV・星唄ミッション', 'mission/tvr.html': 'TVR・蝕世・蝕世のエンブリオの始め方・蝕世始め方・エピソード・追加シナリオ', 'mission/abyssea.html': 'アビセア', 'mission/acp.html': '追加シナリオ・ACP', 'mission/mkd.html': '追加シナリオ・MKD', 'mission/asa.html': '追加シナリオ・ASA', 'items/medicine.html': '強化薬・回復薬・薬・ポーション・エーテル','job/geo.html': '羅盤', 'job/cor.html': 'ロール・ロール一覧', 'job/drg.html': '飛竜', 'job/run.html': '魔剣', 'traits.html': '特性・二刀流・トレジャーハンター・トレハン', 'synth/special.html': '特殊合成・特殊技法・合成のだいじなもの', 'synergy.html': '錬成・錬成レシピ・錬成のやり方・シナジー', 'mounts.html': '乗り物・マウント・マウントの取り方・マウントの乗り方・マウントの始め方・ライドオン', 'fishing.html': '釣り・魚・魚の一覧・釣り場・釣れる場所・金策になる釣り', 'helm.html': '採集・HELM・金策になる採集', 'garden.html': '栽培・種・植木鉢・ガーデニング・金策になる栽培', 'steal.html': '盗む・ぬすむ・シーフ・金策になるぬすむ',
      'report.html': '問い合わせ・要望・不具合', 'daily.html': '日課・デイリーやること・週課・デイリー・ウィークリー・リセット・毎日・毎週・毎月・リセット時間・週1・週1回', 'gobbie.html': '不思議箱・ゴブの不思議箱・ゴブ箱・ダイヤルキー・ダイアルキー・デイリーポイント・ダイヤル・ダイアル', 'worldtransfer.html': 'ワールド移転・ワールド移動・サーバー移動・サーバー移転・鯖移動・鯖移転・移転・移転権・World Transfer', 'config.html': 'コンフィグ・コンフィグ設定・設定・設定項目・環境設定・config・キーコンフィグ・キーアサイン・キー設定・ゲームパッド・コントローラー・ログウィンドウ・チャットフィルター', 'start.html': '初心者・初心者向け・復帰・復帰者・新規・はじめて・始め方・何から', 'about.html': 'ヴァナDB・運営者・プライバシーポリシー',
      'ki/slips.html': 'クレームスリップ', 'magic/blue.html': 'ラーニング・青魔法セットポイント・青魔法のセットポイント', 'magic/geo.html': '風水魔法・風水魔法の覚え方・風水の覚え方・ジオの覚え方・ジオを覚える場所・Geomantic Reservoir・風水盤・インデ・ジオ', 'magic/song.html': '呪歌・歌の覚え方・呪歌の覚え方・詩人の歌', 'magic/ninjutsu.html': '忍術・忍術の覚え方・空蝉の覚え方', 'magic/trust.html': 'フェイス・フェイスの一覧・フェイスのおすすめ・フェイスの集め方・フェイスの取り方・フェイス入手・フェイスの入手方法・強いフェイス・フェイス盾・盾フェイス・フェイス回復・回復フェイス', 'items/scroll.html': '魔法の覚え方・魔法の巻物・スクロール・巻物', 'season.html': '季節イベント・シーズナルイベント・シーズンイベント・期間限定イベント・イベント', 'ability/index.html': 'SPアビリティ・2時間アビ・2hアビ・1時間アビ', 'items/maze.html': 'モブリンズメイズモンガー', 'maps/index.html': '地図・マップ・エリアの天候・採集・HELM・採掘・伐採・収穫・草刈り', 'ws/index.html': '技連携・WSTP補正・WSのTP補正・WSステータス補正・WSのステータス補正・WSSTR補正・WSのSTR補正・WS倍率・連携・湾曲・核熱・分解・重力・WS修正・WS修正値・WSの修正・ステータス修正・光連携・闇連携・二連携・三連携・極光・黒闇・覚え方・クエストWS・メリポWS・WS', 'items/furnishing.html': 'モグハウスの家具・家具' };
    for (const p of STAT_PAGES) ALIAS[`stat/${p[0]}.html`] = p[2] + '・' + p[5]; // 性能ごとの装備一覧の呼び名（src/statpages.mjs）
    for (const p of PET_PAGES) ALIAS[`stat/${p[0]}.html`] = p[4];
    const JOBS = { war: 'WAR・戦・戦士', mnk: 'MNK・モ・モンク', whm: 'WHM・白・白魔道士', blm: 'BLM・黒・黒魔道士', rdm: 'RDM・赤・赤魔道士', thf: 'THF・シ・シーフ', pld: 'PLD・ナ・ナイト', drk: 'DRK・暗・暗黒騎士', bst: 'BST・獣・獣使い', brd: 'BRD・吟・吟遊詩人', rng: 'RNG・狩・狩人', sam: 'SAM・侍', nin: 'NIN・忍・忍者', drg: 'DRG・竜・竜騎士', smn: 'SMN・召・召喚士', blu: 'BLU・青・青魔道士', cor: 'COR・コ・コルセア', pup: 'PUP・か・からくり士', dnc: 'DNC・踊・踊り子', sch: 'SCH・学・学者', geo: 'GEO・風・風水士', run: 'RUN・剣・魔導剣士・ルーンフェンサー' };
    const files = [];
    for (const f of fs.readdirSync(SITE).sort()) if (f.endsWith('.html') && !['404.html', 'find.html', 'index.html'].includes(f)) files.push(f);
    for (const d of ['ability', 'maps', 'mission', 'quest', 'ws']) if (fs.existsSync(path.join(SITE, d, 'index.html'))) files.push(d + '/index.html');
    for (const d of ['job', 'list', 'magic', 'items', 'synth', 'looks', 'ki', 'mission', 'quest', 'stat']) {
      const p = path.join(SITE, d); if (!fs.existsSync(p)) continue;
      for (const f of fs.readdirSync(p).sort()) if (f.endsWith('.html') && !/-\d+\.html$/.test(f)) files.push(d + '/' + f);
    }
    for (const f of new Set(files)) { // mission・quest の index.html が2回入っていた（2026-12-30）
      const t = un(pick(fs.readFileSync(path.join(SITE, f), 'utf8'), /<title>([^<]*)<\/title>/)).replace(/｜FF11 ヴァナDB$/, '');
      if (!t) continue;
      const [name0, ...rest] = t.split('｜');
      const name = name0.replace(/（[\d,]+(?:件|項目|種|体|品|系統|種族)(?:・\d+\/\d+)?）/g, '').replace(/（\d+エリア・\d+枚）/, '').trim();
      const job = f.startsWith('job/') ? JOBS[f.slice(4, -5)] || '' : '';
      // 節ごとの候補：見出しに data-a（呼び名）がある節は、節の名前で1行（contents.html の「オーメン」「ソーティ」など。2026-12-07）
      const secs = [...fs.readFileSync(path.join(SITE, f), 'utf8').matchAll(/<h2 id="([^"]+)" data-a="([^"]*)">([^<]+)(?:<span class="cnt">[^<]*<\/span>)?<\/h2>/g)];
      // 合成素材の組の帯（items/material*.html・2026-12-31）：「布」「皮」「骨」で、その組の頭へ
      if (f === 'items/material.html') for (const g of fs.readdirSync(path.join(SITE, 'items')).filter(x => /^material(-\d+)?\.html$/.test(x))) for (const m of fs.readFileSync(path.join(SITE, 'items', g), 'utf8').matchAll(/<div class="band" id="(og-[^"]+)" data-a="([^"]*)" data-band="([^"]+)"/g)) rows.push([2, `items/${g}#${m[1]}`, '合成素材：' + un(m[3]), un(m[2]), kindOf('ページ'), '']);
      // 題の続きに並ぶ節の名前は、ページの行からは外す（同じ語でページの行が節の行と並び、名前の長さしだいで節より上に出るのを防ぐ。「ベガリーインスペクター」など）
      const drop = new Set(secs.flatMap(m => un(m[3]).trim().split('・')));
      const rs = secs.length ? rest.join('・').split('・').filter(x => !drop.has(x)).join('・') : f === 'condgear.html' ? rest.join('／').replace(/・/g, '／') /* 「天候」だけで打った時に、天候の早見表より上に出ないように（2026-12-30） */ : rest.join('・');
      const sub = [ALIAS[f] || '', job, f.startsWith('synth/') ? '合成スキルとレシピ・HQ品' + (/^(.+)のレシピ一覧$/.test(name) ? '・' + name.replace(/のレシピ一覧$/, 'レシピ') : '') : '' /* 「HQ」「合成スキル」ちょうどの語では craftguild.html の節を上に出す（2026-12-30） */, rs].filter(Boolean).join('・');
      rows.push([2, f, name, sub, kindOf('ページ'), '']);
      if (job && fs.readFileSync(path.join(SITE, f), 'utf8').includes('id="jb-gf"')) rows.push([2, f + '#jb-gf', name + 'のギフト', 'ジョブギフト', kindOf('ページ'), '']); // 2026-12-25
      for (const m of secs) rows.push([2, `${f}#${m[1]}`, (f.startsWith('roe-') ? 'エミネンスの目標：' : f === 'sell.html' && !/^(ah|post)$/.test(m[1]) ? '店に売ると高い物：' : '') + un(m[3]).trim(), /* 「釣り」「合成」「名声」で、本命のページより上に出ないように（2026-12-30） */ [un(m[2]), name.replace(/・/g, '／')].filter(Boolean).join('・'), kindOf('ページ'), '']);
    }
  }
  rows.push([2, 'start.html#changed', '離れていた間に変わった事（新しい順）', '新コンテンツ・最新コンテンツ・2026変更・2026年の変更・2025変更・2025年の変更・2022変更・ダイバー緩和・ダイバージェンス緩和', kindOf('ページ'), '']); // h3 の節（2026-12-30）
  rows.push([2, 'odyssey-guide.html#rank', 'オデシーの装備のランクの上限と、要るRP', 'ジェールランク・オデシーのランク・オデシーランク・ニャメランク・装備のランク', kindOf('ページ'), '']); // h3 の節（2026-12-30）
  rows.push([2, '#synth', '合成レシピの一覧（ギルドごと）', '合成・レシピ・合成レシピ・合成一覧・レシピ検索', kindOf('ページ'), '']); // 「合成」だけで探すと、合成獣の血などが先に出ていた（2026-12-30）
  // 装備をまとめて探す（gear/・2026-12-20）：コンテンツの名前で装備の一覧が、シリーズの名前で一式が出るように
  for (const [u, n, al, s] of ctx.gearFind || []) rows.push([2, u, n, al, kindOf(u.includes('#') ? '防具のシリーズ' : 'ページ'), s]);
  if (ctx.gearFind) rows.push([2, 'gear/index.html', '装備をまとめて探す（コンテンツ別・シリーズ別）', 'コンテンツ装備・シリーズ装備・セット装備・一式・装備更新', kindOf('ページ'), '']);
  // 性能の名前と略語（ストアTP・DA・FC・DT・MB・トレハンなど）→ 性能で探す（search.html?stat=）。性能名は items.json の meta.stats にある物だけ（2026-12-07）
  { const ST = [['ストアTP', 'STP'], ['ダブルアタック%', 'DA'], ['トリプルアタック%', 'TA'], ['ファストキャスト%', 'FC・詠唱短縮・リキャスト'], ['被ダメージ%', 'DT・被ダメ・カット装備・カット率'], ['被物理ダメージ%', 'PDT'], ['被魔法ダメージ%', 'MDT'],
      ['マジックバーストダメージ', 'MB・マジバ'], ['マジックバーストダメージII', 'MB2'], ['クワッドアタック%', 'QA'], ['強化魔法の効果時間%', '強化延長'], ['トレジャーハンター', 'TH・トレハン'], ['移動速度%', '足早'], ['ケアル回復量%', ''], ['ウェポンスキルのダメージ%', 'WSダメ'], ['連携ボーナス', ''], ['ヘイスト%', ''], ['二刀流', ''],
      // 2026-12-16：略した語で0件だった性能
      ['魔命', '魔法命中率'], ['魔攻', '魔法攻撃力'], ['飛命', '飛び道具の命中'], ['飛攻', '飛び道具の攻撃力'], ['魔回避', '魔法回避率'], ['魔防', '魔法防御力'], ['モクシャ', '与TP'], ['敵対心', 'ヘイト'], ['クリティカルヒット%', 'クリティカル・クリ'], ['リフレシュ', ''], ['リジェネ', ''], ['スナップショット', ''], ['カウンター', ''], ['コンサーブMP', ''], ['契約の履行使用間隔', '履行間隔']];
    for (const [k, al] of ST) rows.push([2, 'search.html?stat=' + encodeURIComponent(k), k.replace(/%$/, '') + 'の装備（性能で探す）', [al, '性能'].filter(Boolean).join('・'), kindOf('ページ'), '']);
    // 残りの性能も全部（2件以上の装備がある物。items.json の meta.stats）。「セーブTP」「ヒーリングMP」「クリティカルヒットダメージ」などが0件だった（2026-12-25）
    { const done = new Set(ST.map(x => x[0])), p = path.join(SITE, 'items.json'), AL = { '合成スキル上昇率%': '合成スキルアップ装備・スキル上げ装備・合成の装備', '合成素材消失率%': '合成の装備', '合成成功率%': '合成の装備', 'ヒーリングMP': 'hMP', 'ヒーリングHP': 'hHP', 'クリティカルヒットダメージ%': 'クリティカルダメージ・クリダメ', 'ウェポンスキルの命中': 'WS命中', '物理ダメージ上限%': 'PDL・攻防比の上限', 'HP': '最大HP・HPブースト', 'MP': '最大MP・MPブースト', '詠唱中断率%': '詠唱中断', '歌の詠唱時間%': '歌の詠唱', '召喚獣維持費': '維持費', '全状態異常のレジスト': '状態異常耐性', '被ケアル回復量%': '被ケアル' };
      if (fs.existsSync(p)) for (const [k, c] of JSON.parse(fs.readFileSync(p, 'utf8')).meta.stats) if (c >= 2 && !done.has(k) && k.length >= 2) rows.push([2, 'search.html?stat=' + encodeURIComponent(k), k.replace(/%$/, '') + 'の装備（性能で探す）', [AL[k] || '', '性能'].filter(Boolean).join('・'), kindOf('ページ'), c + '件']); }
    // 同じ性能のオーグメント（augstat.html?stat=。「ストアTP オグメ」など。2026-12-25）。性能名は augstat.json にある物だけ
    const af = path.join(SITE, 'augstat.json'), have = new Set(fs.existsSync(af) ? JSON.parse(fs.readFileSync(af, 'utf8')).stats.map(x => x[0]) : []);
    for (const [k0, al] of [...ST, ['敵対心-', 'ヘイト'], ['敵対心+', 'ヘイト']]) { const k = k0.replace(/%$/, ''); if (have.has(k)) rows.push([2, 'augstat.html?stat=' + encodeURIComponent(k), k + 'のオーグメントが付く装備', [al, 'オグメ・性能'].filter(Boolean).join('・'), kindOf('ページ'), '']); }
  }
  // ── ここから下は「そのほかの一覧の項目」（2026-12-15 ボス「称号を検索しても出ない。DBの項目は全て検索で引っ掛かるように」）
  // 称号・メリポ・ジョブポイント・状態・特性・モンスターの技・合成レシピ・錬成・お店・モンスターなど。別のファイル find-x.json に入れ、
  // 窓では find.json の結果を先に出し、届いたら足して出し直す（スマホで最初の結果が遅くならないように）
  const xrows = [];
  // 一覧のページの行。url：'id'＝#r-data-id へ、'name'＝#n-名前 へ（data-id の無い表。find.js・list.js が名前の同じ行を探して光らせる）
  // en：英語名の欄（small＝名前の下の小さい字・fx＝2つ目の欄）。sub：場所などの欄に出す字（band＝帯の名前）
  const XL = [
    ['nm-adoulin.html', 'NM', { sub: () => 'アドゥリンの新しいNM' }],
    ['titles.html', '称号', { en: 'fx', sub: 'band', url: 'id' }],
    ['merits.html', 'メリットポイント', { en: 'small', sub: 'band', url: 'id' }],
    ['jobpoints.html', 'ジョブポイント', { en: 'small', sub: 'band', url: 'id' }],
    ['monstrosity.html', 'モンストロス', { en: 'small', url: 'id' }],
    ['mounts.html', 'マウント', { en: 'small', url: 'id' }],
    ['jug-pets.html', 'ジャグペット', { en: 'small', sub: r => '壺：' + txt((r.seg.match(/<small>壺：([\s\S]*?)<\/small>/) || [])[1]), url: 'id' }],
    // 部屋・NMごとの一覧（2026-12-25）。英語名の無い行（説明の行）は入れない。「場所」の欄を補足に出す
    ...[['sealbf.html', '印章BF'], ['enm.html', 'ENM'], ['hightier.html', '上位バトルフィールド'], ['znm.html', '花鳥風月のNM'], ['mogmonster.html', 'モンスター飼育'], ['voidwatch-nm.html', 'ヴォイドウォッチのNM']]
      .map(([f, k]) => [f, k, { en: 'small', sub: r => txt((r.seg.split('<div class="r"')[0].match(/<small>場所<\/small>([\s\S]*?)<\/div>/) || [])[1]), url: 'name', skip: r => !r.small }]),
    ['fishing.html', '釣り', { en: 'small', sub: 'fx', url: 'id' }],
    ['synergy.html', '錬成', { sub: r => '錬成 ' + r.band.replace(/（.*$/, ''), url: 'id' }],
    ['buffs.html', '状態（強化・弱体）', { en: 'fx', sub: 'band', url: 'name' }],
    ['traits.html', 'ジョブ特性', { en: 'fx', url: 'name' }],
    ['monster-abilities.html', 'モンスターの技', { en: 'fx', sub: r => { const f = [...r.seg.split('<div class="c-x')[0].matchAll(/<span class="fam">([^<]*)<\/span>/g)].map(x => un(x[1])); return f.slice(0, 3).join('・') + (f.length > 3 ? ` ほか${f.length - 3}` : ''); }, url: 'name' }],
    ['commands.html', 'コマンド', { en: 'fx', url: 'name' }],
    ['zones.html', 'エリア', { en: r => un((r.seg.match(/<div class="c-fx">([^<]*)/) || [, ''])[1]).trim(), url: 'name', skip: r => /<a href="\/maps\//.test(r.seg.split('</div>')[0]) }],
  ];
  for (const f of fs.readdirSync(path.join(SITE, 'synth')).filter(f => /^[a-z]+\.html$/.test(f) && !/^(desynth|special)\./.test(f)).sort()) XL.push(['synth/' + f, '合成レシピ', { sub: (r, h1) => h1.replace(/のレシピ$/, '') + ' ' + (r.seg.match(/^<div class="c-lv">([^<]*)/) || [, ''])[1], url: 'id' }]);
  for (const [f, kind, o] of XL) {
    const p = path.join(SITE, f); if (!fs.existsSync(p)) continue;
    const html = fs.readFileSync(p, 'utf8'), h1 = un(pick(html, /<h1>([^<]*)/).trim());
    const seen = new Set();
    for (const r of readRows(html)) {
      if (blank(r.ja) || r.ja === 'unknown' || r.ja === '（未使用）' || (o.skip && o.skip(r))) continue;
      if (o.url === 'id' && r.id == null) continue;
      const pick2 = v => typeof v === 'function' ? v(r, h1) : v === 'band' ? r.band : v ? r[v] || '' : '';
      const en = pick2(o.en), sub = pick2(o.sub);
      const key = r.ja + '|' + (o.url === 'id' ? r.id : ''); if (seen.has(key)) continue; seen.add(key);
      xrows.push([2, o.url === 'id' ? `${f}#r-${encodeURIComponent(r.id)}` : `${f}#n-${encodeURIComponent(r.ja)}`, r.ja, en === r.ja ? '' : en, kindOf(kind), sub]);
    }
  }
  // モンスターの系統（mob/◯◯.html）。前の呼び名（ラビットなど）と英語でも見つかるように
  { const p = path.join(SITE, 'mob', 'index.html');
    if (fs.existsSync(p)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/<div class="c-n"><a href="[^"]*?(mob\/[a-z_]+\.html)">([^<]+)<\/a><small>([^<]*)<\/small><\/div><div class="c-fx">([\s\S]*?)<\/div>/g)) xrows.push([2, m[1], un(m[2]), [un(m[3]), ...[/（/.test(m[2]) ? '' : un(m[2]), ...un(m[3]).split('・').filter(x => /[ぁ-んァ-ヶ一-龥]/.test(x))].filter(Boolean).map(x => x + '族')].filter(Boolean).join('・'), kindOf('モンスターの系統'), un(m[4].replace(/<[^>]+>/g, ''))]);
    if (fs.existsSync(p)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/<a href="#(eco-\d+)" data-band="([^"]+)">[^<]*<span>(\d+)<\/span>/g)) if (!/人|そのほか/.test(m[2])) xrows.push([2, 'mob/index.html#' + m[1], un(m[2]) + '類', '', kindOf('モンスターの系統'), m[3] + '系統']); }
  // お店（地図のページの「お店で買える物」の店の名前。NPCの名前は英語のまま）→ 地図のページのその店へ（#n-）
  { const mD = path.join(SITE, 'maps'), zF = path.join(ctx.ROOT, 'data', 'zones.lua');
    if (fs.existsSync(mD)) { const Z = fs.existsSync(zF) ? readLua(zF) : new Map();
      for (const f of fs.readdirSync(mD).sort()) {
        const z = /^(\d+)\.html$/.exec(f); if (!z) continue;
        const html = fs.readFileSync(path.join(mD, f), 'utf8');
        // 「セルビナ 釣り」「マウラ 釣れる魚」：地図のページの「釣れる物」の節へ（2026-12-31。前は称号や別の品だけだった）
        { const zn = ((Z.get(+z[1]) || {}).ja || '').replace(/^unknown$/, '');
          if (zn && html.includes('<h3 id="fish">')) xrows.push([2, `maps/${f}#fish`, zn + 'で釣れる物', ['釣り', '釣り場', '釣れる魚', '釣れる場所', '魚'].map(w => zn + w).join('・'), kindOf('地図'), '']); }
        const i = html.search(/<h3[^>]*>お店で買える物/); if (i < 0) continue;
        const end = html.indexOf('<h3', i + 4), part = html.slice(i, end < 0 ? undefined : end);
        const zj = ((Z.get(+z[1]) || {}).ja || '').replace(/^unknown$/, '');
        const seen = new Set();
        for (const m of part.matchAll(/<h4>([^<]+)([\s\S]*?)<\/h4>/g)) {
          const n = un(m[1]).trim(); if (!n || seen.has(n)) continue; seen.add(n);
          const sm = [...m[2].matchAll(/<small>([^<]*)<\/small>/g)].map(x => un(x[1]).replace(/^\(([A-Z]-\d+)\)$/, '$1'));
          xrows.push([2, `maps/${f}#n-${encodeURIComponent(n)}`, n, '', kindOf('お店'), [zj, ...sm].filter(Boolean).join('・')]);
        }
      } } }
  // モンスター（ドロップの元 data/mobs.json の名前。NMは上の「NM」で出しているので外す）→ そのエリアの地図のページ（無ければエリアの一覧）
  { const mF = path.join(ctx.ROOT, 'data', 'mobs.json'), zF = path.join(ctx.ROOT, 'data', 'zones.lua');
    if (fs.existsSync(mF)) {
      const M = ctx.mobsData || JSON.parse(fs.readFileSync(mF, 'utf8')), Z = fs.existsSync(zF) ? readLua(zF) : new Map();
      const mn = ctx.mobName; // 元データの印（past・M など）が検索の候補に出ていたので、ここも整えた名前にする（12/26）
      const nm = new Set(); for (const [z, l] of Object.entries(M.nms || {})) for (const n of l) nm.add(z + '|' + mn(n));
      for (const [, n, zs] of M.roe || []) for (const z of zs) nm.add(z + '|' + mn(n));
      const all = new Map();
      for (const l of Object.values(M.drops || {})) for (const [n0, z] of l) { const n = mn(n0), k = z + '|' + n; if (!nm.has(k) && !all.has(k)) all.set(k, [z, n]); }
      for (const [, [z, n]] of [...all].sort()) {
        const zj = ((Z.get(+z) || {}).ja || '').replace(/^unknown$/, ''); if (!zj) continue;
        xrows.push([2, fs.existsSync(path.join(SITE, 'maps', z + '.html')) ? `maps/${z}.html` : 'zones.html', n, '', kindOf('モンスター'), zj]);
      }
    } }
  const cmp = (a, b) => a[2].localeCompare(b[2], 'ja') || String(a[1]).localeCompare(String(b[1]));
  rows.sort(cmp); xrows.sort(cmp);
  // 種類ごとの件数（build.mjs の歯止めに使う）
  const counts = {}; for (const r of [...rows, ...xrows]) { const k = r[0] === 0 ? '装備・アイテム' : r[0] === 1 ? '魔法' : kinds[r[4]]; counts[k] = (counts[k] || 0) + 1; } // 装備・アイテム・魔法は分類の名前が変わっても止まらないよう、まとめて数える
  // 読み（2026-12-15）：漢字を含む名前の後ろに読み（カタカナ）を足す → r[6]。「しんせつ」で称号「親切」が出る。作り方は src/yomi.mjs・直し表は src/yomi_fix.json
  if (ctx.yomi) for (const r of [...rows, ...xrows]) { const y = ctx.yomi(r[2]); if (y) { r[6] = y; counts['読み'] = (counts['読み'] || 0) + 1; } }
  // モンスター・NMの英語名に、単語ごとのカタカナの読みを足す（2026-12-19。「ゴブリン」「ヤグード」で出る）→ r[6]。辞典の読み（r[3]）がある物には付けない
  // 読みはクロドが付けた物なので画面には出さず、当たりにだけ使う。並びは src/find.js で名前に当たった物より下にする
  { const W = JSON.parse(fs.readFileSync(path.join(ctx.ROOT, 'src', 'mob_words.json'), 'utf8')), kM = new Set(['NM', 'NM（エミネンス）', 'モンスター'].map(kindOf));
    const mobYomi = n => {
      let hit = 0; const alt = [];
      const out = n.toLowerCase().split(/\s+/).map(w => { const w1 = Object.hasOwn(W, w) ? w : w.replace(/'/g, ''), v = Object.hasOwn(W, w1) && W[w1]; if (!v) return w; hit++; const [a, ...b] = v.split('/'); alt.push(...b); return a; }).join('');
      return hit ? [out, ...alt].join('/') : '';
    };
    for (const r of [...rows, ...xrows]) if (r[0] === 2 && kM.has(r[4]) && !r[3] && !r[6] && /^[\x20-\x7e]+$/.test(r[2])) { const y = mobYomi(r[2]); if (y) { r[6] = y; counts['モンスターの読み'] = (counts['モンスターの読み'] || 0) + 1; } } }
  // 「胴 ヘイスト」のように部位（ジョブ）と性能で打った時の行き先（src/find.js の withStat）。[ページ名, 名前, 性能の鍵, 並びの向き（いつもと逆の時だけ）, 呼び名, {部位: その性能が付く装備があるジョブの印}]（2026-12-30）
  const st = [], itemsFile = path.join(SITE, 'items.json');
  if (fs.existsSync(itemsFile)) {
    const { meta, rows: its } = JSON.parse(fs.readFileSync(itemsFile, 'utf8')), at = new Map(meta.stats.map(([n], i) => [n, i])), by = new Map();
    for (const r of its) if (r[9] && r[13] >= 0) for (const p of r[9].split(',')) { const [i, v] = p.split(':').map(Number); if (!v) continue; const k = i + (v < 0 ? '-' : '+'), m = by.get(k) || by.set(k, {}).get(k), c = meta.cats[r[13]][0]; m[c] = (m[c] || 0) | r[4]; }
    const MORE = { 'damage-taken': '被ダメ', 'magic-burst': 'MB・マジバ', critical: 'クリティカル・クリ', 'critical-damage': 'クリダメ', 'ws-damage': 'WSダメ', 'enmity-down': '敵対心マイナス', 'movement': '足早' }, NO = new Set(['レジスト', 'アクアベール']);
    for (const [slug, k, ja, , dir, al] of STAT_PAGES) {
      const i = at.get(k), m = i == null ? null : by.get(i + (dir < 0 ? '-' : '+')); if (!m) continue;
      const names = [ja, k.replace(/%$/, ''), ...al.split('・'), ...(MORE[slug] || '').split('・')].filter(x => x && !NO.has(x));
      st.push([slug, ja, k, (dir < 0) === !!meta.stats[i][2] ? '' : dir < 0 ? 'asc' : 'desc', [...new Set(names.flatMap(x => [x, x.replace(/(?:効果)?(?:装備|アップ|ダウン|ブースト)$/, '')]))].filter(Boolean).join('・'), m]);
    }
  }
  // zs：地図のページにある節の id（「クフィム島 天候」「バルクルム砂丘 隣」で、その節へ飛ばすため。find.js の areaTo。2026-12-31）
  const zs = {}; { const d = path.join(SITE, 'maps'); if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (/^\d+\.html$/.test(f)) zs[f.slice(0, -5)] = [...fs.readFileSync(path.join(d, f), 'utf8').matchAll(/<h3[^>]* id="([a-z]+)"/g)].map(m => m[1]).join(','); }
  // fm：名声のページの「地域-ランク」ごとの件数（「サンドリア 名声 4」で、その行へ飛ばすため。find.js の fameTo。2026-12-31）
  const fm = {}; { const f = path.join(SITE, 'fame.html'); if (fs.existsSync(f)) for (const m of fs.readFileSync(f, 'utf8').matchAll(/ id="need(\d-\d)"><div class="c-n">ランク\d<br><small>(\d+)件/g)) fm[m[1]] = +m[2]; }
  fs.writeFileSync(path.join(SITE, 'find.json'), JSON.stringify({ kinds, rows, x: xrows.length, st, zs, fm }));
  fs.writeFileSync(path.join(SITE, 'find-x.json'), JSON.stringify({ kinds, rows: xrows, al: ctx.yomi ? aliasYomi([...rows, ...xrows], kinds, st, ctx.yomi, fs.readFileSync(path.join(ctx.ROOT, 'src', 'find.js'), 'utf8')) : '' })); // al＝呼び名の読み（src/yomi.mjs の aliasYomi）
  fs.copyFileSync(path.join(ctx.ROOT, 'src', 'find.js'), path.join(SITE, 'find.js'));
  const total = rows.length + xrows.length;

  fs.writeFileSync(path.join(SITE, 'find.html'), head(`名前で探す（装備・アイテム・魔法・称号・クエストなどDBの全項目）｜${SITE_SHORT}`,
    `FF11の装備・アイテム・魔法・だいじなもの・WS・アビリティ・クエスト・ミッション・称号・NM・モンスター・お店・合成レシピなど${total.toLocaleString()}件を、名前の一部（日本語・英語・ひらがな・漢字の読み）で探せます。`, `${ORIGIN}/find.html`)
    + `<main class="wide finder"><p class="crumb"><a href="${BASE}">トップ</a> › 名前で探す</p><h1>名前で探す</h1>
<p class="lead">装備・アイテム・魔法・クエスト・敵・${mi('地図', 'エリア')}など、${total.toLocaleString()}件から名前の一部で探します。ひらがな・カタカナ・英語のどれでも探せます。</p>
<form class="findbig" action="${BASE}find.html" method="get" role="search"><input id="fq" name="q" type="search" placeholder="例：モグスーツ、ニャメ、ケアル、トラバーサー石、fire crystal" autocomplete="off" autofocus><button type="submit">探す</button></form>
<details class="abmore"><summary>探し方のこつ</summary><ul>
<li>漢字の名前は、読みのひらがなでも出ます（例：「しんせつ」→称号「親切」）。</li>
<li>空白で区切ると、すべてを含む物だけ出ます（例：「ニャメ 胴」）。</li>
<li>分類や場所、ストーリーの名前でもまとめて出せます（例：「プロマシア」「バストゥーク クエスト」「白魔法 ケアル」）。</li>
<li>英語の名前のモンスターも、多くはカタカナで出ます（例：「ゴブリン」「ヤグード」）。NMはゲームの中と同じ英語の名前で探せます（例：「Jack」「西ロンフォール NM」）。エミネンス・レコードで倒す相手のNMは「エミネンス」で出ます。</li>
<li>このサイトの一覧やジョブのページも、名前や呼び名で出ます（例：「ジョブポイント」「メリポ」「宝箱」「BCNM」）。</li>
<li>結果が多い時は、分類のボタンで種類ごとに絞れます。</li></ul></details>
<div id="fkinds" class="chips"></div>
<p id="fcount" class="count"></p>
<div id="fres" class="tbl find"></div>
<noscript><p>名前で探すにはJavaScriptが要ります。</p></noscript>
</main>` + foot);
  return { count: total, counts, urls: [`${ORIGIN}/find.html`] };
}
