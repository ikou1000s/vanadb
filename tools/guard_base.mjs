// 歯止めの基準を作り直す： node tools/guard_base.mjs → src/guard_base.json（data/*.json の節ごとの数）。取り込みを変えて数が大きく変わった時だけ回す
import fs from 'node:fs'; import { counts } from '../src/guard_count.mjs';
const o = counts('data'); fs.writeFileSync('src/guard_base.json', JSON.stringify(o, null, 1) + '\n'); console.log(Object.entries(o).map(([f, k]) => f + ' ' + Object.keys(k).length + '節').join('・'));
