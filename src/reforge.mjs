// AF（アーティファクト）の「+2」「+3」への打ち直し：要る物の表。品のページの「入手方法」と「使い道」、omen.html で使う（2026-12-26・Addness fc1958b6）
// 元：ジョブカードの枚数＝公式フォーラムの 2025.5.12 バージョンアップ情報（62736）。素材と手に入る所＝公式「アーティファクトの入手と強化素材一覧」（63220）。
//     どのジョブがどの素材・小札か＝用語辞典 35837・35841 と FFXIclopedia（src/obtain.json）の各装備のページ。突き合わせは node tools/omen/check.mjs
//     エスカビーズの数：+2 は用語辞典と FFXIclopedia、+3 は用語辞典だけ
// 外のウィキの枚数は2025年5月より前のままの物が多いので、AFの+2・+3はウィキの欄を出さず、ここの表を出す。レリックの+2・+3は、ウィキの欄の個数だけを公式の数に直す（relicFix）
export const SLOT = ['頭', '胴', '両手', '両脚', '両足'];
export const C2 = [4, 5, 3, 4, 3], C3 = [12, 15, 9, 12, 9];
export const NMMAT = [['皇帝アースロの甲殻', 'Emperor Arthro'], ['ジョイアスの苔', 'Joyous Green'], ['インピラトアの翅', 'Valkurm Imperator'], ['ウォーブレイドの皮', 'Warblade Beak'], ['アビスの羽根', 'Abyssdiver']];
export const MAT3 = [[['シアンオーブ', 2], ['コーマクロス', 1], ['フォルピの合成皮', 1]], [['シアンオーブ', 3], ['ヒノキ材', 1], ['ニオブインゴット', 1]], [['シアンオーブ', 1], ['ヒノキ原木', 1], ['フォルピのなめし革', 3]], [['シアンオーブ', 2], ['ヒノキ材', 1], ['ルテニムインゴット', 1]], [['シアンオーブ', 1], ['コーマ糸', 1], ['ブルーサーメット', 3]]];
// ジョブの略称 → [カード, +2の素材, +3の小札]
export const JOB = Object.fromEntries(`戦 大戦士 フォルピの合成皮 金|モ 大格闘家 ヒノキ原木 金|白 大白魔道士 コーマ糸 桂|黒 大黒魔道士 青の葉 桂|赤 大赤魔道士 シアンスキン 桂|シ 大盗賊 ヒノキ原木 銀|ナ 大騎士 ルテニム鉱 金|暗 大暗黒騎士 ニオブ鉱 金|獣 大獣使い フォルピの合成皮 歩|詩 大吟遊詩人 コーマ糸 香|狩 大狩人 フォルピの合成皮 香|侍 大武士 ニオブ鉱 金|忍 大忍者 ニオブ鉱 銀|竜 大竜騎士 ルテニム鉱 歩|召 大召喚士 シアンスキン 歩|青 大青魔道士 コーマ糸 桂|コ 大海賊 青の葉 香|か 大絡繰士 青の葉 歩|踊 大舞踏家 ヒノキ原木 銀|学 大学者 シアンスキン 桂|風 大風水士 コーマ糸 香|剣 大魔導剣士 ニオブ鉱 銀`.split('|').map(l => { const [j, c, m, k] = l.split(' '); return [j, [c + 'のカード', m, { 金: '金将', 銀: '銀将', 桂: '桂馬', 香: '香車', 歩: '歩兵' }[k] + 'の小札']]; }));
const slotOf = it => [16, 32, 64, 128, 256].findIndex(b => Number(it.slots) & b);
// 番号の並び：部位ごとに67個（AF23＝22ジョブ＋踊り子の男女、レリック22、エンピリアン22）。+2は23040から、+3は23375から。AFの+1は部位ごとに START1 から同じ順
// data/jobsets.json は名前の略し方が違う13件が抜けているので使わない。ジョブと部位は、ゲームのデータの「装備できるジョブ」「部位」から読む
const START1 = [27684, 27828, 27964, 28111, 28244];
let _m = null;
export function pieces(items) { // 装備の番号 → { kind, job, slot, st, base }。job は jobs の印（1<<ジョブの番号）
  if (_m) return _m; _m = new Map();
  for (const [st, from] of [[2, 23040], [3, 23375]]) for (let s = 0; s < 5; s++) for (let k = 0; k < 45; k++) {
    const i = from + 67 * s + k, it = items.get(i), jobs = it ? Number(it.jobs) : 0; if (!it || slotOf(it) !== s || !jobs || jobs & (jobs - 1)) throw new Error('打ち直し：番号の並びが変わった ' + i);
    const kind = k < 23 ? 'af' : 'relic', base = kind === 'af' ? (st === 3 ? i - 335 : START1[s] + k) : 0; if (base && Number((items.get(base) || {}).jobs) !== jobs) throw new Error('打ち直し：元の装備が合わない ' + i);
    _m.set(i, { kind, job: Math.log2(jobs), slot: s, st, base });
  }
  return _m;
}
// 外のウィキの欄（obtain.mjs）から呼ぶ：AFの+2・+3の打ち直しの節は出さない。レリックは個数を直す
export const isAfSec = (p, hd, ls) => !!p && p.kind === 'af' && /Coelestrox|Reforged Artifact Armor \+[23]/i.test(hd + ls.join(' '));
// 公式の表：+2 は部位の素材（ギャブラスの角など）3→1、+3 は破片・闇の防具・部位の素材が各3→各2。欠片（◯◯shard）の数は +2 では変わっていない
export const relicFix = (p, ls) => (!p || p.kind !== 'relic' ? ls : ls.map(l => (p.st === 3 ? l.replace(/(\]\]\s*x ?)3\b/g, '$12') : /shard: /i.test(l) ? l : l.replace(/(\]\]\s*x ?)3\b/g, '$11'))));
const COEL = '醴泉島（Ethereal Ingress #10 の先）の Coelestrox に、';
export function reforge({ items, esc, BASE, JOB_LIST }) {
  const by = new Map(); for (const [i, x] of items) if (x.ja && !['Weapon', 'Armor'].includes(x.category) && !by.has(x.ja)) by.set(x.ja, i);
  const id = n => { const i = by.get(n); if (!i) throw new Error('打ち直し：品が無い ' + n); return i; }, il = n => `<a href="${BASE}item/${id(n)}.html">${esc(n)}</a>`, q = (n, c) => `${il(n)}${c > 1 ? ` ${c}個` : ''}`;
  const K = Object.keys(JOB), jk = i => { const j = JOB_LIST.find(x => x.id === i), k = j && K.find(s => s === j.jas); if (!k) throw new Error('打ち直し：ジョブ ' + i); return k; };
  const P = pieces(items), full = k => esc((JOB_LIST.find(x => x.jas === k) || {}).ja || k), gl = i => `<a href="${BASE}item/${i}.html">${esc(items.get(i).ja)}</a>`;
  const more = `<p class="note">枚数は2025年5月のバージョンアップの後の数です。<a href="${BASE}omen.html#af">ほかの部位・ジョブの一覧</a></p>`;
  const acq = i => { const p = P.get(i); if (!p || p.kind !== 'af') return ''; const [c, m, k] = JOB[jk(p.job)], b = p.base ? `<li>${gl(p.base)}</li>` : '';
    if (p.st === 2) return `<h3 id="reforge">打ち直しで手に入る</h3><p>${COEL}次の物を渡します。オーメンに1回入ると受けてもらえます。</p><ul class="acq">${b}<li>${il(c)} ${C2[p.slot]}枚</li><li>${il(m)}</li><li>${il(NMMAT[p.slot][0])}</li></ul><p>手数料はエスカビーズで、ヴァナ・ディールの次の日に受け取るなら10、すぐなら500です。</p>${more}`;
    return `<h3 id="reforge">打ち直しで手に入る</h3><p>${COEL}2回に分けて渡します。オーメンの中ボスを倒すなどすると受けてもらえます。装備は、2回目が終わるまで戻りません。</p><ul class="acq">${b}<li>1回目：${il(c)} ${C3[p.slot]}枚・${il(k)} 1枚</li><li>2回目：${MAT3[p.slot].map(([n, x]) => q(n, x)).join('・')}</li></ul>${more}`; };
  const use = new Map(), add = (n, h) => { const i = id(n); use.set(i, (use.get(i) || '') + h); }, jobs = f => Object.entries(JOB).filter(([, v]) => f(v)).map(([k]) => full(k)).join('・');
  for (const [k, [c]] of Object.entries(JOB)) add(c, `<p>${full(k)}のAF「+1」を「+2」に、「+2」を「+3」に打ち直す時に渡します。</p><div class="tw"><table class="grid"><tr><th>部位</th>${SLOT.map(s => `<th>${s}</th>`).join('')}<th>5部位の合計</th></tr><tr><th>+2にする</th>${C2.map(n => `<td>${n}枚</td>`).join('')}<td>19枚</td></tr><tr><th>+3にする</th>${C3.map(n => `<td>${n}枚</td>`).join('')}<td>57枚</td></tr></table></div><p>同じカード5枚を、ほかのジョブのカード1枚と替えてもらえます（Coelestrox）。</p>`);
  for (const k of ['金将', '銀将', '桂馬', '香車', '歩兵']) add(k + 'の小札', `<p>${jobs(v => v[2] === k + 'の小札')}のAF「+2」を「+3」に打ち直す時に、1部位につき1枚渡します。</p>`);
  NMMAT.forEach(([n], s) => add(n, `<p>AFの${SLOT[s]}を「+1」から「+2」に打ち直す時に、1個渡します。どのジョブも同じです。</p>`));
  for (const n of new Set(Object.values(JOB).map(v => v[1]))) add(n, `<p>${jobs(v => v[1] === n)}のAF「+1」を「+2」に打ち直す時に、1部位につき1個渡します。</p>`);
  const m3 = new Map(); MAT3.forEach((l, s) => l.forEach(([n, c]) => { if (!m3.has(n)) m3.set(n, []); m3.get(n).push(`${SLOT[s]} ${c}個`); }));
  for (const [n, l] of m3) add(n, `<p>AFの「+2」を「+3」に打ち直す時（2回目）に渡します。どのジョブも同じです：${l.join('・')}</p>`);
  const useHtml = i => (use.has(i) ? `<h2 id="afuse">使い道（AFの打ち直し）</h2>${use.get(i)}<p class="note">渡す相手は、醴泉島の Coelestrox です。<a href="${BASE}omen.html#af">要る物の一覧</a></p>` : '');
  const what = i => { const p = P.get(i); return p && p.kind === 'af' ? `AF+${p.st}への打ち直し` : ''; };
  return { acq, useHtml, what, il, q, full, id, P, jk, size: use.size, n: [...P.values()].filter(p => p.kind === 'af').length };
}
