// ガリスン（アウトポストの守備）の一覧 → garrison.html（2026-12-25・Addness fc1958b6）
// 元：エリア・渡す品・レベル制限・ボス・戦利品＝有志の公開データ（LSB scripts/globals/garrison_data.lua）、流れと決まり＝FF11用語辞典「ガリスン」622。渡す品とレベル制限は16エリアとも一致
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
// [エリア, 渡す品, レベル制限（0＝なし）, 攻めてくる獣人, 最後のボス]
export const ZONES = [['西ロンフォール', '赤の色報石', 20, 'オーク', 'Orcish Fighterchief'], ['北グスタベルグ', '黒の字刻板', 20, 'クゥダフ', 'Lead Quadav'], ['西サルタバルタ', '七結節のキープス', 20, 'ヤグード', 'Yagudo Condottiere'],
  ['バルクルム砂丘', 'ガルカ牙入り麻袋', 30, 'ゴブリン', 'Goblin Swindler'], ['ジャグナー森林', '翠の色報石', 30, 'オーク', 'Orcish Colonel'], ['パシュハウ沼', '銀の字刻板', 30, 'クゥダフ', 'Cobalt Quadav'], ['ブブリム半島', 'ミスラ牙入り麻袋', 30, 'ゴブリン', 'Goblin Guide'], ['メリファト山地', '十三結節のキープス', 30, 'ヤグード', 'Yagudo Missionary'], ['クフィム島', '雄羊革の密書', 30, '巨人', 'Hunting Chief'],
  ['ボスディン氷河', '黒虎革の密書', 40, '巨人', 'Gigas Overseer'], ['聖地ジ・タ', '地獄猟犬牙入り麻袋', 40, 'ゴブリン', 'Goblin Doyen'], ['ユタンガ大森林', '大羊革の密書', 40, 'サハギン', 'Sahagin Patriarch'],
  ['ザルカバード', 'ベヒーモス革の密書', 50, 'デーモン', 'Demon Aristocrat'], ['東アルテパ砂漠', 'ダルメル革の密書', 50, 'アンティカ', 'Centurio XIII-V'], ['ヨアトル大森林', 'クァール革の密書', 50, 'トンベリ', 'Tonberry Decimator'], ['テリガン岬', '浜兎牙入り麻袋', 0, 'ゴブリン', 'Goblin Boss']];
export const LOOT = JSON.parse(fs.readFileSync(new URL('./garrison.json', import.meta.url), 'utf8')); // レベル制限 → アイテム番号
export function writeGarrison({ SITE, DATA, ROOT, items, hasPage, mobsData, mobName, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const rel = 'garrison.html', miss = [], Z = [...readLua(path.join(DATA, 'zones.lua')).values()], mapZ = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1]));
  const ids = new Map(); for (const [id, it] of items) if (it.ja && hasPage(id) && !ids.has(it.ja)) ids.set(it.ja, id);
  const il = id => { const it = items.get(id); return it && hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(it.ja)}</a>` : ''; }, zja = z => (Z.find(x => x.id === z) || {}).ja || '';
  const zone = n => { const z = Z.find(z => z.ja === n && mapZ.has(z.id)); if (!z) { miss.push(n); return esc(n); } return `<a href="${BASE}maps/${z.id}.html">${esc(n)}</a>`; };
  const line = (k, v) => (v ? `<div><small>${k}</small> ${v}</div>` : ''), a = (h, t) => `<a href="${BASE}${h}">${t}</a>`, cap = c => (c ? `レベル${c}制限` : 'レベル制限なし');
  const row = ([z, t, c, who, boss]) => { const id = ids.get(t); if (id == null) miss.push(t); const by = new Map(); for (const [m, zz] of (mobsData.drops || {})[id] || []) { if (!by.has(zz)) by.set(zz, new Set()); by.get(zz).add(mobName(m)); }
    return `<div class="r"><div class="c-n"><b>${zone(z)}</b><small>${esc(who)}</small></div><div class="c-fx">${line('渡す品', id == null ? esc(t) : il(id))}${line('落とす敵', [...by].map(([zz, s]) => `${esc(zja(zz))}：${[...s].sort().map(esc).join('・')}`).join('<br>') || '<span class="nl">未確認</span>')}${line('最後のボス', esc(boss))}</div></div>`; };
  const caps = [20, 30, 40, 50, 0];
  const html = head(`ガリスンの一覧｜渡す品（トリガー）・レベル制限・戦利品｜${SITE_SHORT}`, `FF11のガリスン（アウトポストを守る戦い）${ZONES.length}エリアの一覧。どのエリアで何を渡すと始まるか、その品を落とす敵、レベル制限、最後のボス、戦利品の装備をまとめました。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › ガリスンの一覧</p><h1>ガリスンの一覧 <span class="cnt">${ZONES.length}エリア</span></h1>
