# 入手方法（src/obtain.json）の取り込み（手で回す・週に1回くらい）

FFXIclopedia（CC BY-SA 3.0）の各アイテムのページの「How to Obtain」を集める。毎日の組み立てでは回さない（向こうに毎日たくさん問い合わせないため）。

    node tools/obtain/fetch.mjs data/items.lua src/obtain.json equip          # 装備（約1万5千件）
    node tools/obtain/fetch.mjs data/items.lua src/obtain.json items          # 装備以外（前の分に足す）
    node tools/obtain/fetch.mjs data/items.lua src/obtain.json items retry    # 見つからなかった物を「piece of 〜」などを外した名前で探し直す

2026-12-01：21,322件（装備15,061件＋装備以外6,261件）。ページには src/obtain.mjs が日本語の名前に置き換えて出す。
