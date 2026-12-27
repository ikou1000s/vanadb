// 品を渡して出すNMの一覧 → popnm.html（2026-12-25・Addness fc1958b6）。元は src/qmpop.json（tools/nmlist/qm.mjs＝有志の公開データの「???」の処理）。花鳥風月は znm.html に任せる
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { slug } from './nmlists.mjs';
import { LINES } from './znm.mjs';
import { handTrig } from './nmuse.mjs';
import { mobFix } from './mobfix.mjs';
export function writePopnm({ SITE, DATA, ROOT, items, hasPage, mobsData, mobName, acqText, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const zn = new Set(LINES.flatMap(l => l[3].map(x => slug(x[2])))), L = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'qmpop.json'), 'utf8')).filter(x => !zn.has(slug(x.en)) && x.en !== 'Pandemonium Warden').concat(handTrig({ ROOT, items })), rel = 'popnm.html';
  const Z = readLua(path.join(DATA, 'zones.lua')), mapZ = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1])), zj = z => (Z.get(z) || {}).ja || '', k = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const il = id => { const it = items.get(id); return it ? (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja)) : ''; }, wear = id => ['Weapon', 'Armor'].includes((items.get(id) || {}).category), a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, line = (t, v) => (v ? `<div><small>${t}</small> ${v}</div>` : '');
  const drop = new Map(); for (const [id, l] of Object.entries(mobsData.drops || {})) for (const v of l) { const q = v[1] + '|' + k(mobName(v[0])); if (!drop.has(q)) drop.set(q, new Set()); drop.get(q).add(+id); }
  const lv = new Map(); for (const [q, v] of Object.entries(mobsData.nmInfo || {})) { const i = q.indexOf('|'); if (v.lv) lv.set(q.slice(0, i) + '|' + k(mobName(q.slice(i + 1))), v.lv); }
  const GR = [['空（トゥー・リア）', 'sky', z => [130, 177, 178].includes(z)], ['海（アル・タユ）', 'sea', z => [33, 34, 35].includes(z)], ['デュナミス', 'dyn', z => [39, 40, 41, 42, 134, 135, 185, 186, 187, 188].includes(z)], ['プロマシアのエリア', 'cop', z => z < 33], ['アトルガンのエリア', 'toau', z => z >= 48 && z <= 79], ['過去の世界', 'past', z => z >= 80 && z <= 99], ['中の国・ジラートのエリア', 'field', z => z >= 100 && z < 256], ['アドゥリンのエリア', 'soa', z => z >= 256]];
  const grp = z => GR.findIndex(g => g[2](z)), src = (id, en) => { const own = (mobsData.drops || {})[id] || []; if (own.length && own.every(v => k(mobName(v[0])) === k(en))) return ''; const t = acqText(id, true).replace(/^入手：|。$/g, ''); return t ? `（${esc(t)}）` : ''; };
  const row = x => { const q = x.z + '|' + k(mobName(x.en)), d = [...(drop.get(q) || [])], v = lv.get(q); return `<div class="r" id="p-${slug(x.en)}"><div class="c-n"><b>${esc(mobFix(x.show || x.en))}</b>${v ? `<small>Lv${v[0]}${v[1] !== v[0] ? `〜${v[1]}` : ''}</small>` : ''}</div><div class="c-fx">${line('場所', mapZ.has(x.z) ? a(`maps/${x.z}.html`, esc(zj(x.z))) : esc(zj(x.z)))}${line(x.or ? '渡す品（どちらか）' : x.it.length > 1 ? '渡す品（全部）' : '渡す品', x.it.map(([id, n]) => il(id) + (n > 1 ? ` ${n}個` : '') + src(id, x.en)).join('<br>') + (x.note ? `<br><span class="nl">${esc(x.note)}</span>` : ''))}${line('落とす装備', d.filter(wear).map(il).join('・'))}${line('そのほか', d.filter(i => !wear(i)).slice(0, 12).map(il).join('・'))}</div></div>`; };
  const html = head(`品を渡して出すNMの一覧（トリガーNM）｜渡す品と戦利品｜${SITE_SHORT}`, `FF11の「???」に品を渡すと出るNM${L.length}体の一覧。空の四神と麒麟、海のジェイラー、デュナミスのNM、ベヒーモスやファヴニルなど、渡す品とその手に入れ方、落とす装備をまとめました。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › 品を渡して出すNMの一覧</p><h1>品を渡して出すNMの一覧 <span class="cnt">${L.length}体</span></h1>
<p class="lead">“???”に決まった品を渡すと出るNM（トリガーNM）です。渡す品と、その品の手に入れ方、落とす装備をまとめました。</p>
<nav class="bands secnav">${GR.map(([t, id], g) => [t, id, L.filter(x => grp(x.z) === g).length]).filter(x => x[2]).map(([t, id, n]) => `<a href="#${id}">${esc(t)}<span>${n}</span></a>`).join('')}</nav>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="pnl" placeholder="名前・場所・渡す品・装備で絞る（例：Byakko・蜜酒）"></div>
<div class="tbl simple2" id="pnl"><div class="r h"><div class="c-n">NM</div><div class="c-fx">渡す品と手に入る物</div></div>${GR.map(([t, id], g) => { const l = L.filter(x => grp(x.z) === g); return l.length ? `<div class="band" id="${id}" data-band="${esc(t)}">${esc(t)} <span>${l.length}件</span></div>${l.map(row).join('')}` : ''; }).join('')}</div>
<p class="same">${a('nm-lottery.html', '抽選で出るNMの早見表')}${a('nm-special.html', '天候・月・時間で出るNMの一覧')}${a('znm.html', '花鳥風月のNM')}${a('abyssea-nm.html', 'アビセアNMの一覧')}${a('geas.html', 'ギアスフェットNMの一覧')}</p>
<p class="note">有志が公開しているゲームのデータ（GPL-3.0）が元です。落とす物の一部は外のウィキ（FFXIclopedia・CC BY-SA 3.0）から足しました。デュナミスのNMなど、そのデータに処理が無い物は、FF11用語辞典の記事を読んで渡す品と場所を足しました（ゲームの中では確かめていません）。クエストの途中だけ出るNMは、一部だけ載せています。敵の名前はゲームの中と同じ英語の表記です。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (L.some(x => grp(x.z) < 0)) throw new Error('組に入らないエリア ' + L.filter(x => grp(x.z) < 0).map(x => x.z)); fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: L.length, tile: tile(`${BASE}${rel}`, '品を渡して出すNM（トリガーNM）', L.length, '渡', 'ex') };
}
