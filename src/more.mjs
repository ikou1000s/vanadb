// 装備以外：アイテム（全部）・だいじなもの・魔法・ウェポンスキル・アビリティ
// build.mjs から writeMore(ctx) で呼ぶ。返り値：トップに出す節（home）・サイトマップのURL（urls）
import { bgLink } from './bglink.mjs';
import { attachTwin } from './wikisynth.mjs';
import { enmityBadge, enmityAb } from './enmity.mjs';
import { spellMore } from './spellmore.mjs';
import { kiFx } from './kifx.mjs';
import { trustPage } from './trustpage.mjs';
import { matUse } from './matuse.mjs';
import { likeItems } from './likeitems.mjs';
import { scrollInfo } from './scrollinfo.mjs';
import { mapShop } from './mapshop.mjs';
import { fixQuests } from './quest_fix.mjs';
import { foodTop } from './foodtop.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
import { makeObtain, cutNote } from './obtain.mjs';
import { listLead, crystalGet } from './listlead.mjs'; import { blueTraitHtml } from './bluetrait.mjs'; import { songCount, ninTools } from './magicnotes.mjs';
import { raiseHtml } from './raising.mjs';
import { loadFurnishing, mogJa } from './furnishing.mjs';
import { writeWsPages, mbHtml, mbKind, writeMbPage } from './wspages.mjs';
import { smnAcq, smnTable } from './smnacq.mjs';
import { medFx, writeMedFx } from './medfx.mjs';
import { isCell, CELL_LINK } from './cells.mjs';
import { pupFx, writePupFx } from './pupfx.mjs';
import { writeAutoWs } from './autows.mjs';
import { loadPuppet, loadAutoSkills, PUP_EL, PUP_SLOT } from './puppet.mjs';

const ELEMENT_JA = { 0: '火', 1: '氷', 2: '風', 3: '土', 4: '雷', 5: '水', 6: '光', 7: '闇', 15: '—' };
const SC_JA = { Light: '光', Darkness: '闇', Fusion: '核熱', Fragmentation: '分解', Distortion: '湾曲', Gravitation: '重力', Transfixion: '貫通', Compression: '収縮', Liquefaction: '溶解', Scission: '切断', Reverberation: '振動', Impaction: '衝撃', Detonation: '炸裂', Induration: '硬化', Radiance: '極光', Umbra: '黒闇' };
const KI_JA = { 'Permanent Key Items': '永続的なだいじなもの', 'Temporary Key Items': '一時的なだいじなもの', 'Magical Maps': '地図', Mounts: 'マウント', 'Claim Slips': '預かり証（クレームスリップ）', Abyssea: 'アビセア', Voidwatch: 'ヴォイドウォッチ', 'Mog Garden': 'モグガーデン', 'Geas Fete': 'ギアスフェット', 'Active Effects': '効果中の物' };
const KI_KEY = { 'Permanent Key Items': 'permanent', 'Temporary Key Items': 'temporary', 'Magical Maps': 'maps', Mounts: 'mounts', 'Claim Slips': 'slips', Abyssea: 'abyssea', Voidwatch: 'voidwatch', 'Mog Garden': 'moggarden', 'Geas Fete': 'geasfete', 'Active Effects': 'effects' };
const SPELL_TYPES = [['WhiteMagic', 'white', '白魔法'], ['BlackMagic', 'black', '黒魔法'], ['SummonerPact', 'summon', '召喚魔法'], ['Ninjutsu', 'ninjutsu', '忍術'], ['BardSong', 'song', '歌'], ['BlueMagic', 'blue', '青魔法'], ['Geomancy', 'geo', '風水魔法'], ['Trust', 'trust', 'フェイス']];
const JA_TYPES = [['JobAbility', 'job', 'ジョブアビリティ'], ['PetCommand', 'pet', 'ペットコマンド'], ['CorsairRoll', 'roll', 'ファントムロール'], ['CorsairShot', 'shot', 'クイックドロー'],
  ['Samba', 'samba', 'サンバ'], ['Waltz', 'waltz', 'ワルツ'], ['Jig', 'jig', 'ジグ'], ['Step', 'step', 'ステップ'], ['Flourish1', 'flourish1', 'フラリッシュI'], ['Flourish2', 'flourish2', 'フラリッシュII'], ['Flourish3', 'flourish3', 'フラリッシュIII'],
  ['Scholar', 'stratagem', '戦術魔道書'], ['Rune', 'rune', 'ルーン'], ['Ward', 'ward', 'ワード'], ['Effusion', 'effusion', 'エフューズ'], ['BloodPactRage', 'bp-rage', '契約の履行：幻術'], ['BloodPactWard', 'bp-ward', '契約の履行：験術'], ['Monster', 'monster', 'モンストロス']];

