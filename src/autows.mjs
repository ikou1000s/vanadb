// オートマトンのウェポンスキルの一覧（items/automaton-ws.html・2026-12-25・Addness fc1958b6）
// スキル・距離は data/automaton.json、名前と連携属性は data/monster_abilities.lua、連携の計算は wspages.mjs の pair（ブログの記事164と同じ順）。
// 下の表（マニューバ・回数・TP・修正・追加効果）は手で書いた物：有志の公開データ（LandSandBoat の automaton/*.lua のアドゥリン以後の値）・FF11用語辞典（マジックモーター 14821・カニバルブレード 9942・ストリングシュレッダー 23812）・FFXIclopedia「Automaton Weapon Skills」（2026-12-26。BG-Wiki は照合だけ）。
// マニューバは12技とも2つの資料が一致。回数はストリングシュレッダーだけ違う（3回と2回）。n＝回数、t＝TPで変わる物、v＝TP1000/2000/3000の値、m＝修正、x＝追加効果など
import fs from 'node:fs';
import path from 'node:path';
import { pair } from './wspages.mjs';
import { readLua } from './lua.mjs';
const W = {
  1943: { e: '雷', n: '3', t: '命中', v: ['+0', '+40', '+80'], m: 'STR30%・DEX30%' },
  2067: { e: '風', n: '1', t: 'ダメージ', v: ['6.0倍', '8.5倍', '11.0倍'], m: 'AGI100%', x: '敵の回避が下がる' },
  2301: { e: '光', n: '1', t: 'ダメージ', v: ['1.5倍', '1.75倍', '2.5倍'], m: 'オートマトンの減っているHP', x: 'オートマトンのHPが減っているほど、ダメージが大きい', sc: ['核熱'] },
  1940: { e: '火', n: '1', t: 'ダメージ', v: ['6.0倍', '8.5倍', '11.0倍'], m: 'STR50%' },
  1941: { e: '雷', n: '2', t: '命中', v: ['+0', '+50', '+100'], m: 'STR30%・DEX30%' },
  2065: { e: '闇', n: '1', t: 'ダメージ', v: ['16.0倍', '23.5倍', '31.0倍'], m: 'MND100%', x: '与えたダメージの分、HPを吸収する。敵の防御と回避を無視する' },
  2299: { e: '光', n: '3', t: '', v: ['2.66倍', '2.66倍', '2.66倍'], m: 'VIT60%', x: 'スタン。アンデッドにはダメージが大きい' },
  2743: { e: '雷', n: '3（資料によっては2）', t: 'クリティカルの確率', v: ['+20%', '+40%', '+70%'], m: 'VIT50%' },
  1942: { e: '火', n: '1', t: 'ダメージ', v: ['7.0倍', '10.0倍', '13.0倍'], m: 'DEX60%' },
  2066: { e: '雷', n: '1', t: 'ダメージ', v: ['6.0倍', '8.5倍', '11.0倍'], m: 'DEX60%', x: 'スタン' },
  2300: { e: '闇', n: '1', t: 'ダメージ', v: ['4.0倍', '5.5倍', '7.0倍'], m: 'DEX60%', x: '敵の防御を一部無視する（量は資料によって違う）' },
  2744: { e: '風', n: '4', t: '防御ダウンの長さ', v: ['+0%', '+33%', '+66%'], m: 'DEX50%', x: '敵の防御が下がる' },
};
const LV = { 光: 3, 闇: 3, 核熱: 2, 分解: 2, 湾曲: 2, 重力: 2 };
export function writeAutoWs({ DATA, A, SC_JA, myWs, iname, head, foot, esc, BASE, ORIGIN, write, crumb, SITE_SHORT }) {
  if (!A.frames.size) return 0;
  const d = JSON.parse(fs.readFileSync(path.join(DATA, 'automaton.json'), 'utf8')), mab = readLua(path.join(DATA, 'monster_abilities.lua'));
  const pr = o => (W[o.id] && W[o.id].sc && /^(Magic Mortar)$/.test(o.en)) ? W[o.id].sc : [o.skillchain_a, o.skillchain_b, o.skillchain_c].filter(Boolean).map(x => SC_JA[x]), en = new Map(Object.entries(SC_JA).map(([e, j]) => [j, e]));
  const chip = p => `<span class="sc sc-${esc(en.get(p) || p)}">${esc(p)}</span>`, wl = w => `<a href="${BASE}ws/${w.id}.html">${esc(w.ja)}</a>`;
  // 汎用と魔法戦は同じ技なので、1つにまとめる
  const G = []; for (const [fid, ids] of A.frames) { const k = [...ids].sort().join(), g = G.find(x => x.k === k); if (g) g.f.push(fid); else G.push({ k, f: [fid], ids: [...ids].sort((a, b) => d.skills[a][0] - d.skills[b][0] || a - b) }); }
  const all = [...new Set(G.flatMap(g => g.ids))]; for (const id of all) if (!W[id]) throw new Error('オートマトンの技が増えた：src/autows.mjs の W に足す ' + id);
  // 後に出す技（b）と、できる連携のうち2段階目より上
  const chains = (list, id, first) => { const o = {}; for (const w of list) { const r = first ? pair(pr(w), pr(mab.get(id))) : pair(pr(mab.get(id)), pr(w)); if (LV[r]) (o[r] ??= []).push(w); } return Object.entries(o).sort((a, b) => LV[b[0]] - LV[a[0]]).map(([r, l]) => `<div>${chip(r)} ${l.map(wl).join('・')}</div>`).join('') || '<div>—</div>'; };
  const fn = g => g.f.map(f => `<a href="${BASE}item/${f}.html">${esc(iname(f))}</a>`).join('・'), sk = g => (g.f.includes(8226) ? '射撃' : '格闘');
  write('items/automaton-ws.html', head(`オートマトンのウェポンスキル一覧（${all.length}種）｜どのマニューバで出るか・連携｜からくり士｜${SITE_SHORT}`, `FF11のからくり士のオートマトンが使うウェポンスキル${all.length}種。フレームごとに、どのマニューバで出るか、要るスキル、連携の属性、マスターの格闘WSとつながる連携を表で。`, `${ORIGIN}/items/automaton-ws.html`)
    + `<main class="wide">${crumb(`<a href="${BASE}items/automaton.html">オートマトン</a>`, 'ウェポンスキル')}<h1>オートマトンのウェポンスキル一覧 <span class="cnt">${all.length}種</span></h1><p class="lead">オートマトンは、TPが1000以上たまると自分でウェポンスキルを使います。どれを使うかはフレームで決まり、マニューバの属性で選べます。</p>
<h2 id="how">出す技の選び方</h2><ul class="acq"><li>スキルが届いている技のうち、出したい技と同じ属性のマニューバをかける</li><li>2つ以上の属性がかかっている時は、数の多い方の技になる。数が同じ時は、要るスキルの高い方の技になる</li><li>マニューバがどの技とも合わない時は、使える中でいちばん上の技を使う</li><li>アタッチメントのインヒビターを付けると、マニューバよりも、マスターの技と連携になる技を優先する</li></ul>
${G.map((g, i) => `<h2 id="f${i}">${fn(g)}</h2><div class="tbl simple2"><div class="r h"><div class="c-n">技（マニューバ）</div><div class="c-fx">中身</div></div>${g.ids.map(id => { const w = W[id], m = mab.get(id), lvv = d.skills[id][0]; return `<div class="r"><div class="c-n"><b>${esc(m.ja)}</b>（${w.e}）<small>${esc(m.en)}</small></div><div class="c-fx">${sk(g)}スキル ${lvv ? `${lvv}以上` : '最初から'}　連携 ${pr(m).map(chip).join(' ')}<br>${w.n}回攻撃・修正 ${w.m}<br>${w.t ? `TPで${w.t}が変わる：${w.v.join('／')}（1000／2000／3000）` : `ダメージ ${w.v[0]}（TPで変わらない）`}${w.x ? `<br>${w.x}` : ''}</div></div>`; }).join('')}</div>`).join('')}
<h2 id="sc">マスターの格闘WSとつながる連携</h2><p>光・闇と、核熱・分解・湾曲・重力になる組み合わせだけです。からくり士が使える格闘WSで計算しました（マルカラは、ヴァルガプルニカワを装備した時の技です）。</p>
${G.map(g => `<h3>${fn(g)}</h3><div class="tbl simple2"><div class="r h"><div class="c-n">オートマトンの技</div><div class="c-fx">つながるマスターの技</div></div>${g.ids.map(id => `<div class="r"><div class="c-n">${esc(mab.get(id).ja)}</div><div class="c-fx"><small>マスターが先</small>${chains(myWs, id, true)}<small>オートマトンが先</small>${chains(myWs, id, false)}</div></div>`).join('')}</div>`).join('')}
<p class="note">スキルと連携の属性は、有志が公開しているデータの値です。回数・TP・修正も同じデータと、<a href="https://wiki.ffo.jp/html/14821.html" rel="noopener" target="_blank">FF11用語辞典</a>から。マニューバは外のウィキ（<a href="https://ffxiclopedia.fandom.com/wiki/Automaton_Weapon_Skills" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）から。数値は参考です。</p>
<p class="same"><a href="${BASE}items/automaton-effect.html">アタッチメントの効果の一覧</a><a href="${BASE}items/automaton-element.html">オートマトンの部品を属性で探す</a><a href="${BASE}mb.html">連携とマジックバーストの早見表</a><a href="${BASE}job/pup.html">からくり士</a></p></main>` + foot);
  return all.length;
}
