# 合成レシピ（src/wiki_synth.json）の取り込み（手で回す）

FFXIclopedia（CC BY-SA 3.0）の各アイテムのページの「Synthesis Recipes」の欄（{{Synthesis Recipe}}）を集める。合成分解の欄は読まない。
LandSandBoat（data/synth.json）と、できる物と素材の組み合わせで突き合わせ、LSB に無い物だけを足す（src/wikisynth.mjs。※と出典つき）。

    node tools/wikisynth/make.mjs             # ウィキから取り直す（約9千ページ・数分）

2026-12-10：ウィキの合成レシピ 4,028件（重複を除く）。LSB 4,190件と比べて、一致 3,906・LSBだけ 284・ウィキだけ 122（＝足した数）。
