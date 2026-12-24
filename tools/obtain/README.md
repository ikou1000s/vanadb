# 入手方法（src/obtain.json）の取り込み（手で回す・週に1回くらい）

FFXIclopedia（CC BY-SA 3.0）の各アイテムのページの「How to Obtain」を集める。毎日の組み立てでは回さない（向こうに毎日たくさん問い合わせないため）。

    node tools/obtain/fetch.mjs data/items.lua src/obtain.json equip          # 装備（約1万5千件）
    node tools/obtain/fetch.mjs data/items.lua src/obtain.json items          # 装備以外（前の分に足す）
    node tools/obtain/fetch.mjs data/items.lua src/obtain.json items retry    # 見つからなかった物を「piece of 〜」などを外した名前で探し直す
    node tools/obtain/fetch.mjs data/items.lua src/obtain.json items short    # 見つからなかった物を短い英語名（Cipher: Zeid・Storage Slip など）で探し直す（equip でも同じ）

2026-12-01：21,322件（装備15,061件＋装備以外6,261件）。ページには src/obtain.mjs が日本語の名前に置き換えて出す。
2026-12-12：short で 22,856件（装備以外 +1,308・装備 +226）。薄いページの検索外し 901→331件。

## 説明の文の日本語（src/obtain_ja.json）

英語の文を「型」（名前 {N1}・テンプレート {T1}・ジョブ名 {J1}・数字 {D1} を穴にした形）にして、型ごとの日本語を src/obtain_ja.json に持つ。
2026-12-01：558の型で、ページに出る英語の文の約7割が日本語になる。
2026-12-01 夜：793の型（3回以上出る型と、2回出る短い型の一部）。組み立ての記録「入手方法の訳」で 7,711→8,147 / 12,418。訳さずに残した物＝日本語名に自信の無い固有名（Surged Walk・fracture・plasm など）と、釣りの言い伝えの長い文。
2026-12-02 未明：954の型（2回出る型を161足した。レベル・人数・分のバトルフィールドの条件、からくり士のお店、強化、ログインキャンペーンの月など）。8,147→8,407 / 12,418。
訳の無い型を多い順に見るには、tools/obtain/count.mjs（obtain.json と訳を読む）を使う。型の作り方は src/obtain.mjs の toTpl と tools/obtain/tpl.mjs で同じにしておく。

2026-12-15：fetch_search.mjs（ウィキの検索で名前が完全一致）で +96品、fetch_alt.mjs（品の名前から作ったページ名の候補と、Ergon Tincture・◯◯ Glyph・Temenos N-F1 などの決まった呼び名で直接引く。入手の節がもうある品は触らない）で +71品。残りの多くはウィキ側も「Information Needed」か入手の節が無い。

## 名前の日本語（src/names_ja.json・2026-12-24）

    OBT_MISS=控え/miss.txt node src/build.mjs                    # 日本語にできなかったリンクの名前を多い順に出す
    node tools/obtain/ffo_names.mjs 4 控え/miss.txt 控え          # 4回以上出る名前を用語辞典で引く（4本並行・最大55秒・約35件/秒）。結果は 控え/ffo_res.json にたまる

記事の「読み/英語名」と英語名が同じ物だけを src/names_ja.json に入れる。「飛んだが一致しない」は別の物のことがある（Wild Rabbit→野兎の尻尾 など）ので、目で見て選ぶ。モンスター・NPCは用語辞典の記事名も英字なので英語のままでよい。
2026-12-24 に2回以上出る名前（約1,790件）は引き終えた。残りは1回だけの名前。
