// data/jobsets.json を作り直す（リポジトリ直下で node tools/jobsets/make.mjs）。FF11用語辞典の「アーティファクト」「レリック装束」「エンピリアン装束」の記事の一覧から装束名を取り、data/items.lua と突き合わせる。2026-12-07 クロド
import fs from 'fs';
const UA = { 'User-Agent': 'Mozilla/5.0' };
const J = ['戦','モ','白','黒','赤','シ','ナ','暗','獣','吟','狩','侍','忍','竜','召','青','コ','か','踊','学','風','剣'];
const lua = fs.readFileSync('data/items.lua', 'utf8');
const SL = [16, 32, 64, 128, 256];
const arm = [], NOTAF = new Set([14958, 14960, 15325]); // 名前の頭が同じだけの別の装備（ビーストバズバンド・エボカーゲージ・エボカーブーツ。Lv70〜71・敵やBFの戦利品）
for (const m of lua.matchAll(/\[(\d+)\] = \{id=\d+,en="([^"]*)",ja="([^"]*)"([^}]*)\}/g)) {
  if (!/category="Armor"/.test(m[4])) continue; const s = +(/slots=(\d+)/.exec(m[4]) || [0, 0])[1]; if (!SL.includes(s) || NOTAF.has(+m[1])) continue;
  const j = +(/jobs=(\d+)/.exec(m[4]) || [0, 0])[1]; arm.push({ r: +(/races=(\d+)/.exec(m[4]) || [0, 0])[1], id: +m[1], en: m[2], ja: m[3], s, j, il: +(/item_level=(\d+)/.exec(m[4]) || [0, 0])[1], lv: +(/level=(\d+)/.exec(m[4]) || [0, 0])[1] });
}
const SUF = /(アーマー|アタイア|具足|装束)$/;
const pieces = (pre, jb) => {
  if (!pre) return [];
  const base = arm.filter(a => a.ja.startsWith(pre) && a.j === (1 << jb) && !/(\+\d+|改)$/.test(a.ja));
  return base.sort((x, y) => SL.indexOf(x.s) - SL.indexOf(y.s) || x.id - y.id).map(a => {
    // 強化版：同じジョブ・同じ部位で、英語名が「元の名前 +N」か、最初の語を略した「Pumm. Mask +1」の形
    const aw = a.en.split(' ');
    const v = arm.filter(b => {
      if (b.j !== a.j || b.s !== a.s) return false;
      const m = /^(.*) \+(\d)$/.exec(b.en); if (!m) return false;
      const hw = m[1].split(' '); if (hw.length !== aw.length) return false;
      // 語ごとに、略した語（末尾の . を外す）が元の語の頭と合う。最初の語は3文字以上。男女で別の物（踊り子）は種族も同じ物だけ
      if (b.r !== a.r) return false;
      return hw.every((w, i) => { const st = w.replace(/\.$/, '').toLowerCase(); return (i > 0 || st.length >= 3) && aw[i].toLowerCase().startsWith(st); });
    }).map(b => ['+' + /\+(\d)$/.exec(b.en)[1], b.id, b.il || b.lv]);
    return [a.ja, [['', a.id, a.il || a.lv], ...v.sort((p, q) => p[0].localeCompare(q[0]) || p[1] - q[1])]];
  });
};
const out = {};
for (const [k, id] of [['af', 44], ['relic', 3624], ['empyrean', 21114]]) {
  const p = await (await fetch('https://wiki.ffo.jp/html/' + id + '.html', { headers: UA })).text();
  const b = p.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const st = b.indexOf(' 戦 ', b.indexOf('一覧')), en = b.indexOf(' 剣 ', st);
  const seg = b.slice(st, b.indexOf(' ', b.indexOf(' ', en + 3) + 1) + 60);
  const toks = seg.trim().split(' ');
  out[k] = [];
  for (let i = 0; i < J.length; i++) {
    const a = toks.indexOf(J[i]); const z = i + 1 < J.length ? toks.indexOf(J[i + 1], a + 1) : a + 6;
    const names = toks.slice(a + 1, z).filter(t => SUF.test(t) || t === '-');
    const old = names[0] === '-' ? '' : names[0], il = names[names.length - 1];
    const pre = n => n ? n.replace(SUF, '') : '';
    const po = pieces(pre(old), i + 1), pi = pieces(pre(il), i + 1);
    out[k].push([J[i], old, po, il, pi]);
  }
}
fs.writeFileSync('data/jobsets.json', JSON.stringify(out));
