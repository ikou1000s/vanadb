// サルベージの真輝管の一覧（salvage-cells.html）：どの管が何の制限を解くかと、遺構ごとの落とす敵（2026-12-25・Addness fc1958b6）
// 元：解く物＝ゲーム内の説明文（毎日の組み立てで読む）。敵＝有志が公開しているデータ（mobs.drops）と外のウィキ（src/obtain.json の Dropped By の表）の両方。両方にある敵は●
import fs from 'node:fs'; import path from 'node:path';
const FROM = 5365, TO = 5384, ZN = { 'Zhayolm Remnants': 73, 'Arrapago Remnants': 74, 'Bhaflau Remnants': 75, 'Silver Sea Remnants': 76 };
export const isCell = id => id >= FROM && id <= TO;
export const CELL_LINK = BASE => `<p class="same"><a href="${BASE}salvage-cells.html">サルベージの真輝管の一覧（どれが何の制限を解くか・落とす敵）</a></p>`;
export function writeCells({ items, desc, drops, mobName, CHANCE_JA, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, ilink, zoneJaById, mapZs }) {
  const O = JSON.parse(fs.readFileSync(new URL('./obtain.json', import.meta.url), 'utf8')), key = s => s.toLowerCase().replace(/gears\b/, 'gear').replace(/[^a-z]/g, '');
  const C = [];
  for (let id = FROM; id <= TO; id++) {
    const m = /^(.+?)を?制限する精神波「(.+?)」を阻害する/.exec(String((desc.get(id) || {}).ja || '').replace(/\s+/g, '')); if (!m) throw new Error('真輝管の説明が読めない ' + id);
    const by = new Map(); // 遺構 → 敵の鍵 → {n,a（公開データ）,w（ウィキ）,c}
    const put = (z, n, f, c) => { if (!by.has(z)) by.set(z, new Map()); const M = by.get(z), k = key(n), o = M.get(k) || { n }; o[f] = 1; if (c && CHANCE_JA[c]) o.c = o.c || c; M.set(k, o); };
    for (const [n, z, c] of drops[id] || []) put(z, mobName(n), 'a', c);
    for (const [h, l] of O[id] || []) if (/^dropped by/i.test(h)) { let n = null; for (const x of l) { const t = /^\|(?![-}])\s*(?:align="center" \|\s*)?\[\[(?:[^\]|]*\|)?([^\]|]+)\]\]/.exec(x); if (!t) continue; if (ZN[t[1]]) { if (n) put(ZN[t[1]], n, 'w'); n = null; } else n = t[1]; } }
    C.push({ id, what: m[1].replace(/使用$/, 'の使用').replace(/を$/, ''), wave: m[2], by });
  }
  const zs = [...new Set(C.flatMap(c => [...c.by.keys()]))].sort((a, b) => a - b), zl = z => { const t = esc(zoneJaById(z)); return mapZs.has(z) ? `<a href="${BASE}maps/${z}.html">${t}</a>` : t; };
  const srt = M => [...M.values()].sort((x, y) => (y.a && y.w ? 1 : 0) - (x.a && x.w ? 1 : 0) || x.n.localeCompare(y.n)), mb = o => `<span style="white-space:nowrap">${o.a && o.w ? '●' : ''}${esc(o.n)}</span>`;
  const G = [['装備の制限', c => c.wave === 'エンカンバー'], ['魔法・アビリティ・サポートジョブの制限', c => /オメルタ|インペア|オブリビセンス/.test(c.wave)], ['能力値・HP・MPの制限', c => c.wave === 'デビリテート']];
  if (G.reduce((n, g) => n + C.filter(g[1]).length, 0) !== C.length) throw new Error('真輝管の分け方に入らない物がある');
  const t1 = G.map(([ja, f]) => { const l = C.filter(f); return `<h3>${ja} <span class="cnt">${l.length}種</span></h3><div class="tbl simple2"><div class="r h"><div class="c-n">解く物・真輝管</div><div class="c-fx">落とす敵（遺構ごと）</div></div>${l.map(c => `<div class="r" id="c${c.id}"><div class="c-n"><b>${esc(c.what)}</b><div>${ilink(c.id)}</div><small>${esc((items.get(c.id) || {}).en || '')}</small></div><div class="c-fx">${zs.filter(z => c.by.has(z)).map(z => `<span class="zn">${zl(z)}</span> ${srt(c.by.get(z)).map(mb).join('・')}`).join('<br>')}</div></div>`).join('')}</div>`; }).join('');
  const t2 = zs.map(z => { const M = new Map(); for (const c of C) for (const [k, o] of c.by.get(z) || []) { if (!M.has(k)) M.set(k, { n: o.n, l: [] }); M.get(k).l.push([c, o]); } const l = [...M.values()].sort((a, b) => b.l.length - a.l.length || a.n.localeCompare(b.n));
    return `<h2 id="z${z}">${esc(zoneJaById(z))}の敵と、落とす真輝管 <span class="cnt">${l.length}種</span></h2><div class="tbl simple2"><div class="r h"><div class="c-n">敵</div><div class="c-fx">落とす管が解く物</div></div>${l.map(x => `<div class="r"><div class="c-n"><b>${esc(x.n)}</b></div><div class="c-fx">${x.l.map(([c, o]) => `<a style="white-space:nowrap" href="#c${c.id}">${o.a && o.w ? '●' : ''}${esc(c.what)}</a>`).join('、')}</div></div>`).join('')}</div>`; }).join('');
  const rel = 'salvage-cells.html', miss = zoneJaById(76);
  fs.writeFileSync(path.join(SITE, rel), head(`サルベージの真輝管の一覧（${C.length}種）｜何の制限を解くか・落とす敵｜${SITE_SHORT}`, `FF11のサルベージで使う真輝管${C.length}種の一覧。武器・頭と首・胴・魔法・アビリティ・サポートジョブ・STRなど、どの制限を解くかと、${zs.map(z => zoneJaById(z)).join('・')}のどの敵が落とすか。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}contents.html#salvage">サルベージ</a> › 真輝管</p><h1>サルベージの真輝管の一覧 <span class="cnt">${C.length}種</span></h1><p class="lead">サルベージは、装備や魔法などを制限された状態で始まります。真輝管（しんきかん）を使うと、その管に対応した制限が解けます。真輝管は中で手に入れる物です。1人でも持っていると全員が入れないので、余った物は次に入る前に手放します。</p><p>この一覧は、名前に「-II」の付かない、前からあるサルベージの物です。高レベル版の「-II」では、敵を倒すか、中の Runic Lamp を調べて制限を解きます。</p>
<p class="note">●は、有志が公開しているデータと外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）の両方にある敵です。印の無い敵は、片方だけにあります。敵の名前はゲームと同じ英語です。${zs.includes(76) ? '' : `${esc(miss)}の敵は、どちらの資料にも無いため載せていません。`}</p>
<nav class="catnav"><div><span class="lbl">引き方</span><a href="#what">解く物から</a>${zs.map(z => `<a href="#z${z}">${esc(zoneJaById(z))}の敵から</a>`).join('')}</div></nav>
<h2 id="what">解く物から探す</h2>${t1}${t2}
<p class="note">解く物は、ゲーム内の説明文のとおりです。サルベージで手に入る装備は<a href="${BASE}gear/salvage.html">サルベージの装備一覧</a>へ。</p></main>` + foot);
  const all = C.flatMap(c => [...c.by.values()].flatMap(M => [...M.values()]));
  return { url: `${ORIGIN}/${rel}`, count: C.length, zs, all: all.length, both: all.filter(o => o.a && o.w).length, a: all.filter(o => o.a && !o.w).length, w: all.filter(o => !o.a && o.w).length, C };
}