<p class="lead">獣人が落とす品をアウトポストのガードに渡すと始まる、守備の戦いです。攻めてくる獣人を30分以内に全部倒すと、ギルと装備などがもらえます。</p>
<h2 id="rule" data-a="ガリスンの始め方・ガリスンの条件・守備隊">決まり</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">知りたい事</div><div class="c-fx">答え</div></div>
<div class="r"><div class="c-n">始め方</div><div class="c-fx">そのエリアの品を、アウトポストのガードにトレードします。ガードの所属国と、渡す人の所属国が同じでないと始まりません。渡す品は Rare Ex で、ほかの人からはもらえないので、渡す人が自分で取ります。</div></div>
<div class="r"><div class="c-n">次にできる時</div><div class="c-fx">同じ人が渡せるのは、コンクェストの集計ごとに1回です（FF11用語辞典では同じエリアで1回、FFXIclopediaではエリアに関係なく1回）。日曜の23時30分ごろから集計が終わるまでは、始められません。前のガリスンが終わってからしばらくの間も、始められません。</div></div>
<div class="r"><div class="c-n">参加する人</div><div class="c-fx">渡した人と同じエリアにいるアライアンスの仲間も参加します。渡す人のほかは、所属国の条件はありません。人数が多いほど、敵と味方のNPCも増えます。</div></div>
<div class="r"><div class="c-n">負けになる時</div><div class="c-fx">味方のNPCが全滅するか、30分が過ぎた時です。途中で戦闘不能やログアウトになった人は、そこで外れます。勝ってもギルはもらえず、リレイズでも戻れません。</div></div>
<div class="r"><div class="c-n">報酬</div><div class="c-fx">終わったら全員がガードに話しかけます（話しかけるまで、レベル制限は解けません）。生き残ったNPCが多いほど、もらえる物が増えます。</div></div></div>
<h2 id="list">エリアの一覧</h2>
<div class="tbl simple2" id="grl"><div class="r h"><div class="c-n">エリア</div><div class="c-fx">渡す品と相手</div></div>${caps.map(c => { const l = ZONES.filter(z => z[2] === c); return `<div class="band" id="c${c}" data-band="${cap(c)}">${cap(c)} <span>${l.length}件</span></div><div class="r com"><div class="c-n"><b>戦利品</b></div><div class="c-fx">${(LOOT[c] || []).map(il).filter(Boolean).join('・')}・ギル</div></div>${l.map(row).join('')}`; }).join('')}</div>
<p class="same">${a('gear/garrison.html', 'ガリスンの装備を性能で見比べる')}${a('sealbf.html', '印章BFの一覧')}${a('enm.html', 'ENMの一覧')}${a('contents.html', 'バトルコンテンツの入口')}</p>
<p class="note">渡す品・ボス・戦利品・落とす敵は有志が公開しているゲームのデータ（GPL-3.0）、流れと決まりは「FF11用語辞典」のガリスンの記事が元です。渡す品とレベル制限は、${ZONES.length}エリアとも2つの元で一致しました。敵の名前はゲームの中と同じ英語の表記です。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (miss.length) console.log('ガリスン：見つからない名前', miss.join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: ZONES.length, tile: tile(`${BASE}${rel}`, 'ガリスンの一覧（渡す品・戦利品）', ZONES.length, '守', 'ex') };
}
