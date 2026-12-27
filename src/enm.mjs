// ENMの一覧 → enm.html（2026-12-25・Addness fc1958b6）。元は src/enm.json（tools/sealbf/enm.mjs）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { ANNM, BOX } from './annm.mjs';
export function writeEnm({ SITE, DATA, ROOT, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const G = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'enm.json'), 'utf8')), rel = 'enm.html', miss = [], L = G.flatMap(g => g.l);
  const Zs = [...readLua(path.join(DATA, 'zones.lua')).values()], KI = readLua(path.join(DATA, 'key_items.lua')), mapZ = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1]));
  const zoneRe = ['ル・ルデの庭', 'タブナジア地下壕', 'ジュノ下層', 'アットワ地溝', 'ウルガラン山脈', 'ムバルポロス旧市街'], itemRe = ['フロリドストーン', '厚手の麻袋', 'パラダモの石', '厚手の木綿袋', 'シャムナエの氷', 'シルバンストーン'];
  const zone = n => { if (!Zs.some(z => z.ja === n)) miss.push(n); const z = Zs.find(z => z.ja === n && mapZ.has(z.id)); return z ? `<a href="${BASE}maps/${z.id}.html">${esc(n)}</a>` : esc(n); };
  const ids = new Map(); for (const [id, it] of items) if (it.ja && hasPage(id) && !ids.has(it.ja)) ids.set(it.ja, id);
  const ilink = id => { const it = items.get(id); return it && it.ja && it.ja !== '.' ? (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja)) : ''; };
  const wear = id => { const it = items.get(id); return !!(it && (it.category === 'Weapon' || it.category === 'Armor')); };
  // 受け方の文の中の、エリアとアイテムの名前（最初の1回だけ）にリンクを付ける
  const how = t => { let h = esc(t); for (const n of zoneRe) if (t.includes(n)) h = h.replace(n, () => zone(n)); for (const n of itemRe) if (t.includes(n)) { if (ids.has(n)) h = h.replace(n, () => ilink(ids.get(n))); else if (![...KI.values()].some(k => k.ja === n)) miss.push(n); } return h; };
  const kiPage = {}; for (const f of fs.readdirSync(path.join(SITE, 'ki'))) for (const m of fs.readFileSync(path.join(SITE, 'ki', f), 'utf8').matchAll(/data-id="(\d+)"/g)) kiPage[m[1]] = f;
  const kl = id => { const n = (KI.get(id) || {}).ja || ''; if (!n) miss.push('だいじなもの' + id); return kiPage[id] ? `<a href="${BASE}ki/${kiPage[id]}#r-${id}">${esc(n)}</a>` : esc(n); };
  const line = (k, v) => (v ? `<div><small>${k}</small> ${v}</div>` : ''), a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, n = x => x.toLocaleString('en-US');
  const row = r => { const J = l => l.map(ilink).filter(Boolean).join('・'), w = r.src === 2 ? '<sup class="nl" title="外のウィキから">※</sup>' : '';
    return `<div class="r"><div class="c-n"><b>${esc(r.ja)}</b><small>${esc(r.en)}</small></div><div class="c-fx">${line('場所', zone(r.zone))}${line('決まり', `レベル${r.cap}制限・${r.min}分・${r.rec === 1 ? '1人用' : `推奨${r.rec}人`}${r.note ? `（${esc(r.note)}）` : ''}`)}${line('経験値', `<b>${n(r.xp)}</b>`)}${line('敵', r.mobs.length ? r.mobs.map(esc).join('・') + (r.part ? ' など' : '') : '')}${line('装備' + w, J(r.loot.filter(wear)))}${line('そのほか' + w, J(r.loot.filter(x => !wear(x))))}</div></div>`; };
  const kiId = n => ([...KI.values()].find(k => k.ja === n) || {}).id, cap = c => (c >= 99 ? 'レベル制限なし' : `レベル${c}制限`);
  const annm = BOX.map(([na, box, z, pos, npc], i) => `<div class="band" id="a${i}" data-band="${esc(na)}のエリア">${esc(na)}のエリア <span>5件</span></div><div class="r"><div class="c-n"><b>受け方</b></div><div class="c-fx">${line('要る物', kl(kiId(box)))}<div>${zone(z)}（${esc(pos)}）の ${esc(npc)} から交換</div></div></div>${ANNM.slice(i * 5, i * 5 + 5).map(([az, p, n1, add, c]) => `<div class="r"><div class="c-n"><b>${esc(n1)}</b></div><div class="c-fx">${line('場所', `${zone(az)}（${esc(p)}）`)}${line('決まり', cap(c))}${line('手下', esc(add))}</div></div>`).join('')}`).join('');
  const html = head(`ENMの一覧｜受け方・場所・レベル制限・経験値・戦利品｜${SITE_SHORT}`, `FF11のENM（プロマシアの呪縛のエリアのバトルフィールド）${L.length}種類の一覧。入るのに要るだいじなものの受け取り方、場所、レベル制限、推奨人数、経験値、敵と戦利品をまとめました。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ENMの一覧</p><h1>ENMの一覧 <span class="cnt">${L.length}種類</span></h1>
<p class="lead">ENMは、「プロマシアの呪縛」のエリアの奥にあるバトルフィールドです。NPCからだいじなものをもらって入り、勝つと経験値と戦利品が手に入ります。</p>
<h2 id="rule" data-a="ENMの決まり・ENMの待ち時間・5日・ENMのフェイス">共通の決まり</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">知りたい事</div><div class="c-fx">答え</div></div>
<div class="r"><div class="c-n">だいじなもの</div><div class="c-fx">入る人の全員が要ります。勝っても負けても無くなります。</div></div>
<div class="r"><div class="c-n">次に受けられる時</div><div class="c-fx">同じだいじなものは、前に入ってから地球時間で5日たつともらえます。</div></div>
<div class="r"><div class="c-n">フェイス</div><div class="c-fx">中では呼べません。</div></div>
<div class="r"><div class="c-n">先に進めておく物</div><div class="c-fx">場所によっては、プロマシアミッションを進めていないと入れません。だいじなものをもらう相手の所まで行けるかも、先に見ておきます。</div></div>
<div class="r"><div class="c-n">追憶の一塊・残滓</div><div class="c-fx">三国とヴァズのENMで手に入る「〜追憶の一塊」などは、Venessa に渡すとピアスなどの装備と交換できます。</div></div>
<div class="r"><div class="c-n">人数</div><div class="c-fx">推奨人数を超えても、18人まで入れます（1人用と同じ種族だけの物を除く）。超えた分だけ、1人あたりの経験値が減ります。</div></div>
<div class="r"><div class="c-n">戦闘不能</div><div class="c-fx">経験値は減りません。</div></div>
<div class="r"><div class="c-n">入った時</div><div class="c-fx">レベルが下がり、かけておいた強化とTPは消えます。青魔法は、制限のレベルを超える物がセットから外れたままになるので、終わったら付け直します。</div></div></div>
<h2 id="list">受け方と一覧</h2>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="enl" placeholder="題・場所・敵・戦利品で絞る（例：熊爪嶽・幻の右）"></div>
<div class="tbl simple2" id="enl"><div class="r h"><div class="c-n">題</div><div class="c-fx">場所・決まり・戦利品</div></div>${G.map((g, i) => `<div class="band" id="g${i}" data-band="${esc(g.ja)}">${esc(g.ja)} <span>${g.l.length}件</span></div><div class="r"><div class="c-n"><b>受け方</b></div><div class="c-fx">${line('要る物', g.ki.map(kl).join('・'))}<div>${how(g.how)}</div></div></div>${g.l.map(row).join('')}`).join('')}</div>
<h2 id="annm" data-a="連合軍戦績NM・過去戦績NM・ANNM・赤ラベルの箱・青ラベルの箱・緑ラベルの箱・Shredded Label">連合軍戦績NM（過去の世界） <span class="cnt">${ANNM.length}体</span></h2>
<p>過去の世界にある、ENMに似た戦いです。バトルフィールドではなく、エリアの中で戦います。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">知りたい事</div><div class="c-fx">答え</div></div>
<div class="r"><div class="c-n">入り方</div><div class="c-fx">そのエリアがアルタナ連合軍の支配の時に、国ごとの「ラベルの箱」を全員が持って、Shredded Label を調べます。</div></div>
<div class="r"><div class="c-n">箱の交換</div><div class="c-fx">連合軍戦績が、自分の所属国なら1,500、ほかの国なら3,000要ります。地球時間の1日に1回ですが、色の違う箱は一緒に持てるので、1日に3戦までできます。</div></div>
<div class="r"><div class="c-n">報酬</div><div class="c-fx">経験値、オーグメントの付いた装備、素材の3つの箱です。箱は3分で消えます。手下も倒すと、出る箱が増えます。</div></div></div>
<div class="tbl simple2" id="anl"><div class="r h"><div class="c-n">NM</div><div class="c-fx">場所と決まり</div></div>${annm}</div>
<p class="same">${a('gear/enm.html', 'ENMの装備を性能で見比べる')}${a('sealbf.html', '印章BFの一覧')}${a('contents.html', 'バトルコンテンツの入口')}${a('mission/cop.html', 'プロマシアミッション')}</p>
<p class="note">題・受け方・制限・人数・経験値は「FF11用語辞典」、敵と戦利品は有志が公開しているゲームのデータ（GPL-3.0）が元です。レベル制限と時間は、両方にある${L.filter(r => r.src === 1).length}種類で全部一致しました。※は外のウィキ（FFXIclopedia・CC BY-SA 3.0）の各アイテムの入手方法から拾った物で、抜けがあるかもしれません。ギルと出やすさは載せていません。連合軍戦績NMは「FF11用語辞典」が元で、15体の場所は別のデータと合う事を確かめました。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (miss.length) console.log('ENM：見つからない名前', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: L.length, tile: tile(`${BASE}${rel}`, 'ENMの一覧（受け方・敵・戦利品）', L.length, '闇', 'ex') };
}
