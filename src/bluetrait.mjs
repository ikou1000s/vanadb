// 青魔法の特性の早見（magic/blue.html の節 #trait・2026-12-30）。元：FF11用語辞典「追加特性」（2987）の、魔法ごとの点とセットポイント（src/blue_trait.json＝[特性, 段階ごとの効果, [[魔法, BP, 点]]]）
// 特性の種類とBPは、ゲームのデータを元にした data/lsb.json の値・用語辞典「青魔法」（1726）と151件すべて一致（2026-12-30）。組み立てる時も lsb.json と照らし、合わない魔法は出さない
import fs from 'node:fs';
export function blueTraitHtml({ spells, blueOf, blueTrait, BASE, esc }) {
  const T = JSON.parse(fs.readFileSync(new URL('./blue_trait.json', import.meta.url), 'utf8')), by = new Map(spells.map(s => [s.ja, s])), bad = [];
  const rows = T.map(([n, fx, ms]) => {
    const ok = ms.filter(([m, bp]) => { const s = by.get(m), b = s && blueOf(s); const y = b && b.sp === bp && blueTrait(b) === n; if (!y) bad.push(n + '/' + m); return y; });
    if (!ok.length) return '';
    const max = Math.min(fx.length, Math.floor(ok.reduce((a, x) => a + x[2], 0) / 8)), pts = [...new Set(ok.map(x => x[2]))].sort((a, b) => b - a);
    const st = fx.slice(0, max).map((x, i) => `${(i + 1) * 8}点${x ? `：${esc(x)}` : ''}`).join('　');
    return `<div class="r"><div class="c-n"><b>${esc(n)}</b></div><div class="c-fx">${st}${pts.map(p => `<div><small>${p}点の魔法</small> ${ok.filter(x => x[2] === p).map(([m, bp]) => `<a href="${BASE}spell/${by.get(m).id}.html">${esc(m)}</a>（${bp}）`).join('・')}</div>`).join('')}</div></div>`;
  }).filter(Boolean);
  if (bad.length) console.log('青魔法の特性：データと合わないので出していない魔法', bad.join('、'));
  return `<h2 id="trait" data-a="青魔法の特性・青魔法特性・青魔法特性組み合わせ・青魔法ジョブ特性・青魔特性・青魔道士の特性・追加特性・青魔法の組み合わせ・青魔法組み合わせ・青魔法セット・青魔法二刀流・青魔法トリプルアタック・青魔法ダブルアタック・青魔法ストアTP・青魔法ファストキャスト・青魔法オートリフレシュ・青魔法連携ボーナス">青魔法の特性と、付ける組み合わせ</h2>
<p>青魔法には、特性ごとの点が付いています。同じ特性の点を合わせて8点になるようにセットすると、その特性が付きます。段階のある特性は、16点・24点・32点で1段階ずつ強くなります。</p>
<ul>
<li>魔法の後ろのかっこの数字は、セットに使うポイント（BP）です。</li>
<li>例：ストアTPは、ファンタッド（1）とサドンランジ（4）で8点になり、BP5で付きます。</li>
<li>例：二刀流を4段階目（32点）まで上げるには、下の7つ全部が要り、BPは26です。</li>
<li>ジョブポイントのギフト「ジョブ特性効果アップ」（100と1,200）で、付いている特性が1段階ずつ、合わせて2段階上がります。セットだけの上限も超えられます。オートリフレシュ、ダブルアタック（トリプルアタックも）、ギルスティールには効きません。</li>
</ul>
<div class="tbl simple2"><div class="r h"><div class="c-n">特性</div><div class="c-fx">合計の点と効果　／　魔法（BP）</div></div>${rows.join('')}</div>
<p>二刀流が何段階あればよいかは、<a href="${BASE}caps.html#dw">二刀流の必要値</a>で見られます。</p>
<p class="note">点と効果の量は「FF11用語辞典」（追加特性・ジョブ特性効果アップ）が元です。特性の種類とBPは、ゲームのデータを元にした表とも合っています。ゲームの中では確かめていません。</p>`;
}
