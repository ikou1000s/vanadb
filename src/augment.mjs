// オーグメント：固定で付く分（メイジャンの試練の報酬）と、幅つきでランダムに付く分（アビセアの箱）→ augment.html
// 元データ：LandSandBoat（GPLv3）。英語の表記を、ゲーム内の日本語の略し方に置き換える（分からない語は英語のまま残す）。
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { lineJa, unknown } from './augwiki.mjs';

// 語の置き換え（長い語から順に）
const WORDS = [
  ['Spell interruption rate down', '詠唱中断率ダウン'], ['Cure spellcasting time', 'ケアル詠唱時間'], ['HP recovered while healing', 'ヒーリングHP'], ['MP recovered while healing', 'ヒーリングMP'],
  ['Weapon skill damage', 'ウェポンスキルのダメージ'], ['Weapon Skill:DMG', 'ウェポンスキルのダメージ'], ['Weapon Skill Acc.', 'ウェポンスキルの命中'],
  ['Enemy crit. hit rate', '被クリティカルヒット率'], ['Mag. crit. hit dmg.', '魔法クリティカルヒットダメージ'], ['Breath dmg. taken', '被ブレスダメージ'], ['Magic dmg. taken', '被魔法ダメージ'], ['Phys. dmg. taken', '被物理ダメージ'],
  ['Healing magic skill', '回復魔法スキル'], ['Dark magic skill', '暗黒魔法スキル'], ['Shield skill', '盾スキル'], ['Shield Mastery', 'シールドマスタリー'],
  ['Mag.Atk.Bns.', '魔攻'], ['Rng.Atk.', '飛攻'], ['Rng.Acc.', '飛命'], ['Crit.hit rate', 'クリティカルヒット'], ['Cure potency', 'ケアル回復量'], ['Occ. atk. twice', 'ときどき2回攻撃'],
  ['Treasure Hunter', 'トレジャーハンター'], ['Gilfinder', 'ギルスティール'], ['Subtle Blow', 'モクシャ'], ['Store TP', 'ストアTP'], ['TP Bonus', 'TPボーナス'], ['Fast Cast', 'ファストキャスト'], ['Conserve MP', 'コンサーブMP'],
  ['Snapshot', 'スナップショット'], ['Zanshin', '残心'], ['Counter', 'カウンター'], ['Refresh', 'リフレシュ'], ['Regen', 'リジェネ'], ['Enmity', '敵対心'], ['Evasion', '回避'], ['Accuracy', '命中'], ['Attack', '攻'],
  ['Resist Silence', '耐静寂'], ['Resist Virus', '耐ウィルス'], ['Resist Charm', '耐魅了'], ['Resist Gravity', '耐重力'], ['Resist Blind', '耐暗闇'], ['Resist Bind', '耐バインド'], ['Resist Petrify', '耐石化'],
  ['Resist Stun', '耐スタン'], ['Resist Poison', '耐毒'], ['Resist Curse', '耐呪い'], ['Resist Paralyze', '耐麻痺'], ['Resist Sleep', '耐睡眠'], ['Resist Slow', '耐スロウ'], ['Resist Amnesia', '耐アムネジア'],
  ['Fire resist', '耐火'], ['Ice resist', '耐氷'], ['Wind resist', '耐風'], ['Earth resist', '耐土'], ['Lightning resist', '耐雷'], ['Water resist', '耐水'], ['Light resist', '耐光'], ['Dark resist', '耐闇'],
  ['Pet:', 'ペット：'], ['DEF', '防'], ['Delay:', '隔'], ['DMG:', 'D'], ['Dmg:', 'D'], [':DMG', 'のダメージ'],
];
const AID = { 746: '（遠隔）', 747: '（遠隔）', 761: '（遠隔）', 764: '（遠隔）', 765: '（遠隔）' }; // 遠隔用の番号

