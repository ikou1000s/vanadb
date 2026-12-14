// 名前で探す：漢字を含む名前に読み（カタカナ）を付ける（2026-12-15 ボス「読みのひらがなでも検索できるようにして」）
// 形態素解析の kuromoji（npm・Apache-2.0、辞書は IPADIC）を作る時だけ使い、ブラウザには読みの字だけを渡す（辞書は渡さない）。
// FF11独自の語で読みを間違える物は src/yomi_fix.json（手で足せる直し表）で直す：
//   { "語（漢字を含む名前の一部、または名前そのもの）": "読み（カタカナ）" }。名前の中で一番長く合う語から先に当てはめ、残りを kuromoji で読む
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const KANJI = /[㐀-鿿豈-﫿々〆ヶ]/;
const hira2kata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));

export async function makeYomi(ROOT) {
  const require = createRequire(path.join(ROOT, 'package.json'));
  const kuromoji = require('kuromoji'); // 無ければここで止まる（npm ci を忘れた時。読みの無いまま公開しない）
  const dicPath = path.join(path.dirname(require.resolve('kuromoji/package.json')), 'dict');
  const tk = await new Promise((ok, ng) => kuromoji.builder({ dicPath }).build((e, t) => e ? ng(e) : ok(t)));
  const fixF = path.join(ROOT, 'src', 'yomi_fix.json');
  const FIX = fs.existsSync(fixF) ? Object.entries(JSON.parse(fs.readFileSync(fixF, 'utf8'))).filter(([k]) => !k.startsWith('_')) : [];
  FIX.sort((a, b) => b[0].length - a[0].length);
  const cache = new Map();
  // 漢字を含む語だけ辞書の読みにし、かな・英数字・記号はそのまま（「〔Ｓ〕」を「エス」、「Ｕ１」を「ユーイチ」と読ませない）
  const read = s => s ? tk.tokenize(s).map(t => KANJI.test(t.surface_form) && t.reading && t.reading !== '*' ? t.reading : hira2kata(t.surface_form)).join('') : '';
  // 名前 → 読み（カタカナ）。漢字が無ければ ''（カタカナ・ひらがな・英語は今の検索でそのまま当たる）
  const yomi = name => {
    if (!name || !KANJI.test(name)) return '';
    if (cache.has(name)) return cache.get(name);
    let out = '', rest = name;
    while (rest) {
      let hit = -1, len = 0, val = '';
      for (const [k, v] of FIX) { const i = rest.indexOf(k); if (i >= 0 && (hit < 0 || i < hit || (i === hit && k.length > len))) { hit = i; len = k.length; val = v; } }
      if (hit < 0) { out += read(rest); break; }
      out += read(rest.slice(0, hit)) + val; rest = rest.slice(hit + len);
    }
    // 読みの中に漢字が残った（辞書に無い字）時は、その字のまま。検索側で空白・中黒などは落とすので、ここでも落として小さくする
    out = out.normalize('NFKC').toLowerCase().replace(/[\s・'’\-]/g, '');
    cache.set(name, out);
    return out;
  };
  return yomi;
}
