// 名前で探す：上の検索窓（候補を出す）と find.html（全部の結果）
(() => {
  const BASE = '/';
  let data = null, loading = null;
  const more = []; // find-x.json（称号・メリポ・状態・モンスターの技・お店・モンスター・合成レシピなど）が届いた時に出し直す先
  const prep = d => d.rows.forEach(r => { r.k = norm(r[2]); r.e = norm(r[3]); r.y = r[6] ? norm(r[6]) : ''; /* r.y＝漢字の名前の読み（作る時に src/yomi.mjs で付けた物） */ r.m = r[0] === 2 && /^(NM|NM（エミネンス）|モンスター)$/.test(d.kinds[r[4]]); /* r.m＝読みが単語ごとに付けた物（src/mob_words.json） */ r.s = r[0] === 2 ? norm(r[5]) + (d.kinds[r[4]] === 'エリア情報' ? '地図' : '') : ''; /* 「ジタ 地図」と打つ人にも、エリアのページを出す */ r.g = r[0] === 2 && /^(ページ|地図|エリア情報)$/.test(d.kinds[r[4]]) ? String(r[3] || '').split('・').map(norm) : r.m && String(r[3]).includes('／') ? r[3].split('／').map(norm) : null; /* NMは「ゲンブ／玄武」のように「／」で区切った呼び名（src/find.mjs の NM_ALT） */ }); // r.s＝場所・ストーリー（クエスト・ミッション・だいじなものの分類）
  const load = () => loading || (loading = fetch(BASE + 'find.json').then(r => r.json()).then(d => {
    prep(d); data = d;
    // 残りの項目は後から読んで足す（最初の結果を早く出すため。読めなくても find.json の分は使える）
    if (d.x) fetch(BASE + 'find-x.json').then(r => r.json()).then(x => { prep(x); data.kinds = x.kinds; data.rows = data.rows.concat(x.rows); data.al = x.al; data.full = true; more.forEach(f => f()); }).catch(() => {});
    else data.full = true;
    return data;
  }));
  // ひらがな→カタカナ、全角英数→半角、大文字→小文字、空白・中黒などは無視（打った語・名前・読みを同じ形にそろえて比べる）
  const norm = s => (s || '').normalize('NFKC').toLowerCase()
    .replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .replace(/[\s・'’\-]/g, '');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const url = r => BASE + (r[0] === 2 ? r[1] : (r[0] === 1 ? 'spell/' : 'item/') + r[1] + '.html');
  // （左右とも、ひらがなはカタカナで書く。norm の後で比べるため）打った語がちょうどこれなら、ゲーム内の名前に読み替える（2026-12-16。元の語は名前の中に1件も無い物だけ）
  const SAME = { 黒カレー: 'ブラックカレー', 赤カレー: 'レッドカレー', 黄カレー: 'イエローカレー', 緑カレー: 'グリーンカレー', ミンナノウラミ: 'ミンナノ怨ミ', 百裂拳: '百烈拳', 精霊印: '精霊ノ印', リポップ: 'リスポーン', エンプレスヘアピン: '姫帝羽虫ノ髪飾リ', エンペラーヘアピン: '皇帝羽虫ノ髪飾リ', プラチナ鉱: '白金鉱', プラチナ鉱石: '白金鉱', 七色ノ光: '7色ノ光', 鉄鉱石: '鉄鉱', ビクスマ: 'ビクトリースマイト', レタス: 'レッドロータス', ラススタ: 'ラストスタンド', スタダ: 'スターダイバー', スチサイ: 'スチールサイクロン', 強化時間: '強化魔法ノ効果時間', 合成上ゲ: '合成スキル', 釣リ上ゲ: '釣リ', エクイップセット: 'equipset', レイセントウ: '醴泉島', モクシャ2: 'モクシャii', チョコボ免許: 'チョコボ乗リ免許証', 得tp: 'ストアtp', 属性帯: '輪ノ帯', 寿司: 'スシ', ワープリング: 'デジョンリング', ワイドスキャン: '広域スキャン', サポジョブ: 'サポートジョブ', 風水師: '風水士', 盗ム: 'ヌスム', 園芸: '栽培', 天気: '天候', 治ス: '治シ方', 治シカタ: '治シ方', カブト虫: '甲虫', オデッセイ: 'オデシー', クリスマス: '星芒祭', アマントローブ: 'a.m.a.n.トローブ', ドリームハット: 'ドリームキャップ',
    // 2026-12-25：用語辞典の記事名3.9万語で試して0件だった略した言い方
    炎クリ: '炎ノクリスタル', 火クリ: '炎ノクリスタル', 氷クリ: '氷ノクリスタル', 風クリ: '風ノクリスタル', 土クリ: '土ノクリスタル', 雷クリ: '雷ノクリスタル', 水クリ: '水ノクリスタル', 光クリ: '光ノクリスタル', 闇クリ: '闇ノクリスタル',
    炎エレ: 'fireelemental', 火エレ: 'fireelemental', 氷エレ: 'iceelemental', 風エレ: 'airelemental', 土エレ: 'earthelemental', 雷エレ: 'thunderelemental', 水エレ: 'waterelemental', 光エレ: 'lightelemental', 闇エレ: 'darkelemental',
    炎マニューバ: 'ファイアマニューバ', 火マニューバ: 'ファイアマニューバ', 氷マニューバ: 'アイスマニューバ', 風マニューバ: 'ウィンドマニューバ', 土マニューバ: 'アースマニューバ', 雷マニューバ: 'サンダーマニューバ', 水マニューバ: 'ウォータマニューバ', 光マニューバ: 'ライトマニューバ', 闇マニューバ: 'ダークマニューバ', 時間pop: '時間ポップ', コンクエスト: 'コンクェスト', 家具: '調度品',
    // 2026-12-25：プレイヤーの略した言い方で0件だった物
    デュナd: 'デュナミスd', オナーマーチ: '栄典ノ戴冠マーチ', '4神': '四神', 炎杖: 'ファイアスタッフ', 氷杖: 'アイススタッフ', 風杖: 'ウィンドスタッフ', 土杖: 'アーススタッフ', 雷杖: 'サンダースタッフ', 水杖: 'ウォータスタッフ', 光杖: 'ライトスタッフ', 闇杖: 'ダークスタッフ',
    // 2026-12-31：書き方の違いと言い間違いで0件だった物（ゲーム内の名前は ファヴニル・カトブレパス・皇国軍戦績）
    ファフニール: 'ファヴニル', カトゥルブレパス: 'カトブレパス', 帝国戦績: '皇国軍戦績',
    // 2026-12-31：釣りと合成の役で0件だった書き方（ゲーム内の名前は 恵比寿釣竿・複合素材の竿・グラスロッド・エボニー原木・龍の血・イワシダンゴ）
    エビス釣竿: '恵比寿釣竿', エビスノ釣竿: '恵比寿釣竿', ルーシャン釣竿: '太公望ノ釣竿', コンポジット釣竿: '複合素材ノ竿', グラスファイバー釣竿: 'グラスロッド', カーボン釣竿: 'カーボンロッド', 黒檀原木: 'エボニー原木', 黒檀材: 'エボニー材', 竜ノ血: '龍ノ血', クモノ網: '蜘蛛ノ網', イワシ団子: 'イワシダンゴ', エビ団子: 'エビダンゴ', マス団子: 'マスダンゴ', 虫団子: '虫ダンゴ', ミミズ: 'ワーム',
    // 2026-12-31：帰って来た人・ソロの人の役で0件だった略した言い方と言い間違い
    マスレベ: 'マスターレベル', 連盟軍戦績: '連合軍戦績', 経験値リング: '専心', ハイレベルミッションbf: '上位ミッションbf', レムノ物語: 'レム物語', 真界スカーム: 'アルビオンスカーム', テンショドー: '天晶堂' };
  // 「アトルガンクエスト」→「アトルガン クエスト」、「ギフト(青魔道士)」→「ギフト 青魔道士」のように、続けて書いた分類や括弧の所で語を分けて探し直す（0件の時だけ。2026-12-25）
  const split = q => q.normalize('NFKC').replace(/[()/【】『』「」]+/g, ' ').split(/\s+/).map(w => w.replace(/^サポ[戦モ白黒赤シナ暗獣吟狩侍忍竜召青コカか踊学風剣]$/, 'サポートジョブ').replace(/^(.{2,})(クエスト|ミッション|スキル上げ|スキル|レシピ|装備|地図|NM|打ち直し|連携)$/, '$1 $2')).filter(Boolean).join(' ');
  // 空白で区切った語をすべて含む物。分類の名前（「胴」「白魔法」など）にも当たる
  // 0件の時だけ、カタカナの書き方のゆれをそろえて探し直す（シームルグ→シムルグ、バルクルム→ヴァルクルム。2026-12-17）：ヴ→バ行・小さい字→大きい字・「ー」「ッ」は無視
  const loose = s => s.replace(/[ァィゥェォャュョヮッ]/g, c => String.fromCharCode(c.charCodeAt(0) + 1)).replace(/ヴア/g, 'バ').replace(/ヴイ/g, 'ビ').replace(/ヴエ/g, 'ベ').replace(/ヴオ/g, 'ボ').replace(/ヴ/g, 'ブ').replace(/[ーツ]|[^\p{L}\p{N}]/gu, ''); // 「+1」の + や「：」「【】」も無視。「ッ」は「ツ」と打つ人もいるので、両方外す（2026-12-26）
  let near = ''; // 直前の結果が探し直した物なら、その断り書き
  const searchNear = q => {
    const words = q.split(/[\s　]+/).map(norm).filter(Boolean).map(loose);
    if (!words.length || words.some(w => !w) || !words.some(w => w.length > 2 && /[ァ-ヶ]/.test(w) || w.length > 3 && /[一-龠]/.test(w))) return []; // カタカナを含む3文字以上か、漢字を含む4文字以上の語がある時だけ（英数字や「+1」が混じってもよい。2026-12-26。前は全部カタカナの語だけで、装備の名前の多くに効かなかった）
    const out = [];
    for (const r of data.rows) {
      if (r.l == null) r.l = [r.k, r.e, r.y].map(loose).join('|');
      if (words.every(w => r.l.includes(w))) out.push(r);
    }
    return out.sort((x, y) => x.l.length - y.l.length || x[2].localeCompare(y[2], 'ja'));
  };
  // 0件の時、後ろの数字を段階（ローマ数字・壱弐参）に読み替える（ケアル4→ケアルIV、空蝉3→空蝉の術:参、メヌエット5→猛者のメヌエットV。2026-12-17）
  const ROMA = ['', '', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix'], KAN = ['', '壱', '弐', '参'];
  const searchNum = q => {
    const words = q.split(/[\s　]+/).map(norm).filter(Boolean), num = words.filter(w => /^[^0-9]{2,}[1-9]$/.test(w));
    if (num.length !== 1) return [];
    const base = num[0].slice(0, -1), n = +num[0].slice(-1), rest = words.filter(w => w !== num[0]).join(' ');
    const end = new RegExp('(?:' + [n > 1 ? '[^ivx]' + ROMA[n] : '', KAN[n] ? ':' + KAN[n] : ''].filter(Boolean).join('|') + ')$');
    return exact(base + ' ' + rest).filter(r => r.k.includes(base) && end.test(r.k));
  };
  // それでも0件の時、後ろの「一覧」「装備」などを外して探し直す（フェイス一覧→フェイス、オデシー装備→オデシー。2026-12-17）
  // 「ブロンズスピア 使い道」「鉄鉱石 採掘」「岩塩 店」：品の名前の後ろに付けた用事の語も外す。1語目がこれだけの時（「採掘 おすすめ」など）は残す（2026-12-31。前は0件だった）
  const USE = /の?(?:使い道|使いみち|用途|(?<!合成)素材|材料|分解|何に使う|釣れる(?:魚|物|もの)|何が釣れる|釣り|釣り場|採掘|伐採|収穫|掘れる(?:場所|所)|取れる(?:場所|所)|入手先|売ってる(?:所|場所|人|物|店)?|売値|値段|いくら.*|^店|増やす)$/;
  // 「アンバス ソロ」「金策 99」「マクロ 書き方」：2語目より後ろの、ページの名前に付かない添え言葉を外す（0件の時だけ。1語目は外さない。2026-12-31）
  // 「ページ」の行の下の字：探すための呼び名（復帰・復帰者・復帰後…）が何行も出ていたので、節はページの名前だけ、ページは頭の少しだけにする（2026-12-31）
  const subOf = r => { const s = r[3] || ''; if (data.kinds[r[4]] !== 'ページ' || s.length <= 34) return s; if (r[1].includes('#')) return s.slice(s.lastIndexOf('・') + 1); const c = s.lastIndexOf('・', 32); return s.slice(0, c > 8 ? c : 32) + '…'; };
  const SOE = /^(?:ソロ|ソロで|一人で?|1人で?|99|復帰|復帰者|今月|方法|やり方|書き方|開通|戦い|戦い方|欲しい|攻略|報酬|低レベル|高い|トリガー|解除|対策|[vV]\d{1,2})$/;
  const bare = q => q.split(/[\s　]+/).filter((w, i) => !i || !SOE.test(w)).join(' ');
  const cut = q => q.split(/[\s　]+/).map((w, i) => { const v = w.replace(USE, ''); return i || v.length > 1 ? v : w; }).map(w => w.replace(/の?(?:一覧|装備|装束|防具|武器|ウェポン|シリーズ|入手方法|取得方法|おすすめ|オススメ|最強|最速|早見表|使い方|取り方|集め方|覚え方|乗り方|上げ方|作り方|買い方|行き方|倒し方|始め方|増やし方|稼ぎ方|ため方|貯め方|出し方|付け方|登録|交換品?|売っている(?:所|場所|人)?|ドロップ|どこで.*|どこ|(?<=.)ラーニング先?|習得|受け方|借り方|借りる|エサ|餌|とは|入手|解放|進め方|場所|入り方|覚えるレベル|習得レベル|つなぎ方|突き方|仕組み|(?<=トリガー)アイテム|落とす(?:物|もの|アイテム)?|落とし物|買う|に乗る|(?<=..)系|(?:の?効果)?アップ|(?<=..|^)修正)$/, '')).filter(Boolean).join(' ');
  // 「シーフ 耳」「忍者の頭装備」のように、ジョブと部位だけの時は、絞り込んだ一覧への行き先を1番目に出す（2026-12-30。前は0件だった）
  const GJ = [['戦士'], ['モンク'], ['白魔道士', '白魔'], ['黒魔道士', '黒魔'], ['赤魔道士', '赤魔'], ['シーフ'], ['ナイト'], ['暗黒騎士', '暗黒'], ['獣使い'], ['吟遊詩人', '詩人'], ['狩人'], ['侍'], ['忍者'], ['竜騎士'], ['召喚士'], ['青魔道士', '青魔'], ['コルセア'], ['からくり士', 'からくり'], ['踊り子'], ['学者'], ['風水士', '風水'], ['魔導剣士', '魔剣']];
  const GP = { head: ['頭'], neck: ['首'], ear: ['耳', 'ピアス', 'イヤリング'], body: ['胴'], hands: ['両手', '手'], ring: ['指', '指輪', 'リング'], back: ['背', 'マント'], waist: ['腰'], legs: ['両脚', '脚'], feet: ['両足', '足'], shield: ['盾'], ammo: ['矢弾'], dagger: ['短剣'], sword: ['片手剣'], gsword: ['両手剣'], h2h: ['格闘', '格闘武器'], axe: ['片手斧'], gaxe: ['両手斧'], scythe: ['両手鎌', '鎌'], polearm: ['両手槍', '槍'], katana: ['片手刀'], gkatana: ['両手刀', '刀'], club: ['片手棍'], staff: ['両手棍', '杖', '両手杖'], archery: ['弓術', '弓'], marksmanship: ['射撃', '銃'], throwing: ['投てき'], string: ['弦楽器'], wind: ['管楽器'], handbell: ['風水鈴', 'ハンドベル'], grip: ['グリップ'] }; // 武器の種類は 2026-12-31 に全部足した（「侍 両手刀」「コルセア 銃」が0件だった）
  // 「忍者 クエスト」「侍になりたい」「戦士 AF」：ジョブのページのクエストの節・ジョブ専用装束の一覧へ（2026-12-31。前は神器のクエストや称号が先に出るか、0件だった）
  const JF = ['war', 'mnk', 'whm', 'blm', 'rdm', 'thf', 'pld', 'drk', 'bst', 'brd', 'rng', 'sam', 'nin', 'drg', 'smn', 'blu', 'cor', 'pup', 'dnc', 'sch', 'geo', 'run'];
  const jobTo = q => {
    const s = norm(q);
    for (const [i, js] of GJ.entries()) for (const j0 of js) { const j = norm(j0); if (!s.includes(j)) continue;
      const w = s.replace(j, '').replace(/^ノ|ノ$/g, ''), kind = data.kinds.indexOf('ページ');
      if (/^(?:(?:ジョブ|af|アーティファクト)?ノ?クエスト|ノ?(?:取リ方|取得|ナリ方|解放|出シ方)|ニナ(?:リタイ|ルニハ|ル|ル方法))$/.test(w)) return [2, `job/${JF[i]}.html#jb-qu`, `${js[0]}のクエスト`, `ジョブの取得・${js[0]}専用の装備がもらえるクエスト`, kind, ''];
      const a = /^(af|アーティファクト|レリック装束|レリック防具|エンピリアン装束|エンピ装束|専用装束|専用装備)(?:装束|装備|防具)?$/.exec(w);
      if (a) return [2, 'jobsets.html' + (/^レ/.test(a[1]) ? '#relic' : /^エ/.test(a[1]) ? '#empyrean' : /^専/.test(a[1]) ? '' : '#af'), 'AF・レリック・エンピリアン装束の一覧（ジョブ専用装束）', `${js[0]}の分も、この一覧にあります`, kind, '']; }
    return null;
  };
  const gear = q => {
    const s = norm(q).replace(/ノ?(?:装備|防具)$/, '');
    for (const [i, js] of GJ.entries()) for (const j0 of js) { const j = norm(j0); if (!s.includes(j)) continue;
      for (const c in GP) for (const p0 of GP[c]) { const p = norm(p0); if (s === j + p || s === j + 'ノ' + p || s === p + j) return [2, `search.html?job=${i + 1}&cat=${c}`, `${js[0]}が装備できる「${GP[c][0]}」の一覧`, '性能・Lvで絞る・並べ替える・比べる', data.kinds.indexOf('ページ'), '']; } }
    return null;
  };
  // 「指輪 おすすめ」「背中 装備」のように、部位だけに「おすすめ」などを付けた語：その部位の装備一覧を1番目に（2026-12-30。前は0件か、同じ字を含む別の物が先に出ていた）
  const part = q => {
    const m = /^(.+?)ノ?(?:オススメ|候補|装備|防具)(?:ノ?(?:オススメ|候補|一覧))?$/.exec(norm(q)), c = m && (m[1] === '背中' ? 'back' : Object.keys(GP).find(c => GP[c].some(p => norm(p) === m[1])));
    return c ? data.rows.find(r => r[1] === `list/${c}.html`) : null;
  };
  // 「胴 ヘイスト」「侍のストアTP装備」「シーフ 耳 DA」のように、性能と、部位かジョブ：その性能が大きい順の一覧へ（2026-12-30。前は0件だった）。data.st は src/find.mjs が作る
  let parts = null;
  const withStat = q => {
    if (!data.st) return null;
    if (!parts) { const longer = (a, b) => b[0].length - a[0].length, seen = new Set();
      parts = [GJ.flatMap((js, i) => js.map(j => [norm(j), i + 1])).sort(longer), Object.entries(GP).flatMap(([c, ps]) => ps.map(p => [norm(p), c])).sort(longer),
        data.st.flatMap(s => s[4].split('・').map(n => [norm(n), s])).filter(([n]) => n && !seen.has(n) && seen.add(n)).sort(longer)]; } // 同じ呼び名は先の物（「敵対心」だけなら敵対心アップ）
    const cutUp = (s, u) => { // s を ジョブ・部位・性能（それぞれ1つまで。順番は自由）に余りなく分ける
      if (!s) return u;
      for (let i = 0; i < 3; i++) if (u[i] == null) for (const [n, v] of parts[i]) if (s.startsWith(n)) { const w = u.slice(); w[i] = v; const r = cutUp(s.slice(n.length).replace(/^(?:ガ付ク|付キ)?(?:装備|防具)?ノ?/, ''), w); if (r) return r; }
      return null;
    };
    const u = cutUp(norm(q), [null, null, null]); if (!u || !u[2] || (!u[0] && !u[1])) return null;
    const [job, cat, [slug, ja, key, dir, , m]] = u, kind = data.kinds.indexOf('ページ'), jobs = cat ? m[cat] || 0 : Object.values(m).reduce((a, b) => a | b, 0);
    const who = [job && GJ[job - 1][0], cat && '「' + GP[cat][0] + '」'].filter(Boolean).join('の');
    if (!(job ? jobs & (1 << job) : jobs)) return [2, `stat/${slug}.html`, `${ja}の装備の一覧`, `${who}には、数字で書かれた物がありません。ほかの部位・ジョブの分はこちら`, kind, ''];
    return [2, 'search.html?' + [job && 'job=' + job, cat && 'cat=' + cat, 'stat=' + encodeURIComponent(key), dir && 'dir=' + dir].filter(Boolean).join('&'), `${who}で${ja}が付く装備の一覧`, '効果の大きい順・Lvで絞る・比べる', kind, ''];
  };
  // 「ジュノ 行き方」「ノーグへの行き方」：その場所の行き方の節・その場所の地図（隣のエリアとワープがある）・移動手段のまとめ、の順に出す（2026-12-30。前は同じ字を含むミッションなどが先に出ていた）
  const way = q => {
    const m = /^(.+?)(?:ヘ)?ノ?(?:行キ方|イキ方|行ク方法|行ケナイ)$/.exec(norm(q)); if (!m) return null;
    const w = m[1], z = { トゥーリア: 'ルオンノ庭', 空: 'ルオンノ庭', 海: 'アルタユ', ルモリア: 'アルタユ', 裏世界: 'デュナミス', 裏: 'デュナミス' }[w] || w, isMap = r => r[0] === 2 && /^maps\/\d+\.html$/.test(r[1]), top = data.rows.find(r => r[1] === 'travel.html');
    const maps = data.rows.filter(r => isMap(r) && r.k.includes(z)).sort((x, y) => (y.k === z) - (x.k === z) || (y.k.startsWith(z)) - (x.k.startsWith(z)) || x.k.length - y.k.length);
    const sec = data.rows.filter(r => String(r[1]).startsWith('travel.html#') && r.g && r.g.some(g => g.endsWith('ノ行キ方') && g.startsWith(w)));
    if (!maps.length && !sec.length) return null;
    return [...new Set([...sec, ...maps, top, ...exact(q)].filter(Boolean))];
  };
  // 「釣りスキル 30」「裁縫 スキル 50」「調理スキル 上げ方」：そのスキルで釣る魚・作る品の一覧を1番目に（2026-12-31。前は0件か、同じ字を含む別の物だった）
  const craft = q => {
    const m = /^(釣リ|木工|鍛冶|彫金|裁縫|革細工|骨細工|錬金術|調理)ノ?スキル(?:上ゲ)?(?:(?:lv|レベル)?\d{1,3}(?:カラ|マデ|以上)?|上ゲ方|何ヲ(?:釣ル|作ル))$/.exec(norm(q));
    return m ? data.rows.find(r => m[1] === '釣リ' ? r[1] === 'fishing.html' : r.k === m[1] + 'ノスキル上ゲ') : null;
  };
  // 「セルビナ 釣れる魚」「黒鯛 釣り場」：「釣り」に読み替えて、釣りの一覧の行を探す（0件の時だけ。エサの名前の時は、エサの品のページへ。2026-12-31）
  const fish = q => q.split(/[\s　]+/).map(w => w.replace(/^(?:釣れる(?:魚|物|もの|場所|所)|何が釣れる|釣り場)$/, '釣り')).join(' ');
  // 「ゴブリン 弱点」「カニ 耐性」「ボム リンク」：敵の種類のページの、その節へ（2026-12-31。前は0件だった）。mob()＝種類の名前か呼び名から、そのページの行
  const MOBN = { カニ: 'クラブ', プリン: 'フラン', 骨: 'スケルトン', ガイコツ: 'スケルトン', 兎: 'ウサギ', 鳥: '死鳥', 虎: '剣虎', トラ: '剣虎', 羊: '大羊', ヒツジ: '大羊', 悪魔: 'デーモン', 木: '樹人', カブトムシ: '甲虫', クワガタ: '鍬形', クモ: 'スパイダー', 蜘蛛: 'スパイダー', サカナ: 'プギル', 魚: 'プギル', タコ: '頭足', ミミズ: 'ワーム', カエル: 'トード', ハエ: 'フライ', テントウムシ: 'レディバグ', 竜: 'ドラゴン', カマキリ: 'マンティス', ハチ: '蜂', ヒル: 'リーチ', 幽霊: 'ゴースト' };
  let mobs = null, mobsN = 0; // find-x.json は後から足されるので、行の数が変わったら作り直す
  const mob = w => { if (!mobs || mobsN !== data.rows.length) { mobs = new Map(); mobsN = data.rows.length; for (const x of data.rows) if (/^mob\/[^#]*\.html$/.test(x[1])) for (const g of [x.k, ...(x.g || [])]) if (!mobs.has(g)) mobs.set(g, x); } const n = w.replace(/(?<=.)族$/, ''); return mobs.get(n) || mobs.get(norm(MOBN[n] || '')) || null; };
  const mobTo = q => {
    const m = /^(.+?)ノ?(弱点(?:属性|武器)?|弱イ属性|効ク属性|耐性|属性耐性|リンク(?:スル)?|感知|索敵|見ツカリ方|使ウ技|技(?:一覧)?|生息地|狩場|居場所)$/.exec(norm(q)), x = m && mob(m[1]); if (!x) return null;
    const [id, ja] = /^(?:リ|感|索|見)/.test(m[2]) ? ['detect', '見つかり方（感知）'] : /技/.test(m[2]) ? ['skill', '使う技'] : /^(?:生|狩|居)/.test(m[2]) ? ['mob', 'いるエリアとレベル'] : ['res', '弱点と耐性'];
    return [2, x[1] + '#' + id, `${x[2]}の${ja}`, `${x[2]}のページの「${ja}」`, x[4], ''];
  };
  // 「クフィム島 天候」「バルクルム砂丘 隣」「ル・ルデの庭 NPC」：地図のページの、その節へ（節のあるエリアだけ。data.zs は src/find.mjs が作る。2026-12-31。前は0件だった）
  const AREA = [[/^(?:隣|隣ノエリア|ツナガリ|繋ガリ|出口|出入リ口)$/, 'near', '隣のエリア'], [/^(?:天候|天気)$/, 'weather', '天候の出やすさ'], [/^(?:オ?店|買エル物|売ッテル物)$/, 'shops', 'お店で買える物'], [/^(?:クエスト|npc)$/, 'quests', 'クエスト'], [/^(?:nm|ノートリアスモンスター)$/, 'nms', 'NM'], [/^(?:敵|モンスター|雑魚|敵ノ?レベル)$/, 'mobs', '敵（レベル順）'], [/^(?:宝箱|カギ|鍵|箱)$/, 'chest', '宝箱'], [/^(?:ドロップ|落トス物|戦利品)$/, 'drops', '落とすアイテム'], [/^(?:ワープ|ホームポイント|hp|サバイバルガイド)$/, 'warp', 'ワープできる場所'], [/^(?:採掘|伐採|収穫)$/, 'helm', '採掘・伐採・収穫'], [/^(?:穴掘リ|チョコボ掘リ|チョコボノ穴掘リ)$/, 'dig', 'チョコボの穴掘り']];
  const areaTo = (q, some) => {
    const w = q.trim().split(/[\s　]+/).map(norm); if (w.length !== 2 || !data.zs) return null;
    const a = AREA.find(x => x[0].test(w[1])), n = SAME[w[0]] || w[0]; if (!a || n.length < 2) return null;
    const maps = data.rows.filter(r => r[0] === 2 && /^maps\/\d+\.html$/.test(r[1])), eq = maps.filter(r => r.k === n || r.g && r.g.includes(n)), now = maps.filter(r => !/s\W*$/.test(r.k)), st = now.filter(r => r.k.startsWith(n)), hd = eq.length || some ? eq : st.length ? st : now.filter(r => r.k.includes(n));
    if (hd.length !== 1) return null; // 「ジュノ」のように何か所にも当たる時は、地域の一覧などに任せる
    const r = hd[0], z = r[1].slice(5, -5); if (!(data.zs[z] || '').split(',').includes(a[1])) return null;
    return [2, r[1] + '#' + a[1], `${r[2]}の${a[2]}`, `${r[2]}のページの「${a[2]}」`, r[4], ''];
  };
  // 「名声 4」「サンドリア 名声4」「名声ランク5 ジュノ」「名声4で受けられるクエスト」：名声のページの、その地域・ランクの行へ（data.fm は src/find.mjs が作る。2026-12-31。前は0件だった）
  const TOWN = [['サンドリア', /サンドリア|サンド/], ['バストゥーク', /バストゥーク|バス/], ['ウィンダス・マウラ・カザム', /ウィンダス|ウィン|マウラ|カザム/], ['ジュノ', /ジュノ/], ['セルビナ・ラバオ', /セルビナ|ラバオ/], ['ノーグ・天晶堂', /ノーグ|天晶堂|テンショドー/], ['アドゥリン', /アドゥリン/]];
  const fameTo = q => {
    const t = q.normalize('NFKC').replace(/で?受けられる|が?必要な?|以上|クエスト|クエ|[\s　の]/g, ''), m = data.fm && /^(\D*?)名声(?:ランク|レベル|lv\.?)?(\d)(\D*)$/i.exec(t); if (!m) return null;
    const w = m[1] + m[3], g = w ? TOWN.findIndex(x => new RegExp('^(?:' + x[1].source + ')$').test(w)) : -1, ab = w === 'アビセア'; if (w && g < 0 && !ab) return null;
    const pg = data.rows.find(r => r[1] === 'fame.html'); if (!pg) return null;
    const l = TOWN.map((x, i) => [x[0], i, data.fm[i + '-' + m[2]]]).filter(x => !ab && x[2] && (g < 0 || x[1] === g));
    return l.length ? l.map(([n, i, c]) => [2, `fame.html#need${i}-${m[2]}`, `${n}の名声${m[2]}が要るクエスト`, `${c}件`, pg[4], '']) : [[2, 'fame.html#' + (ab ? 'abyssea' : g < 0 ? 'rank' : 'need' + g), ab ? 'アビセアの名声' : g < 0 ? '名声ランクと必要な点数' : `${TOWN[g][0]}の名声が要るクエスト`, ab ? 'エリアごとの確認NPCとランク' : `名声${m[2]}が要るクエストは一覧に無いので、近い所を出しています`, pg[4], '']]; // その数のクエストが無い時
  };
  // 呼び名をひらがなで打った時（「はこのかぎ」→箱のカギ、「うらうぃん」→裏ウィン）。読みの一覧は find-x.json の al（作り方は src/yomi.mjs の aliasYomi。2027-01-01）
  let al = null, alOf = null;
  const kana = n => {
    if (!data.al) return null; if (alOf !== data.al) { alOf = data.al; al = new Map(); for (const l of alOf.split('\n')) { const [y, w] = l.split('\t'), k = norm(y); al.has(k) ? al.get(k).push(w) : al.set(k, [w]); } }
    return al.get(n) || null;
  };
  // ほかの欄（装備の検索・一覧の絞り込みなど）からも、漢字の名前の読みを使えるようにする（2027-01-01）。need＝ひらがなで打たれた時だけ読み込み、済んだら f を呼ぶ。of＝名前の読み（読み込む前は ''）
  let ym = null, yl = null;
  window.vdbY = {
    of: n => (ym && ym.get(norm(n))) || '',
    need: (q, f) => { if (ym || !/[ぁ-ゖ]/.test(q)) return; (yl = yl || load().then(() => new Promise(ok => (data.full ? ok() : more.push(ok)))).then(() => { const m = new Map(); data.rows.forEach(r => { if (r.y && !m.has(r.k)) m.set(r.k, r.y); }); ym = m; })).then(f).catch(() => {}); },
  };
  const KSUF = [['ソウビ', '装備'], ['イチラン', '一覧'], ['イキカタ', '行き方'], ['バショ', '場所'], ['チズ', '地図'], ['カセギ', '稼ぎ'], ['コウリャク', '攻略'], ['ススメカタ', '進め方'], ['ホウシュウ', '報酬'], ['ジョウケン', '条件']];
  const search = q => {
    const a = data ? plain(q) : [], n = norm(q); if (!data || n.length < 2 || /[一-龠]/.test(n)) return a;
    const was = near, hit = kana(n);
    if (hit) { const b = hit.flatMap(w => plain(w).slice(0, a.length ? 1 : 50)).filter((r, i, l) => l.indexOf(r) === i); near = was; if (!b.length) return a;
      if (!a.length || was) { near = `「${hit[0]}」で探した物を出しています。`; return b; }
      const add = b.filter(r => !a.slice(0, 8).includes(r)); return add.length ? [a[0], ...add, ...a.slice(1).filter(r => !add.includes(r))] : a; } // 同じ読みの品がある時は、その次に
    if (a.length && !was) return a;
    const tr = []; // 空白で分けた語ごと・終わりの言葉ごとに、漢字へ直して探し直す
    if (/[\s　]/.test(q.trim())) tr.push(q.trim().split(/[\s　]+/).map(w => (kana(norm(w)) || [(KSUF.find(x => x[0] === norm(w)) || [])[1] || w])[0]).join(' '));
    else { const s = KSUF.find(x => n.length > x[0].length + 1 && n.endsWith(x[0])); if (s) { const h = n.slice(0, -s[0].length), w = (kana(h) || [h])[0]; tr.push(w + s[1], w + ' ' + s[1]); } }
    if (n.length > 3 && al) { let best = ''; for (const [k, w] of al) if (k.startsWith(n) && (!best || w[0].length < best.length)) best = w[0]; if (best) tr.push(best); } // 打っている途中
    for (const t of tr) { if (norm(t) === n) continue; const b = plain(t); if (b.length && !near) { near = `「${t}」で探した物を出しています。`; return b; } }
    near = was; return a;
  };
  const plain = q => {
    q = q.replace(/^(サンド|バス|ウィン)(?=ミッション)/, m => ({ サンド: 'サンドリア', バス: 'バストゥーク', ウィン: 'ウィンダス' })[m]); // 「バスミッション」（2026-12-31）
    const cr = data && craft(q); if (cr) { near = ''; return [cr, ...exact(q).filter(r => r !== cr)]; }
    const ft = data && fameTo(q); if (ft) { near = ''; return [...ft, ...exact(q)]; }
    const jt = data && jobTo(q); if (jt) { near = ''; return [jt, ...exact(q)]; }
    const mt = data && mobTo(q); if (mt) { near = ''; return [mt, ...exact(q)]; }
    const az = data && exact(q), ar = data && areaTo(q, az.length); if (ar) { near = ''; return [ar, ...az]; }
    const ql = data && /^(.+?)[\s　の]+クエスト$/.exec(q.trim()), qr = ql && data.rows.find(r => r.k === norm(ql[1]) + 'ノクエスト一覧'); if (qr) { near = ''; return [qr, ...az.filter(r => r !== qr)]; } // 「サンドリア クエスト」は、一覧を1番目に（2026-12-31）
    const wy = data && way(q); if (wy) { near = ''; return wy; }
    const q1 = q.trim().replace(/^([白黒赤青])(?=[\s　])/, '$1魔道士'); // 「黒 MB装備」のように、1文字のジョブと性能（空白で区切った時だけ）
    const s = data && withStat(q1); if (s) { near = ''; const b = exact(q); return !b.length ? [s] : /[\s　の]/.test(q.trim()) && s[1].includes('cat=') ? [s, ...b] : [b[0], s, ...b.slice(1)]; } // 続けて書いた語（「MPリング」など）と、ジョブと性能だけの時（「学者 リジェネ」など）は、名前に当たった物を先に
    const l = data && part(q); if (l) { near = ''; const b = exact(q); return b.length && b[0].k === norm(q) ? [b[0], l, ...b.slice(1).filter(r => r !== l)] : [l, ...b.filter(r => r !== l)]; }
    const g = data && gear(q1), a = exact(q); near = ''; if (g) return a.length && a[0].k === norm(q) ? [a[0], g, ...a.slice(1)] : [g, ...a]; if (a.length || !data) return a;
    let b = searchNum(q); if (b.length) { near = '数字を「II」「弐」などの段階に読み替えて探しています。'; return b; }
    const p = split(q); if (p && p !== q.trim()) { b = exact(p); if (b.length) { near = `同じ名前が無いので、「${p}」で探した物を出しています。`; return b; } }
    if (/^(?:lv|レベル)?\d{1,2}(?:カラ|ノ|デ)?レベル上ゲ$|^レベル上ゲ(?:lv|レベル)?\d{1,2}(?:カラ|マデ)?(?:\d{1,2}(?:マデ)?)?$/.test(norm(q))) { b = exact('レベル上げの場所'); if (b.length) { near = 'レベルの帯を選んで、敵のいるエリアを探せるページを出しています。'; return b; } } // 「レベル上げ 50」（2026-12-31）
    const fi = fish(q.trim()); if (fi !== q.trim() && fi !== '釣り' && !data.rows.some(r => data.kinds[r[4]] === '矢弾' && r.k === norm(cut(q)))) { b = exact(fi); if (b.length) { near = `同じ名前が無いので、「${fi}」で探した物を出しています。`; return b; } }
    if (/.の皮(?=[\s　]|$)/.test(q)) { const h = q.trim().replace(/の皮(?=[\s　]|$)/, 'の毛皮'); b = exact(cut(h) || h); if (b.length) { near = `同じ名前が無いので、「毛皮」に読み替えて探しています。`; return b; } } // 「ダルメルの皮」→ダルメルの毛皮（2026-12-31）
    const mi = q.trim().replace(/^(.*(?:ミッション|限界突破|限界クエ|星唄))[\s　]*(?:第?\d{1,2}(?:-\d{1,2})?(?:章|話|幕)?|順番)$/, '$1').replace(/^(?:おすすめ|オススメ)の?[\s　]*(?=.)/, ''); if (mi !== q.trim()) { b = exact(mi); if (b.length) { near = `同じ名前が無いので、「${mi}」で探した物を出しています。`; return b; } } // 「ジラートミッション 8」「おすすめミシック」（2026-12-31）
    const so = bare(q.trim()); if (so !== q.trim()) { b = exact(so); if (b.length) { near = `同じ名前が無いので、「${so}」で探した物を出しています。`; return b; } q = so; }
    const c = cut(split(q.normalize('NFKC').replace(/\([^)]*\)/g, ' ')) || q); if (c && c !== q.trim()) { b = exact(c); if (b.length) { near = `同じ名前が無いので、「${c}」で探した物を出しています。`; return b; } }
    const nq = q.trim().replace(/(?<=.)(?:[\s　]+|の)クエスト$/, ''); if (nq !== q.trim()) { b = exact(nq); if (b.length) { near = `その名前のクエストは無いので、「${nq}」で探した物を出しています。クエストでもらえる物は、その品のページの「入手方法」にあります。`; return b; } } // 「デジョン クエスト」（2026-12-31）
    { const [w0, ...ws] = q.trim().split(/[\s　]+/), x = ws.length && mob(norm(w0)); if (x) { b = exact(ws.join(' ')); if (b.length) { near = `「${ws.join(' ')}」で探した物と、${x[2]}のページを出しています。`; return [...b, x]; } } } // 「モルボル 臭い息」（2026-12-31）
    b = searchNear(q); if (b.length) near = '同じ名前が無いので、近い読みの物を出しています。'; return b;
  };
  const exact = (q, kindFilter) => {
    const words = q.split(/[\s　]+/).map(norm).filter(Boolean).map(w => SAME[w] || w.replace(/ダイナミス/g, 'デュナミス').replace(/飛空挺/g, '飛空艇').replace(/預カリ帳/g, '預リ帳').replace(/ナメシ皮/g, 'ナメシ革').replace(/沸キ/g, '湧キ').replace(/^裏(?=[ァ-ヶ])/, 'デュナミス')); // 英語読みの「ダイナミス」も、通称の「裏ジュノ」も、ゲーム内の名前「デュナミス」で探す
    if (!words.length || !data) return [];
    const out = [];
    for (const r of data.rows) {
      if (kindFilter != null && r[4] !== kindFilter) continue;
      const kind = norm(data.kinds[r[4]]);
      let score = 0, ok = true;
      for (const w of words) {
        const a = r.k.indexOf(w), b = r.e.indexOf(w), c = r.y ? r.y.indexOf(w) : -1; // c＝読みに当たった所（「しんせつ」→親切）
        if (a < 0 && b < 0 && c < 0) { if (kind.includes(w) || (r.s && r.s.includes(w))) { score += 1; continue; } ok = false; break; }
        if (a < 0 && b < 0) { score += r.m ? (c === 0 ? 5 : 3) : r.y === w ? 90 : c === 0 ? 45 : 9; continue; } // 読みだけに当たった物は、名前に当たった物より少し下に（カタカナで打った時の並びを変えない）
        const pos = a >= 0 ? a : b, full = a >= 0 ? r.k : r.e;
        score += full === w || (r.g && r.g.includes(w)) ? 100 : pos === 0 ? 50 : 10; // r.g＝ページ・地図の呼び名を「・」で区切った物。どれかと同じなら名前と同じ扱い（「AF」「白」「FC」でそのページが上に）
      }
      if (ok && words.length > 1 && r.g && r.g.includes(words.join(''))) score += 200; // 「MP 回復」のように分けて打っても、呼び名「MP回復」の節が先に出るように（2026-12-30）
      if (ok) out.push([score, r]);
    }
    out.sort((x, y) => y[0] - x[0] || x[1][2].length - y[1][2].length || x[1][2].localeCompare(y[1][2], 'ja'));
    return out.map(x => x[1]);
  };
  const tag = r => `<span class="fk">${esc(data.kinds[r[4]])}</span>${r[5] ? `<span class="fl">${esc(r[5])}</span>` : ''}`;

  // ── 検索窓（上の窓と、トップの真ん中の大きい窓）
  const forms = [...document.querySelectorAll('.hfind')];
  for (const form of forms) {
    const input = form.querySelector('input'), box = document.createElement('div');
    box.className = 'hsug'; box.hidden = true; form.appendChild(box);
    let sel = -1, list = [];
    const show = () => {
      const q = input.value.trim();
      if (!q) { box.hidden = true; return; }
      if (!data) { load().then(show); box.innerHTML = '<div class="hs-msg">読み込み中…</div>'; box.hidden = false; return; }
      const all = search(q); list = all.slice(0, 10); sel = -1;
      box.innerHTML = list.length
        ? (near ? `<div class="hs-msg">${esc(near)}</div>` : '') + list.map((r, i) => `<a href="${url(r)}" data-i="${i}"><b>${esc(r[2])}</b><small>${esc(subOf(r))}</small>${tag(r)}</a>`).join('')
          + `<a class="hs-all" href="${BASE}find.html?q=${encodeURIComponent(q)}">「${esc(q)}」の結果をすべて見る（${all.length.toLocaleString()}件）</a>`
        : '<div class="hs-msg">見つかりません。ひらがな・英語・短い語でも試せます。</div>';
      box.hidden = false;
    };
    const mark = () => box.querySelectorAll('a[data-i]').forEach((a, i) => a.classList.toggle('on', i === sel));
    more.push(() => { if (!box.hidden && input.value.trim()) show(); });
    input.addEventListener('focus', () => { load(); if (input.value.trim()) show(); });
    input.addEventListener('input', show);
    input.addEventListener('keydown', e => {
      if (box.hidden || !list.length || e.isComposing || e.keyCode === 229) return; // 日本語の変換中の ↓・Enter は、変換のための物（2026-12-27）
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, list.length - 1); mark(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, -1); mark(); e.preventDefault(); }
      else if (e.key === 'Enter' && sel >= 0) { location.href = url(list[sel]); e.preventDefault(); }
      else if (e.key === 'Escape') { box.hidden = true; }
    });
    document.addEventListener('click', e => { if (!form.contains(e.target)) box.hidden = true; });
    // トップの例のボタン：押すとその語で探す
    form.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); input.value = b.dataset.q; input.focus(); show(); }));
  }
  // 「/」キーで検索窓へ（トップは真ん中の大きい窓）
  document.addEventListener('keydown', e => {
    if (e.key === '/' && forms.length && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) { forms[forms.length - 1].querySelector('input').focus(); e.preventDefault(); }
  });

  // #n-名前：data-id の無い表（状態・特性・モンスターの技・耐性・お店）は、名前の同じ行・見出しを探す（list.js にも同じ物）
  const rowByName = n => {
    for (const r of document.querySelectorAll('.tbl .r:not(.h)')) { const c = r.querySelector('.c-n'), b = c && (c.querySelector('b,a,code') || c); if (b && b.textContent.trim() === n) return r; }
    for (const h of document.querySelectorAll('h4')) { const t = h.firstChild; if (t && t.nodeType === 3 && t.textContent.trim() === n) return h; }
    for (const th of document.querySelectorAll('tr > th:first-child')) { const t = th.firstChild; if (th.textContent.trim() === n || (t && t.textContent.trim() === n)) return th.parentNode; } // 「ゴブリン（3体中2体）」のように小さい字が付く行も、名前だけで当てる
    return null;
  };
  // 見出しへのリンク（#map など）：開いた後に上の表の高さが決まって、見出しが画面の外へずれることがある。人が動かす前なら、もう一度合わせる（2026-12-26）
  let touched = false;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(t => window.addEventListener(t, () => { touched = true; }, { passive: true }));
  const toHead = () => {
    let e; try { e = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (x) { return; }
    if (!e) return;
    for (let d = e.closest('details'); d; d = d.parentElement.closest('details')) if (d !== e) d.open = true;
    touched = false;
    [50, 500].forEach(t => setTimeout(() => { const y = e.getBoundingClientRect().top; const m = parseFloat(getComputedStyle(e).scrollMarginTop) || 0; if (!touched && (y < m - 4 || y > innerHeight / 2)) e.scrollIntoView(); /* 貼り付く目次の裏に入った時も合わせ直す（2026-12-29） */ }, t));
  };
  // ── 一覧のページで #r-… の行へ飛んで光らせる（検索から来た時）
  const jump = () => {
    const m = location.hash.match(/^#([rn])-(.+)$/); if (!m) return toHead();
    let id; try { id = decodeURIComponent(m[2]); } catch (e) { return; }
    const row = m[1] === 'r' ? document.querySelector('.r[data-id="' + CSS.escape(id) + '"]') : rowByName(id); if (!row) return;
    document.querySelectorAll('.me').forEach(x => x.classList.remove('me'));
    row.hidden = false; row.classList.add('me');
    // 「名前で絞る」などで表ごと隠れている時は、その表・見出し・帯も出す（出さないと、飛んでも何も起きないように見える。2026-12-26）
    const show = e => { if (e.style.display === 'none') e.style.display = ''; e.hidden = false; };
    for (let e = row.parentElement; e && e.tagName !== 'MAIN' && e !== document.body; e = e.parentElement) {
      if (e.tagName === 'DETAILS') e.open = true; // 閉じた欄の中の行（アビリティの一覧の「ペット・召喚獣の技」など）は、開いてから飛ぶ（2026-12-31）
      if (e.style.display === 'none' || e.hidden) show(e);
      const h = e.previousElementSibling; if (h && /^H[2-4]$/.test(h.tagName) && h.style.display === 'none') show(h);
    }
    for (let e = row.previousElementSibling; e; e = e.previousElementSibling) if (e.classList.contains('band')) { show(e); break; }
    setTimeout(() => row.scrollIntoView({ block: 'center' }), 50);
    setTimeout(() => row.scrollIntoView({ block: 'center' }), 500); // 画面の外の行は後から大きさが決まる（content-visibility）ので、もう一度合わせる
  };
  window.addEventListener('hashchange', jump);
  // 同じ行へのリンクをもう一度押した時は hashchange が起きないので、ここで飛ばす
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('a[href*="#"]'); if (t && t.href === location.href) setTimeout(jump, 0); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', jump); else jump();

  // ── 装備のページ：「性能が近い装備」の上から4品と、性能で探すの「比べる」の表で並べて見る入口（2026-12-26）
  const me = location.pathname.match(/\/item\/(\d+)\.html$/), simH = me && [...document.querySelectorAll('main h2')].find(h => h.textContent.startsWith('性能が近い装備'));
  if (simH && simH.nextElementSibling) {
    const ids = [...new Set([...simH.nextElementSibling.querySelectorAll('.r:not(.h) .c-n a')].map(a => (a.pathname.match(/\/item\/(\d+)\.html$/) || [])[1]).filter(x => x && x !== me[1]))].slice(0, 4);
    if (ids.length) { const p = document.createElement('p'), l = document.createElement('a'); p.className = 'same'; l.href = '/search.html?cmp=' + [me[1], ...ids].join(','); l.textContent = 'この装備と近い' + ids.length + '品を、横に並べて比べる'; p.append(l); simH.after(p); }
  }

  // ── オーグメントの検索・食事の検索：結果がまだ画面の下にある間だけ、件数と「結果を見る」を出す（性能で探すは app.js・2026-12-26）
  const rc = document.getElementById('apick') ? document.getElementById('acount') : document.getElementById('fpick') ? document.getElementById('fcount') : null;
  if (rc) {
    const w = document.createElement('div'), b = document.createElement('button'); let wait = 0;
    w.className = 'fbar'; b.type = 'button'; b.hidden = true; w.append(b); document.body.append(w);
    const paint = () => { const n = rc.querySelector('b'); b.hidden = !n || rc.getBoundingClientRect().top <= innerHeight; if (n) b.textContent = n.textContent + '品 ▼ 結果を見る'; };
    const check = () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; paint(); }); };
    window.addEventListener('scroll', check, { passive: true }); window.addEventListener('resize', check); paint();
    new MutationObserver(paint).observe(rc, { childList: true });
    b.addEventListener('click', () => rc.scrollIntoView({ block: 'start' }));
  }

  // ── find.html（結果をすべて）
  const res = document.getElementById('fres');
  if (res) {
    const fq = document.getElementById('fq'), cnt = document.getElementById('fcount'), kc = document.getElementById('fkinds');
    const params = new URLSearchParams(location.search);
    fq.value = params.get('q') || '';
    let kind = null, shown = 200;
    const draw = () => {
      const q = fq.value.trim();
      if (!q) { cnt.textContent = '名前の一部を入れてください。'; res.innerHTML = ''; kc.innerHTML = ''; return; }
      const all = search(q);
      // 分類ごとの件数のボタン
      const per = new Map(); for (const r of all) per.set(r[4], (per.get(r[4]) || 0) + 1);
      kc.innerHTML = all.length > 1 && per.size > 1 ? `<button class="chip${kind == null ? ' on' : ''}" data-k="">すべて ${all.length}</button>`
        + [...per].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<button class="chip${kind === k ? ' on' : ''}" data-k="${k}">${esc(data.kinds[k])} ${n}</button>`).join('') : '';
      const list = kind == null ? all : all.filter(r => r[4] === kind);
      cnt.innerHTML = `「${esc(q)}」<b>${list.length.toLocaleString()}</b>件${list.length > shown ? `（上から${shown}件）` : ''}${data.full ? '' : '<small>（称号・お店などを読み込み中…）</small>'}${near ? `<small>（${esc(near)}）</small>` : ''}`;
      res.innerHTML = list.length ? '<div class="r h"><div class="c-n">名前</div><div>分類</div><div>Lv・場所など</div></div>'
        + list.slice(0, shown).map(r => `<div class="r"><div class="c-n"><a href="${url(r)}">${esc(r[2])}</a><small>${esc(subOf(r))}</small></div><div>${esc(data.kinds[r[4]])}</div><div>${esc(r[5] || '')}</div></div>`).join('')
        + (list.length > shown ? '<p class="more"><button id="fmore">もっと見る</button></p>' : '')
        : '<p class="nl" style="padding:12px">見つかりません。ひらがな・英語・短い語でも試せます。</p>';
    };
    kc.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k === '' ? null : +b.dataset.k; shown = 200; draw(); });
    res.addEventListener('click', e => { if (e.target.id === 'fmore') { shown += 400; draw(); } });
    fq.addEventListener('input', () => { kind = null; shown = 200; History.prototype.replaceState.call(history, null, '', fq.value.trim() ? '?q=' + encodeURIComponent(fq.value.trim()) : location.pathname); draw(); });
    fq.form.addEventListener('submit', e => { e.preventDefault(); });
    cnt.textContent = '読み込み中…';
    more.push(draw);
    load().then(draw);
  }
})();

// 一覧の行全体を押せる：名前のリンクが1つだけの行は、行のどこを押してもそのページへ（ほかのリンク・チェック欄・字を選んだ時はそのまま）
document.addEventListener('click', function (e) {
  if (e.defaultPrevented || e.button !== 0) return;
  var t = e.target; if (!t.closest || t.closest('a,button,input,select,label,summary,textarea')) return;
  var r = t.closest('.tbl .r'); if (!r || r.classList.contains('h')) return;
  var as = r.querySelectorAll('a'); if (as.length !== 1 || !as[0].closest('.c-n')) return;
  if (String(window.getSelection ? getSelection() : '').trim()) return;
  if (e.ctrlKey || e.metaKey || e.shiftKey) window.open(as[0].href, '_blank', 'noopener'); else location.href = as[0].href;
});

// 縦に長いページで、下に進むと右下に「上へ」ボタンを出す
(function () {
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'totop'; b.title = 'ページの一番上へ'; b.setAttribute('aria-label', 'ページの一番上へ戻る');
  b.innerHTML = '&#9650;<span>上へ</span>';
  b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  var on = false;
  function chk() { var s = window.scrollY > 600; if (s !== on) { on = s; b.classList.toggle('on', s); } }
  function add() { document.body.appendChild(b); chk(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
  window.addEventListener('scroll', chk, { passive: true });
})();
