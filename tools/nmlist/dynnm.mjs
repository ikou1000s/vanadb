// 裏世界（デュナミス10エリア。〔Ｄ〕は別）の敵の出し方 → src/dynnm.json（2026-12-27・Addness fc1958b6）
// 使い方：node tools/nmlist/dynnm.mjs <出し方の無い敵の一覧 list.json（[{z,nm,has,i}]。i＝「種族 ／ ジョブ」）>
// 元：FF11用語辞典の記事（265・3024・2064・15372・8866・16437 と、エリアごとの 3025・3635・3653・3027・3641・3634・5993・5994・5995・3028）と FFXIclopedia「Dynamis - Beaucedine」の Notes
import fs from 'node:fs';
const L = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).filter(x => !x.has), G = new Map(), left = [], kind = {};
const put = (x, k, h) => { const q = x.z + '|' + h; if (!G.has(q)) G.set(q, { z: x.z, k, h, en: [] }); G.get(q).en.push(x.nm); kind[k] = (kind[k] || 0) + 1; };
const OLD = [134, 135, 185, 186, 187, 188];
const re = z => OLD.includes(z) ? 'はじめから居る敵。倒されても約5分で湧き直す' : 'はじめから居る敵。倒されても、時間がたつと湧き直す';
const jobOf = x => (/(?:^| ／ )([^／]+?)$/.exec(x.i.replace(/ ／ (条件で出る|アクティブ|リンク|ノンアク).*/, '')) || [])[1] || '';
// 滞在時間を延ばす石像：[場所, だいじなもの, 分]
const C = { a: '赤色に輝く砂', b: '青色に輝く砂', y: '黄色に輝く砂', w: '白色に輝く砂', k: '黒色に輝く砂' };
const EXT = {
  39: { 'Warchief Tombstone': ['I-7', 'a', 10], 'Adamantking Image': ['H-9', 'b', 10], 'Avatar Idol': ['J-8', 'y', 10], 'Goblin Statue': ['J-7〜K-7', 'w', 10], _: 'C-7〜F-8' },
  40: { 'Warchief Tombstone': ['G-7', 'a', 10], 'Adamantking Image': ['I-7', 'b', 10], 'Avatar Idol': ['H-8', 'y', 10], 'Goblin Statue': ['H-7', 'w', 10], _: 'F-7〜K-9' },
  41: { 'Warchief Tombstone': ['G-6', 'a', 10], 'Adamantking Image': ['G-7', 'b', 10], 'Avatar Idol': ['G-7', 'y', 10], 'Goblin Statue': ['G-6', 'w', 10], _: 'I-7〜I-8' },
  42: { 'Tombstone Prototype': ['2階の F-10', 'a', 10], 'Effigy Prototype': ['2階の I-10', 'b', 10], 'Icon Prototype': ['2階の F-8', 'y', 10], 'Statue Prototype': ['2階の F-9', 'w', 10], 'Prototype Eye': ['3階の J-8', 'k', 20] },
  134: { 'Warchief Tombstone': ['J-7', 'a', 10], 'Adamantking Image': ['K-9', 'b', 10], 'Avatar Idol': ['I-9', 'y', 10], 'Goblin Statue': ['H-9', 'w', 10], 'Rearguard Eye': ['G-8。H-8 とする資料もある', 'k', 20] },
  135: { 'Tombstone Prototype': ['I-10', 'a', 10], 'Effigy Prototype': ['G-10', 'b', 10], 'Icon Prototype': ['H-8', 'y', 10], 'Statue Prototype': ['F-8', 'w', 10], 'Prototype Eye': ['I-6', 'k', 20] },
};
const EXT5 = { // 四国は、同じ名前の石像が5か所に居る（赤・青・黄が10分、白・黒が15分）
  185: ['Warchief Tombstone', 'M-7・I-9・H-9', 'D-8・E-6'], 186: ['Adamantking Image', 'H-8・H-6・J-7', 'K-7・F-8'],
  187: ['Avatar Idol', 'G-13・K-8・K-4', 'C-6・H-3'], 188: ['Goblin Statue', 'H-9・G-9・I-9', 'F-9・H-7'],
};
// ふつうの敵が落とす、NMを呼び出す品（ジョブで分かれる）
const T = (s, n) => Object.fromEntries(s.split('・').map(j => [j, n]));
const DROP = {
  185: { ...T('戦士・赤魔道士・シーフ・狩人', ['憎悪の小札', 'Bladeburner Rokgevok']), ...T('モンク・ナイト・吟遊詩人・侍', ['憎悪の革', 'Steelshank Kratzvatz']), ...T('暗黒騎士・忍者・召喚士', ['憎悪の色報石', 'Bloodfist Voshgrosh']), ...T('黒魔道士・白魔道士・竜騎士', ['憎悪の手箱', 'Spellspear Djokvukk']) },
  187: { ...T('赤魔道士・暗黒騎士・狩人・召喚士', ['憎悪の数珠', 'Xuu Bhoqa the Enigma']), ...T('黒魔道士・シーフ・ナイト・竜騎士', ['憎悪の羽根', 'Fuu Tzapo the Blessed']), ...T('白魔道士・吟遊詩人・忍者', ['憎悪の聖水', 'Naa Yixo the Stillrage']), ...T('戦士・モンク・獣使い・侍', ['憎悪の縄', 'Tee Zaksa the Ceaseless']) },
  135: { ...T('赤魔道士・暗黒騎士・侍', ['憎悪のどくろ', 'Duke Haures']), ...T('戦士・吟遊詩人・忍者・召喚士', ['憎悪の角', 'Marquis Caim']), ...T('モンク・白魔道士・シーフ・竜騎士', ['憎悪の血', 'Baron Avnas']), ...T('黒魔道士・ナイト・獣使い・狩人', ['憎悪の示指', 'Count Haagenti']) },
};
const PET = { "Vanguard's Hecteyes": ['オーク', 'Vanguard Hawker'], "Vanguard's Scorpion": ['クゥダフ', 'Vanguard Beasttender', 186], "Vanguard's Crow": ['ヤグード', 'Vanguard Ogresoother', 187], "Vanguard's Slime": ['ゴブリン', 'Vanguard Pathfinder', 188] };
const DEMON = { 'Marquis Nebiros': ['F-8', 'Summoner'], 'Duke Berith': ['G-8', 'Red Mage'], 'Marquis Sabnak': ['G-8', 'Paladin'], 'Duke Scox': ['G-8', 'Dark Knight'], 'Count Vine': ['G-8', 'Samurai'], 'Marquis Gamygyn': ['G-8', 'Ninja'], 'King Zagan': ['G-8', 'Dragoon'], 'Count Zaebos': ['G-9', 'Warrior'], 'Marquis Andras': ['G-9', 'Beastmaster'], 'Marquis Cimeries': ['G-10', 'Ranger'], 'Prince Seere': ['H-8', 'White Mage'], 'Marquis Orias': ['H-8', 'Black Mage'], 'Count Raum': ['H-8', 'Thief'], 'Duke Gomory': ['H-9', 'Monk'], 'Marquis Decarabia': ['I-8', 'Bard'] };
const SAT = { Knuckles: ['魔拳', 'Knuckles'], Daggers: ['宝剣', 'Dagger'], Longswords: ['聖剣', 'Longsword'], Claymores: ['魔剣', 'Claymore'], Tabars: ['魔斧', 'Tabar'], 'Great Axes': ['聖鉞', 'Great Axe'], Scythes: ['魔鎌', 'Scythe'], Spears: ['神槍', 'Spear'], Kunai: ['鬼刀', 'Kunai'], Tachi: ['神刀', 'Tachi'], Hammers: ['聖錫', 'Hammer'], Staves: ['神棍', 'Staff'], Longbows: ['剛弓', 'Longbow'], Guns: ['名銃', 'Gun'], Horns: ['魔笛', 'Horn'], Shield: ['神楯', 'Shield'] };
const GONE = { 39: ['Nightmare Morbol'], 40: ['Vishap', 'Tarasca', 'Basilic', 'Koschei', 'Stollenwurm', 'Jurik'], 42: ['Nightmare Antlion'] };
const NIGHT = { 40: ['Bunny', 'Scorpion'], 41: ['Gaylas', 'Kraken', 'Snoll', 'Stirge', 'Tiger', 'Weapon'], 42: ['Makara'] };
for (const x of L) {
  const { z, nm } = x, e = (EXT[z] || {})[nm], job = jobOf(x);
  if (/約\d+分で湧き直す/.test(x.i)) { kind['（湧き直しの時間が既に出ている）'] = (kind['（湧き直しの時間が既に出ている）'] || 0) + 1; continue; }
  if (e) put(x, '時間を延ばす石像', `はじめから居る（${e[0]}）。倒すと「${C[e[1]]}」が手に入り、居られる時間が${e[2]}分延びる${EXT[z]._ ? `。${EXT[z]._} にも、この4種の石像のどれか1体が居て、そちらは「${C.k}」で20分延びる` : ''}${OLD.includes(z) ? '。約1分で湧き直す' : ''}`);
  else if (EXT5[z] && EXT5[z][0] === nm) put(x, '時間を延ばす石像', `はじめから5か所に居る。倒すと居られる時間が延びる（${EXT5[z][1]} は10分、${EXT5[z][2]} は15分）。約1分で湧き直す`);
  else if ((GONE[z] || []).includes(nm)) put(x, '今は出ない物', '今は出ない（2011年9月20日のバージョンアップで無くなった）');
  else if (nm === "Dagourmarche's Hound") put(x, '今は出ない物', '今は出ない（前は Dagourmarche が呼び出していた）');
  else if (z === 134 && / Pukis$/.test(nm)) put(x, 'ボスのお供', 'Angra Mainyu と一緒に出る');
  else if (PET[nm]) put(x, '獣使いのペット', `獣使いの${PET[nm][0]}（${PET[nm][1]}）が呼び出すペット${PET[nm][2] === z ? '。呼び出した敵を倒すと消える' : ''}`);
  else if (nm === "Woodnix's Slime") put(x, '獣使いのペット', 'Woodnix Shrillwhistle が呼び出すペット');
  else if (z === 135 && DEMON[nm]) put(x, '抽選で出るNM', `Kindred ${DEMON[nm][1]}（${DEMON[nm][0]}）が湧く時に、抽選で代わりに出る`);
  else if (nm.startsWith('Satellite ')) { const s = SAT[nm.slice(10)]; put(x, '武器の形の敵', `はじめから居る敵。NM「Animated ${s[1]}」を呼び出す[[${s[0]}の刻印]]を落とすことがある`); }
  else if (nm === 'Vanguard Eye') put(x, 'ふつうの敵', 'はじめから居る敵');
  else if (/^(Vanguard|Kindred) [A-Z]/.test(nm)) { const d = nm === 'Vanguard Dragon' ? null : (DROP[z] || {})[job]; put(x, 'ふつうの敵', re(z) + (d ? `。NM「${d[1]}」を呼び出す[[${d[0]}]]を落とすことがある` : '')); }
  else if (nm.startsWith('Nightmare ') && (NIGHT[z] || []).includes(nm.slice(10))) put(x, 'ふつうの敵', re(z));
  else if (['Manifest Icon', 'Goblin Replica', 'Adamantking Effigy', 'Avatar Icon', 'Serjeant Tombstone'].includes(nm) && [39, 40, 41, 134, 185, 186, 187, 188].includes(z)) put(x, 'ふつうの石像', 'はじめから居る石像。目が青い物を倒すと周りの人のHPが、緑の物ならMPが全部回復する');
  else if (z === 40 && /Lv80〜82/.test(x.i)) put(x, '抽選で出るNM', '抽選で出る（どの敵の代わりに出るかは、資料に書かれていない）');
  else if (z === 134 && /^Lv80〜81 ／ (オーク|クゥダフ|ヤグード|ゴブリン)/.test(x.i)) { const r = x.i.split(' ／ ')[1]; put(x, '抽選で出るNM', `${r}（Vanguard の付く敵）が湧く時に、抽選で代わりに出る`); }
  else if (z === 188 && /ゴブリン/.test(x.i) && !/^Vanguard/.test(nm)) put(x, 'はじめから居るNM', 'はじめから居る。ボスの Goblin Golem を呼び出す[[放浪の玉]]を落とすことがある');
  else left.push(z + ' ' + nm);
}
const out = [...G.values()].map(({ z, h, en }) => ({ z, h, en }));
fs.writeFileSync('src/dynnm.json', '[\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log(kind, '足した', out.reduce((n, x) => n + x.en.length, 0), '残した', left);
