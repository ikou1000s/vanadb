// ヴォイドウォッチのNMの一覧 → voidwatch-nm.html（2026-12-25・Addness fc1958b6）。元は src/voidwatch.json（tools/nmlist/voidwatch.mjs）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { slug } from './nmlists.mjs';
// アラインメントと真輝管（2027-01-01）。元は用語辞典の「アラインメント」と真輝管4種の記事。[色, 効く物, はじめの値, 上限, 真輝管の品番, 1個で上がる量, ジェイド]
export const ALIGN = [['青', '戦利品の数。100％ごとに1つ増え、端数は運', '100％', '550％', 3434, '150％', '凝縮の'], ['赤', '戦利品の質。装備も出やすくなる', '100％', '550％', 3435, '150％', '栄光の'], ['黄', '経験値の量', '100％', '325％', 3436, '75％', '鍛錬の'], ['緑', 'クルオの量', '100％', '325％', 3437, '75％', '輝望の'], ['白', 'アートマ霊子とジェイドの出やすさ', '0％', '100％', 0, '', '']];
const load = R => JSON.parse(fs.readFileSync(path.join(R, 'src', 'voidwatch.json'), 'utf8')), vid = x => 'v' + x.g + '-' + slug(x.en);
const ROUTE = [['メインルート 第一章', 'main1'], ['メインルート 第二章', 'main2'], ['メインルート 第三章', 'main3'], ['メインルート 最終章', 'main4'], ['サブルート ジラート', 'zilart'], ['サブルート プロマシア', 'cop'], ['サブルート アトルガン', 'toau']];
export function writeVoidwatch({ SITE, DATA, ROOT, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const L = load(ROOT), rel = 'voidwatch-nm.html', Zs = [...readLua(path.join(DATA, 'zones.lua')).values()], KI = readLua(path.join(DATA, 'key_items.lua')), mapZ = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1])), miss = [];
  const zone = n => { const l = Zs.filter(z => z.ja === n), z = l.find(z => mapZ.has(z.id)); if (!l.length) miss.push(n); return z ? `<a href="${BASE}maps/${z.id}.html">${esc(n)}</a>` : esc(n); };
  const il = id => { const it = items.get(id); return it ? (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : esc(it.ja)) : ''; }, IL = l => l.map(il).filter(Boolean).join('・'), wear = id => ['Weapon', 'Armor'].includes((items.get(id) || {}).category);
  const kiPage = {}; for (const f of fs.readdirSync(path.join(SITE, 'ki'))) for (const m of fs.readFileSync(path.join(SITE, 'ki', f), 'utf8').matchAll(/data-id="(\d+)"/g)) kiPage[m[1]] = f;
  const kl = id => { const n = (KI.get(id) || {}).ja; if (!n) { miss.push('だ' + id); return ''; } return kiPage[id] ? `<a href="${BASE}ki/${kiPage[id]}#r-${id}">${esc(n)}</a>` : esc(n); };
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, line = (k, v) => (v ? `<div><small>${k}</small> ${v}</div>` : ''), qa = (q, v) => `<div class="r"><div class="c-n">${q}</div><div class="c-fx">${v}</div></div>`;
  const kid = new Map(); for (const [k, v] of KI) if (v.ja && !kid.has(v.ja)) kid.set(v.ja, k); const kn = n => kid.has(n) ? kl(kid.get(n)) : (miss.push(n), esc(n));
  const row = x => { const eq = x.loot.filter(wear), ot = x.loot.filter(i => !wear(i)); return `<div class="r" id="${vid(x)}"><div class="c-n"><b>${esc(x.en)}</b><small>${esc(x.fam)}</small></div><div class="c-fx">${line('場所', zone(x.zone))}${line('要るジェイド', x.ki ? kl(x.ki) : '')}${line('入るのに要る物', (x.kis || []).map(kl).join('・'))}${line('装備', IL(eq))}${line('そのほか', IL(ot))}${x.loot.length ? '' : '<div class="nl">戦利品は未確認</div>'}</div></div>`; };
  const html = head(`ヴォイドウォッチのNMの一覧｜場所・要るジェイド・戦利品｜${SITE_SHORT}`, `FF11のヴォイドウォッチで戦うNM（ヴォイドウォーカー）${L.length}体の一覧。メインルートとサブルートの順に、場所、要る六芒星のジェイド、戦利品の装備をまとめました。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ヴォイドウォッチのNMの一覧</p><h1>ヴォイドウォッチのNMの一覧 <span class="cnt">${L.length}体</span></h1>
<p class="lead">ヴォイドウォッチで戦うNMです。どのエリアで、どのジェイドを持っていれば出せて、どの装備が手に入るかを、ルートの順に並べました。</p>
<nav class="bands secnav">${ROUTE.map(([t, id], g) => `<a href="#${id}">${esc(t.replace('メインルート ', '').replace('サブルート ', ''))}<span>${L.filter(x => x.g === g).length}</span></a>`).join('')}</nav>
<h2 id="rule" data-a="ヴォイドウォッチのやり方・ヴォイドウォッチの始め方・ヴォイドストーンのもらい方">始め方と決まり</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">知りたい事</div><div class="c-fx">答え</div></div>${qa('はじめに要る物', 'レベル75以上で、だいじなもの「冒険者の証」を持っていること。メインルートは、アルタナ連合軍のどれかに入っている必要もあります。')}${qa('もらう物', '三国の Voidwatch Officer から、六芒星のジェイドとヴォイドストーンをもらいます。ヴォイドストーンは、はじめは20時間に1個です。')}${qa('出し方', 'エリアに合うジェイドを持って“Planar Rift”を調べます。1つのエリアに3か所あり、どこで出しても同じNMです。出した人のヴォイドストーンは、その時に1個無くなります。Voidwatch Officer に預かってもらっている分から使う設定にもできます（公式の告知・2016年4月）。勝つと出る箱は3分で消えるので、すぐ開けます。')}${qa('ジェイドの段', '名前の後ろの数字は、ジェイドが育った段です。その段のNMを全部倒してから、Atmacite Refiner に話すか、クエストを進めると、次の段に育ちます。')}${qa('人数と時間', '1人からできて、フェイスを呼べます。30分以内です。')}${qa('一緒に戦う人', 'ヴォイドストーンとどれかの六芒星のジェイドがあれば、そのNMのジェイドが無くても戦利品をもらえます。ただし、そのNMに合う段のジェイドを持っていないと、自分のジェイドもクエストも進みません。ヴォイドストーンが無い人は、経験値とクルオだけです。')}</div>
<h2 id="align" data-a="アラインメント・アライメント・ライズアイテム・青霧の真輝管・赤霧の真輝管・黄霧の真輝管・緑霧の真輝管・ヴォイドウォッチの戦利品を増やす">戦利品を良くする（アラインメント）</h2>
<p>箱の中身は、5色の「アラインメント」の値で決まります。真輝管を戦う前に渡すと、渡した人の値だけが上がります。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">色</div><div class="c-fx">上がると増える物</div></div>${ALIGN.map(([c, e, s, m, id, up, j]) => `<div class="r"><div class="c-n"><b>${c}</b></div><div class="c-fx"><div>${e}</div>${line('上限', m + '（はじめは' + s + '）')}${id ? line('真輝管', il(id) + '（1個で+' + up + '）') : ''}${j ? line('持っていると上がるジェイド', kn(j + '明色ジェイド') + '・' + kn(j + '暗色ジェイド')) : ''}</div></div>`).join('')}</div>
<ul><li>真輝管は“Planar Rift”にトレードします。各色1個までです。</li><li>上げた分は、勝って箱を開けるまで残ります。</li><li>戦っている間にNMの弱点を突くと、参加した全員の値が上がります。</li><li>ヴォイドストーンを使わずに倒した時は、真輝管で上げた分だけが次へ残ります。</li></ul>
<h3 id="cellget">真輝管のもらい方</h3>
<div class="tbl simple2"><div class="r h"><div class="c-n">もらう所</div><div class="c-fx">1個の値段</div></div>${qa('Voidwatch Officer', '3,000クルオ（緑は置いていません）')}${qa('Voidwatch Purveyor', '個人戦績2,000・皇国軍戦績2,000・連合軍戦績3,000のどれか。エリアの戦績で払います')}${qa('宝箱', 'トレジャーキャスケットから出ることもあります')}</div>
<p class="note">「FF11用語辞典」が元です。2016年4月に、真輝管で上がる量が3倍になりました。</p>
<h2 id="list">NMの一覧</h2>
<div class="row"><label>絞り込み</label><input type="search" class="tfilter" data-for="vwl" placeholder="名前・エリア・装備で絞る（例：クフィム島・ヘヴィメタル）"></div>
<div class="tbl simple2" id="vwl"><div class="r h"><div class="c-n">NM</div><div class="c-fx">場所と手に入る物</div></div>${ROUTE.map(([t, id], g) => { const l = L.filter(x => x.g === g); return `<div class="band" id="${id}" data-band="${esc(t)}">${esc(t)} <span>${l.length}件</span></div>${l.map(row).join('')}`; }).join('')}</div>
<p class="same">${a('gear/voidwatch.html', 'ヴォイドウォッチの装備を性能で見比べる')}${a('ki/voidwatch.html', 'ヴォイドウォッチのだいじなもの')}${a('abyssea-nm.html', 'アビセアNMの一覧')}${a('contents.html#voidwatch', 'ヴォイドウォッチとは')}</p>
<p class="note">名前・場所・ジェイド・決まりは「FF11用語辞典」、戦利品は外のウィキ（FFXIclopedia・CC BY-SA 3.0）のNMのページが元です。真界の6体の装備は、用語辞典とFFXIclopediaの各装備のページの両方で確かめた物です（どちらか1体でなく、2体と同時に戦うBFの戦利品）。場所は、${L.length}体のうち${L.filter(x => x.ok).length}体が2つの元で一致し、残りは同じウィキで照らせませんでした。どのNMからも出る素材・薬・魔法の巻物は、全部は載せていません。敵の名前はゲームの中と同じ英語の表記です。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (miss.length) console.log('ヴォイドウォッチ：見つからない', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: L.length, tile: tile(`${BASE}${rel}`, 'ヴォイドウォッチのNMの一覧', L.length, '裂', 'ex') };
}
// 真輝管4種の品のページの「使い道」
export function vwCellUse({ BASE }) { return new Map(ALIGN.filter(x => x[4]).map(([c, e, , , id, up]) => [id, `<h2 id="vwuse">使い道（ヴォイドウォッチ）</h2><p>NMを出す前に“Planar Rift”にトレードすると、${c}のアラインメントが${up}上がります。</p><p>増える物：${e}。各色1個まで渡せます。</p><p class="same"><a href="${BASE}voidwatch-nm.html#align">ヴォイドウォッチの戦利品を良くする方法</a></p>`])); }
export function vwAcq(ROOT, add) { for (const x of load(ROOT)) for (const id of x.loot) add(id, { k: 'ヴォイドウォッチ', t: x.en, z: x.zone, h: `voidwatch-nm.html#${vid(x)}` }); }
