// 期間限定イベント「ヴァナ・ディールの異変を再調査せよ」（FF14コラボの再演・2026-12-17 クロド）
// 元は公式の告知だけ：https://www.playonline.com/pcd2/topics/ff11/detail/40538/detail.html（素材の名前と強化後の性能は告知に無いので書かない）
// contents.html#ihen の節と、対象の装備30品のページの案内を出す。終わった後も日付つきの記録として残す（次の再演の時に日付を直す）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
export const IHEN_URL = 'https://www.playonline.com/pcd2/topics/ff11/detail/40538/detail.html';
const TERM = '2026年12月23日（水）17:00頃〜2027年1月11日（月）23:59頃';
// 終わった後は、毎日5時の自動作成で「終わりました」の書き方に替わる（2026-12-26）。確かめる時は VDB_NOW=2027-01-12T05:00:00+09:00 を付けて組み立てる。次の再演の時は TERM と END の両方を直す
const END = Date.parse('2027-01-12T00:00:00+09:00'), OVER = (process.env.VDB_NOW ? Date.parse(process.env.VDB_NOW) : Date.now()) >= END;
const Z = ['アルザダール海底遺跡群', 'ボヤーダ樹', 'ル・オンの庭'];
// [部位, 素材を落とす巨大モンスターのエリア（Z の番号）, 装備]
const SETS = [
  ['両脚', [0], 'カスタムズボン、カスタムパンツ、マグナＭショウス、マグナＦショウス、ワンダーブラッカエ、サベジロインクロス、エルダーブラケット'],
  ['両足', [1], 'カスタムＭブーツ、カスタムＦブーツ、マグナＭレデルセン、マグナＦレデルセン、ワンダークロンプ、サベジゲートル、エルダーサンダル'],
  ['両手', [2], 'カスタムＭグローブ、カスタムＦグローブ、マグナガントレット、マグナグローブ、ワンダーミトン、サベジガントレット、エルダーブレーサー'],
  ['胴', [0, 1, 2], 'カスタムチュニック、カスタムベスト、マグナジャーキン、マグナボディス、ワンダーカフタン、サベジセパレーツ、エルダーサーコート'],
  ['武器', [0, 1, 2], 'マクアフティル-1、ジャダグナ-1'],
].map(([p, z, s]) => [p, z, s.split('、')]);
const OF = new Map(SETS.flatMap(([p, z, l]) => l.map(n => [n, [p, z]])));
const mat = z => (z.length > 1 ? `${Z.join('・')}の3か所の巨大モンスターの戦利品を1つずつ` : `${Z[z[0]]}の巨大モンスターの戦利品1つ`);
export const ihenHtml = (ja, BASE) => {
  const o = OF.get(ja); if (!o) return '';
  if (OVER) return `<h2>期間限定イベントで${o[0] === '武器' ? '別の武器に錬成' : '強化'}できました（終了）</h2><p>「ヴァナ・ディールの異変を再調査せよ」（${TERM}）の間だけ、${mat(o[1])}とこの装備を、錬成窯（Synergy Furnace）で錬成できました。今は行われていません。</p><p class="same"><a href="${BASE}contents.html#ihen">イベントの内容と、対象だった装備の一覧</a></p>`;
  return `<h2>期間限定イベントで${o[0] === '武器' ? '別の武器に錬成' : '強化'}できます</h2><p>「ヴァナ・ディールの異変を再調査せよ」（${TERM}）の間、${mat(o[1])}とこの装備を、錬成窯（Synergy Furnace）で錬成すると、${o[0] === '武器' ? '“Gulool Ja Ja”が持つ武器を模した装備品になります' : '性能が大きく上がります'}。</p><p class="same"><a href="${BASE}contents.html#ihen">イベントの出るエリアと、対象の装備の一覧</a></p>`;
};
export function ihenSection({ items, SITE, DATA, esc, BASE, hasPage }) {
  const byJa = new Map(); for (const [id, x] of items) if (OF.has(x.ja) && !byJa.has(x.ja)) byJa.set(x.ja, id);
  const miss = [...OF.keys()].filter(n => !byJa.has(n)); if (miss.length) console.log('  イベントの装備で名前が合わない物：' + miss.join('、'));
  const zid = new Map(); for (const [id, x] of readLua(path.join(DATA, 'zones.lua'))) if (!zid.has(x.ja)) zid.set(x.ja, id);
  const a = (u, t) => (fs.existsSync(path.join(SITE, u)) ? `<a style="white-space:nowrap" href="${BASE}${u}">${esc(t)}</a>` : esc(t));
  const z = i => a(`maps/${zid.get(Z[i])}.html`, Z[i]);
  const row = (l, b) => `<div class="r"><div class="c-n">${l}</div><div class="c-fx">${b}</div></div>`;
  return `<h2 id="ihen" data-a="異変・種族装備・種族装束・高級装束・エコーズ オブ ヴァナ・ディール・FF14コラボ">ヴァナ・ディールの異変を再調査せよ</h2><p>FF14とのコラボを記念した期間限定イベントの再演です。期間は${TERM}${OVER ? 'で、もう終わりました。下は、その時の内容です' : ''}。3つのエリアに出る巨大なモンスターを倒すと宝箱が出て、その素材を<a href="${BASE}synergy.html#place">錬成窯（Synergy Furnace）</a>で装備と合わせると、種族ごとの装備の性能が大きく上がります。「マクアフティル-1」「ジャダグナ-1」と合わせると、“Gulool Ja Ja”が持つ武器を模した装備品になります。</p>
<ul><li>巨大なモンスターは、その場にいる人が誰でも攻撃できます。倒されてから約45分で、また出ます。</li><li>宝箱（Treasure Chest）は10分間残り、誰でも開けられます。ほかの人が開けた後でも、自分の分は開けられます。</li><li>素材はEx・Rareです（同じ物は1つしか持てません）。</li></ul>
<div class="tbl simple2"><div class="r h"><div class="c-n">項目</div><div class="c-fx">素材が出るエリアと、対象の装備（どれか1つと合わせる）</div></div>${row('出るエリア', [0, 1, 2].map(z).join('　'))}${SETS.map(([p, zs, l]) => row(p, `<small>素材：${zs.length > 1 ? '3つのエリアの物を1つずつ' : esc(Z[zs[0]])}</small><br>${l.map(n => (byJa.has(n) && hasPage(byJa.get(n)) ? `<a style="white-space:nowrap" href="${BASE}item/${byJa.get(n)}.html">${esc(n)}</a>` : esc(n))).join('　')}`)).join('')}</div>
<p class="same"><a href="${IHEN_URL}" target="_blank" rel="noopener">公式の告知（2026年12月16日）</a></p>`;
}
