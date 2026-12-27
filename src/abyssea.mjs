// アビセアのNMの一覧 → abyssea-nm.html（2026-12-25・Addness fc1958b6）。元は src/abyssea_nm.json（tools/nmlist/abyssea.mjs）
import { mi } from './mapimg.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { slug } from './nmlists.mjs';
const load = R => JSON.parse(fs.readFileSync(path.join(R, 'src', 'abyssea_nm.json'), 'utf8')), aid = x => `z${x.z}-${slug(x.en)}`;
export function writeAbyssea({ SITE, DATA, ROOT, items, hasPage, mobName, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const L = load(ROOT), rel = 'abyssea-nm.html', Z = readLua(path.join(DATA, 'zones.lua')), KI = readLua(path.join(DATA, 'key_items.lua')), zs = [...new Set(L.map(x => x.z))], zj = z => (Z.get(z) || {}).ja || '', miss = [];
  const il = id => { const it = items.get(id); if (!it) { miss.push(id); return ''; } return hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja); }, IL = l => l.map(il).filter(Boolean).join('・'), wear = id => ['Weapon', 'Armor'].includes((items.get(id) || {}).category);
  const kiPage = {}; for (const f of fs.readdirSync(path.join(SITE, 'ki'))) for (const m of fs.readFileSync(path.join(SITE, 'ki', f), 'utf8').matchAll(/data-id="(\d+)"/g)) kiPage[m[1]] = f;
  const kl = id => { const n = (KI.get(id) || {}).ja; if (!n) miss.push('だ' + id); return kiPage[id] ? `<a href="${BASE}ki/${kiPage[id]}#r-${id}">${esc(n)}</a>` : esc(n || ''); };
  const nl = (z, n) => { const y = L.find(y => y.z === z && y.en === n); return y ? `<a href="#${aid(y)}">${esc(n)}</a>` : esc(n); }, a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, line = (k, v) => (v ? `<div><small>${k}</small> ${v}</div>` : ''), qa = (q, v) => `<div class="r"><div class="c-n">${q}</div><div class="c-fx">${v}</div></div>`;
  const row = x => { const next = L.filter(y => y.z === x.z && y.ki.some(k => x.give.includes(k) || (y.from[y.ki.indexOf(k)] || []).includes(x.en))), eq = x.loot.filter(wear), ot = x.loot.filter(i => !wear(i));
    const need = x.it.map((i, n) => il(i) + (x.drop[n].length ? `（落とす敵：${x.drop[n].slice(0, 4).map(m => { const nm = mobName(m); return nl(x.z, nm); }).join('・')}${x.drop[n].length > 4 ? ` ほか${x.drop[n].length - 4}` : ''}）` : '')).join('<br>');
    const kis = x.ki.map((k, n) => kl(k) + (x.from[n][0] === 'クルオ' ? '（クルオと交換）' : x.from[n].length ? `（${x.from[n].map(m => nl(x.z, m)).join('・')}）` : '')).join('<br>');
    return `<div class="r" id="${aid(x)}"><div class="c-n"><b>${esc(x.en)}</b><small>${esc(x.fam)}${x.ab ? '・アビセアン' : ''}</small></div><div class="c-fx">${line('出し方', esc(x.how))}${line('渡す品', need)}${line('要るだいじなもの', kis)}${line('装備', IL(eq))}${line('そのほか', IL(ot))}${line('もらえるだいじなもの', x.give.map(kl).join('・'))}${line('次に呼べる', next.map(y => nl(x.z, y.en)).join('・'))}${line('アートマ', esc(x.atma))}${line('ジェイド', esc(x.jade))}</div></div>`; };
  const ok = L.filter(x => x.src).length, html = head(`アビセアNMの一覧｜出し方（トリガー）・戦利品・アートマ｜${SITE_SHORT}`, `FF11のアビセアのNM${L.length}体の一覧。9つのエリアごとに、呼び出すのに渡す品とそれを落とす敵、要るだいじなものとくれるNM、手に入る装備、アートマをまとめました。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › アビセアNMの一覧</p><h1>アビセアNMの一覧 <span class="cnt">${L.length}体</span></h1>
<p class="lead">アビセアの9つのエリアのNMです。どうすれば出て、何が手に入るかを並べました。だいじなものをくれるNMを押すと、その前に倒すNMへ飛べます。</p><p>入るには、そのエリアの追加ディスク、レベル30以上、だいじなもの「トラバーサー石」が要ります。石は20時間に1つ増え、1つで30分いられます。使わないままだと、5分で外に出されます。</p>
<nav class="bands secnav">${zs.map(z => `<a href="#z${z}">${esc(zj(z).replace('アビセア-', ''))}<span>${L.filter(x => x.z === z).length}</span></a>`).join('')}</nav>
<h2 id="rule" data-a="アビセアNMの出し方・アビセアのトリガー・アビセアのだいじなもの">NMの出し方</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">種類</div><div class="c-fx">出し方</div></div>${qa('時間で出るNM', '決まった場所に、時間がたつと出ます。待ち時間は10分から30分ほどです。')}${qa('品を渡すNM', 'ふつうの敵やNMが落とす品を、“???”に渡します。“???”は、1分ほどでまた出ます。')}${qa('だいじなものが要るNM', '下のNMを倒してもらっただいじなものをそろえて、“???”を調べます。出す人が1人で全部持っている必要があります。強いNMほど、この形です。')}${qa('ジェイドで出すNM', '「三日月形の無色のジェイド」を持って座って休むと、いる場所の手がかりが出ます。その近くで休むとNMが出ます。“???”は使いません。無色のジェイドは、アビセアの拠点にいる Cruor Prospector が300クルオで交換してくれます。無色のジェイドで出した第1段階のNMを倒すと変色ジェイドに（どのエリアで変えた物でも使えます）、そのエリアの第2段階のNMを倒すと、たまに赤色や青色などのジェイドに変わります。色の付いたジェイドは、NMが出た時に無くなります。')}</div>
<h2 id="list">NMの一覧</h2>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="abl" placeholder="名前・渡す品・装備・アートマで絞る（例：Briareus）"></div>
<div class="tbl simple2" id="abl"><div class="r h"><div class="c-n">NM</div><div class="c-fx">出し方と手に入る物</div></div>${zs.map(z => { const l = L.filter(x => x.z === z); return `<div class="band" id="z${z}" data-band="${esc(zj(z))}">${esc(zj(z))} <span>${l.length}件</span></div><div class="r com"><div class="c-n"><b>${a(`maps/${z}.html`, mi('このエリアの地図', 'このエリアのページ'))}</b></div><div class="c-fx">レベル・弱点・落とす物の全部は、${mi('地図', 'エリア')}のページにあります。</div></div>${l.map(row).join('')}`; }).join('')}</div>
<p class="same">${a('abyssea-guide.html', 'アビセアの進め方')}${a('gear/abyssea.html', 'アビセアの装備を性能で見比べる')}${a('ki/abyssea.html', 'アビセアのだいじなもの')}${a('mission/abyssea.html', 'アビセアのミッション')}${a('contents.html#abyssea', 'アビセアとは')}</p>
<p class="note">名前・出し方・主な戦利品・アートマは「FF11用語辞典」の各エリアの記事、渡す品を落とす敵は有志が公開しているゲームのデータ（GPL-3.0）が元です。品やだいじなもので呼ぶNMのうち、両方の元にある${ok + 1}体を照らし、${ok}体で一致しました。だいじなものをくれるNMの一部は外のウィキ（FFXIclopedia・CC BY-SA 3.0）から足しました。戦利品は主な物だけです。敵の名前はゲームの中と同じ英語の表記です。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (miss.length) console.log('アビセアNM：見つからない', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: L.length, tile: tile(`${BASE}${rel}`, 'アビセアNMの一覧（出し方・戦利品）', L.length, '淵', 'ex') };
}
export function abysseaAcq(ROOT, add, zoneJa) { for (const x of load(ROOT)) for (const id of x.loot) add(id, { k: 'アビセアNM', t: x.en, z: zoneJa(x.z), h: `abyssea-nm.html#${aid(x)}` }); }
