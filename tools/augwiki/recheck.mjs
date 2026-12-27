// 「値は未確認」と出ていた装備を、ウィキ（FFXIclopedia・CC BY-SA 3.0）の装備ページで見直した分を src/augfix.json にする（2026-12-27）
// 使い方：node tools/augwiki/recheck.mjs <fetch.mjs の出力（ウィキの本文）.json>
// augrest.json・augmagian.json・augrelic.json を作り直しても消えないよう、別のファイルにして augment.mjs で上から重ねる
// 1. クエスト「とある契約」の武器：用語辞典に数字が無い性能だけ、ウィキの場所ごとの報告を全部合わせた幅（書いた数字が、読み取った幅の両端と同じ事を確かめる）
// 2. イングリムの試練・金の帯・レリック装束の3組：書いた数字がウィキの本文にある事を確かめる
import fs from 'node:fs';
const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), text = id => { const x = Object.values(D).find(y => y.ids.includes(id)); if (!x) throw new Error('ページが無い ' + id); return x.text; };
const EL = new Set(['fire', 'ice', 'wind', 'earth', 'lightning', 'water', 'light', 'darkness', 'dark', 'enwater']), ST = new Set(['disease', 'diseased', 'silence', 'paralysis', 'paralyze', 'darkness', 'stun', 'poison', 'blind', 'blindness', 'flash', 'slow']);
const parse = t => { // → { 性能: [小さい方, 大きい方] }
  const m = /^==\s*Augments\s*==\s*$/m.exec(t), out = {}; if (!m) throw new Error('節が無い');
  const s = t.slice(m.index + m[0].length).split(/^==[^=]/m)[0].replace(/\{\{Location[^}]*\}\}/g, '').replace(/<\/?(font|span)[^>]*>/g, '').replace(/\{\{Resist[ |]*(\w+)\s*\|?([^}]*)\}\}/gi, 'res $1 $2').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\|[^|=\n]*\(S\)\s*=/g, '<br>').replace(/'''?/g, '');
  for (let l of s.split(/<br\s*\/?>|\n/)) {
    l = l.trim().replace(/^[:|]|\}\}$/g, '').trim(); if (!/[+-]\s*\d/.test(l) && !/^(\W*)spell interruption.*\d/i.test(l)) continue; const pet = /^pet\s*:?/i.test(l) ? 'pet ' : ''; l = l.replace(/^pet\s*:?\s*/i, '');
    const v = /([+-]?)\s*(\d+)%?\s*(?:[~-]\s*([+-]?)\s*(\d+)?%?)?\s*$/.exec(l) || /([+-]?)\s*(\d+)%?/.exec(l); let n = l.slice(0, v.index).replace(/[:\s]+$/, '').toLowerCase();
    const g = v[1] || '+', a = (g === '-' ? -1 : 1) * v[2], b = v[4] ? ((v[3] || g) === '-' ? -1 : 1) * v[4] : a, ae = /^additional effect\s*:?\s*(.*)$/.exec(n);
    if (ae) { const e = ae[1].replace(/^res /, '').replace(/\s*(damage|dmg\.?)$/, '').trim(), d = /dam|dmg/.test(ae[1]); n = ST.has(e) && !d ? 'ae:st' : EL.has(e) ? 'ae:el' : 'ae?'; } else if (/^res /.test(n)) n = 'res';
    const o = out[pet + n] = out[pet + n] || [a, a]; o[0] = Math.min(o[0], a, b); o[1] = Math.max(o[1], a, b);
  } return out;
};
const EA = '追加効果:(属性ダメージ)', SA = '追加効果:(ステータス異常)', R = 'レジスト各種', TA = '耐(属性)';
// [用語辞典の性能名, ウィキの性能名, 出す文]
const C = {
  17762: [['Ｄ', 'dmg', 'Ｄ+2〜+5'], ['盾スキル', 'shield skill', '盾スキル+2〜+4'], ['敵対心', 'enmity', '敵対心+1〜+2'], ['被魔法ダメージ', 'magic damage taken', '被魔法ダメージ-2〜-4%'], [EA, 'ae:el', EA + '+15〜+19'], [SA, 'ae:st', SA + '+3〜+17']],
  17763: [['Ｄ', 'dmg', 'Ｄ+2〜+5'], ['HP', 'hp', 'HP+1'], ['命中', 'accuracy', '命中+3〜+6'], ['魔命', 'magical accuracy', '魔命+2〜+5'], ['魔攻', 'magic attack bonus', '魔攻+2〜+5'], [R, 'resist sleep', 'レジストスリープ+1〜+3'], [EA, 'ae:el', EA + '+9〜+14'], [SA, 'ae:st', SA + '+5〜+12']],
  18452: [['命中', 'accuracy', '命中+3〜+6'], ['飛命', 'ranged accuracy', '飛命+1〜+3'], ['回避', 'evasion', '回避+1〜+3'], ['ウェポンスキルの命中', 'weapon skill accuracy', 'ウェポンスキルの命中+2〜+8'], ['ウェポンスキルのダメージ', 'weapon skill damage', 'ウェポンスキルのダメージ+1〜+5%'], [TA, 'res', TA + '+3〜+7'], [R, 'resist charm', 'レジストチャーム+3'], ['追加効果:(属性)', 'ae:el', '追加効果:(属性)+10〜+19'], ['追加効果:(弱体)', 'ae:st', '追加効果:(弱体)+5〜+15']],
  18601: [['詠唱中断率ダウン', 'spell interruption rate', '詠唱中断率1〜10%ダウン'], [TA, 'res', TA + '+1〜+5'], [EA, 'ae:el', EA + '+9〜+18'], [SA, 'ae:st', SA + '+3〜+15'], ['HP', 'hit points', 'HP（最大-13）']],
  18736: [['AGI', 'agi', 'AGI-2〜-7'], ['回避', 'evasion', '回避+1〜+4'], ['敵対心', 'enmity', '敵対心-1〜-3'], [R, 'resist stun', 'レジストスタン+1〜+5']],
  18764: [['VIT', 'vit', 'VIT+1〜+4'], ['MND', 'mnd', 'MND+1'], ['ヒーリングHP', 'hp recovered while healing', 'ヒーリングHP+1〜+3'], [EA, 'ae:el', EA + '+9〜+18'], ['追加効果(ステータス異常)', 'ae:st', SA + '+5〜+13'], [TA, 'res', TA + '+5'], ['攻', 'attack', '攻-2〜-3']],
  18765: [['Ｄ', 'dmg', 'Ｄ+1〜+4'], ['攻', 'attack', '攻+3〜+6'], ['格闘スキル', 'hand-to-hand skill', '格闘スキル+3〜+10'], ['ペット:攻+ 飛攻', 'pet attack +1-6 ranged attack', 'ペット:攻+1〜+6 飛攻+1〜+6'], ['ペット:被ダメージ', 'pet damage reduction', 'ペット:被ダメージ-2〜-5%'], ['ペット:魔攻', 'pet magic attack bonus', 'ペット:魔攻+1〜+4'], [EA, 'ae:el', EA + '+9〜+17'], [SA, 'ae:st', SA + '+4〜+14'], ['命中', 'accuracy', '命中-2〜-6']],
  18954: [['詠唱中断率', 'spell interruption rate', '詠唱中断率6%ダウン'], ['魔攻', 'magic atk. bonus', '魔攻+3〜+7'], ['魔命', 'magic accuracy', '魔命+4〜+8'], ['魔法クリティカルヒット', 'magic critical hit rate', '魔法クリティカルヒット+4〜+14'], ['敵対心', 'enmity', '敵対心-3〜-4'], [EA, 'ae:el', EA + '+12〜+18'], [SA, 'ae:st', SA + '+3〜+13']],
  18955: [['Ｄ', 'dmg', 'Ｄ+1〜+5'], ['MP', 'mp', 'MP+1'], ['STR', 'str', 'STR+2〜+5'], ['攻', 'attack', '攻+4〜+8'], ['敵対心', 'enmity', '敵対心-1〜-2'], ['暗黒効果', 'souleater', '暗黒効果+1〜+2%'], [EA, 'ae:el', EA + '+8〜+17'], [SA, 'ae:st', SA + '+3〜+12'], ['命中', 'accuracy', '命中-7']],
  19115: [['Ｄ', 'dmg', 'Ｄ+2〜+6'], ['STR', 'strength', 'STR+1〜（最大は未確認）'], ['命中', 'acc', '命中+3〜+10'], ['モクシャ', 'subtle blow', 'モクシャ+4〜+8'], ['トリプルアタック', 'triple attack', 'トリプルアタック+1〜+2'], [EA, 'ae:el', EA + '+8〜+19'], [SA, 'ae:st', SA + '+3〜+15'], ['DEX', 'dexterity', 'DEX-5〜（最大は未確認）']],
  19116: [['HP', 'hp', 'HP+2〜+8'], ['回避', 'evasion', '回避+2〜+5'], ['敵対心', 'enmity', '敵対心-3〜-5'], [TA, 'res', TA + '+3'], [EA, 'ae:el', EA + '+9〜+18'], [SA, 'ae:st', SA + '+5〜+10']],
  19303: [[TA, 'res', TA + '+5'], [EA, 'ae:el', EA + '+9〜+17'], [SA, 'ae:st', SA + '+4〜+14'], ['HP', 'hp', 'HP+1〜+10']],
};
const REST = JSON.parse(fs.readFileSync('src/augrest.json', 'utf8')), rest = {}; let n = 0; const left = [];
for (const [id, l] of Object.entries(C)) {
  const p = parse(text(+id)), g = REST[id].g[0][1].slice();
  for (const [j, w, out] of l) {
    const i = g.findIndex(y => /（値は未確認）$/.test(y) && y.replace(/[+-]?（値は未確認）$/, '') === j); if (i < 0) throw new Error('用語辞典の性能が無い ' + id + j);
    const v = p[w]; if (!v) throw new Error('ウィキに無い ' + id + w); const a = [...out.matchAll(/\d+/g)].map(m => +m[0]), b = v.map(Math.abs), mx = Math.max(...b), mn = Math.min(...b); if (Math.max(...a) !== mx || (a.length > 1 && Math.min(...a) !== mn)) console.log('幅が違う', id, w, v.join('..'), out);
    g[i] = out; n++;
  }
  if (id === '18452') { const i = g.indexOf('STR-（値は未確認）'); if (i < 0 || !/\[\[STR\]\] -4 [\s\S]*\[\[STR\]\] -2, -5</.test(text(18452))) throw new Error('竜胆丸のSTR'); g[i] = 'STR-2〜-5'; n++; } // 「-2, -5」と書いてあり、上の読み取りでは拾えない
  left.push(...g.filter(y => /値は未確認/.test(y))); rest[id] = { ...REST[id], g: [['', g]], w: 1 };
}
{ const t = text(13206); if (!/TenshodoGoldObi/.test(t)) throw new Error('金の帯'); // 値の本文は Category:Augmented の節 TenshodoGoldObi（紅玉のカギ）
  rest[13206] = { k: 'misc', box: '', g: [['「紅玉のカギ」で出た物', ['INT+1〜2', 'MND+1〜2', 'CHR+1〜2', 'MP+1〜6', '回避-1〜-2', 'ペット:命中+1〜2 飛命+1〜2']]] }; }
// イングリム（Ｄ20 隔216）：用語辞典の表は1つ前の段（Ｄ+17・+18）までで、性能は同じ。最後の段はウィキだけなので、照らせていない印（0）
const t = text(19381), mg = [];
for (const [a, s, u, b] of [[1608, 'STR+4 攻+12', 'str Attack', '攻撃力'], [1612, 'AGI+4 回避+12', 'agi Evasion', '回避率'], [1616, 'DEX+4 命中+8', 'dex Accuracy', '命中率'], [1620, 'CHR+4 魔回避+10', 'chr Magic', '魔法回避率'], [1624, 'INT+4 魔攻+5', 'int mab', '魔法攻撃力'], [1628, 'VIT+4 被物理ダメージ-5%', 'vit Physical', '防御力'], [1632, 'MND+4 魔防+5', 'mnd mdb', '魔法防御力'], [1636, 'MP+30 魔命+10', 'MP Magic', '魔法命中率']]) {
  const l = k => t.split('\n').find(y => y.includes(`[[Trial ${k}]]`)) || ''; if (!l(a).includes('DMG|+18') || !l(a).includes('Delay|-6') || !u.split(' ').every(z => l(a).includes('|' + z)) || !(s.match(/\d+/g).every(z => l(a).includes(z))) || !l(a + 2).includes('DMG|+19') || !/\+10/.test(l(a + 2))) throw new Error('イングリム ' + a);
  mg.push([a, `Ｄ38 隔210 ${s}`, 0], [a + 2, `Ｄ39 隔216 追加効果:${b}ダウン+10`, 0]);
}
// レリック装束：打ち直す前の+2（と、ＶＩブーツは打ち直し品そのもの）の記事に、1段ごとの値がある
const need = (id, re) => { if (!re.test(text(id))) throw new Error('ウィキの文が変わった ' + id); };
need(10734, /by 1% per merit, to a maximum of \+5%/); need(27336, /by 1% per merit, to a maximum of \+5%/); need(10693, /\+3 Elemental Magic Accuracy per merit/); need(10733, /Aspir potency by 4% per merit/);
const relic = { 'Vitiation Boots': { e: 'レジストハックの確率が1段につき+1%' }, "Archmage's Gloves": { e: '精霊魔法の魔命が1段につき+3', b: 2 }, "Archmage's Sabots": { e: 'アスピルの吸収量が1段につき+4%', b: 2 } }, p2 = { 10734: relic['Vitiation Boots'].e, 10693: relic["Archmage's Gloves"].e, 10733: relic["Archmage's Sabots"].e };
fs.writeFileSync('src/augfix.json', JSON.stringify({ rest, magian: { 19381: { no: 19692, r: mg } }, relic, p2 }) + '\n');
console.log('とある契約', Object.keys(C).length, '品・入れた性能', n, '／まだ無い性能', left.length, left.join('・'));
