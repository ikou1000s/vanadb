# エリアのお店・HELM（src/wiki_zones.json）の取り込み（手で回す）

LandSandBoat（data/shops.json・data/helm.json）はアドゥリン以後（東アドゥリン・ウルブカ）・アビセア・アトルガンの一部のお店とHELMを持っていない。
その分を FFXIclopedia（CC BY-SA 3.0）から足す（src/wikiacq.mjs。足した物は※と出典つき）。

- 品・値段・NPC：各アイテムのページの入手方法（src/obtain.json）の「Merchants」「Logging」などの欄
- 品の分からない店・採集ポイント：エリアのページ（このツールで src/wiki_zones.json に）

    node tools/wikizones/fetch.mjs            # ウィキのエリアのページ（約300＋下ページ）を取って作り直す

2026-12-10：エリアのページの商人 336・HELMの場所 60（うち下ページに品の一覧があるのは5か所）。
