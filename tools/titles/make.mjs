// tools/titles/raw.json（fetch.mjs で集めた FFXIclopedia の称号まわりのページ）から、分かる物だけを src/title_obtain.json にする
// 形はだいじなもの（src/ki_obtain.json）と同じ：{ 称号の番号: [[クエスト名...], [ミッション名...], [入手の文...]] }（どれも英語のまま。日本語にするのは組み立ての時）
// 元にする順（上が先。上で何か採れたら下は見ない）：
//   1. 称号そのもののページ（{{Title Info}}）の obtained の欄 → 入手の文
//   2. 称号の名前がクエスト・ミッションのページへ転送され、その箱の title の欄にこの称号がある → クエスト名・ミッション名（ページの題）
//   3. 称号の名前がモンスターのページへ転送され、本文に「Title Obtained: この称号」がある → 入手の文「Defeat [[モンスター名]].」（この文はここで組んだ物。元のページの文ではない）
//   4. 称号の一覧（Category:Titles）の表・箇条書きの入手の欄。名前1つだけなら、その名前のページの種類で クエスト名／ミッション名／「Defeat [[名前]].」／名前だけ（[[名前]]）に分ける。文ならそのまま入手の文
//   5. 称号の名前が、それ以外のページ（バトルフィールド・エリアなど）へ転送され、本文に「Title: この称号」などがある → 入手の文は名前だけ（[[ページの題]]）
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
export const nk = s => String(s).toLowerCase().replace(/&#0?39;|’/g, "'").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/[^a-z0-9☆★]/g, '');
// 入手の欄が名前1つだけ（[[名前]] だけ）なら、その名前
export const soleLink = s => { const m = /^\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]$/.exec(String(s).trim()); return m ? m[1].trim() : ''; };
const tidy = s => s.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[\s\S]*?<\/ref>/gi, '').replace(/&nbsp;/g, ' ');
// 称号の一覧のページ → [[称号の名前, 入手の欄, 見出し]...]
// 表（称号｜入手｜NPC・エリア｜値段。rowspan あり）と、箇条書き（*[[称号]] ([[クエスト]] - [[NPC]])／*称号 - 文／*[[称号]] の次の行に **文）の3通り
export const catRows = text => {
  const rows = []; let head = '';
  const lines = tidy(text).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]; let m;
    if ((m = /^==+\s*(.*?)\s*==+\s*$/.exec(l))) { head = m[1].replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1'); continue; }
    if (/^\{\|/.test(l)) {
      let j = i + 1; const tb = []; while (j < lines.length && !/^\|\}/.test(lines[j])) tb.push(lines[j++]); i = j;
      const span = []; // 列ごとの、上の行から続く残りの行数と中身
      for (const r of tb.join('\n').split(/^\|-.*$/m)) {
        if (!/^\|/m.test(r)) continue; // 見出しの行（!）
        const cells = r.replace(/^[^|]*/, '').split(/\n\||\|\|/).map(c => c.replace(/^\|/, '')).map(c => { const a = /^((?:\s*[a-z]+\s*=\s*(?:"[^"]*"|\S+))+)\s*\|(?!\|)/i.exec(c); const rs = a && /rowspan\s*=\s*"?(\d+)/i.exec(a[1]); return [(a ? c.slice(a[0].length) : c).trim(), rs ? Number(rs[1]) : 1]; });
        const row = []; let k = 0;
        for (let col = 0; col < 6; col++) {
          if (span[col] && span[col][0] > 0) { row[col] = span[col][1]; span[col][0]--; continue; }
          if (k >= cells.length) break;
          row[col] = cells[k][0]; if (cells[k][1] > 1) span[col] = [cells[k][1] - 1, cells[k][0]]; k++;
        }
        if (row[0]) rows.push([row[0], (row[1] || '').replace(/^:+\s*/, ''), head]);
      }
      continue;
    }
    if ((m = /^\*(?!\*)\s*(.*)$/.exec(l))) {
      let b = m[1].replace(/'''?/g, '').trim(), t = '', how = '';
      if ((m = /^(\[\[[^\]]+\]\])\s*\((.*)\)\s*$/.exec(b))) { t = m[1]; how = m[2].split(/\s+-\s+/)[0].trim(); }
      else if ((m = /^(.*?)\s+-\s+(.*)$/.exec(b))) { t = m[1]; how = m[2].trim(); }
      else if (/^\[\[[^\]]+\]\]$/.test(b)) { t = b; const nx = /^\*\*\s*(.*)$/.exec(lines[i + 1] || ''); if (nx) how = /not implemented/i.test(head) ? 'Not implemented.' : nx[1].replace(/'''?/g, '').trim(); }
      if (t) rows.push([t, how, head]);
    }
  }
  return rows;
};
const fld = (s, k) => { const m = new RegExp('^\\|\\s*' + k + '\\s*=[ \\t]*(.*(?:\\n(?!\\s*\\||\\}\\}).*)*)', 'mi').exec(s); return m ? m[1].trim() : ''; };
const sents = s => tidy(s).split(/\n|<br\s*\/?>/i).map(l => l.replace(/^[*#:;\s]+/, '').replace(/\s+/g, ' ').trim())
  .filter(l => l && !/^\{\{\s*(Information Needed|question|verification)\s*\}\}$/i.test(l) && !/^(\?+|unknown|none|n\/a|-+)$/i.test(l)).slice(0, 3).map(l => l.slice(0, 300));

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const raw = JSON.parse(fs.readFileSync('tools/titles/raw.json', 'utf8'));
  const { readLua } = await import('../../src/lua.mjs');
  const T = readLua('data/titles.lua');
  const link = raw._link || {};
  const cat = new Map(); for (const [t, how, head] of catRows(raw._cat || '')) { const k = nk(t); if (how && (!cat.has(k) || !cat.get(k)[0])) cat.set(k, [how, head]); else if (!cat.has(k)) cat.set(k, ['', head]); }
  const out = {}; const by = {}; let n = 0;
  for (const x of T.values()) {
    if (!x.id || !x.en || x.en === 'N/A') continue;
    const v = raw[x.id], kind = v ? v[2] : ''; let q = [], m = [], ob = [], src = '';
    if (kind === 'T') { const box = /\{\{\s*Title[ _]Info[\s\S]*?\n\}\}|\{\{\s*Title[ _]Info[\s\S]*/i.exec(v[1]); if (box) ob = sents(fld(box[0], 'obtained')); if (ob.length) src = 'T'; }
    if (!src && kind === 'Q') { q = [v[0]]; src = 'Q'; }
    if (!src && kind === 'M') { m = [v[0]]; src = 'M'; }
    if (!src && kind === 'N') { ob = ['Defeat [[' + v[0] + ']].']; src = 'N'; }
    if (!src) {
      const c = cat.get(nk(x.en));
      if (c && c[0]) {
        const one = soleLink(c[0]);
        if (one) { const lk = link[one]; const k2 = lk ? lk[1] : ''; if (k2 === 'Q') q = [one]; else if (k2 === 'M') m = [one]; else if (k2 === 'N') ob = ['Defeat [[' + one + ']].']; else ob = ['[[' + one + ']]']; src = 'C' + (k2 || '-'); }
        else { ob = sents(c[0].replace(/\s*<br\s*\/?>\s*/gi, ' ')); if (ob.length) src = 'Ctext'; }
      }
    }
    if (!src && kind === 'B') { ob = ['[[' + v[0] + ']]']; src = 'B'; }
    if (!src) continue;
    out[x.id] = [q, m, ob]; n++; by[src] = (by[src] || 0) + 1;
  }
  fs.writeFileSync('src/title_obtain.json', JSON.stringify(out));
  console.log('称号の入手方法', n, '件 →', 'src/title_obtain.json', (fs.statSync('src/title_obtain.json').size / 1024 | 0) + 'KB', JSON.stringify(by));
}
