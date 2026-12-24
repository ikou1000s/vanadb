// ENMの一覧の元を作る： node tools/sealbf/enm.mjs <「エリア__名前.lua」のフォルダ> → src/enm.json（2026-12-25）
// 題・場所・制限・人数・経験値・受け方＝FF11用語辞典「ENM」958。敵と戦利品＝LandSandBoat scripts/battlefields（GPL-3.0。出やすさは持ってこない）。無い2つは外のウィキの入手方法（src/obtain.json・CC BY-SA 3.0）
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2], item = new Map([...(await (await fetch('https://raw.githubusercontent.com/LandSandBoat/server/base/scripts/enum/item.lua')).text()).matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(\d+)\s*,/gm)].map(m => [m[1], +m[2]]));
// [場所, 題, 英語の題, 制限Lv, 分, 推奨人数, 経験値, ファイル]
const G = [
  ['三国ENM', [670, 671, 672], 'ル・ルデの庭の Venessa に話すと、絶念・塵念・怨念の香盤をもらえます。プロミヴォンを通って塔まで行きます。', [['ホラの塔', 'シミュラント', 'Simulant', 30, 30, 6, 3000, 'Spire_of_Holla__simulant'], ['デムの塔', '医食同源', 'You Are What You Eat', 30, 30, 6, 3000, 'Spire_of_Dem__you_are_what_you_eat'], ['メアの塔', 'ハイパーパラサイト', 'Playing Host', 30, 30, 6, 3000, 'Spire_of_Mea__playing_host']]],
  ['ヴァズENM', [673], 'ル・ルデの庭の Venessa から、邪念の香盤をもらいます。', [['ヴァズの塔', '掌中の珠', 'Pulling the Plug', 50, 30, 6, 3000, 'Spire_of_Vahzl__pulling_the_plug']]],
  ['リヴェーヌENM', [674], 'タブナジア地下壕の Morangeart から、帝龍の逆鱗をもらいます。', [['帝龍の飛泉', '燃ゆる高空', 'Fire in the Sky', 40, 15, 3, 2500, 'Monarch_Linn__fire_in_the_sky'], ['帝龍の飛泉', '愚かなる木', 'Bad Seed', 40, 30, 6, 2500, ''], ['帝龍の飛泉', '甲鉄竜', 'Bugard in the Clouds', 50, 15, 3, 2500, 'Monarch_Linn__bugard_in_the_clouds'], ['帝龍の飛泉', 'アトランテスの愛鳥', 'Beloved of the Atlantes', 50, 30, 6, 2500, 'Monarch_Linn__beloved_of_the_atlantes']]],
  ['ソ・ジヤENM', [675], 'ソ・ジヤの Diremite などが落とすフロリドストーンを、ジュノ下層の Ghebi Damomohe に渡して、越界の証文をもらいます。', [['異界の口', '異界の使い魔', 'Test Your Mite', 40, 30, 6, 3000, 'The_Shrouded_Maw__test_your_mite']]],
  ['アットワENM', [678], 'アットワ地溝の Jakaka から厚手の麻袋をもらい、パラダモの丘を登った先（J-9）の Cradle of Rebirth にトレードしてパラダモの石を取ります。石を Jakaka に渡すと防毒面をもらえます。', [['千骸谷', '風と共に', 'Like the Wind', 75, 15, 3, 2000, 'Boneyard_Gully__like_the_wind'], ['千骸谷', '猛進転進', "Sheep in Antlion's Clothing", 75, 15, 6, 2500, 'Boneyard_Gully__sheep_in_antlions_clothing'], ['千骸谷', '巨人の貝塚', 'Shell We Dance?', 75, 30, 12, 3000, 'Boneyard_Gully__shell_we_dance'], ['千骸谷', 'トーテンタンツ', 'Totentanz', 75, 30, 18, 3500, '']]],
  ['ウルガランENM', [677], 'ウルガラン山脈の Zebada から厚手の木綿袋をもらい、山頂から西側の斜面を滑り降りた先の洞窟（F-8）の Chamnaet Spring にトレードしてシャムナエの氷を取ります。氷を Zebada に渡すと風越の団扇をもらえます。', [['熊爪嶽', '雪こんこん', 'When Hell Freezes Over', 75, 15, 6, 3000, 'Bearclaw_Pinnacle__when_hell_freezes_over'], ['熊爪嶽', '白ウサギの後を', 'Follow the White Rabbit', 75, 30, 6, 2500, 'Bearclaw_Pinnacle__follow_the_white_rabbit'], ['熊爪嶽', '唇亡びて', 'Brothers', 75, 30, 6, 3500, 'Bearclaw_Pinnacle__brothers'], ['熊爪嶽', 'ウルガランの聖牛', 'Holy Cow', 75, 30, 6, 4000, 'Bearclaw_Pinnacle__holy_cow']]],
  ['ムバルポロスENM', [676], 'シルバンストーンをムバルポロス旧市街の Twinkbrix にトレードして、2716号採石場の開閉レバーをもらいます。採石場までは歩いて行きます。', [['2716号採石場', '幻の右', 'Bionic Bug', 75, 30, 6, 3000, 'Mine_Shaft_2716__bionic_bug']]],
  ['ムバルポロスENM（1人用・同じ種族だけ）', [707], 'ムバルポロス旧市街の Twinkbrix とダイスで勝負して、2716号採石場のダイアルをもらいます。その後、2,000ギルを払うと送ってもらえます。', [['2716号採石場', '奈落の傀儡師', 'Pulling the Strings', 60, 15, 1, 2000, 'Mine_Shaft_2716__pulling_the_strings', '1人だけ。サポートジョブは効かない'], ['2716号採石場', 'オートマトン', 'Automaton Assault', 60, 15, 3, 2000, 'Mine_Shaft_2716__automaton_assault', '同じ種族だけで入る']]],
];
const OB = JSON.parse(fs.readFileSync('src/obtain.json', 'utf8')), bad = [], used = new Set();
const out = G.map(([ja, ki, how, l]) => ({ ja, ki, how, l: l.map(([zone, t, en, cap, min, rec, xp, f, note]) => {
  const r = { zone, ja: t, en, cap, min, rec, xp, mobs: [], loot: [], src: 0, ...(note ? { note } : {}) };
  if (f) { const s = fs.readFileSync(path.join(dir, f + '.lua'), 'utf8'), one = re => +(re.exec(s) || [])[1] || 0; used.add(f); if (one(/levelCap\s*=\s*(\d+)/) !== cap || one(/utils\.minutes\((\d+)\)/) !== min || !s.includes(en)) bad.push(t);
    const M = new Set(); for (const m of s.matchAll(/(?:addEssentialMobs\(\s*\{|mobs\s*=\s*\{)([^}]*)\}/g)) for (const q of m[1].matchAll(/'([^']+)'|"([^"]+)"/g)) M.add((q[1] || q[2]).replace(/_/g, ' '));
    if (!M.size) { r.part = 1; for (const m of s.matchAll(/ID\.mob\.([A-Z][A-Z0-9_]+)/g)) M.add(m[1].split('_').map(w => w[0] + w.slice(1).toLowerCase()).join(' ')); }
    r.mobs = [...new Set([...M].map(n => n.replace(/ (enm|Red|Shield)$/, '')))]; r.src = 1; r.loot = [...new Set([...s.matchAll(/itemId\s*=\s*xi\.item\.([A-Z0-9_]+)/g)].map(m => m[1]))].filter(n => n !== 'NONE' && n !== 'GIL').map(n => { if (!item.get(n)) throw new Error(n); return item.get(n); }); }
  else { for (const [id, v] of Object.entries(OB)) if (JSON.stringify(v).includes('[[' + en + ']]')) r.loot.push(+id); if (r.loot.length) r.src = 2; }
  return r; }) }));
fs.writeFileSync('src/enm.json', JSON.stringify(out, null, 1) + '\n');
const L = out.flatMap(g => g.l); console.log(L.length, '制限か題が違う', bad, L.map(r => `${r.ja}：${r.mobs.join('・')}${r.part ? '(番号)' : ''} 品${r.loot.length}`).join('\n'));
