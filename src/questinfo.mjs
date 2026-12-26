// 品のページの「使うクエスト」「渡す品」に、依頼する人・場所・この品を持っていく数・報酬を足す（2026-12-26・Addness 62ef583c）
// クエストのページ（site/quest/*.html）は品のページより後に出来るので、品のページには印だけ置き、最後にクエストのページの欄をそのまま写す（日本語・直し・※の印がクエストのページと必ず同じになる）
import fs from 'node:fs'; import path from 'node:path';
const RE = /<!--q:(all|rw):([^>]*?)-->/g;
export const questMark = (id, mode) => `<!--q:${mode}:${encodeURIComponent(id)}-->`; // mode：all＝依頼・持っていく物・報酬 ／ rw＝報酬だけ
export function fillQuestInfo({ SITE }) {
  const Q = new Map(), dir = path.join(SITE, 'quest'), un = s => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const cell = (r, c) => { const i = r.indexOf(`<div class="${c}">`); if (i < 0) return ''; const s = r.slice(i + c.length + 14), j = s.search(/<div class="c-/); return (j < 0 ? s : s.slice(0, j)).replace(/<\/div>\s*$/, ''); };
  const main = s => s.replace(/<div class="pre">[\s\S]*?<\/div>/g, '').trim(), ok = s => s && !/^<span class="nl">—<\/span>$/.test(s) && s !== '—';
  for (const f of fs.readdirSync(dir)) { if (!f.endsWith('.html')) continue; for (const r of fs.readFileSync(path.join(dir, f), 'utf8').split('<div class="r" data-id="').slice(1)) { const id = un(r.slice(0, r.indexOf('"')));
    Q.set(id, { loc: main(cell(r, 'c-loc')), npc: main(cell(r, 'c-npc')), rw: main(cell(r, 'c-rw')), need: (cell(r, 'c-req').match(/<div class="pre">(持っていく物：[\s\S]*?)<\/div>/) || [])[1] || '' }); } }
  // 「使うクエスト」の元（外のウィキ）は、記事に名前が出るだけの品も含む。持っていく物の一覧にこの品がある時だけ中身を出す（12/26 用語辞典との照らし合わせで、35件中5件が「渡しても進まない品」だったため）
  let pages = 0, hit = 0, miss = 0, skip = 0; const d = path.join(SITE, 'item');
  // 1つのクエストが40を超える品に出る物（釣った魚なら何でもよい、など）は、同じ文が並ぶだけなので足さない
  const L = [], use = new Map(); for (const f of fs.readdirSync(d)) { const p = path.join(d, f), h = fs.readFileSync(p, 'utf8'); if (!h.includes('<!--q:')) continue; L.push([f, p, h]); for (const m of h.matchAll(RE)) use.set(m[2], (use.get(m[2]) || 0) + 1); }
  for (const [f, p, h] of L) { const me = `/item/${f}"`;
    fs.writeFileSync(p, h.replace(RE, (_, mode, id) => { if (use.get(id) > 40) return ''; const q = Q.get(decodeURIComponent(id)); if (!q) { miss++; return ''; } const l = [];
      const mine = q.need.includes(me); if (mode === 'all') { if (!mine) { skip++; return ''; } const w = [q.loc, q.npc].filter(ok).join('・'); if (w) l.push(`依頼：${w}`); } if (mine) l.push(q.need);
      if (ok(q.rw)) l.push(`報酬：${q.rw}`); if (!l.length) return ''; hit++; return `<!--how--><div class="nl">${l.join('<br>')}</div><!--/how-->`; })); pages++; }
  console.log('品のページのクエストの中身', pages, 'ページ', hit, '件・見つからない', miss, '・一覧に無いので出さない', skip);
}
