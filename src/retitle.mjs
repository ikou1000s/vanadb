// 装備以外の品のページの題名を、出来上がったページの節に合わせる（2026-12-26・Addness 62ef583c）
// 題名は more.mjs が元データ（合成・店・敵）だけで決めていたので、後から足した錬成・強化・渡すクエスト・外のウィキの入手方法が題名に出ていなかった
// fillQuestInfo の後、検索に載せるページを絞る前に動かす。中身が無い節・「名前が出るだけ」のクエスト（依頼の中身が付かなかった物）は数えない
import fs from 'node:fs'; import path from 'node:path';
const TAIL = /の(?:入手方法|作り方|使い道)(?:・(?:作り方|使い道))*$/;
const text = s => s.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<p class="note">[\s\S]*?<\/p>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
export function sections(h) { // ページにある中身 → 題名に入れる言葉
  const body = (h.match(/<main[^>]*>([\s\S]*?)<\/main>/) || [])[1] || '', got = new Set();
  for (const m of body.matchAll(/<h2([^>]*)>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2|$)/g)) {
    const id = (m[1].match(/id="([^"]+)"/) || [])[1] || '', t = text(m[2]), s = text(m[3]); if (s.length < 8) continue;
    if (!id && /^入手方法/.test(t)) got.add('入手方法');
    else if (!id && /^作り方/.test(t)) got.add('作り方');
    else if (['mat', 'use', 'syuse', 'augmat', 'abj', 'quse', 'escuse', 'triguse', 'moguse', 'feluse', 'afuse', 'ambuse', 'sortieuse', 'reluse'].includes(id)) got.add('使い道');
    else if (id === 'use2' && (/<h3>(メイジャン|装備の強化|合成の昇級)/.test(m[3]) || /依頼：/.test(s) || /クイックドロー|錬成窯/.test(s))) got.add('使い道');
  }
  return ['入手方法', '作り方', '使い道'].filter(x => got.has(x));
}
export function retitle({ SITE, dry = false }) {
  const dir = path.join(SITE, 'item'), log = []; let same = 0;
  for (const f of fs.readdirSync(dir)) {
    if (!/^\d+\.html$/.test(f)) continue; const p = path.join(dir, f), h = fs.readFileSync(p, 'utf8'), t = (h.match(/<title>([^<]*)<\/title>/) || [])[1]; if (!t) continue;
    const a = t.split('｜'); if (a.length !== 3 || /の性能/.test(a[1])) continue; // 装備のページは build.mjs が決める
    const l = sections(h), n = [a[0].replace(TAIL, '') + (l.length ? `の${l.join('・')}` : ''), a[1], a[2]].join('｜');
    if (n === t) { same++; continue; } log.push([f, t, n]);
    if (!dry) fs.writeFileSync(p, h.replace(`<title>${t}</title>`, () => `<title>${n}</title>`).replace(`<meta property="og:title" content="${t}">`, () => `<meta property="og:title" content="${n}">`));
  }
  console.log('品の題名を中身に合わせた', log.length, 'ページ・そのまま', same); return log;
}
