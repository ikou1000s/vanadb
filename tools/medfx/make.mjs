// 薬品・使う物の「使うとどうなるか」（回復の量・効果時間・出てくる数）→ src/med_fx.json。手で回す（毎日の組み立てでは回さない）
// 使い方：node tools/medfx/fetch.mjs <控えの置き場所>（約1分20秒）→ node tools/medfx/make.mjs <控えの置き場所>（1秒）（2026-12-25・Addness fc1958b6）
// 元：LandSandBoat（GPL-3.0）の scripts/items。数字は FFXIclopedia（CC BY-SA 3.0）の「effects」とも照らす（食い違いは最後に出し、FIX で決める）
import fs from 'node:fs'; import path from 'node:path'; import { readLua } from '../../src/lua.mjs'; import { HAND } from './hand.mjs';
const DIR = process.argv[2], J = f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')), L = J('med_lsb.json'), WK = J('med_wiki.json'), I = readLua('data/items.lua');
const EN = new Map([...fs.readFileSync(path.join(DIR, 'enum_item.lua'), 'utf8').matchAll(/^\s+([A-Z0-9_]+)\s*=\s*(\d+)/gm)].map(m => [m[1], +m[2]]));
const T = s => (s >= 3600 && s % 3600 === 0 ? `${s / 3600}時間` : s >= 60 && s % 60 === 0 ? `${s / 60}分` : s > 90 ? `${Math.floor(s / 60)}分${s % 60}秒` : `${s}秒`);
const ST = { STR_BOOST: 'STR', DEX_BOOST: 'DEX', VIT_BOOST: 'VIT', AGI_BOOST: 'AGI', INT_BOOST: 'INT', MND_BOOST: 'MND', CHR_BOOST: 'CHR' };
const E = { REGEN: p => `3秒ごとにHPが${p}回復`, REFRESH: p => `3秒ごとにMPが${p}回復`, RERAISE: p => `リレイズ${['', '', 'II', 'III'][p] || ''}の効果`, INVISIBLE: () => 'インビジの効果', SNEAK: () => 'スニークの効果', DEODORIZE: () => 'デオードの効果', MAX_HP_BOOST: p => `最大HP +${p}%`, MAX_MP_BOOST: p => `最大MP +${p}%`, COSTUME: () => '姿が変わる', FLEE: () => '移動が速くなる（とんずら）', POISON: p => `自分が毒になる（3秒ごとに${p}ダメージ）`, PARALYSIS: () => '自分が麻痺する', SILENCE: () => '自分が静寂になる', PETRIFICATION: () => '自分が石化する', SLEEP_I: () => '自分が眠る', BLINDNESS: () => '自分が暗闇になる', AMNESIA: () => '自分がアムネジアになる', TERROR: () => '自分がテラーになる', NEGATE_PETRIFY: () => '石化を防ぐ', NEGATE_TERROR: () => 'テラーを防ぐ', NEGATE_AMNESIA: () => 'アムネジアを防ぐ', NEGATE_DOOM: () => '死の宣告を防ぐ', NEGATE_POISON: () => '毒を防ぐ', BLAZE_SPIKES: () => 'ブレイズスパイクの効果', ENFIRE: () => 'エンファイアの効果' };
const DEL = { POISON: '毒', PARALYSIS: '麻痺', SILENCE: '静寂', BLINDNESS: '暗闇', DISEASE: '病気', PLAGUE: '悪疫', CURSE_I: '呪い', CURSE_II: '呪い', BANE: '呪い', PETRIFICATION: '石化', DOOM: '死の宣告', VIRUS: 'ウイルス' };
const ev = (s, u) => { s = String(s || '').trim().replace(/\s*\*\s*xi\.settings\.main\.\w+/g, ''); const f = /^math\.floor\((\d+)\)$/.exec(s); if (f) return +f[1]; if (/^\d+$/.test(s)) return +s; const r = /^math\.randomInt\((\d+), (\d+)\)$/.exec(s); if (r) return [+r[1], +r[2]]; const v = /^\w+$/.test(s) && new RegExp(`local ${s}\\s*=\\s*([^\\n]+)`).exec(u); return v ? ev(v[1], '') : null; };
const tm = { ok: [], ng: [], no: [] }, out = {}, diff = [], none = [];
for (const [id, src] of Object.entries(L)) {
  const it = I.get(+id); if (!it || it.category === 'Armor' || it.category === 'Weapon') continue;
  const u = (src.split('onItemUse')[1] || '').split('onItemDrop')[0].replace(/\r/g, '').replace(/--[^\n]*/g, ''), l = [], add = x => { if (x && !l.includes(x)) l.push(x); };
  if (/effectSourceType\.FOOD|sourceType = xi\.effectSourceType\.FOOD/.test(u)) continue; // 食事は food.html の方
  const who = /forMembersInRange/.test(u) ? '10ヤルム以内のパーティ全員の、' : /getPet\(\)|pet:/.test(u) ? 'ペットの' : '';
  for (const [, k, x] of u.matchAll(/add(HP|MP|TP)\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g)) { const s = x.replace(/\s*\*\s*xi\.settings\.main\.\w+/g, '').trim(); let m; const n = ev(s, u);
    if (typeof n === 'number') add(`${who}${k}が ${n.toLocaleString()}${k === 'TP' ? ' たまる' : ' 回復'}`);
    else if ((m = /getMax(?:HP|MP)\(\) \/ 100\) \* (\d+)$/.exec(s))) add(`${who}${k}が最大値の ${m[1]}% 回復`);
    else if ((m = /getMax(?:HP|MP)\(\) \* (0?\.\d+)$/.exec(s))) add(`${who}${k}が最大値の ${Math.round(+m[1] * 100)}% 回復`);
    else if (/^\w+:getMax(HP|MP)\(\)$/.test(s)) add(`${who}${k}が全部回復`);
    else if (/storeTPModifier/.test(s)) add('TPが 1,000 たまる（ストアTPの分だけ増える）'); }
  for (const [, k] of u.matchAll(/delStatusEffect(?:Silent)?\(xi\.effect\.(\w+)\)/g)) if (DEL[k]) add(`${DEL[k]}を治す`);
  { const t = /local \w+ =\s*\{((?:\s*xi\.effect\.\w+,?)+)\s*\}/.exec(src); const names = t && [...new Set([...t[1].matchAll(/effect\.(\w+)/g)].map(m => DEL[m[1]]).filter(Boolean))]; const n = /local count = (?:math\.randomInt\((\d+), (\d+)\)|(\d+))/.exec(u); if (names && names.length) { for (let i = l.length; i--;) if (/を治す$/.test(l[i])) l.splice(i, 1); add(`${who}${names.join('・')}を治す${n && !(+n[3] >= names.length) ? `（一度に${n[3] || `${n[1]}〜${n[2]}`}つ）` : ''}`); } }
  { const c = /local count = (\d+)/.exec(u); if (/removableEffects/.test(u) && c) add(`ステータス変化を、一度に${c[1]}つまで治す`); }
  for (const [, k, b] of u.matchAll(/addStatusEffect\(xi\.effect\.(\w+),\s*\{([^}]*)\}/g)) { const p = ev((/power\s*=\s*([^,\n]+)/.exec(b) || [])[1], u), d = ev((/duration\s*=\s*([^\n]*?)(?:,\s*(?:origin|tick|flag|icon|sourceType|subPower|subType)|,?\s*$)/.exec(b) || [])[1], u), t = typeof d === 'number' && d > 0 ? T(d) : '';
    if (k === 'MEDICINE') { if (t) l.push(`使った後 ${t}は、同じ制限のある薬品を使えない`); } else if (ST[k] && t) add(`${ST[k]} +${p}（${t}）`); else if (E[k] && t) add(`${E[k](p)}（${t}）`); else if (E[k]) add(E[k](p)); }
  // 効果時間を外のウィキの duration・effects と照らす
  { const wt = (WK[id] || '').split(/^==\s*Other Uses/m)[0], md = l.map(x => /（(\d+)(時間|分|秒)）$/.exec(x)).filter(Boolean); for (const m of md) { const n = +m[1], un = { 時間: 'hour', 分: 'min', 秒: 'sec' }[m[2]], ok = new RegExp(`\\b${n}[ -]?${un}`, 'i').test(wt) || (un === 'hour' && new RegExp(`\\b${n * 60}[ -]?min`, 'i').test(wt)); if (!ok) { const i = l.indexOf(m.input); l[i] = m.input.replace(/（[^（）]*）$/, ''); } /* ウィキと合わない時間は出さない */ tm[ok ? 'ok' : /\d+[ -]?(?:hour|min|sec)/i.test(wt.replace(/use delay = [^\n]*/g, '')) ? 'ng' : 'no'].push(`${id}${it.ja} ${m.input} ⇔ ${[...wt.replace(/use delay = [^\n]*/g, '').matchAll(/\d+(?:\s*[~-]\s*\d+)?[ -]?(?:hour|min|sec)\w*/gi)].map(x => x[0]).join(',')}`); } }
  if (/resetRecasts\(\)/.test(u)) add('アビリティの再使用を待たずに、また使えるようになる');
  { const x = /addExp/.test(u) && /randomInt\((\d+), (\d+)\)/.exec(u); if (x) add(`経験値が ${x[1]}〜${Number(x[2]).toLocaleString()} もらえる`); }
  // まとめた物を開く（矢筒・箙・胴乱など）：[出てくる品, 数, 数の上]
  const g = []; for (const m of u.matchAll(/\{\s*xi\.item\.(\w+),\s*(math\.randomInt\([^)]*\)|\d+)\s*\}/g)) { const n = ev(m[2], u); if (EN.has(m[1]) && n) g.push([EN.get(m[1]), ...[].concat(n)]); }
  const one = /giveItem\(target, xi\.item\.(\w+)\)/.exec(u); if (one && EN.has(one[1])) g.push([EN.get(one[1]), 1]);
  if (/random|weight|chance/i.test(u) && g.length > 1) g.length = 0; // どれか1つが出る物は、数だけでは誤解になるので出さない
  if (!l.length && !g.length) { none.push(+id); continue; }
  out[id] = { ...(l.length ? { l } : {}), ...(g.length ? { g } : {}) };
  // 照らし合わせ：回復の量
  const w = (/effects\s*=([\s\S]*?)(?=\n\s*\|\s*[a-z ]+=|\n\}\})/i.exec(WK[id] || '') || [])[1] || ''; const a = l.filter(x => /回復|たまる/.test(x) && !/3秒/.test(x)).map(x => +(/([\d,]+)/.exec(x.replace('10ヤルム', '')) || [0, '0'])[1].replace(/,/g, '')).filter(Boolean), wn = [...w.replace(/,/g, '').matchAll(/\d+/g)].map(m => +m[0]);
  if (a.length && wn.length) { if (a.every(x => wn.includes(x))) out[id].ok = 1; else diff.push([id, it.ja, l.join('・'), w.replace(/\s+/g, ' ').slice(0, 160)].join('｜')); }
}
// 病気は別の処理（治らない時がある・ウィキに「not 100%」）
const FIX = { 4155: { l: ['麻痺・静寂・暗闇・毒を治す（病気は治らない時もある）'] },
  4130: { l: ["MPが 30 回復（外のウィキでは 35）"] },
  4154: { l: ["呪いを治す","死の宣告は、治る時と治らない時がある"] },
  4265: { l: ["ホームポイントへ移動する","使った後 1時間は、同じ制限のある薬品を使えない"] },
  5258: { l: ["リレイズの効果（段階は、リレイズとリレイズIIで資料が分かれている）"] },
  5260: { l: ["HPが全部回復","MPが全部回復","使った後 2時間は、同じ制限のある薬品を使えない"] },
  5306: { l: ["呪いを治す","死の宣告は、治る時と治らない時がある"] },
  5437: { l: ["3秒ごとにHPが5か6回復（資料で違う）"] },
  5438: { l: ["3秒ごとにMPが2か3回復（資料で違う）"] },
  6187: { l: ["姿が変わる（スライム）"] },
  6188: { l: ["姿が変わる（スライムベス）"] },
  6189: { l: ["姿が変わる（メタルスライム）"] } }; // 1件ずつ、ゲーム内の説明・元データ・外のウィキを読み比べて決めた（2026-12-25）
