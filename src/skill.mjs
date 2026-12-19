// スキルの上限とスキル上げ → skill.html（2026-12-20 クロド。「スキル上限」「スキル上げ」の検索の行き先が無かったため）
// ランクは lsb.json の ranks（毎日取り直す）、レベルごとの上限は src/skill_caps.json（LandSandBoat の data/skills.yaml。列は RANKS の順）。
// どちらも FF11用語辞典 スキルキャップ 2570 と全部一致（2026-12-20。元データも 2570 を見て作られた物）。辞典の 433・434 と違う数か所は、BG-wiki の Combat Skills でも 2570 と同じ値だった。
// 上げ方の元は FF11用語辞典の 戦闘スキル 433・スキル上昇率アップ 25100・盾 1690・受け流し 1691・ガード 609・回避 1689・回復魔法 12135・強化魔法 12136・召喚魔法 14112・歌唱 13698。推測で足さない。
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
const RANKS = ['A+', 'A', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'E', 'F'];
const CAPS = JSON.parse(fs.readFileSync(new URL('./skill_caps.json', import.meta.url), 'utf8'));
// [見出し, id, 呼び名, [[ゲームの中の名前, ranks の名前, 行き先]]]
const GROUP = [
  ['武器のスキル', 'weapon', '武器スキル・戦闘スキル・武器スキルランク', [['格闘', 'hand_to_hand', 'list/h2h'], ['短剣', 'dagger', 'list/dagger'], ['片手剣', 'sword', 'list/sword'], ['両手剣', 'great_sword', 'list/gsword'], ['片手斧', 'axe', 'list/axe'], ['両手斧', 'great_axe', 'list/gaxe'], ['両手鎌', 'scythe', 'list/scythe'], ['両手槍', 'polearm', 'list/polearm'], ['片手刀', 'katana', 'list/katana'], ['両手刀', 'great_katana', 'list/gkatana'], ['片手棍', 'club', 'list/club'], ['両手棍', 'staff', 'list/staff'], ['弓術', 'archery', 'list/archery'], ['射撃', 'marksmanship', 'list/marksmanship'], ['投てき', 'throwing', 'list/throwing']]],
  ['防御のスキル', 'guard', '防御スキル・回避スキル・盾スキル・受け流しスキル・ガードスキル', [['回避', 'evasion'], ['盾', 'shield', 'list/shield'], ['受け流し', 'parry'], ['ガード', 'guard']]],
  ['魔法のスキル', 'magic', '魔法スキル・魔法スキルランク', [['神聖魔法', 'divine_magic'], ['回復魔法', 'healing_magic'], ['強化魔法', 'enhancing_magic'], ['弱体魔法', 'enfeebling_magic'], ['精霊魔法', 'elemental_magic'], ['暗黒魔法', 'dark_magic'], ['召喚魔法', 'summoning_magic', 'magic/summon'], ['忍術', 'ninjutsu', 'magic/ninjutsu'], ['歌唱', 'singing', 'magic/song'], ['弦楽器', 'string_instrument', 'list/string'], ['管楽器', 'wind_instrument', 'list/wind'], ['青魔法', 'blue_magic', 'magic/blue'], ['風水魔法', 'geomancy', 'magic/geo'], ['風水鈴', 'handbell', 'list/handbell']]],
];
// 食事 [名前, 上がりやすさ]
const FOOD_W = [['サルテーニャ', '20%'], ['エルシーニャ', '40%'], ['モンターニャ', '60%'], ['マリーニャ', '80%']];
const FOOD_M = [['ピタサンド', '20%'], ['コカトリスピタ', '40%'], ['エビアボカドピタ', '60%'], ['ＢＢＥピタ', '80%']];
export function writeSkill({ SITE, DATA, items, ranks, JOB_LIST, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT }) {
  const rel = 'skill.html', miss = [];
  if (CAPS.length !== 99 || CAPS.some(r => r.length !== RANKS.length)) throw new Error('スキルの上限の表の形が違う');
  const ids = new Map(); for (const [id, it] of items) if (it.ja && hasPage(id) && !ids.has(it.ja)) ids.set(it.ja, id);
  const item = n => { const id = ids.get(n); if (id == null) { miss.push(n); return esc(n); } return `<a style="white-space:nowrap" href="${BASE}item/${id}.html">${esc(n)}</a>`; };
  const row = (l, b) => `<div class="r"><div class="c-n">${l}</div><div class="c-fx">${b}</div></div>`;
  const tbl = (a, b, rows) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${a}</div><div class="c-fx">${b}</div></div>${rows.join('')}</div>`;
  const cap = (r, lv = 99) => CAPS[lv - 1][RANKS.indexOf(r)];
  const to = (u, t) => { if (!u) return esc(t); if (!fs.existsSync(path.join(SITE, u + '.html'))) { miss.push(u); return esc(t); } return `<a href="${BASE}${u}.html">${esc(t)}</a>`; };
  const ct = (id, t) => `<a href="${BASE}contents.html#${id}">${t}</a>`;
  let n = 0;
  const rankRow = ([ja, key, u]) => {
    const o = ranks && ranks[key]; if (!o) { miss.push(key); return ''; }
    const l = RANKS.map(r => [r, JOB_LIST.filter(j => o[j.id] === r)]).filter(x => x[1].length);
    for (const v of Object.values(o)) if (!RANKS.includes(v)) miss.push(key + ' ' + v);
    n++;
    return row(to(u, ja), l.map(([r, js]) => `<b>${r}</b>（${cap(r)}）　${js.map(j => `<a href="${BASE}job/${j.ens.toLowerCase()}.html">${esc(j.ja)}</a>`).join('・')}`).join('<br>'));
  };
  // スキルが上がる本：説明の「◯◯スキルが上昇する。」から拾う
  const names = GROUP.flatMap(g => g[3].map(x => x[0])), books = new Map();
  for (const [id, d] of readLua(path.join(DATA, 'item_descriptions.lua'))) {
    const m = String(d.ja || '').replace(/\s/g, '').match(/。([^。]+)スキルが上昇する。$/); if (!m || !names.includes(m[1])) continue;
    const it = items.get(id); if (!it || !hasPage(id)) continue;
    if (!books.has(m[1])) books.set(m[1], []); books.get(m[1]).push(`<a style="white-space:nowrap" href="${BASE}item/${id}.html">${esc(it.ja)}</a>`);
  }
  const html = head(`スキルの上限とスキル上げ｜ジョブごとのスキルランク・レベル別の上限の表｜${SITE_SHORT}`, `FF11の武器・防御・魔法スキルの、ジョブごとのランク（A+からF）と、レベル1から99までの上限の表。スキルが上がる条件、上がりやすくなる食事、スキルが上がる本もまとめました。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › スキルの上限とスキル上げ</p><h1>スキルの上限とスキル上げ</h1>
<p class="lead">スキルの上限は、ジョブごとに決まったランクと、今のレベルで決まります。上限まで上がったスキルは、ゲームの画面で青い字になります（青字）。</p>
<h2 id="cap" data-a="スキル上限・スキルキャップ・スキルの最大値・青字・レベル99のスキル">ランクごとの上限（レベル99）</h2>
<div class="tw"><table class="grid"><tr><th>ランク</th>${RANKS.map(r => `<th>${r}</th>`).join('')}</tr><tr><th>上限</th>${RANKS.map(r => `<td>${cap(r)}</td>`).join('')}</tr></table></div>
<p>マスターレベルが1上がるごとに、そのジョブが持つスキルの上限も1ずつ上がります。<a href="${BASE}merits.html">メリットポイント</a>でも上げられます。途中のレベルの上限は、<a href="#lv">レベル別の表</a>にあります。</p>
${GROUP.map(([t, id, a, l]) => `<h2 id="${id}" data-a="${a}">${t}のランク</h2>
${id === 'weapon' ? '<p>（ ）の中は、レベル99の上限です。ここに無いジョブは、そのスキルを持っていません。</p>\n' : ''}${id === 'magic' ? '<p>学者の神聖・回復・強化・弱体・精霊・暗黒魔法は、ふだんはDです。白のグリモアか黒のグリモアを使うと、対応する魔法がB+と同じになります。</p>\n' : ''}${tbl('スキル', 'ランク（レベル99の上限）　ジョブ', l.map(rankRow))}`).join('\n')}
<h2 id="up" data-a="スキル上げ・スキル上げのやり方・スキルアップ・スキルが上がらない">スキルが上がる条件</h2>
${tbl('スキル', '上がる条件', [
    row('武器', '敵に1以上のダメージを与えると、上がることがあります。敵のレベルに見合う所まで上がり、「丁度よい相手だ」以上の敵なら上限まで上げられます。'),
    row('回避', '敵に攻撃されると、避けても当たっても上がることがあります。'),
    row('盾', '盾で防ぐと、ダメージが0でも上がることがあります。'),
    row('受け流し', '武器を構えて、前から攻撃された時に上がることがあります。受け流せなくても構いません。'),
    row('ガード', 'ガードが出なくても、上がることがあります。'),
    row('回復魔法・強化魔法', '味方のプレイヤーにかけても上がりにくいスキルです。フェイスにかけると上がりやすくなります。回復魔法は、相手のHPが減っていなくても構いません。アンデッドへのケアルでも上がります。'),
    row('召喚魔法', '召喚の詠唱が終わった時と、「契約の履行」を使った時に上がることがあります。味方より敵に使う履行の方が、上がりやすくなります。'),
    row('歌唱', '呪歌を使うと、どの楽器でも、楽器が無くても上がることがあります。敵に効かなかった時は上がりません。')])}
<p><a href="${BASE}exp.html#sync">レベルシンク</a>の間は、下げたレベルの上限までしか上がりません。</p>
<h2 id="food" data-a="スキル上昇率アップ・スキル上げの食事・スキルアップの食事">スキルが上がりやすくなる物</h2>
${tbl('種類', '効果', [
    row('食事（武器・防御）', FOOD_W.map(([a, b]) => `${item(a)}　<b>+${b}</b>`).join('<br>')),
    row('食事（魔法）', FOOD_M.map(([a, b]) => `${item(a)}　<b>+${b}</b>`).join('<br>')),
    row('だいじなもの', '星唄の煌めき【一奏】【四奏】【七奏】を持っていると、武器・防御・魔法のスキルが上がりやすくなります。'),
    row('フェイス', 'サクラ（武器・防御）と、モーグリ（魔法）。そばにいると効果があります。'),
    row('指輪', `${item('ジュブリーリング')}　スキルが400以下の時、1回に上がる量が2倍になります。`),
    row('そのほか', `${ct('gov', 'グラウンド・オブ・ヴァラー')}の一時技能、アドゥリンのイオニス、公式のスキル強化キャンペーン。`)])}
${books.size ? `<h2 id="book" data-a="スキルアップの書・スキルの教本・スキル本">スキルが上がる本</h2>
<p>使うと、書かれたスキルが上がります。手に入れ方は、名前を押すと出ます。</p>
${tbl('スキル', '本', names.filter(x => books.has(x)).map(x => row(esc(x), books.get(x).join('<br>'))))}` : ''}
<h2 id="lv" data-a="レベル別スキル上限・レベルごとのスキルキャップ・スキル値の表">レベル別の上限の表</h2>
<div class="tw"><table class="grid"><tr><th>レベル</th>${RANKS.map(r => `<th>${r}</th>`).join('')}</tr>${CAPS.map((r, i) => `<tr><th>${i + 1}</th>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table></div>
<p class="same"><a href="${BASE}exp.html">レベル上げと経験値</a>　<a href="${BASE}caps.html">能力の上限（キャップ）</a>　<a href="${BASE}ws/index.html">ウェポンスキルの一覧</a></p>
<p class="note">ランクと上限は、有志の公開データ（LandSandBoat）と「FF11用語辞典」のスキルキャップの表が一致した値です。上がる条件と上がりやすくなる物は、「FF11用語辞典」の各スキルの記事を参考にしています。公式では確かめていません。</p>
</main>` + foot;
  if (miss.length) console.log('スキル：見つからない名前', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: n };
}
