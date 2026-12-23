// ミッションの一覧に出す「受ける所（NPC・場所）・条件・報酬・称号」：tools/missions/raw.json（node tools/missions/fetch.mjs で集めた FFXIclopedia・CC BY-SA 3.0 の各ページの頭の箱）から、
// 取れた欄だけを src/missions_fill.json にする。使い方：node tools/missions/make.mjs（リポジトリ直下で。ネットは使わない）
// 形：{ "組のkey:no": { npc, zone, loc, req, reward, title, … } }（鍵は data/quests.json の missions の key と no ＝サイトの行の data-id。空の欄は書かない。箱が全部空のミッションは入れない）
// 欄の書き方はクエストの欄（data/quests.json・src/quests_fill.json）と同じ：英語のまま・ウィキ記法は外す・複数は「, 」でつなぐ。
//   npc＝受ける相手（最初の1つ）  zone＝エリア名（data/zones.lua の英語名。「(S)」は「[S]」）  loc＝「エリア名 (G-9)」（エリアが分からない時は「(G-9)」）
//   req＝条件（Reputation は Fame に）  reward＝報酬（だいじなものは「名前 (Key Item)」）  title＝称号
// 箱の種類ごとの欄（表示側が要る物だけ使う）：
//   {{Mission}}（本編）        npc・requirements・title・reward のほか、level＝箱の Level（目安のレベル。条件とは限らないので req に入れない）・items＝要る物・rep＝くり返し可
//   {{Quest}}（アビセアだけ）  startnpc・requirements・title・reward・items・rep（ウィキではクエストの扱い）
//   {{Assault Mission}}        npc と、req＝「Lv.50+」（箱の Recruitment のレベル）・rank＝要る傭兵の階級（英語の正式名）・area＝行き先・members＝人数・time＝制限時間（分）・
//                              points＝[[人数, 作戦戦績], …]・reward＝「700-1000 Assault Points」（points が数だけの時）
//   {{Campaign Ops}}           startnpc と、req＝箱の requirements・minrank＝要る勲章（英語名）・category＝作戦の種類・cost＝要る戦績札・size＝人数・stars＝[[★, 経験値, 連合軍戦績], …]（空でない物だけ）
// 手順・攻略の文（Walkthrough）、箱の orders・objective・result の文は取らない。
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';

const OUT = 'src/missions_fill.json';
const R = JSON.parse(fs.readFileSync('tools/missions/raw.json', 'utf8'));
const Q = JSON.parse(fs.readFileSync('data/quests.json', 'utf8'));
const zones = readLua('data/zones.lua');
const zk = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const ZONE = new Map([...[...zones.values()].map(z => z.en), 'Mog Garden', 'Mog House'].filter(Boolean).map(e => [zk(e), e]));
// tools/quests/make.mjs・fill.mjs と同じ読み方
const clean = s => (s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{KeyItem\}\}/gi, '').replace(/\{\{Location\|([^|}]+)\|([^|}]+)[^}]*\}\}/gi, '$1 ($2)')
  .replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/<br\s*\/?>/gi, ', ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/\s*,\s*(,\s*)+/g, ', ').replace(/^[\s,]+|[\s,]+$/g, '').trim();
