# ヴァナDB（FF11 装備データベース・vanadb.com・2026-11-26〜）

Addness：ゴール fc1958b6-8245-4dfd-8098-173985c99f1b（FF11ブログ 5fe10d82 の下）

## 作り直し方（家PC）
```
cd C:\Users\ケンゾウ\Desktop\Claud用\ff11-db
npm ci               # 初回と package.json が変わった時（kuromoji：名前で探すの漢字の読み）
node src/fetch.mjs   # Windower Resources から最新のデータを取る（data/*.lua・asof.json）
node src/build.mjs   # site/ を作り直す（装備 約1.55万ページ＋絞り込み＋items.json）
py -m http.server 8791 --bind 127.0.0.1 --directory site   # 手元で見る → http://127.0.0.1:8791/
```

自動公開（.github/workflows/deploy.yml）は、送った時（push）だけ、その日（日本時間5時区切り）に取ったデータを使い回す。毎日の回と手動の回は、いつも新しく取る。src/fetch*.mjs・net.mjs・lua.mjs を変えた時は取り直す。取り直したい時は手動の回（gh workflow run deploy.yml）。

## 中身
- データの元：Windower Resources（GitHub・BSD-3）。毎月のバージョンアップに追随。性能はゲーム内の説明文から分解（src/build.mjs の parseStats）。「ペット:」以降はペット、それ以外の「◯◯:」（潜在能力など）以降は条件付きとして絞り込みに入れない。
- ブログとのつなぎ：fc2-updater/gear_index.html（記事173の元）から「装備名→使っているセット」を読み、装備ページにリンクを出す（src/blog.mjs）。
- 画像は使わない（FF11の画像の利用条件が未確認）。オーグメントは最大値だけ（メイジャン・アビセアの箱＝data/aug.json、オデシー・ノーグのNolan・ユニティ・ジュノ港のOboro・錬成（アブダルスコア・免罪符の断片・印章の欠片）・ソーティのジョブピアス・西アドゥリンのBenjamien（エアリキッド）とHeemo-Weemo（ワークスグリース）・アビセアの討伐証と交換する防具＝src/augwiki.json、アンバスケードのジョブマント＝src/augcape.json、醴泉島の装備（ノーグのOseem）＝src/augoseem.json、シニスターレインの報酬と幻光結晶のジョブのマント＝src/augffo.json、レリック装束（打ち直し品・+2）とリンバスの4品＝src/augrelic.json（tools/augwiki/relic.mjs・名前は用語辞典、効果はウィキと用語辞典）、メイジャンの試練の武器のうち aug.json に無い物＝src/augmagian.json（tools/augwiki/magian.mjs・用語辞典）、そのほか39品＝src/augrest.json（tools/augwiki/rest.mjs・用語辞典）、アルビオン・スカームの装備41品＝src/augalluvion.json（tools/augwiki/alluvion.mjs・用語辞典）、鍵の箱などで出る古い装備＝src/augkeys.json（tools/augwiki/keys.mjs・ウィキ）、Nolanで強化する免罪装備のうちウィキに値が無い101品＝src/augnolan.json（tools/augwiki/nolan_set.mjs・用語辞典の一式の記事）、スカームの武器と防具97品・Oboro製ジョブ専用装備22品・七宝で付ける七支公の装備・リンバスの免罪防具75品とアウゲー武器48品＝src/augsets.json（tools/augwiki/sets.mjs・用語辞典のまとめの記事）。「性能で探す」には混ぜない）。
- 遊んで確かめる物（ドロップ率・手応え）は載せない（ブログ・攻略サイトの役割）。

## オーグメントの「値は未確認」の見直し（2026-12-27）
- src/augfix.json（tools/augwiki/recheck.mjs）＝「とある契約」の武器12品・金の帯・イングリム・レリック装束3組の値。元はウィキの装備ページ（tools/augwiki/fetch.mjs の出力）。ほかの aug*.json を作り直しても消えないよう、augment.mjs で上から重ねる
- tools/augwiki/keys.mjs：箇条書きでなく <br> で並べた表・2つめの表・列に分かれた表も読む。「-3~+6」の最大は +6（前は -6 と出していた）
- 資料に本当に無い物：アウゲー武器の一部（用語辞典の表が空・ウィキは「情報募集中」）、プライムウェポンの第4・第5段階の物理ダメージ上限、バグアガレーロ、Oboro の武器のＤ

## オーグメントの性能から探す（2026-12-25〜）
- augstat.html・augstat.json（src/augstat.mjs・画面は src/augstat.js）。装備ページのオーグメントの節を読み直して作るので、augment.mjs に組を足せば自動で入る。節の行は `<div class="r…"><div class="c-n">型</div><div class="c-fx"><span class="aug">性能+値</span>…` の形にそろえる

## ウェポンスキル1つずつのページ（2026-12-25〜）
- ws/番号.html（src/wspages.mjs）。連携の決まり29通りはブログ記事164の計算機と同じ表。点検は `node tools/ws/check.mjs 記事164の控え`（属性と全部の組み合わせを突き合わせ、リンク切れも見る）
- 装備ページの性能の文に出るWSの名前は wsLinker でリンクになる

## 使うと効果が出る装備（2026-12-25〜）
- enchant.html と装備ページの「使う」の1文（src/enchant.mjs）。items.lua の max_charges・recast_delay・cast_delay と、性能の文の「エンチャント:」「ストック:」「取得…ボーナス:」から作る。使用回数1＝何度でも使える

