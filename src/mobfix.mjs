// 敵の名前の「'」などの直し（src/mob_apos.json）を、data/mobs.json 以外（印章BF・自主訓練・渡すと呼べるNM・手で書いた出し方）にも当てる（2026-12-27・Addness fc1958b6）
// data/mobs.json の名前は build.mjs の mobName が直す。src/*.json に書いた名前は、出す時にここを通す（通さないと、同じ敵がページごとに違うつづりで出る）
import fs from 'node:fs';
const AP = JSON.parse(fs.readFileSync(new URL('./mob_apos.json', import.meta.url), 'utf8'));
export const mobFix = n => AP[n] || n;