delete out[5320]; for (const [k, v] of Object.entries({ ...FIX, ...HAND })) out[k] = v;
// 食べた時の効果：ゲーム内の説明に数字が無い食材（生魚・生肉・果物など）。f＝効果、who＝食べられる種族、t＝時間、x＝外のウィキだけ
const DS = readLua('data/item_descriptions.lua'), sg = v => (v > 0 ? '+' : '−') + Math.abs(v), ST7 = ['STR', 'DEX', 'VIT', 'AGI', 'INT', 'MND', 'CHR'];
const FM = { FOOD_HP: 'HP', FOOD_MP: 'MP', HPHEAL: 'ヒーリングHP', MPHEAL: 'ヒーリングMP', EVA: '回避', DEF: '防', DEMON_KILLER: 'デーモンキラー', BIRD_KILLER: 'バードキラー', AQUAN_KILLER: 'アクアンキラー', SLEEPRES: 'レジストスリープ', SILENCERES: 'レジストサイレス', VIRUSRES: 'レジストウィルス', PARALYZERES: 'レジストパライズ', AMNESIARES: 'レジストアムネジア' }, PC = { FOOD_DEFP: ['防', 'FOOD_DEF_CAP'], DEFP: ['防', ''], FOOD_HPP: ['HP', 'FOOD_HP_CAP'], FOOD_MPP: ['MP', 'FOOD_MP_CAP'], FOOD_ATTP: ['攻', 'FOOD_ATT_CAP'], FOOD_RATTP: ['飛攻', 'FOOD_RATT_CAP'], FOOD_RACCP: ['飛命', 'FOOD_RACC_CAP'] };
const LONG = { strength: 'STR', dexterity: 'DEX', vitality: 'VIT', agility: 'AGI', intelligence: 'INT', mind: 'MND', charisma: 'CHR', str: 'STR', dex: 'DEX', vit: 'VIT', agi: 'AGI', int: 'INT', mnd: 'MND', chr: 'CHR' }, fd = [], fc = { ok: 0, only: 0, wiki: 0 };
const wst = id => { const e = /effects\s*=([\s\S]*?)(?=\n\s*\|\s*[a-z ]+=|\n\}\})/i.exec(WK[id] || ''), o = {}; if (e) for (const x of e[1].matchAll(/\{\{\s*(?:Effect|Colorlink)\s*\|\s*\w+\s*\|\s*([^|}]+?)\s*\|\s*(?:display\s*=\s*)?(?:[A-Za-z ]*?)([+-]\d+)\s*(?=[|}])/gi)) { const k = LONG[x[1].toLowerCase()]; if (k) o[k] = +x[2]; } return o; };
for (const it of I.values()) { if (it.category !== 'Usable' && !WK[it.id]) continue; if (/[-+＋−]\d|%/.test((DS.get(it.id) || {}).ja || '')) continue; const src = L[it.id] || '', w = wst(it.id);
  if (/effectSourceType\.FOOD/.test(src)) { const md = Object.fromEntries([...src.matchAll(/addMod\(xi\.mod\.(\w+),\s*(-?\d+)\)/g)].map(m => [m[1], +m[2]])), f = []; for (const k of ST7) if (md[k]) f.push(k + sg(md[k])); for (const [k, j] of Object.entries(FM)) if (md[k]) f.push(j + sg(md[k])); for (const [k, [j, c]] of Object.entries(PC)) if (md[k]) f.push(`${j}${sg(md[k])}%${md[c] ? `（最大${md[c]}）` : ''}`);
    if (!f.length) continue; const same = Object.keys(w).length && ST7.every(k => (md[k] || 0) === (w[k] || 0)); if (Object.keys(w).length) { if (same) fc.ok++; else { fd.push(`${it.id}${it.ja} ${f.join('・')} ⇔ ${JSON.stringify(w)}`); continue; } } else fc.only++;
    const d = ev((/xi\.effect\.FOOD, \{[^}]*?duration\s*=\s*([^,]+)/.exec(src) || [])[1], src), ty = (/foodType\.(\w+)/.exec(src) || [])[1]; out[it.id] = { ...(out[it.id] || {}), f, ...(typeof d === 'number' ? { t: T(d) } : {}), ...(ty === 'RAW_FISH' ? { who: 'ミスラ' } : ty === 'RAW_MEAT' ? { who: 'ガルカ' } : {}) }; }
  else if (!src && Object.keys(w).length) { fc.wiki++; out[it.id] = { ...(out[it.id] || {}), f: ST7.filter(k => w[k]).map(k => k + sg(w[k])), x: 1 }; } }
console.log('食べた時の効果：2つの資料で一致', fc.ok, 'ウィキに数字なし', fc.only, 'ウィキだけ', fc.wiki, '食い違い（載せない）', fd.length); console.log(fd.join('\n'));
fs.writeFileSync('src/med_fx.json', JSON.stringify(out).replace(/\},"/g, '},\n"'));
const v = Object.values(out); console.log('品', v.length, '効果', v.filter(x => x.l).length, 'まとめ', v.filter(x => x.g).length, '回復の量がウィキとも一致', v.filter(x => x.ok).length, '違う', diff.length, '読めない動き', none.length); console.log(diff.join('\n')); console.log('効果時間 一致', tm.ok.length, '違う', tm.ng.length, 'ウィキに時間なし', tm.no.length); console.log([...tm.ng, '---', ...tm.no].join('\n'));
console.log('読めない：' + none.map(i => i + I.get(i).ja).join(' ').slice(0, 1500));