// 欄の中の改行は区切り（「A\nB」＝2つ）
const nl = s => s.trim().replace(/\n(?!\s*\*)/g, '<br>');
const field = (box, f) => { const m = new RegExp('\\|\\s*' + f + '\\s*=([\\s\\S]*?)(?=\\n\\s*\\|\\s*[a-z_ ]+\\s*=|\\n\\}\\})', 'i').exec(box); return m ? m[1] : ''; };
// 長すぎる欄は「, 」の切れ目で切る（語の途中で切らない）
const cut = (s, n) => { if (s.length <= n) return s; const t = s.slice(0, n), i = t.lastIndexOf(', '); return i > 0 ? t.slice(0, i) : t; };
const none = s => (/^(none|n\/a|\?+|see below|unknown.*)$/i.test(s) ? '' : s);
const list = s => none(clean(s.replace(/\n\s*\*+/g, ', ')));
// 箱の中の、名前を持つ飾りの型を先に名前だけにする（{{IIn|品}}・{{Tooltip|…text=[[品]]…}}・{{NPCLoc|人}}）。だいじなものの印は「名前 (Key Item)」に（src/quests.mjs の報酬の読み方に合わせる）
const pre = s => s.replace(/\{\{Tooltip\|[^{}]*?text=((?:\[\[[^\]]*\]\]|[^|{}])*)(?:\|(?:\[\[[^\]]*\]\]|[^{}])*)?\}\}/gi, '$1').replace(/\{\{IIn\|([^|}]+)[^}]*\}\}/gi, '[[$1]]').replace(/\{\{NPCLoc\|([^|}]+)[^}]*\}\}/gi, '[[$1]]');
const ki = s => s.replace(/\{\{KeyItem\}\}\s*\[\[([^\]]*)\]\](?!\s*\(Key Item\))/gi, '[[$1]] (Key Item)');
// 受ける相手と場所：最初の1つ（<br> や * や ''or'' の前）から。リンクのうちエリア名（data/zones.lua）の物を場所、そうでない最初の物を相手に（tools/quests/make.mjs と同じ考え方）。
// リンクの無い書き方（「Gumbah」「Ploh Trishbahk, Eastern Adoulin (K-9)」「Reinforced Gateway - [[La Vaule (S)]]」）は、区切りの前の文字を相手に、エリア名と同じ語を場所にする
const place = raw => {
  let first = pre(raw.replace(/<!--[\s\S]*?-->/g, '')).split(/<br\s*\/?>|\n\s*\*|''or''/i)[0];
  first = first.replace(/\{\{Location Tooltip\|([^{}]*)\}\}/gi, (m, a) => { const z = /area\s*=\s*([^|]+)/i.exec(a), p = /pos\s*=\s*([^|]+)/i.exec(a); return (z ? `[[${z[1].trim()}]] ` : '') + (p ? `(${p[1].trim()})` : ''); })
    .replace(/\{\{Location\|([^{}]*)\}\}/gi, (m, a) => { const p = a.split('|').map(x => x.trim()); const g = p.find(x => /^[A-Z]-\d{1,2}$/.test(x)); return `[[${p[0]}]]` + (g ? ` (${g})` : ''); });
  const links = [...first.matchAll(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g)].map(m => ({ to: m[1].trim(), show: (m[2] || m[1]).trim() })).filter(l => !/^(File|Image|Category):/i.test(l.to));
  let zone = ZONE.get(zk((links.find(l => ZONE.has(zk(l.to))) || {}).to || '')) || '';
  let npc = ((links.find(l => !ZONE.has(zk(l.to))) || {}).show || '');
  const grid = /\b([A-Z]-\d{1,2})\b/.exec(first.replace(/\[\[[^\]]*\]\]/g, ' '));
  const parts = clean(first.replace(/\[\[[^\]]*\]\]/g, ' @ ').replace(/\([^)]*\)/g, ' ')).split(/\s+-\s+|\s*[,:@]\s*|\s+in\s+|\s+at\s+/i).map(x => x.trim()).filter(Boolean);
  if (!zone) zone = ZONE.get(zk(parts.find(x => ZONE.has(zk(x))) || '')) || '';
  if (!npc && !/^\s*Zone into\b/i.test(first)) npc = (parts.filter(x => !ZONE.has(zk(x)) && !/^(any|door|in|at|the)$/i.test(x))[0] || '').replace(/^Any\s+/i, '');
  npc = npc.replace(/\s*\((S|A|U\d?|Mog House)\)$/, '').slice(0, 60);
  return { npc, zone, loc: grid ? (zone ? `${zone} (${grid[1]})` : `(${grid[1]})`) : '' };
};
const reward = s => cut(none(clean(ki(pre(s)).replace(/\{\{\{!\}\}[\s\S]*$/, '').replace(/\n\s*\*+/g, ', ').replace(/;\s+/g, ', '))).replace(/^Varies\b.*$/i, ''), 320);
const RANK = { PSC: 'Private Second Class', PFC: 'Private First Class', SP: 'Superior Private', LC: 'Lance Corporal', C: 'Corporal', S: 'Sergeant', SM: 'Sergeant Major', CS: 'Chief Sergeant', SL: 'Second Lieutenant', FL: 'First Lieutenant', CPT: 'Captain', Captain: 'Captain' }; // ウィキの Template:Rank
const MEDAL = { ribbon1: 'Bronze Ribbon of Service', ribbon2: 'Brass Ribbon of Service', ribbon3: 'Allied Ribbon of Bravery', ribbon4: 'Allied Ribbon of Glory', star1: 'Bronze Star', star2: 'Sterling Star', star3: 'Mythril Star', star4: 'Golden Star',
  emblem1: 'Copper Emblem of Service', emblem2: 'Iron Emblem of Service', emblem3: 'Steelknight Emblem', emblem4: 'Holyknight Emblem', wings1: 'Brass Wings of Service', wings2: 'Mythril Wings of Service', wings3: 'Wings of Integrity', wings4: 'Wings of Honor',
  medal1: 'Starlight Medal', medal2: 'Moonlight Medal', medal3: 'Dawnlight Medal', medal4: 'Medal of Altana' }; // ウィキの Template:Medal

// 作戦の種類は、ウィキの Template:Campaign Ops の正式な書き方にそろえる（「Offensive」「Intel gathering」などの書き方の揺れ）
const CATEGORY = [[/offens/i, 'Offensive Operations'], [/defens/i, 'Defensive Operations'], [/intel/i, 'Intel Gathering'], [/training/i, 'Military Training'], [/resource/i, 'Resource Procurement'], [/transport/i, 'Supply Transport'], [/manufactur/i, 'Supply Manufacture'], [/security/i, 'Security']];
const valid = new Set(Q.missions.flatMap(g => g.list.map(m => g.key + ':' + m.no)));
const out = {};
for (const [id, [page, kind, w]] of Object.entries(R)) {
  if (!valid.has(id)) continue;
  const at = w.search(/\{\{\s*(Mission|Assault Mission|Campaign Ops|Quest)\s*[\n|]/i); if (at < 0) continue;
  const box = w.slice(at).replace(/\s*$/, '') + '\n}}';
  const f = {};
  const put = (k, v) => { if (v && (!Array.isArray(v) || v.length)) f[k] = v; };
  const p = place(field(box, kind === 'Mission' || kind === 'Assault Mission' ? 'npc' : 'startnpc'));
  put('npc', p.npc); put('zone', p.zone); put('loc', p.loc);
  if (kind === 'Mission' || kind === 'Quest') {
    put('req', cut(none(clean(pre(nl(field(box, 'requirements'))))).replace(/\bReputation\b/g, 'Fame'), 160));
    put('reward', reward(nl(field(box, 'reward'))));
    // 称号は名前だけに：道筋の見出し（「Bas->Win route:」）と後ろの但し書き（「(Divine Might BCNM only)」）は外す
    put('title', cut(list(nl(field(box, 'title'))).split(/\s*,\s*/).filter(x => !/:$/.test(x)).map(x => x.replace(/\s*\([^)]*\)$/, '')).filter(Boolean).join(', '), 120));
    put('items', cut(list(pre(nl(field(box, 'items')))), 200));
    if (/^\s*yes/i.test(clean(field(box, 'repeatable')))) f.rep = true;
    if (kind === 'Mission') put('level', none(clean(field(box, 'level'))).slice(0, 60));
  } else if (kind === 'Assault Mission') {
    const rc = clean(field(box, 'recruitment')); const lv = /Lv\.?\s*(\d+)/i.exec(rc), mem = /(\d+(?:\s*-\s*\d+)?)\s*mercenar/i.exec(rc);
    put('req', lv ? `Lv.${lv[1]}+` : ''); put('members', mem ? mem[1].replace(/\s/g, '') : '');
    const rk = /\{\{Rank\|(?:short=)?([^|}]+)\}\}/i.exec(field(box, 'rank')); put('rank', rk ? RANK[rk[1].trim()] || '' : '');
    put('area', clean(field(box, 'area')).slice(0, 60)); put('time', (/^\s*(\d+)\s*$/.exec(clean(field(box, 'time limit'))) || [])[1] || '');
    const pts = [...field(box, 'points').matchAll(/\{\{Assault Mission\/Reward\|\s*(\d+)\s*\|((?:\{\{[^{}]*\}\}|[^{}])*)\}\}/gi)].map(m => [Number(m[1]), clean(m[2])]).filter(x => x[1]);
    put('points', pts);
    const nums = pts.map(x => (/^\d+$/.test(x[1]) ? Number(x[1]) : NaN));
    if (pts.length && nums.every(n => !isNaN(n))) { const lo = Math.min(...nums), hi = Math.max(...nums); f.reward = (lo === hi ? `${hi}` : `${lo}-${hi}`) + ' Assault Points'; }
  } else { // Campaign Ops
    put('req', cut(none(clean(nl(field(box, 'requirements')))).replace(/\s+,/g, ','), 160).replace(/\.$/, ''));
    const mr = field(box, 'minrank'); const md = /\{\{Medal\|(?:short=)?\s*([a-z]+\d)\s*\}\}/i.exec(mr);
    put('minrank', md ? MEDAL[md[1].toLowerCase()] || '' : none(clean(mr).replace(/\s*∮+/g, '')).replace(/^.*\b(needed|first appeared)\b.*$/i, '').slice(0, 60));
    const cg = clean(field(box, 'category')); put('category', (CATEGORY.find(x => x[0].test(cg)) || [0, cg.slice(0, 60)])[1]); put('cost', clean(field(box, 'cost')).slice(0, 40)); put('size', clean(field(box, 'size')).slice(0, 40));
    put('items', cut(list(pre(field(box, 'items'))), 200));
    put('stars', [...field(box, 'stars').matchAll(/\{\{Campaign Ops\/Star\|\s*(\d)\s*\|([^|{}]*)\|([^|{}]*)\}\}/gi)].map(m => [Number(m[1]), m[2].trim(), m[3].trim()]).filter(x => x[1] || x[2]));
  }
  if (Object.keys(f).length) out[id] = f;
}
// data/quests.json の並びで書く（1件1行）
const ordered = {}; for (const g of Q.missions) for (const m of g.list) { const id = g.key + ':' + m.no; if (out[id]) ordered[id] = out[id]; }
fs.writeFileSync(OUT, JSON.stringify(ordered, null, 0).replace(/,"(?=[^"]+":\{)/g, ',\n"') + '\n');
const c = (l, k) => l.filter(x => x[k]).length;
console.log('ミッション', valid.size, '件のうち ページあり', Object.keys(R).length, '・欄あり', Object.keys(ordered).length);
for (const g of Q.missions) { const l = g.list.map(m => ordered[g.key + ':' + m.no]).filter(Boolean); console.log(' ', g.key.padEnd(9), `${l.length}/${g.list.length}`, '相手', c(l, 'npc'), '場所', c(l, 'zone'), '位置', c(l, 'loc'), '条件', c(l, 'req'), '報酬', c(l, 'reward'), '称号', c(l, 'title')); }
const all = Object.values(ordered); console.log(' 合計 相手', c(all, 'npc'), '場所', c(all, 'zone'), '位置', c(all, 'loc'), '条件', c(all, 'req'), '報酬', c(all, 'reward'), '称号', c(all, 'title'));