export function writeMore(ctx) {
  const { items, desc, JOB_LIST, skills, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, equipById, synth, tile, VER, rxBadges, rxTags, lsb, nmUseHtml, acqHtml, acqText, acqShort, mapZs, gardenData, gardenFeed, SX, guildHtml, blogUses, zoneJaById } = ctx;
  // 種 → 与えるクリスタルの組み合わせごとの取れる物（栽培）
  const gardenBySeed = new Map(); for (const g of (gardenData || { garden: [] }).garden) { if (!gardenBySeed.has(g.seed)) gardenBySeed.set(g.seed, []); gardenBySeed.get(g.seed).push(g); }
  const furn = loadFurnishing(DATA);
  const pup = loadPuppet(DATA);
  const pfx = pupFx({ items, esc, BASE });
  // オートマトンの部品は、かばんに入る品（General）と、付けた後の部品（Automaton）が別の番号で、互いの案内が無かった → 正式な英語名（enl）が同じ組を結ぶ（2026-12-30・117組。略した英語名 en だけは9組で違う）
  const pupPair = new Map(); { const k = x => (x.enl || x.en || '').toLowerCase(), gen = new Map(); for (const x of items.values()) if (x.category === 'General') { const n = k(x); gen.set(n, gen.has(n) ? null : x.id); }
    for (const x of items.values()) if (x.category === 'Automaton') { const g = gen.get(k(x)); if (g && items.get(g).ja === x.ja) { pupPair.set(x.id, g); pupPair.set(g, x.id); } } }
  const pupPairHtml = id => { const o = pupPair.get(id); if (!o || !itemCatOf.has(o)) return ''; const a = t => `<a href="${BASE}item/${o}.html">${t}</a>`;
    return items.get(id).category === 'Automaton' ? `<p class="note">これはオートマトンに付けた後の部品のページです。手に入れる品と入手方法は ${a(`品物の「${esc(items.get(o).ja)}」`)} にあります。</p>`
      : `<p>オートマトンに付けられる部品です。属性・容量は ${a(`付けた後の部品「${esc(items.get(o).ja)}」`)} にあります。</p>`; };
  const mfx = medFx({ items, esc, BASE, ilink: x => ilink(x) });
  const autoSk = loadAutoSkills(DATA, items, esc, BASE, [...pup.by.keys()]);
  // ぶんどるで盗んだ時に敵に付く弱体（data/despoil.json・src/fetch_despoil.mjs）
  const despoil = new Map(); try { for (const [i, , ja] of JSON.parse(fs.readFileSync(path.join(DATA, 'despoil.json'), 'utf8')).list) despoil.set(i, ja); } catch { }
  const despoilHtml = id => despoil.has(id) ? `<h2>ぶんどるで盗むと</h2><p>シーフのジョブアビリティ「<a href="${BASE}ability/index.html">ぶんどる</a>」（レベル77・再使用5分）でこの品を盗むと、敵に<b>${esc(despoil.get(id))}</b>が付きます。ぶんどるで盗める品を持つ敵だけで、盗めなかった時は付きません。</p><p class="note">ぶんどるで弱体が付く品は ${[...despoil.keys()].filter(x => x !== id).map(x => `<a href="${BASE}item/${x}.html">${esc((items.get(x) || {}).ja || `#${x}`)}</a>`).join('・')} もあります。</p>` : '';
  const urls = [];
  const write = (rel, html) => { const f = path.join(SITE, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); urls.push(`${ORIGIN}/${rel}`); };
  const load = f => (fs.existsSync(path.join(DATA, f)) ? readLua(path.join(DATA, f)) : new Map());
  const keyItems = load('key_items.lua'), spells = load('spells.lua'), wss = load('weapon_skills.lua'), abils = load('job_abilities.lua');
  // 再詠唱：元のデータは64秒で一周していて、65秒が1秒、90秒が26秒になっている魔法がある。用語辞典・BG-Wiki・有志の公開データで確かめた値に直す（2026-12-25・src/recast_fix.json＝番号:[元の値, 正しい値]。元の値が変わったら直さない）
  // ファイナルスピア（665）は、有志の公開データだけ75秒で、用語辞典と BG-Wiki は11秒なので直していない
  { const F = JSON.parse(fs.readFileSync(path.join(DATA, '..', 'src', 'recast_fix.json'), 'utf8')); let n = 0; for (const [id, [a, b]] of Object.entries(F)) { const s = spells.get(+id); if (s && s.recast === a) { s.recast = b; n++; } } console.log('再詠唱の直し', n, '/', Object.keys(F).length); }
  // プレイヤーが覚えられない魔法（敵専用・使われていない段）：元のデータに使われていないジョブとLvが残っていて「黒魔道士Lv1」などと出ていたので外す（2026-12-26）。
  // 元のデータの unlearnable の印・巻物が無い・BG-Wiki の魔法の一覧に無い、の3つがそろった物だけ。印が消えた物は外さない。ディスペガ（360）とインパクト（503）は印があるが装備で使えるので入れない
  const NOLEARN = new Set([31, 34, 35, 40, 244, 256, 257, 342, 346, 349, 351, 356, 357, 358, 359, 361, 362, 407, 416].filter(id => spells.get(id)?.unlearnable));
  for (const id of NOLEARN) spells.get(id).levels = '';
  // 同じ種類・同じ名前で、覚えられる番号が別にある、覚えられない番号（スリプガ 363・スリプガII 364）。一覧とジョブの表に2行出ていたので、表には出さない（ページは残す）
  const DUPNO = new Set([...spells.values()].filter(s => s.unlearnable && s.ja && s.ja !== '.' && [...spells.values()].some(t => t !== s && t.ja === s.ja && t.type === s.type && !t.unlearnable)).map(s => s.id)); console.log('同じ名前の覚えられない番号', [...DUPNO].join('・'));
  console.log('覚えられない魔法のジョブとLvを外した', NOLEARN.size);
  const crumb = (...parts) => `<p class="crumb"><a href="${BASE}">トップ</a>${parts.map(p => ` › ${p}`).join('')}</p>`;
  const ffo = ja => `https://wiki.ffo.jp/search.cgi?CCC=%E6%84%9B&amp;Command=Search&amp;qf=${encodeURIComponent(ja)}&amp;order=match&amp;ffotype=title&amp;type=title`;
  const iname = id => (items.get(id) || {}).ja || `#${id}`;
  const ilink = id => (items.get(id) && (equipById.has(id) || itemCatOf.has(id)) ? `<a href="${BASE}item/${id}.html">${esc(iname(id))}</a>` : esc(iname(id)));
  const pager = (pages, cur, base) => pages > 1 ? `<nav class="pager">${Array.from({ length: pages }, (_, i) => i === cur ? `<b>${i + 1}</b>` : `<a href="${BASE}${base}${i ? '-' + (i + 1) : ''}.html">${i + 1}</a>`).join('')}</nav>` : '';
  const PAGE = 600;

  // ── 合成：作り方（結果→レシピ）と使い道（素材→結果）
  const madeBy = new Map(), usedIn = new Map();
  for (const r of synth) {
    for (const res of [r.result, ...r.hq]) if (res) { if (!madeBy.has(res)) madeBy.set(res, []); if (!madeBy.get(res).includes(r)) madeBy.get(res).push(r); }
    for (const [ing] of r.ings) { if (!usedIn.has(ing)) usedIn.set(ing, new Set()); usedIn.get(ing).add(r.result); }
  }

  // 重ねられる数。オートマトンに付けた後の番号は、元データの stack が 0（書いていない）で「スタックなし」と出ていた。持ち歩く品の番号の数を使い、対の無いヘッドとフレームは出さない（2026-12-27）
  const twinOf = attachTwin(items), stackB = (id, it) => { const n = it.stack || (items.get(twinOf.get(id)) || {}).stack || 0; return n > 1 ? `<span class="bd">スタック ${n}</span>` : n ? '<span class="bd">スタックなし</span>' : ''; };
  for (const [a, g] of twinOf) if (madeBy.has(g) && !madeBy.has(a)) madeBy.set(a, madeBy.get(g)); // 付けた後の番号のページにも、同じ品の作り方を出す

  // ── アイテム（装備以外）の分け方
  const scrollSpell = new Map(); // スクロールの英名 → 魔法
  for (const s of spells.values()) if (s.en && !DUPNO.has(s.id)) scrollSpell.set(s.en.toLowerCase(), s);
  const ITEM_CATS = [
    ['material', '合成素材', '素'], ['food', '食事（効果つき）', '食'], ['medicine', '薬品・使う物', '薬'], ['scroll', '魔法の巻物（スクロール）', '巻'],
    ['furnishing', '調度品', '調'], ['automaton', 'オートマトン', '機'], ['crystal', 'クリスタル', '晶'], ['maze', 'メイズモンガー', '迷'], ['other', 'その他のアイテム', '他'],
  ];
  const itemCatOf = new Map();
  // 外のウィキの入手方法（アイテムのページ用）
  let _obt = null;
  const obt = () => _obt || (_obt = makeObtain({ ROOT: path.join(DATA, '..'), DATA, items, esc, BASE, hasPage: id => equipById.has(id) || itemCatOf.has(id), mapZs: mapZs || new Set() }));
  for (const [id, it] of items) {
    if (it.category === 'Armor' || it.category === 'Weapon' || !it.ja || it.ja === '.' || it.category === 'Gil') continue;
    const d = ((desc.get(id) || {}).ja || '');
    let c = 'other';
    if (it.category === 'Automaton') c = 'automaton';
    else if (it.category === 'Maze') c = 'maze';
    else if (it.type === 8) c = 'crystal';
    else if (it.type === 10) c = 'furnishing';
    else if (it.category === 'Usable' && /^scroll of /i.test(it.enl || it.en || '')) c = 'scroll'; // 短い英名は「Cure」、長い名前（enl）が「scroll of Cure」
    else if (it.category === 'Usable' && /[+＋]\d/.test(d) && !/秘薬|薬|『|入った/.test(d)) c = 'food';
    else if (it.category === 'Usable') c = 'medicine';
    else if (usedIn.has(id)) c = 'material';
    itemCatOf.set(id, c);
  }
  const itemRow = id => {
    const it = items.get(id), d = ((desc.get(id) || {}).ja || '').trim();
    return `<div class="r" data-id="${id}"><div class="c-n"><a href="${BASE}item/${id}.html">${esc(it.ja)}</a>${rxTags(id)}<small>${esc(it.en)}</small></div><div class="c-st">${it.stack > 1 ? `×${it.stack}` : ''}</div>`
      + `<div class="c-fx">${esc(d.replace(/\n+/g, '　')) || '<span class="nl">（説明なし）</span>'}${madeBy.has(id) ? ' <b class="tag">合成で作れる</b>' : ''}${usedIn.has(id) ? ` <b class="tag">素材（${usedIn.get(id).size}品）</b>` : ''}${acqShort ? acqShort(id, false) : ''}</div></div>`;
  };
  const itemHead = '<div class="r h"><div class="c-n">名前</div><div class="c-st">スタック</div><div class="c-fx">説明（ゲーム内の表記）</div></div>';
  const OTHER_GROUPS = [
    ['trust', 'フェイスの巻物（盟）', (n) => /^盟-/.test(n)],
    ['unid', '識別前の装備（？？？）', (n) => /^？？？/.test(n)],
    ['gearmat', '装備の強化・解呪・修理の素材', (n, d) => /免罪符|破片：|^闇の.+：|^劣化|^損壊|^呪われた|^祟られた|－\d$|-\d$/.test(n) || /装備することができない|装備不可能|何人も装備できない|解呪に必要/.test(d)],
    ['coupon', '引換券・クーポン・券', (n, d) => /クーポン|交換券|引換|券$|トークン/.test(n) || /引換券|交換券/.test(d)],
    ['coin', '貨幣・コイン・通貨', (n, d) => /古銭|硬貨|コイン|貨幣|通貨|^.+貨$/.test(n) || /硬貨|コイン|貨幣|古銭/.test(d)],
    ['kit', '合成キット・合成セット', (n) => /(セット|キット)\d+$/.test(n)],
    ['key', 'カギ・鍵', (n) => /カギ|鍵$|キー$/.test(n)],
    ['att', 'オートマトンのアタッチメント', (n, d) => /オートマトンのアタッチメント/.test(d)],
    ['card', 'カード', (n) => /カード$/.test(n)],
    ['note', 'アストラルノート（♪）', (n) => /^♪/.test(n)],
    ['garden', '栽培（種・腐葉土・植木鉢）', (n, d) => /種袋|の種$|腐葉土|植木鉢|挿木|子株|肥料/.test(n)],
    ['chocobo', 'チョコボ・チョコボレース', (n, d) => /チョコボ|競走鳥|勝鳥/.test(n) || /VCS/.test(d)],
    ['fish', '釣り（エサ・竿）', (n, d) => /撒き餌|ルアー|竿/.test(n) || /釣り|魚をおびき寄せ/.test(d)],
    ['book', '本・図譜・記録', (n) => /図譜|【\d+頁】|雑記|戦記|探検記|探訪記|旅行記|グリモア|の書$|日記|手記/.test(n)],
    ['body', 'モンスターの部位・魂など（交換・クエスト用）', (n, d) => /(肉|羽根|牙|爪|皮|鱗|つる|殻|角|骨|魂|心臓|器官|尾|翼|毛|糸|卵|胆|血|涙|舌|眼|目玉)$/.test(n)],
    ['etc', 'そのほか', () => true],
  ];
  const otherGroupOf = id => { const it = items.get(id), n = it.ja || '', d = ((desc.get(id) || {}).ja || ''); return OTHER_GROUPS.findIndex(([, , t]) => t(n, d)); };
  // 合成素材の組（競売の分類＝lsb.ah。取れていない時は組に分けず、前と同じ名前順）
  const MAT_GROUPS = [
    ['wood', '木材・矢羽根・矢尻（木工）', '木材・木・材木・矢羽根・矢尻・鏃・木工の素材・木工素材'], ['smith', '鉄や鋼の鉱石とインゴット（鍛冶）', '鍛冶の素材・鍛冶素材・鉄鉱石・インゴット'],
    ['gold', '金・銀・宝石（彫金）', '彫金の素材・彫金素材・宝石の素材・貴金属'], ['cloth', '布・糸・毛・羽根（裁縫）', '布・布地・糸・織物・羽根・裁縫の素材・裁縫素材'],
    ['leather', '皮・革（革細工）', '皮・革・皮革・革細工の素材・革細工素材'], ['bone', '骨・角・牙・殻・鱗（骨細工）', '骨・角・牙・甲殻・鱗・骨細工の素材・骨細工素材'],
    ['alchemy', '錬金術の素材', '錬金術素材'], ['cook', '食材（調理）', '食材・調理の素材・調理素材・野菜・肉・果物'], ['cursed', '呪われた装備と祟られた装備', ''], ['kit', '合成キット', ''], ['rest', 'そのほか', ''],
  ];
  const matAh = lsb && lsb.ah && Object.keys(lsb.ah).length > 1000 ? lsb.ah : null;
  const matGroupOf = id => { const k = /キット\d+$/.test(iname(id)) ? 'kit' : matAh[id] || 'rest'; return MAT_GROUPS.findIndex(g => g[0] === k); };
  const itemCount = new Map();
  for (const [key, ja] of ITEM_CATS) {
    const list = [...itemCatOf].filter(([, c]) => c === key).map(([id]) => id).sort((a, b) => iname(a).localeCompare(iname(b), 'ja'));
    const gs = key === 'other' ? OTHER_GROUPS : key === 'material' && matAh ? MAT_GROUPS : null;
    const grp = new Map(); if (gs) { for (const id of list) grp.set(id, key === 'other' ? otherGroupOf(id) : matGroupOf(id)); list.sort((a, b) => (grp.get(a) - grp.get(b)) || iname(a).localeCompare(iname(b), 'ja')); }
    itemCount.set(key, list.length);
    const pages = Math.ceil(list.length / PAGE);
    for (let p = 0; p < pages; p++) {
      const part = list.slice(p * PAGE, (p + 1) * PAGE);
      write(`items/${key}${p ? '-' + (p + 1) : ''}.html`, head(`${ja}の一覧（${list.length.toLocaleString()}件${pages > 1 ? `・${p + 1}/${pages}` : ''}）｜${SITE_SHORT}`,
        `FF11の${ja}${list.length.toLocaleString()}件の一覧。名前・説明（ゲーム内の表記）・スタック数と、合成で作れるか・素材として使えるか。` + (pages > 1 ? `${p + 1}/${pages}ページ：${iname(part[0])}〜${iname(part[part.length - 1])}。` : ''), `${ORIGIN}/items/${key}${p ? '-' + (p + 1) : ''}.html`)
        + `<main class="wide">${crumb('アイテム', esc(ja))}<h1>${esc(ja)} <span class="cnt">${list.length.toLocaleString()}件</span></h1>
${catNavItems(key)}${p ? '' : listLead(key, BASE)}${gs ? groupNav(key, gs, list, grp, pages) : ''}${key === 'automaton' && pup.by.size ? `<p class="lead">アタッチメントを属性（火〜闇）と容量で並べた一覧は <a href="${BASE}items/automaton-element.html">オートマトンの部品を属性で探す</a>。</p>` : ''}${key === 'furnishing' && furn.by.size ? `<p class="lead">属性（火〜闇）・属性値・ストレージ・モーグリの応援の効果で並べた一覧は <a href="${BASE}items/furnishing-mog.html">調度品を属性・ストレージ・モーグリの応援で探す</a>。</p>` : ''}${pager(pages, p, `items/${key}`)}
<div class="tbl items" data-ck="it">${itemHead}${gs ? part.map((id, i) => (i === 0 || grp.get(part[i - 1]) !== grp.get(id) ? groupBand(gs, grp.get(id), list, grp, i === 0 && p > 0 && grp.get(list[p * PAGE - 1]) === grp.get(id)) : '') + itemRow(id)).join('') : part.map(itemRow).join('')}</div>${pager(pages, p, `items/${key}`)}${key === 'crystal' ? crystalGet(BASE) : ''}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
    }
  }
  function groupNav(key, gs, list, grp, pages) {
    const first = new Map(), cnt = new Map();
    list.forEach((id, i) => { const g = grp.get(id); if (!first.has(g)) first.set(g, i); cnt.set(g, (cnt.get(g) || 0) + 1); });
    return `<p class="lead">${key === 'other' ? '名前と説明文から、大まかな組に分けています（機械で分けているので、ずれる物もあります）。' : '競売の分類をもとに、使う職人ごとに分けています。ほかの職人が使う素材も混ざります。競売に出せない素材などは「そのほか」にあります。'}</p><nav class="catnav"><div><span class="lbl">組</span>${[...first].map(([g, i]) => { const pg = Math.floor(i / PAGE); return `<a href="${BASE}items/${key}${pg ? '-' + (pg + 1) : ''}.html#og-${gs[g][0]}">${gs[g][1]}<span class="cnt">${cnt.get(g)}</span></a>`; }).join('')}</div></nav>`;
  }
  function groupBand(gs, g, list, grp, cont) {
    const n = list.filter(id => grp.get(id) === g).length;
    return `<div class="band"${cont ? '' : ` id="og-${gs[g][0]}"${typeof gs[g][2] === 'string' && gs[g][2] ? ` data-a="${gs[g][2]}"` : ''}`} data-band="${gs[g][1]}">${gs[g][1]}${cont ? '（続き）' : ''} <span>${n}件</span></div>`;
  }
  function catNavItems(cur) { return `<nav class="catnav"><div><span class="lbl">アイテム</span>${ITEM_CATS.map(([k, ja]) => k === cur ? `<b>${esc(ja)}</b>` : `<a href="${BASE}items/${k}.html">${esc(ja)}</a>`).join('')}</div></nav>`; }

  // ── 食事の効果で探す（説明文を効果に分ける：「攻+12% (最大75)」→ 割合12・上限75）
  // 効果時間（分）：2つの資料が同じ物だけ（src/food_dur.json・tools/food/dur.mjs・2026-12-26）
  const FDUR = JSON.parse(fs.readFileSync(new URL('./food_dur.json', import.meta.url), 'utf8')), durTx = m => (m >= 60 ? m / 60 + '時間' : m + '分');
  const FOOD_RE = /(ペット[:：])|([^\s\n+\-:：＋"「」（）()\[\]『』×]+?)([+\-＋]\d+)(%?)(?:\s*[（(]最大(\d+)[）)])?/g;
  const parseFood = d => {
    const s = {}, p = {}; let tgt = s;
    for (const m of d.matchAll(FOOD_RE)) {
      if (m[1]) { tgt = p; continue; }
      const k = m[2] + (m[4] ? '%' : ''), v = Number(m[3].replace('＋', '+'));
      if (!(k in tgt)) tgt[k] = m[5] ? [v, Number(m[5])] : [v];
    }
    return { s, p };
  };
  const foods = [...itemCatOf].filter(([, c]) => c === 'food').map(([id]) => {
    const it = items.get(id), d = ((desc.get(id) || {}).ja || '').trim();
    const { s, p } = parseFood(d);
    return { i: id, n: it.ja, e: it.en, d: d.replace(/\n+/g, '　'), s, p };
  }).filter(f => Object.keys(f.s).length || Object.keys(f.p).length);
  const foodStats = new Map(), petStats = new Map();
  for (const f of foods) { for (const k of Object.keys(f.s)) foodStats.set(k, (foodStats.get(k) || 0) + 1); for (const k of Object.keys(f.p)) petStats.set(k, (petStats.get(k) || 0) + 1); }
  const FOOD_GENRES = [
    ['基本', ['HP', 'HP%', 'MP', 'MP%', 'STR', 'DEX', 'VIT', 'AGI', 'INT', 'MND', 'CHR']],
    ['物理', ['命中', '命中%', '攻', '攻%', 'ストアTP', 'ダブルアタック%', 'トリプルアタック%', 'ウェポンスキルのダメージ%']],
    ['遠隔', ['飛命', '飛命%', '飛攻', '飛攻%']],
    ['魔法', ['魔攻', '魔命', '魔命%', '魔防', '魔回避', '魔回避%', 'ファストキャスト%', 'マジックバーストダメージII']],
    ['防御', ['防', '防%', '回避', '回避%', '敵対心', 'モクシャ', 'カウンター']],
    ['回復', ['リジェネ', 'リフレシュ', 'ヒーリングHP', 'ヒーリングMP']],
  ];
  const fUsed = new Set(FOOD_GENRES.flatMap(([, l]) => l));
  const fAuto = (name, test) => { const l = [...foodStats.keys()].filter(k => !fUsed.has(k) && test(k)).sort((a, b) => foodStats.get(b) - foodStats.get(a)); l.forEach(k => fUsed.add(k)); return [name, l]; };
  FOOD_GENRES.push(fAuto('キラー・レジスト・耐性', k => /キラー$|^レジスト|^耐/.test(k)));
  FOOD_GENRES.push(fAuto('合成・釣り', k => /合成|ハイクォリティー|釣り/.test(k)));
  FOOD_GENRES.push(fAuto('そのほか', () => true));
  for (const f of foods) if (FDUR[f.i]) f.t = durTx(FDUR[f.i]);
  const foodGenres = FOOD_GENRES.map(([g, l]) => [g, l.filter(k => foodStats.has(k)).map(k => [k, foodStats.get(k)])]).filter(([, l]) => l.length);
  const petList = [...petStats].sort((a, b) => b[1] - a[1]);
  write('food.html', head(`食事の効果で探す（${foods.length}品）｜攻・命中・魔攻・リジェネなど｜${SITE_SHORT}`,
    `FF11の食事${foods.length}品を、効果（攻%・命中・飛攻・魔攻・魔命・リジェネ・リフレシュ・ストアTPなど）の大きい順に並べられます。割合の物は上限（最大）でも比べられます。`, `${ORIGIN}/food.html`)
    + `<main class="finder">${crumb('アイテム', '食事の効果で探す')}<h1>食事の効果で探す <span class="cnt">${foods.length}品</span></h1>
<p class="lead">効果のボタンを押すと、その効果が大きい順に並びます。「攻+12%（最大75）」のような割合の物は、上限（最大）の大きい順に並べ、同じなら割合で並べます。ペットへの効果は下の段で選べます。</p>
<div class="ctl"><div class="row"><label>効果</label><div class="statpick" id="fpick"></div></div>
<div class="row"><label>名前</label><input id="fq" type="search" placeholder="食事の名前の一部（日本語・英語）"></div></div>
<p id="fcount" class="count"></p><div id="flist" class="tbl foods" hidden></div>
<div id="ftop">${foodTop({ foods, genres: foodGenres, esc, BASE })}<p class="note">名前の順で全部を見る時は <a href="${BASE}items/food.html">食事の一覧</a>。</p></div></main>
<script>window.FOOD=${JSON.stringify({ foods, genres: foodGenres, pet: petList }).replace(/</g, '\\u003c')};</script><script src="${BASE}food.js?v=${VER['food.js']}"></script>` + foot);

  const foodById = new Map(foods.map(f => [f.i, f]));
  // アイテム1件のページ（作り方・使い道・スクロールの魔法）
  const SK = r => (r.wiki ? '<span class="bd" title="外のウィキから">※ウィキ</span>' : '') + Object.entries(r.skills).map(([k, v]) => `<span class="bd">${esc(k)} ${v && v < 200 ? v : '?'}</span>`).join('');
  // 同じ名前のアイテムは、題名に品番を足して区別する
  const jaCount = new Map();
  for (const [id, c] of itemCatOf) { const j = (items.get(id) || {}).ja + '|' + c; jaCount.set(j, (jaCount.get(j) || 0) + 1); }
  // 同じ分類で品番の近いアイテム（中身の少ないページにつながりを足す。品番が近い物は同じ時期・同じ系統のことが多い）
  const catIds = new Map();
  for (const [id, c] of itemCatOf) { if (!(items.get(id) || {}).ja) continue; if (!catIds.has(c)) catIds.set(c, []); catIds.get(c).push(id); }
  for (const l of catIds.values()) l.sort((a, b) => a - b);
  const nearOf = (id, c) => { const l = catIds.get(c) || [], i = l.indexOf(id); if (i < 0) return []; return l.slice(Math.max(0, i - 6), i).concat(l.slice(i + 1, i + 7)); };
  // 検索結果の説明文（meta description）用：作り方・使い道・調度品の属性の短い要約（説明が短いページを補う）
  const MOG_EL_T = ['', '火', '氷', '風', '土', '雷', '水', '光', '闇'];
  const useHtml = matUse({ synth, iname, ilink, esc, BASE, hasPage: x => equipById.has(x) || itemCatOf.has(x), gear: ctx.gearLine });
  const LIKE = likeItems({ foodById, furn, mogJa, EL: MOG_EL_T, iname, items, ilink, esc, BASE });
  const scrollIdOf = new Map(); for (const [i, k] of itemCatOf) if (k === 'scroll') scrollIdOf.set((items.get(i).en || '').replace(/^scroll of /i, '').toLowerCase(), i);
  // 元データのどれにも入手方法が無い品だけ、用語辞典で確かめて手で書いた物（src/hand_acq.json）
  const HAND = JSON.parse(fs.readFileSync(new URL('./hand_acq.json', import.meta.url), 'utf8'));
  const SCI = scrollInfo({ ROOT: path.join(DATA, '..'), spells, scrollOf: x => scrollIdOf.get((x.en || '').toLowerCase()), JOB_LIST, ELEMENT_JA, esc, BASE });
  // 自動で作ると説明文が30字未満になる品だけ、ページに載っている中身から手で書いた説明文（2026-12-26）
  const META = {"3951":"黒霊石は、Divainy-Gamainyで装備にオーグメントを付ける素材です。スカームの報酬などで手に入ります。強化できる装備の一覧と、使うクエストを載せています。","3952":"黒霊石+1は、Divainy-Gamainyで装備にオーグメントを付ける素材です。スカームの報酬、O.フラッグメント400との交換などで手に入ります。強化できる装備の一覧も載せています。","3953":"黒霊石+2は、Divainy-Gamainyで装備にオーグメントを付ける素材です。スカームの報酬、O.フラッグメント2,000との交換などで手に入ります。強化できる装備の一覧も載せています。","3954":"白霊石は、Divainy-Gamainyで装備にオーグメントを付ける素材です。スカームの報酬や、西アドゥリンのOrnery Dholeとの交換で手に入ります。強化できる装備の一覧も載せています。","4033":"緑霊石は、Divainy-Gamainyで装備にオーグメントを付ける素材です。スカームの報酬などで手に入ります。強化できる装備の一覧と、使うクエストを載せています。","4034":"緑霊石+1は、Divainy-Gamainyで装備にオーグメントを付ける素材です。スカームの報酬、O.フラッグメント200との交換などで手に入ります。強化できる装備の一覧も載せています。","4035":"緑霊石+2は、Divainy-Gamainyで装備にオーグメントを付ける素材です。スカームの報酬、O.フラッグメント1,000との交換などで手に入ります。強化できる装備の一覧も載せています。","9536":"光の幻珠は、エスカッション作りの「努力の極致」の4回目の強化で、努力の結晶に精神力をためる時に使います。連携Lv3で、合わせるクリスタルは炎・風・雷・光です。","9537":"闇の幻珠は、エスカッション作りの「努力の極致」の4回目の強化で、努力の結晶に精神力をためる時に使います。連携Lv3で、合わせるクリスタルは氷・土・水・闇です。","9877":"英雄の結晶は、ジュノ港のOboroで首装備などを強化する素材です。デュナミス-ダイバージェンスの敵が落とします。強化できる装備の一覧を載せています。"};
  const infoText = (id, made, uses) => {
    const p = [];
    if (made.length) { const m = Object.entries(made[0].skills).sort((a, b) => b[1] - a[1])[0]; if (m) p.push(`合成：${m[0]}${m[1] && m[1] < 200 ? m[1] : ''}${made.length > 1 ? `ほか${made.length - 1}通り` : ''}。`); }
    if (uses.length) p.push(`${iname(uses[0])}${uses.length > 1 ? `ほか${uses.length - 1}品` : ''}の材料。`);
    const f = furn.by.get(id);
    if (f && MOG_EL_T[f.el] && f.aura > 0) { const e = mogJa(f.mog); p.push(`${MOG_EL_T[f.el]}の属性${f.aura}${f.storage ? `・ストレージ+${f.storage}` : ''}${e ? `・${e}` : ''}。`); }
    return p.join('');
  };
  for (const [id, c] of itemCatOf) {
    const it = items.get(id), d = ((desc.get(id) || {}).ja || '').trim();
    const near = nearOf(id, c);
    const tTag = jaCount.get(it.ja + '|' + c) > 1 ? `（No.${id}）` : ''; // 種類が違えば題名の種類の名前で見分けられるので、番号は名前も種類も同じ時だけ（2026-12-28）
    const cj = ITEM_CATS.find(x => x[0] === c);
    const made = madeBy.get(id) || [];
    const uses = [...(usedIn.get(id) || [])].filter(x => items.get(x));
    const sp = c === 'scroll' ? scrollSpell.get((it.en || '').replace(/^scroll of /i, '').toLowerCase()) : null;
    write(`item/${id}.html`, head(`${it.ja}${tTag}${(l => l.length ? `の${l.join('・')}` : '')([acqText(id) && '入手方法', made.length && '作り方', uses.length && '使い道'].filter(Boolean))}｜${cj[1]}｜${SITE_SHORT}`,
      META[id] || [...(`${it.ja}${tTag}（${cj[1]}）の説明${acqText(id) ? '・入手方法' : ''}${made.length ? '・作り方' : ''}${uses.length ? '・使い道（作れる物）' : ''}。` + acqText(id) + d.replace(/\n/g, ' ').slice(0, 80) + infoText(id, made, uses))].slice(0, 160).join(''), `${ORIGIN}/item/${id}.html`)
      + `<main class="item">${crumb(`<a href="${BASE}items/${c}.html">${esc(cj[1])}</a>`, esc(it.ja))}
<section class="ihead"><div class="nm"><h1>${esc(it.ja)}</h1><small>${esc(it.en)}</small></div>
<div class="badges"><a class="bd cat" href="${BASE}items/${c}.html">${esc(cj[1])}</a>${stackB(id, it)}${rxBadges(id)}</div></section>
<div class="ingame">${esc(d).replace(/\n/g, '<br>') || '（説明なし）'}</div>
<div class="extl"><a href="${ffo(it.ja)}" rel="noopener" target="_blank">FF11用語辞典で見る（入手方法など）</a>${bgLink(id, it.en)}<a href="https://jp.ffxiah.com/item/${id}" rel="noopener" target="_blank">FFXIAH（競売の相場）</a></div>
${foodById.has(id) ? `<h2>食事の効果</h2>${FDUR[id] ? `<p>効果時間：<b>${durTx(FDUR[id])}</b></p>` : ''}<ul class="stats">${Object.entries(foodById.get(id).s).map(([k, a]) => `<li><a href="${BASE}food.html?stat=${encodeURIComponent(k)}">${esc(k.replace(/%$/, ''))}</a> <b>${a[0] > 0 ? '+' : ''}${a[0]}${/%$/.test(k) ? '%' : ''}${a[1] != null ? `（最大${a[1]}）` : ''}</b></li>`).join('')}</ul>${Object.keys(foodById.get(id).p).length ? `<h2>ペットへの効果</h2><ul class="stats">${Object.entries(foodById.get(id).p).map(([k, a]) => `<li>${esc(k.replace(/%$/, ''))} <b>${a[0] > 0 ? '+' : ''}${a[0]}${/%$/.test(k) ? '%' : ''}${a[1] != null ? `（最大${a[1]}）` : ''}</b></li>`).join('')}</ul>` : ''}<p class="note">効果の名前を押すと、その効果の大きい順に食事が並びます（<a href="${BASE}food.html">食事の効果で探す</a>）。${FDUR[id] ? '効果時間はゲーム内の説明に出ないため、有志が公開しているデータと外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）が同じ値の物だけを載せています。' : ''}</p>` : ''}
${sp ? `<h2>この巻物で覚える魔法</h2><p><a class="bd cat" href="${BASE}spell/${sp.id}.html">${esc(sp.ja)}</a></p>${SCI(sp)}` : ''}
${gardenBySeed.has(id) ? `<h2>栽培すると取れる物（${gardenBySeed.get(id).length}通り）</h2><p class="note">植木鉢に植えて、育つ途中で与えたクリスタルの組み合わせごとに取れる物です${gardenBySeed.get(id)[0].tree ? '（この種類は2回与えます：1回目→2回目）' : '（1回与えます）'}。「なし」は与えない時。出やすさと数は載せていません。</p><ul class="acq">${gardenBySeed.get(id).map(g => `<li><b>${esc(gardenFeed(g))}</b> ${g.items.map(ilink).join('・')}</li>`).join('')}</ul>` : ''}
${despoilHtml(id)}
${furn.html(id).replace('2階の物は数えません。</p>', `2階の物は数えません。くわしい決まりと、同じ属性の調度品は <a href="${BASE}items/furnishing-mog.html">調度品とモーグリの応援</a>。</p>`)}
${pupPairHtml(id)}${pup.html(id, `ほかの部品は <a href="${BASE}items/automaton-element.html">オートマトンの部品を属性で探す</a>。`)}${pfx.html(id)}${autoSk.attHtml(id)}
${autoSk.frameHtml(id, `ほかのフレームの技は <a href="${BASE}items/automaton-element.html#ws">フレームごとのオートマトンの技</a>。`)}${autoSk.headHtml(id, `ほかのヘッドの魔法は <a href="${BASE}items/automaton-element.html#sp">ヘッドごとのオートマトンの魔法</a>。`)}
${mfx.html(id)}${isCell(id) ? CELL_LINK(BASE) : ''}${raiseHtml(it.ja, BASE, id)}${nmUseHtml(id)}${(acqHtml(id) || HAND[id] || obt().html(id, false)) ? `<h2>入手方法</h2>${HAND[id] ? `<ul class="acq">${HAND[id].map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${acqHtml(id)}${obt().html(id, !!acqHtml(id))}` : ''}
${guildHtml(id)}
${made.length ? `<h2>作り方（合成）</h2><p class="note">数値は参考。${made.some(r => r.wiki) ? '「※ウィキ」のレシピは、元データに無いため外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）から足した物です。' : ''}</p>${(l => l.slice(0, 6).join('') + (l.length > 6 ? `<details><summary>ほか${l.length - 6}通り</summary>${l.slice(6).join('')}</details>` : ''))(made.map(r => `<div class="recipe"><div class="rq">${SK(r)}<span class="bd">${esc(iname(r.crystal))}</span>${SX.ki(r)}</div><div class="ri">${r.ings.map(([i, n]) => `${ilink(i)}${n > 1 ? ` ×${n}` : ''}`).join('　')}</div><div class="ro">${SX.out(r, ilink)}</div></div>`))}` : ''}${SX.fromHtml(id)}${SX.toHtml(id)}
${useHtml(id, uses)}${c === 'food' ? LIKE.food(id) : c === 'furnishing' ? LIKE.fur(id) : ''}
${near.length ? `<h2>同じ分類の近いアイテム（${esc(cj[1])}・品番の前後）</h2><p class="same">${near.map(x => `<a href="${BASE}item/${x}.html">${esc(iname(x))}</a>`).join('')}</p>` : ''}
${cutNote(acqHtml(id) || HAND[id] || obt().html(id, false) || made.length, `<p class="note">ドロップ・お店・報酬などの入手方法は、<a href="${ffo(it.ja)}" rel="noopener" target="_blank">FF11用語辞典の「${esc(it.ja)}」</a>を見てください。</p>`)}
</main>` + foot);
  }

  // ── だいじなもの（種類ごと）
  // だいじなものの入手方法の一言（src/ki_obtain.json＝tools/ki で FFXIclopedia から集めた、クエスト・ミッション・入手の欄。2026-12-23 ボス「分かるものだけでも載ってたらいい」）
  const kiObF = path.join(DATA, '..', 'src', 'ki_obtain.json');
  const kiOb = fs.existsSync(kiObF) ? JSON.parse(fs.readFileSync(kiObF, 'utf8')) : {};
  // 名前の揺れ（先頭の The・「Aht Urhgan Mission 2: 」・記号）をならした鍵でも引く
  const qn = n => '~' + String(n).toLowerCase().replace(/^.*\bmission \d+(-\d+)?:\s*/, '').replace(/^(the|a|an) /, '').replace(/[^a-z0-9]/g, '');
  const qmJa = new Map(); // クエスト・ミッションの英語名 → 日本語名（data/quests.json）
  { const qF = path.join(DATA, 'quests.json'); if (fs.existsSync(qF)) { const Q = fixQuests(JSON.parse(fs.readFileSync(qF, 'utf8'))); for (const g of [...(Q.quests || []), ...(Q.missions || [])]) for (const q of g.list || []) if (q.en && q.ja) { qmJa.set(q.en.trim().toLowerCase(), q.ja); if (!qmJa.has(qn(q.en))) qmJa.set(qn(q.en), q.ja); } } }
  { const f3 = path.join(DATA, '..', 'src', 'quests_wiki.json'); if (fs.existsSync(f3)) for (const g of JSON.parse(fs.readFileSync(f3, 'utf8')).areas || []) for (const q of g.list || []) if (q.en && q.ja) { if (!qmJa.has(q.en.trim().toLowerCase())) qmJa.set(q.en.trim().toLowerCase(), q.ja); if (!qmJa.has(qn(q.en))) qmJa.set(qn(q.en), q.ja); } }
  // 用語辞典などで確かめた、クエスト・ミッションの英語名 → 日本語名（src/ki_quest_ja.json。data/quests.json に無い名前の分）
  { const f2 = path.join(DATA, '..', 'src', 'ki_quest_ja.json'); if (fs.existsSync(f2)) for (const [en, ja] of Object.entries(JSON.parse(fs.readFileSync(f2, 'utf8')))) { if (!qmJa.has(en.trim().toLowerCase())) qmJa.set(en.trim().toLowerCase(), ja); if (!qmJa.has(qn(en))) qmJa.set(qn(en), ja); } }
  const qm = n => qmJa.get(String(n).trim().toLowerCase()) || qmJa.get(qn(n)) || '';
  const KI_PLAIN = /^(:?category:.*|sea serpent grotto|temenos|apollyon|batallia downs|rolanberry fields|thf|summoner|great axe|hand-to-hand|steel cyclone|asuran fists|zeni notorious monsters|trial of the magians|bastok[_ ]missions|treasures of aht urhgan missions)$/i;
  // 表（番号 → [クエスト名, ミッション名, 入手の文]）から、番号 → 一言 の関数を作る（だいじなもの・称号で同じ作り）
  const mkAcq = (tbl, nLines = 2) => { const memo = new Map(); return id => {
    if (memo.has(id)) return memo.get(id);
    const o = tbl[id]; let h = '';
    if (o) {
      const [q, m, ob] = o, p = [];
      // 元のウィキの quest・mission の欄には、クエストでない名前（地名・ジョブ・スキル・WS・コンテンツの分類）が入っている物がある → 「クエスト」と付けずに名前だけ出す
      const lab = (n, w) => KI_PLAIN.test(String(n).trim()) && qm(n) ? esc(qm(n)) : w + '「' + esc(qm(n) || n) + '」';
      // クエストの名前でない語（ウィキの下位ページ・一般の語）で、日本語名も確かめられていない物は出さない
      const skip = n => !qm(n) && /^(chocobo|chocobo raising\/.*|artifact armor|outlands|skirmish armor \+1|tactics pearl quest)$/i.test(String(n).trim());
      for (const n of q) if (!skip(n)) p.push(lab(n, 'クエスト'));
      for (const n of m) if (!skip(n)) p.push(lab(n, 'ミッション'));
      for (const l of ob.slice(0, nLines)) { const mob = /Defeat \[\[([^\]|]+)/.exec(l), t = (obt().kiLine(l, qm) || '').replace(/<a [^>]*item\/\d+\.html"[^>]*>[^<]*<\/a>(?=を倒す)/, x => (mob ? esc(mob[1]) : x)); /* 敵の名前が同じ綴りの品（印章など）に化けるのを戻す（2026-12-26） */ if (t && !(p.length && /^関連：/.test(t))) p.push(t); }
      if (p.length) h = `<small class="acq1"><b>入手</b>${[...new Set(p)].join('・')}</small>`;
    }
    memo.set(id, h); return h;
  }; };
  const kiAcq = mkAcq(kiOb), kiF = kiFx({ keyItems, esc, BASE, got: id => !!kiOb[id], itemLink: id => { const n = esc(iname(id)); return equipById.has(id) || itemCatOf.has(id) ? `<a href="${BASE}item/${id}.html">${n}</a>` : n; } });
  // 称号の入手方法（src/title_obtain.json＝tools/titles で FFXIclopedia から集めた物。称号の一覧＝src/extra.mjs で使う）
  const tiObF = path.join(DATA, '..', 'src', 'title_obtain.json');
  const titleAcq = mkAcq(fs.existsSync(tiObF) ? JSON.parse(fs.readFileSync(tiObF, 'utf8')) : {}, 3);
  const kiByCat = new Map();
  for (const k of keyItems.values()) { if (!k.ja || k.ja === '.') continue; const c = k.category || 'other'; if (!kiByCat.has(c)) kiByCat.set(c, []); kiByCat.get(c).push(k); }
  const kiCats = [...kiByCat.keys()].sort((a, b) => Object.keys(KI_JA).indexOf(a) - Object.keys(KI_JA).indexOf(b));
  const kiNav = cur => `<nav class="catnav"><div><span class="lbl">種類</span>${kiCats.map(c => c === cur ? `<b>${esc(KI_JA[c] || c)}</b>` : `<a href="${BASE}ki/${KI_KEY[c] || 'other'}.html">${esc(KI_JA[c] || c)}</a>`).join('')}</div></nav>`;
  const MS = mapShop({ ROOT: path.join(DATA, '..'), DATA, esc, BASE, keyItems });
  for (const c of kiCats) {
    const isM = KI_KEY[c] === 'maps', acqOf = id => { const h = isM ? MS.row(id, kiAcq(id)) : kiAcq(id); return h && obt().linkJa(h); };
    const list = kiByCat.get(c).sort((a, b) => a.id - b.id), key = KI_KEY[c] || 'other', ja = KI_JA[c] || c;
    const pages = Math.ceil(list.length / PAGE);
    // 名前も英語名も同じ物が2つ以上ある時は「同じ名前が4つ（1つ目）」と出す（別の物として持てるので、まとめない・2026-12-27）
    const same = new Map(); for (const k of list) { const n = k.ja + '|' + k.en; if (!same.has(n)) same.set(n, []); same.get(n).push(k.id); }
    const sameTag = k => { const l = same.get(k.ja + '|' + k.en); return l.length > 1 ? `<small>同じ名前が${l.length}つ（${l.indexOf(k.id) + 1}つ目）</small>` : ''; };
    for (let p = 0; p < pages; p++) {
      write(`ki/${key}${p ? '-' + (p + 1) : ''}.html`, head(`だいじなもの：${ja}（${list.length.toLocaleString()}件${pages > 1 ? `・${p + 1}/${pages}` : ''}）｜${SITE_SHORT}`,
        `FF11のだいじなもの「${ja}」${list.length.toLocaleString()}件の一覧。何に使うか・入手方法も（分かる物だけ）。${isM ? '地図を売る人の場所と、2026年4月に下がった今の値段も。' : ''}` + (pages > 1 ? (sl => `${p + 1}/${pages}ページ：${sl[0].ja}〜${sl[sl.length - 1].ja}。`)(list.slice(p * PAGE, (p + 1) * PAGE)) : ''),`${ORIGIN}/ki/${key}${p ? '-' + (p + 1) : ''}.html`)
        + `<main class="wide">${crumb('だいじなもの', esc(ja))}<h1>だいじなもの：${esc(ja)} <span class="cnt">${list.length.toLocaleString()}件</span></h1>${kiNav(c)}${pager(pages, p, `ki/${key}`)}${isM ? MS.top : ''}
<div class="tbl ki" data-ck="ki"><div class="r h"><div class="c-n">名前</div><div class="c-fx">英語名・説明・入手</div><div class="c-x">用語辞典</div></div>${list.slice(p * PAGE, (p + 1) * PAGE).map(k => `<div class="r" data-id="${k.id}"><div class="c-n"><b>${esc(k.ja)}</b>${sameTag(k)}</div><div class="c-fx">${esc(k.en)}${kiF(k.id)}${acqOf(k.id)}</div><div class="c-x"><a href="${ffo(k.ja)}" rel="noopener" target="_blank">見る</a></div></div>`).join('')}</div>${isM ? MS.note : ''}${list.slice(p * PAGE, (p + 1) * PAGE).some(k => kiAcq(k.id)) ? '<p class="note">「入手」の欄は、FFXIclopedia（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Key_Items" rel="noopener" target="_blank">Category:Key Items</a>）の各だいじなもののページにある、クエスト・ミッション・入手の欄を元に、名前を日本語にした物です（分かる物だけ。元の欄が空の物は出していません）。この欄は <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a> で使えます。今のゲームと違う所があり得ます。</p>' : ''}${pager(pages, p, `ki/${key}`)}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
    }
  }

  // ── 魔法（種類ごとの一覧・1件のページ）
  const parseLv = s => [...String(s || '').matchAll(/\[(\d+)\]\s*=\s*(\d+)/g)].map(m => [Number(m[1]), Number(m[2])]);
  const jobS = new Map(JOB_LIST.map(j => [j.id, j]));
  // 100以上はレベルでなく、Lv99で使ったジョブポイントの合計。魔法のページと一覧だけ「忍 100」と出ていた（2026-12-25 直した）
  // 「plate of ◯◯」（インデ系）「◯◯ schema」（学者の陣・門の計）は、巻物と英名の形が違うので日本語名でつなぐ（2026-12-25）
  const plateOf = new Map(); for (const [i, it] of items) if (it.category === 'Usable' && /^plate of | schema$/i.test(it.enl || '') && itemCatOf.has(i)) plateOf.set(it.ja, i);
  const BLUEACQ = JSON.parse(fs.readFileSync(new URL('./blue_acq.json', import.meta.url), 'utf8')), BLUEN = { 560: 'インプの角が折れている間だけ使う技です。角は、クリティカルヒットで折れることがあります。', 641: 'ラミアに武器を落とさせた後だけ使う技です。クリティカルヒットやウェポンスキルで落とすことがあります。', 719: '熱波の天候の時に湧く敵です。', 720: '雪の天候の時に湧く敵です。', 721: '風の天候の時に湧く敵です。', 725: '熱波の天候の時に湧く敵です。', 726: '雪や雨の天候の時に湧く敵です。', 718: 'シィの門・モーの門・シルダス洞窟では、ラ・カザナル宮内郭へ移る所の近く（地図2）にいます。そこへ行くには、対応する古ぼけた紋章が要ります。', 751: 'ベガリーのボスです。アルビオン・スカーム（ララ水道・シルダス洞窟）で、階を移る時にまれに出る敵からも覚えられます。' }, BLUEFFO = { 700: 29034, 701: 28999, 718: 32340, 751: 34781 }; // 青魔法を覚えられる敵（tools/blueacq/make.mjs）
  const GEORES = JSON.parse(fs.readFileSync(new URL('./geores.json', import.meta.url), 'utf8')); // ジオ系を覚える場所（tools/geores/make.mjs）
  const lvJp = l => (l > 99 ? `<span title="Lv99で使ったジョブポイントの合計">JP${l}</span>` : l);
  const lvText = s => parseLv(s.levels).map(([j, l]) => jobS.get(j) ? `<span class="lv1"><b>${esc(jobS.get(j).jas)}</b>${lvJp(l)}</span>` : '').join('');
  const tgt = t => [t & 1 ? '自分' : '', t & 0x0e ? '味方' : '', t & 32 ? '敵' : ''].filter(Boolean).join('・') || '—';
  // 魔法・フェイスの一覧の行に出す入手方法の一言：魔法はスクロール、フェイスは「盟-名前」の品の入手方法（2026-12-23）
  const cipherOf = new Map(); for (const it of items.values()) if (it.ja && /^盟-/.test(it.ja)) cipherOf.set(it.ja.slice(2), it.id);
  // 品の名前が略されている物。品の説明「◯◯の力を借りることができる」と src/trusts.json の習得のしかたで確かめた組だけを手で書く（似た名前で当てると、IIやドルチェと取り違える・2026-12-26）
  for (const [t, c] of Object.entries({ 'フェリアスコフィン': 'フェリアス', 'ルガジーン': '天蛇将', 'クッキーチェブキー': 'クッキー', 'ナジャ・サラヒム': 'ナジャ', 'レコ・ハボッカ': 'レコ', 'ルー・マカラッカ': 'ルー', 'ウカ・トトゥリン': 'ウカ', 'クイン・ハスデンナ': 'クイン', 'レイ・ランガヴォ': 'レイ', 'マッキーチェブキー': 'マッキー', 'キング・オブ・ハーツ': 'キング', 'セミ・ラフィーナ': 'セミ', 'ナジュリス': '風蛇将', 'ミリ・アリアポー': '水蛇将' })) if (!cipherOf.has(t) && cipherOf.has(c)) cipherOf.set(t, cipherOf.get(c));
  const spAcq = s => { const gr = GEORES[s.id]; if (gr) return `<small class="acq1"><b>覚える所</b>${esc(zoneJaById(gr[0]))} ${gr[1]}</small>`; const id = scrollOf.get((s.en || '').toLowerCase()) || cipherOf.get(s.ja) || (s.type === 'Trust' ? 0 : plateOf.get(s.ja)); return id && acqShort ? acqShort(id, false) : ''; };
  const scrollOf = new Map(); for (const [id, c] of itemCatOf) if (c === 'scroll') scrollOf.set((items.get(id).en || '').replace(/^scroll of /i, '').toLowerCase(), id);
  const spNav = cur => `<nav class="catnav"><div><span class="lbl">魔法</span>${SPELL_TYPES.map(([, k, ja]) => k === cur ? `<b>${ja}</b>` : `<a href="${BASE}magic/${k}.html">${ja}</a>`).join('')}</div></nav>`;
  const spCount = new Map();
  const SC_NO = { 1: 'Transfixion', 2: 'Compression', 3: 'Liquefaction', 4: 'Scission', 5: 'Reverberation', 6: 'Detonation', 7: 'Induration', 8: 'Impaction', 9: 'Gravitation', 10: 'Distortion', 11: 'Fusion', 12: 'Fragmentation', 13: 'Light', 14: 'Darkness' };
  const traitsW = fs.existsSync(path.join(DATA, 'job_traits.lua')) ? readLua(path.join(DATA, 'job_traits.lua')) : new Map();
  // 召喚獣：契約の履行の番号の並びから
  const avatarOf = id => (id >= 512 && id <= 520 || id === 773 ? 'カーバンクル' : id >= 521 && id <= 527 || id === 780 ? 'ケット・シー' : id >= 528 && id <= 543 ? 'フェンリル'
    : id >= 544 && id <= 559 ? 'イフリート' : id >= 560 && id <= 575 ? 'タイタン' : id >= 576 && id <= 591 ? 'リヴァイアサン' : id >= 592 && id <= 607 ? 'ガルーダ'
    : id >= 608 && id <= 623 ? 'シヴァ' : id >= 624 && id <= 638 ? 'ラムウ' : id >= 656 && id <= 667 ? 'ディアボロス' : id === 668 || id === 669 ? 'アトモス'
    : id === 670 ? 'オーディン' : id === 671 ? 'アレキサンダー' : id >= 960 && id <= 975 ? 'セイレーン' : 'そのほか');
  const SPM = spellMore({ ROOT: path.join(DATA, '..'), desc, items, esc, BASE, spells, abils, avatarOf, lvOf: a => { const x = lsb && lsb.abil && lsb.abil[a.id]; return x ? x[1] || 1 : 0; }, SC_JA, hasPage: id => equipById.has(id) || itemCatOf.has(id) });
  const mbList = []; // マジックバーストになる魔法（早見表 mb.html 用）
  const blueOf = s => (lsb && lsb.blue ? lsb.blue[s.id] : null);
  const blueTrait = b => { const t = b && lsb.blueTraits[b.cat]; return t && t[0] ? ((traitsW.get(t[0][1]) || {}).ja || '') : ''; };
  const BLUE_MOD = { 2: 'HP', 5: 'MP', 8: 'STR', 9: 'DEX', 10: 'VIT', 11: 'AGI', 12: 'INT', 13: 'MND', 14: 'CHR' };
  const blueMod = s => { const ms = lsb && lsb.blueMods ? lsb.blueMods[s.id] : null; if (!ms) return ''; const ord = [2, 5, 8, 9, 10, 11, 12, 13, 14]; return ms.filter(([m]) => BLUE_MOD[m]).sort((a, b) => ord.indexOf(a[0]) - ord.indexOf(b[0])).map(([m, v]) => BLUE_MOD[m] + (v > 0 ? '+' : '') + v).join(' '); };
  const blueSc = b => (b ? b.sc.map(n => SC_NO[n]).filter(Boolean).map(x => `<span class="sc sc-${x}">${esc(SC_JA[x] || x)}</span>`).join('') : '');
  // ── フェイス：戦闘タイプ（公式フォーラムの一覧・src/trust_types.json）とジョブ（メイン / サポート）
  const TT = (() => { try { return JSON.parse(fs.readFileSync(new URL('./trust_types.json', import.meta.url), 'utf8')); } catch (e) { return { types: {} }; } })();
  const tn = s => String(s || '').normalize('NFKC').replace(/[\s・.．]/g, '').replace(/\(UC\)$/, '');
  const TALIAS = { 'レイランガヴォ': 'レイ', 'ウルゴア': '魔王ウルゴア' }; // ゲーム内の名前と一覧の書き方が違う物
  const ttype = new Map(Object.entries(TT.types).map(([k, v]) => [tn(k), v]));
  const trustType = s => { const k = tn(s.ja); return ttype.get(k) || ttype.get(tn(TALIAS[k] || '-')) || ''; };
  const tkey = e => String(e || '').toLowerCase().replace(/\(uc\)/, '_uc').replace(/'/g, '').replace(/[^a-z0-9-]+/g, '_').replace(/^_|_$/g, '');
  const trustJob = s => { const tj = (lsb && lsb.trustJob) || {}; return tj[tkey(s.en)] || tj[tkey(String(s.en || '').replace(/[-']/g, ''))] || null; };
  const jobJa = id => (JOB_LIST.find(j => j.id === id) || {}).ja || '';
  const TP = trustPage({ ROOT: path.join(DATA, '..'), lsb, spells, wss, items, esc, BASE, SC_JA, hasPage: id => equipById.has(id) || itemCatOf.has(id), cipherOf, spAcq, jobJa });
  const jobTxt = s => { const x = TP.jobs(s) || trustJob(s); return x && jobJa(x[0]) ? esc(jobJa(x[0])) + (jobJa(x[1]) ? ' / ' + esc(jobJa(x[1])) : '') : '<span class="nl">—</span>'; };
  const TT_ORDER = ['盾', '回復', '支援', '近接物理', '遠隔物理攻撃', '魔法攻撃'];
  const writeTrust = (list, ja) => {
    const groups = TT_ORDER.map(t => [t, list.filter(s => trustType(s) === t)]).concat([['戦闘タイプ未確認', list.filter(s => !trustType(s))]]).filter(([, l]) => l.length);
    const gid = t => 'tt-' + (TT_ORDER.indexOf(t) + 1 || 9);
    write('magic/trust.html', head(`フェイスの一覧（${list.length}体）｜戦闘タイプ（ロール）とジョブ｜${SITE_SHORT}`, `FF11のフェイス${list.length}体を、戦闘タイプ（盾・回復・支援・近接物理・遠隔物理攻撃・魔法攻撃）ごとに、メインジョブ・サポートジョブつきで一覧。持っているフェイスにチェックも付けられます。`, `${ORIGIN}/magic/trust.html`)
      + `<main class="wide">${crumb('魔法', ja)}<h1>${ja} <span class="cnt">${list.length}体</span></h1>${spNav('trust')}
<p class="lead">戦闘タイプ（ロール）ごとに並べています。戦闘タイプは公式フォーラムの「習得できるフェイス」の一覧（2021年7月時点）から（今後変わる場合があると公式の注記があります）。ジョブは メイン / サポート。持っているフェイスにチェックを付けると、まだの物が分かります。呼べる数の増やし方や、呼べない時の理由は<a href="${BASE}trust.html">フェイスの呼べる数と使い方</a>にあります。</p>
<nav class="catnav"><div><span class="lbl">戦闘タイプ</span>${groups.map(([t, l]) => `<a href="#${gid(t)}">${t}<span class="cnt">${l.length}</span></a>`).join('')}</div></nav>
${groups.map(([t, l]) => `<h2 id="${gid(t)}">${t} <span class="cnt">${l.length}体</span></h2>${t === '戦闘タイプ未確認' ? '<p class="note">公式の一覧に載っていないフェイス（ユニティのフェイスや、2021年7月より後に増えた物）です。</p>' : ''}<div class="tbl trust" data-ck="sp"><div class="r h"><div class="c-n">名前</div><div class="c-ty">戦闘タイプ</div><div class="c-tj">ジョブ</div></div>${l.sort((a, b) => a.id - b.id).map(s => `<div class="r" data-id="${s.id}"><div class="c-n"><a href="${BASE}spell/${s.id}.html">${esc(s.ja)}</a><small>${esc(s.en)}</small>${spAcq(s) || (g => g ? `<small class="acq1"><b>習得</b>${esc(g)}</small>` : '')(TP.getText(s))}</div><div class="c-ty">${esc(trustType(s) || '—')}</div><div class="c-tj">${jobTxt(s)}</div></div>`).join('')}</div>`).join('')}
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  };
  for (const [type, key, ja] of SPELL_TYPES) {
    const pageList = [...spells.values()].filter(s => s.type === type && s.ja && s.ja !== '.')
      .sort((a, b) => (Math.min(...parseLv(a.levels).map(x => x[1]), 999) - Math.min(...parseLv(b.levels).map(x => x[1]), 999)) || a.id - b.id);
    const list = pageList.filter(s => !DUPNO.has(s.id)); // 表に出す物。ページは pageList の全部に作る
    spCount.set(key, list.length);
    if (key === 'trust') writeTrust(list, ja); else write(`magic/${key}.html`, head(`${ja}の一覧（${list.length}件）｜${key === 'summon' ? '召喚獣の契約のしかた（クエスト）' : '覚えるジョブとLv・MP・詠唱'}｜${SITE_SHORT}`,
      `FF11の${ja}${list.length}件。覚えるジョブとレベル、消費MP、詠唱時間、再詠唱、属性、対象${key === 'blue' ? '、セットポイント、付く特性、セット中に上がる能力、連携属性' : ''}を一覧で。`, `${ORIGIN}/magic/${key}.html`)
      + `<main class="wide">${crumb('魔法', ja)}<h1>${ja} <span class="cnt">${list.length}件</span></h1>${spNav(key)}${listLead(key, BASE)}${key === 'song' ? `<p class="same"><a href="#count">歌は何曲までかかる？（歌数を増やす楽器）</a></p>` : key === 'ninjutsu' ? `<p class="same"><a href="#tool">忍術と忍具の早見表（代わりに使える上級忍具）</a></p>` : ''}${jobChipsFor(list)}
<div class="tbl spells${key === 'blue' ? ' blue' : ''}" data-ck="sp"><div class="r h"><div class="c-n">名前</div><div class="c-jl">覚えるジョブとLv</div><div class="c-m">MP</div><div class="c-m">詠唱</div><div class="c-m">再詠唱</div><div class="c-m">属性</div><div class="c-m">対象</div>${key === 'blue' ? '<div class="c-m">セット</div><div class="c-tr">特性</div><div class="c-bm">セット中の能力</div><div class="c-sc">連携属性</div>' : ''}</div>
${list.map(s => `<div class="r" data-id="${s.id}" data-j="${parseLv(s.levels).reduce((a, [j]) => a | (1 << j), 0)}"><div class="c-n"><a href="${BASE}spell/${s.id}.html">${esc(s.ja)}</a><small>${esc(s.en)}</small>${spAcq(s)}${SPM.effect(s) ? `<span class="abfx">${esc(SPM.effect(s).replace('。下の「契約の履行」を使える', ''))}</span>` : ''}</div><div class="c-jl">${lvText(s) || '<span class="nl">—</span>'}</div><div class="c-m">${s.mp_cost ?? ''}</div><div class="c-m">${s.cast_time ?? ''}秒</div><div class="c-m">${s.recast ?? ''}秒</div><div class="c-m el el${s.element}">${ELEMENT_JA[s.element] ?? ''}</div><div class="c-m">${tgt(s.targets || 0)}</div>${key === 'blue' ? `<div class="c-m">${blueOf(s) ? blueOf(s).sp : ''}</div><div class="c-tr">${esc(blueTrait(blueOf(s)))}</div><div class="c-bm">${esc(blueMod(s))}</div><div class="c-sc">${blueSc(blueOf(s))}</div>` : ''}</div>`).join('')}</div>
<p class="none" hidden>このジョブが覚える物はありません。</p>${key === 'summon' ? smnTable({ esc, BASE, ilink, name: i => (spells.get(i) || {}).ja || '' }) : ''}${key === 'blue' ? blueTraitHtml({ spells: pageList, blueOf, blueTrait, BASE, esc }) : ''}${key === 'song' ? songCount({ desc, items, hasPage: id => equipById.has(id), BASE, esc }) : ''}${key === 'ninjutsu' ? ninTools({ desc, items, hasPage: id => equipById.has(id) || itemCatOf.has(id), spells: list, BASE, esc }) : ''}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
    // 同じ系統の魔法：段階違い（Cure / Cure II…）と、最後の語が同じ物（Fire Threnody / Ice Threnody…）。同じ種類の中だけ
    const spBase = s => String(s.en || '').trim().replace(/:\s*(Ichi|Ni|San)$/i, '').replace(/\s+(I{1,3}|IV|VI?|V)$/i, '');
    const spLast = s => { const w = spBase(s).split(/\s+/); return w.length >= 2 ? w[w.length - 1].toLowerCase() : ''; };
    const minLv = s => Math.min(...parseLv(s.levels).map(x => x[1]), 999);
    const famOf = s => key === 'trust' ? [] : list.filter(o => o !== s && (spBase(o) === spBase(s) || (spLast(s) && spLast(o) === spLast(s)))).slice(0, 24);
    // 同じジョブが近いLvで覚える魔法：一番低いLvで覚えるジョブを基準に、同じ種類でLvの近い順に10件（系統の節に出た物は除く）
    const jobById = new Map(JOB_LIST.map(j => [j.id, j]));
    const nearJobOf = (s, fam) => {
      if (key === 'trust') return null;
      const lv = parseLv(s.levels).filter(([j]) => jobById.has(j)).sort((a, b) => a[1] - b[1])[0];
      if (!lv) return null;
      const [jid, l0] = lv; const skip = new Set(fam);
      const near = list.filter(o => o !== s && !skip.has(o)).map(o => [o, (parseLv(o.levels).find(([j]) => j === jid) || [])[1]])
        .filter(([, l]) => l != null).sort((a, b) => Math.abs(a[1] - l0) - Math.abs(b[1] - l0) || a[1] - b[1] || a[0].id - b[0].id).slice(0, 10)
        .sort((a, b) => a[1] - b[1] || a[0].id - b[0].id);
      return near.length ? { job: jobById.get(jid), lv: l0, near } : null;
    };
    // 同じ名前の魔法が2つある時（例：スリプガ 273・363）は、題名に番号を足して検索で見分けが付くようにする
    const jaCount = new Map(); for (const o of pageList) jaCount.set(o.ja, (jaCount.get(o.ja) || 0) + 1);
    const learnHtml = (s, sc) => { if (s.type === 'SummonerPact') return smnAcq(s.id, { esc, BASE, ilink, acqShort }); const jp = s.type === 'Trust' ? [] : parseLv(s.levels).filter(([j, l]) => l > 99 && jobS.get(j)); const gr = GEORES[s.id], indi = gr && list.find(o => o.ja === s.ja.replace(/^ジオ/, 'インデ')); const ba = BLUEACQ[s.id]; if (ba) { const li = ba.map(([m, l, z]) => `<li><b>${esc(m)}</b>${l ? ` Lv${esc(l)}` : ''} <span class="zn">${(t => (mapZs.has(z) ? `<a href="${BASE}maps/${z}.html">${t}</a>` : t))(esc(zoneJaById(z).replace("Ｕ１", "Ｕ")))}</span></li>`); return `<h2 id="learn">覚えられる敵 <span class="cnt">${ba.length}件</span></h2>${BLUEN[s.id] ? `<p>${BLUEN[s.id]}</p>` : ''}<ul class="acq">${li.slice(0, 12).join('')}</ul>${li.length > 12 ? `<details><summary>残りの${li.length - 12}件も見る</summary><ul class="acq">${li.slice(12).join('')}</ul></details>` : ''}<p class="note">外のウィキ（${BLUEFFO[s.id] ? `<a href="https://wiki.ffo.jp/html/${BLUEFFO[s.id]}.html" rel="noopener" target="_blank">FF11用語辞典</a>` : '<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0'}）から。この技を敵が使った後に倒すと、覚えることがあります。</p>`; } if (!sc && !jp.length && !gr) return ''; const w = sc && acqShort ? acqShort(sc, false).replace(/^<small class="acq1"><b>入手<\/b>|<\/small>$/g, '') : '';
      return `<h2 id="learn">覚え方</h2><ul class="acq">${sc ? `<li>巻物：<b><a href="${BASE}item/${sc}.html">${esc(iname(sc))}</a></b>${w ? `<br>入手：${w}` : ''}</li>` : ''}${jp.length ? `<li>ジョブポイント：${jp.map(([j, l]) => `<b>${esc(jobS.get(j).ja)}</b>はLv99で合計${l}`).join('・')}を使うと、使えるようになる</li>` : ''}${gr ? `<li>場所：<b>${mapZs.has(gr[0]) ? `<a href="${BASE}maps/${gr[0]}.html">${esc(zoneJaById(gr[0]))}</a>` : esc(zoneJaById(gr[0]))} ${gr[1]}</b> の“Geomantic Reservoir”を調べる（風水士Lv${gr[2]}から）</li>${indi ? `<li>先に覚えておく魔法：<a href="${BASE}spell/${indi.id}.html">${esc(indi.ja)}</a></li>` : ''}` : ''}</ul>${gr ? '<p class="note">場所は外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）から。</p>' : ''}`; };
    for (const s of pageList) {
      const sc = scrollOf.get((s.en || '').toLowerCase()) || (s.type === 'Trust' ? undefined : plateOf.get(s.ja));
      const fam = famOf(s);
      const dupTwin = jaCount.get(s.ja) > 1 ? pageList.filter(o => o !== s && o.ja === s.ja) : [];
      const nj = nearJobOf(s, fam);
      // フェイス：同じ戦闘タイプのフェイス（品番の近い順に12件）
      const tt = key === 'trust' ? trustType(s) : '';
      const sameT = tt ? list.filter(o => o !== s && trustType(o) === tt).sort((a, b) => Math.abs(a.id - s.id) - Math.abs(b.id - s.id)).slice(0, 12).sort((a, b) => a.id - b.id) : [];
      write(`spell/${s.id}.html`, (key === 'trust' ? head(`${s.ja}｜フェイス｜習得方法・使う魔法とWS・動き方｜${SITE_SHORT}`, (g => g ? `FF11のフェイス「${s.ja}」${trustType(s) ? `（${trustType(s)}）` : ''}の習得方法：${g.replace(/。$/, '')}。戦闘タイプとジョブ、使うWS・魔法、動き方も。` : `FF11のフェイス「${s.ja}」の習得のしかた、戦闘タイプ${trustType(s) ? `（${trustType(s)}）` : ''}とジョブ、武器・アビリティ、使うWSと連携属性、使う魔法とレベル、動き方。`)(TP.getText(s)), `${ORIGIN}/spell/${s.id}.html`) : head(`${s.ja}${dupTwin.length ? `（番号${s.id}）` : ''}｜${ja}の${NOLEARN.has(s.id) ? '消費MP・詠唱時間' : `${learnHtml(s, sc) ? '覚え方・' : ''}覚えるジョブとLv`}${SPM.effect(s) ? '・効果' : ''}｜${SITE_SHORT}`, `${s.ja}（${ja}${dupTwin.length ? `・番号${s.id}` : ''}）${NOLEARN.has(s.id) ? 'は、プレイヤーは覚えられない魔法' : 'を覚えるジョブとレベル'}${(t => t ? `は${t}` : '')(parseLv(s.levels).filter(([j]) => jobS.get(j)).map(([j, l]) => jobS.get(j).ja + (l > 99 ? `（ジョブポイント${l}）` : `Lv${l}`)).join('・'))}。消費MP${s.mp_cost}、詠唱${s.cast_time}秒、再詠唱${s.recast}秒${s.element < 8 && ELEMENT_JA[s.element] ? `、${ELEMENT_JA[s.element]}属性` : ''}${(t => t ? `、対象は${String(t).replace(/<[^>]+>/g, '')}` : '')(tgt(s.targets || 0))}。${SPM.effect(s) ? `効果：${SPM.effect(s)}` : ''}`, `${ORIGIN}/spell/${s.id}.html`))
        + `<main class="item">${crumb(`<a href="${BASE}magic/${key}.html">${ja}</a>`, esc(s.ja))}
<section class="ihead"><div class="nm"><h1>${esc(s.ja)}</h1><small>${esc(s.en)}</small></div>
<div class="badges"><a class="bd cat" href="${BASE}magic/${key}.html">${ja}</a>${skills.get(s.skill) && s.type !== 'Trust' ? `<span class="bd">${esc(skills.get(s.skill).ja)}</span>` : ''}<span class="bd">MP ${s.mp_cost}</span><span class="bd">詠唱 ${s.cast_time}秒</span><span class="bd">再詠唱 ${s.recast}秒</span>${enmityBadge(s.id, BASE)}<span class="bd el${s.element}">${ELEMENT_JA[s.element] ?? ''}</span><span class="bd">対象：${tgt(s.targets || 0)}</span>${blueOf(s) ? `<span class="bd il">セット ${blueOf(s).sp}</span>${blueMod(s) ? `<span class="bd">セット中：${esc(blueMod(s))}</span>` : ''}${blueTrait(blueOf(s)) ? `<span class="bd">特性：${esc(blueTrait(blueOf(s)))}</span>` : ''}${blueSc(blueOf(s))}` : ''}</div>
${s.type === 'Trust' ? `<div class="jobsrow"><span class="lbl">戦闘タイプ</span><span class="lvs">${esc(trustType(s) || '—')}</span><span class="lbl">ジョブ</span><span class="lvs">${jobTxt(s)}</span></div>` : `<div class="jobsrow"><span class="lbl">覚えるジョブとLv</span><span class="lvs">${lvText(s) || `<span class="nl">—${NOLEARN.has(s.id) ? '（プレイヤーは覚えられません）' : ''}</span>`}</span></div>`}</section>
<div class="extl"><a href="${ffo(s.ja)}" rel="noopener" target="_blank">FF11用語辞典で見る（効果・入手）</a><a href="https://www.bg-wiki.com/ffxi/${encodeURIComponent((s.en || '').replace(/ /g, '_'))}" rel="noopener" target="_blank">BG-Wiki（英語）</a></div>
${dupTwin.length ? `<p class="note">同じ名前の${ja}がもう1つあります（ゲームのデータ上の番号違い）：${dupTwin.map(o => `<a href="${BASE}spell/${o.id}.html">番号${o.id}</a>（再詠唱${o.recast}秒）`).join('・')}。このページは番号${s.id}（再詠唱${s.recast}秒）です。</p>` : ''}
${(h => h && h + "\n")(SPM.html(s))}${s.type === 'Trust' ? TP.html(s) : TP.spellUsers(s)}${learnHtml(s, sc)}${autoSk.spellHtml(s.id, iname)}${(k => { if (!k) return ''; const what = (skills.get(s.skill) || {}).ja || ja; mbList.push([s, k, ELEMENT_JA[s.element], what]); return mbHtml(ELEMENT_JA[s.element], k, { SC_JA, esc, BASE, name: s.ja, what }); })(mbKind(s, (skills.get(s.skill) || {}).ja, blueOf(s)))}
${fam.length ? `<h2>同じ系統の${ja} <span class="cnt">${fam.length}件</span></h2><div class="tbl spells fam"><div class="r h"><div class="c-n">名前</div><div class="c-jl">覚えるジョブとLv</div><div class="c-m">MP</div><div class="c-m">属性</div></div>${fam.sort((a, b) => minLv(a) - minLv(b) || a.id - b.id).map(o => `<div class="r"><div class="c-n"><a href="${BASE}spell/${o.id}.html">${esc(o.ja)}</a><small>${esc(o.en)}</small></div><div class="c-jl">${lvText(o) || '<span class="nl">—</span>'}</div><div class="c-m">${o.mp_cost ?? ''}</div><div class="c-m el el${o.element}">${ELEMENT_JA[o.element] ?? ''}</div></div>`).join('')}</div>` : ''}
${nj ? `<h2>${esc(nj.job.ja)}が${nj.lv > 99 ? 'ジョブポイントで' : `Lv${nj.lv}前後で`}覚える${ja} <span class="cnt">${nj.near.length}件</span></h2><div class="tbl spells fam"><div class="r h"><div class="c-n">名前</div><div class="c-jl">${esc(nj.job.jas || nj.job.ja)}のLv</div><div class="c-m">MP</div><div class="c-m">属性</div></div>${nj.near.map(([o, l]) => `<div class="r"><div class="c-n"><a href="${BASE}spell/${o.id}.html">${esc(o.ja)}</a><small>${esc(o.en)}</small></div><div class="c-jl">${lvJp(l)}</div><div class="c-m">${o.mp_cost ?? ''}</div><div class="c-m el el${o.element}">${ELEMENT_JA[o.element] ?? ''}</div></div>`).join('')}</div><p class="note"><a href="${BASE}magic/${key}.html">${ja}の一覧</a>で、ジョブを絞って全部を見られます。</p>` : ''}
${sameT.length ? `<h2>同じ戦闘タイプ（${esc(tt)}）のフェイス <span class="cnt">${sameT.length}件</span></h2><div class="tbl trust fam"><div class="r h"><div class="c-n">名前</div><div class="c-tj">ジョブ</div></div>${sameT.map(o => `<div class="r"><div class="c-n"><a href="${BASE}spell/${o.id}.html">${esc(o.ja)}</a><small>${esc(o.en)}</small></div><div class="c-tj">${jobTxt(o)}</div></div>`).join('')}</div><p class="note"><a href="${BASE}magic/trust.html">フェイスの一覧</a>で、戦闘タイプごとに全部を見られます。</p>` : ''}
</main>` + foot);
    }
  }
  function jobChipsFor(list) {
    const used = new Set(list.flatMap(s => parseLv(s.levels).map(([j]) => j)));
    if (used.size < 2) return '';
    return `<div class="jfilter"><span class="lbl">ジョブで絞る：</span><button type="button" data-job="" class="on">すべて</button>${JOB_LIST.filter(j => used.has(j.id)).map(j => `<button type="button" data-job="${j.id}" title="${esc(j.ja)}">${esc(j.jas)}</button>`).join('')}</div>`;
  }

  // ── ウェポンスキル（武器の種類ごと・覚えるスキル値の順・使えるジョブ）
  // 覚え方の元：LandSandBoat の data/weapon_skills.yaml（lsb.ws[id] = [スキル値, ジョブのビット, メインのみ, 習得が要る]）
  const wsBySkill = new Map();
  for (const w of wss.values()) { if (!w.ja || w.ja === '.') continue; const s = (skills.get(w.skill) || {}).ja || 'その他'; if (!wsBySkill.has(s)) wsBySkill.set(s, []); wsBySkill.get(s).push(w); }
  // 番号だけが違い、中身がまったく同じWS（剣山獄など5組）は、一覧では若い番号の1行だけにする。ページは残す（2026-12-30）
  const wsFull = new Map([...wsBySkill].map(([k, l]) => [k, [...l]])); { const seen = new Set(); for (const [k, l] of wsBySkill) wsBySkill.set(k, l.filter(w => { const { id, ...r } = w, n = JSON.stringify(r); return !seen.has(n) && seen.add(n); })); }
  const wsSkills = [...wsBySkill.keys()].sort((a, b) => (wsBySkill.get(a)[0].skill || 99) - (wsBySkill.get(b)[0].skill || 99));
  const scCell = w => [w.skillchain_a, w.skillchain_b, w.skillchain_c].filter(Boolean).map(x => `<span class="sc sc-${esc(x)}">${esc(SC_JA[x] || x)}</span>`).join('');
  const wsKey = s => 'ws-' + (wsBySkill.get(s)[0].skill || 0);
  const jobGrid = mask => {
    if (!mask) return '<span class="nl">—</span>';
    const n = JOB_LIST.filter(j => mask & (1 << j.id)).length;
    if (n >= 22) return '<span class="jb all">全ジョブ</span>';
    return `<span class="jb">${JOB_LIST.map(j => (mask & (1 << j.id) ? `<b title="${esc(j.ja)}">${esc(j.jas)}</b>` : `<i>${esc(j.jas)}</i>`)).join('')}</span>`;
  };
  // [スキル値, 印, 印の色, 並びの組]：スキル値のある物はスキル値の順、ない物は後ろに組ごと
  const wsHow = w => {
    const x = lsb.ws && lsb.ws[w.id];
    if (!x) return [0, '', '', 9];
    const [lv, , main, un] = x;
    if (lv && un && lv >= 357) return [lv, 'メリポ', 'mp', 0];
    if (lv && un) return [lv, 'クエスト', 'qu', 0];
    if (lv) return [lv, main ? 'メインのみ' : '', 'mo', 0];
    if (un) return [0, '武器で習得', 'wp', 1];
    if (main && !x[1]) return [0, 'レリック', 'wp', 2];
    return [0, '専用の武器', 'wp', 3];
  };
  const wsTag = h => (h[1] ? `<span class="tag ab-${h[2]}">${h[1]}</span>` : '');
  // 修正項目とTP補正（lsb.wsStat[id]：m=[[能力,下,上]]、f=fTP、c=クリティカル、a=命中、k=攻撃力、d=効果時間がTPで変わる、h=回復などの倍率。値はTP1000/2000/3000）
  const n2 = x => String(+Number(x).toFixed(2));
  const varies = v => v && new Set(v).size > 1;
  const WSTP = JSON.parse(fs.readFileSync(new URL('./ws_tp.json', import.meta.url), 'utf8'));
  const wsMod = w => {
    const x = [21, 22].includes(w.id) ? { m: [['MND', 100, 100]] } : (WSTP._num[w.id] || {}).m ? WSTP._num[w.id] : lsb.wsStat && lsb.wsStat[w.id]; // エナジースティール・エナジードレインは元データに修正が無い。用語辞典 686・687 と外のウィキがどちらも MND100%（2026-12-27）
    if (!x || !x.m) return '<span class="nl">—</span>';
    return x.m.map(([s, lo, hi]) => `<span class="wm">${s}${lo === hi ? lo : `${lo}〜${hi}`}%${lo === hi ? '' : '<small>メリポ</small>'}</span>`).join('');
  };
  const wsTp = w => {
    // 2026-12-03 ボス「TPで変わらないと書いてるが基本全部変わる」：数字は LSB（wsStat）、何が変わるかは src/ws_tp.json（2026-12-26 に全部を公開データ・FF11用語辞典・FFXIclopedia で確かめ直した）と合わせる。
    // 数字があれば数字、無ければ「TPで変わる」（量は不明）
    // ws_tp.json の _num は LSB の数字を置き換える物（ピアシングアロー・スプリットショットは FFXIclopedia と同じ。短勁のTP2000だけはボスの指示のBG-Wikiの数字）
    const x = { ...((lsb.wsStat && lsb.wsStat[w.id]) || {}), ...((WSTP._num && WSTP._num[w.id]) || {}) };
    const b = new Set(WSTP[w.id] || []);
    if (!Object.keys(x).length && !b.size) return '<span class="nl">—</span>';
    const t = [];
    if (varies(x.f)) t.push(['ダメージ', x.f.map(n2).join(' / ') + (x.ap ? '<small>資料で少し違う</small>' : '')]); else if (b.has('dm')) t.push(['ダメージ', 'TPで変わる']);
    if (varies(x.ig)) t.push(['防御無視', x.ig.map(v => n2(v * 100)).join(' / ') + '%']); else if (b.has('ig')) t.push(['防御無視', 'TPで変わる']);
    if (varies(x.c)) t.push(['クリティカル', x.c.map(v => n2(v <= 1 ? v * 100 : v)).join(' / ') + '%']); else if (b.has('cr')) t.push(['クリティカル', 'TPで変わる']);
    if (varies(x.a)) t.push(['命中', x.a.map(v => (v < 0 ? '−' + n2(-v) : '+' + n2(v))).join(' / ')]); else if (b.has('ac')) t.push(['命中', 'TPで変わる']);
    if (varies(x.k)) t.push(['攻撃力', x.k.map(v => '×' + n2(v)).join(' / ')]); else if (b.has('at')) t.push(['攻撃力', 'TPで変わる']);
    if (x.r === 1 || b.has('ra')) t.push(['範囲', 'TPで広がる<small>量は不明</small>']);
    if (x.pr) t.push(['追加効果', '確率 ' + x.pr.join(' / ') + '%']); else if (b.has('pr')) t.push(['追加効果', '確率がTPで変わる']);
    if (x.d || b.has('du')) t.push(['効果時間', 'TPで延びる']);
    if (b.has('po')) t.push(['効果の強さ', 'TPで変わる']);
    if (!x.f && varies(x.h)) t.push(['回復', x.h.map(v => '×' + n2(v)).join(' / ')]); else if (x.dr || b.has('am')) t.push(['吸収・回復量', 'TPで増える']);
    if (x.en || b.has('en')) t.push(['敵対心', 'TPで変わる']);
    if (x.am || b.has('af')) t.push(['アフターマス', 'TPで変わる']);
    if (x.r === 2 && !b.has('ra')) t.push(['範囲', 'TPで広がるかは資料なし']);
    if (!t.length) return x.f ? '<span class="tpn">ダメージの倍率は同じ<small>ほかに変わる所は資料なし</small></span>' : '<span class="nl">—</span>';
    return t.map(([k, v]) => `<span class="tp"><i>${k}</i>${v}</span>`).join('');
  };
  const wsSort = (a, b) => { const x = wsHow(a), y = wsHow(b); return (x[3] - y[3]) || (x[0] - y[0]) || (a.id - b.id); };
  write('ws/index.html', head(`ウェポンスキルの一覧（${[...wsBySkill.values()].flat().length}件）｜覚えるスキル値・使えるジョブ・連携属性｜${SITE_SHORT}`, 'FF11のウェポンスキルを武器の種類ごとに、覚えるスキル値の順で一覧。使えるジョブ、クエスト・メリポ・エンピリアンなどの覚え方、連携属性（光・闇・核熱・分解…）つき。', `${ORIGIN}/ws/index.html`)
    + `<main class="wide">${crumb('ウェポンスキル')}<h1>ウェポンスキル <span class="cnt">${[...wsBySkill.values()].flat().length}件</span></h1>
<p class="lead">武器の種類ごとに、覚えるスキル値の順です。印の意味：<span class="tag ab-qu">クエスト</span>クエストで覚える　<span class="tag ab-mp">メリポ</span>メリットポイントで覚える　<span class="tag ab-mo">メインのみ</span>サポートジョブでは使えない　<span class="tag ab-wp">武器で習得</span>決まった武器を使って覚える（ミシックなどはWSポイント、エンピリアンはクエスト「クポフリートの秘術」）　<span class="tag ab-wp">レリック</span><span class="tag ab-wp">専用の武器</span>その武器を持つと使える。名前を押すと、連携になる相手の技と、そのWSの名前が性能に書かれている装備が出ます。連携の作り方とMBになる魔法は <a href="${BASE}mb.html">連携とマジックバーストの早見表</a> にまとめました。クエストのWSで要る <a href="#wspoint">WSポイントのため方</a> は、一覧の下にあります。</p>
<nav class="catnav"><div><span class="lbl">武器</span>${wsSkills.map(s => `<a href="#${wsKey(s)}">${esc(s)}</a>`).join('')}</div></nav>
${wsSkills.map(s => `<h2 id="${wsKey(s)}">${esc(s)} <span class="cnt">${wsBySkill.get(s).length}件</span></h2><div class="tbl ws" data-ck="ws"><div class="r h"><div class="c-no">スキル</div><div class="c-n">名前</div><div class="c-jb">使えるジョブ</div><div class="c-wm">修正</div><div class="c-tp">TP補正（TP1000 / 2000 / 3000）</div><div class="c-sc">連携属性</div><div class="c-x">用語辞典</div></div>${wsBySkill.get(s).sort(wsSort).map(w => { const h = wsHow(w); return `<div class="r" data-id="${w.id}"><div class="c-no">${h[0] || '—'}</div><div class="c-n"><b><a href="${BASE}ws/${w.id}.html">${esc(w.ja)}</a></b>${wsTag(h)}<small>${esc(w.en)}</small></div><div class="c-jb">${jobGrid(lsb.ws && lsb.ws[w.id] ? lsb.ws[w.id][1] : 0)}</div><div class="c-wm">${wsMod(w)}</div><div class="c-tp">${wsTp(w)}</div><div class="c-sc">${scCell(w) || '<span class="nl">—</span>'}</div><div class="c-x"><a href="${ffo(w.ja)}" rel="noopener" target="_blank">見る</a></div></div>`; }).join('')}</div>`).join('')}
<h2 id="wspoint" data-a="WSポイント・WSポイントのため方・ウェポンスキルポイント・潜在消し・潜在外し・潜在消しのやり方・奥義クエスト・奥義・EVWS・WSクエスト・トライアル武器・トライアルウェポン・鎮魂武器・神器">WSポイントのため方（潜在消し）</h2>
<p>クエストで覚えるウェポンスキルなどは、決まった武器を装備してウェポンスキルを当て、武器にポイントをためると進みます。1発で5点、自分のウェポンスキルで連携が出ると、さらに増えます（2025年5月12日のバージョンアップからの点数）。</p>
<div class="tw"><table class="grid"><tr><th>1発で入る点</th><th>連携なし</th><th>レベル1連携</th><th>レベル2連携</th><th>レベル3連携</th></tr><tr><th>点数</th><td>5</td><td>7</td><td>9</td><td>11</td></tr><tr><th>300点までの回数</th><td>60</td><td>43</td><td>34</td><td>28</td></tr></table></div>
<div class="tbl simple2"><div class="r h"><div class="c-n">武器と要る点</div><div class="c-fx">何のためか・たまるとどうなるか</div></div><div class="r"><div class="c-n">トライアルウェポン<small>300点</small></div><div class="c-fx">上の一覧で「クエスト」の印があるWS。たまると武器の潜在能力が消えます。依頼した人に渡すと、次はNMとの戦いです。</div></div><div class="r"><div class="c-n">トライアルウェポン（Lv99）<small>300点</small></div><div class="c-fx">デミディエーションとエクズデーション。たまると、その武器を装備している間だけ使えます。依頼した人に渡すと覚えます。</div></div><div class="r"><div class="c-n">鎮魂武器<small>250点</small></div><div class="c-fx">ミシックWS（クエスト「神器」）。たまると、装備している間だけ使えます。ジュノ下層（H-9）の Zalsuhm に渡すと覚えます。</div></div><div class="r"><div class="c-n">獣神印章30枚のBFの武器<small>500点</small></div><div class="c-fx">たまると武器の潜在能力が出て、強くなります。</div></div></div>
<p>エンピリアンWSは、WSポイントでは覚えません。クエスト<a href="${BASE}echoes.html#ws">「クポフリートの秘術」</a>で覚えます。</p>
<h3 id="wspoint-ng">たまらない時に見る所</h3>
<ul><li>武器をメインの欄に装備しているか。弓と銃は、遠隔武器の欄です。サブの欄では入りません。</li><li>その武器のウェポンスキルを撃っているか。弓や銃の分は、近接のウェポンスキルでは入りません。</li><li>当たっているか。外れた分は入りません。</li><li>経験値の入る相手か。練習相手にもならない敵では入りません（レベルシンク中は、下げたレベルから見て経験値が入ればたまります）。</li><li>カンパニエの敵や、メリットポイントでスキルを上げて使えるようになったウェポンスキルでは入りません。</li><li>クエストを受けてから撃っているか。「神器」は、受ける前の分がたまりません。</li></ul>
<p>潜在能力が消えたかは、武器を付け外しして、HPなどの上乗せが無くなったかで分かります。画面に知らせは出ません。</p>
<p class="note">点数と条件は「FF11用語辞典」の潜在消し・トライアルウェポン・神器・先の剣の記事が元です。回数は、毎回同じ点が入った時の計算です。</p>
<p class="src">覚えるスキル値・使えるジョブ・覚え方・修正・TP補正の数字は、有志が公開しているデータから（ピアシングアロー・スプリットショットの防御無視は <a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0、短勁の防御無視はBG-Wikiの数字）。何がTPで変わるかは、同じデータと、FF11用語辞典・FFXIclopedia の各WSの説明で確かめています。「TPで変わる」とだけある所は、どれだけ変わるかがまだ分かっていません。修正・TP補正の数字は目安です（資料によって少し違います）。「ダメージ」はダメージの倍率（fTP）、「回復」は回復量の倍率、「防御無視」は敵の防御力を無視する割合です。表に出ていない所でも、TPで変わることがあります。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);

  const wsp = writeWsPages({ trustUsers: TP.wsUsers, wss, groups: new Map(wsSkills.map(s => [s, wsFull.get(s).sort(wsSort)])), listed: new Set([...wsBySkill.values()].flat().map(w => w.id)), items, desc, hasPage: id => equipById.has(id) || itemCatOf.has(id), ranks: lsb.ranks, blogUses, JOB_LIST, SC_JA, lsb, wsHow, wsTag, wsMod, wsTp, scCell, jobGrid, wsKey, write, head, foot, esc, BASE, ORIGIN, SITE_SHORT, crumb, ffo });
  console.log('MBになる魔法', writeMbPage({ spells: mbList, SC_JA, esc, BASE, ORIGIN, SITE_SHORT, head, foot, write, crumb }));
  for (const u of wsp.thin) { const i = urls.indexOf(u); if (i >= 0) urls.splice(i, 1); }
  console.log('WSのページ', wsp.count, '装備', wsp.gear, 'ブログ', wsp.blog, '検索に載せない', wsp.thin.length);

  // ── アビリティ（ジョブごと・覚えるレベルの順）
  // 覚え方の元：LandSandBoat の abilities.sql（lsb.abil[id] = [ジョブ, Lv, 再使用の秒, 取り方の印]）
  const abByType = new Map();
  for (const a of abils.values()) { if (!a.ja || a.ja === '.') continue; if (!abByType.has(a.type)) abByType.set(a.type, []); abByType.get(a.type).push(a); }
  const TYPE_JA = new Map(JA_TYPES.map(([t, , ja]) => [t, ja]));
  const abAll = [...abByType.values()].flat();
  // 再使用の直し：[番号, 元の値, 正しい値]。デコイショットは公式 2021.5.10 で5分→3分（元の値が変わったら直さない。照合は README の「再使用時間」）
  for (const [id, was, now] of [[286, 300, 180]]) { const x = lsb.abil && lsb.abil[id]; if (x && x[2] === was) x[2] = now; }
  const abX = a => (lsb.abil && lsb.abil[a.id]) || null;
  const recastTxt = s => (s <= 1 ? '' : s % 3600 === 0 ? `${s / 3600}時間` : s >= 60 ? (s % 60 ? `${Math.floor(s / 60)}分${s % 60}秒` : `${s / 60}分`) : `${s}秒`);
  const isSp = (a, x) => a.type === 'JobAbility' && x && x[2] === 3600 && (x[1] === 0 || x[1] === 96);
  const abTags = a => {
    const x = abX(a); if (!x) return '';
    const t = [];
    if (isSp(a, x)) t.push(['sp', x[1] === 96 ? 'SPアビ2' : 'SPアビ']);
    if (x[3] & 1) t.push(['mp', 'メリポ']);
    if (x[3] & 2) t.push(['wp', 'アストラルフロウ中']);
    if (x[3] & 4) t.push(['mo', 'メインのみ']);
    if (x[3] & 16) t.push(['qu', '白のグリモア']);
    if (x[3] & 32) t.push(['qu', '黒のグリモア']);
    return t.map(([c, s]) => `<span class="tag ab-${c}">${s}</span>`).join('');
  };
  const abLv = a => { const x = abX(a); if (!x) return 999; return x[1] === 0 ? 1 : x[1]; };
  const abSort = (a, b) => (abLv(a) - abLv(b)) || (a.id - b.id);
  const cost = a => (a.type === 'Scholar' ? '' : a.mp_cost > 1 ? `MP ${a.mp_cost}` : a.tp_cost ? `TP ${a.tp_cost}` : ''); // 戦術魔道書はチャージ制、MP1は表の仮の値
  const abHead = (lv = true) => `<div class="r h">${lv ? '<div class="c-no">Lv</div>' : ''}<div class="c-n">名前</div><div class="c-ty">種類</div><div class="c-m">再使用</div><div class="c-m">消費</div><div class="c-x">用語辞典</div></div>`;
  // チャージ制（LSB abilities_charges）：最後に覚える段の回数と、1回たまる時間。段の一覧は title に
  // 「ほんきだせ」（あやつったペットだけ＝印128）は「しじをさせろ」と再使用の番号が同じだが、チャージ制ではなく再使用90秒（用語辞典 3325・2027-01-01）
  const chOf = x => { if (x && x[3] & 128) return null; const l = x && x[4] && lsb.abch && lsb.abch[x[4]]; return l ? l.filter(c => c[0] === x[0]) : null; };
  const recastCell = x => {
    const ch = chOf(x); if (!ch || !ch.length) return x ? recastTxt(x[2]) : '';
    const top = ch[ch.length - 1];
    const tip = ch.map(c => `Lv${c[1]}：${c[2]}回・${recastTxt(c[3])}ごと`).join(' ／ ') + (top[4] ? '（メリポで短くなる）' : '');
    return `<span title="${esc(tip)}">チャージ${top[2]}回<br><small>${recastTxt(top[3])}ごと${ch.length > 1 ? '（Lv' + top[1] + '）' : ''}</small></span>`;
  };
  const TRFX = JSON.parse(fs.readFileSync(new URL('./trfx.json', import.meta.url), 'utf8')); // 特性の効果（src/trfx.json）。段階のある物は最初の段階にだけ出す
  // アビリティの効果（src/abfx.json・番号 → 短い文。元はFF11用語辞典。手で回す：README「アビリティの効果」）
  const ABFX = (() => { try { return JSON.parse(fs.readFileSync(new URL('./abfx.json', import.meta.url), 'utf8')); } catch { return {}; } })();
  const abRow = (a, lv = true) => { const x = abX(a); return `<div class="r" data-id="${a.id}">${lv ? `<div class="c-no">${x ? abLv(a) : '—'}</div>` : ''}<div class="c-n"><b>${esc(a.ja)}</b>${abTags(a)}<small>${esc(a.en)}</small>${enmityAb(a.id, BASE)}${ABFX[a.id] ? `<span class="abfx">${esc(ABFX[a.id])}</span>` : ''}</div><div class="c-ty">${esc(TYPE_JA.get(a.type) || '')}</div><div class="c-m">${recastCell(x)}</div><div class="c-m">${cost(a)}</div><div class="c-x"><a href="${ffo(a.ja)}" rel="noopener" target="_blank">見る</a></div></div>`; };
  const abTbl = (list, lv = true) => `<div class="tbl ab${lv ? '' : ' nolv'}" data-ck="ab">${abHead(lv)}${list.map(a => abRow(a, lv)).join('')}</div>`;
  const AVATARS = ['カーバンクル', 'ケット・シー', 'イフリート', 'タイタン', 'リヴァイアサン', 'ガルーダ', 'シヴァ', 'ラムウ', 'フェンリル', 'ディアボロス', 'セイレーン', 'アトモス', 'オーディン', 'アレキサンダー', 'そのほか'];
  const isBp = a => /^BloodPact/.test(a.type);
  const used = new Set();
  const jobAbHtml = new Map(); // ジョブ別ページに出す分
  const jobSec = j => {
    const mine = abAll.filter(a => { const x = abX(a); return x && x[0] === j.id; });
    const main = mine.filter(a => !isBp(a) && a.type !== 'Monster').sort(abSort);
    let extra = '';
    if (j.id === 15) { // 召喚士：召喚獣ごとの契約の履行（LSBに無い物も番号から）
      const bps = abAll.filter(a => isBp(a) && avatarOf(a.id) !== 'そのほか' && (!abX(a) || abX(a)[0] === 15));
      bps.forEach(a => used.add(a.id));
      extra = `<h3>契約の履行（召喚獣ごと） <span class="cnt">${bps.length}件</span></h3>` + AVATARS.filter(v => bps.some(a => avatarOf(a.id) === v)).map(v => `<h4>${v}</h4>${abTbl(bps.filter(a => avatarOf(a.id) === v).sort(abSort))}`).join('');
    }
    if (j.id === 9) { // 獣使い：ペットの技（使える技はペットごとに違う）
      const pm = mine.filter(a => a.type === 'Monster').sort((a, b) => a.id - b.id);
      if (pm.length) extra = `<details class="abmore"><summary>ペットの技 <span class="cnt">${pm.length}件</span>（呼び出したペットごとに使える技が違います）</summary>${abTbl(pm, false)}</details>`;
    }
    if (j.id === 14) { // 竜騎士：飛竜が使うブレス
      const br = abAll.filter(a => { const x = abX(a); return x && x[0] === 0; }).sort(abSort);
      br.forEach(a => used.add(a.id));
      if (br.length) extra = `<h3>飛竜のブレス <span class="cnt">${br.length}件</span></h3>${abTbl(br)}`;
    }
    mine.forEach(a => { if (j.id === 9 || a.type !== 'Monster') used.add(a.id); });
    const n = main.length + (extra ? (extra.match(/class="r" data-id/g) || []).length : 0);
    jobAbHtml.set(j.id, { n, html: abTbl(main) + extra });
    return `<h2 id="ab-j${j.id}">${esc(j.ja)} <span class="cnt">${n}件</span></h2>${abTbl(main)}${extra}`;
  };
  const jobHtml = JOB_LIST.map(jobSec).join('');
  const rest = abAll.filter(a => !used.has(a.id)).sort((a, b) => a.id - b.id);
  write('ability/index.html', head(`アビリティの一覧（${abAll.length}件）｜ジョブごと・覚えるレベル・メリポ・SPアビ｜${SITE_SHORT}`, 'FF11のアビリティをジョブごとに、覚えるレベルの順で一覧。SPアビ・メリポ・メインのみの印、再使用時間、召喚士は召喚獣ごとの契約の履行つき。', `${ORIGIN}/ability/index.html`)
    + `<main class="wide">${crumb('アビリティ')}<h1>アビリティ <span class="cnt">${abAll.length}件</span></h1>
<p class="lead">ジョブごとに、覚えるレベルの順です。印の意味：<span class="tag ab-sp">SPアビ</span>1時間に1回の特別なアビリティ（SPアビ2はLv96）　<span class="tag ab-mp">メリポ</span>メリットポイントで覚える（Lv75から）　<span class="tag ab-mo">メインのみ</span>サポートジョブでは使えない。</p>
<nav class="catnav"><div><span class="lbl">ジョブ</span>${JOB_LIST.map(j => `<a href="#ab-j${j.id}" title="${esc(j.ja)}">${esc(j.jas)}</a>`).join('')}${rest.length ? '<a href="#ab-other">そのほか</a>' : ''}</div></nav>
${jobHtml}
${rest.length ? `<h2 id="ab-other">そのほか <span class="cnt">${rest.length}件</span></h2><p class="lead">覚えるジョブ・レベルが元の表に無い物です。</p>${abTbl(rest, false)}` : ''}
<p class="src">覚えるジョブ・レベル・再使用時間・メリポなどの印は、有志が公開しているデータから。ジョブポイントで変わる再使用時間は入っていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);

  // ── ジョブ別ページに出す部分（アビリティ・魔法・WS・ジョブ特性）
  const byJob = new Map();
  const SP_JA = new Map(SPELL_TYPES.map(([t, , ja]) => [t, ja]));
  const spAll = [...spells.values()].filter(s => s.ja && s.ja !== '.' && s.type !== 'Trust' && !DUPNO.has(s.id));
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const lvShow = l => (l > 99 ? `<span title="ジョブポイント">JP${l}</span>` : l);
  for (const j of JOB_LIST) {
    const bit = 1 << j.id;
    // 魔法（覚えるLvの順。100より上はジョブポイントの数）
    const sp = spAll.map(s => [s, (parseLv(s.levels).find(([x]) => x === j.id) || [])[1]]).filter(([, l]) => l != null).sort((a, b) => (a[1] - b[1]) || (a[0].id - b[0].id));
    const spHtml = sp.length ? `<div class="tbl jsp"><div class="r h"><div class="c-no">Lv</div><div class="c-n">名前</div><div class="c-ty">種類</div><div class="c-m">MP</div></div>${sp.map(([s, l]) => `<div class="r"><div class="c-no">${lvShow(l)}</div><div class="c-n"><a href="${BASE}spell/${s.id}.html">${esc(s.ja)}</a><small>${esc(s.en)}</small>${spAcq(s)}</div><div class="c-ty">${esc(SP_JA.get(s.type) || '')}</div><div class="c-m">${s.mp_cost ?? ''}</div></div>`).join('')}</div>` : '';
    // WS（武器ごと・覚えるスキル値の順）
    const wsMine = [...wsBySkill.entries()].map(([sk, l]) => [sk, l.filter(w => lsb.ws && lsb.ws[w.id] && (lsb.ws[w.id][1] & bit)).sort(wsSort)]).filter(([, l]) => l.length)
      .sort((a, b) => wsSkills.indexOf(a[0]) - wsSkills.indexOf(b[0]));
    const wsN = wsMine.reduce((a, [, l]) => a + l.length, 0);
    const wsHtml = wsMine.map(([sk, l]) => `<h4>${esc(sk)} <span class="cnt">${l.length}件</span></h4><div class="tbl jws"><div class="r h"><div class="c-no">スキル</div><div class="c-n">名前</div><div class="c-wm">修正</div><div class="c-tp">TP補正（1000 / 2000 / 3000）</div><div class="c-sc">連携属性</div></div>${l.map(w => { const h = wsHow(w); return `<div class="r"><div class="c-no">${h[0] || '—'}</div><div class="c-n"><b><a href="${BASE}ws/${w.id}.html">${esc(w.ja)}</a></b>${wsTag(h)}<small>${esc(w.en)}</small></div><div class="c-wm">${wsMod(w)}</div><div class="c-tp">${wsTp(w)}</div><div class="c-sc">${scCell(w) || '<span class="nl">—</span>'}</div></div>`; }).join('')}</div>`).join('');
    // ジョブ特性（覚えるLvの順・ランク）
    const tr = ((lsb && lsb.traits) || []).filter(t => t[1] === j.id).sort((a, b) => (a[2] - b[2]) || (a[0] - b[0]) || (a[3] - b[3]));
    const maxRank = new Map(); for (const t of tr) maxRank.set(t[0], Math.max(maxRank.get(t[0]) || 0, t[3]));
    const trHtml = tr.length ? `<div class="tbl jtr"><div class="r h"><div class="c-no">Lv</div><div class="c-n">特性</div></div>${tr.map(t => { const w = traitsW.get(t[0]) || {}; return `<div class="r"><div class="c-no">${lvShow(t[2])}</div><div class="c-n"><b>${esc(w.ja || '')}${maxRank.get(t[0]) > 1 ? ' ' + ROMAN[t[3]] : ''}</b>${t[4] ? '<span class="tag ab-mp">メリポ</span>' : ''}<small>${esc(w.en || '')}</small>${TRFX[t[0]] && t[3] === 1 ? `<span class="abfx">${esc(TRFX[t[0]])}</span>` : ''}</div></div>`; }).join('')}</div>` : '';
    byJob.set(j.id, { ab: jobAbHtml.get(j.id) || { n: 0, html: '' }, sp: { n: sp.length, html: spHtml }, ws: { n: wsN, html: wsHtml }, tr: { n: tr.length, html: trHtml } });
  }

  // ── 調度品を属性・モーグリの応援で探す（data/furnishing.json）
  const MOG_EL = ['', '火', '氷', '風', '土', '雷', '水', '光', '闇'];
  const furnList = [...furn.by].filter(([id, v]) => items.has(id) && MOG_EL[v.el]).map(([id, v]) => ({ id, ...v, eff: mogJa(v.mog) }));
  if (furnList.length) {
    const fRow = f => `<div class="r" data-id="${f.id}"><div class="c-n"><a href="${BASE}item/${f.id}.html">${esc(iname(f.id))}</a><small>${esc((items.get(f.id) || {}).en || '')}</small>${acqShort ? acqShort(f.id, madeBy.has(f.id)) : ''}</div><div class="c-st">${f.aura}</div>`
      + `<div class="c-fx">${f.storage ? `<b class="tag">ストレージ+${f.storage}</b> ` : ''}${f.eff ? esc(f.eff) : '<span class="nl">（応援の効果なし）</span>'}　<small>${f.x}×${f.y}マス</small></div></div>`;
    const byEl = MOG_EL.map((ja, el) => [ja, furnList.filter(f => f.el === el).sort((a, b) => b.aura - a.aura || b.storage - a.storage || iname(a.id).localeCompare(iname(b.id), 'ja'))]).filter(([ja, l]) => ja && l.length);
    const byStorage = furnList.filter(f => f.storage >= 5).sort((a, b) => b.storage - a.storage || iname(a.id).localeCompare(iname(b.id), 'ja'));
    const effs = new Map(); for (const f of furnList) if (f.eff) { if (!effs.has(f.eff)) effs.set(f.eff, []); effs.get(f.eff).push(f); }
    const fHead = '<div class="r h"><div class="c-n">名前</div><div class="c-st">属性値</div><div class="c-fx">ストレージ・応援に選ばれた時の効果・大きさ</div></div>';
    write('items/furnishing-mog.html', head(`調度品を属性・ストレージ・モーグリの応援で探す（${furnList.length}品）｜${SITE_SHORT}`,
      `FF11の調度品${furnList.length}品を、属性（火〜闇）ごとに属性値の大きい順で。ストレージが増える調度品の順位と、モーグリの応援の効果ごとの調度品も。`, `${ORIGIN}/items/furnishing-mog.html`)
      + `<main class="wide">${crumb(`<a href="${BASE}items/furnishing.html">調度品</a>`, '属性・ストレージ・モーグリの応援で探す')}<h1>調度品を属性・ストレージ・モーグリの応援で探す <span class="cnt">${furnList.length}品</span></h1>
<p class="lead">モグハウスに置いた調度品の属性ごとの属性値の合計で、その時に効くモーグリの応援が決まります。属性ごとに属性値の大きい順、その下にストレージが増える調度品と、モーグリの応援の効果ごとの調度品を並べています。数字の無い効果は、強さを確かめられていません。</p>
<p><a href="#rule">応援の決まり方</a></p>
<nav class="bands">${byEl.map(([ja, l]) => `<a href="#el-${encodeURIComponent(ja)}" data-band="${esc(ja)}">${esc(ja)}<span>${l.length}</span></a>`).join('')}<a href="#storage" data-band="ストレージ">ストレージ<span>${byStorage.length}</span></a><a href="#mog" data-band="効果">効果ごと<span>${effs.size}</span></a></nav>
<div class="tbl items" data-ck="furn">${fHead}${byEl.map(([ja, l]) => `<div class="band" id="el-${encodeURIComponent(ja)}" data-band="${esc(ja)}">${esc(ja)}の属性 <span>${l.length}件</span></div>` + l.map(fRow).join('')).join('')}</div>
<h2 id="storage">ストレージが大きく増える調度品（+5以上・${byStorage.length}品）</h2><p class="note">ほとんどの調度品は置くとストレージが+1〜4増えます。ここでは+5以上の物を、増える数の大きい順に並べています。</p>
<div class="tbl items">${fHead}${byStorage.map(fRow).join('')}</div>
<h2 id="rule" data-a="モーグリの応援・オーラの強さ・属性値・モーグリのすごい応援・モグハンス・発動中の応援効果">モーグリの応援の決まり方</h2>
<ul class="acq"><li>属性値は、調度品1つごとに決まっている、属性の強さの数字です。英語の資料では「オーラの強さ」と呼びます。ゲームの画面には出ません（英語の資料から）。</li><li>モグハウスの1階に置いた調度品の属性値を、属性ごとに足します。合計が一番大きい属性の中で、属性値が一番大きい調度品の効果が「モーグリの応援」になります。2階の物は数えません。</li><li>例：火の合計が8、土の合計が14なら、土が選ばれます。土の中に属性値4の物と6の物があれば、6の物の効果になります。</li><li>一番大きい属性が2つ以上並ぶと、応援は付きません。</li><li>効くのは1つだけです。今の応援は、だいじなものの「発動中の応援効果」で見られます。</li><li>「モーグリのすごい応援」：サインボードと、同じ職人の決まった調度品を一緒に置くと、スキル+1に加えて、合成に失敗しても素材を失いにくくなります（釣りは、釣り上げやすくなります）。組み合わせ：木工はドローイングデスク、鍛冶はマイスターアンビル、彫金は愚者の黄金、裁縫は錦のタピストリー、革細工は黄金の羊の毛皮、骨細工はドロガロガの牙、錬金術はエメラルド写本、調理はコルドンブルー包丁、釣りはポイント地図・海神の櫛・魚網セットのどれか1つ。</li></ul>
<p class="note">決まり方と数字は「<a href="https://wiki.ffo.jp/html/5555.html" target="_blank" rel="noopener">FF11用語辞典</a>」の記事を参考にしています。英語の資料には、属性値を足さずに、1つで一番大きい調度品の応援になると書く物もあり、割れています。</p>
<h2 id="mog">モーグリの応援の効果ごと（${effs.size}種）</h2>
<ul class="acq">${[...effs].sort((a, b) => b[1].length - a[1].length).map(([e, l]) => `<li><b>${esc(e)}</b>（${l.length}品）：${l.sort((a, b) => b.aura - a.aura).slice(0, 12).map(f => `<a href="${BASE}item/${f.id}.html">${esc(iname(f.id))}</a>`).join('、')}${l.length > 12 ? ` ほか${l.length - 12}品` : ''}</li>`).join('')}</ul>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  }

  // ── オートマトンの部品を属性で探す（data/puppet.json）
  const pupList = [...pup.by].filter(([id]) => items.has(id)).map(([id, v]) => ({ id, ...v }));
  if (pupList.length) {
    const att = pupList.filter(p => p.slot === 3 && p.el.some(n => n));
    const hf = pupList.filter(p => p.slot !== 3);
    const pdesc = id => esc(((desc.get(id) || {}).ja || '').replace(/\n/g, ' ').slice(0, 60));
    const byEl = PUP_EL.map((ja, i) => [ja, att.filter(p => p.el[i]).sort((a, b) => a.el[i] - b.el[i] || a.id - b.id), i]).filter(([, l]) => l.length);
    const aRow = (p, i) => `<div class="r" data-id="${p.id}"><div class="c-n"><a href="${BASE}item/${p.id}.html">${esc(iname(p.id))}</a><small>${esc((items.get(p.id) || {}).en || '')}</small></div><div class="c-st">${p.el[i]}</div><div class="c-fx">${pdesc(p.id)}${acqShort ? acqShort(p.id, madeBy.has(p.id)) : ''}</div></div>`;
    const aHead = '<div class="r h"><div class="c-n">名前</div><div class="c-st">容量</div><div class="c-fx">説明（はじめの部分）</div></div>';
    write('items/automaton-element.html', head(`オートマトンの部品を属性で探す（アタッチメント${att.length}品）｜${SITE_SHORT}`,
      `FF11のからくり士のオートマトン。アタッチメント${att.length}品を属性（火〜闇）ごとに必要な容量の順で、ヘッド・フレーム${hf.length}品の属性ごとの容量も。`, `${ORIGIN}/items/automaton-element.html`)
      + `<main class="wide">${crumb(`<a href="${BASE}items/automaton.html">オートマトン</a>`, '部品を属性で探す')}<h1>オートマトンの部品を属性で探す <span class="cnt">アタッチメント${att.length}品</span></h1>
<p class="lead">アタッチメントには属性があり、付けるとその属性の容量を使います。容量はヘッドとフレームで決まります。同じ属性のマニューバを使うと、その属性のアタッチメントの効果が強まります（<a href="${BASE}items/automaton-effect.html">マニューバの数ごとの効果の一覧</a>）。属性ごとに必要な容量の小さい順に並べています（数値は元データの値・参考）。</p>
<nav class="bands">${byEl.map(([ja, l]) => `<a href="#el-${encodeURIComponent(ja)}" data-band="${esc(ja)}">${esc(ja)}<span>${l.length}</span></a>`).join('')}<a href="#hf" data-band="ヘッド・フレーム">ヘッド・フレーム<span>${hf.length}</span></a>${autoSk.heads.length ? `<a href="#sp" data-band="ヘッドの魔法">ヘッドの魔法<span>${autoSk.spCount}</span></a>` : ''}${autoSk.frames.size ? `<a href="#ws" data-band="フレームの技">フレームの技<span>${new Set([...autoSk.frames.values()].flat()).size}</span></a>` : ''}</nav>
<div class="tbl items" data-ck="pup">${aHead}${byEl.map(([ja, l, i]) => `<div class="band" id="el-${encodeURIComponent(ja)}" data-band="${esc(ja)}">${esc(ja)}の属性 <span>${l.length}件</span></div>` + l.map(p => aRow(p, i)).join('')).join('')}</div>
<h2 id="hf">ヘッド・フレームの属性ごとの容量（${hf.length}品）</h2>
<div class="tbl items"><div class="r h"><div class="c-n">名前</div><div class="c-fx">部位・属性ごとの容量（${PUP_EL.join('・')}）</div></div>${hf.sort((a, b) => a.slot - b.slot || a.id - b.id).map(p => `<div class="r"><div class="c-n"><a href="${BASE}item/${p.id}.html">${esc(iname(p.id))}</a><small>${esc((items.get(p.id) || {}).en || '')}</small></div><div class="c-fx"><b class="tag">${PUP_SLOT[p.slot]}</b> ${p.el.map((n, i) => `${PUP_EL[i]}${n}`).join('　')}</div></div>`).join('')}</div>
${autoSk.table(iname)}
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
  }

  const mfN = writeMedFx({ M: mfx, items, ilink, itemCatOf, head, foot, esc, BASE, ORIGIN, write, crumb, SITE_SHORT });
  const awN = writeAutoWs({ DATA, A: autoSk, SC_JA, myWs: (wsBySkill.get('格闘') || []).filter(w => w.id === 231 || (lsb.ws && lsb.ws[w.id] && (lsb.ws[w.id][1] & (1 << 18)))).sort(wsSort), iname, head, foot, esc, BASE, ORIGIN, write, crumb, SITE_SHORT });
  const pfN = writePupFx({ P: pfx, pup, items, iname, head, foot, esc, BASE, ORIGIN, write, crumb, SITE_SHORT });
  // ── トップに出す節
  const home =`<section class="box" id="items"><h2>アイテム（装備以外 ${[...itemCount.values()].reduce((a, b) => a + b, 0).toLocaleString()}件）</h2><div class="tiles">${ITEM_CATS.filter(([k]) => itemCount.get(k)).map(([k, ja, ic]) => tile(`${BASE}items/${k}.html`, ja, itemCount.get(k), ic, 'it')).join('')}${tile(`${BASE}food.html`, '食事の効果で探す', foods.length, '探', 'it hot')}${tile(`${BASE}items/medicine-effect.html`, '薬品の回復量・効果の一覧', mfN, '薬', 'it')}${furn.by.size ? tile(`${BASE}items/furnishing-mog.html`, '調度品を属性で探す', [...furn.by.values()].filter(v => v.el >= 1 && v.el <= 8).length, '家', 'it') : ''}${pup.by.size ? tile(`${BASE}items/automaton-effect.html`, 'アタッチメントの効果の一覧', pfN, '効', 'it') + tile(`${BASE}items/automaton-ws.html`, 'オートマトンのウェポンスキル', awN, '技', 'it') + tile(`${BASE}items/automaton-element.html`, 'オートマトンの部品を属性で探す', [...pup.by.values()].filter(v => v.slot === 3).length, '機', 'it') : ''}</div></section>
<section class="box" id="magic"><h2>魔法（${[...spCount.values()].reduce((a, b) => a + b, 0)}件）</h2><div class="tiles">${SPELL_TYPES.map(([, k, ja]) => tile(`${BASE}magic/${k}.html`, ja, spCount.get(k) || 0, ja[0], 'mg')).join('')}</div></section>
<section class="box" id="ws"><h2>ウェポンスキル・アビリティ</h2><div class="tiles">${tile(`${BASE}ws/index.html`, 'ウェポンスキル', [...wsBySkill.values()].flat().length, '技', 'w')}${tile(`${BASE}mb.html`, '連携とマジックバーストの早見表', 29, '連', 'w')}${tile(`${BASE}ability/index.html`, 'アビリティ', [...abByType.values()].flat().length, '能', 'w')}</div></section>
<section class="box" id="ki"><h2>だいじなもの（${[...kiByCat.values()].flat().length.toLocaleString()}件）</h2><div class="tiles">${kiCats.map(c => tile(`${BASE}ki/${KI_KEY[c] || 'other'}.html`, KI_JA[c] || c, kiByCat.get(c).length, (KI_JA[c] || c)[0], 'ki')).join('')}</div></section>`;
  const counts = { foods: foods.length, items: [...itemCount.values()].reduce((a, b) => a + b, 0), ki: [...kiByCat.values()].flat().length, spells: [...spCount.values()].reduce((a, b) => a + b, 0), ws: [...wsBySkill.values()].flat().length, ab: [...abByType.values()].flat().length, trust: spCount.get('trust') || 0 };
  return { home, urls, counts, itemCatOf, byJob, titleAcq, linkJa: h => (h ? obt().linkJa(h) : h), obtStat: () => (_obt ? _obt.trStat() : [0, 0]) };
}