export function writeAugment(ctx) {
  const { ROOT, items, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile, hasPage } = ctx;
  const f = path.join(DATA, 'aug.json');
  if (!fs.existsSync(f)) return { home: '', urls: [], count: 0, byItem: new Map(), pageHtml: new Map() };
  const A = JSON.parse(fs.readFileSync(f, 'utf8'));
  // WS・アビリティの名前は英→日の表で置き換える（"Shining Blade:DMG" → シャインブレードのダメージ）
  const names = new Map();
  for (const file of ['weapon_skills.lua', 'job_abilities.lua']) {
    const p = path.join(DATA, file); if (!fs.existsSync(p)) continue;
    for (const v of readLua(p).values()) if (v && v.en && v.ja) names.set(v.en, v.ja);
  }
  const ja = (txt, id) => {
    let s = txt.replace(/"/g, '').replace(/'/g, '').replace(/(dmg\. taken) ?-(\d)01%/gi, '$1-$2%');
    const ws = /^(.+?):\s*DMG/.exec(s);
    if (ws && names.has(ws[1].trim())) s = s.replace(ws[1], names.get(ws[1].trim()));
    const pen = /^Enhances (.+) effect$/i.exec(s);
    if (pen) s = `${names.get(pen[1]) || pen[1]}の効果アップ`;
    for (const [en, j] of WORDS) s = s.split(en).join(j);
    s = s.replace(/\s*\(Ranged\)/i, '').replace(/\s+([+-])/g, '$1').replace(/[:：]\s*/g, '：').trim();
    return s + (AID[id] || '');
  };
  const iname = id => (items.get(id) || {}).ja || `#${id}`;
  const ilink = id => (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(iname(id))}</a>` : esc(iname(id)));
  const augList = l => l.map(([a, , t]) => `<span class="aug" title="${esc(t)}">${esc(ja(t, a))}</span>`).join(' ');

  // メイジャンの試練：オーグメントが付く報酬だけ。武器ごとにまとめ、試練の順に
  const tr = A.trials.filter(t => t.rew.augs.length && items.get(t.rew.id));
  const byW = new Map(); for (const t of tr) { if (!byW.has(t.rew.id)) byW.set(t.rew.id, []); byW.get(t.rew.id).push(t); }
  const weapons = [...byW].sort((a, b) => iname(a[0]).localeCompare(iname(b[0]), 'ja'));
  // つながりの終わり＝ほかの試練の「前の試練」になっていない物。段数は前をたどって数える
  const byNo = new Map(tr.map(t => [t.no, t]));
  const prevs = new Set(tr.map(t => t.prev));
  const steps = t => { let n = 1, c = t; while (c && byNo.has(c.prev) && n < 50) { c = byNo.get(c.prev); n++; } return [n, c]; };
  const maxOf = l => l.filter(t => !prevs.has(t.no)).sort((a, b) => a.no - b.no);
  const MAX = '<span class="tag mx">最大</span>';
  const byItem = new Map(); // 装備ページ用：品番 → 文
  for (const [id, l] of weapons) byItem.set(id, maxOf(l).map(t => ja(t.rew.augs.map(x => x[2]).join(' '), t.rew.augs[0][0])));
  // アビセアの箱：候補と幅
  const px = A.pyxis.filter(p => items.get(p.id)).sort((a, b) => iname(a.id).localeCompare(iname(b.id), 'ja'));
  const zj = { KONSCHTAT: 'コンシュタット', TAHRONGI: 'タロンギ', LA_THEINE: 'ラテーヌ', ATTOHWA: 'アットワ', MISAREAUX: 'ミザレオ', VUNKERL: 'ブンカール', ALTEPA: 'アルテパ', ULEGUERAND: 'ウルガラン', GRAUBERG: 'グロウベルグ' };
  const zone = z => { const k = z.replace(/^ABYSSEA_/, ''); return zj[k] ? `アビセア-${zj[k]}` : z; };
  const range = x => { const lo = ja(x[3], x[0]), hi = ja(x[4], x[0]); if (lo !== hi && (lo.match(/[+-]\d/g) || []).length > 1) return `${lo} 〜 ${hi}`; const m = /^(.*?)([+-]\d+%?)$/.exec(lo), n = /([+-]\d+%?)$/.exec(hi); return m && n && lo !== hi ? `${m[1]}${m[2]}〜${n[1].replace(/^\+/, '')}` : lo; };
  for (const p of px) if (!byItem.has(p.id)) byItem.set(p.id, null);

  // 装備ページに入れる節（品番 → HTML）。試練は段ごとの値・持ち込む物・回数、箱は候補の最大の値
  const pageHtml = new Map();
  const chainOf = t => { const l = [t]; let c = t; while (byNo.has(c.prev) && l.length < 50) { c = byNo.get(c.prev); l.unshift(c); } return l; };
  for (const [id, l] of weapons) {
    const ends = maxOf(l);
    const body = ends.map((end, k) => {
      const ch = chainOf(end);
      return `${ends.length > 1 ? `<h3>つながり${k + 1}（全${ch.length}段・最後は試練${end.no}）</h3>` : ''}<div class="tbl aug ip"><div class="r h"><div class="c-n">段</div><div class="c-lv">試練</div><div class="c-fx">クリアで付くオーグメント</div><div class="c-bt">持ち込む物・必要な回数</div></div>`
        + ch.map((t, i) => `<div class="r${t === end ? ' me' : ''}"><div class="c-n">${i + 1}段目${t === end ? ` ${MAX}` : ''}</div><div class="c-lv">${t.no}</div><div class="c-fx">${t.rew.augs.length ? augList(t.rew.augs) : '<span class="nl">—</span>'}</div><div class="c-bt">${t.req.id ? (t.req.id === id ? esc(iname(id)) : ilink(t.req.id)) + (t.req.augs.length ? ` <small>（${augList(t.req.augs)}）</small>` : '') : '<span class="nl">—</span>'}${t.num ? ` <small class="nl">／${t.num}回</small>` : ''}</div></div>`).join('') + '</div>';
    }).join('');
    pageHtml.set(id, `<h2 id="aug">オーグメント（メイジャンの試練で固定で付く）</h2><p class="note">メイジャンの試練を段ごとに進めると、毎回同じ値が付きます。前の段の報酬を持ち込んで次の段へ進みます（オーグメントが付く段だけ。「必要な回数」は試練の目標の数。番号・回数は参考）。<a href="${BASE}augment.html#magian">オーグメント一覧で見る</a></p>${body}`);
  }
  for (const p of px) {
    const cand = p.augs.map(x => `<div class="r"><div class="c-n"><b>${esc(ja(x[4], x[0]))}</b></div><div class="c-fx"><small class="nl">幅：${esc(range(x))}</small></div></div>`).join('');
    pageHtml.set(p.id, (pageHtml.get(p.id) || '') + `<h2 id="aug-pyxis">オーグメント（アビセアの箱で付く）</h2><p class="note">${esc(zone(p.zone))}の頑丈な箱から出ます。下の候補のうちいくつかが付きます（どれが付くか・値はランダム）。太字は付く時の最大の値です。<a href="${BASE}augment.html#pyxis">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">候補（最大の値）</div><div class="c-fx">幅</div></div>${cand}</div>`);
  }

  // オデシー（シェオル ジェール）の装備：強化ランク30の値（src/augwiki.json・FFXIclopedia CC BY-SA 3.0・手で取り込む。12/24）
  const wf = path.join(ROOT, 'src', 'augwiki.json');
  const W = fs.existsSync(wf) ? JSON.parse(fs.readFileSync(wf, 'utf8')) : {};
  const WSRC = '<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>（<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）';
  const span = r => `<span class="aug">${esc(lineJa(r))}</span>`;
  const ody = Object.entries(W).filter(([id, w]) => w.k === 'odyssey' && items.get(+id)).map(([id, w]) => [+id, w]);
  for (const [id, w] of ody) {
    const types = w.p.length > 1;
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-odyssey">オーグメント（オデシーで強化・最大の値）</h2><p class="note">シェオル ジェールのNM「${esc(w.boss)}」との戦いで貯まるポイント（RP）を使って強化した時の、ランク30の値です。${types ? 'Type A〜Dは選ぶ方式で、付くのは選んだ1つの分です。' : '下の性能が全部付きます。'}途中のランクの値は載せていません。元データ：${WSRC}を日本語の表記に直した物。<a href="${BASE}odyssey-guide.html#rp">強化に要るRPとギルの表</a>・<a href="${BASE}augment.html#odyssey">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">${types ? '選ぶ型' : '強化'}</div><div class="c-fx">付くオーグメント（最大）</div></div>${w.p.map(([t, l]) => `<div class="r"><div class="c-n"><b>${t ? `Type ${t}` : 'ランク30'}</b></div><div class="c-fx">${l.map(span).join(' ')}</div></div>`).join('')}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // ノーグの Nolan で強化する装備（アーケイン・グリプト・Type A〜D から1つ・ランク15。12/24）。値の記載が元データに無い物は、強化できる事だけを書く
  const liq = [9084, 9085, 9086].map(i => ilink(i)).join('・');
  const nol = Object.entries(W).filter(([id, w]) => w.k === 'nolan' && items.get(+id)).map(([id, w]) => [+id, w]), NS = Object.entries(JSON.parse(fs.readFileSync(new URL('./augnolan.json', import.meta.url), 'utf8'))).map(([id, x]) => [+id, x]).filter(([id]) => items.get(id)), nsHas = new Set(NS.map(x => x[0])), nol0 = Object.entries(W).filter(([id, w]) => w.k === 'nolan0' && items.get(+id) && !nsHas.has(+id)).map(([id]) => +id);
  for (const [id, w] of nol) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-nolan">オーグメント（ノーグのNolanで強化・最大の値）</h2><p class="note">ノーグ（I-7）のNPC「Nolan」に${liq}を渡して強化した時の、ランク15（最大）の値です。Type A〜Dは選ぶ方式で、付くのは選んだ1つの分です。途中のランクの値は載せていません。元データ：${WSRC}を日本語の表記に直した物。${w.f ? '元データとFF11用語辞典で値が違った所は、用語辞典の値に合わせています。' : ''}<a href="${BASE}augment.html#nolan">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">選ぶ型</div><div class="c-fx">付くオーグメント（最大）</div></div>${w.p.map(([t, l]) => `<div class="r"><div class="c-n"><b>Type ${t}</b></div><div class="c-fx">${l.map(x => span([x])).join(' ')}</div></div>`).join('')}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // 免罪装備のうち、上の元データに値が無い101品（12/25・tools/augwiki/nolan_set.mjs）。値は FF11用語辞典の「◯◯装備」の記事
  const nsSet = new Map([[34605, 'エミチョ'], [34606, 'ルストラ'], [34607, 'スヴレン'], [34608, 'アゴシ'], [34609, '羅王'], [34610, 'アポジ'], [34611, 'カマイン'], [34612, '龍王'], [34613, 'アデマ'], [34614, 'アマリク'], [34615, 'ケカス']]);
  const nsA = no => `<a href="https://wiki.ffo.jp/html/${no}.html" rel="noopener" target="_blank">FF11用語辞典「${nsSet.get(no)}装備」</a>`, nsV = l => l.map(x => `<span class="aug">${esc(x)}</span>`).join(' ');
  for (const [id, x] of NS) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-nolan">オーグメント（ノーグのNolanで強化・最大の値）</h2><p class="note">ノーグ（I-7）のNPC「Nolan」に${liq}を渡して強化した時の、ランク15（最大）の値です。Type A〜Dは選ぶ方式で、付くのは選んだ1つの分です。Type A〜Cは同じ一式の5部位で共通、Type Dは部位ごとに違います。途中のランクの値は載せていません。元データ：${nsA(x.no)}${x.odd ? '（Type D は、値が違う資料もあります）' : ''}。<a href="${BASE}augment.html#nolan">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">選ぶ型</div><div class="c-fx">付くオーグメント（最大）</div></div>${x.p.map(([t, l]) => `<div class="r"><div class="c-n"><b>Type ${t}</b></div><div class="c-fx">${nsV(l)}</div></div>`).join('')}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  for (const id of nol0) pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-nolan0">オーグメント（ノーグのNolanで強化）</h2><p class="note">ノーグ（I-7）のNPC「Nolan」に${liq}を渡すと、オーグメントを付けて強化できます。最大の値は、載せてよい元データで確かめられていないので出していません。</p>`);
  // ユニティ・コンコードのNPCで強化する装備（色褪せた鱗・皮・羽・ランク15。12/24）。書いてある性能が全部付く
  const uni = Object.entries(W).filter(([id, w]) => w.k === 'unity' && items.get(+id)).map(([id, w]) => [+id, w]), EXIT = { 4086: 'A', 4087: 'B', 4088: 'C' };
  for (const [id, w] of uni) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-unity">オーグメント（ユニティで強化・最大の値）</h2><p class="note">三国か西アドゥリンのユニティ・コンコードのNPCに、${ilink(w.m)}とユニティポイント30,000を渡して付け、ランク15まで強化した時の値です。エミネンス・レコードの目標「シェオル ${EXIT[w.m]}の出口に到達する」のクリアも必要です。下の性能が全部付きます。途中のランクの値は載せていません。元データ：${WSRC}を日本語の表記に直した物。${w.f ? '元データとFF11用語辞典で値が違った所は、用語辞典の値に合わせています。' : ''}<a href="${BASE}augment.html#unity">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">強化</div><div class="c-fx">付くオーグメント（最大）</div></div>${w.p.map(([, l]) => `<div class="r"><div class="c-n"><b>ランク15</b></div><div class="c-fx">${l.map(span).join(' ')}</div></div>`).join('')}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // ジュノ港の Oboro で強化する装備（12/24）。g：ws＝WSのダメージが付く武器／dd＝ダイバージェンスのジョブ専用武器／neck＝同じ首／esc＝素材で強化する2品
  const byJa = ja => { for (const [id, x] of items) if (x.ja === ja) return ilink(id); return esc(ja); };
  const OBO = {
    ws: ['ランク15', () => `${byJa('黒の残魂')}・${byJa('闇の残魂')}を渡して強化します。`],
    dd: ['', () => `デュナミス～ダイバージェンス～で敵を倒すか、${byJa('英雄の結晶')}・${byJa('英雄の大結晶')}を渡して貯めるポイント（RP）で強化します。`],
    esc: ['', () => `${byJa('深成岩')}・${byJa('餅鉄')}・${byJa('リフトボウルダー')}のどれかを渡して強化します。`],
  }; OBO.neck = OBO.dd;
  const obo = Object.entries(W).filter(([id, w]) => w.k === 'oboro' && items.get(+id)).map(([id, w]) => [+id, w]), obo0 = Object.entries(W).filter(([id, w]) => w.k === 'oboro0' && items.get(+id)).map(([id]) => +id);
  const FFO = (n, u) => `<a href="${esc(u)}" rel="noopener" target="_blank">FF11用語辞典「${esc(n)}」</a>`;
  const lack = w => w.p.some(p => p[1].flat().some(x => x[2] === '?'));
  for (const [id, w] of obo) {
    const types = w.p.length > 1;
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-oboro">オーグメント（ジュノ港のOboroで強化・最大の値）</h2><p class="note">ジュノ港のNPC「Oboro」に頼んで強化した時の、ランク${w.r}（最大）の値です。${OBO[w.g][1]()}${types ? 'Type A〜Cは選ぶ方式で、付くのは選んだ1つの分です。' : '下の性能が全部付きます。'}${w.m ? '<b>メインウェポンに装備した時だけ</b>有効です。' : ''}途中のランクの値は載せていません。${w.s ? `出典：${FFO(...w.s)}の表の値（転載・改変・引用が自由な文章として公開されている物で、この欄も同じ条件で使えます）。` : `元データ：${WSRC}を日本語の表記に直した物。`}${w.f ? '元データに値が無い所や、FF11用語辞典と違った所は、用語辞典の値に合わせています。' : ''}${lack(w) ? '「値は未確認」は、付く事だけが元データにある性能です。' : ''}<a href="${BASE}augment.html#oboro">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">${types ? '選ぶ型' : '強化'}</div><div class="c-fx">付くオーグメント（最大）</div></div>${w.p.map(([t, l]) => `<div class="r"><div class="c-n"><b>${t ? `Type ${t}` : `ランク${w.r}`}</b></div><div class="c-fx">${l.flat().map(x => span([x])).join(' ')}</div></div>`).join('')}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  for (const id of obo0) pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-oboro0">オーグメント（ジュノ港のOboroで強化）</h2><p class="note">ジュノ港のNPC「Oboro」に頼むと、オーグメントを付けて強化できます。${OBO.neck[1]()}最大の値は、載せてよい元データで確かめられていないので出していません。</p>`);
  // 西アドゥリンの Divainy-Gamainy（スカームの霊石・12/24）。値はランダムなので、候補ごとの最大だけ。組：all＝必ず付く／one＝どれか1つ／opt＝付かないか、どれか1つ／opt2＝2つまで／hq＝+1・+2の石の時だけ候補に入る
  // 値は src/augsets.json の sk（12/25・tools/augwiki/sets.mjs。FF11用語辞典の装備の記事にある「上限と下限」の表。1枠目は必ず付く）
  const FIX = JSON.parse(fs.readFileSync(new URL('./augfix.json', import.meta.url), 'utf8')); // 見直しで足した値（tools/augwiki/recheck.mjs・2026-12-27）。ほかの json の上から重ねる
  const AS = JSON.parse(fs.readFileSync(new URL('./augsets.json', import.meta.url), 'utf8')), AL = JSON.parse(fs.readFileSync(new URL('./augalluvion.json', import.meta.url), 'utf8'));
  const setV = l => l.map(x => `<span class="aug">${esc(x)}</span>`).join(' '), DGS = ['1枠目（必ず）', '2枠目', '3枠目'];
  const stone = m => `${ilink(m)}（+1・+2もあり）`;
  const dgv = Object.entries(AS.sk).map(([id, x]) => [+id, x]).filter(([id]) => items.get(id)), dgv0 = Object.entries(W).filter(([id, w]) => /^divainy/.test(w.k) && !AL.ids[id] && !AS.sk[id] && items.get(+id)).map(([id, w]) => [+id, w]);
  for (const [id, x] of dgv) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-divainy">オーグメント（Divainy-Gamainyで付ける・最大の値）</h2><p class="note">西アドゥリン（J-10）のNPC「Divainy-Gamainy」に${stone(x.m)}と同盟戦績（ベヤルド）を渡すと、アーケイン・グリプト（オーグメント）を刻めます。1枠目は必ず付き、2枠目からは候補の中からどれが付くか（付かない事もあります）・値はランダムです。下は<b>付く時の最大の値</b>です。+1・+2の石ほど、大きい値が付きやすくなります。元データ：<a href="https://wiki.ffo.jp/html/${x.no}.html" rel="noopener" target="_blank">FF11用語辞典の「上限と下限」の表</a>。<a href="${BASE}augment.html#divainy">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">付く枠</div><div class="c-fx">候補（最大の値）</div></div>${x.g.map((l, i) => `<div class="r"><div class="c-n"><b>${DGS[i]}</b></div><div class="c-fx">${setV(l)}</div></div>`).join('')}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  for (const [id, w] of dgv0) pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-divainy0">オーグメント（Divainy-Gamainyで付ける）</h2><p class="note">西アドゥリン（J-10）のNPC「Divainy-Gamainy」に${w.m ? stone(w.m) : '霊石'}と同盟戦績（ベヤルド）を渡すと、アーケイン・グリプト（オーグメント）を刻めます。付く値は、載せてよい元データで確かめられていないので出していません。</p>`);
  // Oboro製ジョブ専用装備のうち、上の元データに値が無い20品（12/25・同じ tools/augwiki/sets.mjs）。ランク15で3つとも付く
  const obA = `<a href="https://wiki.ffo.jp/html/${AS.ob.no}.html" rel="noopener" target="_blank">FF11用語辞典「Oboro製ジョブ専用装備」</a>`;
  const obJ = Object.entries(AS.ob.ids).map(([id, l]) => [+id, l]).filter(([id]) => items.get(id) && !W[id]);
  for (const [id, l] of obJ) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-oboro">オーグメント（ジュノ港のOboroで強化・最大の値）</h2><p class="note">ジュノ港のNPC「Oboro」に頼んで強化した時の、ランク15（最大）の値です。だいじなもの「星唄の煌めき【終奏】」を持っている時に、${byJa('深成岩')}・${byJa('餅鉄')}・${byJa('リフトボウルダー')}のどれか1種類を、合わせて300個渡します（途中で種類は変えられません）。下の性能が全部付きます。途中のランクの値は載せていません。元データ：${obA}。<a href="${BASE}augment.html#oboro">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">強化</div><div class="c-fx">付くオーグメント（最大）</div></div><div class="r"><div class="c-n"><b>ランク15</b></div><div class="c-fx">${setV(l)}</div></div></div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // 七支公装備（IL115）に、だいじなもの「七宝」で付ける物（12/25・同じ道具）。共通の枠から1つと、渡した七宝の枠から1つを選ぶ
  const nkA = `<a href="https://wiki.ffo.jp/html/${AS.nk.no}.html" rel="noopener" target="_blank">FF11用語辞典「七宝」</a>`, nk = Object.entries(AS.nk.ids).map(([id, t]) => [+id, t]).filter(([id]) => items.get(id));
  const nkL = (t, rng) => AS.nk[t].map(([g, l]) => [g === '共通' ? '共通（1つ選ぶ）' : g, g === '共通' && t === 'w' && !rng ? l.filter(x => x !== '飛命+30') : l]);
  const nkT = (t, rng) => `<div class="tbl augp"><div class="r h"><div class="c-n">渡す七宝</div><div class="c-fx">選べるオーグメント</div></div>${nkL(t, rng).map(([g, l]) => `<div class="r"><div class="c-n"><b>${esc(g)}</b></div><div class="c-fx">${setV(l)}</div></div>`).join('')}</div>`;
  const nkP = '西アドゥリン（J-9）のNPC「Prah Janimhar」に装備を渡し、だいじなもの「七宝」のどれか1つを使うと付きます。<b>共通の枠から1つと、使った七宝の枠から1つ</b>の、合わせて2つを選べます。値は決まっています。使った七宝は無くなり、もう一度七宝を使うと付け直せます。付けた後は、同じアカウントのキャラクターへも宅配できなくなるとされているので、送る時は付ける前にします。';
  for (const [id, t] of nk) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-naakual">オーグメント（七宝で付ける・2つ選べる）</h2><p class="note">${nkP}元データ：${nkA}。<a href="${BASE}augment.html#naakual">オーグメント一覧で見る</a></p>${nkT(t, items.get(id).slots === 4)}`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // 錬成でアブダルスコアを合わせて付ける装備（ヴォイドウォッチの防具・12/24）。付く性能は1つで決まっていて、錬成の結果がHQだと値が大きい。w＝用語辞典に値が無く、元データだけが根拠
  const abd = Object.entries(W).filter(([id, w]) => w.k === 'abd' && items.get(+id)).map(([id, w]) => [+id, w]);
  for (const [id, w] of abd) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-abd">オーグメント（錬成で付ける・最大の値）</h2><p class="note">錬成（皆伝）で、この装備と${ilink(3558)}${w.n}個を合わせると付きます。付く性能は下の1つで、<b>一番大きい時の値</b>です（錬成の結果がHQでないと、少し小さい値になる事があります）。付けたオーグメントは、錬成（名取）でこの装備だけを入れると外せます。元データ：${WSRC}を日本語の表記に直した物。${w.f ? '元データとFF11用語辞典で値が違った所は、用語辞典の値に合わせています。' : ''}${w.w ? 'この装備の値は、FF11用語辞典では確かめられていません（元データだけが根拠です）。' : w.f ? '' : 'FF11用語辞典の錬成レシピの値と一致しています。'}<a href="${BASE}augment.html#abd">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">付け方</div><div class="c-fx">付くオーグメント（最大）</div></div><div class="r"><div class="c-n"><b>錬成</b></div><div class="c-fx">${w.p[0][1].map(span).join(' ')}</div></div></div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // 錬成で免罪符の断片・四神の印章の欠片を合わせて付ける装備（12/24）。どれが付くか・値はランダムで、元データも用語辞典も「報告された値の一覧」。組：hq＝HQなら必ず／etc＝ほかの候補／com＝どの欠片でも／数字＝その欠片の時だけ。d＝用語辞典の、上位の装備とまとめた一覧
  const syn = Object.entries(W).filter(([id, w]) => w.k === 'syn' && items.get(+id)).map(([id, w]) => [+id, w]);
  const synG = (g, short) => (g === 'hq' ? (short ? 'HQ' : 'HQなら必ず付く') : g === 'etc' ? (short ? '候補' : 'ほかの候補') : g === 'com' ? (short ? '共通' : 'どの欠片でも付く候補') : `${ilink(+g)}${short ? '' : 'の時の候補'}`);
  const synMat = w => (w.m ? ilink(w.m) : [3275, 3276, 3277, 3278].map(i => ilink(i)).join('・'));
  for (const [id, w] of syn) {
    const only = w.p.length === 1;
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-syn">オーグメント（錬成で付ける・報告された最大の値）</h2><p class="note">錬成で、この装備と${synMat(w)}${w.m ? '' : 'のどれか1つ'}を合わせると付きます。NQで1つ、HQで最大3つです。どれが付くか・値はランダムで、下は<b>これまでに報告された中で一番大きい値</b>です（ゲームの中の上限と確かめた物ではありません）。${w.m >= 3279 ? '付けたオーグメントは、錬成（名取）でこの装備だけを入れると外せます。' : ''}元データ：${WSRC}を日本語の表記に直した物。${w.f ? 'FF11用語辞典の一覧と合わせて、大きい方の値を載せています。' : ''}${lack(w) ? '「値は未確認」は、付く事だけが元データにある性能です。' : ''}${only ? 'HQで付くほかの候補は、元データに記載がありません。' : ''}${w.lk ? '元データに「そのほかの性能」とだけある候補は、中身が分からないので省いています。' : ''}${w.d ? `「用語辞典の一覧」は、${FFO(w.d[0][0], w.d[1])}が「${w.d[0].map(esc).join('」と「')}」をまとめて書いている値で、どちらの装備の値かは分かりません。` : ''}<a href="${BASE}augment.html#syn">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">付き方</div><div class="c-fx">候補（報告された最大の値）</div></div>${w.p.map(([g, l]) => `<div class="r"><div class="c-n"><b>${synG(g)}</b></div><div class="c-fx">${l.map(span).join(' ')}</div></div>`).join('')}${w.d ? `<div class="r"><div class="c-n"><b>用語辞典の一覧</b></div><div class="c-fx">${w.d[2].map(x => span([x])).join(' ')}</div></div>` : ''}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // ジョブピアス（ソーティの「？？？ピアス」から出る66品・12/24）。右耳に着けた時だけ働く。o＝用語辞典の値に合わせる前の、元データの値
  const ear = Object.entries(W).filter(([id, w]) => w.k === 'ear' && items.get(+id)).map(([id, w]) => [+id, w]), rank = q => (q ? '+' + q : 'NQ');
  for (const [id, w] of ear) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-ear">オーグメント（はじめから付いている・最大の値）</h2><p class="note">ソーティの「古びた小箱」から出る「？？？${/耳飾り/.test((items.get(id) || {}).ja || '') ? '耳飾り' : 'ピアス'}」を使うと、オーグメントが付いた状態で手に入ります。付く性能は下の物で決まっていて、値だけがランダムです。下は<b>一番大きい時の値</b>です。<b>右耳に着けた時だけ</b>働きます。元データ：${WSRC}を日本語の表記に直した物。${w.f ? `元データとFF11用語辞典で違った所は、用語辞典に合わせています${w.o ? `（元データでは ${w.o.map(x => esc(lineJa([x]))).join('・')}）` : ''}。` : id === 25500 ? 'FF11用語辞典は小さい方の値だけを載せているので、大きい方は元データだけが根拠です。' : 'FF11用語辞典の値と一致しています。'}<a href="${BASE}augment.html#ear">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">ランク</div><div class="c-fx">付くオーグメント（最大）</div></div><div class="r"><div class="c-n"><b>${rank(w.q)}</b></div><div class="c-fx">${w.p[0][1].map(span).join(' ')}</div></div></div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // アンバスケードのジョブマント（22品・12/25）。どのマントも候補と最大値は同じ。元データは FF11用語辞典（src/augcape.json・tools/augwiki/fetch_cape.mjs）
  const cf = path.join(ROOT, 'src', 'augcape.json'), C = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf, 'utf8')) : { ids: {}, mats: [] };
  const cape = Object.keys(C.ids).map(Number).filter(id => items.get(id)), FSRC = `<a href="${C.src}" rel="noopener" target="_blank">FF11用語辞典の「ジョブマント（アンバスケード）」</a>`;
  const capeT = i => `<div class="tbl augp"${i ? ` id="${i}"` : ''}><div class="r h"><div class="c-n">渡す素材</div><div class="c-fx">選べる性能（どれか1つ・最大）</div></div>${C.mats.map(m => `<div class="r"><div class="c-n">${ilink(m.item)}<small>最大まで${m.cnt}個</small></div><div class="c-fx">${m.l.map(x => `<span class="aug">${esc(x)}</span>`).join(' ')}</div></div>`).join('')}</div>`;
  const capeP = 'マウラ（G-9）のNPC「Gorpa-Masorpa」にマントと素材を渡すと付きます。<b>5種類の素材ごとに、性能を1つずつ</b>選べます（全部で5つ）。素材を渡すたびに値が上がり、下は<b>最大まで上げた時の値</b>です。糸と染料で同じ性能を選ぶと、両方が付きます（例：STR+20とSTR+10で、合わせてSTR+30）。';
  for (const id of cape) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-cape">オーグメント（素材を渡して付ける・最大の値）</h2><p class="note">${capeP}22のジョブのマントで、選べる性能は同じです。元データ：${FSRC}（元データの表に合わせて「%」は付けていません）。<a href="${BASE}augment.html#cape">オーグメント一覧で見る</a></p>${capeT('')}`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // 西アドゥリンの Benjamien で強化する装備（メナスインスペクターの装備・エアリキッド・Type A〜C から1つ・ランク15。12/25）。s＝用語辞典だけが根拠／w＝ウィキだけが根拠の型
  const air = Object.entries(W).filter(([id, w]) => w.k === 'air' && items.get(+id)).map(([id, w]) => [+id, w]), airL = [3974, 3975, 3976].map(i => ilink(i)).join('・');
  const airV = l => l.length ? l.map(x => span([x])).join(' ') : '<span class="nl">性能・値とも未確認</span>';
  for (const [id, w] of air) {
    const q = w.p.some(p => !p[1].length) || lack(w);
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-air">オーグメント（西アドゥリンのBenjamienで強化・最大の値）</h2><p class="note">西アドゥリン（J-10）のNPC「Benjamien」に${airL}を渡して強化した時の、ランク15（最大）の値です。Type A〜Cは選ぶ方式で、付くのは選んだ1つの分です（あとから変えると、貯めた強化のポイントは無くなります）。途中のランクの値は載せていません。${w.s ? `出典：${FFO(...w.s)}の表の値（転載・改変・引用が自由な文章として公開されている物で、この欄も同じ条件で使えます）。` : `元データ：${WSRC}を日本語の表記に直した物。`}${w.f ? '元データに値が無い所や、FF11用語辞典と違った所は、用語辞典に合わせています。' : ''}${w.w ? `Type ${[...w.w].join('・')}の値は、FF11用語辞典では確かめられていません（元データだけが根拠です）。` : ''}${id === 21178 ? 'FF11用語辞典は、Type AとBの中身が記事の中で食い違っています（ランクごとの表は、下と同じです）。' : ''}${q ? '「未確認」は、最大の値を確かめられていない所です。' : ''}<a href="${BASE}augment.html#air">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">選ぶ型</div><div class="c-fx">付くオーグメント（最大）</div></div>${w.p.map(([t, l]) => `<div class="r"><div class="c-n"><b>Type ${t}</b></div><div class="c-fx">${airV(l)}</div></div>`).join('')}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // 西アドゥリンの Heemo-Weemo がワークスグリースで付ける、決まった値（12/25）。w＝ウィキだけが根拠
  const hw = Object.entries(W).filter(([id, w]) => w.k === 'hw' && items.get(+id)).map(([id, w]) => [+id, w]), hwL = ilink(3957);
  for (const [id, w] of hw) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-hw">オーグメント（ワークスグリースで付ける・決まった値）</h2><p class="note">西アドゥリン（J-10）のNPC「Heemo-Weemo」に、この装備と${hwL}を渡し、同盟戦績2,000ベヤルドを払うと付きます（費用はFF11用語辞典の「アーケイン・グリプト」の記事から）。選んだり強化したりする物ではなく、付くのは毎回同じ値です。元データ：${WSRC}${w.w ? '（FF11用語辞典の記事には、この装備の値が書かれていないので、元データだけが根拠です）' : '。FF11用語辞典の記事の値とも同じです'}。<a href="${BASE}augment.html#hw">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">付け方</div><div class="c-fx">付くオーグメント</div></div><div class="r"><div class="c-n">${hwL}</div><div class="c-fx">${airV(w.p[0][1])}</div></div></div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // アビセアの討伐証と交換する防具（Dominion Tactician・候補から1〜3つ。12/25）。w: 1＝ウィキだけが根拠／2＝用語辞典で確かめたのは一部
  const dom = Object.entries(W).filter(([id, w]) => w.k === 'dom' && items.get(+id)).map(([id, w]) => [+id, w]).sort((a, b) => a[1].b - b[1].b || a[0] - b[0]), TRO = ['', '輝金', '白金', '黄金', '霊銀', '白銀'];
  for (const [id, w] of dom) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-dom">オーグメント（討伐証と交換した時に付く・候補ごとの最大の値）</h2><p class="note">アビセアの覇者エリアにいる「Dominion Tactician」（アルテパK-5・グロウベルグD-14・ウルガランG-11）に「${TRO[w.b]}の討伐証」を渡すと、オーグメントが付いた物をもらえます。付くのは下の候補のうち<b>1〜3つ</b>で、どれが付くか・値はランダムです。下は<b>候補ごとの、報告された中で一番大きい値</b>で、全部が一度に付くわけではありません。まとまって並んでいる物（HP-とMP+など）は、一緒に付きます。${id === 11939 ? '元データには、最大4つと書かれています。' : ''}元データ：${WSRC}を日本語の表記に直した物。${w.f ? '元データより大きい値や、元データに無い性能がFF11用語辞典にある所は、用語辞典に合わせています。' : ''}${w.w === '1' ? 'この装備の値は、FF11用語辞典では確かめられていません（元データだけが根拠です）。' : w.w === '2' ? 'FF11用語辞典で確かめられた値は、一部だけです。' : ''}${lack(w) ? '「値は未確認」は、付く事だけが元データにある性能です。' : ''}<a href="${BASE}augment.html#dom">オーグメント一覧で見る</a></p>`
      + `<div class="tbl augp"><div class="r h"><div class="c-n">交換する物</div><div class="c-fx">付くオーグメントの候補（1〜3つ・最大）</div></div><div class="r"><div class="c-n"><b>${TRO[w.b]}の討伐証</b></div><div class="c-fx">${w.p[0][1].map(span).join(' ')}</div></div></div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // ノーグの Oseem で付ける醴泉島の装備39品（防具25・武器14で、それぞれ共通の表。12/25）。値は用語辞典の「秘術（報告用）」＝秘術（ダークマター）で確認された上限
  const O = JSON.parse(fs.readFileSync(new URL('./augoseem.json', import.meta.url), 'utf8')), OSRC = `<a href="${O.src}" rel="noopener" target="_blank">FF11用語辞典の「秘術（報告用）」</a>`;
  const OG = ['ステータス', '武器のＤ・命中・攻・防', '特殊な性能', '魔法・回復', 'ペット'];
  { const t = O.a.find(x => x[1] === 'トリプルアタック+3'); if (t) t[1] = 'トリプルアタック+4'; } // 防具だけ。辞典は+3だが、別々の21人のヘルクリアの装備に+4がある（2026-12-31）
  const oseem = [...O.armor.map(id => [id, 'a', 0]), ...O.weapon.map(([id, h]) => [id, 'w', h])].filter(([id]) => items.get(id)), osA = oseem.filter(x => x[1] === 'a'), osW = oseem.filter(x => x[1] === 'w');
  const osT = (k, h, id) => {
    const l = O[k].filter(x => (!x[3] || h <= 0 || x[3] === h) && !(id === 20505 && /^ペット:攻/.test(x[4])));
    const chip = x => `<span class="aug">${esc(x[1])}${x[3] && h <= 0 ? `（${x[3] === 2 ? '両手武器' : '片手武器'}）` : ''}${x[2] ? '◆' : ''}</span>`;
    return `<div class="tbl augp"><div class="r h"><div class="c-n">種類</div><div class="c-fx">付くオーグメントの候補（確認された最大）</div></div>${OG.map(g => `<div class="r"><div class="c-n"><b>${k === 'a' && g[0] === '武' ? '命中・攻・防' : g}</b></div><div class="c-fx">${l.filter(x => x[0] === g).map(chip).join(' ')}</div></div>`).join('')}</div>`;
  };
  const osHow = `ノーグ（I-7）のNPC「Oseem」に、${[9210, 9211, 9212].map(i => ilink(i)).join('・')}か${ilink(9062)}を使って付けてもらいます。どれが付くか・値はランダムです。1日6回までは、ダークマターを使った時と同じ内容（秘術）を無料で付けてもらえます。回数は、日本時間の0時に戻ります。先に醴泉島へ行き、入口のゴブリン Shiftrix に話しかけておかないと、「準備中」と断られます。`;
  const osNote = '下の値は、<b>秘術（ダークマター・無料の分）で、これまでに確認された最大</b>です。全部が一度に付くわけではなく、ゲームの中の上限と確かめた物でもありません。命中・攻・ステータスなどは、単独の分と組の分が両方付くと足して表示されるので（例：命中+30と「命中+30 攻+30」で命中+60）、下より大きく見える事があります。◆＝秘術だけで付く性能。元データの表に合わせて「%」は付けていません。';
  for (const [id, k, h] of oseem) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-oseem">オーグメント（ノーグのOseemで付ける・候補ごとの最大の値）</h2><p class="note">${osHow}${osNote}この表は、醴泉島の${k === 'a' ? '防具25品' : '武器14品'}に共通の物です。${k === 'w' && !h ? '「片手武器」「両手武器」のどちらの値になるかは、この武器では確かめられていません。' : ''}${k === 'a' ? 'トリプルアタック+4は、ヘルクリアの防具で複数の人の装備から確かめた値です（秘術で付いたのか石で付いたのかは分かりません）。' : ''}${id === 20505 ? 'カンデムアには「ペット:攻」が付かない（2016年の公式フォーラムの回答）ので、省いています。' : ''}元データ：${OSRC}。<a href="${BASE}augment.html#oseem">オーグメント一覧で見る</a></p>${osT(k, h, id)}`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // シニスターレインの報酬36品と、Detrovio（幻光結晶）で付けるジョブのマント22品（12/25）。値は用語辞典の品ごとの記事。n＝英語の資料（ウィキ）に値の節が無く、照らせていない物／d＝食い違いの注記
  const P = Object.entries(JSON.parse(fs.readFileSync(new URL('./augffo.json', import.meta.url), 'utf8'))).map(([id, x]) => [+id, x]).filter(([id]) => items.get(id)), srG = P.filter(([, x]) => x.k === 'sr'), jseG = P.filter(([, x]) => x.k === 'jse');
  const chips = l => l.map(x => `<span class="aug">${esc(x)}</span>`).join(' '), refr = ilink(9049);
  const srP = '「シニスターレイン」の報酬で、オーグメントが付いた物を選べる事があります。付くのは下の候補のうち1つ〜全部で、どれが付くか・値はランダムです。', jseP = `インカージョンのNMが落とす箱から出る物には、はじめからオーグメントが付いています。西アドゥリンのINV.ワークスにいるNPC「Detrovio」に${refr}と一緒に渡して、付け直す事もできます（同盟戦績が必要。元のままにする事も選べますが、結晶は無くなります）。付くのは下の候補のうち1つ〜全部で、どれが付くか・値はランダムです。`;
  for (const [id, x] of P) {
    const sr = x.k === 'sr';
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-${x.k}">オーグメント（${sr ? 'シニスターレインの報酬に付く' : '幻光結晶で付ける'}・候補ごとの最大の値）</h2><p class="note">${sr ? srP : jseP}下は<b>${sr ? '確認されている最大の値' : '候補ごとの最大の値'}</b>です。元データ：${FFO(items.get(id).ja, `https://wiki.ffo.jp/html/${x.no}.html`)}。${x.n ? '英語の資料に値の記載が無く、ほかの資料とは照らせていません。' : ''}${x.d || ''}<a href="${BASE}augment.html#${x.k}">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">付き方</div><div class="c-fx">付くオーグメントの候補（最大）</div></div><div class="r"><div class="c-n"><b>1つ〜全部</b></div><div class="c-fx">${chips(x.l)}</div></div></div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  const ffoT = (l, i) => `<div class="tbl augo" id="${i}"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメントの候補（1つ〜全部・最大）</div></div>
${l.map(([id, x]) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}<small>${esc((items.get(id) || {}).en || '')}</small></div><div class="c-fx">${chips(x.l)}${x.n ? ' <small class="nl">辞典だけが根拠</small>' : ''}</div></div>`).join('')}</div>`;
  // レリック装束（打ち直し品110組・5段＝550品）に、はじめから付いているオーグメント（12/25・tools/augwiki/relic.mjs）。名前は用語辞典、効果（e）はウィキの説明を日本語にした物
  const RL = JSON.parse(fs.readFileSync(new URL('./augrelic.json', import.meta.url), 'utf8')), rel5 = RL.set.map(() => []); for (const x of RL.set) Object.assign(x, FIX.relic[x.en]); for (const [id, e] of Object.entries(FIX.p2)) RL.p2[id].e = e; for (const [id, n] of Object.entries(RL.ids)) if (items.get(+id)) rel5[n].push(+id);
  const relE = x => (x.e ? esc(x.e) : '<span class="nl">効果の値は未確認</span>'), relName = id => items.get(id).ja, relN = rel5.flat().length;
  for (const [n, x] of RL.set.entries()) for (const id of rel5[n]) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-relic">オーグメント（はじめから付いている）</h2><p class="note">レリック装束の打ち直し品には、どの段（+1〜+4 も）にも、下のオーグメントがはじめから付いています。選んだり強化したりする物ではありません。「1段」は、そのアビリティなどに振ったメリットポイントの1段階です。名前の元データ：${FFO(items.get(id).ja, `https://wiki.ffo.jp/html/${x.no}.html`)}。効果の説明の元データ：${x.b ? `${x.b === 2 ? WSRC : 'FF11用語辞典'}の、打ち直す前の+2 の記事（同じ名前のオーグメントの説明）` : `${WSRC}を日本語にした物`}（ゲームの中では確かめていません）。<a href="${BASE}augment.html#relic">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">オーグメント</div><div class="c-fx">効果</div></div><div class="r"><div class="c-n"><b>${x.a.map(esc).join('<br>')}</b></div><div class="c-fx">${relE(x)}</div></div></div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // 打ち直す前のレリック装束+2（100品・メイジャンの試練で付く）と、リンバスの4品（ランク30）。12/25。c＝用語辞典の数字と照合できた物
  const r2 = Object.entries(RL.p2).map(([id, x]) => [+id, x]).filter(([id]) => items.get(id)), lim = Object.entries(RL.lim).map(([id, x]) => [+id, x]).filter(([id]) => items.get(id)), ffoU = n => `https://wiki.ffo.jp/html/${n}.html`;
  for (const [id, x] of r2) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-rel2">オーグメント（メイジャンの試練で付く）</h2><p class="note">メイジャンの試練${x.tr}を終えると付きます。「1段」は、そのアビリティなどに振ったメリットポイントの1段階です。元データ：${FFO(items.get(id).ja, ffoU(x.no))}${x.c || !x.e ? '' : `、効果の説明は${WSRC}を日本語にした物`}（ゲームの中では確かめていません）。<a href="${BASE}augment.html#relic2">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">オーグメント</div><div class="c-fx">効果</div></div><div class="r"><div class="c-n"><b>${x.a.map(esc).join('<br>')}</b></div><div class="c-fx">${relE(x)}</div></div></div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  const limP = id => (id === 26119 || id === 26275 ? `テメナスの入口のNPC「Temenos Furnace」に${ilink(9999)}と一緒に渡し、テメナス粒子を使って強化します` : `アポリオンの入口のNPC「Apollyon Furnace」に${ilink(10000)}と一緒に渡し、アポリオン粒子を使って強化します`), limV = x => chips(x.l.split(' '));
  for (const [id, x] of lim) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-lim">オーグメント（リンバスで強化・最大の値）</h2><p class="note">${limP(id)}。下は<b>ランク30（最大）</b>の値で、全部が付きます。途中のランクの値は載せていません。元データ：${FFO(items.get(id).ja, ffoU(x.no))}（${WSRC}の値とも同じです）。<a href="${BASE}augment.html#limbus">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">ランク</div><div class="c-fx">付くオーグメント（最大）</div></div><div class="r"><div class="c-n"><b>30</b></div><div class="c-fx">${limV(x)}</div></div></div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // メイジャンの試練で強化する武器と首のうち、上の data/aug.json に無い物（12/25・tools/augwiki/magian.mjs）。r＝[最後の試練, 仕上がりの性能, 1 照合できた／0 ウィキに番号が無い／2 ウィキと違う]
  const mg2 = Object.entries(JSON.parse(fs.readFileSync(new URL('./augmagian.json', import.meta.url), 'utf8'))).concat(Object.entries(FIX.magian)).map(([id, x]) => [+id, x]).filter(([id]) => items.get(id) && !byW.has(id)).sort((a, b) => iname(a[0]).localeCompare(iname(b[0]), 'ja'));
  for (const [id, x] of mg2) {
    const wp = items.get(id).category === 'Weapon', odd = x.r.some(y => y[2] === 2), un = x.r.some(y => y[2] === 0);
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-mg2">オーグメント（メイジャンの試練で付く・道すじごとの仕上がり）</h2><p class="note">メイジャンの試練を進めると、${x.r.length > 1 ? '選んだ道すじごとに' : ''}毎回同じ値が付きます。下は、この装備のまま進められる<b>最後の試練を終えた時</b>の${wp ? `性能です（${x.r.length === 1 && /^Ｄ\+\d+$/.test(x.r[0][1]) ? '武器のＤに、この分が足されます' : 'Ｄと隔は、付いた後の合計'}。途中の段は省いています）` : 'オーグメントです'}。元データ：${FFO(iname(id), ffoU(x.no))}（${WSRC}の同じ番号の試練と数字を突き合わせています${odd ? '。＊＝値が違う所で、用語辞典の値を載せています' : ''}${un ? '。△＝照らせていない所' : ''}）。<a href="${BASE}augment.html#magian2">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">最後の試練</div><div class="c-fx">${wp ? '仕上がりの性能' : '付くオーグメント'}</div></div>${x.r.map(([t, s, c]) => `<div class="r"><div class="c-n"><b>${t}</b></div><div class="c-fx">${esc(s)}${c === 2 ? '＊' : c ? '' : '△'}</div></div>`).join('')}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // アウゲー武器（リンバスの免罪武器・48品。12/25・tools/augwiki/sets.mjs の ag）。r＝用語辞典に値がある一番上のランク（最大は30）。10未満は値を出さず、付く性能の種類だけ
  const agE = Object.entries(AS.ag).map(([id, x]) => [+id, x]).filter(([id]) => items.get(id)), agV = agE.filter(([, x]) => x.r >= 10), agA = no => `<a href="https://wiki.ffo.jp/html/${no}.html" rel="noopener" target="_blank">FF11用語辞典</a>`;
  const agP = `リンバス（テメナス・アポリオン）の入口のNPC「Temenos Furnace」「Apollyon Furnace」に、${byJa('五光の輝石')}と粒子（テメナス粒子・アポリオン粒子）を使って付け、ランク30（最大）まで強化します。オーグメントは、同じ種類の上の段の装備へ引き継げます（引き継ぎ元の装備は無くなり、引き継ぎ先にオーグメントが付いていない時だけ）。`;
  const agR = x => x.r === 30 ? 'ランク30' : `ランク${x.r}（最大の30は未確認）`;
  for (const [id, x] of agE) {
    if (x.r >= 10) { pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-auge">オーグメント（リンバスで強化・${x.r === 30 ? '最大の値' : 'ランク' + x.r + 'の値'}）</h2><p class="note">${agP}下の性能が全部付きます。${x.r === 30 ? '' : `<b>最大のランク30の値は確かめられていない</b>ので、記録のあるランク${x.r}の値を出しています（最大では、これより大きくなります）。`}元データ：${agA(x.no)}（表は3つの段でまとめて1つ）。<a href="${BASE}augment.html#auge">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">ランク</div><div class="c-fx">付くオーグメント</div></div><div class="r"><div class="c-n"><b>${agR(x)}</b></div><div class="c-fx">${setV(x.l)}</div></div></div>`); if (!byItem.has(id)) byItem.set(id, null); }
    else pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-none">オーグメント（値は未確認）</h2><p class="note">${agP}${x.l.length ? `付く性能は ${x.l.map(y => esc(y.replace(/[+-]\d+%?$/, ''))).join('・')} で、最大の値は確かめられていません（${agA(x.no)}）。` : '付く性能と値は、まだ確かめられていません。'}ご存じの方は、ページの下の「要望・修正・改善を送る」から教えてください。</p>`);
  }
  // リンバスの免罪防具75品（ホープ・トラスト・ブレーブ・ジャスト・慈悲と上の2段。12/25・sets.mjs の ab）。un＝用語辞典にも「未確認」と書いてある系統
  const abE = Object.entries(AS.ab).map(([id, x]) => [+id, x]).filter(([id]) => items.get(id)), abN = { 24120: 'ホープ装束', 24135: 'トラスト装束', 24150: 'ブレーブ装束', 24165: 'ジャスト装束', 24180: '慈悲装束' }, abK = id => abN[24120 + Math.floor((id - 24120) / 15) * 15];
  const abA = (id, x) => `<a href="https://wiki.ffo.jp/html/${x.no}.html" rel="noopener" target="_blank">FF11用語辞典「${abK(id)}」</a>`;
  const abP = m => `リンバス（テメナス・アポリオン）の入口のNPC「Temenos Furnace」「Apollyon Furnace」に、${m}と粒子（テメナス粒子・アポリオン粒子）を使って付け、ランク30（最大）まで強化します。オーグメントは、同じ部位の上の段の装備へ引き継げます（引き継ぎ元の装備は無くなり、引き継ぎ先にオーグメントが付いていない時だけ）。`;
  for (const [id, x] of abE) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-abs">オーグメント（リンバスで強化・最大の値）</h2><p class="note">${abP(ilink(x.m))}下は<b>ランク30（最大）</b>の値で、全部が付きます。${x.un ? '魔攻と契約の履行ダメージは、元データにも「未確認」と書いてある値です。' : ''}途中のランクの値は載せていません。元データ：${abA(id, x)}（表は3つの段でまとめて1つ。ほかの資料とは照らせていません）。<a href="${BASE}augment.html#absolved">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">ランク</div><div class="c-fx">付くオーグメント（最大）</div></div><div class="r"><div class="c-n"><b>30${x.un ? '（魔攻と契約の履行は未確認）' : ''}</b></div><div class="c-fx">${setV(x.l)}</div></div></div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // 小さな組39品（12/25・tools/augwiki/rest.mjs）。sel＝選べる・tor＝アロイトニック（ランク15）・con＝クエスト「とある契約」（報告された幅）
  const KJ = JSON.parse(fs.readFileSync(new URL('./augkeys.json', import.meta.url), 'utf8')); // 値が下の表にある品には「未確認」と出さない（2026-12-27）
  const S0 = Object.entries({ ...JSON.parse(fs.readFileSync(new URL('./augrest.json', import.meta.url), 'utf8')), ...AS.ex, ...FIX.rest }).map(([id, x]) => [+id, x]).filter(([id, x]) => items.get(id) && !(x.k === 'mgw' && mg2.some(y => y[0] === id)) /* 上のメイジャンの表に入った品は、同じ欄を2つ出さない（2026-12-31） */), S3 = S0.filter(([, x]) => x.k !== 'none'), S4 = S0.filter(([id, x]) => x.k === 'none' && !pageHtml.has(id) && !AL.ids[id] && !(KJ[id] && KJ[id].g)), s3 = k => S3.filter(([, x]) => x.k === k), tonic = Object.values(Object.fromEntries([...items.values()].filter(x => /^アロイトニック/.test(x.ja || '')).map(x => [x.ja, x.id]))).map(i => ilink(i)).join('・');
  for (const [id] of S4) pageHtml.set(id, '<h2 id="aug-none">オーグメント（値は未確認）</h2><p class="note">オーグメントが付く事がある装備です。付く性能と値は、載せてよい元データで確かめられていないので出していません。ご存じの方は、ページの下の「要望・修正・改善を送る」から教えてください。</p>');
  const S3T = { sel: '選べる', tor: 'アロイトニックで強化・最大の値', con: 'クエスト「とある契約」で付く・報告された幅', misc: '報告された幅', mgw: 'メイジャンの試練で付く' };
  const s3P = x => (x.k === 'sel' ? (x.box === 'アルタナミッション' ? 'アルタナミッションの最終章「忘らるる君へ」で受け取る時に、下の1つめと2つめから、1つずつ選んで付けられます。' : `追加シナリオ「${esc(x.box)}」の報酬を受け取る時に、下から2つを選んで付けられます（同じ物を2つは選べません）。変えたい時は、捨ててから取り直します。`)
    : x.k === 'misc' ? `${x.box ? `${esc(x.box)}で手に入れた時に、` : '手に入れ方によって、'}はじめから付いている事があります。どれが付くか・値はランダムで、下は<b>報告された候補と幅</b>です（全部が一度に付くわけではありません）。`
    : x.k === 'mgw' ? 'メイジャンの試練を進めると、毎回同じ値が付きます。下は、この装備のまま進められる<b>最後の試練</b>の値です。'
    : x.k === 'tor' ? `三国にいる「Suspicious Elvaan」などのNPCに${tonic}を渡して強化します（モンストロス・プレッジ）。Type A〜Cは選ぶ方式で、付くのは選んだ1つの分です。下は<b>ランク15（最大）</b>の値です。` : '過去世界のクエスト「とある契約」で付けられます。どれが付くか・値はランダムで、下は<b>これまでに報告された候補と幅</b>です（全部が一度に付くわけではありません）。');
  for (const [id, x] of S3) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-s3">オーグメント（${S3T[x.k]}）</h2><p class="note">${s3P(x)}元データ：${x.no ? FFO(iname(id), ffoU(x.no)) + (x.w ? `。用語辞典に数字が無い性能の幅は、${WSRC}に報告された物` : '') : `${WSRC}を日本語の表記に直した物（ほかの資料とは照らせていません）`}。<a href="${BASE}augment.html#small">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">${x.k === 'tor' ? '選ぶ型' : x.k === 'sel' ? '選び方' : x.k === 'mgw' ? '最後の試練' : '付き方'}</div><div class="c-fx">オーグメント</div></div>${x.g.map(([t, l]) => `<div class="r"><div class="c-n"><b>${t || (x.k === 'sel' ? '2つ選ぶ' : 'ランダム')}</b></div><div class="c-fx">${chips(l)}</div></div>`).join('')}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // アルビオン・スカームの装備41品（12/25・tools/augwiki/alluvion.mjs）。石の種類ごとの最高値。ids＝品番 → [表の番号, 武器のＤの上限]
  const al = Object.entries(AL.ids).map(([id, x]) => [+id, ...x]).filter(([id]) => items.get(id)), alStone = new Map([...items.values()].filter(x => /^(鋭い|細い|薄い|丸い)(白|緑|黒)石(\+2)?$/.test(x.ja || '')).map(x => [x.ja, x.id]));
  const alSt = n => { const i = alStone.get(n + '+2') || alStone.get(n); return i ? ilink(i) : esc(n); };
  const alT = (g, d) => `<div class="tbl augp"><div class="r h"><div class="c-n">渡す石</div><div class="c-fx">付くオーグメントの候補（最高値）</div></div>${Object.entries(AL.g[g].s).map(([st, l]) => `<div class="r"><div class="c-n"><b>${alSt(st)}</b></div><div class="c-fx">${chips(d && /^(鋭い|細い)黒石$/.test(st) ? ['Ｄ+' + d, ...l] : l)}</div></div>`).join('')}</div>`;
  const alP = '西アドゥリン（J-10）のNPC「Divainy-Gamainy」に石を渡し、手数料をO.フラッグメントで払うと付きます。どれが付くか・値はランダムで、石の種類によって付く性能が変わります。下は<b>石ごとの、候補の最高値</b>です（全部が一度に付くわけではありません。別の石や、上位の効果が付く場合もあります）。';
  const alY = 'ヨリウム装備の「飛命+20 飛攻+20」は、単独の値（+10）より大きく、元データの書き間違いかもしれません。';
  for (const [id, g, d] of al) {
    pageHtml.set(id, (pageHtml.get(id) || '') + `<h2 id="aug-al">オーグメント（アルビオン・スカーム・石ごとの最高値）</h2><p class="note">${alP}${g < 5 ? `この表は、${esc(AL.g[g].n)}の5部位に共通です。` : g < 7 ? `Ｄの上限はこの武器の値で、ほかは${esc(AL.g[g].n)}に共通です。` : ''}${g === 0 ? alY : ''}元データ：${g < 5 ? FFO('アルビオン・スカーム防具', AL.arm) : FFO('アルビオン・スカーム武器', AL.wep)}。<a href="${BASE}augment.html#alluvion">オーグメント一覧で見る</a></p>${alT(g, d)}`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  // 鍵の箱・NM・アビセアで、はじめから付いて出る古い装備（12/25・tools/augwiki/keys.mjs）。ほかの節が既にある品は出さない。g が無い品は、値が分からない物
  const KY = Object.entries(KJ).map(([id, x]) => [+id, x]).filter(([id]) => items.get(id) && !pageHtml.has(id)), kyV = KY.filter(([, x]) => x.g), kyN = KY.filter(([, x]) => !x.g);
  for (const [id, x] of kyV) {
    pageHtml.set(id, `<h2 id="aug-key">オーグメント（鍵の箱やNMなどから出る物に付く・報告された最大の値）</h2><p class="note">店売りや合成の物ではなく、下の所から出た物に、はじめから付いている事があります。どれが付くか・値はランダムで、下は<b>候補ごとの、報告された最大の値</b>です（全部が一度に付くわけではありません。「-」は下がる性能）。元データ：${WSRC}を日本語の表記に直した物（ほかの資料とは照らせていません。NMの名前は英語のまま）。${x.m ? `読み取れない候補が${x.m}つあり、省いています。` : ''}<a href="${BASE}augment.html#keys">オーグメント一覧で見る</a></p><div class="tbl augp"><div class="r h"><div class="c-n">出る所</div><div class="c-fx">付くオーグメントの候補（最大）</div></div>${x.g.map(([h, l]) => `<div class="r"><div class="c-n"><b>${h ? esc(h) : '—'}</b></div><div class="c-fx">${chips(l)}</div></div>`).join('')}</div>`);
    if (!byItem.has(id)) byItem.set(id, null);
  }
  for (const [id] of kyN) pageHtml.set(id, '<h2 id="aug-none">オーグメント（値は未確認）</h2><p class="note">オーグメントが付く事がある装備です。付く性能と値は、載せてよい元データで確かめられていないので出していません。ご存じの方は、ページの下の「要望・修正・改善を送る」から教えてください。</p>');
  if (unknown.size) console.log('オーグメント：日本語にできなかった性能名', [...unknown].map(([k, v]) => `${k}×${v}`).join('・'));

  // 早見表：付け方ごとに、だれに・どこで・何を渡すか（2026-12-25。それまでは長い文の塊だった）。書いてある事は、下の節と装備ページの説明と同じ
  const gRow = (id, name, n, t) => `<div class="r"><div class="c-n"><a href="#${id}">${name}</a><small>${n.toLocaleString()}品</small></div><div class="c-fx">${t}</div></div>`;
  const gT = (h, rows) => `<h2>${h}</h2><div class="tbl foods"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付け方</div></div>${rows.join('')}</div>`;
  const guide = gT('NPCに頼んで付ける・強化する', [
    gRow('nolan', 'ニビルの武器・エスカイト・ヴァニヤ・免罪装備など', nol.length + NS.length, `<b>Nolan</b>（ノーグ I-7）に${liq}。Type A〜Dから1つ選び、ランク15まで上げる`),
    gRow('oseem', '醴泉島のオディシア・ヘルクリアなど', oseem.length, `<b>Oseem</b>（ノーグ I-7）に${[9210, 9211, 9212, 9062].map(i => ilink(i)).join('・')}（1日6回までは無料でも付く）。付く性能と値はランダム`),
    gRow('oboro', 'ジョブ専用の武器と首など', obo.length + obJ.length, '<b>Oboro</b>（ジュノ港）に頼む。渡す物は装備の組ごとに違う（装備のページに書いています）。ランク15〜25まで上げる'),
    gRow('divainy', 'スカームの武器と防具', dgv.length, `<b>Divainy-Gamainy</b>（西アドゥリン J-10）に${[3954, 4033, 3951].map(i => ilink(i)).join('・')}と同盟戦績。付く性能と値はランダム`),
    gRow('alluvion', 'アルビオン・スカームの装備', al.length, '<b>Divainy-Gamainy</b>（西アドゥリン J-10）に、鋭い・細い・薄い・丸い石（白・緑・黒）と同盟戦績。石の種類で候補が変わる'),
    gRow('air', 'メナスインスペクターの装備', air.length, `<b>Benjamien</b>（西アドゥリン J-10）に${airL}。Type A〜Cから1つ選び、ランク15まで上げる`),
    gRow('hw', 'ワークスグリースで付ける装備', hw.length, `<b>Heemo-Weemo</b>（西アドゥリン J-10）に${hwL}と同盟戦績2,000。いつも同じ値が付く`),
    gRow('naakual', '七支公の装備', nk.length, '<b>Prah Janimhar</b>（西アドゥリン J-9）で、だいじなもの「七宝」を使う。2つ選べる'),
    gRow('jse', 'ジョブのマント（インカージョン）', jseG.length, `<b>Detrovio</b>（西アドゥリンのINV.ワークス）に${ilink(9049)}と同盟戦績。付く性能と値はランダム`),
    gRow('cape', 'ジョブマント（アンバスケード）', cape.length, `<b>Gorpa-Masorpa</b>（マウラ G-9）に${C.mats.map(m => ilink(m.item)).join('・')}。素材ごとに性能を1つずつ選べる`),
    gRow('unity', 'ユニティで強化する装備', uni.length, `<b>ユニティ・コンコードのNPC</b>（三国・西アドゥリン）に${[4086, 4087, 4088].map(i => ilink(i)).join('・')}のどれかとユニティポイント。ランク15まで上げる`),
    gRow('absolved', 'ホープ・トラスト・ブレーブ・ジャスト・慈悲の防具（リンバス）', abE.length, `<b>Temenos Furnace・Apollyon Furnace</b>（テメナス・アポリオンの入口）で、${[10001, 10002, 10003, 10004, 10005].map(i => ilink(i)).join('・')}のどれか（系統で決まる）と粒子を使う。ランク30まで上げる`),
    gRow('auge', 'アウゲー・ダデュコ・テロパノなどの武器（リンバス）', agE.length, `<b>Temenos Furnace・Apollyon Furnace</b>（テメナス・アポリオンの入口）で、${byJa('五光の輝石')}と粒子を使う。ランク30まで上げる`),
    gRow('limbus', 'リンバスの耳・指・背の装備', lim.length, `<b>Temenos Furnace・Apollyon Furnace</b>（テメナス・アポリオンの入口）に${ilink(9999)}か${ilink(10000)}。ランク30まで上げる`),
  ]) + gT('戦い・錬成・試練で付ける', [
    gRow('odyssey', 'オデシーの装備', ody.length, 'シェオル ジェールのNMと戦って貯まるポイント（RP）で、ランク30まで上げる'),
    gRow('abd', 'ヴォイドウォッチの防具', abd.length, `錬成（皆伝）で${ilink(3558)}と合わせる。付く性能は決まっている`),
    gRow('syn', '免罪装備・四神の装備', syn.length, '錬成で、免罪符の断片か印章の欠片と合わせる。付く性能と値はランダム'),
    gRow('magian', '武器（段ごとの値）', weapons.length, 'メイジャンの試練を進める。毎回同じ値が付く'),
    gRow('magian2', '武器と首（道すじが多い物）', mg2.length, 'メイジャンの試練を進める。選んだ道すじごとの仕上がり'),
    gRow('relic2', 'レリック装束+2', r2.length, 'メイジャンの試練を終えると付く'),
  ]) + gT('はじめから付いている', [
    gRow('relic', 'レリック装束（打ち直し品）', relN, 'どの段にも、決まった効果が付いている'),
    gRow('ear', 'ジョブピアス', ear.length, 'ソーティの「古びた小箱」から出る「？？？ピアス」を使うと、値がランダムで付いて手に入る'),
    gRow('dom', 'アビセアの討伐証と交換する防具', dom.length, '「Dominion Tactician」と交換した時に、1〜3つ付いている事がある'),
    gRow('sr', 'シニスターレインの報酬', srG.length, '報酬で、付いた物を選べる事がある'),
    gRow('pyxis', 'アビセアの箱から出る装備', px.length, '頑丈な箱から出た時に、候補の中からいくつか付いている'),
    gRow('small', 'そのほか', S3.length + kyV.length, '追加シナリオの防具・アロイトニックの首・「とある契約」の武器・鍵の箱などの古い装備'),
  ]);

  const rel = 'augment.html';
  const html = head(`オーグメント一覧｜付けるNPC・渡す物と最大の値（Nolan・Oboro・Oseem・オデシーなど）｜${SITE_SHORT}`,
    `FF11のオーグメントのうち、オデシーの装備${ody.length}品のランク30の値と、ノーグのNolanで強化する装備${nol.length + NS.length}品・ユニティで強化する装備${uni.length}品のランク15の値と、ジュノ港のOboroで強化する装備${obo.length + obJ.length}品の最大ランクの値と、西アドゥリンのDivainy-Gamainyで付ける装備${dgv.length}品の候補ごとの最大の値と、錬成で付ける装備${abd.length + syn.length}品の値と、ソーティのジョブピアス${ear.length}品の最大の値と、アンバスケードのジョブマント${cape.length}品に付けられる性能の最大の値と、西アドゥリンのBenjamienで強化する装備${air.length}品のランク15の値と、ワークスグリースで付ける装備${hw.length}品の値と、アビセアの討伐証と交換する防具${dom.length}品の候補ごとの最大の値と、ノーグのOseemで付ける醴泉島の装備${oseem.length}品・シニスターレインの報酬${srG.length}品・幻光結晶で付けるジョブのマント${jseG.length}品の候補ごとの最大の値と、レリック装束${relN + r2.length}品に付く効果と、リンバスで強化する装備${lim.length}品のランク30の値と、メイジャンの試練の報酬で決まって付く値（${weapons.length + mg2.length}品）と、アビセアの箱から出る装備${px.length}品の候補と幅。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › オーグメント</p><h1>オーグメント <span class="cnt">${pageHtml.size.toLocaleString()}品</span></h1>
<p class="lead">装備に付く追加の性能「オーグメント」を、付け方ごとにまとめています。<b>オーグメントを付けた装備は、競売・バザー・トレードに出せなくなります</b>（同じアカウントのキャラクターへの宅配は、できる物とできない物があります）。出しているのは、付く値の<b>最大</b>だけです。値を確かめられていない装備は、そのページに「未確認」と書いています。</p>
<p class="quick"><b>付けたい性能が決まっている時：</b><a href="${BASE}augstat.html">オーグメントの性能から装備を探す</a></p>
${guide}
<h2 id="odyssey">オデシーの装備をランク30まで強化した時（${ody.length}品）</h2>
<p>ニャメの防具はType A〜Dから1つを選ぶ方式、ほかは書いてある性能が全部付きます。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="od" placeholder="装備の名前・オーグメントで絞る（例：ニャメ、ストアTP）"></div>
<div class="tbl augo" id="od"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメント（最大）</div><div class="c-bt">ポイントを貯めるNM</div></div>
${ody.map(([id, w]) => w.p.map(([t, l], i) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}${i ? '' : `<small>${esc((items.get(id) || {}).en || '')}</small>`}</div><div class="c-fx">${t ? `<b>Type ${t}</b> ` : ''}${l.map(span).join(' ')}</div><div class="c-bt"><small class="nl">NM：</small>${esc(w.boss)}</div></div>`).join('')).join('')}</div>
<p class="note">この節の元データ：${WSRC}。性能名をゲーム内の日本語の表記に直しています。</p>
<h2 id="nolan">ノーグのNolanでランク15まで強化した時（${nol.length + NS.length}品）</h2>
<p>ノーグ（I-7）のNPC「Nolan」に${liq}を渡して強化します。どれもType A〜Dから1つを選ぶ方式です。${nol0.length ? `免罪装備のうち${nol0.length}品は、最大の値を確かめられていないので載せていません。` : ''}</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="nl" placeholder="装備の名前・オーグメントで絞る（例：ニビル、ストアTP）"></div>
<div class="tbl augo" id="nl"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメント（最大）</div></div>
${nol.map(([id, w]) => w.p.map(([t, l], i) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}${i ? '' : `<small>${esc((items.get(id) || {}).en || '')}</small>`}</div><div class="c-fx"><b>Type ${t}</b> ${l.map(x => span([x])).join(' ')}</div></div>`).join('')).join('')}${NS.map(([id, x]) => x.p.map(([t, l], i) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}${i ? '' : `<small>${esc((items.get(id) || {}).en || '')}</small>`}</div><div class="c-fx"><b>Type ${t}</b> ${nsV(l)}</div></div>`).join('')).join('')}</div>
<p class="note">この節の元データ：${WSRC}。FF11用語辞典のランク15の値と突き合わせ、違った所は用語辞典の値に合わせています。後ろの${NS.length}品（免罪装備）は、FF11用語辞典の一式の記事（${[...new Set(NS.map(x => x[1].no))].map(nsA).join('・')}）の値です。</p>
<h2 id="unity">ユニティでランク15まで強化した時（${uni.length}品）</h2>
<p>三国か西アドゥリンのユニティ・コンコードのNPCに、下の素材とユニティポイント30,000を渡して付け、同じ素材で強化します。書いてある性能が全部付きます。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="un" placeholder="装備の名前・オーグメント・素材で絞る（例：楯無、ストアTP）"></div>
<div class="tbl augo" id="un"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメント（最大）</div><div class="c-bt">強化の素材</div></div>
${uni.map(([id, w]) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}<small>${esc((items.get(id) || {}).en || '')}</small></div><div class="c-fx">${w.p[0][1].map(span).join(' ')}</div><div class="c-bt"><small class="nl">素材：</small>${ilink(w.m)}</div></div>`).join('')}</div>
<p class="note">この節の元データ：${WSRC}。FF11用語辞典のランク15の値と突き合わせ、違った3品は用語辞典の値に合わせています。</p>
<h2 id="oboro" data-a="ジョブ首の強化・ジョブ首強化・JSE首の強化・JSE首強化・ジョブ専用首の強化">ジュノ港のOboroで最大ランクまで強化した時（${obo.length + obJ.length}品）</h2>
<p>デュナミス～ダイバージェンス～のジョブ専用の武器と首、WSのダメージが付く武器などです。Type A〜Cがある物は1つを選ぶ方式、無い物は書いてある性能が全部付きます。「メイン」と書いた物は、メインウェポンに装備した時だけ有効です。${obo0.length ? `首のうち${obo0.length}品は、最大の値を確かめられていないので載せていません。` : ''}</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="ob" placeholder="装備の名前・オーグメントで絞る（例：クロセアモース、ストアTP）"></div>
<div class="tbl augo" id="ob"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメント（最大）</div><div class="c-bt">最大ランク</div></div>
${obo.map(([id, w]) => w.p.map(([t, l], i) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}${i ? '' : `<small>${esc((items.get(id) || {}).en || '')}</small>`}</div><div class="c-fx">${t ? `<b>Type ${t}</b> ` : ''}${l.flat().map(x => span([x])).join(' ')}</div><div class="c-bt"><small class="nl">最大：</small>ランク${w.r}${w.m ? '・メイン' : ''}</div></div>`).join('')).join('')}${obJ.map(([id, l]) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}<small>${esc((items.get(id) || {}).en || '')}</small></div><div class="c-fx">${setV(l)}</div><div class="c-bt"><small class="nl">最大：</small>ランク15</div></div>`).join('')}</div>
<p class="note">この節の元データ：${WSRC}。FF11用語辞典の同じランクの値と突き合わせ、違った所と元データに値が無い所は用語辞典の値に合わせています。首のうち元データに値が無い${obo.filter(([, w]) => w.s).length}品は、<a href="https://wiki.ffo.jp/" rel="noopener" target="_blank">FF11用語辞典</a>の値です（転載・改変・引用が自由な文章として公開されている物で、この分も同じ条件で使えます）。ジョブ専用装備の${obJ.length}品は${obA}の値です。「値は未確認」は、付く事だけが元データにある性能です。</p>
<h2 id="divainy">西アドゥリンのDivainy-Gamainyで付ける時（${dgv.length}品）</h2>
<p>スカームの武器・防具などに、西アドゥリン（J-10）のNPC「Divainy-Gamainy」へ霊石と同盟戦績（ベヤルド）を渡して刻む「アーケイン・グリプト」です。どれが付くか・値はランダムで、下は<b>付く時の最大の値</b>です。1枠目は必ず付き、2枠目・3枠目は候補の中からどれかが付く（付かない事もある）物です。+1・+2の石ほど大きい値が付きやすくなります。石は渡した時に無くなります。同じ色の霊石で付け直すと前の分は上書きされ、違う色の分は残ります。装備をトランスミュートすると、付けた分は消えます。${dgv0.length ? `ほかに${dgv0.length}品は、付く値を確かめられていないので載せていません。` : ''}霊石の集め方は<a href="${BASE}skirmish.html#reiseki">スカームの進め方</a>にあります。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="dv" placeholder="装備の名前・オーグメント・石で絞る（例：ストアTP、黒霊石）"></div>
<div class="tbl augo" id="dv"><div class="r h"><div class="c-n">装備</div><div class="c-fx">候補（最大の値）</div><div class="c-bt">渡す石</div></div>
${dgv.map(([id, x]) => x.g.map((l, i) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}${i ? '' : `<small>${esc((items.get(id) || {}).en || '')}</small>`}</div><div class="c-fx"><b>${DGS[i]}</b> ${setV(l)}</div><div class="c-bt"><small class="nl">石：</small>${ilink(x.m)}</div></div>`).join('')).join('')}</div>
<p class="note">この節の元データ：<a href="https://wiki.ffo.jp/" rel="noopener" target="_blank">FF11用語辞典</a>の、それぞれの装備の記事にある「上限と下限」の表（転載・改変・引用が自由な文章として公開されている物です）。ハゴンデスの「飛攻」「飛命」だけは${WSRC}。</p>
<h2 id="naakual">七支公の装備に、七宝で付ける時（${nk.length}品）</h2>
<p>${nkP}</p>
<p><b>武器</b>：${nk.filter(x => x[1] === 'w').map(([id]) => ilink(id)).join('・')}（「飛命+30」は遠隔武器だけ）</p>
${nkT('w', true)}
<p><b>防具</b>：${nk.filter(x => x[1] === 'a').map(([id]) => ilink(id)).join('・')}</p>
${nkT('a')}
<p class="note">この節の元データ：${nkA}（転載・改変・引用が自由な文章として公開されている物です）。</p>
<h2 id="abd">錬成でアブダルスコアを合わせて付ける時（${abd.length}品）</h2>
<p>ヴォイドウォッチの防具（ラブン・フギン・天龍・パエアン・イアソ・スプリナなど）に、錬成（皆伝）で${ilink(3558)}を合わせて付ける分です。付く性能は装備ごとに1つで決まっていて、下は<b>一番大きい時の値</b>です（錬成の結果がHQでないと、少し小さい値になる事があります）。付けたオーグメントは、錬成（名取）でその装備だけを入れると外せます。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="ab" placeholder="装備の名前・オーグメントで絞る（例：天龍、ヘイスト）"></div>
<div class="tbl augo" id="ab"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメント（最大）</div><div class="c-bt">アブダルスコア</div></div>
${abd.map(([id, w]) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}<small>${esc((items.get(id) || {}).en || '')}</small></div><div class="c-fx">${w.p[0][1].map(span).join(' ')}${w.w ? ' <small class="nl">（辞典では未確認）</small>' : ''}</div><div class="c-bt"><small class="nl">数：</small>${w.n}個</div></div>`).join('')}</div>
<p class="note">この節の元データ：${WSRC}。FF11用語辞典の錬成レシピの値と突き合わせ、${abd.filter(([, w]) => !w.w).length}品は一致（違った1品は用語辞典の値に合わせています）。「辞典では未確認」の${abd.filter(([, w]) => w.w).length}品は、用語辞典に値が無く、元データだけが根拠です。アブダルスコアの数は用語辞典のレシピに合わせています。</p>
<h2 id="syn">錬成で免罪符の断片・印章の欠片を合わせて付ける時（${syn.length}品）</h2>
<p>免罪装備とシャドウ・バルキリーの防具には免罪符の断片、玄武・青龍・朱雀・白虎・麒麟の装備には印章の欠片を、錬成で合わせて付けます。NQで1つ、HQで最大3つです。どれが付くか・値はランダムで、下は<b>これまでに報告された中で一番大きい値</b>です（ゲームの中の上限と確かめた物ではありません）。「HQ」は結果がHQなら必ず付く性能、「候補」はほかに付く事がある性能、「共通」はどの欠片でも付く事がある性能、「辞典」はFF11用語辞典が上位の装備とまとめて書いている一覧です。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="sy" placeholder="装備の名前・オーグメント・素材で絞る（例：二刀流、神木）"></div>
<div class="tbl augo" id="sy"><div class="r h"><div class="c-n">装備</div><div class="c-fx">候補（報告された最大の値）</div><div class="c-bt">合わせる素材</div></div>
${syn.map(([id, w]) => [...w.p.map(([g, l]) => [synG(g, 1), l.map(span).join(' '), /^\d/.test(g) ? ilink(+g) : synMat(w)]), ...(w.d ? [['辞典', w.d[2].map(x => span([x])).join(' '), synMat(w)]] : [])].map(([g, h, m], i) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}${i ? '' : `<small>${esc((items.get(id) || {}).en || '')}</small>`}</div><div class="c-fx"><b>${/^<a/.test(g) ? '欠片別' : g}</b> ${h}</div><div class="c-bt"><small class="nl">素材：</small>${m}</div></div>`).join('')).join('')}</div>
<p class="note">この節の元データ：${WSRC}。性能名を日本語の表記に直しています。FF11用語辞典の錬成レシピの一覧とも突き合わせ、1品だけの記事がある${syn.filter(([, w]) => w.f).length}品は大きい方の値に合わせました。「辞典」は<a href="https://wiki.ffo.jp/" rel="noopener" target="_blank">FF11用語辞典</a>の値で、元の装備と上位の装備のどちらの値かは分かりません。「値は未確認」は、付く事だけが元データにある性能です。</p>
<h2 id="ear">ソーティのジョブピアスに付いている物（${ear.length}品）</h2>
<p>ソーティの「古びた小箱」から出る「？？？ピアス」（侍・忍は「？？？耳飾り」）を使うと、オーグメントが付いた状態で手に入ります。付く性能は装備ごとに決まっていて、値だけがランダムです。下は<b>一番大きい時の値</b>です。どれも<b>右耳に着けた時だけ</b>働きます。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="er" placeholder="装備の名前・オーグメントで絞る（例：ボイイ、ストアTP、+2）"></div>
<div class="tbl augo" id="er"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメント（最大）</div><div class="c-bt">ランク</div></div>
${ear.map(([id, w]) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}<small>${esc((items.get(id) || {}).en || '')}</small></div><div class="c-fx">${w.p[0][1].map(span).join(' ')}</div><div class="c-bt"><small class="nl">ランク：</small>${rank(w.q)}</div></div>`).join('')}</div>
<p class="note">この節の元データ：${WSRC}。FF11用語辞典の表と突き合わせ、違った${ear.filter(([, w]) => w.f).length}品は用語辞典の値に合わせています（元データの値は、その装備のページに書いています）。</p>
<h2 id="cape">アンバスケードのジョブマントに付ける物（${cape.length}品）</h2>
<p>${capeP}付けた性能は、素材を渡し直すか${ilink(9225)}で別の性能に変えられます。${ilink(9225)}なら、上げた値のまま1つだけ変えられます。素材を渡し直すと、その素材で付けた性能は最初からになり、使った素材は戻りません（ほかの素材の分は残ります）。</p>
${capeT('cp')}
<p>選べる性能は、どのジョブのマントも同じです：${cape.map(id => `${esc(C.ids[id])} ${ilink(id)}`).join('・')}</p>
<p class="note">この節の元データ：${FSRC}。素材5つの記事の表とも突き合わせ、全部一致しています。元データの表に合わせて「%」は付けていません。</p>
<h2 id="air">Benjamienでランク15まで強化した時（${air.length}品）</h2>
<p>西アドゥリン（J-10）のNPC「Benjamien」に${airL}を渡して強化します。メナスインスペクターの装備で、どれもType A〜Cから1つを選ぶ方式です。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="ai" placeholder="装備の名前・オーグメントで絞る（例：シャディ、ストアTP）"></div>
<div class="tbl augo" id="ai"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメント（最大）</div></div>
${air.map(([id, w]) => w.p.map(([t, l], i) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}${i ? '' : `<small>${esc((items.get(id) || {}).en || '')}</small>`}</div><div class="c-fx"><b>Type ${t}</b> ${airV(l)}${(w.w || '').includes(t) ? ' <small class="nl">用語辞典では未確認</small>' : ''}</div></div>`).join('')).join('')}</div>
<p class="note">この節の元データ：${WSRC}。FF11用語辞典の値と突き合わせ、違った所は用語辞典に合わせています。${air.filter(([, w]) => w.s).map(([id]) => ilink(id)).join('・')}は、用語辞典だけが根拠です。</p>
<h2 id="hw">ワークスグリースで付ける装備（${hw.length}品）</h2>
<p>西アドゥリン（J-10）のNPC「Heemo-Weemo」に、装備と${hwL}を渡すと付きます。付くのは、装備ごとに決まった値です。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="hg" placeholder="装備の名前・オーグメントで絞る（例：カリエイ、MP）"></div>
<div class="tbl augo" id="hg"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメント</div></div>
${hw.map(([id, w]) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}<small>${esc((items.get(id) || {}).en || '')}</small></div><div class="c-fx">${airV(w.p[0][1])}${w.w ? ' <small class="nl">用語辞典では未確認</small>' : ''}</div></div>`).join('')}</div>
<p class="note">この節の元データ：${WSRC}。「未確認」の印が無い物は、FF11用語辞典の値とも同じです。</p>
<h2 id="dom">アビセアの討伐証と交換する防具（${dom.length}品）</h2>
<p>アビセアの覇者エリアの「Dominion Tactician」に、ドミニオンの討伐証を渡すともらえる防具です。候補のうち1〜3つが、ランダムに付いています。値は、候補ごとの報告された中の最大です。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="dm" placeholder="装備の名前・オーグメントで絞る（例：スプライ、二刀流）"></div>
<div class="tbl augo" id="dm"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメントの候補（1〜3つ・最大）</div><div class="c-bt">交換する物</div></div>
${dom.map(([id, w]) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}<small>${esc((items.get(id) || {}).en || '')}</small></div><div class="c-fx">${w.p[0][1].map(span).join(' ')}${w.w === '1' ? ' <small class="nl">用語辞典では未確認</small>' : ''}</div><div class="c-bt"><small class="nl">交換：</small>${TRO[w.b]}の討伐証</div></div>`).join('')}</div>
<p class="note">この節の元データ：${WSRC}。FF11用語辞典に値がある物は突き合わせ、大きい方を載せています。「値は未確認」は、付く事だけが元データにある性能です。</p>
<h2 id="alluvion">アルビオン・スカームの装備（${al.length}品）</h2>
<p>${alP}石の集め方は<a href="${BASE}skirmish.html#stone">スカームの進め方</a>にあります。</p>
${AL.g.map((g, i) => `<details><summary><b>${esc(g.n)}</b></summary><p>${al.filter(x => x[1] === i).map(([id, , d]) => ilink(id) + (d ? `<small class="nl">（Ｄ+${d}）</small>` : '')).join('・')}</p>${alT(i, 0)}</details>`).join('\n')}
<p class="note">この節の元データ：${FFO('アルビオン・スカーム防具', AL.arm)}・${FFO('アルビオン・スカーム武器', AL.wep)}（転載・改変・引用が自由な文章として公開されている物で、この欄も同じ条件で使えます）。武器の後ろのかっこは、Ｄの上限です（鋭い黒石か細い黒石）。${alY}</p>
<h2 id="oseem" data-a="ダークマターオーグメント・ダークマターのオーグメント">ノーグのOseemで付ける醴泉島の装備（${oseem.length}品）</h2>
<p>${osHow}</p>
<p class="note">${osNote}</p>
<h3>防具（${osA.length}品に共通）</h3>
<p>${osA.map(([id]) => ilink(id)).join('・')}</p>
${osT('a', 0, 0)}
<h3>武器（${osW.length}品に共通）</h3>
<p>${osW.map(([id]) => ilink(id)).join('・')}</p>
${osT('w', -1, 0)}
<p class="note">この節の元データ：${OSRC}（転載・改変・引用が自由な文章として公開されている物で、この欄も同じ条件で使えます）。「ペット:命中+25 飛命+25」は、元データでは「命中&amp;飛攻」ですが、有志が公開しているデータの組（命中と飛命）に合わせて直しています。${ilink(20505)}には「ペット:攻」は付きません。</p>
<h2 id="sr">シニスターレインの報酬に付く（${srG.length}品）</h2>
<p>${srP}</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="srt" placeholder="装備の名前・オーグメントで絞る（例：サムヌー、リフレシュ）"></div>
${ffoT(srG, 'srt')}
<h2 id="jse">幻光結晶で付けるジョブのマント（${jseG.length}品）</h2>
<p>${jseP}</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="jst" placeholder="マントの名前・オーグメントで絞る（例：ヨカゼ、ストアTP）"></div>
${ffoT(jseG, 'jst')}
<p class="note">この2つの節の元データ：<a href="https://wiki.ffo.jp/" rel="noopener" target="_blank">FF11用語辞典</a>の装備ごとの記事（転載・改変・引用が自由な文章として公開されている物で、この欄も同じ条件で使えます）。FFXIclopedia に値がある物は突き合わせています。</p>
<h2 id="relic">レリック装束にはじめから付いている（${RL.set.length}種類・${relN}品）</h2>
<p>レリック装束の打ち直し品は、どの段（+1〜+4 も）にも同じオーグメントが、はじめから付いています。「1段」は、メリットポイントの1段階です。</p>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="rlt" placeholder="装備の名前・効果で絞る（例：ビフ、効果時間）"></div>
<div class="tbl augo" id="rlt"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付いているオーグメントと効果</div></div>
${RL.set.map((x, n) => { const l = rel5[n].map(id => [id, +(/\+(\d)$/.exec((items.get(id) || {}).en || '') || [, 0])[1]]).sort((p, q) => p[1] - q[1]); return `<div class="r" data-id="${l[0][0]}"><div class="c-n">${ilink(l[0][0])}<small>${l.slice(1).map(([id, q]) => `<a href="${BASE}item/${id}.html">+${q}</a>`).join(' ')}</small></div><div class="c-fx"><b>${x.a.map(esc).join('・')}</b> ${relE(x)}</div></div>`; }).join('')}</div>
<p class="note">この節の元データ：名前は<a href="https://wiki.ffo.jp/" rel="noopener" target="_blank">FF11用語辞典</a>の装備ごとの記事、効果の説明は${WSRC}を日本語にした物です（一部は、打ち直す前の+2 の用語辞典の記事から）。</p>
<h2 id="relic2">打ち直す前のレリック装束+2 にメイジャンの試練で付く（${r2.length}品）</h2>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="r2t" placeholder="装備の名前・効果で絞る（例：ＳＣ、クリティカル）"></div>
<div class="tbl augo" id="r2t"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメントと効果</div><div class="c-bt">試練</div></div>
${r2.map(([id, x]) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}<small>${esc((items.get(id) || {}).en || '')}</small></div><div class="c-fx"><b>${x.a.map(esc).join('・')}</b> ${relE(x)}</div><div class="c-bt"><small class="nl">試練：</small>${x.tr}</div></div>`).join('')}</div>
<h2 id="limbus">リンバスの装備をランク30まで強化した時（${lim.length}品）</h2>
<p>テメナスとアポリオンの入口のNPCに、${ilink(9999)}か${ilink(10000)}と一緒に渡して強化します。書いてある性能が全部付きます。</p>
<div class="tbl augo"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメント（ランク30）</div></div>${lim.map(([id, x]) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}<small>${esc((items.get(id) || {}).en || '')}</small></div><div class="c-fx">${limV(x)}</div></div>`).join('')}</div>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="mg" placeholder="武器の名前・オーグメントで絞る（例：攻、ストアTP）"></div>
<h2 id="absolved">リンバスの免罪防具をランク30まで強化した時（${abE.length}品）</h2>
<p>${abP('系統ごとの輝石')}どの部位も、同じ系統の3つの段で値は同じです。</p>
<div class="tbl augo"><div class="r h"><div class="c-n">装備（3つの段）</div><div class="c-fx">付くオーグメント（最大）</div><div class="c-bt">使う輝石</div></div>${abE.filter((x, i) => i % 3 === 0).map(([id, x]) => `<div class="r" data-id="${id}"><div class="c-n">${[id, id + 1, id + 2].map(i => ilink(i)).join('<br>')}</div><div class="c-fx">${setV(x.l)}${x.un ? '<small class="nl">（魔攻と契約の履行ダメージは未確認の値）</small>' : ''}</div><div class="c-bt">${ilink(x.m)}</div></div>`).join('')}</div>
<p class="note">この節の元データ：${abE.filter((x, i) => i % 15 === 0).map(([id, x]) => abA(id, x)).join('・')}（転載・改変・引用が自由な文章として公開されている物です）。</p>
<h2 id="auge">アウゲー・ダデュコ・テロパノなどの武器（リンバス・${agE.length}品）</h2>
<p>${agP}${agE.length}品のうち${agE.filter(([, x]) => x.r === 30).length}品はランク30の値、${agE.filter(([, x]) => x.r >= 10 && x.r < 30).length}品は記録のある途中のランクの値です。残りは、まだ値を確かめられていません：${agE.filter(([, x]) => x.r < 10).map(([id]) => ilink(id)).join('・')}</p>
<div class="tbl augo"><div class="r h"><div class="c-n">装備</div><div class="c-fx">付くオーグメント</div><div class="c-bt">ランク</div></div>${agV.map(([id, x]) => `<div class="r" data-id="${id}"><div class="c-n">${ilink(id)}<small>${esc((items.get(id) || {}).en || '')}</small></div><div class="c-fx">${setV(x.l)}</div><div class="c-bt">${agR(x)}</div></div>`).join('')}</div>
<p class="note">この節の元データ：<a href="https://wiki.ffo.jp/html/40157.html" rel="noopener" target="_blank">FF11用語辞典「アウゲー武器」</a>と、それぞれの装備の記事（転載・改変・引用が自由な文章として公開されている物です）。</p>
<h2 id="magian">メイジャンの試練で固定で付く（${weapons.length}武器）</h2>
<p>試練を最後まで進めた時の、一番強いオーグメントだけを出しています（途中の段の値は省いています）。</p>
<div class="tbl aug" id="mg"><div class="r h"><div class="c-n">武器</div><div class="c-lv">最後の試練</div><div class="c-fx">付くオーグメント（最大）</div><div class="c-bt">はじめに持ち込む物</div></div>
${weapons.map(([id, l]) => maxOf(l).map((t, i) => { const [n, first] = steps(t); return `<div class="r" data-id="${id}"><div class="c-n">${i ? '<span class="nl">〃</span>' : ilink(id) + `<small>${esc((items.get(id) || {}).en || '')}</small>`}</div><div class="c-lv">${t.no}<small class="nl">（全${n}段）</small></div><div class="c-fx">${MAX}${augList(t.rew.augs)}</div><div class="c-bt">${first.req.id ? ilink(first.req.id) + (first.req.augs.length ? ` <small>（${augList(first.req.augs)}）</small>` : '') : '<span class="nl">—</span>'}</div></div>`; }).join('')).join('')}</div>
<h2 id="magian2">メイジャンの試練で付く・道すじが多い武器と首（${mg2.length}品）</h2>
<p>選ぶ道すじごとに、仕上がりの性能が違います。中身は、それぞれの装備のページに載せています（かっこの中は、道すじの数）。</p>
<p>${mg2.map(([id, x]) => `${ilink(id)}<small class="nl">（${x.r.length}）</small>`).join('・')}</p>
<h2 id="small">そのほか（${S3.length + kyV.length}品）</h2>
<p>中身は、それぞれの装備のページに載せています。</p>
<p><b>受け取る時に選べる物</b>：${s3('sel').map(([id]) => ilink(id)).join('・')}</p>
<p><b>アロイトニックで強化する首</b>：${s3('tor').map(([id]) => ilink(id)).join('・')}</p>
<p><b>クエスト「とある契約」の武器</b>：${s3('con').map(([id]) => ilink(id)).join('・')}</p>
<p id="keys"><b>鍵の箱・NM・アビセアで出る古い装備</b>：${kyV.map(([id]) => ilink(id)).join('・')}</p>
<p><b>箱・鍵・クエストで出る物</b>：${s3('misc').map(([id]) => ilink(id)).join('・')}</p>
<p><b>メイジャンの試練（資料が1つだけの物）</b>：${s3('mgw').map(([id]) => ilink(id)).join('・')}</p>
<p class="note">付く事は分かっていても、値を確かめられていない装備が${S4.length + kyN.length}品あります（それぞれのページに「未確認」と書いています）。</p>
<h2 id="pyxis">アビセアの箱で幅つきで付く（${px.length}品）</h2>
<p>候補のうちいくつかが付きます（どれが付くか・いくつになるかはランダム）。値は、付く時の最大の値です。</p>
<div class="tbl aug"><div class="r h"><div class="c-n">装備</div><div class="c-lv">エリア</div><div class="c-fx">候補（最大の値）</div></div>
${px.map(p => `<div class="r" data-id="${p.id}"><div class="c-n">${ilink(p.id)}<small>${esc((items.get(p.id) || {}).en || '')}</small></div><div class="c-lv">${esc(zone(p.zone))}</div><div class="c-fx">${MAX}${p.augs.map(x => `<span class="aug" title="${esc(range(x))}">${esc(ja(x[4], x[0]))}</span>`).join(' ')}</div></div>`).join('')}</div>
<p class="note">メイジャンの試練とアビセアの箱の元データ：有志が公開しているデータ。英語の表記を、ゲーム内の日本語の略し方（攻・飛攻・D・隔など）に置き換えています。字にマウスを乗せると元の英語が出ます。今のゲームと違う所があり得ます（試練の番号・回数は参考）。</p></main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  const home = tile(`${BASE}augment.html`, 'オーグメント', tr.length + px.length + ody.length + nol.length + NS.length + uni.length + obo.length + obJ.length, '強', 'ex');
  return { home, urls: [`${ORIGIN}/${rel}`], count: tr.length + px.length + ody.length + nol.length + NS.length + uni.length + obo.length + obJ.length, byItem, pageHtml };
}
