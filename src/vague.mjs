// 装備のページ：ゲーム内の説明に数字の無い効果（「二刀流効果アップ」など）の値（2026-12-25・Addness fc1958b6）
// 元：src/vague_fx.json（tools/vague/make.mjs。元データ・外のウィキ・FF11用語辞典のうち2つ以上が同じ数字の物だけ。12/26に手で足した54品も、公開データ・FFXIclopedia・用語辞典のどれかが元。BG-Wiki は照合だけ）
import fs from "node:fs"; import path from "node:path";
const D = JSON.parse(fs.readFileSync(new URL('./vague_fx.json', import.meta.url), 'utf8'));
export const vagueHtml = (id, esc, BASE) => { const o = D[id]; if (!o) return ''; const t = k => (k === 'ストンスキン効果アップ' ? '吸収する量 +' : k === 'マーシャルアーツ効果アップ' ? '+' : '+'); return `<h2 id="vague">数字の書いていない効果の値</h2><ul class="acq">${Object.entries(o).map(([k, v]) => `<li>${esc(k)}：<b>${t(k)}${esc(v)}</b></li>`).join('')}</ul><p class="note">ゲーム内の説明には数字が出ません。有志が公開しているデータ・外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0、<a href="https://www.bg-wiki.com/" rel="noopener" target="_blank">BG-Wiki</a>）・FF11用語辞典を見比べ、2つ以上で同じ値だった物だけを載せています。数値は参考です。<a href="${BASE}vague.html">数字の書いていない効果の値の一覧</a></p>`; };
// 効果ごとの一覧（vague.html）：説明に数字の無い効果を持つ装備を、値の大きい順に。値を確かめていない物も名前は出す
const KS = ['ファストキャスト効果アップ', '二刀流効果アップ', 'スナップショット効果アップ', 'クリティカルヒットダメージアップ', '魔法クリティカルヒットダメージアップ', 'クリティカル発動率アップ', 'ウェポンスキルのダメージアップ', '連携ボーナス効果アップ', '残心効果アップ', '蹴撃攻撃力アップ', 'マーシャルアーツ効果アップ', 'ラピッドショット発動率アップ', 'コンサーブMP効果アップ', '契約の履行ダメージアップ', '歌の効果時間延長', 'ジグ効果時間アップ', 'サンバ効果時間アップ', 'ストンスキン効果アップ', 'カーズナ効果アップ', 'ドレインとアスピルの効果アップ', '移動速度アップ', 'マジックバーストダメージボーナス'];
export function writeVague({ items, desc, equipById, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT }) {
  const by = new Map(KS.map(k => [k, []])), num = s => (s ? parseFloat(s) : -1);
  for (const id of equipById.keys()) { const it = items.get(id); if (!it) continue; for (const t of new Set(((desc.get(id) || {}).ja || '').split(/[\n　 ]+/))) { const k = t.replace(/^(歌の効果時間延長)[IV]+$/, '$1'); if (by.has(k)) by.get(k).push([id, (D[id] || {})[t] || '', it.level || 0, it.item_level || 0, it.ja]); } }
  // 同じ名前・同じ値の品（段階違いの武器など）は1つにまとめる
  const secs = KS.map((k, i) => { const seen = new Set(), l = by.get(k).sort((a, b) => num(b[1]) - num(a[1]) || b[3] - a[3] || b[2] - a[2] || a[0] - b[0]).filter(x => { const t = x[4] + x[1]; if (seen.has(t)) return false; seen.add(t); return true; }); return [k, 'v' + i, l.filter(x => x[1]), l.filter(x => !x[1])]; }).filter(s => s[2].length);
  const n = secs.reduce((a, s) => a + s[2].length, 0); if (!n) return { urls: [], count: 0 };
  const a = x => `<a href="${BASE}item/${x[0]}.html">${esc(x[4])}</a>`, rel = 'vague.html';

  fs.writeFileSync(path.join(SITE, rel), head(`数字の書いていない効果の値（${n}品）｜二刀流・ファストキャスト・スナップショット効果アップ｜${SITE_SHORT}`, `FF11の装備で「二刀流効果アップ」「ファストキャスト効果アップ」のように、ゲーム内の説明に数字が出ない効果の値を${secs.length}種類・${n}品まとめた一覧。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 数字の書いていない効果の値</p><h1>数字の書いていない効果の値 <span class="cnt">${n}品</span></h1><p class="lead">「二刀流効果アップ」のように、ゲーム内の説明に数字が出ない効果があります。いくつ上がるのかを、効果ごとに大きい順でまとめました。</p>
<nav class="catnav"><div><span class="lbl">効果</span>${secs.map(([k, i, l]) => `<a href="#${i}">${esc(k)}<span>${l.length}</span></a>`).join('')}</div></nav>
${secs.map(([k, i, l, u]) => `<h2 id="${i}">${esc(k)} <span class="cnt">${l.length}品</span></h2><div class="tbl simple2"><div class="r h"><div class="c-n">装備</div><div class="c-fx">上がる値</div></div>${l.map(x => `<div class="r"><div class="c-n">${a(x)}<small>Lv${x[2]}${x[3] ? `・IL${x[3]}` : ''}</small></div><div class="c-fx"><b>+${esc(x[1])}</b></div></div>`).join('')}</div>${u.length ? `<details><summary>値をまだ確かめていない装備 ${u.length}品</summary><p class="same">${u.map(a).join('')}</p></details>` : ''}`).join('')}
<p class="note">値の元は、有志が公開しているデータ・外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）・<a href="https://wiki.ffo.jp/" rel="noopener" target="_blank">FF11用語辞典</a>です。2つ以上の資料で同じ値だった物だけに値を付けています（<a href="https://www.bg-wiki.com/" rel="noopener" target="_blank">BG-Wiki</a> は照合にだけ使用）。数値は参考です。説明に数字が出ている装備は<a href="${BASE}search.html">性能で探す</a>へ。</p></main>` + foot);
  return { urls: [`${ORIGIN}/${rel}`], count: n };
}
// 性能ごとの一覧（stat/◯◯.html）から：説明に数字の無い装備は、その一覧に入っていない
const SL = { 'fast-cast': 'ファストキャスト効果アップ', 'dual-wield': '二刀流効果アップ', snapshot: 'スナップショット効果アップ', 'critical-damage': 'クリティカルヒットダメージアップ', critical: 'クリティカル発動率アップ', 'ws-damage': 'ウェポンスキルのダメージアップ', skillchain: '連携ボーナス効果アップ', zanshin: '残心効果アップ', 'kick-attacks': '蹴撃攻撃力アップ', 'rapid-shot': 'ラピッドショット発動率アップ', 'magic-burst': 'マジックバーストダメージボーナス' };
export const vagueStat = (slug, BASE) => (SL[slug] ? `<p>説明に「${SL[slug]}」とだけ書いてあり、数字の無い装備は、この一覧に入っていません。値は<a href="${BASE}vague.html#v${KS.indexOf(SL[slug])}">数字の書いていない効果の値</a>へ。</p>` : '');
// 装備一式の合計（set.html）へ：説明に数字の無い効果の値を、性能の名前にして渡す（条件付きの品は無い。2026-12-26 に173件を確かめた）
const SUM = { 'ファストキャスト効果アップ': 'ファストキャスト%', '二刀流効果アップ': '二刀流', 'スナップショット効果アップ': 'スナップショット', 'ラピッドショット発動率アップ': 'ラピッドショット', 'クリティカルヒットダメージアップ': 'クリティカルヒットダメージ%', 'クリティカル発動率アップ': 'クリティカルヒット%', 'ウェポンスキルのダメージアップ': 'ウェポンスキルのダメージ%', '連携ボーナス効果アップ': '連携ボーナス', 'マジックバーストダメージボーナス': 'マジックバーストダメージ', '移動速度アップ': '移動速度%', '残心効果アップ': '残心', '蹴撃攻撃力アップ': '蹴撃攻撃力', 'マーシャルアーツ効果アップ': 'マーシャルアーツ', 'カーズナ効果アップ': 'カーズナ' };
export const vagueSum = () => { const o = {}; for (const [id, l] of Object.entries(D)) for (const [k, v] of Object.entries(l)) if (SUM[k]) (o[id] ??= []).push([SUM[k], parseFloat(v)]); return o; };
