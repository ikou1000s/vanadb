// 地図を売る人の場所と値段 → ki/maps.html（だいじなもの：地図）に足す（2026-12-25・Addness fc1958b6）
// 元：src/mapshop.json（tools/mapshop/make.mjs）。値段は公式の 2026.4.6 バージョンアップ情報の表、場所は用語辞典「魔法の地図販売NPC」
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
const NPC = [['南サンドリア', 'G-10', 'Violitte'], ['北サンドリア', 'I-8', 'Elesca'], ['バストゥーク商業区', 'H-9', 'Karine'], ['バストゥーク港', 'J-7', 'Rex'], ['ウィンダス港', 'G-9', 'Mhoji Roccoruh'], ['ウィンダス森の区', 'H-11', 'Pehki Machumaht'], ['セルビナ', 'I-7', 'Lombaria'], ['マウラ', 'H-9', 'Ludwig'], ['ジュノ上層', 'H-6', 'Rusese'], ['ジュノ下層', 'H-7', 'Promurouve'], ['ラバオ', 'K-7', 'Ashu Bolkhomo'], ['アトルガン白門', 'I-10', 'Riyadahf']];
const PAST = [['南サンドリア〔Ｓ〕', 'G-10', 'Cyranda'], ['バストゥーク商業区〔Ｓ〕', 'H-9', 'Faltavie'], ['ウィンダス水の区〔Ｓ〕', '北 H-8', 'Jalah Mistani']];
export function mapShop({ ROOT, DATA, esc, BASE, keyItems }) {
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'mapshop.json'), 'utf8')), zs = new Map();
  for (const [id, z] of readLua(path.join(DATA, 'zones.lua'))) if (z.ja && !zs.has(z.ja)) zs.set(z.ja, id);
  const zone = n => { if (!zs.has(n)) { console.log('地図を売る人：無いエリア', n); return esc(n); } return `<a href="${BASE}maps/${zs.get(n)}.html">${esc(n)}</a>`; };
  const chips = l => `<ul class="chips">${l.map(([z, g, n]) => `<li>${zone(z)} <small>${g}・${n}</small></li>`).join('')}</ul>`;
  const yen = p => `${p.toLocaleString()}ギル`;
  // 一覧の1行：売っている地図は「買う」を足し、入手の欄に残っていた古い「お店：」は消す
  const row = (id, h) => { const d = D[id]; if (!d || !'SDBE'.includes(d[0])) return h;
    const buy = d[0] === 'S' ? `地図を売る人・${yen(d[1])}${d[1] === 7500 ? '（過去の世界の地図屋なら750ギル）' : ''}` : d[0] === 'D' ? `ダボイ・ベドー・オズトロヤ城の入口のゴブリン・${yen(d[1])}` : d[0] === 'B' ? `東アドゥリン（F-9）の Sifa Alani・${d[1] ? `${d[1].toLocaleString()}ベヤルド` : '無料'}` : `そのエリアの交換の人・エスカシルト${d[1]}`;
    let k = h.replace(/(?:、または|・)?お店(?:：[\d,]+ギル)?/g, '').replace(/(?:関連：)?交換：ベヤルド [\d,]+|関連：ベヤルド|siltで交換/g, ''); k = k.replace(/<small class="acq1"><b>入手<\/b>\s*(?:関連：)?\s*<\/small>/, '');
    return `<small class="acq1"><b>買う</b>${buy}</small>` + k; };
  const group = new Map(); for (const [id, d] of Object.entries(D)) if (d[0] === 'S') (group.get(d[1]) || group.set(d[1], []).get(d[1])).push(esc(keyItems.get(+id).ja.replace(/地図$/, '')));
  const n = Object.values(D).filter(d => d[0] === 'S').length;
  const top = `<h2 id="shop" data-a="地図屋・地図を売る人・地図の買い方・地図の値段・地図販売NPC・魔法の地図・マップを買う">地図を売る人の場所</h2>
<p>${n}枚の地図は、下の12人の誰からでも同じ値段で買えます。2026年4月6日のバージョンアップで、ほとんどの地図が大きく値下がりしました（3,000ギルだった物が600〜750ギル）。宝箱やクエストで手に入れる地図も、今はほとんど店で買えます。</p>
${chips(NPC)}
<p>過去の世界の3枚（ブンカール浦・グロウベルグ・カルゴナルゴ城砦）は、過去の地図屋で買うと10分の1の値段です。</p>
${chips(PAST)}
<h2 id="price" data-a="地図の値段の一覧・地図の料金">値段ごとの一覧</h2>
<div class="tbl simple2"><div class="r h"><div class="c-n">値段</div><div class="c-fx">地図</div></div>${[...group].sort((a, b) => a[0] - b[0]).map(([p, l]) => `<div class="r"><div class="c-n"><b>${yen(p)}</b></div><div class="c-fx">${l.join('・')}</div></div>`).join('')}</div>
<h2 id="list">地図の一覧</h2>`;
  const note = '<p class="note">店の地図の値段は、公式の「2026.4.6 バージョンアップ情報」の表です（200ギルの4枚と、デュナミス・アドゥリン・エスカの地図、売る人の場所は「FF11用語辞典」が元です）。</p>';
  return { row, top, note };
}
