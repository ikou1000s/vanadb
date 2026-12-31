// 魔法1つずつのページに足す節（2026-12-25・Addness fc1958b6）
//  ・効果＝ゲーム内の巻物・楽譜・兵法書・風水盤の説明の「効果:」の行（data/item_descriptions.lua）。推測で書かない。元の無い魔法は出さない
//  ・基本の効果時間＝2つの資料が同じ秒数の物だけ（src/spell_dur.json・tools/spelldur/make.mjs）
//  ・召喚獣を呼ぶ魔法には、その召喚獣の契約の履行の表
import fs from 'node:fs'; import path from 'node:path';
import { fitTables } from './fittable.mjs'; import { HASTE, hPct } from './haste.mjs';
const TOOL = /[。\s]*要[:：]\s*忍び道具「([^」]+)」。?/;
export function spellMore({ ROOT, desc, items, esc, BASE, spells, abils, avatarOf, lvOf, SC_JA, hasPage }) {
  const f = path.join(ROOT, 'src', 'spell_dur.json'), DUR = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}, ABFX = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'abfx.json'), 'utf8'));
  const by = new Map(), tools = new Map();
  for (const [id, d] of desc) { const t = String(d.ja || ''), n = t.match(/『([^』]+)』/), e = t.match(/効果[:：]([\s\S]+)$/); if (!n || !e || by.has(n[1])) continue;
    let x = e[1].replace(/\s*\n\s*/g, ''); const u = x.match(TOOL); if (u) { tools.set(n[1], u[1]); x = x.replace(TOOL, '').trim(); if (!/。$/.test(x)) x += '。'; } by.set(n[1], x); }
  const geo = new Map(); for (const s of spells.values()) if (s.type === 'Geomancy' && s.ja) geo.set(s.ja, s.id);
  const itemByJa = new Map(); for (const [id, it] of items) if (it.ja && !itemByJa.has(it.ja)) itemByJa.set(it.ja, id);
  const secT = v => (v % 60 ? (v > 60 ? `${Math.floor(v / 60)}分${v % 60}秒` : `${v}秒`) : `${v / 60}分`);
  const bf = path.join(ROOT, 'src', 'blue_fx.json'), BLUE = fs.existsSync(bf) ? JSON.parse(fs.readFileSync(bf, 'utf8')) : {}; // 青魔法（ゲーム内に説明の品が無い。元はFF11用語辞典・手で回す：README）
  // 説明の品が無い魔法：手で書いた文（src/spell_fx.json・番号 → 文）→ 同じ系統の下の段（ファイアVI → ファイアV …、:参 → :弐）の説明
  const sf = path.join(ROOT, 'src', 'spell_fx.json'), SFX = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {}, RO = ['', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], KJ = [':壱', ':弐', ':参'];
  const lower = s => { for (const T of [RO, KJ]) { const m = T.filter(x => x && s.ja.endsWith(x)).sort((x, y) => y.length - x.length)[0], i = T.indexOf(m); if (!m || i < 1) continue; const b = s.ja.slice(0, -T[i].length); for (let k = i - 1; k >= 0; k--) if (by.has(b + T[k])) return [b + T[k], by.get(b + T[k])]; } return null; };
  const effect = s => (s.type === 'BlueMagic' ? BLUE[s.id] || '' : by.get(s.ja) || SFX[s.id] || (lower(s) || ['', ''])[1]);
  const html = s => {
    const e = effect(s), d = DUR[s.id], li = [];
    if (e) li.push(`<li>${esc(e)}${s.type !== 'BlueMagic' && !by.has(s.ja) && !SFX[s.id] && lower(s) ? `<span class="nl">（「${esc(lower(s)[0])}」の上の段の魔法です）</span>` : ''}</li>`);
    { const h = HASTE.find(x => x[0] === s.id); if (h) li.push(`<li>ヘイストの量：<b>約${hPct(h[2])}</b>${s.type !== 'BlueMagic' && h[3] ? `（${esc(h[3])}）` : ''}。${s.type !== 'BlueMagic' ? esc(h[4]) : ''}<a href="${BASE}caps.html#haste">ほかの魔法と比べる・上限</a></li>`); }
    if (/^ファランクス(II)?$/.test(s.ja) && s.type !== 'BlueMagic') li.push(`<li>減らせる量は強化魔法スキルで決まり、スキル500で35が上限です。<a href="${BASE}caps.html#phalanx">スキルごとの早見表・被ファランクスの装備</a></li>`);
    if (/^ジオ/.test(s.ja) && s.type === 'Geomancy') { const p = 'インデ' + s.ja.slice(2); if (geo.has(p) && by.has(p)) li.push(`<li>同じ種類の <a href="${BASE}spell/${geo.get(p)}.html">${esc(p)}</a> の効果：${esc(by.get(p))}（ジオは、風水士の周りではなく、置いた羅盤の周りに効きます）</li>`); }
    if (/^インデ/.test(s.ja) && s.type === 'Geomancy') { const p = 'ジオ' + s.ja.slice(3); if (geo.has(p)) li.push(`<li>羅盤を置いて使う同じ種類の魔法：<a href="${BASE}spell/${geo.get(p)}.html">${esc(p)}</a></li>`); }
    if (tools.has(s.ja)) { const n = tools.get(s.ja), id = itemByJa.get(n); li.push(`<li>使う忍具：${id && hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(n)}</a>` : `<b>${esc(n)}</b>`}</li>`); }
    if (d) li.push(`<li>基本の効果時間：<b>${secT(d)}</b><span class="nl">（${s.type === 'BardSong' ? '楽器や装備' : 'ジョブ特性や装備'}で変わります${(s.targets & 32) && !(s.targets & 1) ? '。敵の抵抗で短くなることがあります' : ''}）</span></li>`);
    return (li.length ? `<h2 id="eff">効果</h2><ul class="acq">${li.join('')}</ul>` : '') + pact(s);
  };
  const pact = s => { if (s.type !== 'SummonerPact') return ''; const v = s.ja.replace(/召喚$/, ''), l = [...abils.values()].filter(a => /^BloodPact/.test(a.type) && avatarOf(a.id) === v); if (!l.length) return '';
    const n = a => lvOf(a) || 999;
    const kind = a => (a.type === 'BloodPactRage' ? '幻術' : '験術'), sc = a => [a.skillchain_a, a.skillchain_b, a.skillchain_c].filter(Boolean).map(x => SC_JA[x] || x).join('・');
    return fitTables(`<h2 id="pact">${esc(v)}の契約の履行 <span class="cnt">${l.length}件</span></h2><div class="tw"><table class="grid"><tr><th>技</th><th>効果</th><th>種類</th><th>Lv</th><th>MP</th><th>連携属性</th></tr>${l.sort((a, b) => n(a) - n(b) || a.id - b.id).map(a => `<tr><th>${esc(a.ja)}<br><small>${esc(a.en)}</small></th><td style="text-align:left;min-width:12em;white-space:normal">${esc(ABFX[a.id] || '') || '—'}</td><td>${kind(a)}</td><td>${lvOf(a) || '—'}</td><td>${a.mp_cost || '—'}</td><td>${sc(a) || '—'}</td></tr>`).join('')}</table></div><p class="note">幻術は主に攻撃、験術は主に味方の強化や敵の弱体の技です。ほかの召喚獣と並べて見る時は <a href="${BASE}ability/index.html">アビリティの一覧</a>。</p>`); };
  return { html, effect, count: by.size };
}
