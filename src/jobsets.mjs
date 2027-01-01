// ジョブ専用装束（AF＝アーティファクト・レリック装束・エンピリアン装束）→ jobsets.html
// 装束の名前は FF11用語辞典の「アーティファクト」「レリック装束」「エンピリアン装束」の記事の一覧（ジョブごとの旧版・IL版の装束名）から取り、
// その名前で始まる、そのジョブ専用の頭・胴・両手・両脚・両足をゲームのデータ（items.lua）から拾った（2026-12-07 クロド・data/jobsets.json）。
// 強化した物（+1〜+4）は英語名「元の名前 +N」で束ね（tools/jobsets/make.mjs）、略し方が違う物は番号の並びで足した（tools/jobsets/fill.mjs）。日本語名は「ＰＭマスク+2」のように略される。
// 「AF」「アーティファクト」「レリック装束」「エンピ装束」で検索して0件だったのを埋める入口のページ。
import fs from 'node:fs';
import path from 'node:path';

const CATS = [
  ['af', 'アーティファクト（AF）', 'ジョブの専用クエストなどで手に入る装束。'],
  ['relic', 'レリック装束（AF2）', 'デュナミスなどで手に入る装束。'],
  ['empyrean', 'エンピリアン装束（AF3）', 'アビセアなどで手に入る装束。'],
];

export function writeJobsets(ctx) {
  const { SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, hasPage, JOB_LIST } = ctx;
  const f = path.join(DATA, 'jobsets.json');
  if (!fs.existsSync(f)) return { urls: [], count: 0, ids: new Map() };
  const D = JSON.parse(fs.readFileSync(f, 'utf8'));
  const ids = new Map(); // 装備の番号 → [節, 名前]（装備のページから戻るリンク用）
  const a = (id, t, cls = '') => (hasPage(id) ? `<a${cls} href="${BASE}item/${id}.html">${esc(t)}</a>` : `<span${cls}>${esc(t)}</span>`);
  const set = (name, pcs, k) => {
    if (!pcs.length) return '<span class="k">（なし）</span>';
    return `<b>${esc(name)}</b><br>${pcs.map(([n, v]) => {
      v.forEach(([, id]) => ids.set(id, k));
      const [, id0, lv0] = v[0];
      const more = v.slice(1).map(([lab, id]) => a(id, lab)).join('　');
      return `<span style="white-space:nowrap">${a(id0, n)}${more ? ` <span style="font-size:14px">${more}</span>` : ''}</span>`;
    }).join('　')}`;
  };
  let count = 0;
  const secs = CATS.map(([k, title, note]) => {
    const rows = (D[k] || []).map(([, old, po, il, pi], i) => {
      count += po.length + pi.length;
      const job = JOB_LIST[i] ? JOB_LIST[i].ja : '';
      return `<div class="r"><div class="c-n"><b>${esc(job)}</b></div><div class="c-fx">${po.length ? set(old, po, k) + '<br>' : ''}${set(il, pi, k)}</div></div>`;
    }).join('');
    return `<h2 id="${k}">${esc(title)}</h2><p>${esc(note)}上が昔からの版、下がアイテムレベル（IL109・119）の版で、小さい「+1」〜「+4」は強化した物です。</p>
<div class="tbl simple2"><div class="r h"><div class="c-n">ジョブ</div><div class="c-fx">装束（頭・胴・両手・両脚・両足）</div></div>${rows}</div>`;
  });
  const rel = 'jobsets.html';
  const html = head(`AF・レリック・エンピリアン装束の一覧（ジョブ専用装束）｜${SITE_SHORT}`, 'FF11のジョブ専用装束（アーティファクト＝AF・レリック装束・エンピリアン装束）をジョブごとに。昔からの版とIL119の版、強化した+1〜+4の性能のページへ。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › AF・レリック・エンピリアン装束</p><h1>AF・レリック・エンピリアン装束 <span class="cnt">${count}品</span></h1>
<p class="lead">ジョブ専用の装束（アーティファクト＝AF、レリック装束、エンピリアン装束）をジョブごとに並べました。名前を押すと性能のページが開きます。入手や強化の手順は、ここには載せていません。AFの「+2」「+3」に要る物は<a href="${BASE}omen.html#af">オーメンのページ</a>、レリック装束の「+2」「+3」に要る物は<a href="${BASE}relic-reforge.html">レリック装束の打ち直しのページ</a>、AFとレリック装束の「+4」は<a href="${BASE}limbus.html#plus4">リンバスのページ</a>にあります。</p>
<p class="same">${CATS.map(([k, t]) => `<a href="#${k}">${esc(t)}</a>`).join('')}</p>
${secs.join('\n')}
<h2>関連</h2><p class="same"><a href="${BASE}rema.html">レリック・ミシック・エンピリアンなどの武器</a><a href="${BASE}odyssey.html">オデシーの装備</a></p>
<p class="note">装束の名前は「FF11用語辞典」の各装束の記事の一覧を参考に、その名前で始まるジョブ専用の防具をゲームのデータから拾っています。強化した物（+1〜+4）は、英語名と、部位・ジョブ・段階が同じかどうかで束ねています。</p>
</main>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count, ids };
}