## 歯止めの基準（2026-12-25〜）
- src/guard.mjs は data/*.json の節ごとの数を src/guard_base.json と比べ、6割を切ったら公開を止める。元データの形が正しく変わって数が減った時は `node tools/guard_base.mjs` で基準を作り直す

## 性能の文から逆に引くページ（2026-12-25〜）
- setbonus.html（コンビネーション・src/setbonus.mjs）・abgear.html（アビリティ・特性・魔法を強化する装備・src/abgear.mjs）・addeffect.html（追加効果・src/addeffect.mjs）・condgear.html（場所・曜日・天候・相手などの条件・src/condgear.mjs）。元はゲームの性能の文だけなので、毎月の新しい装備も自動で入る。文に無い数字（性能アップの中身・発動率・揃える数）は足さない
- 前後比較は `node tools/ws/cmp.mjs save 控え.json` → 直して組み立て → `node tools/ws/cmp.mjs diff 控え.json`。組み立て中に本番と比べると「違う」と出るので、終わってから比べる

## ミッションの進め方（2026-12-25〜）
- mission/*.html の番号の付いた進め方（src/mission_steps.json・表示は src/quests.mjs の steps）。作り方：① node tools/missions/ffo_fetch.mjs で用語辞典の各記事を控えに取る（1秒に1回）② 記事を読んで [エリア, 座標, 相手, 動作, 品] の下書きを作る（文は写さない）③ node tools/missions/steps_check.mjs で、下書きの名前が全部元の記事にあるか・外のウィキの同じミッションの記事と合うかを確かめて書く。座標は、ウィキにも出てくる物（か、別のミッションで確かめられた物）だけ残る
- クエストも同じ（src/quest_steps.json。記事取りは tools/missions/ffo_get.mjs、確かめは steps_check.mjs --quests）。2026-12-26に、抜けていた35件を足して1,122件。残る2件（少女との約束・世界の理）は続きが実装されていない。逆引き：地図のページ（このエリアで進むミッション・ここに来るクエスト＝src/mapsPage.mjs）と、品のページ（クエスト・ミッションで渡す品＝src/questuse.mjs）は、この2つの表から自動で出る
- 下書きと材料の控え：家PC _work/vanadb-steps（公開しない）
- 手で回す道具。新しいミッションが増えたら①〜③をその分だけ足す
- css・js の `?v=` は中身から作る（組み立てのたびに変えると、Google の読み取りの約2割が同じ css・js の読み直しになる）

## 名前で探すの読み（2026-12-15〜）
- 漢字を含む名前に、作る時に読み（カタカナ）を付けて find.json・find-x.json の各行の7つ目に入れる（src/yomi.mjs・kuromoji＝Apache-2.0、辞書 IPADIC）。ブラウザには読みの字だけ渡す
- 誤読の直し表：**src/yomi_fix.json**（{"語": "読み（カタカナ）"}。名前の一部でも名前そのものでもよい。長い語から先に当てはめる）。足したら build し直すだけ

## 出典と利用条件（2026-12-13 揃えた・サイトの about.html#sources と同じ中身）
| 出どころ | 利用条件 | 使っている所 | 取り込み |
|---|---|---|---|
| [Windower/Resources](https://github.com/Windower/Resources) | BSD 3-Clause | 装備・アイテムの名前と性能の文 | src/fetch.mjs |
| [LandSandBoat/server](https://github.com/LandSandBoat/server) | GPL-3.0 | ドロップ・ぬすむ・お店・合成・HELM・宝箱・潮干狩り・オーグメント・見た目・Rare/Ex・売値・天気・からくり・調度品・園芸・ギルドポイント・JPギフトなど | src/fetch_lsb.mjs・fetch_mobs.mjs・fetch_shops.mjs ほか fetch_*.mjs |
| [Tsukasa-17/Journal-FFXI-JP](https://github.com/Tsukasa-17/Journal-FFXI-JP) | GPL-3.0 | クエスト・ミッションの一覧（名前・場所・NPC・条件・報酬） | src/fetch_quests.mjs |
| [FFXIclopedia](https://ffxiclopedia.fandom.com/) | CC BY-SA 3.0 | ※印の入手方法・オデシー・モンスター飼育（照合と、思い出で店に並ぶ品）・Nolan・ユニティ・Oboro・Benjamien・Heemo-Weemo・錬成で強化する装備とジョブピアスのオーグメント（src/augwiki.json・tools/augwiki/）・錬成・一部NM（src/wiki_nms.json）・クエストの補足・シナジー・釣り | src/wikiacq.mjs・wikisynth.mjs・fetch_synergy.mjs ほか |
| [FF11用語辞典](https://wiki.ffo.jp/) | 転載・改変・引用は自由（載せた文も同じ扱いにする） | オーグメントの値の一部（Nolanの免罪装備101品＝src/augnolan.json、スカーム・Oboro製ジョブ専用装備・七宝＝src/augsets.json（tools/augwiki/sets.mjs）、首48品＝tools/augwiki/ffo_necks.json、ジョブマント22品＝src/augcape.json、醴泉島の装備39品＝src/augoseem.json（tools/augwiki/fetch_oseem.mjs）、シニスターレイン36品とジョブのマント22品＝src/augffo.json（tools/augwiki/sr_jse.mjs）、モグガーデンとモンスター飼育＝tools/moggarden/、錬成の一覧＝tools/augwiki/ffo_syn.json、エアリキッドの5品＝tools/augwiki/extract.mjs、食い違いの直し）。自動取得は search.cgi と wiki.cgi を使わず、記事は1秒に1回・同時接続なし（https://wiki.ffo.jp/crawler.html） | tools/augwiki/ |
| 公式ゲームマニュアル（PlayOnline） | 取り込まない（手本） | テキストコマンドの説明は自分の言葉で書く | src/commands.mjs |
| [BG Wiki](https://www.bg-wiki.com/) | CC BY-NC-SA 3.0（営利不可。公式の BGWiki:Copyrights で 2026-12-26 確認） | 照合とリンクだけ。ほかの資料で得た数字が合っているかの照合にだけ使う。文・表・一覧は写さない。BG Wiki だけが元の値は載せない（残り：短勁の防御無視のTP2000の1つ＝src/ws_tp.json） | 取り込まない |
| FF11用語辞典（wiki.ffo.jp）・FFXIAH | 取り込まない（リンクだけ） | 「くわしく見る」のリンク。用語辞典は説明を書く時の確かめと出典表示だけ | — |

- サイトの本文では出どころの名前を出さず「有志が公開しているデータ」と書く（ブログと同じ・ノウハウ帳 ee4c4b3d 6節）。BSD の著作権表示は記事側の折りたたみで残す。
- 新しい出どころを足す時は、この表とサイトの about.html#sources に1行足してから公開する。

## 残り
- 公開：GitHub ikou1000s/vanadb（公開リポジトリ）→ GitHub Actions が毎日5時に fetch＋build して GitHub Pages へ（.github/workflows/deploy.yml）。ドメイン vanadb.com（Cloudflare・ikou1000s・2027/11/26まで自動更新）。ブログの逆引きは build の時に fc2-updater から data/blog_gear_index.html に写す→変わったら commit・push すると反映
- AdSense・Search Console の登録
- 次の区分：アイテム・魔法・WS → 入手方法 → マップ・クエスト

## 全体の点検（2026-12-25）

`node tools/check/text.mjs`（約3秒・読むだけ・組み立ての後）：全ページの見える字から、undefined・NaN・字のままの記号・ウィキの書式・空の見出し・h1の数・題名の長さ・説明の短さを拾う。「Infinity」3件（クエスト名・品名）と changes.html の2件は、正しい字なので残る。

`node src/build.mjs` のあと `node tools/check/site.mjs`（約20秒・読むだけ）。リンク切れ・ページ内の飛び先・題名と説明の重複・サイトマップとの食い違い・どこからも入れないページを見る。大きく変えた時は公開の前に走らせる。

## NMの出し方（地図のページ・popnm.html・nm-special.html）

- 作りは src/nmuse.mjs の nmHow。上から順に、コンテンツの一覧（ウォンテッドなど）→ src/qmpop.json → src/questnm.json → src/nmhand.json → src/nmcontent.json を使う。後ろの2つは「条件で出る」としか分からないNMだけに出る。
- src/nmhand.json＝1体ずつ手で書く表。`{"z":エリア番号,"en":"名前","h":"文"}`。文の中の [[品名]] は品のページへのリンクになり、品名が無いと組み立てが止まる。「渡す」と書いた物は popnm.html と品のページの「使い道」に、天候・月・夜・放置・時間の物は nm-special.html にも自動で出る。`q`＝クエスト・ミッション（[種類, ページ, 題名]）。2026-12-27 に足した307件（ファイルの後ろの方）は、FFXIclopedia の記事だけで書いた物。その後ろの57件は、FFXIclopedia と用語辞典のどちらかの記事で書いた物。「◯◯以外を渡すと出る」の品名には [[ ]] を付けない（渡す品として popnm.html に逆の意味で載る）。
- src/nmcontent.json＝遠征軍・ナイズル島・カンパニエなどをまとめて作る（`node tools/nmlist/content.mjs <有志の公開データのフォルダ>`）。
- src/dynnm.json＝裏世界（デュナミス10エリア。〔Ｄ〕は別）の敵の出し方。`{"z":エリア番号,"h":"文","en":[名前…]}`。`node tools/nmlist/dynnm.mjs <出し方の無い敵の一覧>` で作る（2026-12-27）。nmhand と同じ条件で出る。
- src/pastnm.json＝過去の世界（〔S〕のエリア）の敵の出し方。`node tools/nmlist/pastnm.mjs <出し方の無い敵の一覧>` で作る（2026-12-27）。q＝クエスト・ミッション、v＝アビセアン（VNM。元データの湧き直しの時間を出さない印）、文の {{ページ|文字}}＝サイトの中のリンク。nmhand と同じ条件で出る。
- src/mob_apos.json＝元のデータで落ちている「'」を戻す表（`node tools/namecheck/apos.mjs <ffo_index.json>`）。
- 残りを数える・用語辞典の記事を読む：`node tools/nmlist/ffo_cond.mjs <作業フォルダ> count`。
- どれも手で回す。バージョンアップで新しいNMが増えたら、残りの数を見て足す。

## 新しい品の入手方法の点検（2026-12-25〜）

- `node tools/check/newacq.mjs`（組み立ての後・読むだけ）。バージョンアップで増えた品のうち、入手方法が空の物を並べる。空があれば、用語辞典の記事で確かめて src/official.mjs の HAND に足す（NMの箱なら src/orvail.json）。バージョンアップの後、最初の回で必ず走らせる。

## 名前で探すの点検（2026-12-25）

- ページの呼び名（find.mjs の4つ目の欄）・性能・ジョブ・部位は、組み立ての時に src/yomi.mjs の aliasYomi が読みを作り、find-x.json の al に入れる。find.js の kana が、ひらがなで打った語を元の言葉に直して探す。読みを間違えた物は yomi_fix.json に足す（2027-01-01）。
- `node tools/check/findtest.mjs 語の一覧.txt`（読むだけ）。0件の語を見つけたら、①ページに載っている名前なら src/find.mjs の XL か ALIAS に足す ②略した言い方なら src/find.js の SAME に足す。
- 新しい一覧ページを作ったら、XL に1行足して、行の名前でも引けるようにする（印章BF・ENM・上位BF・花鳥風月・ヴォイドウォッチは、足し忘れていた）。
- 「アンバス ソロ」「金策 99」「マクロ 書き方」のように2語目より後ろに付く添え言葉は、find.js の SOE に足す（0件の時だけ外して探し直す。2026-12-31）。
- 品の名前の後ろの用事の語（使い道・分解・採掘・店など）は find.js の USE、「釣れる魚・釣り場」は fish、「裁縫スキル 50」は craft（2026-12-31）。「セルビナ 釣り」は地図のページの #fish へ出す（find.mjs のお店の所）。用事の語が1語目だけの時は外さない（「採掘 おすすめ」が0件になる）。

## エスカッション（escutcheon.html・2026-12-25〜）

- 作りは src/escutcheon.mjs、元は src/escutcheon.json（`node tools/escutcheon/make.mjs <作業フォルダ>`。用語辞典の記事を置いて手で回す）。材料は data/synth.json の32レシピと一致。

## 称号を変える所・合成ギルド・過去の世界のワープ（2026-12-25〜）

- titles.html の「変える所」と、入手が空の称号の「入手」：src/title_change.json（`node tools/titles/change.mjs <作業フォルダ> write`。用語辞典の称号の一覧4記事＋公開データ12人分＋FFXIclopedia の3つを突き合わせ、料金は多数決）。公開データのジュノ下層の料金は全部200ギル低くずれている。
- craftguild.html：src/craftguild.mjs に直に書いた表（用語辞典の各ギルドの記事）。昇級試験の90品と営業時間は公開データと一致。
- travel.html#campaign：src/travel.mjs の CAM。

## アサルト（mission/assault.html・2026-12-25〜）

- 説明・傭兵階級・昇進試験・交換品：src/assault.mjs。作戦の目標・戦績・戦闘の有無と交換品の点数：src/assault.json（`node tools/assault/make.mjs <作業フォルダ>`）。戦績は FFXIclopedia と23件中22件が一致（レベロス補給作戦は割れたので両方出す）。

## 地図の値段と売る人（ki/maps.html・2026-12-25〜）

- src/mapshop.mjs と src/mapshop.json（`node tools/mapshop/make.mjs <作業フォルダ>`）。値段は公式フォーラム 64013 の表。値段が変わる告知が出たら、その表で作り直す。

## オーメンとAFの打ち直し（omen.html・src/omen.mjs・src/reforge.mjs・2026-12-26〜・Addness fc1958b6）

- ページは src/omen.mjs に手で書いた物。元は公式フォーラムのバージョンアップ情報（51766・52094・52280・58769・62736）、公式「アーティファクトの入手と強化素材一覧」（63220）、用語辞典 35829・35837・35841・35853・35941、FFXIclopedia。片方だけが元の所はページに書いてある。
- AFの「+2」「+3」の素材の表は src/reforge.mjs。装備のページの「打ち直しで手に入る」（230品）と、カード・小札・素材の「使い道（AFの打ち直し）」（46品）にも同じ表から出る。`node tools/omen/check.mjs` で FFXIclopedia の各装備のページと照らせる（225品中224品が一致。残る1品＝23182 は公式の一覧でこちらが正しい）。
- ウィキのカードの枚数は、2025年5月に公式が減らす前の数のままなので、AFの+2・+3ではウィキの欄を出さない。レリックの+2・+3も同じ（relic-reforge.html・src/relicreforge.mjs。装備220品の「打ち直しで手に入る」と、破片・闇の防具・素材・勲章の「使い道」も reforge.mjs の REL から出る）。
- 枚数や個数がまた変わったら、reforge.mjs の C2・C3・MAT3・REL を直す。装備の番号の並びが変わると組み立てが止まる。

## ソーティ（sortie.html・src/sortie.mjs・2026-12-27〜・Addness fc1958b6）

- 宝箱の条件・ガリモーフリー・ボスの必ず落とす物の表は src/sortie.mjs の先頭（UP＝上層、DOWN＝下層）。合計の表はここから計算する。宝箱の数が51でなくなると組み立てが止まる。
- 元は用語辞典 38599、照合は FFXIclopedia。BG Wiki にしか無い値は 2026-12-29 に外した。割れた所はページの中に書いてある（公式は宝箱の条件を出していない）。品の使い道は src/sortieuse.mjs。
- 文の長い表は dl（tbl simple2）を使う。g（grid）はスマホで横に隠れて読めない。説明のページを新しく作った時は、書き出しで fitTables（src/fittable.mjs）を通すと自動で折り返す（数の表が積まれて比べにくくなる時は通さない）。tools/check/text.mjs が、残っている長い表を「スマホで横に隠れる長い表」として出す。

## デュナミス～ダイバージェンス～（divergence.html・src/diverge.mjs・2026-12-27〜・Addness fc1958b6）

- エリアごとの値（石像・目の色・ボス・共有が開く時刻）は src/diverge.mjs の Z、NMの名前は NM。ボスとNMの一覧はここだけに置く（contents.html からはリンク）。入るまでの条件は contents.html#divergence、破片と闇の防具の数は relic-reforge.html。
- 元は用語辞典 36771・36772・36847・36933・37019・36788・37427・37428。BG Wiki にしか無い値（敵のレベル・Squadron の2体分・石像の耐性の割合・週替わりの順番）は 2026-12-29 に外した。割れた所と片方だけの所は、ページの中に書いてある。
- Aurix の品ぞろえ（首の素材7・結晶22・武器の素材14）は src/obtain.json の文から拾う。数が変わるか、結晶のジョブが用語辞典の表と合わなくなると、組み立てが止まる。

## リンバス（limbus.html・src/limbus.mjs・2026-12-27〜・Addness fc1958b6）

- 2025年6月に作り直した後の仕様。フロアの敵は TEM・APO、倒す数と粒子は DT・DA、NMは LIM1・LIM2、出す条件は GATE、ランクごとの粒子は RP。合計はここから計算する。フロアの数（15と18）・粒子の合計・NMの数が変わると組み立てが止まる。
- NMの一覧はここだけに置く（contents.html からはリンク）。入る条件の短い文は contents.html#limbus、免罪装備は gear/absolved.html、ランク30の値は augment.html。
- 元は用語辞典 526・1221・1225・39719 ほかと、バージョンアップの記事。照合は FFXIclopedia の Limbus。テメナスの敵は 1221 の表（2026年7月に減った後）を使い、塔ごとの記事（14583〜14585・39682）は「変更を確認」のままなので使わない。
- 載せていない物：免罪装備のランクごとの粒子と、金の宝箱の個数（BG Wiki にしか無い）、赤と金の中身の違い（書いた資料が無い）。

## ドメインベージョン（domain.html・src/domain.mjs・2026-12-28〜・Addness fc1958b6）

- 2019年12月に作り直した後の仕様。もとのポイントは BASEP、人数の倍率は MEN、上限は CAP・CAP5、必要ポイントごとの品の数は EX、評価は EVAL、ドメイン効果は KOUKA、Mireu の技は MIREU。1回でもらえる数・上限までの回数・交換の日数は、ここから計算する。
- EX の数は src/obtain.json の「Domain Points」の行と合わせる（全部で196品。用語辞典 37819・FFXIclopedia の Zurim とも同じ）。交換品が増えると組み立てが止まるので、EX と合計を直す。カンデムア・オブズチャイン・テルアの3品は、元の記事に交換の欄が無いので obtain.json に手で足した（2026-12-28。取り直して消えると、ここで止まる）。装備の一覧は gear/domain.html に置き、写さない。
- 元は公式フォーラム 56242・56574・59578・59692 と、用語辞典 34044・37819・37923・34574・34575・23272・34596 ほか。照合は FFXIclopedia の Domain Invasion。BG Wiki は使っていない。割れた所と片方だけの所は、ページの中に書いてある。
- 1日の上限は80で、Mireu を5体以上続けて倒している間だけ100（公式）。daily.html の「80と100で食い違う」は、これで解けた。
- 載せていない物：何体でどのドメイン効果が付くか、回復と味方の強化の評価の点（書いた資料が無い）、昔のキャンペーン（作り直しの前の物）。

## ベガリーインスペクターの進め方（vagary.html・src/vagary.mjs・2026-12-28〜・Addness fc1958b6）

- ボス5体の称号・部位・素材・記憶の頁の数・天守のミッションは BOSS。
- 品・だいじなもの・称号・魔法・エリアがデータに無い時、ボスの数・部位・記憶の頁の合計（90）が変わった時は、組み立てが止まる。
- 装備は gear/vagary.html、エミネンスの目標は roe-list.html に置き、写さない。
- 元は公式フォーラム 46530・47900・48563・54524・54498・54500、用語辞典 32908 ほか。照合は FFXIclopedia。BG Wiki は使っていない。
- 割れている所：Perfidien と Plouton の出し方の2つ目、ハデス用の宝珠の交換に奈落の水が要るか、キャンペーンの交換の数。

## デュナミスの進め方（dynamis.html・src/dynamis.mjs・2026-12-28〜・Addness fc1958b6）

- 昔からある10エリアの方。〔Ｄ〕は divergence.html。両替は currency.html、レリックウェポンの順番と数は rema.html、IL119の打ち直しは relicreforge の側に置き、写さない。
- 品・だいじなもの・称号・エリアがデータに無い、延長の合計が60分でない、図譜の頁とNMの数が合わない、レリック装束の出るエリアが合わない時は、組み立てが止まる。
- 元は公式の告知8本（2008〜2015年）と用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。文と資料の対応は _work の vanadb-dynamis-20261228/dynamis_sources.txt。
- 割れている所：石像とNMの座標の十数か所（前が用語辞典、後ろが英語）、香木の根と穿孔翼の効き方、クフィムの図譜11頁と12頁。Animated のNMの座標は、ほとんど合わないので載せていない。

## ビシージの進め方（besieged.html・src/besieged.mjs・2026-12-28〜・Addness fc1958b6）

- 行軍レベル・兵力・報酬の上限、五蛇将の支援、3つの軍のNM、捕虜、皇都防衛値、魔笛の取り返し方。サンクションは signet.html、装備は gear/besieged.html に置き、写さない。
- 品・だいじなもの・状態・エリア・五蛇将クエストの名前がデータと合わない時、レベル・五蛇将・捕虜・NMの数が変わった時は、組み立てが止まる。行軍レベルが増えたら、ここを足す。
- 元は公式の告知13本（2011〜2026年4月）と用語辞典、照合は FFXIclopedia（古い版が多い）。BG Wiki は使っていない。文と資料の対応は _work の vanadb-besieged-20261228/besieged_sources.txt。
- 割れている所：薬が配り直されるきっかけ、捕虜を助けた報酬、キキルンの傭兵が出る防衛値。

## メナスインスペクターの進め方（menace.html・src/menace.mjs・2026-12-28〜・Addness fc1958b6）

- 6エリアの色・Veil・紋章・ボス・称号・素材・NM5体と「???」の座標は AREA。レリック装束「+2」の素材は src/reforge.mjs の REL から出す。
- 品・だいじなもの・称号・エリアがデータに無い、NMとボスがエリアのページに居ない、NMの数が変わった、打ち直しの素材を落とすボスが無い時は、組み立てが止まる。
- 装備は gear/menace.html、強化で付く値は augment.html#air に置き、写さない。
- 元は公式の告知8本（2013〜2021年）と用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。文と資料の対応は _work の vanadb-menace-20261228/menace_sources.txt。
- 割れている所：閉ざされた領域のウィジャボードに要る紋章、特別報酬に地下空洞のNMの装備が入るか、Sinaa と Plaguevein Bats の「???」の座標、成功した後の残り時間（公式は5分、用語辞典の1つは6分）。

## アビセアの進め方（abyssea-guide.html・src/abysseaguide.mjs・2026-12-28〜・Addness fc1958b6）

- src/abyssea.mjs はNMの一覧（abyssea-nm.html）で別の物。進め方は、NMの一覧とエリアのページを書き出した後に呼ぶ（NMへのリンクを、できたページの id で確かめるため）
- 入口とクエストのNMは AREA、ジェイドは JADE（数はデータと照らす）、アートマは ATMA、弱点の候補は RED・BLUE・YEL。品・だいじなもの・NMが無い時は、組み立てが止まる
- 元は公式コンテンツガイド（i18n/abyssea.xml）と公式の告知、用語辞典。照合は FFXIclopedia。文と資料の対応・割れている所は _work の vanadb-abyssea-20261228/sources.txt

## インカージョンの進め方（incursion.html・src/incursion.mjs・2026-12-28〜・Addness fc1958b6）
- NM の表（6体・固有の装備14品）が元。数が変わるか、品・だいじなもの・称号・エリアの名前が data に無いと、組み立てが止まる。
- 装備は gear/incursion.html、マントに付く値は augment.html#jse に置き、写さない。
- 元は公式の告知8本（2014〜2017年）・公式のコンテンツガイド・用語辞典・ファミ通.com（2014年11月）、照合は FFXIclopedia。BG Wiki は使っていない。文と資料の対応は _work の vanadb-incursion-20261228/sources.txt。

## シニスターレインの進め方（sinister.html・src/sinister.mjs・2026-12-28〜・Addness fc1958b6）
- 烏秋（20978）は、FFXIclopedia の記事名が「Ochu (Katana)」で道具が拾えないので、src/obtain.json と src/augffo.json に手で足した（2026-12-28）。取り直した時は、残っているか見る
- 相手の表（9組・固有の装備37品・包9つ・盟3つ）が元。数が変わるか、品・だいじなもの・技・称号・エリアの名前が data に無いと、組み立てが止まる。
- 装備の性能は gear/sinister.html、オーグメントの値は augment.html#sr に置き、写さない。
- 元は公式の告知5本（2015年8・9・11月、2018年10月の2本）と用語辞典、照合は FFXIclopedia。公式のコンテンツガイドに項目は無い。BG Wiki は使っていない。文と資料の対応は _work の vanadb-sinister-20261228/sources.txt。

## レイヴの進め方（reives.html・src/reives.mjs・2026-12-28〜・Addness fc1958b6）
- エリアは AREA（障害物14・巣10）、サバイバルスキルは SKILL、七支公と装備は NK。数が変わるか、品・だいじなもの・技・称号・エリア・クエストの名前が data かページに無いと、組み立てが止まる。
- 装備の性能は gear/wildkeeper.html、七宝で付く値は augment.html#naakual に置き、写さない。
- 七支公の装備70品は reives.mjs の WKR_GEAR から gear.mjs にも渡す（入手の見出しに「Wildskeeper」が無い25品が、装備一覧から抜けていた）
- 元は公式の告知（2013〜2026年）と公式のコンテンツガイド・用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。割れている所（巣に要るスキル・同盟戦績の上限）は、両方を書いている。文と資料の対応は _work の vanadb-reives-20261228/sources.txt。

## ミーブル・バローズの進め方（burrows.html・src/burrows.mjs・2026-12-28〜・Addness fc1958b6）
- プログラム1〜4は PG（ソロムグ原野20・バタリア丘陵12）、ボスと装備は BOSS、活動値の交換は EX、干物の交換は WORM、魔道紙は PAPER。数が変わるか、品・だいじなもの・技・称号・エリアの名前が data かページに無いと、組み立てが止まる。
- 装備の性能は gear/meeble.html に置き、写さない。ボスと交換の装備83品は burrows.mjs の MB_GEAR から gear.mjs にも渡す（プラーンリングが装備一覧から抜けていた）
- 元は公式の告知（2012〜2016年）と公式のコンテンツガイド・用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。割れている所（支援の段階の上がり方・魔道紙の効果を選べるか・Dreyruk のエリア）は、両方を書いている。文と資料の対応は _work の vanadb-burrows-20261228/sources.txt。

## メイジャンの試練の進め方（magian.html・src/magian.mjs・2026-12-29〜・Addness fc1958b6）
- 武器は W（14種類。箱の武器・NM・納める品・TPボーナスの武器）、後の5体のNMは SET（5組）、NMのエリアは NM（69体）、石印は GEO。数が変わるか、品・だいじなもの・エリアが無い、NMが地図のページに無い、武器のレベルが合わないと、組み立てが止まる。イージス・オハン・ギャッラルホルン・ダウルダヴラと、試練のLv99の武器（src/augmagian.json）に、アイテムレベルの付いた形ができた時も止まる（「Lv99が仕上がり」「Lv99が最後」と書いているため）。
- 仕上がりの性能は augment.html、コイン武器は echoes.html、フェローの受ける条件は fellow.html に置き、写さない。装備の一覧は gear/magian.html。
- contents.html は後で作られるので、そこへのリンクは存在を確かめない。
- 元は公式の告知（2010〜2019年）と用語辞典、照合は FFXIclopedia。BG Wiki は割れた所の確かめだけ。割れている所（戦闘不能の時の数え方・ピクシーの解放の装備・コイン30枚か50枚か・属性の杖IIIの数）は、ページの中に書いている。文と資料の対応は _work の vanadb-magian-20261229/sources.md、表の照合は同じ場所の check.mjs。

## ワークスコールの進め方（coalition.html・src/coalition.mjs・2026-12-28〜・Addness fc1958b6）
- 依頼は W（6つのワークス・13種類・95）、届け先ごとの報酬は BIV、エルゴン・ローカスは LOC（30）、開拓応援の答えは BOOST、増築は BUILD、ワープのルーンは RUNE。数が変わるか、品・だいじなもの・エリア・系統・特殊技・クエストが無いと、組み立てが止まる。
- 報酬は 2015年9月の公式の表（フォーラム 48563）。英語の資料の報酬はその前の数字なので使わない。用語辞典の「進路確保:マリアミ渓谷」の1枚4,200は写し間違いらしく、公式の4,250を使う。
- 英語の Advisor は「チーフ」、Contributor が「アドバイザー」。段階の名前は順番で合わせる（名前の訳で合わせない）。
- contents.html は後で作られるので、そこへのリンクは存在を確かめない。
- 元は公式の告知・公式コンテンツガイド・用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。未確認は、今のワークスランク・F.ビバックの様子・サービスの値段・拠点物資を受けられるワールドがあるか。文と資料の対応は _work の vanadb-coalition-20261228/sources.txt、表の照合は同じ場所の check.mjs。原文との読み直しと直した所は vanadb-coalitioncheck-20261228（fix.mjs・x.mjs）。

## パンクラティオンの進め方（pankration.html・src/pankration.mjs・2026-12-28〜・Addness fc1958b6）
- 両替は COIN、頭装備は HEAD、係員は CAGE、限界FPは FP、ジョブは JOB、獣性のFPは COST、指示は ORDER。種族（70）・ステージ（4）・指示（9）・獣性の段（10）の数が変わるか、品・だいじなもの・エリア・系統のページが無いか、頭装備の性能や限界FPの計算が合わないと、組み立てが止まる。
- 公式の名前は「獣性」（Feral Skill）と「テンプラメント」（Temperament）。「フェラル技能」「気性」は検索の言葉だけに入れている。
- 限界FP・種族ごとのジョブ・獣性のFP・係員の名前・指示の働きは、FFXIclopedia だけが元。日本語の名前を確かめられていない獣性と指示は、中身で書いている。
- 元は公式の告知（2007年9月）と用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。未確認は、今の試合の様子・2014年7月のジェトンの不具合が直ったか・第2と第3ステージの場所。文と資料の対応は _work の vanadb-pankration-20261228/sources.txt。

## コンフリクトと遠征軍の進め方（conflict.html・src/conflict.mjs・2026-12-28〜・Addness fc1958b6）
- バリスタの試合場は BF、レベル制限は LV、交換券は VOU、襟章と称号は RANK と JOBS、ブレンナーの公式戦は BR、遠征軍の行き先は DEST、ガードは GUARD。日（15）・行き先（13）・ジョブ（22）・交換券（23）の数が変わるか、品・だいじなもの・称号・アビリティ・エリア・獣人の名前がデータに無いと、組み立てが止まる。
- 出る獣人は、data/mobs.json の「種族＋ジョブ」の名前（Hobgoblin Warrior など）で確かめている。アンティカ（Contantican）は、FFXIclopedia の一覧に無い。獣人旗の場所・ガードの場所・個人戦績の数・バリスタの経験値は、FFXIclopedia だけが元。
- バリスタライセンスの取り方は subquest.html#ballista に置き、重ねない。
- 元は公式の告知（2002〜2019年）と用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。割れている所（テレポのポイント・メリファト山地の休み時間・ジャグナー森林の道具・箱庭のライセンスと予約・ブレンナーの点・獣人旗が同じ所に立つか）は、両方を書いている。文と資料の対応は _work の vanadb-conflict-20261228/sources.txt。

## 進め方のページの出どころの印（src/srcmark.mjs・2026-12-29〜・Addness fc1958b6）
- 「（用語辞典だけが元）」「（英語の資料だけが元）」を [辞]・[英] に替え、意味を目次の前に1回だけ出す。書き出しを srcMarks(fitTables(html)) にするだけで、本文の JI・EN は変えない。fitTables(html) の形で書き出す30ファイルに当ててある（印が出るのは25ページ）。assault・augment・campaign・diverge・masterlevel・moggarden・relicreforge・rolls・signet・sortie は書き出しの形が違うので当てていない。

## モブリンズメイズモンガーの進め方（mazemongers.html・src/mazemongers.mjs・2026-12-28〜・Addness fc1958b6）
- 9つの課は KA、メイズルーン100種（形・属性・効き目・使える課・手に入れ方）は RUNE、傭兵課の敵と装備は YO、警備課調練室は CH、マーブルで替える装備は SHOP。ルーンの名前は data/item_descriptions.lua の「○○」と読める、から取る。ルーン（100）か装備（48）の数が変わるか、品・だいじなもの・技・魔法・称号・エリア・敵の名前がデータに無いと、組み立てが止まる（敵は src/wiki_nms.json のゴユの空洞。そこに無い名前は NOT）。
- ルーンの形・属性・値段は、用語辞典と FFXIclopedia を機械で突き合わせて全部合った（_work の vanadb-mmm-20261228/runecheck.mjs）。使える課は FFXIclopedia だけが元。水産課で釣れる魚は、ふつうの魚と別の品（5785〜5809）
- 装備の性能は gear/maze.html に置き、写さない。装備48品は MAZE_GEAR で出している（ターコイズピアスとＭＭＭダンゴＳが、装備一覧に無い）
- 元は公式の告知（2008〜2017年）と用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。割れている所（駆除部3課のマーブル・第2営業部の敵のレベル・009の納品課・Alicanto の場所・Dicey Dorcus の系統・水産課のロックが出る時・調練室4段階目の経験値・六奏がある時のおたからポイント・021〜028と086〜093の効き目）は、両方を書いている。文と資料の対応は _work の vanadb-mmm-20261228/sources.txt。

## レギオンの進め方（legion.html・src/legion.mjs・2026-12-28〜・Addness fc1958b6）
- 4つの間（敵・陣・装備・免罪符・称号・交換品）は HALL、天衡の間は MUL・MULX、はじめから替えられる指輪は RING。装備の数（82）か免罪符の数が変わるか、品・だいじなもの・技・魔法・称号・エリア・敵の名前が data に無いと、組み立てが止まる（敵は data/mobs.json のエリア183・287。Soaring Corse・Soaring Vampyr・Veiled Sandworm・Veiled Alicorn・Paramount Avatar は mobs.json のNMの一覧に無いので、外してある）。
- 装備の性能は gear/legion.html に置き、写さない。装備82品は legion.mjs の LEGION_GEAR で出している（トリプルスサブリガと翡翠が、装備一覧から抜けていた）
- 元は公式フォーラムのバージョンアップ情報（2012〜2026年）と用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。割れている所（風の間の螢惑の免罪符・マケットリングを落とす敵・勲章が落ちる時・ウエスクパールの称号・Lofty Zilant の手下・Paramount Avatar の数）は、両方を書いている。文と資料の対応は _work の vanadb-legion-20261228/sources.txt。

## マスタートライアルの進め方（master.html・src/master.mjs・2026-12-28〜・Addness fc1958b6）
- 7つの戦い（入る品・入口・調べる所・人数・報酬・称号）は MT。戦いが増えたら MT に足し、敵（FOE）・行き方・注意・「変わった所」も足す。数が変わるか、品・だいじなもの・技・アビリティ・魔法・称号・エリア・敵の名前がデータに無いと、組み立てが止まる（Manifest's Diabolos だけは、データに無い名前として外してある）。
- 装備の性能は gear/master.html に置き、写さない。装備7品は master.mjs の MT_GEAR で出している
- 元は公式フォーラムのバージョンアップ情報（2016年5月〜2026年12月を全部見た）と用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。FFXIclopedia には戦いそのものの記事が無いので、敵の動きは用語辞典だけが元。割れている所（宮司からの招待状の時間・星唄が要る人・天帝の翼を持つ人）は、両方を書いている。文と資料の対応は _work の vanadb-master-20261228/sources.txt。

## ウォークオブエコーズの進め方（echoes.html・src/echoes.mjs・2026-12-28〜・Addness fc1958b6）
- 敵・ボス・装備（通常とサージウォーク）は WK、コイン武器は COIN。数が変わるか、品・だいじなもの・技・魔法・ウェポンスキル・称号・敵・エリアの名前が data かページに無いと、組み立てが止まる。敵は data/mobs.json のエリア182と合わせる（Glaciated Yanthu と Entombed Yanthu だけは mobs.json に無い）。
- 装備の性能は gear/echoes.html に置き、写さない。装備134品は echoes.mjs の WOE_GEAR で出している（ウェザリンシールドが装備一覧から抜けていた）
- 元は公式のコンテンツガイドと公式の告知（2010〜2025年）・用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。割れている所（ミッションの条件・小袋の枚数・Anguis の技が始まるHP・Berry Syrup の出方・秘術の前提クエスト）は、両方を書いている。文と資料の対応は _work の vanadb-woe2-20261228/sources.txt。

## スカームの進め方（skirmish.html・src/skirmish.mjs・2026-12-28〜・Addness fc1958b6）

- スカームの4エリアは AREA、胴のランクごとの時間と条件は GOAL、足のランクの支援は LEG、NMとボスは RALA・KAZ、武器は WEP・AWEP、ユデイモンの部品は EUD、ヨルシア森林の味方と敵は VAL・MAL。
- 品・だいじなもの・称号・エリアがデータに無い、ララ水道のNMがエリアのページに居ない、NMの数が条件と合わない時は、組み立てが止まる。
- 装備は gear/skirmish.html、霊石と石で付く値は augment.html#divainy・#alluvion に置き、写さない。
- 元は公式の告知16本（2013〜2026年）と用語辞典、照合は FFXIclopedia。BG Wiki は使っていない。アルビオン・スカームの中身は英語の資料が薄く、用語辞典だけが元の所が多い。文と資料の対応は _work の vanadb-skirmish-20261228/skirmish_sources.txt。
- 割れている所：組み立ての手数料（ギルか同盟戦績か）、霊石で付ける手数料（500か3,000）、シルダス洞窟の胴Vの全滅の数（100か99）、段階を上げる手数料（4,000か5,000）、黒石がララ水道・シルダス洞窟で出るか、味方として出るユデイモンリングのモンスターが倒された時の影響。

## オデシーの進め方（odyssey-guide.html・src/odysseyguide.mjs・2026-12-28〜・Addness fc1958b6）

- 層は FLOOR・ROAD・WARP・HALO、モグセグメントは SEG、シェオル A・B・C のNM50体は NMS、ジェールのボスは GAOL、ランクのRPは NEXT。
- 品・だいじなもの・SPアビリティ・称号がデータに無い時、NMやボスの数・RPの合計が変わった時、ボスが data/odyssey_nms.json と合わない時は、組み立てが止まる。
- 装備と、NMの記録で買える品は odyssey.html、オーグメントの値は augment.html に置き、写さない。
- 元は公式フォーラム 56574・57007・57244・57420・57649・57656・57787・57920・58128・58166・59057・60224・60260、用語辞典 37953・37954・37992・38043・38137・38136・38090・38319・28881・37950。照合は FFXIclopedia。BG Wiki は使っていない。
- 割れている所：イザットが1たまる敵の数、ふつうの敵のリンク、Leucippe の弱体、気付き方、箱から出る素材の数、出口のギル、素材の交換の条件。

## サルベージ（salvage.html・src/salvage.mjs・2026-12-28〜・Addness fc1958b6）

- 旧のパーツは OLD（仕上がりと Lv15・25・35）と DROP（遺構ごとの落とす物）、-II は PLAN（色と装備）・NEED（枚数とお金）・L45（ボスのパーツ）・NM2（図案のNM）・ALEX（アレキサンドライト）。
- 「3つのパーツがどの遺構か」の4通りは、OLD と DROP から計算で出す。75品が4つの遺構に1回ずつ入っていない時、品・Lv・だいじなもの・エリアがデータと合わない時、件数や合計が変わった時は、組み立てが止まる。
- 真輝管の中身と落とす敵は salvage-cells.html、装備の性能は gear/salvage.html に置き、写さない。
- 元は用語辞典 6979・8993・14444・27634・27697・12655・3778・8104〜8106・5898・27701〜27704・15376・15859・16067・15068・15695・13301〜13303。照合は FFXIclopedia。BG Wiki は使っていない。
- 割れている所：【三奏】がある時の証文の間隔、タンジャナ小島とアズーフ島の入口の座標、ゼオルム第4層の南の時間、バフラウ-II 第3層のギアの数、-II のボスのパーツ2か所、亜麻の巾着の数、Ghanraam の受け取り。
- 載せていない物：レベル75の頃の戦い方、巾着の数の合計（用語辞典の表の中で合計が合わない）、銀海-II の1体目の時間（書いた資料が無い）。

## エインヘリヤル（einherjar.html・src/einherjar.mjs・2026-12-28〜・Addness fc1958b6）

- 広間と羽は WING、敵は MOB（英語の資料だけの敵は MORE）、ボスの気を付ける所は BOSS（『』の中は技の名前）、交換品は SHOP、免罪符は ABJ、素材は MAT、オーディンの間の装備の記録は DROP。何回で届くかと、回し方の残りのアンプルは計算で出す。
- 品・だいじなもの・技・称号・エリアがデータに無い時と、件数や計算の答えが変わった時は、組み立てが止まる。ボス18体の名前は src/contentnm.mjs（NMA）と合わせる。ボスごとの素材は contents.html#einherjar-nm、装備の性能は gear/einherjar.html に置き、写さない。
- 元は公式の告知（PlayOnline 3344＝2008/6、公式フォーラム 24154・29149）、用語辞典 12230・15269・15850〜15852・13163・27099・12409・27136・12373 とボスの記事。照合は FFXIclopedia。BG Wiki は使っていない。
- 割れている所：Muninn と Heithrun の効果、Freke にスタンが効くか、Odin のドレッドスパイクを消せるか、敵の出方。広間の免罪符と素材は FFXIclopedia だけが元（同じウイングの記事2つ以上に出ている物だけ）。
- 載せていない物：レベル75の頃の戦い方、敵1体ごとのアンプルの数（書いた資料が無い）。

## ナイズル島（nyzul.html・src/nyzul.mjs・2026-12-28〜・Addness fc1958b6）

- 踏査指令と未開領域を1枚にまとめた。トークンは cost・base・MEN の式から計算する（用語辞典 11734 の式。FFXIclopedia の表の数と全部一致）。Vending Box は BOX、HNMと部位は BOSS、鎮魂武器は VIGIL、ヘッドは HEAD、天文盤は AST、新しい装備75品は NEW。順番のランプの例と回数は solve で全部の並びから出す。
- 品・だいじなもの・技・エリア・称号がデータに無い時と、件数が変わった時は、組み立てが止まる。未開領域のボスとヘッドは src/contentnm.mjs（NY2）、途中のNMは src/nmcontent.json と合わせる。
- 元は公式フォーラム 20743・22097・29149・38752・43134・46974 と PlayOnline の2007年3月の告知、用語辞典 11114・26165・11734・8518・15862・11195・11196・26430・32586・26209〜26211・26226・26232 ほか。照合は FFXIclopedia の2つの記事。BG Wiki は使っていない。割れた所と片方だけの所は、ページの中に書いてある。
- 載せていない物：レベル75・99の頃の編成と攻略の感想、行列の避け方、敵の並びの16通り（英語の資料だけ）、NMごとの不確定アイテムの当たり。

## マスターレベル（masterlevel.html・src/masterlevel.mjs・2026-12-27〜・Addness fc1958b6）

- 必要なポイントは NEED（ML i → i+1）。用語辞典 38412 と BG Wiki が50段とも一致。上限が上がったら NEED・OVER と、合計の歯止め（25772566）を直す。
- Locus・Apex の敵は、組み立てた地図のページから拾う（ZONES のエリア）。地図のページにいるのに拾えない名前があると、組み立てが止まる。

## アンバスケード（ambuscade.html・src/ambuscade.mjs・2026-12-26〜・Addness fc1958b6）

- 表は src/ambuscade.mjs の先頭（GET＝もらえる量、GEAR・OTHER＝必要ポイント、TOTAL＝累計、ARM・WEP＝防具と武器）。同じ表から、素材・チット・パルスアームズなど42品のページに「使い道（アンバスケード）」が出る。
- 元は公式フォーラムのバージョンアップ情報（番号はファイルの先頭）。公式に数が無い物は、用語辞典と FFXIclopedia が同じ物だけ載せる。資料が割れた上限は載せない。
- バージョンアップの告知に、アンバスケードの必要ポイントや獲得量の変更があったら、ここと src/obtain.mjs の AMB を直す。

## 手で確かめた値段と戦利品（2026-12-26・Addness fc1958b6）

- src/shop_price_fix.json＝店の値段が読めない品の値段（数＝ギル、字＝ギル以外。old はウィキの値段が古い品）。src/loot_fill.json＝ヴォイドウォッチと印章BFの戦利品の穴埋め（作り直す道具が読む）。
- 用語辞典の search.cgi は robots.txt で自動の読み取りが禁止。記事のページ（html/番号）だけを1秒以上空けて読む。

## 公式の告知との照らし合わせ（2026-12-25〜）

- 公式フォーラムの「バージョンアップ情報」（forums/15）の表が、値段・交換品・初期値の一番確かな元。交換品は src/official.json（`node tools/official/make.mjs of.json`）→ 品のページの「交換・購入で手に入る」。
- 新しい告知が出たら、表の数字をサイトと照らす（地図の値段・ファントムクォーツのメリット・設定の初期値・ログインポイントなど）。

## アドゥリンの新しいNMと箱（nm-adoulin.html・2026-12-25〜）

- src/orvail.mjs・src/orvail.json（`node tools/orvail/make.mjs <作業フォルダ>`）。バージョンアップで新しい装備が増えたら、まず new.html の品に入手方法が出ているかを見る（12/9 の20品は、2週間なにも出ていなかった）。

## エミネンス・レコードの成長の目標（roe-goals.html・2026-12-25〜）

- src/roe.mjs・src/roe.json（`node tools/roe/make.mjs <作業フォルダ>`）。目標が増えたら用語辞典 30979・40250 を取り直して作り直す。

## 敵対心（enmity.html・2026-12-25〜）

- src/enmity.mjs・src/enmity.json（`node tools/enmity/make.mjs <作業フォルダ>`。公開データの魔法とアビリティの敵対心）。

## 敵の感知（mob-detect.html・系統のページの「見つかり方」・2026-12-25〜）

- src/detect.mjs・src/detect.json（`node tools/detect/make.mjs <作業フォルダ>`）。用語辞典「感知」の表と公開データを系統ごとに照らす。
- 地図のページの「襲ってくる」：data/mobs.json の fams の5つ目。`node tools/detect/aggro.mjs <作業フォルダ>` が外のウィキとエリアごとに照らし、食い違いを src/aggro.json に書く（12/25：2,226件中97.2%が一致）。

## クエストの一覧に出ない頼まれごと（subquest.html・2026-12-27〜）

- src/subquest.mjs に手で書いた。元の記事は先頭のコメント。用語辞典とFFXIclopediaで合った事だけ。片方だけは※（用語辞典）・†（FFXIclopedia）。品のページの「使い道」（subUse）も同じファイル。
- 長い文は table.grid.stack に入れない（スマホで縦に割れ、PCで横にはみ出す。view.mjs の「はみ出し 0」では気づけないので画像を見る）。.tbl.simple2 の .r を使う。

## フェロー（fellow.html・2026-12-25〜）

- src/fellow.mjs に手で書いた。元の記事は先頭のコメント。
- クエストの題名を用語辞典から引く時は、同じ英語名の「技」の記事を拾わないか見る（冥闇・天光がカタカナの技の名前になっていた）。

## シグネット・サンクション・シギル・イオニス（signet.html・2026-12-25〜）

- src/signet.mjs に手で書いた。元の記事は先頭のコメント。

## エミネンス・レコードの目標の一覧（roe-list.html・roe-once.html・2026-12-25〜）

- src/roelist.mjs・src/roelist.json（`node tools/roe/list.mjs <作業フォルダ>`。必要なファイルは道具の先頭に書いた）。用語辞典と公開データを1件ずつ照らし、違いを画面に出す。目標が増えたら取り直す。品のページの「エミネンス・レコードの報酬でもらえる」もここから出る。
- src/unitynm.json＝ユニティの討伐目標のNM44体が、どのユニティの目標か（用語辞典32202から。作り方は家PC _work/vanadb-tenken15-20270101/uc.mjs）。roe-nm.html の「出るユニティ」に使う。元データに新しい体が増えると「—」になる。

## モグガーデン（moggarden.html・mogmonster.html・2026-12-25〜）

- 作りは src/moggarden.mjs。元は src/moggarden.json（畑の種45種・木立・鉱脈・網・漂着物）と src/mogmon.json（モンスター飼育84種）。どちらも番号だけ持ち、名前はゲームのデータから出す。
- 作り直す時：用語辞典の記事を作業フォルダの mg/記事番号.html に置き（1秒に1回・search.cgi は使わない）、`node tools/moggarden/points.mjs <作業フォルダ>` と `node tools/moggarden/make.mjs <作業フォルダ>`。後ろの方は FFXIclopedia「Monster Rearing/◯◯」（wk.json）と84種を突き合わせ、食い違いを全部出す。
- 品のページの「モグガーデンで手に入る」と一覧の一言は mogUse から自動で出る。

## クエスト・ミッションの題名と場所の直し（2026-12-25）

- data/quests.json を読む所は、必ず src/quest_fix.mjs の fixQuests を通す。題名は JA_FIX、受ける場所の座標は src/quest_loc.json（`node tools/quests/loc.mjs <作業フォルダ>`。用語辞典と FFXIclopedia が一致して、元データだけが違う物）。

## 魔法のページの「効果」（src/spellmore.mjs・2026-12-25〜）
- 効果はゲーム内の巻物・楽譜などの説明の「効果:」から自動で出る（新しい巻物が増えれば自動で増える）。説明の無い魔法（青魔法・召喚獣など）には出さない
- 基本の効果時間は src/spell_dur.json（手で回す：node tools/spelldur/make.mjs）。2つの資料が同じ秒数の物だけ。食い違う物は載せない
- 召喚獣を呼ぶ魔法のページに、その召喚獣の契約の履行の表

## フェイス1体ずつのページ（src/trustpage.mjs・2026-12-25〜）
- src/trusts.json（ジョブ・武器・WS・アビリティ・特性・習得・動き方）は手で回す：① tools/missions/ffo_get.mjs で用語辞典の各フェイスの記事を控えに取る ②「特徴」の表を拾う ③ 習得と動き方は、記事を読んで自分の言葉の短い事実にする（文は写さない）④ node tools/trusts/make.mjs <表.json> <文.json>。材料と決まり（RULE_T.md）の控えは家PC _work/vanadb-steps
- 使う魔法とレベル・WS は data/lsb.json の trustUse（毎日取り直す）。メインジョブは2つの資料で113体が一致・違うのは2体（ナジャ(UC)・モリマーは用語辞典の方を出す）
- 魔法のページと WS のページの「◯◯を使うフェイス」は、上の2つから自動で出る
- 歯止め：data/trusts.yaml のフェイスが100体を切ったら取り込みを止める（12月に置き場が変わって、全員のジョブが「—」のまま公開されていた）

## 空の列の点検・前後の比較（2026-12-25〜）
- node tools/check/empty.mjs：一覧の列が9割以上「—」になっていないか。取り込み元の置き場が変わると、行の数は足りているのに中身だけ空になる（件数の歯止めに掛からない）。IL・スタック・メモ・「落とす物」などは元から空が多い列
- node tools/check/snap.mjs 控え.json → 直す → 組み立て → node tools/check/snap.mjs 控え.json --diff：変わったページが数秒で出る
- 取り込み（src/fetch_*.mjs）を変えたら、送る前に node src/guard.mjs も手元で通す。数が大きく変わるのが正しい時は node tools/guard_base.mjs で基準を作り直す

## 品のページの「使い道」（src/matuse.mjs・2026-12-25〜）
- できる物ごとに合成スキル・クリスタル・いっしょに使う素材。24品より多い物はギルドごとにスキルの低い順。合成データの 255 と 0 は「要るスキルが分からない」印なので、どのページでも「?」と出す

## 食事・調度品の「似た物と比べる」（src/likeitems.mjs・2026-12-25〜）
- 食事はいちばん目立つ効果（％の物を先に）の大きい順で前後10品、調度品は同じモグハンスの物を属性値の大きい順。元はページに出ている効果と同じで、自動で増える。検索に載せる判定の字数には数えない（build.mjs の id="like"）

## 巻物のページ（src/scrollinfo.mjs・2026-12-25〜）
- 覚える魔法のジョブとLv・MP・詠唱・再詠唱・効果時間・同じ系統の巻物。元は data/spells.lua（100以上の数字はジョブポイントの数）

## アビリティの「効果」（src/abfx.json・2026-12-25〜）
- アビリティの一覧とジョブ別のページの、名前の下の短い説明。番号 → 文。元はFF11用語辞典の各記事で、文は写さず事実だけを自分の言葉にした物。手で回す：tools/missions/ffo_get.mjs で記事を取る → 決まり（家PC _work/vanadb-steps/RULE_AB.md）どおりに書く → 数字が元の記事にあるか照合

## ファントムロール（rolls.html・2026-12-25〜）
- src/rolls.mjs・src/rolls.json（node tools/rolls/make.mjs <用語辞典の31記事の控え> <公開データの計算表>）。出目の数字は用語辞典、違うロールはページの下に書く

## 手で書いた入手方法（src/hand_acq.json・2026-12-25〜）
- どの元データにも入手方法が無い素材42品だけ。用語辞典で確かめた物

## ジョブ特性の「効果」（src/trfx.json・2026-12-25〜）
- 特性の一覧とジョブ別のページ。作り方はアビリティの「効果」と同じ（決まり＝家PC _work/vanadb-steps/RULE_TR.md）。覚えるジョブとLvは data/lsb.json の traits から毎日自動

## 状態（強化・弱体）の「どうなるか」（buffs.html・src/buffx.mjs・2026-12-25〜）
- 上から順に、src/buff_fx.json（手で書いた文。番号 → 文）→ 状態異常のページの文 → 同じ名前のアビリティの効果 → 同じ名前の魔法のゲーム内の説明。新しい状態が増えて「—」になったら buff_fx.json に足す
- 契約の履行の「効果」は src/abfx.json に入れた（アビリティの一覧・召喚士のページ・召喚獣の魔法のページに出る）。ファイアIIなど属性の名前の履行は、同じ名前の魔法の記事しか無いので「◯属性の魔法ダメージ」とだけ書いた
- 作り方と決まりは家PC _work/vanadb-steps の RULE_P.md

## モンスターの技の「どうなるか」（src/mobskill_fx.json・2026-12-25〜）
- `node tools/mobskill/make.mjs <有志の公開データの控え>`（data と scripts/actions/mobskills だけの控え。`git clone --depth 1 --filter=blob:none --sparse` → `git sparse-checkout set scripts/actions/mobskills data`）。技1つ＝1ファイルの決まった書き方から、範囲・ダメージの種類・追加効果・分身を日本語にする。敵や運で変わる物は、追加効果を書かない
- 出る所：モンスターの技の一覧（monster-abilities.html）と、系統のページの「使う技」。手で回す
- 用語辞典の技の記事43件と照らして、範囲39/42・追加効果19/23・属性7/8・分身29/33が一致（12/25）

## 青魔法の「効果」（src/blue_fx.json・2026-12-25〜）
- 青魔法196種のページと、魔法の一覧（白・黒・忍術・歌・風水もゲーム内の説明の「効果」）の名前の下に出る。元はFF11用語辞典の各記事の「青魔法」の節で、文は写さず事実だけ。決まりは家PC _work/vanadb-steps/RULE_BL.md。新しい青魔法が増えたら足す
- 用語辞典の記事が「自動的に遷移」だけの時は `node tools/missions/ffo_redirect.mjs` で行き先を引いて取り直す

## 魔法の「効果」の続き（src/spell_fx.json・2026-12-25〜）
- 説明の品が無い魔法の「効果」は、番号 → 文の表（35件。敵専用・ギフト・召喚獣）。それも無い時は、同じ系統の下の段（ファイアVI → ファイアV）の説明を「◯◯の上の段の魔法です」と付けて出す（src/spellmore.mjs の lower）

## だいじなものの「説明」（src/kifx.mjs・2026-12-25〜）
- 何に使うか・どこでもらうか。src/ki_fx.json（番号 → 文。元はFF11用語辞典で、文は写さず事実だけ。決まりは家PC _work/vanadb-steps/RULE_KI.md）→ モンスター飼育の応援と思い出（src/mogmon.json から自動）→ 名前の型（オーケストリオン譜・ジョブエモーション）
- 用語辞典の記事名は「：」が半角の「:」。名前で引く時は半角に直してから探す

## モンスターの技の説明の順番（src/mobskill.mjs・2026-12-25〜）
- 用語辞典の表（src/mobskill_ffo.json・tools/mobskill/ffo.mjs）→ 公開データ（src/mobskill_fx.json・tools/mobskill/make.mjs）→ 手で書いた文（src/mobskill_hand.json）

## 食事の「効果ごとの上位」・読み込み番号（2026-12-25・Addness fc1958b6）
- food.html：何も選んでいない時は「効果ごとの上位」（src/foodtop.mjs・自動）を出し、効果か名前を選ぶと src/food.js の一覧に替わる。上位の表は最初から本文にあるので、検索からも読める
- css・js の `?v=` はファイルごと（VER['food.js'] の形）。全部の合算にすると、1つ直すたびに全ページの読み込み先が変わる
- 魔法：プレイヤーが覚えられず、本文が300字に満たないページは検索に載せない（36ページ。build.mjs。中身が増えれば自動で戻る）

## マウントの入手・技の説明の補い（2026-12-25・Addness fc1958b6）
- mounts.html と ki/mounts.html の「入手のしかた」：src/mount_get.json（名前 → 文。元はFF11用語辞典の各マウントの記事。手で回す）。新しいマウントが増えたら1行足す（無い時はゲーム内の説明が出る）
- モンスターの技で説明が空の物は、同じ名前（日英とも）の技の説明 → 同じ名前のプレイヤーのアビリティの効果、の順に補う。どちらも、そうと分かる言葉が付く（src/mobskill.mjs）
- だいじなものの名前の型（補給物資・遠征軍参加証・トリビューン・預り証・モーグリの応援）は src/kifx.mjs

## 性能ごとの装備一覧（stat/◯◯.html・src/statpages.mjs・2026-12-25〜・Addness fc1958b6）
- 「ファストキャスト 装備」のように性能の名前で探す人向けの固定のページ（68種）。部位ごとの上位15件と、ジョブごとに各部位の最大を足した合計の目安
- 元は build.mjs の equip だけ（説明文の、いつでも効く分）。オーグメント・セット効果・条件付きは入らない。合計からは、ほかの部位もふさぐ装備（coverOf）も除く
- ページを足す時は STAT_PAGES に1行。サイト内検索・性能で探す・上限のページ・装備のページのリンクは自動で付く。ページ名の終わりを「-数字」にしない（検索に入らない）
- ペットを強くする装備（stat/pet-◯◯.html・src/petstat.mjs・5ページ）：説明文の「ペット:」「召喚獣:」などの後の性能を、性能ごとに上位8件。場所の決まった性能（ドメインベージョンなど）の後に続く物は入れない

## 免罪符と解呪（abjuration.html・src/abjuration.mjs・2026-12-25〜・Addness fc1958b6）

- 元は src/abjuration.json（`node tools/abjuration/make.mjs`。約2秒。公開データの対応表を取り、ゲーム内の説明文「『◯◯』の解呪に必要」と122組とも一致するかを出す。新しい免罪符が増えた時に手で回す）。
- 免罪符と呪われた品のページには「解呪でできる装備」、入手方法に解呪の話が無い装備には「解呪で手に入れる」を出す。

## 品の「使い道（クエスト・試練・強化）」（src/usedin.json・src/usedin.mjs・2026-12-25〜・Addness fc1958b6）

- 元は FFXIclopedia の各アイテムのページの「Other Uses」。`node tools/usedin/fetch.mjs <控え.json>`（約3分・裏で回す・途中から続けられる。断られたら「無い」と数えずに止まる）→ `node tools/usedin/make.mjs <控え.json>`（1秒）。月に1回くらい、または新しいクエストが増えた時に手で回す。
- サイトの英語名とちょうど同じ名前だけつなぐ。つながらない物は最後に種類と件数を出す。進め方（quest_steps）から出した「渡す品」にもうあるクエストは、重ねて出さない。
- カギの「使い道」は src/chest.mjs の keyUse（data/treasure.json）。

## 魔法の「覚え方」（src/more.mjs の learnHtml・2026-12-25〜・Addness fc1958b6）

- 巻物の入手先の一言、ジョブポイントで覚える物、ジオ系を覚える場所（src/geores.json。`node tools/geores/make.mjs`・2秒・手で回す）。
- spells.lua のレベルが100以上の物は、レベルではなく「Lv99で使ったジョブポイントの合計」。画面には必ず JP を付けて出す（lvJp・lvShow）。
- インデ系は「plate of ◯◯」、学者の陣・門の計は「◯◯ schema」という英名なので、日本語名で品とつなぐ（plateOf）。

## 青魔法の「覚えられる敵」（src/blue_acq.json・2026-12-25〜・Addness fc1958b6）

- 元データから「同じ名前の技を使うモンスター」を出せない33種だけ。`node tools/blueacq/make.mjs`（組み立ての後・2秒・手で回す）。敵とエリアの225組のうち170組は data/mobs.json とも一致。条件つきの注記は src/more.mjs の BLUEN。
- FFXIclopedia に表が無い4種（N.メディテイト・T.アップヒーヴ・A.ライベーション・クルエルジョーク）は、FF11用語辞典と FFXIclopedia と data/mobs.json で確かめて make.mjs に手で書いた（2026-12-26 確かめ直し）。

## 品のページの錬成（src/synergyuse.mjs・2026-12-25〜・Addness fc1958b6）

- 材料の側に「使い道（錬成）」、できる物の側にレシピの中身。元は synergy.html と同じ data/synergy.json。ウィキのつづり間違いは src/synergy.mjs の FIX に足す。
- できる数・スキルが資料に「?」や空の物は、1個・素人にせず「できる数は不明」「スキル不明」と出す（数が書いていないだけの物は1個＝ウィキのひな形の決まり。2026-12-27）。

## 合成のできる数・特殊技法・合成分解（synth/desynth.html・synth/special.html・src/synthx.mjs・2026-12-25〜・Addness fc1958b6）

- 取り込み（src/fetch.mjs）で、できる数（q＝NQ・HQ1〜3）と要るだいじなもの（ki）も残す。分解は data/desynth.json。前は両方とも捨てていて、作り方が「NQ：ポーションＤ　HQ：ポーションＤ」になっていた。
- 外のウィキ（src/wiki_synth.json。`node tools/wikisynth/make.mjs <控え.json>`・約2分半・手で回す）と見比べた結果：できる数 3,907件中 3,891、特殊技法 3,880 が一致。食い違う数はページに「できる数は資料で違います」と出す（src/wikisynth.mjs の alt）。HQの方が少ないなど明らかにおかしい物は、ウィキの数を使う。
- 分解は元データ600件＋ウィキだけにある品の分（※付き）。同じ品が両方にある時、NQ〜HQ3の品が全部同じなのは 562件中 494件。違う時は元データの方を先に出し、外のウィキの方も「資料で違います」と並べる（2026-12-26。クリスタルも同じ物だけを比べて91行。ウィキの空欄は「前の段と同じ」。どちらが正しいかは決められない。BG-Wiki は自動の読み取りを断る画面が出るので使わない）。
- 特殊技法の説明は src/ki_fx.json（だいじなものの一覧と同じ文）。

## アタッチメントの「マニューバの数ごとの効果」（items/automaton-effect.html・src/pup_fx.json・src/pupfx.mjs・2026-12-25〜・Addness fc1958b6）

- `node tools/pupfx/make.mjs <控えの置き場所>`（約5秒・手で回す。からくり士の調整があった月に）。元データの値と外のウィキの表を照らし、97品のうち68品が一致、値が違う12品はページに両方を書く。元データに分かる名前が無い9品は、外のウィキの表から手で写した（HAND）。
- 意味がはっきりしない能力（行動の間隔・負荷など）は出さない。make.mjs の MOD に無い物は、回した時に「出さない能力」に出る。

## 薬品・使う物の「使うとどうなるか」（items/medicine-effect.html・src/med_fx.json・src/medfx.mjs・2026-12-25〜・Addness fc1958b6）

- 使い方：`node tools/medfx/fetch.mjs <控えの置き場所>`（約1分20秒）→ `node tools/medfx/make.mjs <控えの置き場所>`（1秒）。手で回す。新しい薬品が増えた月に。
- 回復の量は、もう1つの資料に数字のある64品のうち63品が一致。効果時間は、もう1つの資料と合った物だけ出す（合わない・書いていない物は時間なし）。食い違いは1品ずつ読んで FIX に書いた。
- どれか1つが出る袋（ランダム）は、数だけでは誤解になるので出さない。食事は food.html の方。
- 道具で読めない品（猛者の薬などの秘薬・姿が変わる品・状態を治す薬など約80品）は tools/medfx/hand.mjs に手で書く。ゲーム内の説明・公開データ・外のウィキを比べ、量の元が1つだけの物は s を付ける（一覧で※、品のページで「◯◯だけで確かめた」）。資料で量が逆だった連射の霊薬・仙薬は、量を出していない。

## 合成のスキル上げ（synth/skillup-◯◯.html・src/skillup.mjs・2026-12-25〜・Addness fc1958b6）

- 素材が全部お店（ギル）で買えるレシピを、合成ごとにスキルの低い順で。素材費はいちばん安い店の合計（クリスタルは入れない）。お店・レシピ・店売りの値段から毎日自動で作る。要るスキルが「?」の物は入れない。

## 店に売ると高い物（sell.html・src/sellhigh.mjs・2026-12-25〜・Addness fc1958b6）

- 店売りの額 × 釣り・採集・栽培・ふつうの敵の落とし物・お店の素材だけの合成。毎日自動で作る。敵は「同じエリアに3体以上湧く」で見分ける（ボスにNMの印が無いことがあるため）。
- 額はもう1つの資料と236品中228品が一致（`node tools/sellcheck/check.mjs`・約3秒・手で回す）。大きく違う2品は DOUBT で外した。
- 「ふつうの敵」は、同じエリアに3体以上湧く敵。湧く数は data/mobs.json の fams の7つ目（1〜7つ目＝名前・最低Lv・最高Lv・技の組・性質の印・離れたレベルの群（無ければ0）・湧く数。src/fetch_mobs.mjs）。5つ目は数ではなく印なので取り違えない（2026-12-27）。
- 食べた時の効果（items/raw-food.html・med_fx.json の f）：ゲーム内の説明に数字が無い生魚・生肉・果物など。2つの資料で能力値が一致した155品と、片方にしか無い物だけ。食い違う9品は載せない。

## 数字の書いていない効果の値（vague.html・src/vague_fx.json・src/vague.mjs・2026-12-25〜・Addness fc1958b6）

- `node tools/vague/make.mjs <控えの置き場所> --show`（約20秒・手で回す）。対象は「二刀流効果アップ」など20種類・301品。元データ・外のウィキ・FF11用語辞典の3つのうち、2つ以上が同じ数字の146品だけ載せる。元データと外のウィキだけだと4割ほど食い違う。
- 用語辞典の記事は tools/missions/ffo_get.mjs で取る（1秒に1回・同時に読まない。約4分）。辞典は +1・+2 を1つの記事にまとめているので、段違いのある品は「ウィキ＝辞典」だけでは決めない。
- **12/26に54品を手で足した**（元は公開データ・FFXIclopedia・用語辞典のどれか。BG-Wiki は照合だけ。根拠：家PC _work/vague-20261226/evidence.md）。make.mjs は src/vague_fx.json を直に上書きするので、流し直す時は控えを取り、足した分を戻す。
- set.html（装備一式の合計）にも足している（vague.mjs の SUM・vagueSum）。効果の種類を増やす時は SUM にも1行。条件付きの品を足す時は、合計に入れないこと。
- 残りは「値をまだ確かめていない装備」として名前だけ出す。食い違い64件の値は同じ所の hold.json。「魔法クリティカルヒットダメージアップ」は、中身が%でなく「魔法クリティカルの時に魔攻+N相当」なので、値を「5（魔攻に換算）」と書く（6品。エボンサボは資料が弱いので載せない）。種類を足す時は make.mjs の K と NEAR、vague.mjs の KS。

## サルベージの真輝管（salvage-cells.html・2026-12-25〜）
- src/cells.mjs。解く物はゲーム内の説明文を組み立ての時に読む（読めなければ組み立てが止まる）。落とす敵は公開データと src/obtain.json（外のウィキ）を重ね、両方にある敵に●。銀海遺構はどちらにも無い。入口：contents.html のサルベージ・遺構の地図3枚・管20品のページ。

## モンストロスの知識（monstrosity-instincts.html・2026-12-25〜）
- src/instincts.mjs。「◯◯の知識」の品の説明文から、効果とコストを組み立ての時に読む。欲しい効果ごとの上位は WANT に1行足すと増える。

## オートマトンのウェポンスキル（items/automaton-ws.html・src/autows.mjs・2026-12-25〜・Addness fc1958b6）
- スキル・連携の属性・マスターの格闘WSとの連携は、組み立てのたびに元データから計算。マニューバ・回数・TP・修正は手で書いた表 W（公開データ・FF11用語辞典・FFXIclopedia。2026-12-26 確かめ直し）。技が増えると組み立てが止まるので、W に1行足す。

## 外の一覧との件数の照らし合わせ（2026-12-25）
- 青魔法・フェイス・マウント・白黒魔法・忍術・風水・WS・頭と両手の装備を、BG-Wiki と FFXIclopedia の分類の一覧と名前で突き合わせた。抜けは無し（見つかった差はオートマトンの技の一覧が無いことだけ → 上のページ）。
- vague.html に「レジスト◯◯効果アップ」「◯◯キラー効果アップ」などを足す案は見送り：2つの資料で数字が合ったのは362品中21だけ。

## 揃える効果（コンビネーション）の値（src/setfx.mjs・src/setfx.json・2026-12-25〜）
- 装備のページの「揃えると付く効果」と、setbonus.html の「2つで〜5つで」。組と値の元は有志の公開データ（LSB の gear_sets）。値は用語辞典「コンビネーション/一覧」・FFXIclopedia と照らし（BG-Wiki は照合だけ）、1つだけの物は ※、食い違う物は文で書く。資料の無い組（ルーワ・ンザメ・ネロ・レイレス・スレート）は数字を出さない（分かったら setfx.mjs の NV に足す）
- 新しい「コンビネーション」の装備が増えると、組の分からない品が6品以上で組み立てが止まる。その時は setfx.mjs の T か NEW に足す
- 検索に載せる判定の字数には数えない（build.mjs の id="combo"）
- ホクスニピアスのランク別の値は src/krank.mjs
- 最強武器の「アフターマス・アフターグロウの中身」は src/aftermath.mjs（武器の種類は data/rema.json）。食い違う値は表に出さず文で書く。<!--how-->〜<!--/how--> の間は、検索に載せる判定の字数に数えない
- src/vague_fx.json の「歌の効果時間延長」14品（カルンウェナンのII〜Vなど）は、手で足した（公開データの item_mods と BG-Wiki・用語辞典のうち2つ以上が一致）。tools/vague/make.mjs で作り直す時は消さないこと
- 2026-12-25：入手方法がリンクだけだった装備59品のうち47品を手で足した（src/obtain.json）。抜けの理由は、ウィキのページ名の違い（Sune-Ate・Laksamana's・Maxixi の (M)(F)・Obtained via などの見出し）。tools/obtain/fetch.mjs は前の分に足す作りだが、取り直した後は site で「入手方法」の欄の中身が空の装備を数えること

## 抜き取り点検で直した所（2026-12-25 23時台・Addness fc1958b6）
- 再詠唱（src/recast_fix.json・src/more.mjs）：元のデータは64秒で一周していて、65秒が「1秒」、90秒が「26秒」になる。23個を直した。新しい魔法で再詠唱が妙に短い時は、用語辞典の値との差が64秒かを見て、番号:[元の値, 正しい値] を足す。ファイナルスピア（665）は資料が割れるので直していない
- ギルドの店（src/fetch_shops.mjs の終わり・src/guildshop_npcs.json）：在庫と営業時間のある店42か所。毎日補充される品だけを、ふだんの在庫の時の値段で載せる。値段の式は外のウィキの4品と一致。新しいNPCが増えたら guildshop_npcs.json に足す（z＝エリアのフォルダ名・g＝ギルド・c＝条件・s＝店の呼び方）
- スキル上げの「いちばん安いお店」は、同じ値段なら三国→ジュノ→白門・アドゥリンの順で選ぶ
- 2回目の点検（23:30）：クエスト2件の手順の抜け、ミッション1件の「どれか1つ」、アタッチメント4品の値、特性3つ（トゥルーショットの覚えるジョブは src/fetch_lsb.mjs で足す）、フェイス1体のWSなど。アタッチメントは tools/pupfx/make.mjs の終わりにも同じ直しを入れた
- クエストの手順（src/quest_steps.json）：「持っていく物」にあって手順に出ない品を全部洗い出し、38件を直した（BG-Wiki で気づき、2026-12-26 に FFXIclopedia の各クエストのページに同じ人・品・座標がある事を確かめた）。段の種類に p（◯◯を置く）を足した。手順に品名を足すと、品のページの見出しが「使い道」→「渡す品」に変わって検索から外れることがあるので、公開の前にサイトマップの前後を比べる（今回の7品は search_keep.json に足した）

## クエストの条件の欄の訳（src/quest_req.mjs・2026-12-26〜・Addness fc1958b6）

- 型（src/quests.mjs の reqOne）に当たらない文だけ、1つずつ訳を書く。WHOLE は欄の全体を始まりで比べ、PART は「,」で区切った1つ分を小文字で比べる。{英語名} はミッション・クエストの日本語名とリンクに変わる。
- 「数字の書いていない効果の値」に、マジックバーストダメージボーナス5品（元データ＝FFXIclopedia の物だけ）を追加。

## 食事の効果時間（src/food_dur.json・tools/food/dur.mjs・2026-12-26〜・Addness fc1958b6）

- `node tools/food/dur.mjs <控えの置き場所>`（約35秒・手で回す。先に組み立てておく）。元データと FFXIclopedia の時間が同じ物だけ載せる。812品中578品が一致、47品は違うので載せない。food.html の605品では446品に付く。

## 入手方法の訳の続き（2026-12-26・Addness fc1958b6）

- 検索に載るページの未訳の型472のうち241を訳した（25,247→25,542 / 27,041）。残りは釣りの言い伝え・催しの古い告知・英語の地名だけの物が多い。訳を書いたら、品名を必ず data/items.lua の en= から引いて照らす（今回は書いた品名のうち9か所が公式名と違っていた）。
- 英語が日本語になると字数が減り、薄いページの判定で検索から外れる事がある。公開の前にサイトマップを比べ、外れた品は search_keep.json に足す（今回10品）。

## クエストの報酬・持っていく物・前提・次・称号の欄の訳（src/quest_req.mjs の PART と CELLS・2026-12-26・Addness fc1958b6）

- PART は「,」で区切った1つ分（小文字）、CELLS は欄の全体（始まりで比べる）。{英語名} はクエスト→品・だいじなもの→魔法→WSの順に引いて、日本語名とリンクに変わる。称号は {T:英語名}。引けない名前は組み立ての時に「名前が引けない」と出る。
- 元データの綴り違いに注意（Healer's Briault→Bliaut、Ken's Escort Reward→award）。公式の呼び名は、用語辞典の記事の英語名で確かめる（Vigil weapon＝鎮魂武器、Kinetic Units＝チャージポイント）。
- 残っている英語は、日本語名を確かめられないクエスト名（Golden Rule など）と、英語表記のままのNPC・敵の名前。
- 残りを数える時は、ページ全体でなく欄（c-req・c-rw）ごとに数える。12/25 は条件の欄だけを見ていて、報酬の欄の約160件を見落としていた。

## 地図の画像と広告（src/mapimg.mjs・2026-12-26・Addness 62ef583c）

- 地図の画像（643枚とリージョンの地図7枚）は載せる。**画像があるページだけ広告を外す**（ボス「地図は残していいんじゃない？　地図を貼ってるページから　広告だけなくすんじゃないの？」）。12/26 14時台に一度画像を外したが、同じ日に戻した。
- 広告を外すのは build.mjs の一番最後。出来上がったページに maps/img/ の画像があれば自動で外れるので、別のページに地図を足しても手当ては要らない。200ページ未満だと組み立てが止まる。
- MAP_IMG を false にすると画像が消え、文も切り替わり、中身の薄いエリアは検索から外れる。maps/ を指す文を足す時は mi('画像がある時', '無い時') で書く。

## 地図のページのクエスト（src/mapsPage.mjs・2026-12-26・Addness fc1958b6）

- 「このエリアで受けるクエスト」「ここに来るクエスト」は、data/quests.json と src/quests_wiki.json の両方から作る。クエストを使う所を新しく作る時は、必ず2つとも読む（12/26まで地図は元データの約530件だけで、約590件が抜けていた）。
- クエスト名の訳（src/obtain.mjs）も、quests_wiki.json の3語以上の名前を引く。

## 画面の住所の書き換えとGA4のPV（2026-12-26・Addness 62ef583c）

- GA4の標準の設定（拡張計測）は、history.replaceState で住所が変わるたびに1PVと数える。検索・一覧の絞り込みを押すたびにPVが増えていた（/search.html は68人で1,146PV）。
- 絞り込みの住所の書き換えは、必ず `History.prototype.replaceState.call(history, null, '', 住所)` と書く。GA4が差し替えるのは history.replaceState だけなので、この書き方なら数えられない。
- 12/26より前の30日のPVは多めに出ている。比べる時は /search.html などを除いた数で見る。

## クエストの二重・日本語名・受けるエリアの点検（2026-12-26・Addness fc1958b6）

- 日本語名：ワークスコールの「Clear」「Survey」が、用語辞典の一般の言葉の記事（クリア・アンケート）に当たって17件が誤っていた。正しくは「進路確保」「地脈調査」。tools/quests/make.mjs は日本語の候補（VERB）から先に引く。
- 受けるエリア：元データは、座標は合っているのにエリア名だけ違う物がある（アヤメがバストゥーク鉱山区 など）。FFXIclopedia と用語辞典の両方が一致した20件を src/quest_fix.mjs の ZONE_FIX で直した。「神器」20件の Zalsuhm はジュノ下層 H-9。
- 二重：外のウィキの「A Discerning Eye」は国別の4つのまとめなので、fixQuests が一覧から外す。
- 手順が空だったクエスト29件のうち27件を埋めた。残り2件（世界の理・少女との約束）は続きが実装されていない物。
- 見つけ方：①同じ英語名・日本語名・綴りの近い名前を並べる ②quest_steps.json の最初の相手のエリアと、一覧のエリアを比べる ③FFXIclopedia の startnpc の欄と比べる（50件ずつ読むので全件で8秒）。
- 報酬の空き43件のうち18件を埋めた（特になし・召喚獣の契約・だいじなもの など）。残りはどちらの資料にも書いていない物。一覧に座標が無い時は、手順の最初の相手の座標で自動で補う（src/quests.mjs）。

## カンパニエの任務のやる事・人数・報酬（src/campaign.mjs・src/campaign_ops.json・2026-12-26〜・Addness fc1958b6）

- `node tools/campaign/make.mjs`（数秒・手で回す）が、用語辞典 13969 の表から246件を読む。「読めた 246 / 246」にならない時は、名前の書き方が変わっている。
- 外のウィキの報酬（src/missions_fill.json の stars）は増額の前の数字が多いので出さない。必要な勲章だけ minrank から使う。
- 気づいた穴：missions_fill.json には、集めたのに画面に出していない欄があった。新しい欄を足す時は、出しているかを1ページ開いて見る。

- ミッションの「使う物」（12/26〜）：missions_fill.json の items を出す。全部が日本語になる物だけ。ならない物は組み立ての時に「ミッションの持っていく物：訳が無い」と出るので、src/mission_items.mjs に書く。目安のレベル（level）は昔の基準なので出さない。
- ロールの表（12/26〜）：rolls.json の plus（装備の「ファントムロール+1」ごと）と bust（バスト）も出す（src/rolls.mjs）。用語辞典だけが元。
- 「持っていく物」（クエスト）と「使う物」（ミッション）には、進め方で「渡す」品のうち欄に無い物を足す（src/quests.mjs の giveMore。クエストの分は、1件ずつ見て決めた表 GIVE にある物だけ出す。表に無い物は組み立ての時に知らせる。自動だけの時は、途中でもらう品など9件が誤りだった。クエストは、前の手で手に入る品とだいじなものを除く。※は付かない）。
- 報酬の点検（12/26）：元データの報酬368件を外のウィキと照らし、食い違う物を用語辞典で確かめて20件を直した（src/quest_fix.mjs の REWARD_FIX）。「奈落の底へ（Return to the Depths）」のギルは資料が3つとも違うので直していない。
- 別のAIの点検（12/26）：ワークスコールを受けるのも報告するのも Task Delegator（95件の手順が、説明係の Civil Registrar になっていた）。用語辞典の記事に台詞が引用されている人を、話す相手と取り違えない。「追憶の風に抱かれて」の受ける場所は資料が割れる（先に話す大工房にした）。

## サイト内検索の、書き方のゆれ（src/find.js の loose・2026-12-26・Addness fc1958b6）

- 点検は `node tools/find/variants.mjs`（約40秒・読むだけ）。全部の名前を、長音なし・小さい字を大きく・ヴ→ブ・記号なしなどに打ちかえて、0件になる物を数える。
- 前は、ゆれの探し直しが「全部カタカナの語」にしか効かず、「+1」・漢字・記号が混じる名前で0件になっていた。探し直しは普通に探して0件の時だけなので、普通に当たる語の結果は変わらない。
- 各ページの絞り込みの欄（app.js・list.js・food.js・augstat.js と、build.mjs の見た目・シリーズの一覧）も、12/26 からひらがな・全角英数・空白区切り（全部の語を含む物）で絞れる。前はカタカナの正しい字だけだった。欄を足す時は、打った語と名前の両方を nrm でそろえてから比べる。
- 絞る欄（.tfilter）の無い長い一覧（.tbl の行が60以上）には、list.js が自動で「名前で絞る」を足す（12/26〜。装備の部位別・シリーズ・合成・クエスト・魔法・品の一覧など）。list.js を読んでいないページには、build.mjs の終わりで足す。表（table.grid）の一覧は、150行以上で行をまたぐ欄（rowspan）の無いページだけに付く。

## WSの連携属性の直し（src/lua.mjs の WSFIX・2026-12-26・Addness cb13ecac）

元データ（Windower の weapon_skills.lua）の連携属性は、7件がゲーム内のヘルプ（「連携属性:○、○。」）と順番か数が違う。ホットショット・タックル・地・迅・ヘラクレススラッシュ・ナビングショット・フェルクリーヴ。読み込む時に WSFIX で直すので、WS・ジョブ・オートマトンのページに全部効く。ブログの記事164（連携ガイド）も同じ7件を直した。元データが直ったら WSFIX から外す。

## 手順のページを資料と照らす（2026-12-26・Addness cb13ecac）

別のAIに「そのとおりに動いた人が損をする所・止まる所を探して」と頼み、出典を読んでから直した。12/26に41ページを見た（synergy・merits・jobpoints・sealbf は説明の文だけ）。次に見る時は、大きなバージョンアップの後に、変わった所のあるページだけ。公開に入れる時は `git add -u` を使う（`git add src` は手元の控えまで入る。.gitignore でも止めた）。

## 入荷の無い店（2026-12-26〜）
- 「お店で買える」に入れるのは、毎日補充される品だけ。入荷の無い品（誰かが売った時だけ並ぶ）は、LSB の guild_shops.lua の restockRate が 0 の物（data/shops.json の店の `no`）と、外のウィキの `restocked = false／no`・「Not automatically restocked」で見分け、src/wikiacq.mjs の mergedShops が `noStock` に分ける。品のページでは「誰かが売った時だけ並ぶ店」に出す
- スキル上げ・金策の一覧は shopOf を使うので、ここが間違うと「素材が全部お店で買える」も間違う（直す前は約300件のレシピが誤り）
- 地図のページの「禁断の口・条件つきで行ける所」：src/zoneway.json（手で回す。元はFF11用語辞典のエリアの記事「隣接エリア」と、アビセア・過去の世界の入口。FFXIclopedia と照らして18か所一致・2026-12-27）。歩いて行ける隣は src/world.json
- 装束の一覧（data/jobsets.json）：`node tools/jobsets/make.mjs` で作り直したら、続けて `node tools/jobsets/fill.mjs write`（略した名前の強化版293品を足す。忘れるとまた抜ける・2026-12-27）

## 段階違い（強化前と強化後）のつなぎ方（src/tiers.mjs・2026-12-27・Addness fc1958b6）
- 強化版は日本語名も短い英語名も略した形になる（エミチョコロネット → ＥＭコロネット+1）ので、日本語名から「+N」を外すだけでは元の品とつながらない。略さない英語名（enl）でつなぐ。国の支給品は合成の材料、種族ごとの防具（ＣＳチュニック+1 など28品）は番号の並びでつなぐ
- 使う所：品のページの「段階違い」「同じシリーズ」「性能が近い装備」、部位ごとの上位、シリーズの早見表。新しく「同じ品の段階」を調べる時は、名前で切らずに `tiersOf().baseOf(e)` を使う
- NMの戦利品（src/wikiNms.mjs の dropId）は、記号の違い・後ろの (Item) (Card)・つづり間違い（DFIX）を直してから引く。引けない名前は出ない（多くはだいじなもの）

## 同じ行が2つ並ぶ物（2026-12-27・Addness fc1958b6）
- 男性用・女性用で番号が分かれる装備（ＭＸカザク+1 など）は、一覧の行と性能ごとの一覧に「男性用」「女性用」「ミスラ用」などを出す（src/build.mjs の raceShort）。性能で探す・装備一式の合計は、items.json の英名の後ろに付ける
- 状態・モンスターの技は、画面に出る中身が全部同じなら1つにまとめる。だいじなものは別々に持てるのでまとめず「同じ名前が4つ（1つ目）」と出す
- からくりの部品は「品」（General）と「付けた状態」（Automaton）で番号が2つある。特殊技法の一覧では名前と素材が同じレシピを1つにする

## 進め方の条件の一言（quest_steps.json・mission_steps.json の "c"・2026-12-27・Addness fc1958b6）
- 時刻・天候・装備・待ち時間など、手の並びだけでは分からない条件は "c" に書く（進め方の下に出る）。元はFF11用語辞典の各記事。文は自分の言葉で書く
- 相手の名前がある「へ行く」の手は「へ行く（◯◯の所）」と出す。記号だけが違う2つのクエスト（Curses, Foiled Again! と …Again!?）は、英語名の完全一致を先に見る

## 抜き取り点検 5回目で直した所（2026-12-27・Addness fc1958b6）
- src/campnpc.mjs：過去の世界の NM の一覧から外す物（Maat・Allied Armored Belfry・Time Bomb・Ace of 〜。どれもカンパニエの味方側）と、別の敵の技の組が仮に入っている NM（BORROW・20体）。BORROW は技の組の先頭の番号も見るので、元データが直れば自動で技が出る
- src/questname.mjs の QUEST_HAND：クエスト一覧に無いサブクエストなど50品の一言。根拠は用語辞典の記事（アドゥリンの指輪+1の7つは代表の1つの記事と、同じ組の言い方）
- src/wikiNms.mjs の SPELL：外のウィキと元データで名前が1〜2字違う同じ NM（同じエリアに2行並んでいた）
- 同じファイルの addWikiNms の先頭：NMの記事の戦利品の欄に抜けていて、品の記事には「落とす」とある物を足す所（十姉妹・2026-12-28）。裏世界の石像3体（Adamantking Effigy・Avatar Icon・Serjeant Tombstone）も、ここで足す。wiki_nms.json に直に書くと、取り直した時に消える
- src/family.mjs の mergeSkills：どの系統が使うか分からない技に、ゲームのモンストロスの覚える技（data/monstrosity.lua）から系統を足す（40件・色違いと変種は除く）
- src/family.mjs の FAM_DEL・FAM_ADD：元データで別の敵の技の組が入っている系統（9つ）から技を外し、外の資料で確かめた技を足す（2026-12-27）。NM の分は src/campnpc.mjs の BORROW
- src/campnpc.mjs の 3.：つなぎ先の番号が別の物になっている NM を直す（2026-12-27）。系統＝Do'Bho Venomtail（172）・Hazhalm Bats（78）・Balrahn（78）、落とす品＝ナイズル島の Tumbling Truffle と Peallaidh（ボムの品）・Hedetet（リザードヘルム+1）。元データが直ったら何もしない。調べ方と残りは _work/vanadb-tsunagi-20261227/list.md
- src/campnpc.mjs の 4.：ジョブと魔法が実際の動きと合わない NM 4体（Merrow No.5・Canis Dirus・Bo'Dho Hundredfist・Hee Mida the Meticulous）を直す（2026-12-27）。元データのジョブが変わったら何もしない。調べ方と、変えなかった物は _work/vanadb-job-20261227/list.md
- だいじなものの入手の一言（src/ki_obtain_ja.json）の「=」で始まる鍵：元の文がまるごと同じ時だけ使う訳。名前1つだけの行など、型にすると別の物にも当たる文に使う（2026-12-27）
- リージョンの名前は data/regions.lua の公式名に合わせた（バルドニア・低地エルシモ・高地エルシモ）。data/shops.json の中の「ヴァルドニア」は、次に src/fetch_shops.mjs が動いた時に直る
- 同じ店に同じ名前の別の品が並ぶ時（チョコボの卵の3種）は、説明文の最後の1文を添える（src/mapsPage.mjs の sameJa）

## 一覧の抜けを外の一覧と引き算した（2026-12-27・Addness fc1958b6）
- 印章のオーブを使わないBF（應龍来来・帝龍降臨・将領BF3つ・魔笛を取り返すBF3つ）＝src/itembf.json。sealbf.html の「印章を使わないBF」・品の入手方法と使い道・だいじなもの・地図のNMの欄が、この表から出る。用語辞典（ref＝記事番号）とFFXIclopediaの両方で合った物だけ
- src/fishing_more.json＝有志のデータにも外のウィキの {{Fishing}} の欄にも入らない魚（ハクリュウ・タイガーシャーク・シン）。必要スキルは2つで確かめられないので空。釣りの一覧・品のページ・地図の「釣れる物」に出る
- src/voidwatch.json の Provenance Watcher は手で足した（kis＝入るのに要るだいじなもの）。tools/nmlist/voidwatch.mjs で作り直す時は消さない
- 公式イベントの品で入るスペシャルバトルフィールド6つ（用語辞典16145）は、itembf.json の g が event。way＝入り方・rule＝決まり・title＝称号。資料で食い違うか片方だけの事は書かない（スウォーム！の時間は6分と5分、雲霞の如しのレベル、ヒロインズタワーの時間）

## 敵の名前のつづりをそろえる（2026-12-27）

- data/mobs.json の名前は build.mjs の mobName が直す。src/*.json に書いた敵の名前（印章BF・自主訓練・渡すと呼べるNM・手下）は、出す時に src/mobfix.mjs の mobFix を通す。直す表は同じ src/mob_apos.json。
- 新しい一覧に敵の名前を出す時も mobFix か mobName を通す。通さないと、同じ敵がページごとに違うつづりで出る。

## 「不明」「未確認」の文の見直し（2026-12-27・Addness cb13ecac）

- WSのTP補正で、公開データに無い10技（プライムのWS9つとファストブレードII）の修正とダメージの倍率は src/ws_tp.json の _num（m・f）。元は用語辞典の各記事。ap＝BG Wiki と照らして少し違う物で、「資料で少し違う」と出る。ブリッツ・インペラトル・ドラゴンブロウ・ダグダは用語辞典に数字が無いので「TPで変わる」のまま（BG Wiki だけが元の値は載せない）。
- WSのページの「どれだけ変わるかはまだ載せられていません」は、そのWSに数字の無い欄がある時だけ出す（前は全ページに出ていた）。
- 品の一覧が取れない店のNPCが何をしてくれるかは src/npc_sells.json（FFXIclopedia の各NPCの記事を読んで自分の言葉にした事実）。ここに無いNPCだけ「品は未確認」と出る。
- 13950 エリートベレーの見出し「クエスト「天晶堂での取引II」」は src/augkeys.json を手で直した。tools/augwiki/keys.mjs で作り直すと英語（An Offer You Can't Refuse）に戻るので、直し直すこと（2026-12-27）。

## 公式コンテンツガイドの読み方（2026-12-28）

- playonline.com/ff11/contguide/detail/名前.html は、開いても中身が空（画面で組み立てる作り）。本文は /ff11/contguide/i18n/名前.xml にある。名前の一覧は /ff11/contguide/xml/template.xml
- 控えと道具：Claud用\_work\ff11-contguide（get.mjs・名前.txt）。29件（abyssea・assault・campaign・dynamis・reives・salvage・delve・alluvion・incursion・burrows など）
- 公式の告知より古い事がある（作られた時のまま）。後の告知と違う時は、告知を優先する。座標の写し間違いらしい物もある（メナスの紫電 IV・V）

## 入口ページの「いま開催中」（start.html#now・src/start.mjs の NOW・2026-12-29〜）
- 始める人・戻る人に効くキャンペーンだけを、終わりの日時つきで書く。過ぎた物は次の組み立てで消え、全部過ぎたら節ごと消える。次のキャンペーンが出たら NOW に足す（元は公式の告知だけ）。
- src/missions_fill.json の assault:40（キラーロード作戦）の area は、元の FFXIclopedia の欄の誤り（Dvucca Isle）を手で Periqia に直した（2026-12-29）。作り直したら、もう一度直す。

## 釣りの足し物（src/fishing_add.json・2026-12-29〜・Addness fc1958b6）
- 元データに無い釣り場（過去のエリアとアビセアなど）を、用語辞典と FFXIclopedia の両方にある物だけ足す（28か所。煌魚のカミール山麓だけは用語辞典 1117 だけが元で、ページの注に書いた）。
- 残り：片方の資料だけにある釣り場、片方の資料だけにあるエサ、スキルの違い 約25種（多くは1〜5差）は直していない。

## 長いページの「節への目次」（src/jump.mjs・2026-12-30〜・Addness fc1958b6）
- 品のページは、題名に「入手方法」とあり、その節より上に一覧の行が12以上ある時だけ、性能の文のすぐ下に「入手方法・段階違い・同じ見た目・近い装備」への入口を出す。モンスターの系統は、行が18以上の時だけ「使う技・青魔法・いるエリア・NM」。短いページには出さない。
- 組み立ての最後に、出来上がったページへ足す（検索に載せる判定の字数・find.json・更新日の指紋には入らない）。見出しの文を変えたら src/jump.mjs の ITEM も直す。
- 合成に関わる品（作り方・作れる物・合成分解がある品）は craftJump が別に付ける（736ページ・2026-12-31）。外部リンクの列の下に、作り方→作れる物→入手方法→分解の順。中身1,200字以上・節3つ以上だけ。300ページを切ると組み立てが止まる。

## 合成素材の組分け（2026-12-31〜）
- items/material*.html は、競売の分類（lsb.json の ah＝LandSandBoat の data/items.yaml の auction。作るのは src/fetch_itemnames.mjs（2026-12-31 に item_basic などのSQLの表と item.lua が消えたため））で職人ごとに分ける。組の名前と検索の呼び名は src/more.mjs の MAT_GROUPS。ah が1,000件以下の時は、組に分けず前の名前順で出す。
- 組の帯は h2 ではないので、検索への登録は src/find.mjs の「合成素材の組の帯」がする（2ページ目以降も読む）。
- モーグリの応援（調度品）の決まりと数字は用語辞典5555（src/furnishing.mjs・src/more.mjs の rule）。

## アビリティの再使用時間を公式の告知と照らす（2027-01-01）

- `node tools/official/get.cjs <作業フォルダ>`（公式フォーラムの「バージョンアップ情報」2011年〜を控えに取る。フォルダに threads.json＝[[番号, 題名], …] が要る。一覧は archive の f-15 の1〜2ページ目）→ 組み立ての後に `node tools/official/recast.cjs <作業フォルダ>`（読むだけ）。公式に変更の記録がある物だけを照らす。出てくる違いには、別の項目の時間を拾った物が混ざるので、原文を見て決める。
- 直しは src/more.mjs の abX のすぐ上（番号・元の値・正しい値）。2027-01-01 はデコイショットの1件だけ。

## ウェポンスキルの修正を公式の一覧と照らす（2027-01-01）
- 公式の「ウェポンスキルの大幅な調整について」（2014-06-17・forum の threads/42613）に、修正（ステータス補正）の一覧がある。「バージョンアップ情報」の一覧には出ないスレッドで、本文のリンクからだけ行ける。198件を照らし、違いは3件だった。
- src/ws_tp.json の _num に 185（タルタロスゲート INT80%）、_note に注記（7・8 と、ボーナスが全段に効く技）。技の名前が見つからないと組み立てが止まる。

## ギフトの表を公式の一覧と照らす（2027-01-01）
- 公式の「ギフト一覧」（2021-06-10時点・threads/45363）と22ジョブの全段を照らした。src/jpgifts.mjs の FIX（竜騎士500の値）・LEARN（覚える魔法）・PCT/DOWN（単位）が足した物。元データが直ったら FIX は自動で効かなくなる（元の値が一致する時だけ置き換える）。
- 「バージョンアップ情報」の本文のリンク先にだけある公式のスレッドは20件（45363 ギフト・46975 星唄の煌めきの効果・42613 ウェポンスキル・40683 釣り など）。控えは家PC _work の vanadb-ws-20270101/ref。
- 星唄の煌めき10種の説明（src/ki_fx.json の 2884〜2893）は threads/46975 から。

## ヴォイドウォッチのアラインメントと、謎の装置（2027-01-01）
- アラインメント（戦利品を良くする値）と真輝管4種は src/voidwatch.mjs の ALIGN。元は用語辞典 23756 と 23832〜23835。品のページの「使い道」も同じ表から出る。
- 謎の装置（Strange Apparatus）は src/contents.mjs の APPA。元は用語辞典 3216・30640 と公式 52968・53126。チップ8種の品のページの「使い道」も同じ表から出る。
- 値を直さなかった物：Ｄ．ホラリングなどの115,500ギルは用語辞典も同じ（公式の2016年の告知は115,000）。アマリクゲージ+1 のマジックバーストダメージII+6 は、ゲーム内の説明文のまま。

## 読みを用語辞典と照らす時の注意（2027-01-01）
- 用語辞典の検索は、当たりが1件だけだと記事へ直接移る。検索の一覧だけを見る道具だと「記事なし」と数え違える。返ってきたページに記事名読み（offcanvasYomi）があれば、それを使う。
- 辞書が漢字を1字ずつ読んでいた残りの語を約810件照らし、合わない物を src/yomi_fix.json に入れた。辞典の打ち間違い（暗碧・爬竜・美羊）は入れていない。
- 着地テストは `landtest.mjs 組 10` を10組同時で約100秒。負荷で、行の多いページ（ki/temporary・quest/whitegate）に「行が無い」が出ることがある。その件だけ1本で試し直す。
