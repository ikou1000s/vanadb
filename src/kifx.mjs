// だいじなものの「説明」（何に使うか・どんな効果か）。2026-12-25・Addness fc1958b6
// ①手で書いた文 src/ki_fx.json（番号 → 文。元はFF11用語辞典）②モンスター飼育の応援（src/mogmon.json の cheer と同じ）③名前の型で決まる物
import fs from 'node:fs'; import { cheers } from './moggarden.mjs'; import { slug } from './nmlists.mjs';
export function kiFx({ keyItems, esc, BASE, itemLink, got }) {
  const J = f => { const u = new URL(f, import.meta.url); return fs.existsSync(u) ? JSON.parse(fs.readFileSync(u, 'utf8')) : null; }, H = J('./ki_fx.json') || {}, M = J('./mogmon.json') || [], byMon = new Map(M.map(m => [m.ja, m])), MG = J('./mount_get.json') || {};
  const a = (u, t) => `<a href="${BASE}${u}">${esc(t)}</a>`;
  // NMを呼び出すだいじなもの（一覧のページと同じ元データから逆に引く）
  const nm = new Map(), put = (id, t) => { if (!nm.has(id)) nm.set(id, new Set()); nm.get(id).add(t); }, il = id => (typeof id === 'number' ? itemLink(id) : esc(id));
  const G = J('./geas.json'), WHO = { 'エスカ-ジ・タ': 'Affi', 'エスカ-ル・オン': 'Dremi', '醴泉島': 'Shiftrix' };
  for (const r of G.l) { const [z, cl] = G.GR[r.g]; put(r.ki, `${z}のNM「${a('geas.html#n-' + slug(r.en), r.en)}」${cl ? `（CL${cl}）` : ''}を呼び出すのに使う。${WHO[z]}に${r.any ? '共通の品のどれか1つ' : r.need.map(([i, q]) => il(i) + (q > 1 ? `${q}個` : '')).join('・')}を渡すともらえる`); }
  for (const x of J('./abyssea_nm.json')) if (!x.how && !x.it.length) x.ki.forEach((id, i) => put(id, `アビセアのNM「${a(`abyssea-nm.html#z${x.z}-${slug(x.en)}`, x.en)}」を呼び出す時に持っておく物${x.ki.length > 1 ? `（${x.ki.length}種のうちの1つ）` : ''}${x.from && x.from[i] && x.from[i].length && !got(id) ? `。${x.from[i].map(esc).join('・')}を倒すと手に入る` : ''}`));
  for (const x of J('./voidwatch.json')) if (x.ki) put(x.ki, `ヴォイドウォッチの${esc(x.zone)}のNM「${a(`voidwatch-nm.html#v${x.g}-${slug(x.en)}`, x.en)}」と戦うのに使う`);
  for (const r of J('./isnm.json')) put(r.ki, `${esc(r.zone)}の${a('sealbf.html#k' + r.ki, `皇国軍戦績BF「${r.ja}」`)}に入るのに使う（${r.pt.toLocaleString()}点と交換）`);
  for (const r of J('./itembf.json')) for (const k of r.ki || []) put(k, `${esc(r.zone)}の${a('sealbf.html#b-' + r.id, `バトルフィールド「${r.ja}」`)}に入るのに使う${r.ki.length > 1 ? `（${r.ki.length}つそろえる）` : ''}`);
  const ch = m => { const c = cheers(m); return [c.own.map(esc).join('・'), c.fel.length ? 'フェイス：' + c.fel.map(esc).join('・') : ''].filter(Boolean).join('・'); };
  return id => { const n = (keyItems.get(id) || {}).ja || ''; let h = '';
    const c = /^チャチャルンの応援：(.+)$/.exec(n), o = /^(.+)の思い出$/.exec(n), m = byMon.get((c || o || [])[1]);
    if (nm.has(id)) { const l = [...nm.get(id)]; h = l.length > 3 ? l.slice(0, 3).join('／') + ` ほか${l.length - 3}体` : l.join('／'); } // 一覧へのリンクが付くので先
    else if (H[id]) h = esc(H[id]);
    else if (c && m) h = `${ch(m)}（${a('mogmonster.html', 'モンスター飼育')}の応援）`;
    else if (o && m) h = `${a('mogmonster.html', 'モンスター飼育')}の「${esc(m.ja)}」からもらう。応援「${ch(m)}」が使えるようになる`;
    else if (/^オーケストリオン譜：/.test(n)) h = 'モグハウスの調度品「オーケストリオン」で流せる曲が増える';
    else if (/^♪/.test(n) && MG[n.slice(1)]) h = `${a('mounts.html', 'マウント')}を呼び出せる。${esc(MG[n.slice(1)])}`;
    else if (/^(.+)補給物資$/.test(n)) h = `補給クエストで、${esc(n.replace(/補給物資$/, ''))}の監視所の兵に届ける荷物。期限は次のコンクェストの集計まで。届けなくても罰は無い`;
    else if (/^(.+)遠征軍参加証$/.test(n)) h = `${esc(n.replace(/遠征軍参加証$/, ''))}の遠征軍に参加すると渡される`;
    else if (/^トリビューン(II)? /.test(n)) h = '2012年5月の冒険者さんありがとうキャンペーンで、Aspiring Adventurerから集めるよう頼まれた品';
    else if (/預り証$/.test(n)) h = `装備品保管のNPCに「${esc(n.replace(/預り証$/, ''))}」の一式を預けている証`;
    else if (/^モーグリの(すごい)?応援：/.test(n)) h = `モグハウスの1階に置いた${a('items/furnishing-mog.html', '調度品')}で決まるモーグリの応援。同時に持てるのは1つだけ`;
    else if (/^ジョブエモーション：/.test(n)) h = `「/jobemote」で、${esc(n.split('：')[1])}のエモーションができる`;
    return h ? `<small class="acq1"><b>説明</b>${h}</small>` : ''; };
}
