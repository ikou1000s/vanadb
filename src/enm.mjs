// ENMの一覧 → enm.html（2026-12-25・Addness fc1958b6）。元は src/enm.json（tools/sealbf/enm.mjs）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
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
  const html = head(`ENMの一覧｜受け方・場所・レベル制限・経験値・戦利品｜${SITE_SHORT}`, `FF11のENM（プロマシアの呪縛のエリアのバトルフィールド）${L.length}種類の一覧。入るのに要るだいじなものの受け取り方、場所、レベル制限、推奨人数、経験値、敵と戦利品をまとめました。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ENMの一覧</p><h1>ENMの一覧 <span class="cnt">${L.length}種類</span></h1>
<p class="lead">ENMは、「プロマシアの呪縛」のエリアの奥にあるバトルフィールドです。NPCからだいじなものをもらって入り、勝つと経験値と戦利品が手に入ります。</p>
<h2 id="rule" data-a="ENMの決まり・ENMの待ち時間・5日・ENMのフェイス">共通の決まり</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">知りたい事</div><div class="c-fx">答え</div></div>
<div class="r"><div class="c-n">だいじなもの</div><div class="c-fx">入る人の全員が要ります。勝っても負けても無くなります。</div></div>
<div class="r"><div class="c-n">次に受けられる時</div><div class="c-fx">同じだいじなものは、前に入ってから地球時間で5日たつともらえます。</div></div>
<div class="r"><div class="c-n">フェイス</div><div class="c-fx">中では呼べません。</div></div>
<div class="r"><div class="c-n">人数</div><div class="c-fx">推奨人数を超えても、18人まで入れます（1人用と同じ種族だけの物を除く）。超えた分だけ、1人あたりの経験値が減ります。</div></div>
<div class="r"><div class="c-n">戦闘不能</div><div class="c-fx">経験値は減りません。</div></div>
<div class="r"><div class="c-n">入った時</div><div class="c-fx">レベルが下がり、かけておいた強化とTPは消えます。青魔法は、制限のレベルを超える物がセットから外れたままになるので、終わったら付け直します。</div></div></div>
<h2 id="list">受け方と一覧</h2>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="enl" placeholder="題・場所・敵・戦利品で絞る（例：熊爪嶽・幻の右）"></div>
<div class="tbl simple2" id="enl"><div class="r h"><div class="c-n">題</div><div class="c-fx">場所・決まり・戦利品</div></div>${G.map((g, i) => `<div class="band" id="g${i}" data-band="${esc(g.ja)}">${esc(g.ja)} <span>${g.l.length}件</span></div><div class="r"><div class="c-n"><b>受け方</b></div><div class="c-fx">${line('要る物', g.ki.map(kl).join('・'))}<div>${how(g.how)}</div></div></div>${g.l.map(row).join('')}`).join('')}</div>
<p class="same">${a('gear/enm.html', 'ENMの装備を性能で見比べる')}${a('sealbf.html', '印章BFの一覧')}${a('contents.html', 'バトルコンテンツの入口')}${a('mission/cop.html', 'プロマシアミッション')}</p>
<p class="note">題・受け方・制限・人数・経験値は「FF11用語辞典」、敵と戦利品は有志が公開しているゲームのデータ（GPL-3.0）が元です。レベル制限と時間は、両方にある${L.filter(r => r.src === 1).length}種類で全部一致しました。※は外のウィキ（FFXIclopedia・CC BY-SA 3.0）の各アイテムの入手方法から拾った物で、抜けがあるかもしれません。場所によっては、プロマシアミッションを進めていないと入れません。ギルと出やすさは載せていません。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER}"></script>` + foot;
  if (miss.length) console.log('ENM：見つからない名前', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: L.length, tile: tile(`${BASE}${rel}`, 'ENMの一覧（受け方・敵・戦利品）', L.length, '闇', 'ex') };
}
