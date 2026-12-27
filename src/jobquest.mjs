// ジョブのページの「クエスト」：ジョブの取得・専用の装備（AFなど）・そのジョブで受けるクエスト（2026-12-25・Addness fc1958b6）
// 引き方：①報酬に「◯◯ job」（ジョブの取得）②報酬に、そのジョブだけが装備できる品（Lv30〜80）③条件にジョブの略号。どれも data/quests.json・src/quests_wiki.json・src/quests_fill.json の欄。手順は src/quest_steps.json
import fs from 'node:fs'; import path from 'node:path'; import { fixQuests } from './quest_fix.mjs';
const GET = { MNK: '', GEO: 'Geomancer', RUN: 'Rune Fencer', PLD: 'Paladin', DRG: 'Dragoon', NIN: 'Ninja', DRK: 'Dark Knight', RNG: 'Ranger', BRD: 'Bard', BST: 'Beastmaster', BLU: 'Blue Mage', COR: 'Corsair', PUP: 'Puppetmaster', SCH: 'Scholar', DNC: 'Dancer', SAM: 'Samurai', SMN: 'Summoner' };
export function jobQuest({ ROOT, items, JOB_LIST, esc, BASE }) {
  const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), F = J('src/quests_fill.json').q, S = J('src/quest_steps.json'), one = new Map();
  for (const [id, x] of items) if (x.en && x.jobs && x.level >= 30 && x.level <= 80) { const l = JOB_LIST.filter(j => x.jobs & (1 << j.id)); if (l.length === 1) for (const n of [x.en, x.enl]) if (n) one.set(n.toLowerCase(), [l[0].ens, id]); }
  const by = new Map(JOB_LIST.map(j => [j.ens, []]));
  for (const a of [...fixQuests(J('data/quests.json')).quests, ...J('src/quests_wiki.json').areas]) for (const q of a.list) { if (!q.ja) continue; const f = F[q.en] || {}, req = [q.req, f.req].join(' '), rw = [q.reward, f.reward].filter(Boolean).join(','), hit = new Map(), at = e => hit.get(e) || hit.set(e, { get: false, it: [] }).get(e);
    for (const p of rw.split(/,| or |\//)) { const o = one.get(p.replace(/\(.*?\)/g, '').trim().toLowerCase()); if (o && !at(o[0]).it.includes(o[1])) at(o[0]).it.push(o[1]); }
    for (const [e, n] of Object.entries(GET)) if (n && by.has(e) && new RegExp('(?:^|[ ,])(?:The )?' + n + ' job\\b|become an? ' + n + '\\b', 'i').test(rw)) at(e).get = true;
    if (q.en === 'Forge Your Destiny') at('SAM').get = true; if (q.en === 'I Can Hear a Rainbow') at('SMN').get = true; // 報酬の欄にジョブと書かれていない2つ（用語辞典の記事で確かめた）
    for (const j of JOB_LIST) if (new RegExp('\\b' + j.ens + '\\b').test(q.req || '')) at(j.ens); // 補った条件（quests_fill）の略号は使わない。「どれかのジョブで終えられる」クエストが混ざる（2026-12-27）
    const lv = +((/Lv\.?\s?(\d+)/.exec(req) || [])[1] || 0); for (const [e, h] of hit) by.get(e).push({ k: a.key, en: q.en, ja: q.ja, lv, ...h, st: S[a.key + ':' + q.en] }); }
  const nm = id => (items.get(id) || {}).ja || '';
  const html = j => { const l = by.get(j.ens).sort((x, y) => y.get - x.get || x.lv - y.lv || Math.min(99, ...x.it.map(i => items.get(i).level)) - Math.min(99, ...y.it.map(i => items.get(i).level))); if (!l.length) return '';
    return `<h2 id="jb-qu">${esc(j.ja)}のクエスト <span class="cnt">${l.length}件</span></h2><p class="note">ジョブの取得、${esc(j.ja)}だけが使える装備がもらえる物、${esc(j.ja)}で受ける物です。題名を押すと、進め方（行く場所と座標・話す相手）を見られます。</p><ul class="acq">${l.map(x => { const s = x.st && x.st.s.find(y => y[0] && y[4] !== 'k'); return `<li><b><a href="${BASE}quest/${x.k}.html#r-${encodeURIComponent(x.k + ':' + x.en)}">${esc(x.ja)}</a></b>${x.get ? ' <span class="tag rep">ジョブの取得</span>' : ''}${x.lv ? ` <span class="nl">Lv${x.lv}から</span>` : ''}${x.it.length ? `　報酬：${x.it.map(i => `<a href="${BASE}item/${i}.html">${esc(nm(i))}</a>`).join('・')}` : ''}${s ? ` <span class="nl">（始め：${esc(s[0])}${s[2] ? ' ' + s[2] : ''}${s[3] ? (s[0] ? 'の' : '') + esc(s[3]) : ''}）</span>` : ''}</li>`; }).join('')}</ul>`; };
  return { html, counts: Object.fromEntries([...by].map(([e, l]) => [e, l.length])), noGet: Object.keys(GET).filter(e => GET[e] && by.has(e) && !by.get(e).some(x => x.get)) };
}
