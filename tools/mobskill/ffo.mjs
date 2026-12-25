// FF11用語辞典の技の記事にある表（範囲・効果・空蝉）から、技の「どうなるか」を作る → src/mobskill_ffo.json（名前 → 文。2026-12-25・Addness fc1958b6）
// 使い方：node tools/mobskill/ffo.mjs <記事の控え.json> …（tools/missions/ffo_get.mjs で取る。1秒に1回・同時に2本走らせない）。表の行が1つ（か全部同じ中身）の技だけ。文は写さず、表の項目を決まった形に並べる
import fs from 'node:fs';
const un = s => s.replace(/<br\s*\/?>/gi, '\n').replace(/<sup[\s\S]*?<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[ \t　]+/g, ' ').trim();
const WH = r => (/^(敵)?自身$|^自分$|^敵自身/.test(r) ? '自分' : /後方/.test(r) ? '後方の範囲' : /前方/.test(r) ? '前方の範囲' : /対象中心|ターゲット中心/.test(r) ? '相手の周り' : /自身中心|自身周囲|敵中心/.test(r) ? '自分の周り' : /単体/.test(r) ? '1体' : '');
const SH = s => (/貫通/.test(s) ? '分身では防げない' : /^([1-9])枚/.test(s) ? `分身${s[0]}枚で防げる` : /消去|消失|全/.test(s) ? '分身を全部消す' : /複数/.test(s) ? '分身を複数枚消す' : '');
const out = {}, drop = []; let art = 0;
for (const f of process.argv.slice(2)) for (const [, ja, h] of Object.values(JSON.parse(fs.readFileSync(f, 'utf8')))) {
  art++; const L = new Set();
  for (const m of h.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/g)) {
    const r = [...m[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(x => [...x[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(c => un(c[1])));
    if (!r[0]) continue; const R = r[0].findIndex(x => /^(効果)?範囲$/.test(x)), E = r[0].indexOf('効果'), S = r[0].findIndex(x => /^空蝉/.test(x)), B = r[0].indexOf('備考'), N = r[0].findIndex(x => /名/.test(x)); if (R < 0 || E < 0) continue;
    for (const c of r.slice(1)) { if (c.length !== r[0].length || (N >= 0 && c[N].replace(/\s/g, '') !== ja.replace(/\s/g, ''))) { L.add('?'); continue; }
      const w = WH(c[R].replace(/\s/g, '')), p = c[E].replace(/\n/g, ' ').replace(/（[^）]*）|\([^)]*\)/g, '').split(/\s*[＋+]\s*/).map(x => x.trim().replace(/^追加効果[:：]?/, '')).filter(Boolean), gz = B >= 0 && /視線/.test(c[B]);
      if (!w || !p.length || p.join('').length > 40 || /[？?]|不明|未検証|モード|回目|または|or/.test(c[E])) { L.add('?'); continue; }
      const dmg = /ダメージ$/.test(p[0]), kb = p.some(x => /^ノックバック$/.test(x)), rest = p.slice(dmg ? 1 : 0).filter(x => !/^ノックバック$/.test(x)), t = [];
      const d0 = p[0].replace(/^(.)属性ダメージ$/, '$1属性の魔法ダメージ').replace(/^(.)属性(魔法|ブレス)ダメージ$/, '$1属性の$2ダメージ');
      if (dmg) t.push(`${w}に${d0}`); if (rest.length) t.push(dmg ? `追加効果：${rest.join('・')}` : /(吸収|回復|消去|リセット|解除)$/.test(rest.join('')) ? `${w}の${rest.join('・')}` : `${w}に${rest.join('・')}`);
      if (gz) t.push('視線の技なので、後ろを向くと防げる'); if (kb) t.push('ノックバック'); const s = S >= 0 && w !== '自分' ? SH(c[S]) : ''; if (s) t.push(s); L.add(t.join('。')); } }
  if (L.size === 1 && !L.has('?')) out[ja] = [...L][0]; else if (L.size) drop.push(ja);
}
fs.writeFileSync('src/mobskill_ffo.json', JSON.stringify(out)); console.log('記事', art, '書けた', Object.keys(out).length, '行が2種類以上・読めない', drop.length, drop.slice(0, 20).join('、')); Object.entries(out).filter((_, i) => i % Math.ceil(Object.keys(out).length / 40) === 0).forEach(x => console.log(x.join(' ｜ ')));
