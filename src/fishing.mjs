// 釣り：魚ごとの必要スキル・大きさ・釣れる場所・よく掛かるエサ（LandSandBoat・GPLv3）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';

// LandSandBoat の釣りの表はアドゥリン以後（ウルブカ・醴泉島・エスカ）やアビセアの魚を持っていない（12/10 ボス「センローサーディン・センローフロッグが無い」）。
// その分を、入手方法の取り込み（src/obtain.json・FFXIclopedia・CC BY-SA 3.0）の {{Fishing}} の欄から足す。
// 同じ日本語名の魚が LSB 側にある物（品番違いの堀ブナ 5789 など）・武器・金魚すくい（Super Scoop だけ）の観賞魚は足さない。
export function wikiFish({ DATA, items, zones, have }) {
  const f = path.join(path.dirname(DATA), 'src', 'obtain.json');
  if (!fs.existsSync(f)) return [];
  const data = JSON.parse(fs.readFileSync(f, 'utf8'));
  const low = s => String(s || '').trim().toLowerCase();
  const itemBy = new Map(); for (const it of items.values()) for (const k of [it.en, it.enl]) if (k && !itemBy.has(low(k))) itemBy.set(low(k), it.id);
  const znorm = s => low(s).replace(/\s*\(([usd])\)$/, ' [$1]').replace(/^the /, '').replace(/['’]/g, '');
  const zoneBy = new Map(); for (const z of zones.values()) if (z.en && z.ja && z.ja !== 'unknown' && !zoneBy.has(znorm(z.en))) zoneBy.set(znorm(z.en), z.id);
  const haveJa = new Set([...have].map(id => (items.get(id) || {}).ja).filter(Boolean));
  const out = [];
  for (const [sid, secs] of Object.entries(data)) {
    const id = Number(sid); if (have.has(id)) continue;
    const it = items.get(id); if (!it || it.category === 'Weapon' || haveJa.has(it.ja)) continue;
    const sec = secs.find(s => (s[0] === 'Fishing' || s[0] === '') && s[1].some(x => x.startsWith('{{Fishing'))); if (!sec) continue;
    // 「| 欄名 = 値」の後に「*…」の行が続く形
    const field = k => { const L = sec[1]; const i = L.findIndex(x => new RegExp('^\\|\\s*' + k + '\\s*=', 'i').test(x)); if (i < 0) return []; const v = [L[i].replace(/^[^=]*=\s*/, '')]; for (let j = i + 1; j < L.length && !L[j].startsWith('|') && L[j] !== '}}'; j++) v.push(L[j]); return v.filter(s => s.trim()); };
    const cap = field('skill cap').join(' ').replace(/\{\{[^}]*\}\}/g, '').replace(/'''.*$/, '').trim();
    let skill = null, skillTxt = '', m;
    if ((m = /unknown\s*\((\d+)\s*[~〜-]\s*(\d+)\)/i.exec(cap))) { skill = +m[1]; skillTxt = `${m[1]}〜${m[2]}?`; }
    else if ((m = /less than (\d+)/i.exec(cap))) { skill = +m[1] - 1; skillTxt = `${m[1]}未満`; }
    else if ((m = /^(\d+)\s*-\s*(\d+)/.exec(cap))) { skill = +m[1]; skillTxt = `${m[1]}〜${m[2]}`; }
    else if ((m = /^(\d+)\s*\+/.exec(cap))) { skill = +m[1]; skillTxt = `${m[1]}以上`; }
    else if ((m = /^(\d+)/.exec(cap))) { skill = +m[1]; skillTxt = m[1]; }
    const size = /large/i.test(field('size').join(' ')) ? 1 : 0;
    const where = [];
    for (const line of field('location')) {
      const zn = (/\{\{Location Tooltip\|[^}]*?area\s*=\s*([^|}]+)/i.exec(line) || /\{\{Location\|([^|}]+)/i.exec(line) || /\[\[([^\]|#]+)/.exec(line) || [])[1];
      const z = zn && zoneBy.get(znorm(zn.replace(/_/g, ' '))); if (z == null) continue;
      // 場所の細かい説明（12/10 ボス「場所の細かい説明も足して」）：エリア名の後ろの「(Lake)」「Ingress #5」「(F-5)」などを、LSB の釣り場の名前と同じく英語のまま小さく出す
      let note = line.replace(/^\s*\*\s*/, '').replace(/\[\[File:[^\]]*\]\]/gi, '')
        .replace(/\{\{Location Tooltip\|[^}]*?pos\s*=\s*([^|}]+)[^}]*\}\}/gi, ' $1 ')
        .replace(/\{\{Location\|[^|}]+((?:\|[^}]*)?)\}\}/gi, (m, rest) => ' ' + rest.split('|').map(s => s.trim()).filter(s => s && !/^map\s*=/i.test(s)).join(' ') + ' ')
        .replace(/\{\{[^}]*\}\}/g, '');
      let first = true;
      note = note.replace(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (m, t, x) => { if (first && zoneBy.get(znorm(t.replace(/_/g, ' '))) === z) { first = false; return ''; } return x || t; })
        .replace(/<br\s*\/?>/gi, ' ').replace(/'''?/g, '').replace(/&dagger;|†|⇦|\?{3}/g, ' ')
        .replace(/\s+/g, ' ').trim().replace(/^[-–:：,、\s]+/, '').replace(/[-–:：,、\s]+$/, '');
      if (/^\([^()]*\)$/.test(note)) note = note.slice(1, -1).trim();
      if (note.length > 60) note = note.slice(0, 58).replace(/\s+\S*$/, '') + '…';
      where.push([z, note]);
    }
    const baits = [];
    for (const line of field('bait')) {
      const b = /\[\[\s*([^\]|#]+)/.exec(line); const bid = b && itemBy.get(low(b[1])); if (!bid || baits.some(x => x[0] === bid)) continue;
      baits.push([bid, /\{\{fishing\|rec/i.test(line) ? 2 : 1]);
    }
    if (baits.length && baits.every(([b]) => low((items.get(b) || {}).en) === 'super scoop')) continue;
    if (!where.length && !baits.length) continue;
    out.push({ id, skill, skillTxt, size, where, baits: baits.sort((a, b) => b[1] - a[1]), wiki: true });
  }
  // どちらにも入らなかった魚を、2つの資料で確かめて足した物（src/fishing_more.json）
  const MORE = JSON.parse(fs.readFileSync(path.join(path.dirname(DATA), 'src', 'fishing_more.json'), 'utf8'));
  for (const [sid, x] of Object.entries(MORE)) { const id = Number(sid); if (!id || have.has(id) || out.some(o => o.id === id)) continue; if ((items.get(id) || {}).ja !== x.ja) { console.log('釣りの足し物：名前が合わない', id); continue; }
    const where = x.zones.map(n => [([...zones.values()].find(z => z.ja === n) || {}).id, x.spot]); if (where.some(w => !w[0])) { console.log('釣りの足し物：エリアが無い', id); continue; }
    out.push({ id, skill: null, skillTxt: '', size: x.size, where, baits: x.baits.map(b => [b, 1]), hand: true, ki: x.ki }); }
  return out;
}

// 釣り場の細かい場所の日本語（2026-12-26）。固有名は FF11用語辞典で英語名が一致した物だけ日本語にし、確かめられない泉や滝の名前は「泉「Teardrop Spring」」のように種類だけ日本語にする
const SPOT = {
  'Lake Mechieume - Main': 'メシューム湖', 'Lake Mechieume - Mouth': 'メシューム湖の入口', 'Zoldeff River': 'ゾルデフ川', 'Rafeloux River': 'ラフェルー河', 'Leremieu Lagoon': 'ルルーミュ湖', 'Cascade Edellaine': 'エデレーネ瀑布',
  Knightwell: '騎士の泉', 'Fountain of Partings': '別離の泉', 'Lake Tepokalipuka': 'テポカリプカ湖', 'Dhalmel Rock': 'ダルメルロック', 'Sea of Zafmlug ( H-9 / I-9 )': 'ザフムルグ海 H-9・I-9', 'Zafmlug Sea (Conflux #8)': 'ザフムルグ海・Conflux #8',
  'BB - Other Seaside': 'ビビキー湾のほかの海辺', 'BB - South Seaside': 'ビビキー湾の南の海辺', 'PI - East Beach': 'プルゴノルゴ島の東の浜', 'PI - North Beach': 'プルゴノルゴ島の北の浜', 'PI - South Beach': 'プルゴノルゴ島の南の浜', 'PI - West Beach': 'プルゴノルゴ島の西の浜',
  'Basin of Waterfall': '滝つぼ', 'Basin of a Waterfall': '滝つぼ', 'Waterfall Basin': '滝つぼ', 'Waterfall Basin - Hidden': '隠れた滝つぼ', 'Southwest Waterfall - North': '南西の滝の北側', 'Southwest Waterfall - South': '南西の滝の南側',
  'Central Landing': '中央の船着き場', 'North Landing': '北の船着き場', 'South Landing': '南の船着き場', 'Fresh Water': '淡水', 'Salt Water': '海水', 'Hot Springs': '温泉', '(Hot Springs) (H-7)': '温泉 H-7',
  'Front of Temple - East Side': '神殿の前の東側', 'Front of Temple - West Side': '神殿の前の西側', 'Interior Pool Center': '中の池の中央', 'Interior Pool East': '中の池の東', 'Interior Pool West': '中の池の西', 'Interior of Hidden Door - Gold': '隠し扉の中・ゴールド', 'Interior of Hidden Door - Mythril': '隠し扉の中・ミスリル',
  'Misc Puddles': 'あちこちの水たまり', 'Misc Water': 'あちこちの水辺', 'North Seaside': '北の海辺', 'South Seaside': '南の海辺', 'Northwest Seaside': '北西の海辺', 'Southwest Seaside': '南西の海辺', 'Other Seaside': 'ほかの海辺', Seaside: '海辺',
  'North Side': '北側', 'South Side': '南側', 'Northeast Pond': '北東の池', 'Southwest Pond': '南西の池', 'Other Waterside': 'ほかの水辺', 'Other Waterside (rivers)': 'ほかの川', 'Other Waterside (south)': 'ほかの水辺・南', 'Other Waterside (west)': 'ほかの水辺・西',
  'Other Waterside Center': 'ほかの水辺・中央', 'Other Waterside North': 'ほかの水辺・北', 'Other Waterside South': 'ほかの水辺・南', 'Pond - North': '北の池', 'Pond - West': '西の池', 'Pond North': '北の池', 'Pond South': '南の池', 'Pond Under a Bridge': '橋の下の池', Pond: '池', Ponds: '池', Pool: '池', River: '川', Waterfront: '水辺',
  'Pool E-8': '池 E-8', 'Pool F-11': '池 F-11', 'Pool Lower East': '下の階の東の池', 'Pool Upper East': '上の階の東の池', 'Pool Upper West': '上の階の西の池', 'Small Fountain 1': '小さな噴水1', 'Small Fountain 2': '小さな噴水2', 'Underground Pool 1': '地下の池1', 'Underground Pool 2': '地下の池2', 'Underground Pool 3': '地下の池3',
  'all locations except Underground Pool 3': '地下の池3のほか全部', Underground: '地下', 'Central Spring': '中央の泉', 'pond at G-6 near Ergon Locus': 'G-6の池・エルゴン・ローカスの近く', 'Pond near Ingress #2': 'Ingress #2の近くの池', 'Map 2 accessed from Ceizak Battlegrounds teleport at (G-10)': '地図2・ケイザック古戦場 G-10 のテレポートから', 'on Bridge at Flux #02': 'Flux #02の橋の上', '(Conflux #6) The Oasis of Hubol': 'Conflux #6・オアシス「Oasis of Hubol」', 'Near the waterfalls by Waypoint #2': 'ウェイポイント2の近くの滝', 'H-7 Large body of water near Conflux #04': 'H-7・Conflux #04の近くの大きな水辺', 'L-10 Pond': '池 L-10', '(D-11), Secret Beach (J-11)': 'D-11・J-11 の「Secret Beach」', 'J-11 (Secret beach)': 'J-11 の「Secret Beach」', '(J-11) (Secret Beach - Dark Water)': 'J-11 の「Secret Beach」・暗い水の所',
};
export const spotJa = a => SPOT[a] || (/^[\w' ]+ Spring$/.test(a) ? `泉「${a}」` : /^[\w' ]+ Falls$/.test(a) ? `滝「${a}」` : /^[\w' ]+ Pond$/.test(a) ? `池「${a}」` : /^Fountain of /.test(a) ? `泉「${a}」` : /^Oasis of /.test(a) ? `オアシス「${a}」` : a);

// 釣り竿の表（2026-12-30）：竿の名前だけでは選べなかったので、向く魚・材質・折れにくさ・直す合成・手に入れ方を足した。
// 向く魚・材質・折れにくさは src/fishing_rods.json（2つ以上の資料で合った事だけ）。直す合成と作る合成は data/synth.json、店とクエストは品のページと同じ元（rodGet）
const HARD = ['', '折れやすい', 'ふつう', '折れにくい', 'とても折れにくい', '折れない'];
// 品のページ用：竿1本の、向く魚・材質・折れにくさ（分かっている物だけ・2026-12-31）
let _rod = null;
export function rodInfo(id) { if (!_rod) _rod = JSON.parse(fs.readFileSync(new URL('./fishing_rods.json', import.meta.url), 'utf8')); const x = _rod[id]; if (!x) return null; const l = [['向く魚', x.size === '両方' ? '小物と大物の両方' : x.size], ['材質', x.mat], ['折れにくさ', HARD[x.hard || 0]]].filter(y => y[1]); return l.length ? l : null; }
function rodRows({ DATA, items, lsb, esc, ilink, iname, rodGet }) {
  const ROD = JSON.parse(fs.readFileSync(path.join(path.dirname(DATA), 'src', 'fishing_rods.json'), 'utf8'));
  const synth = JSON.parse(fs.readFileSync(path.join(DATA, 'synth.json'), 'utf8')).filter(Boolean);
  const ids = lsb.rods.map(r => r.id).filter(id => items.get(id)), order = Object.keys(ROD).filter(k => k !== '_'); // 数字の見出しは小さい順に読まれるので、並びは下で決める
  for (const k of order) if (iname(Number(k)) !== ROD[k].ja) console.log('釣り竿：名前が合わない', k);
  const SZ = { 小物: 0, 大物: 1, 両方: 2 }, strength = new Map(lsb.rods.map(r => [r.id, r.max]));
  const lv = r => Object.entries(r.skills).map(([k, v]) => k + v).join('・');
  ids.sort((a, b) => { const x = ROD[a] || {}, y = ROD[b] || {}; return (SZ[x.size] ?? 3) - (SZ[y.size] ?? 3) || (x.hard || 9) - (y.hard || 9) || strength.get(a) - strength.get(b) || b - a; });
  return ids.map(id => {
    const x = ROD[id] || {}, rec = synth.filter(r => r.result === id), broken = r => r.ings.length === 1 && /^折れた/.test(iname(r.ings[0][0]));
    const fix = rec.find(broken), make = rec.filter(r => !broken(r)).sort((a, b) => b.ings.length - a.ings.length)[0];
    const get = [...rodGet(id), ...(make ? ['合成（' + lv(make) + '）'] : [])];
    const hard = [HARD[x.hard || 0], fix ? '直す合成：' + lv(fix) : ''].filter(Boolean).join('。');
    return `<div class="r"><div class="c-lv">${x.size || '—'}</div><div class="c-n">${ilink(id)}<small>${esc(items.get(id).en)}</small></div><div class="c-sz">${x.mat || '—'}</div><div class="c-fx">${esc(hard) || '<span class="nl">—</span>'}</div><div class="c-bt">${esc(get.join('・') || x.get || '') || '<span class="nl">—</span>'}</div></div>`;
  }).join('');
}

export function writeFishing(ctx) {
  const { items, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile, lsb, hasPage, rodGet } = ctx;
  if (!lsb || !lsb.fish || !lsb.fish.length) return { home: '', urls: [], count: 0 };
  const zones = fs.existsSync(path.join(DATA, 'zones.lua')) ? readLua(path.join(DATA, 'zones.lua')) : new Map();
  const iname = id => (items.get(id) || {}).ja || `#${id}`;
  const ilink = id => (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(iname(id))}</a>` : esc(iname(id)));
  const zname = z => (zones.get(z) || {}).ja || `#${z}`;
  const base = lsb.fish.filter(f => items.get(f.id) && items.get(f.id).category !== 'Gil' && f.id < 65535);
  const extra = wikiFish({ DATA, items, zones, have: new Set(lsb.fish.map(f => f.id)) });
  const sk = f => f.skill == null ? 9999 : f.skill;
  const fish = [...base, ...extra].sort((a, b) => sk(a) - sk(b) || iname(a.id).localeCompare(iname(b.id), 'ja'));
  const band = s => s == null ? 'スキル不明' : s <= 10 ? '素人（〜10）' : s <= 20 ? '見習（11〜20）' : s <= 30 ? '徒弟（21〜30）' : s <= 40 ? '下級職人（31〜40）' : s <= 50 ? '名取（41〜50）' : s <= 60 ? '目録（51〜60）' : s <= 70 ? '印可（61〜70）' : s <= 80 ? '高弟（71〜80）' : s <= 90 ? '皆伝（81〜90）' : s <= 100 ? '師範（91〜100）' : '高級（101〜）';
  const groups = new Map(); for (const f of fish) { const g = band(f.skill); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(f); }
  const whereTxt = f => {
    const byZone = new Map(), same = new Map(); for (const [z0, a] of f.where) { const zn = zname(z0); if (!same.has(zn)) same.set(zn, z0); const z = same.get(zn); /* 海賊の出る船は同じ名前の別エリア。1つにまとめる */ if (!byZone.has(z)) byZone.set(z, new Set()); if (a && a !== 'Whole Zone') byZone.get(z).add(a); }
    const zl = [...byZone];
    if (!zl.length) return '<span class="nl">—</span>';
    return zl.slice(0, 8).map(([z, as]) => `${esc(zname(z))}${as.size ? `<small class="en">（${[...new Set([...as].map(spotJa))].slice(0, 3).map(esc).join('・')}${as.size > 3 ? '…' : ''}）</small>` : ''}`).join('、') + (zl.length > 8 ? `<small class="nl">　ほか${zl.length - 8}か所</small>` : '');
  };
  const rel = 'fishing.html', KN = new Map([...readLua(path.join(DATA, 'key_items.lua')).values()].map(k => [k.id, k.ja]));
  const easy = fish.filter(f => f.skill != null && f.skill <= 30), easyS = easy.filter(f => !f.size).length;
  const html = head(`釣りの一覧（${fish.length}種）｜必要スキル・釣れる場所・エサ｜${SITE_SHORT}`,
    `FF11の釣れる魚${fish.length}種を、必要スキルの低い順に。大きさ（小物・大物）、釣れるエリア、よく掛かるエサつき。釣った魚にチェックを付けられます。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 釣り</p><h1>釣り <span class="cnt">${fish.length}種</span></h1>
<p class="lead">魚を必要スキルの低い順に並べています。エサは、よく掛かる（相性の良い）物を上から出しています。</p><section class="box"><h2 id="how" data-a="釣りの始め方・釣りのやり方・釣り方・釣りの仕方・釣りギルド・釣りの上限・釣りスキル上げ・釣りのスキル上げ・釣りの餌・釣りのエサ">釣りのやり方</h2><ul><li>用意：竿を遠隔武器の欄に、エサを矢弾の欄に装備します。</li><li>始める：水辺で、メニューの「釣り」を選ぶか、/fish と打ちます。</li><li>掛かったら：左右に出る矢印と同じ向きのキーを押して、魚の体力を減らします。無くなったら決定キーで釣り上げます。体力が残ったまま決定キーを押すと、竿が折れるか、糸が切れます。</li><li>金色の矢印は「チャンスタイミング」です。合わせると、体力を大きく減らせます。釣り人の予感が出た時は、金色が出やすくなります。</li><li>自分の釣りスキルが魚より高いと、魚の体力は勝手に減っていきます。低いと少しずつ回復するので、釣り上げにくくなります。</li><li>掛かるまでは長くて13秒です。スキル20以上なら、エサの好みに合う魚が掛かりやすくなります。</li><li>やめる時：モンスターなどが掛かった時は、キャンセルで糸を切れます。エサは無くなります。</li><li>1日に釣り上げられるのは200回ほどまで。日本時間の0時に戻ります。レベル20以上のジョブが1つも無い人と、始めて2週間たっていない人は、1日10回ほどで釣れなくなります。</li><li>釣りギルドはウィンダス港（C-8）の Thubu Parohren。営業時間と昇級試験は<a href="${BASE}craftguild.html">合成ギルドのページ</a>で。</li></ul><p class="note">外のウィキ（<a href="https://ffxiclopedia.fandom.com/wiki/Category:Fishing" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）と、<a href="https://wiki.ffo.jp/html/1340.html" rel="noopener" target="_blank">FF11用語辞典「アクション釣り」</a>から（2026-12-26 に確認）。</p></section>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="fs" placeholder="魚・エリア・エサの名前で絞る"></div>
<nav class="bands">${[...groups].map(([g, l]) => `<a href="#${encodeURIComponent(g)}" data-band="${esc(g)}">${esc(g)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="tbl fishing" id="fs" data-ck="fs"><div class="r h"><div class="c-lv">スキル</div><div class="c-n">魚</div><div class="c-sz">大きさ</div><div class="c-fx">釣れる場所</div><div class="c-bt">よく掛かるエサ</div></div>
${[...groups].map(([g, l]) => `<div class="band" id="${esc(g)}" data-band="${esc(g)}">${esc(g)} <span>${l.length}件</span></div>` + l.map(f => `<div class="r" data-id="${f.id}"><div class="c-lv">${f.wiki || f.hand ? esc(f.skillTxt || '—') : f.skill}</div><div class="c-n">${ilink(f.id)}${f.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : ''}<small>${esc((items.get(f.id) || {}).en || '')}</small></div><div class="c-sz">${f.size ? '<span class="tag big">大物</span>' : '小物'}</div><div class="c-fx">${whereTxt(f)}</div><div class="c-bt">${f.baits.slice(0, 5).map(([b]) => ilink(b)).join('、') || '<span class="nl">—</span>'}${f.baits.length > 5 ? ` <details class="dmore"><summary>ほか${f.baits.length - 5}種</summary> ${f.baits.slice(5).map(([b]) => ilink(b)).join('、')}</details>` : ''}</div></div>`).join('')).join('')}</div>
<h2 id="rod" data-a="釣り竿の選び方・釣竿のおすすめ・折れた竿の直し方・釣り竿が折れる・釣竿が折れる">釣り竿の選び方</h2><ul><li>最初の1本は、店で安く買える小物用の竿で足ります。必要スキル30までの魚は、${easy.length}種のうち${easyS}種が小物です。</li><li>竿は魚の大きさに合わせます。小物用に大物が掛かると折れやすく、大物用だと小物に逃げられやすくなります。</li><li>木製の竿は魚を早く弱らせますが、粘れる時間が短めです。人工素材の竿は、弱らせるのは遅く、長く粘れます。</li><li>折れた竿は「折れた〜」という品になります。光のクリスタルの合成で直せますが、失敗すると無くなる事があります（太公望の釣竿は、失敗しても残ります）。</li></ul>
<div class="tbl fishing rods"><div class="r h"><div class="c-lv">向く魚</div><div class="c-n">竿</div><div class="c-sz">材質</div><div class="c-fx">折れにくさ・直す合成</div><div class="c-bt">手に入れ方</div></div>${rodRows({ DATA, items, lsb, esc, ilink, iname, rodGet })}</div>
<p class="note">竿は、向く魚ごとに、折れやすい順に並べています。「折れない」竿でも、糸は切れます。向く魚・材質・折れにくさは、元データ・<a href="https://wiki.ffo.jp/html/1329.html" rel="noopener" target="_blank">FF11用語辞典「釣り竿」</a>・<a href="https://ffxiclopedia.fandom.com/wiki/Fishing_Gear" rel="noopener" target="_blank">FFXIclopedia</a>（CC BY-SA 3.0）のうち、2つ以上で合った事だけを載せました（2026-12-30 に確認）。「—」は、資料が割れているか、確かめられない所です。</p>
<p class="note">元データ：有志が公開しているデータ。必要スキル・場所・エサの相性は参考です。${fish.some(f => f.ffoRef) ? `${fish.filter(f => f.ffoRef).map(f => esc(iname(f.id))).join('・')}の場所は、元データに無いため「FF11用語辞典」で確かめたエリアです。` : ''}ほかの魚の過去のエリアとアビセアの釣り場は、FF11用語辞典とFFXIclopediaの両方にある所だけを足しました。煌魚のカミール山麓は、FF11用語辞典だけが元です。ギガントオクトパスのスキルは資料が割れていて、元データとFFXIclopediaは80、FF11用語辞典は32です。${fish.some(f => f.hand) ? `${fish.filter(f => f.hand && f.ki).map(f => `${ilink(f.id)}は「${esc(KN.get(f.ki) || '')}」`).join('、')}というだいじなものを持っていないと掛かりません。${fish.filter(f => f.hand).map(f => esc(iname(f.id))).join('・')}の場所とエサは、FF11用語辞典とFFXIclopediaの両方で確かめました。` : ''}</p>${extra.length ? `<p class="note">※の付いた魚（${fish.filter(f => f.wiki).length}種・主にアドゥリン以後とアビセアの魚）は、外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の釣りの欄から。スキルの「〜?」は目安です。場所の後ろの小さい字は、ウィキにある釣り場の説明（一部は英語のまま）と地図の位置（F-5 など）です。この部分は同じ CC BY-SA 3.0 で使えます。</p>` : ''}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  const home = tile(`${BASE}fishing.html`, '釣り', fish.length, '釣', 'ex');
  return { home, urls: [`${ORIGIN}/${rel}`], count: fish.length };
}
