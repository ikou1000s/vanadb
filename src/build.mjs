// FF11 装備データベース（試作）を作る
// 使い方: node src/build.mjs   … data/*.lua（Windower Resources）から site/ を作り直す
// データの取り込み: node src/fetch.mjs
import { bgLink } from './bglink.mjs';
import { splitSeries, seriesId } from './seriessplit.mjs';
import { joinWrap } from './gametext.mjs';
import { MAP_IMG, mi, AREA } from './mapimg.mjs';
import { createHash } from 'node:crypto';
import './fscache.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readLua } from './lua.mjs';
import { loadBlogUses } from './blog.mjs';
import { writeMore } from './more.mjs';
import { wsLinker } from './wspages.mjs';
import { writeEnchant, useHtml } from './enchant.mjs';
import { writeSetBonus } from './setbonus.mjs';
import { writeAbGear } from './abgear.mjs';
import { writeAddEffect } from './addeffect.mjs';
import { writeCondGear } from './condgear.mjs';
import { writeFamilies, writeLevel, mergeSkills } from './family.mjs';
import { listTop, jobTop, jobTopAug } from './listtop.mjs';
import { writeQuests } from './quests.mjs';
import { writeExtra } from './extra.mjs';
import { writeSynth } from './synth.mjs';
import { more20 } from './morelist.mjs';
import { vagueHtml, writeVague } from './vague.mjs'; import { krankHtml, howHtml } from './krank.mjs'; import { setFx } from './setfx.mjs'; import { amHtml } from './aftermath.mjs';
import { writeSellHigh } from './sellhigh.mjs';
import { writeCells } from './cells.mjs';
import { writeInstincts } from './instincts.mjs';
import { writeSkillUp } from './skillup.mjs';
import { synthX, writeSynthX } from './synthx.mjs';
import { writeFishing, wikiFish, spotJa, rodInfo } from './fishing.mjs';
import { writeAugment } from './augment.mjs';
import { writeAugStat, addAugMats, writeAugSet } from './augstat.mjs'; import { writeSetSum } from './setsum.mjs';
import { writeGuild } from './guild.mjs';
import { writeFind } from './find.mjs';
import { writeJumps } from './jump.mjs';
import { makeYomi } from './yomi.mjs';
import { addWikiNms } from './wikiNms.mjs';
import { makeObtain, cutNote, NOTE_CUT } from './obtain.mjs';
import { mergedShops, mergedHelm, WIKI_SRC, HELM_SRC } from './wikiacq.mjs';
import { fixTraits } from './ffofix.mjs';
import { attachTwin, loadSynth } from './wikisynth.mjs';
import { matUse } from './matuse.mjs';
import { writeMaps } from './mapsPage.mjs';
import { writeCommands } from './commands.mjs';
import { writeAscend } from './ascend.mjs';
import { writeRema } from './rema.mjs';
import { writeOdyssey } from './odyssey.mjs';
import { writeJobsets } from './jobsets.mjs';
import { writeContents } from './contents.mjs';
import { writeGear } from './gear.mjs';
import { makeAbsolved, GRADE } from './absolved.mjs';
import { writeWarps } from './warps.mjs';
import { writeTime } from './time.mjs';
import { writeCurrency } from './currency.mjs';
import { writeDig, digUse } from './digging.mjs';
import { writeRaising, raiseHtml } from './raising.mjs';
import { writeSeason } from './season.mjs';
import { writeFame } from './fame.mjs';
import { writeCaps } from './caps.mjs'; import { writeStatPages, statUrl, statNav } from './statpages.mjs'; import { writePetStats, petNav } from './petstat.mjs';
import { writeSubjob } from './subjob.mjs';
import { writeExp } from './exp.mjs';
import { writeChest, keyUse } from './chest.mjs';
import { bfAcq } from './bfacq.mjs';
import { dropCampNpc } from './campnpc.mjs';
import { questNames, QUEST_HAND } from './questname.mjs';
import { fixQuests } from './quest_fix.mjs';
import { questUse } from './questuse.mjs'; import { usedIn } from './usedin.mjs';
import { jobQuest } from './jobquest.mjs';
import { nmUse } from './nmuse.mjs'; import { fillQuestInfo } from './questinfo.mjs'; import { retitle } from './retitle.mjs';
import { writeSealbf } from './sealbf.mjs';
import { writeEnm } from './enm.mjs';
import { writeNmLists } from './nmlists.mjs';
import { writeAbyssea } from './abyssea.mjs';
import { writeVoidwatch } from './voidwatch.mjs';
import { writePopnm } from './popnm.mjs';
import { writeRegimes } from './regimes.mjs';
import { writeZnm } from './znm.mjs';
import { writeGarrison } from './garrison.mjs';
import { writeMogGarden, mogUse } from './moggarden.mjs';
import { writeEscutcheon, escUse } from './escutcheon.mjs'; import { trigUse } from './triguse.mjs'; import { miscUse } from './miscuse.mjs'; import { writeAbjuration, abjUse } from './abjuration.mjs';
import { writeCraftGuild } from './craftguild.mjs';
import { officialHtml, officialShort } from './official.mjs';
import { writeRoe } from './roe.mjs';
import { writeRoeList, roeUse } from './roelist.mjs';
import { writeSignet } from './signet.mjs';
import { reforge } from './reforge.mjs'; import { writeOmen } from './omen.mjs'; import { writeRelicReforge } from './relicreforge.mjs'; import { writeAmbuscade, ambUse } from './ambuscade.mjs'; import { sortieUse } from './sortieuse.mjs'; import { writeSortie } from './sortie.mjs'; import { writeDiverge } from './diverge.mjs'; import { writeLimbus } from './limbus.mjs'; import { writeDomain } from './domain.mjs'; import { writeNyzul } from './nyzul.mjs'; import { writeEinherjar } from './einherjar.mjs'; import { writeSalvage } from './salvage.mjs'; import { writeVagary } from './vagary.mjs'; import { writeDynamis } from './dynamis.mjs'; import { writeBesieged } from './besieged.mjs'; import { writeMenace } from './menace.mjs'; import { writeSkirmish } from './skirmish.mjs'; import { writeAbysseaGuide } from './abysseaguide.mjs'; import { writeIncursion } from './incursion.mjs'; import { writeSinister } from './sinister.mjs'; import { writeReives } from './reives.mjs'; import { writeBurrows } from './burrows.mjs'; import { writeEchoes } from './echoes.mjs'; import { writeMaster } from './master.mjs'; import { writeLegion } from './legion.mjs'; import { writeMaze } from './mazemongers.mjs'; import { writeConflict } from './conflict.mjs'; import { writePankration } from './pankration.mjs'; import { writeCoalition } from './coalition.mjs'; import { writeMagian } from './magian.mjs'; import { writeOdysseyGuide } from './odysseyguide.mjs'; import { writeMasterLevel } from './masterlevel.mjs';
import { writeRolls } from './rolls.mjs';
import { writeFellow } from './fellow.mjs'; import { writeSubquest, subUse } from './subquest.mjs';
import { writeEnmity } from './enmity.mjs';
import { writeOrvail, orvailHtml, orvailShort } from './orvail.mjs';
import { writeSkill } from './skill.mjs';
import { writeStatus } from './status.mjs';
import { writeTravel } from './travel.mjs';
import { writeStorage } from './storage.mjs';
import { writeHandy } from './handy.mjs';
import { writeTrustGuide } from './trust.mjs';
import { writeStart } from './start.mjs';
import { writeDaily } from './daily.mjs';
import { writeGobbie } from './gobbie.mjs';
import { writeWorldTransfer } from './worldtransfer.mjs';
import { writeSocial } from './social.mjs';
import { writeBasics } from './basics.mjs';
import { writeGlossary } from './glossary.mjs';
import { jobHow, jobHowTitle } from './jobhow.mjs';
import { writeConfig } from './config.mjs';
import { writeGenkai } from './genkai.mjs';
import { ihenHtml } from './event.mjs';
import { writeSynergy, fixRows } from './synergy.mjs'; import { synergyUse } from './synergyuse.mjs';
import { giftSection } from './jpgifts.mjs';
import { latentText, latentGroup, LATENT_GROUPS } from './latent.mjs';
import { enIndex } from './itemkey.mjs';
import { tierGroups, tierOf, seriesMore } from './tiers.mjs';
import { writeChanges } from './changes.mjs';
import { INDEXNOW_KEY } from './indexnow.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const SITE = path.join(ROOT, 'site');
const SITE_NAME = 'ヴァナDB（FF11 データベース）';
const SITE_SHORT = 'FF11 ヴァナDB';
const ORIGIN = 'https://vanadb.com';
const BASE = '/'; // 独自ドメインの直下に置く前提
// css・js の中身が変わった時だけ変わる印（2026-12-25。前は組み立てのたびに変えていて、Google の読み取りの約2割が同じ css・js の読み直しになっていた）
const VER = Object.fromEntries(fs.readdirSync(new URL('./', import.meta.url)).filter(f => /\.(js|css)$/.test(f)).map(f => [f, createHash('md5').update(fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 8)])); // ファイルごと（12/25。全部の合算だと、1つ直すたびに全ページの読み込み先が変わる）
const ADSENSE = 'ca-pub-4200741999536694'; // ブログと同じAdSense（ikou1000s）
const GA4 = 'G-EVZ5W27DWW'; // Google アナリティクス（ikou1000s・アカウント「ヴァナDB」a417697129・プロパティ vanadb.com p566218570）の測定ID。空なら入れない
// 手元（localhost）で開いた分と、自動操作のブラウザ（自分の点検の headless Chrome など）は、PVに数えない（2026-12-26・12-30。ga-disable は Google 公式の止め方）
const GA4_TAG = GA4 ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA4}"></script><script>if(/^(localhost$|127\\.)/.test(location.hostname)||navigator.webdriver||/Headless/.test(navigator.userAgent))window['ga-disable-${GA4}']=true;window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA4}');</script>` : '';

const items = readLua(path.join(DATA, 'items.lua'));
// レリック・ミシック・エンピリアンなどの武器 → その装備のページから rema.html の該当の節へ（src/rema.mjs と同じ data/rema.json）
const remaOf = new Map(), odyOf = new Set(), jsOf = new Map();
{ const f = path.join(DATA, 'jobsets.json'); if (fs.existsSync(f)) { const D = JSON.parse(fs.readFileSync(f, 'utf8')); const T = { af: 'アーティファクト（AF）', relic: 'レリック装束', empyrean: 'エンピリアン装束' }; for (const k in T) for (const r of D[k] || []) for (const [, v] of [...r[2], ...r[4]]) for (const [, i] of v) jsOf.set(i, [k, T[k]]); } }
{ const f = path.join(DATA, 'odyssey.json'); if (fs.existsSync(f)) { const O = JSON.parse(fs.readFileSync(f, 'utf8')); for (const [, l] of O.sets) for (const [, ids] of l) ids.forEach(i => odyOf.add(i)); for (const [, ids] of O.gear) ids.forEach(i => odyOf.add(i)); } }
{ const f = path.join(DATA, 'rema.json'); if (fs.existsSync(f)) { const R = JSON.parse(fs.readFileSync(f, 'utf8')); const J = { relic: 'レリック', mythic: 'ミシック', empyrean: 'エンピリアン', ergon: 'エルゴン', aeonic: 'イオニック', prime: 'プライム' }; for (const k in J) for (const [, ids] of (R[k] || [])) for (const i of ids) remaOf.set(i, [k, J[k]]); } }
// レリック・ミシックの Lv80〜99 は、元の資料の入手欄に「クエスト」としか無い。Lv75 の完成品からメイジャンの試練で上げる事を書く（元：FFXIclopedia の Category:Relic Weapons と Category:Trial of the Magians・2026-12-27）
const magianUp = (id, it) => { const r = remaOf.get(id); return r && /^(?:relic|mythic)$/.test(r[0]) && !it.item_level && it.level >= 80 && it.level <= 99 ? `<p>この段階は、Lv75の${it.ja}を、<b>メイジャンの試練</b>で順に強化した物です。試練は、ル・ルデの庭 H-5 の Magian Moogle から始めます。</p>` : ''; };
const desc = readLua(path.join(DATA, 'item_descriptions.lua'));
const jobs = readLua(path.join(DATA, 'jobs.lua'));
const skills = readLua(path.join(DATA, 'skills.lua'));
// ブログの装備の逆引き：家PCでは fc2-updater の最新を data/ に写してから使う（GitHub の自動更新では data/ の写しを使う）
const BLOG_SRC = path.join(ROOT, '..', 'fc2-updater', 'gear_index.html');
const BLOG_COPY = path.join(DATA, 'blog_gear_index.html');
// 古い形（J=[…]）も 12/2 からの新しい形（DATA={…}）も blog.mjs が読む
if (fs.existsSync(BLOG_SRC)) fs.copyFileSync(BLOG_SRC, BLOG_COPY);
const blogUses = loadBlogUses(BLOG_COPY);
const wsLink = wsLinker(DATA, BASE);
const lsb = fs.existsSync(path.join(DATA, 'lsb.json')) ? fixTraits(JSON.parse(fs.readFileSync(path.join(DATA, 'lsb.json'), 'utf8'))) : { sell: {}, flags: {}, fish: [], rods: [] };
// 獣使いの壺のページに「この壺で呼べるペット」（fetch_lsb.mjs の jug・pets＝LSB sql/item_weapon.sql と sql/pet_list.sql）
const jugPetHtml = id => {
  const p = (lsb.jug || {})[id], pt = p != null && lsb.pets ? lsb.pets[p] : null; if (!pt) return '';
  const [n, mn, mx, t, d] = pt, nm = n.replace(/\./g, '. ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim();
  const ja = (/『([^』]+)』/.exec((desc.get(+id) || {}).ja || '') || [])[1];
  const tm = t % 3600 ? `${Math.floor(t / 60)}分` : `${t / 3600}時間`, dt = { 1: '突', 2: '斬', 3: '打', 4: '格' }[d];
  return `<h2>この壺で呼べるペット</h2><p>獣使いのジョブアビリティ「よびだす」で <b>${esc(ja || nm)}</b>${ja ? `（${esc(nm)}）` : ''} を呼べます（ペットのLv上限${mx}・呼べる時間${tm}${dt ? `・攻撃は${dt}` : ''}）。</p><p class="note">ほかの壺は <a href="${BASE}jug-pets.html">獣使いの呼び出しペット（全${Object.keys(lsb.pets).length}種）</a>。</p>`;
};
// 潜在能力などの効く条件（fetch_lsb.mjs の latent＝LSB sql/item_latents.sql、日本語は src/latent.mjs）
const buffsW = fs.existsSync(path.join(DATA, 'buffs.lua')) ? readLua(path.join(DATA, 'buffs.lua')) : new Map();
const latentCtx = {
  job: x => (jobs.get(x) || {}).ja, zone: x => (zonesW.get(x) || {}).ja, buff: x => (buffsW.get(x) || {}).ja, item: x => (items.get(x) || {}).ja,
  pet: x => (lsb.pets && lsb.pets[x] ? lsb.pets[x][0].replace(/([a-z])([A-Z])/g, '$1 $2') : ''),
};
const latentConds = id => ((lsb.latent || {})[id] || []).map(([l, ps]) => latentText(l, ps, latentCtx, id));
const latentHtml = id => {
  const c = latentConds(id); if (!c.length) return '';
  return `<h2>効く条件（潜在能力など）</h2><p>この装備の一部の能力は、次の条件の時だけ働きます。</p><ul>${c.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="note">ゲーム内の説明文は条件を書かない物が多いので、有志が公開しているゲームのデータ（GPLv3）から足しています。ほかの装備は <a href="${BASE}latent.html">条件つきで効く装備（全${Object.keys(lsb.latent).length}品）</a>。</p>`;
};
const rxTags = id => { const f = lsb.flags[id] || ''; return (f.includes('R') ? '<span class="rx rare">Rare</span>' : '') + (f.includes('E') ? '<span class="rx exc">Ex</span>' : ''); };
const mobsData = fs.existsSync(path.join(DATA, 'mobs.json')) ? dropCampNpc(JSON.parse(fs.readFileSync(path.join(DATA, 'mobs.json'), 'utf8'))) : { drops: {}, steal: {} };
const zonesW = fs.existsSync(path.join(DATA, 'zones.lua')) ? readLua(path.join(DATA, 'zones.lua')) : new Map();
const zoneJaById = id => (zonesW.get(id) || {}).ja || '';
const CHANCE_JA = { always: '必ず', very_common: 'とても多い', common: '多い', uncommon: 'ふつう', rare: 'まれ', very_rare: 'とてもまれ', super_rare: 'ごくまれ' };
// 敵の名前の後ろに付く、データの中だけの印（ジョブ・past＝過去のエリア・エリアの略号・番号）を外す。アークエンジェルの2文字（EV・GK など）は区別に要るので残す（2026-12-25 に past・略号・番号も外すようにした）。ジョブの印は小文字だけ（大文字も外すと Skewer Sam・Sparky Sam の Sam が消える・2026-12-31）
// 最後に、元のデータで落ちている「'」を戻す（Zadha → Za'Dha。src/mob_apos.json・2026-12-25）
const APOS = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'mob_apos.json'), 'utf8'));
const mobName = n => { n = mobBase(n); return APOS[n] || n.replace(/^([A-Z][a-z])(aern|hpemde|xzomit|phuabo|yovra|ghrah|euvhi|zdei)$/, "$1'$2"); }; // 海（アル・タユなど）の敵は決まった形（Om'hpemde・Eo'aern・Aw'aern など・FFXIclopedia の記事名・12/26）
const mobBase = n => { if (/^Ark Angel /.test(n)) return n; { const q = /^(Lami[ae]|Merrow) No(\d+)$/.exec(n); if (q) return `${q[1]} No.${q[2]}`; } /* 番号まで名前のNM。外すと7・8・9が1体にまとまる（12/27） */ for (let i = 0; i < 4; i++) { const m = n.replace(/\s(war|mnk|whm|blm|rdm|thf|pld|drk|bst|brd|rng|sam|nin|drg|smn|blu|cor|pup|dnc|sch|geo|run)$/, '').replace(/ (past|Prom|generic|noroam|jungle|assault|club|sword|No\d+|(?!(?:[IVX]+)$)[A-Z]{2,5}|[A-Z][a-z][A-Z]{1,2}|\d+)$/, ''); if (m === n || !m) break; n = m; } return n; };
// 元データの「Indoor aern」は、フ・ゾイの王宮（34）＝Eo'aern、ル・メトの園（35）＝Aw'aern（FFXIclopedia の Eo'aern・Aw'aern・12/26）
{ const AE = { 34: 'Eoaern', 35: 'Awaern' }, fx = (v, z) => { if (AE[z] && /^Indoor aern\b/.test(v[0])) v[0] = v[0].replace('Indoor aern', AE[z]); };
  for (const t of ['drops', 'steal']) for (const l of Object.values(mobsData[t] || {})) for (const v of l) fx(v, v[1]);
  for (const zs of Object.values(mobsData.fams || {})) for (const [z, l] of Object.entries(zs)) for (const v of l) fx(v, z); }
// チェブキー兄妹（32＝海獅子の巣窟）は、元データではヒュームになっているが、タルタル（用語辞典 7857・7856・5258・2026-12-27）
for (const n of ['Cherukiki', 'Kukki-Chebukki', 'Makki-Chebukki']) { const v = (mobsData.nmInfo || {})['32|' + n]; if (v && v.fam === 'hume') { v.fam = 'tarutaru'; delete v.sk; } } // sk も消す：Kukki-Chebukki に付いている天つ水影流・負征矢は、同じ戦いの Tenzen の技
console.log('技を使う系統を足した', mergeSkills(lsb, mobsData));
// LSB に無いNM（アドゥリン以後→12/10 全エリアに広げた）：LSB に無い物を FFXIclopedia（CC BY-SA 3.0・src/wiki_nms.json）から足す（src/wikiNms.mjs・12/10）
// 抽選で出るNMの、出た後の待ち（秒）。用語辞典と BG-Wiki の両方が元データと違った物だけ（12/26・236体を照らした）。地図のページと抽選NMの一覧の両方に効く
// 2013年11月に短くなった抽選の間隔（2026-12-31。FFXIclopedia・BG Wiki・用語辞典のうち2つ以上が、元データの1時間・1.5時間と違う物）。0＝短くなったのは確かだが、長さが資料で分かれるので出さない
// 2回目（2026-12-31）：間隔が60分以上の214体を見直した分。先頭の15体（Moo Ouzi〜Serpopard Ishtar）。根拠が弱い Juu Duzu・Golden Bat・Black Triple Stars・Triarius X-XV は元のまま
// 3回目（2026-12-31）：残りの約180体を用語辞典で読んだ分。先頭の2体（Kirata・Daggerclaw Dracos）。用語辞典だけが「短くなった」としている Hawkeyed Dnatbat・Steelbiter Gudrud・Tigerbane Bakdak・Eyegouger・Prankster Maverix・Nue は元のまま
for (const [k, cd] of Object.entries({'111|Kirata':900,'119|Daggerclaw Dracos':0,'151|Moo Ouzi the Swiftblade':1200,'120|Bashe':900,'191|Teporingo':600,'118|Helldiver':900,'105|Tottering Toby':900,'111|Gargantua':1200,'102|Tumbling Truffle':900,'110|Drooling Daisy':1200,'147|DaDha Hundredmask':3600,'121|Keeper of Halidom':3600,'125|Picolaton':5400,'145|Hoo Mjuu the Torrent':0,'194|Ah Puch':0,'120|Deadly Dodo':0,'117|Serpopard Ishtar':0,'147|ZoKhu Blackcloud':1200,'147|GeDha Evileye':1200,'198|Trembler Tabitha':900,'118|Buburimboo':900,'117|Herbage Hunter':1200,'143|BeHya Hundredwall':0,'192|Slendlix Spindlethumb':0,'110|Eldritch Edge':0,'114|Donnergugi':5400,'194|Desmodont':900,'200|Hovering Hotpot':600,'212|Baobhan Sith':5400,'89|Kotan-kor Kamuy':5400})) if (mobsData.nmInfo && mobsData.nmInfo[k]) mobsData.nmInfo[k].cd = cd;
const wikiNmAdded = addWikiNms(mobsData, { ROOT, items, zones: zonesW, mobName });
console.log('ウィキから足したNM', wikiNmAdded);
// ドロップの並びを固定する（12/1）：mobs.json の並びは取り込みの度に入れ替わり、毎日の作り直しで約320ページが「変わった」扱い（lastmod が進む）になっていた。
// 出やすい順 → エリアの番号 → 敵の名前 の順に並べる
{ const CR = Object.keys(CHANCE_JA); const r = c => { const i = CR.indexOf(c); return i < 0 ? CR.length : i; };
  for (const l of Object.values(mobsData.drops || {})) l.sort((a, b) => r(a[2]) - r(b[2]) || Number(a[1]) - Number(b[1]) || (String(a[0]) < String(b[0]) ? -1 : String(a[0]) > String(b[0]) ? 1 : 0) || (a[3] ? 1 : 0) - (b[3] ? 1 : 0));
  // 印を外すと同じ敵・同じエリアになる物は1つに（一番出やすい方を残す）
  for (const [id, l] of Object.entries(mobsData.drops || {})) { const seen = new Set(); mobsData.drops[id] = l.filter(v => { const k = mobName(v[0]) + '|' + v[1]; return seen.has(k) ? false : seen.add(k); }); }
  for (const [id, l] of Object.entries(mobsData.steal || {})) { const seen = new Set(); mobsData.steal[id] = l.filter(v => { const k = mobName(v[0]) + '|' + v[1]; return seen.has(k) ? false : seen.add(k); }); }
  // ぬすむ（[敵, エリア]）も同じ理由でエリアの番号 → 敵の名前の順に
  for (const l of Object.values(mobsData.steal || {})) l.sort((a, b) => Number(a[1]) - Number(b[1]) || (String(a[0]) < String(b[0]) ? -1 : String(a[0]) > String(b[0]) ? 1 : 0)); }
const questsData = fs.existsSync(path.join(DATA, 'quests.json')) ? fixQuests(JSON.parse(fs.readFileSync(path.join(DATA, 'quests.json'), 'utf8'))) : { quests: [] };
const rewardOf = new Map();
{
  const byEn = new Map(); for (const [id, it] of items) if (it.en && it.category !== 'Gil') { const k = it.en.toLowerCase(); if (!byEn.has(k)) byEn.set(k, id); }
  // 報酬は略さない英語名（enl）で書かれていることもある（2026-12-12 常駐・Addness 62ef583c）
  for (const [id, it] of items) if (it.enl && it.category !== 'Gil') { const k = it.enl.toLowerCase(); if (!byEn.has(k)) byEn.set(k, id); }
  // 「◯◯ (first time)」「(Scroll)」「(4)」のかっこと、「Choice of earring (Abyssal/…)」「Ethereal/…/Static Earring」のように後ろの語を共有する書き方（2026-12-27）
  const rwAlt = (x, r) => { const k = x.toLowerCase().replace(/^\d+x?\s+/, '').replace(/^choice of [^(]*\(/, '').replace(/\s*\((?!key item|avatar)[^()]*\)$/, '').replace(/\)$/, '').trim(); return byEn.get(k) || (/\w+\/.*earring/i.test(r) || /choice of earring/i.test(r) ? byEn.get(k + ' earring') : 0) || 0; };
  for (const a of questsData.quests) for (const q of a.list) for (const x of (q.reward || '').split(/\s*(?:,|\/| and )\s*/)) {
    const id = byEn.get(x.toLowerCase().replace(/^\d+x?\s+/, '')) || rwAlt(x, q.reward); if (!id) continue;
    if (!rewardOf.has(id)) rewardOf.set(id, []); rewardOf.get(id).push([a.key, a.ja, q.ja || q.en]);
  }
}
// 釣りで取れる物：品番 → {skill, where:[エリア]}（lsb.fish。acqHtml が読んでいなかった・2026-12-12 常駐・Addness 62ef583c。ワカメ・モンケオンケの入手方法が空だった）
// 元データに場所が無い魚（過去のエリアなど）は src/fishing_s.json の場所を足す。釣りの一覧・地図の「釣れる物」・品のページ・店に売ると高い物が、同じ lsb.fish を読む（2026-12-26）
{ const FS_ = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'fishing_s.json'), 'utf8')), zid = new Map([...zonesW.values()].filter(z => z.ja).reverse().map(z => [z.ja, z.id])); let n = 0;
  for (const f of (lsb.fish || [])) { const x = FS_[f.id]; if (!x || f.where.length) continue; if ((items.get(f.id) || {}).ja !== x.ja || x.zones.some(z => !zid.has(z))) { console.log('釣り場の補い：名前が合わない', f.id); continue; } f.where = x.zones.map(z => [zid.get(z), '']); f.ffoRef = x.ref; n++; } console.log('釣り場の補い', n, '/', Object.keys(FS_).length - 1); }
// 元データに抜けている釣り場とエサを足す（元データには過去のエリアが1つも無い）。src/fishing_add.json（2026-12-29）
{ const FA_ = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'fishing_add.json'), 'utf8')), zid = new Map([...zonesW.values()].filter(z => z.ja).reverse().map(z => [z.ja, z.id])); let n = 0;
  for (const f of (lsb.fish || [])) { const x = FA_[f.id]; if (!x) continue; if ((items.get(f.id) || {}).ja !== x.ja || (x.zones || []).some(z => !zid.has(z)) || (x.baits || []).some(b => !items.get(b))) { console.log('釣り場の足し物：名前が合わない', f.id); continue; }
    const have = new Set(f.where.map(([z]) => (zonesW.get(z) || {}).ja)); for (const z of x.zones || []) if (!have.has(z)) { f.where.push([zid.get(z), (x.spot || {})[z] || '']); n++; }
    if (x.size != null) f.size = x.size; f.baits = f.baits || []; for (const b of x.baits || []) if (!f.baits.some(y => y[0] === b)) f.baits.push([b, 1]); } console.log('釣り場の足し物', n); }
const fishOf = new Map();
const it0 = id => items.get(id);
const fishTwin = id => { const a = it0(id); for (const k of fishOf.keys()) { const b = it0(k); if (k !== id && b && b.ja === a.ja && b.en === a.en) return k; } return null; };
const fishRow = f => { const by = new Map(); for (const [z, a] of f.where || []) { if (!by.has(z)) by.set(z, new Set()); if (a && a !== 'Whole Zone') by.get(z).add(spotJa(a)); } const seen = new Map(); for (const z of by.keys()) { const n = zoneJaById(z) || z; if (!seen.has(n)) seen.set(n, z); else for (const a of by.get(z)) by.get(seen.get(n)).add(a); } /* 海賊の出る船は同じ名前の別エリア。1つにまとめる */ return { skill: f.skill, where: [...seen.values()], spot: by, baits: (f.baits || []).map(b => b[0]).filter(b => items.get(b)) }; };
for (const f of (lsb.fish || [])) if (!fishOf.has(f.id)) fishOf.set(f.id, fishRow(f));
// アドゥリン以後・アビセア・醴泉島などの魚は lsb.fish に無い。釣りの一覧（fishing.html）と同じく外のウィキの欄から足す（2026-12-26・Addness 62ef583c。約50品が「釣り」とだけ出て場所が消えていた）
const fishHand = []; // 元データに無い魚（src/fishing_more.json と、FFXIclopedia の釣りの欄＝※印）。地図の「釣れる物」にも出す（2026-12-27）
for (const f of wikiFish({ DATA, items, zones: zonesW, have: new Set((lsb.fish || []).map(f => f.id)) })) if (fishHand.push(f), !fishOf.has(f.id)) fishOf.set(f.id, { ...fishRow(f), skill: f.skillTxt, wiki: true });
let _sy = null; const syUse = () => { if (!_sy) { _sy = synergyUse({ items, DATA, esc, BASE, gear: i => gearLine(i) }); console.log('錬成の逆引き（材料・できる物）', _sy.size.join('・')); } return _sy; }; // 品のページの「使い道（錬成）」とレシピの中身（2026-12-25）
// 錬成（シナジー）で作れる物：品番 → いちばん低い錬成スキル（数字が無ければ ''）。synergy.html からの片道だけで、アイテムのページに出ていなかった（2026-12-11 常駐・Addness 62ef583c。調度品のマリナーベッド・ギルドのカウンターなど約50ページの入手方法が空だった）
const synOf = new Map();
{
  const f = path.join(DATA, 'synergy.json'); const sw = fs.existsSync(f) ? fixRows(JSON.parse(fs.readFileSync(f, 'utf8'))) : [];
  const idx = enIndex(items, s => String(s).toLowerCase()); // 〜 of 外しの取り違えを防ぐ（src/itemkey.mjs・12/13）
  for (const r of sw) { const id = idx.get(String(r.result || '').toLowerCase()); if (!id) continue; const m = /\d+/.exec(String(r.cap || '')); const c = m ? Number(m[0]) : ''; const o = synOf.get(id); if (o === undefined || (c !== '' && (o === '' || c < o))) synOf.set(id, c); }
  for (const r of lsb.synergy || []) if (!synOf.has(r.result)) synOf.set(r.result, '');
}
// お店で買える物（data/shops.json・src/fetch_shops.mjs ＋ LSB に無い分は外のウィキ＝src/wikiacq.mjs）：アイテム番号 → [店のNPC, エリア番号, 値段, 国の店の順位, 注記, ウィキから, ギル以外の値段]
const shopOf = new Map();
const CRAFT_RANK_JA = ['素人', '見習', '徒弟', '下級職人', '名取', '目録', '印可', '高弟', '皆伝', '師範'];
const mapZs = new Set(fs.existsSync(path.join(ROOT, 'src', 'maps.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'maps.json'), 'utf8')).map(x => x[1]) : []);
const shopsM = mergedShops(DATA, items), helmM = mergedHelm(DATA, items);
console.log('お店', shopsM.stats, 'HELM', helmM.stats);
// よろず屋モーグリ（Curio Vendor Moogle）は、品ごとに要る「星唄の煌めき【◯奏】」を書く（src/curio_need.json）。無い品は「品が増える」のまま
const CURIO_NEED = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'curio_need.json'), 'utf8'));
const curioNote = id => `よろず屋モーグリ（${CURIO_NEED[id] ? `だいじなもの「星唄の煌めき【${CURIO_NEED[id]}奏】」が要る` : 'だいじなもの「星唄の煌めき」で品が増える'}）`;
for (const s of shopsM.shops) for (const [id, p, r, w, lb] of s.items) { if (!shopOf.has(id)) shopOf.set(id, []); const row = [s.npc, s.z, p, s.nation ? r : 0, (/^Curio Vendor/.test(s.npc) ? curioNote(id) : s.note || '').replace(/（([^（）]*)）$/, '：$1') + (s.guild && r && CRAFT_RANK_JA[r] ? '・' + CRAFT_RANK_JA[r] + 'から' : ''), !!w, lb || '']; if (!shopOf.get(id).some(x => x[0] === row[0] && zoneJaById(x[1]) && zoneJaById(x[1]) === zoneJaById(row[1]) && x.slice(2).join('|') === row.slice(2).join('|'))) shopOf.get(id).push(row); } // 海賊の出る船は同じ名前の別エリア（220・227 と 221・228）。同じ店を2店と数えない（2026-12-27）
// HELM で取れる物（data/helm.json・src/fetch_helm.mjs）：アイテム番号 → [[種類, エリア番号], ...]
const HELM_JA = { HARVESTING: '収穫', EXCAVATION: '発掘', LOGGING: '伐採', MINING: '採掘', CLAMMING: '潮干狩り' };
const HELM_TOOL = { HARVESTING: [1020, '草刈鎌'], EXCAVATION: [605, 'つるはし'], LOGGING: [1021, 'まさかり'], MINING: [605, 'つるはし'], CLAMMING: [0, '潮干狩りセット（だいじなもの）'] };
const helmOf = new Map();
for (const x of helmM.helm) { const wi = new Set(x.wikiItems || []); for (const id of x.items) { if (!helmOf.has(id)) helmOf.set(id, []); helmOf.get(id).push([x.type, x.z, (x.weight || {})[id], wi.has(id)]); } }
// 栽培（植木鉢）で取れる物（data/garden.json・src/fetch_garden.mjs）：アイテム番号 → Map(種 → [与えるクリスタル, ...])
const GARDEN_EL = ['なし', '火', '氷', '風', '土', '雷', '水', '光', '闇'];
const gardenData = (() => { const f = path.join(DATA, 'garden.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { garden: [] }; })();
const gardenFeed = g => g.feed.map(e => GARDEN_EL[e] || '?').join('→');
const gardenOf = new Map(), gardenCombos = new Map();
for (const g of gardenData.garden) { gardenCombos.set(g.seed, (gardenCombos.get(g.seed) || 0) + 1); for (const id of g.items) { if (!gardenOf.has(id)) gardenOf.set(id, new Map()); const m = gardenOf.get(id); if (!m.has(g.seed)) m.set(g.seed, []); m.get(g.seed).push(gardenFeed(g)); } }
// ギルドポイント（data/guildpoints.json・src/fetch_guildpoints.mjs）：アイテム番号 → [[ギルド, 位, 1個の点数, その日の上限, 8日のうち求められる日数], ...]
const GUILD_JA = ['釣り', '木工', '鍛冶', '彫金', '裁縫', '革細工', '骨細工', '錬金術', '調理'];
const guildOf = new Map();
{ const gF = path.join(DATA, 'guildpoints.json'); if (fs.existsSync(gF)) for (const [g, id, r, p, mx, d] of JSON.parse(fs.readFileSync(gF, 'utf8')).list || []) { if (!guildOf.has(id)) guildOf.set(id, []); guildOf.get(id).push([g, r, p, mx, d]); } }
const guildPt = id => { const gs = guildOf.get(id); if (!gs) return ''; return '<h2>ギルドに納品するとギルドポイント</h2><ul class="acq">' + gs.map(([g, r, p, mx, d]) => '<li><b><a href="' + BASE + 'guild.html#g' + g + '">' + GUILD_JA[g] + 'ギルド</a></b> <span class="nl">（' + (CRAFT_RANK_JA[r] || '') + 'の時に求められる品）</span> 1個 ' + p.toLocaleString() + 'ポイント・その日の上限 ' + mx.toLocaleString() + 'ポイント <span class="nl">（求められる品は日替わり：8日のうち' + d + '日）</span></li>').join('') + '</ul><p class="note">ギルドの窓口に、自分の位（' + gs.map(([g]) => GUILD_JA[g]).join('・') + '）の時にその日求められている品を渡すと貰えます。ギルドごと・位ごとの一覧は<a href="' + BASE + 'guild.html">ギルドの納品</a>に。点数は品質の良い物（HQ）ほど上がることがあり、目安です。</p>'; };
// 外のウィキの入手方法（src/obtain.json）。アイテムのページを作る時に1回だけ用意する
let _obt = null;
const obt = () => _obt || (_obt = makeObtain({ ROOT, DATA, items, esc, BASE, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), mapZs }));
// 品のページの「使い道」で、できる装備の中身を1行で見せる（2026-12-26）。同じ名前で段の低い物がほかにある時は、どの段の話か決められないので出さない
const _lowJa = new Map(); for (const x of items.values()) if (x.ja && ['Weapon', 'Armor'].includes(x.category)) _lowJa.set(x.ja, Math.min(_lowJa.get(x.ja) ?? 999, x.item_level || x.level || 0));
const gearLine = i => { const e = items.get(i), t = ((desc.get(i) || {}).ja || '').replace(/\s*\n\s*/g, ' ').trim(); if (!e || !equipById.has(i) || !t || (e.item_level || e.level || 0) > _lowJa.get(e.ja)) return ''; return `<!--how--><div class="nl">${[slotNames(e.slots), e.item_level ? `IL${e.item_level}` : `Lv${e.level}`, jobNames(e.jobs || 0)].filter(Boolean).map(esc).join('・')}<br>${esc(t)}</div><!--/how-->`; };
let _sf = null; const sfxOf = () => _sf || (_sf = setFx({ items, desc, hasPage: i => equipById.has(i), esc, BASE, SLOT: x => slotNames(x.slots) })); let _jq = null; const jqs = () => { if (!_jq) { _jq = jobQuest({ ROOT, items, JOB_LIST, esc, BASE }); console.log('ジョブのクエスト', JSON.stringify(_jq.counts), '取得が無い', _jq.noGet.join(' ')); } return _jq; }; let _qu = null; const qsu = () => _qu || (_qu = questUse({ ROOT, items, esc, BASE })); let _bf = null; const bfa = () => _bf || (_bf = bfAcq({ ROOT, DATA, zoneJa: zoneJaById })); let _ru = null; const reu = () => _ru || (_ru = roeUse({ items, esc, BASE })); let _mg = null; const mgu = () => _mg || (_mg = mogUse({ items, esc, BASE })); let _nu = null; const nmu = () => _nu || (_nu = nmUse({ ROOT, zoneJa: zoneJaById, items, drops: mobsData.drops, zones: zonesW, mobName, hasPage: i => equipById.has(i) || !['Weapon', 'Armor', 'Gil'].includes((items.get(i) || {}).category), slotOf: e => slotNames(e.slots) })), nmUseHtml = id => nmu().use(id, { items, esc, BASE }) + keyUse(id, { DATA, items, mapZs, zoneJa: zoneJaById, esc, BASE }) + abjUse(id, { items, esc, BASE, known: i => equipById.has(i) && obt().html(i, false).includes('Alphollon') }) + syUse().use(id) + usedIn(id, { items, esc, BASE, has: q => qsu().has(id, q), gear: gearLine }) + qsu().html(id); // 印章BF・ENM・宝箱（src/bfacq.mjs）
// チョコボ掘り・エスカッションの課題（2026-12-26・Addness 62ef583c。一覧のページにだけ出ていた物）。外のウィキの「チョコボ掘り」の欄がある品は、同じ場所が二重になるので出さない
let _dg = null; const dgu = () => { if (!_dg) { _dg = digUse({ ROOT, items, esc, BASE, zn: (z, n) => mapZs.has(z) ? '<a href="' + BASE + 'maps/' + z + '.html">' + esc(n) + '</a>' : esc(n) }); console.log('チョコボ掘りの逆引き', _dg.size); } return _dg; };
const digOnly = id => dgu().has(id) && !obt().kinds(id).some(k => /チョコボ掘り/.test(k));
let _rf = null; const rfg = () => _rf || (_rf = reforge({ items, esc, BASE, JOB_LIST })); // AFの打ち直し（src/reforge.mjs・2026-12-26）
let _eu = null, _tu = null, _mu = null; let _so = null; const sou = () => { if (!_so) { _so = sortieUse({ DATA, items, esc, BASE }); console.log('ソーティの使い道', _so.size, 'プライムの強化', _so.n); } return _so; };
// エサのページの「このエサで釣れる物」と、釣り竿のページの「向く魚」（2026-12-31。釣りの一覧と魚のページにはあるのに、エサと竿の側から引けなかった）
let _bait = null; const baitHtml = id => { if (!_bait) { _bait = new Map(); const seen = new Set(); for (const [f, v] of fishOf) { const it = items.get(f); if (!it || !it.ja || it.ja === '.' || it.category === 'Gil' || f >= 65535) continue; for (const b of v.baits) { const k = b + '|' + it.ja + '|' + it.en; if (seen.has(k)) continue; seen.add(k); if (!_bait.has(b)) _bait.set(b, []); _bait.get(b).push([f, v]); } } console.log('エサから引く魚', _bait.size); }
  const l = _bait.get(id); if (!l) return ''; const n = v => (v.skill == null || v.skill === '' ? 9999 : parseInt(v.skill, 10)); l.sort((a, b) => n(a[1]) - n(b[1]) || a[0] - b[0]);
  return '<h2 id="bait">このエサで釣れる物 <span class="cnt">' + l.length + '種</span></h2><ul class="chips">' + l.map(([f, v]) => '<li><a href="' + BASE + 'item/' + f + '.html">' + esc(items.get(f).ja) + '</a>' + (v.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : '') + (v.skill == null || v.skill === '' ? '' : ' <small>' + esc(String(v.skill)) + '</small>') + '</li>').join('') + '</ul><p class="note">数字は釣りスキルの目安で、低い順に並べています。釣れる場所は、それぞれの魚のページと <a href="' + BASE + 'fishing.html">釣りの一覧</a> にあります。有志が公開しているデータが元で、参考です。' + (l.some(([, v]) => v.wiki) ? '※は外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）などから足した魚です。' : '') + '</p>'; };
const rodHtml = id => { const r = rodInfo(id); return r ? '<h2 id="rod">釣り竿の特徴</h2><ul class="acq">' + r.map(([k, v]) => '<li>' + k + '：<b>' + v + '</b></li>').join('') + '</ul><p class="note">ほかの竿との比べ方と、魚の大きさは <a href="' + BASE + 'fishing.html#rod">釣り竿の選び方</a> にあります。</p>' : ''; };
let _su = null, _ab = null; const guildHtml = id => { if (!_ab) { _ab = ambUse({ items, esc, BASE }); console.log('アンバスケードの使い道', _ab.size); } if (!_eu) { _eu = escUse({ items, esc, BASE }); console.log('エスカッションの逆引き', _eu.size); } if (!_tu) { const zid = new Map(); for (const [z, x] of zonesW) if (x.ja && mapZs.has(z) && !zid.has(x.ja)) zid.set(x.ja, z); _tu = trigUse({ ROOT, items, esc, BASE, zoneLink: n => zid.has(n) ? '<a href="' + BASE + 'maps/' + zid.get(n) + '.html">' + esc(n) + '</a>' : esc(n) }); console.log('BF・ガリスンの逆引き', _tu.size, _tu.ids.join(' ')); } if (!_mu) { _mu = miscUse({ items, desc, hasPage: i => equipById.has(i) || (!['Weapon', 'Armor'].includes((items.get(i) || {}).category) && !!(items.get(i) || {}).ja), esc, BASE }); console.log('モグガーデン・作戦書・知識の逆引き', _mu.size, JSON.stringify(_mu.cnt)); } return rodHtml(id) + baitHtml(id) + rfg().useHtml(id) + _ab.html(id) + sou().html(id) + guildPt(id) + _tu.html(id) + _mu.html(id) + (_su || (_su = subUse({ items, esc, BASE }))).html(id) + _eu.html(id); };
const acqHtml = id => {
  const shops = (shopOf.get(id) || []).slice().sort((a, b) => (!a[2]) - (!b[2]) || a[2] - b[2]);
  const drops = (mobsData.drops[id] || []).map(([m, z, c, nm, w]) => [mobName(m), z, c, nm, w]);
  const seen = new Set(); const dl = drops.filter(([m, z]) => { const k = m + '|' + (zoneJaById(z) || z); /* 海賊の出る船は同じ名前の別エリア。1件にまとめる */ if (seen.has(k)) return false; seen.add(k); return true; });
  const steal = mobsData.steal[id] || [];
  const qs = rewardOf.get(id) || [];
  let h = rfg().acq(id) + sou().acq(id);
  if (shops.length) h += '<h3>お店で買える <span class="cnt">' + shops.length + '店</span></h3>' + more20(shops.map(([n, z, p, r, note, w, lb]) =>'<li><b>' + esc(n) + '</b>' + (w ? '<sup class="nl" title="外のウィキから">※</sup>' : '') + ' <span class="zn">' + (mapZs.has(z) ? '<a href="' + BASE + 'maps/' + z + '.html">' + esc(zoneJaById(z) || ('#' + z)) + '</a>' : esc(zoneJaById(z) || ('#' + z))) + '</span> ' + (p ? p.toLocaleString() + 'ギル' : esc(lb || '値段は未確認')) + (r && r < 3 ? ' <span class="nl">（国の順位' + r + '位まで）</span>' : '') + (note ? ' <span class="nl">（' + esc(note) + '）</span>' : '') + '</li>'), 20, '店', 'acq') + (shops.some(x => x[5]) ? '<p class="note">※の店は、元データに無いため' + WIKI_SRC + 'から足した物です。値段は古い場合があります。</p>' : '');
  const ns = shopsM.noStock.get(id) || [];
  if (ns.length) h += '<h3>誰かが売った時だけ並ぶ店 <span class="cnt">' + ns.length + '店</span></h3><p class="note">この品の入荷が無い店です。誰かがこの品を店に売った後、残っている間だけ買えます。</p><ul class="acq">' + ns.map(([n, z]) => '<li><b>' + esc(n) + '</b> <span class="zn">' + (mapZs.has(z) ? '<a href="' + BASE + 'maps/' + z + '.html">' + esc(zoneJaById(z) || ('#' + z)) + '</a>' : esc(zoneJaById(z) || ('#' + z))) + '</span></li>').join('') + '</ul>';
  const hm = helmOf.get(id) || [];
  if (hm.length) h += '<h3>採集（' + (hm.every(x => x[0] === 'CLAMMING') ? '潮干狩り' : hm.some(x => x[0] === 'CLAMMING') ? 'HELM・潮干狩り' : 'HELM') + '）で取れる <span class="cnt">' + hm.length + 'か所</span></h3><ul class="acq">' + hm.map(([t, z, w, wk]) => '<li><b>' + HELM_JA[t] + '</b>' + (wk ? '<sup class="nl" title="外のウィキから">※</sup>' : '') + ' <span class="zn">' + (mapZs.has(z) ? '<a href="' + BASE + 'maps/' + z + '.html">' + esc(zoneJaById(z) || ('#' + z)) + '</a>' : esc(zoneJaById(z) || ('#' + z))) + '</span> <span class="nl">（' + (HELM_TOOL[t][0] ? '<a href="' + BASE + 'item/' + HELM_TOOL[t][0] + '.html">' + HELM_TOOL[t][1] + '</a>' : HELM_TOOL[t][1]) + 'を使う' + (w ? '・バケツの重さ' + w : '') + '）</span></li>').join('') + '</ul>' + (hm.some(x => x[3]) ? '<p class="note">※の場所は、元データに無いため' + HELM_SRC + 'から足した物です。</p>' : '');
  const gd = gardenOf.get(id);
  if (gd) h += '<h3>栽培で取れる <span class="cnt">' + gd.size + '種</span></h3><ul class="acq">' + [...gd].map(([s, fs_]) => '<li><b><a href="' + BASE + 'item/' + s + '.html">' + esc((items.get(s) || {}).ja || ('#' + s)) + '</a></b> <span class="nl">（与えるクリスタル：' + (fs_.length >= gardenCombos.get(s) ? 'どれでも' : fs_.slice(0, 6).join('／') + (fs_.length > 6 ? ' ほか' + (fs_.length - 6) + '通り' : '')) + '）</span></li>').join('') + '</ul>';
  if (synOf.has(id)) { const c = synOf.get(id); h += '<h3>錬成（シナジー）で作れる</h3><ul class="acq"><li><a href="' + BASE + 'synergy.html">錬成のレシピ一覧</a>' + (c !== '' ? ' <span class="nl">（錬成スキル ' + c + '〜）</span>' : '') + '</li></ul>' + syUse().made(id); }
  else if (syUse().hasHq(id)) h += '<h3>錬成（シナジー）のHQでできる</h3>' + syUse().hq(id);
  const fw = fishOf.get(id);
  // 釣りのデータが無い品に、同じ名前で釣れる別番号の品があれば案内する（カッパーフロッグ 5790 → 4515 など。この品が釣れないとは書かない・2026-12-27）
  const tw = !fw && it0(id) ? fishTwin(id) : null;
  if (tw) h += '<h3>同じ名前の別の品</h3><ul class="acq"><li><a href="' + BASE + 'item/' + tw + '.html">' + esc(it0(tw).ja) + (it0(tw).stack > 1 ? '（' + it0(tw).stack + '個まで重ねて持てる方）' : '（もう1つの方）') + '</a> <span class="nl">釣れる場所とエサのデータは、こちらの品のページにあります。</span></li></ul>';
  if (fw) h += '<h3>釣りで取れる' + (fw.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : '') + (fw.where.length ? ' <span class="cnt">' + fw.where.length + 'か所</span>' : '') + '</h3><ul class="acq">' + (fw.where.length ? fw.where.map(z => { const sp = [...(fw.spot.get(z) || [])]; return '<li><span class="zn">' + (mapZs.has(z) ? '<a href="' + BASE + 'maps/' + z + '.html">' + esc(zoneJaById(z) || ('#' + z)) + '</a>' : esc(zoneJaById(z) || ('#' + z))) + '</span>' + (sp.length ? ' <span class="nl">（' + sp.slice(0, 4).map(esc).join('・') + (sp.length > 4 ? ' ほか' : '') + '）</span>' : '') + '</li>'; }).join('') : '<li class="nl">釣れる場所は元データに無し</li>') + (fw.baits.length ? (bl => '<li>掛かるエサ：' + bl.slice(0, 5).join('・') + (bl.length > 5 ? ' <details class="dmore"><summary>ほか' + (bl.length - 5) + '種</summary> ' + bl.slice(5).join('・') + '</details>' : '') + '</li>')(fw.baits.map(b => '<a href="' + BASE + 'item/' + b + '.html">' + esc(items.get(b).ja) + '</a>')) : '') + '</ul><p class="note">' + (fw.skill || fw.skill === 0 ? '釣りスキルの目安 ' + fw.skill + '。' : '') + '竿の大きさと、ほかの魚は <a href="' + BASE + 'fishing.html">釣りの一覧</a>。</p>';
  if (digOnly(id)) h += dgu().html(id);
  if (qs.length) h += '<h3>クエストの報酬</h3><ul class="acq">' + qs.map(([k, aja, qja]) => '<li><a href="' + BASE + 'quest/' + k + '.html">' + esc(qja) + '</a> <span class="nl">（' + esc(aja) + 'のクエスト）</span></li>').join('') + '</ul>';
  h += orvailHtml(id, items.get(id), { zoneJa: zoneJaById, esc, BASE }) + officialHtml(id, { ROOT, esc, BASE, ja: (items.get(id) || {}).ja }) + nmu().made(id, { items, esc, BASE }) + bfa().html(id, { esc, BASE }) + mgu().html(id) + reu().html(id);
  if (dl.length) h += '<h3>ドロップ <span class="cnt">' + dl.length + '件</span></h3>' + more20(dl.map(([m, z, c, nm, w]) => '<li><b>' + esc(m) + '</b>' + (w ? '<sup class="nl" title="外のウィキから">※</sup>' : '') + (nm ? '<span class="tag nm">NM</span>' : '') + ' <span class="zn">' + esc(zoneJaById(z) || ('#' + z)) + '</span>' + (CHANCE_JA[c] ? ' <span class="ch ch-' + c + '">' + CHANCE_JA[c] + '</span>' : '') + '</li>'), 40, '件', 'acq drops');
  if (steal.length) { const sl = l => '<ul class="acq">' + l.map(([m, z]) => '<li><b>' + esc(mobName(m)) + '</b> <span class="zn">' + esc(zoneJaById(z)) + '</span></li>').join('') + '</ul>'; h += '<h3>ぬすむ <span class="cnt">' + steal.length + '件</span></h3>' + sl(steal.slice(0, 20)) + (steal.length > 20 ? '<details><summary>ほか' + (steal.length - 20) + '件</summary>' + sl(steal.slice(20)) + '</details>' : ''); } // 21件目からが断りなく消えていた（22品・2026-12-31）
  if (dl.length || steal.length) h += '<p class="note">ドロップ・ぬすむは有志が公開しているデータから。モンスター名は英語、出やすさは目安です。' + (dl.some(x => x[4]) && /※/.test(h) ? '※のNMのドロップは FFXIclopedia（CC BY-SA 3.0）から（出やすさの記載なし）。' : '') + '</p>';
  return h;
};
// 検索結果の説明文（meta description）用の、入手方法の短い要約（例「入手：お店（120ギル〜・3店）・Goblin Thugほか5種のドロップ。」）
// 店の条件を短く（2026-12-26：一覧の一言と説明文で条件が落ち、誰でも買えるように見えていた）。条件が無ければ ''
const shopCond = x => x[3] ? '国の順位' + x[3] + '位' + (x[3] > 1 ? 'まで' : 'の時だけ') : /ヴァレリアーノ一座/.test(x[4]) ? '国の順位1位の時だけ' : /支配している時だけ/.test(x[4]) ? '自国がその地方を支配している時だけ' : /会員だけ/.test(x[4]) ? '天晶堂の会員だけ' : /からくり士Lv30以上/.test(x[4]) ? 'からくり士Lv30以上' : (/・([^・]+から)$/.exec(x[4]) || [])[1] ? '合成の位が' + /・([^・]+から)$/.exec(x[4])[1] : '';
const shopShort = shops => { const free = shops.filter(x => !shopCond(x)), g = (free.some(x => x[2]) ? free : shops).map(x => x[2]).filter(Boolean), lb = g.length ? '' : ((shops.find(x => x[6]) || [])[6] || '').replace(/^値段は未確認.*/, '').replace(/（(?:品切れ|誰かが|だいじなもの).*$/, '');
  const cs = free.length ? [] : [...new Set(shops.map(shopCond))];
  return 'お店（' + (g.length ? Math.min(...g).toLocaleString() + 'ギル〜・' : lb ? String(lb).trim() + '・' : '') + shops.length + '店' + (cs.length === 1 ? '・' + cs[0] : cs.length ? '・どの店も条件あり' : '') + '）'; };
// 外のウィキの見出しに、終わった物・催しの間だけの印を付ける。その見出しの中身が全部そうの時だけ
let _obp = null; const obtPlain = () => _obp || (_obp = makeObtain({ ROOT, DATA, items, esc, BASE, hasPage: () => false, mapZs })); // 文を読むだけ用（ページの有無が決まる前から使える）
const obKinds = id => { const ks = obt().kinds(id); if (!ks.length) return ks; const secs = obtPlain().html(id, false).split('<h4>').slice(1).map(x => { const [h, b] = x.split('</h4>'); return [h.replace(/<[^>]+>/g, ''), [...String(b).matchAll(/<li>(.*?)<\/li>/gs)].map(m => m[1].replace(/<[^>]+>/g, '')).filter(t => !/^値段：/.test(t))]; });
  return ks.map(k => { if (shopsM.noStock.has(id) && !shopOf.has(id) && /お店|ギルドの店/.test(k)) return 'お店（入荷なし・誰かが売った時だけ）'; const ls = secs.filter(([h]) => h === k || h.startsWith(k + '（')).flatMap(([h, l]) => l.map(t => h.slice(k.length) + t)); if (!ls.length) return k; const all = re => ls.every(t => re.test(t));
    return all(/GM専用/) ? 'プレイヤーは手に入らない' : all(/から後は手に入らない|GM専用|\d{4}年に終了/) ? k + '（今は手に入らない）' : all(/の間だけ/) ? k + '（催しの間だけ）' : k; }); };
const acqText = (id, zone) => { // zone：一覧の一言の時だけ、落とすモンスターのエリア名も出す
  const p = [];
  { const os = officialShort(id, ROOT, (items.get(id) || {}).ja); if (os) p.push(os); }
  if (orvailShort(id, items.get(id))) p.push(orvailShort(id, items.get(id)));
  const shops = shopOf.get(id) || [];
  if (shops.length) p.push(shopShort(shops));
  const qs = rewardOf.get(id) || [];
  if (qs.length) p.push('クエスト「' + qs[0][2] + '」' + (qs.length > 1 ? 'ほか' + (qs.length - 1) + '件' : '') + 'の報酬');
  const ms = [...new Set((mobsData.drops[id] || []).map(([m]) => mobName(m)))];
  const mz = zone && ms.length ? zoneJaById(((mobsData.drops[id] || [])[0] || [])[1]) : '';
  if (ms.length && !bfa().covers(id, ms)) p.push(ms[0] + (mz ? '（' + mz + '）' : '') + (ms.length > 1 ? 'ほか' + (ms.length - 1) + '種' : '') + 'のドロップ');
  if (bfa().text(id)) p.push(bfa().text(id));
  if ((mobsData.steal[id] || []).length) p.push('ぬすむ');
  if ((helmOf.get(id) || []).length) p.push('採集');
  if (gardenOf.get(id)) p.push('栽培');
  if (mgu().has(id)) p.push('モグガーデン');
  if (reu().has(id)) p.push('エミネンス・レコードの報酬');
  if (fishOf.has(id)) p.push('釣り');
  if (digOnly(id) && (p.length || !obt().kinds(id).length)) p.push('チョコボ掘り');
  return p.length ? '入手：' + p.join('・') + '。' : '';
};
// 一覧の行に出す、入手方法の一言（2026-12-23 ボス「簡単にでも入手方法がわかるといいな。結局、用語辞典開いて調べてる」）。
// 中身は検索用の要約（acqText）と同じ。無ければ外のウィキの見出し（コンテンツ名など）を3つまで。合成で作れる物は「合成」も
const questOf = questNames(ROOT);
// 外のウィキの見出しだけでは何の事か分からない物を、中身から書く（2026-12-27）：「出てくる所」「中から出る」「アイテム」は出す品の名前、「強化」はアンバスケードの防具
let _enIx = null; const kindWord = (id, x) => {
  if (/^(出てくる所|中から出る|アイテム)$/.test(x)) {
    _enIx = _enIx || enIndex(items, s => String(s).trim().toLowerCase()); const self = (items.get(id) || {}).ja, out = [];
    for (const [h, l] of obt().secs(id) || []) if (/dispense|contained in|^\W*items?\b/i.test(h)) for (const r of l) for (const m of r.matchAll(/\[\[([^\]|#]+)|\{\{IIn\|([^}|]+)/g)) { const it = items.get(_enIx.get(String(m[1] || m[2]).replace(/ \(\d+-\d\)$/, '').trim().toLowerCase())); if (it && it.ja && it.ja !== self && !out.includes(it.ja)) out.push(it.ja); }
    return out.length ? `${out[0]}${out.length > 1 ? `ほか${out.length - 1}品` : ''}から出る` : x;
  }
  if (x === '強化' && (obt().secs(id) || []).some(([, l]) => l.some(r => /Gorpa-Masorpa|Abdhaljs/.test(r)))) return 'アンバスケード装備の強化';
  if (x === '釣り・メモ') return '釣り'; if (x === 'NPC') return '人から受け取る'; if (x === 'データ解析') return 'データにあるだけ（入手方法は未確認）';
  return x;
};
const acqShort = (id, craft) => {
  const t = acqText(id, true).replace(/^入手：|。$/g, '');
  const k = t ? [] : obKinds(id).slice(0, 3).map(x => kindWord(id, x));
  if (k.length === 1 && k[0] === 'クエスト') k[0] = QUEST_HAND[id] || questOf(obt().secs(id)) || k[0]; // 「クエスト」だけでは何のクエストか分からない（src/questname.mjs・2026-12-27）
  const p = [t, ...k, craft ? '合成' : ''].filter(Boolean);
  return p.length ? `<small class="acq1"><b>入手</b>${esc(p.join('・'))}</small>` : '';
};
const asof = JSON.parse(fs.readFileSync(path.join(DATA, 'asof.json'), 'utf8'));

// 部位（Windower の slots のビット）→ 日本語。左右は1つにまとめる
const SLOT_JA = ['メイン', 'サブ', 'レンジ', '矢弾', '頭', '胴', '両手', '両脚', '両足', '首', '腰', '耳', '耳', '指', '指', '背'];
const SLOT_GROUPS = [
  ['main', 'メイン', 1 << 0], ['sub', 'サブ', 1 << 1], ['range', 'レンジ', 1 << 2], ['ammo', '矢弾', 1 << 3],
  ['head', '頭', 1 << 4], ['body', '胴', 1 << 5], ['hands', '両手', 1 << 6], ['legs', '両脚', 1 << 7], ['feet', '両足', 1 << 8],
  ['neck', '首', 1 << 9], ['waist', '腰', 1 << 10], ['ear', '耳', (1 << 11) | (1 << 12)], ['ring', '指', (1 << 13) | (1 << 14)], ['back', '背', 1 << 15],
];
const JOB_LIST = [...jobs.values()].filter(j => j.id >= 1 && j.id <= 22);
const RACE_JA = ['', 'ヒュム♂', 'ヒュム♀', 'エル♂', 'エル♀', 'タル♂', 'タル♀', 'ミスラ', 'ガルカ'];
const ALL_RACES = 510;

const slotNames = mask => [...new Set(SLOT_JA.filter((_, i) => mask & (1 << i)))].join('・');
const jobNames = mask => {
  const js = JOB_LIST.filter(j => mask & (1 << j.id));
  return js.length >= 22 ? '全ジョブ' : js.map(j => j.jas).join('');
};
const raceNames = mask => (mask === ALL_RACES ? '' : RACE_JA.filter((_, i) => i && mask & (1 << i)).join('・'));
// 一覧の行に出す短い種族の制限（同じ名前・同じ性能で男性用と女性用が別の品になっている物を見分ける・2026-12-27）
const raceShort = mask => (mask === 298 ? '男性用' : mask === 212 ? '女性用' : raceNames(mask) ? raceNames(mask) + '用' : '');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 性能の文を分解する。最初は「ふだんの性能」、「ペット:」「召喚獣:」「オートマトン:」「飛竜:」「羅盤:」の後はペット
// （ペット以外は「召喚獣の魔攻」のように誰の性能かを付ける）、それ以外の「◯◯:」の後は条件付き（潜在能力など）
function parseStats(text) {
  // 「詠唱中断率10%ダウン」「移動速度8%アップ」は数字が名前の途中にあり読めないので、「詠唱中断率-10%」「移動速度+8%」の形に直してから読む
  text = text.replace(/(召喚魔法の)?詠唱中断率(\d+)%ダウン/g, (_, p, n) => (p || '') + '詠唱中断率-' + n + '%')
    .replace(/移動速度(\d+)%アップ/g, '移動速度+$1%')
    .replace(/時々(\d+)-(\d+)回攻撃/g, '時々$1～$2回攻撃'); // 「時々2-3回攻撃」の「-3」を数字と読まない
  const main = {}, pet = {}, cond = {};
  let state = main, petTag = '', condEnd = -1;
  const def = /^(?:\S+装備不可\s+)?防(\d+)/.exec(text); // 「両足装備不可 防1」の形もある
  if (def) main['防'] = Number(def[1]);
  const re = /(ペット|召喚獣|オートマトン|飛竜|羅盤)[:：]|([^\s:：+\-＋（）()\[\]「」]+?(?:（[^）]*）)?[:：])|([^\s\n+\-:：＋"「」（）()\[\]]+?)([+\-＋]\d+)(?:[～〜][+\-]?(\d+))?(%?)/g;
  for (const m of text.matchAll(re)) {
    if (m[1] && m.index === condEnd) { condEnd = -1; continue; } // 「ユニティランク:召喚獣:魔攻+」は条件付きのまま
    if (m[1]) { state = pet; petTag = m[1] === 'ペット' ? '' : m[1]; continue; }
    if (m[2]) { state = cond; petTag = ''; condEnd = m.index + m[0].length; continue; } // ペットの後の「アフターマス:」「ユニティランク:」なども条件付きへ
    const key = (state === pet && petTag ? petTag + 'の' : '') + m[3] + (m[6] ? '%' : '');
    const val = Number(m[4].replace('＋', '+').replace(/\d+$/, n => m[5] || n)); // 「STR+2～5」はLvで伸びる物なので、上の値を使う（ラジャスリングなど）
    if (key === '防' && state === main && '防' in main) continue; // 「防+10」とだけ書いた物は、その数を防にする
    if (!(key in state)) state[key] = val; // 同じ物が2回ある時は先の値
  }
  return { main, pet, cond };
}

// 装備だけを集める
const equip = [];
for (const [id, it] of items) {
  if (!(it.category === 'Armor' || it.category === 'Weapon') || !it.level || !it.slots) continue;
  if (!it.ja || it.ja === '.' || /^\s*$/.test(it.ja)) continue;
  const text = ((desc.get(id) || {}).ja || '').trim();
  const st = parseStats(text);
  const skill = it.category === 'Weapon' && it.skill ? (skills.get(it.skill) || {}).ja || '' : '';
  equip.push({ id, it, text, st, skill });
}

// 性能の名前の辞書（多い順）。絞り込みの選択肢は5件以上の物
const statCount = new Map();
for (const e of equip) for (const k of Object.keys(e.st.main)) statCount.set(k, (statCount.get(k) || 0) + 1);
const STATS = [...statCount].sort((a, b) => b[1] - a[1]).map(([k]) => k);
const statIdx = new Map(STATS.map((k, i) => [k, i]));
const petCount = new Map();
for (const e of equip) for (const k of Object.keys(e.st.pet)) petCount.set(k, (petCount.get(k) || 0) + 1);

// 低い方が良い性能（並べ替えの既定を小さい順にする）
const LOWER_BETTER = /^(?!.*(?:TPに変換|無効|吸収|敵対心が))(被.*ダメージ|被クリティカルヒット|.*敵対心|.*詠唱時間|.*詠唱中断率|.*使用間隔|.*維持費|.*再詠唱間隔|.*攻撃間隔|隔|オーバーロード確率|ステップ消費TP|合成素材消失率|スロウ%|アドル%|.*の消費MP|.*のMP消費量)/;

fs.rmSync(SITE, { recursive: true, force: true });
fs.mkdirSync(path.join(SITE, 'item'), { recursive: true });

// ── カテゴリー（防具＝部位、武器＝種類）。1つの装備は1つのカテゴリーに入る
const ARMOR_CATS = [
  ['head', '頭', e => e.it.category === 'Armor' && e.it.slots === 16],
  ['body', '胴', e => e.it.category === 'Armor' && e.it.slots === 32],
  ['hands', '両手', e => e.it.category === 'Armor' && e.it.slots === 64],
  ['legs', '両脚', e => e.it.category === 'Armor' && e.it.slots === 128],
  ['feet', '両足', e => e.it.category === 'Armor' && e.it.slots === 256],
  ['neck', '首', e => e.it.category === 'Armor' && e.it.slots === 512],
  ['waist', '腰', e => e.it.category === 'Armor' && e.it.slots === 1024],
  ['back', '背', e => e.it.category === 'Armor' && e.it.slots === 32768],
  ['ear', '耳', e => e.it.category === 'Armor' && (e.it.slots & 6144) && !(e.it.slots & ~6144)],
  ['ring', '指', e => e.it.category === 'Armor' && (e.it.slots & 24576) && !(e.it.slots & ~24576)],
  ['shield', '盾', e => e.it.category === 'Armor' && e.it.slots === 2],
];
const W = (key, ja, test) => [key, ja, test];
const mainW = s => e => e.it.category === 'Weapon' && (e.it.slots & 1) && e.skill === s;
const rangeW = s => e => e.it.category === 'Weapon' && e.it.slots === 4 && e.skill === s;
const WEAPON_CATS = [
  W('h2h', '格闘', mainW('格闘')), W('dagger', '短剣', mainW('短剣')), W('sword', '片手剣', mainW('片手剣')), W('gsword', '両手剣', mainW('両手剣')),
  W('axe', '片手斧', mainW('片手斧')), W('gaxe', '両手斧', mainW('両手斧')), W('scythe', '両手鎌', mainW('両手鎌')), W('polearm', '両手槍', mainW('両手槍')),
  W('katana', '片手刀', mainW('片手刀')), W('gkatana', '両手刀', mainW('両手刀')), W('club', '片手棍', mainW('片手棍')), W('staff', '両手棍', mainW('両手棍')),
  W('archery', '弓術', rangeW('弓術')), W('marksmanship', '射撃', rangeW('射撃')), W('throwing', '投てき', rangeW('投てき')),
  W('wind', '管楽器', rangeW('管楽器')), W('string', '弦楽器', rangeW('弦楽器')), W('handbell', '風水鈴', rangeW('風水鈴')), W('fishing', '釣り竿', rangeW('釣り')),
  W('ammo', '矢弾', e => e.it.slots === 8), W('grip', 'グリップ', e => e.it.category === 'Weapon' && e.it.slots === 2),
];
// 見た目の固定（ロックスタイル）の一言。武器は、今装備している物と同じ種類の時だけ変わる（FF11用語辞典 32930「ロックスタイル」・12/26）。遠隔武器・楽器・釣り竿は、変わるか確かめられる資料が無いので何も書かない
const RANGED_CATS = new Set(['archery', 'marksmanship', 'throwing', 'wind', 'string', 'handbell', 'fishing']);
const lookUse = c => !c ? '' : RANGED_CATS.has(c[0]) ? '' : WEAPON_CATS.some(w => w[0] === c[0]) ? '見た目の固定（ロックスタイル）は、今装備している物と同じ種類の武器の時だけ変わります。' : '見た目の固定（ロックスタイル）選びに。';
const ALL_CATS = [...ARMOR_CATS.map(c => [...c, 'armor']), ...WEAPON_CATS.map(c => [...c, 'weapon'])];
const catOf = new Map();
for (const e of equip) { const c = ALL_CATS.find(([, , t]) => t(e)); if (c) catOf.set(e.id, c); }
const absol = makeAbsolved({ equip, esc, BASE }); // リンバスの免罪装備の系統と輝石（2026-12-20）

// レベルの区切り（ff11db と同じく、Lv と IL の帯で並べる）
const BANDS = ['IL119', 'IL117〜118', 'IL113〜116', 'IL100〜112', 'Lv99', 'Lv91〜98', 'Lv81〜90', 'Lv76〜80', 'Lv71〜75', 'Lv61〜70', 'Lv51〜60', 'Lv41〜50', 'Lv31〜40', 'Lv21〜30', 'Lv11〜20', 'Lv1〜10'];
const bandOf = it => {
  const il = it.item_level || 0, lv = it.level;
  if (il >= 119) return 0; if (il >= 117) return 1; if (il >= 113) return 2; if (il >= 100) return 3;
  if (lv >= 99) return 4; if (lv >= 91) return 5; if (lv >= 81) return 6; if (lv >= 76) return 7; if (lv >= 71) return 8;
  return 9 + (6 - Math.floor((lv - 1) / 10)); // Lv61〜70→9 … Lv1〜10→15
};


// 一覧用のデータ（短い配列で軽くする）
// [id, 名前, Lv, IL, ジョブ, 部位, 武器の種類, D, 隔, 性能(番号:値,…), ペット性能の種類(ビット), 条件付きあり, 英名]
// ペット性能の種類：1＝ペット（種類を書かない物）・2＝召喚獣・4＝オートマトン・8＝飛竜・16＝羅盤
const PET_BIT = { 召喚獣: 2, オートマトン: 4, 飛竜: 8, 羅盤: 16 };
const petBits = pet => Object.keys(pet).reduce((a, k) => a | (PET_BIT[(/^(召喚獣|オートマトン|飛竜|羅盤)の/.exec(k) || [])[1]] || 1), 0);
const rows = equip.map(({ id, it, st, skill }) => [
  id, it.ja, it.level, it.item_level || 0, it.jobs || 0, it.slots, skill, it.damage || 0, it.delay || 0,
  Object.entries(st.main).filter(([k]) => statIdx.has(k)).map(([k, v]) => statIdx.get(k) + ':' + v).join(','),
  petBits(st.pet), Object.keys(st.cond).length ? 1 : 0, it.en + (raceShort(it.races) ? `・${raceShort(it.races)}` : ''), // 男性用・女性用などは英名の後ろに付ける（同じ名前の品を見分ける・名前の欄で「女性用」とも探せる）
  catOf.get(id) ? ALL_CATS.indexOf(catOf.get(id)) : -1,
]);
const meta = {
  asof, stats: STATS.map(k => [k, statCount.get(k), LOWER_BETTER.test(k) ? 1 : 0]),
  jobs: JOB_LIST.map(j => [j.id, j.jas, j.ja]),
  slots: SLOT_GROUPS.map(([k, ja, mask]) => [k, ja, mask]),
  skills: [...new Set(equip.map(e => e.skill).filter(Boolean))],
  cats: ALL_CATS.map(([key, ja, , kind]) => [key, ja, kind]),
};
fs.writeFileSync(path.join(SITE, 'items.json'), JSON.stringify({ meta, rows }));

const css = fs.readFileSync(path.join(ROOT, 'src', 'style.css'), 'utf8');
fs.writeFileSync(path.join(SITE, 'style.css'), css);
fs.copyFileSync(path.join(ROOT, 'src', 'app.js'), path.join(SITE, 'app.js'));
fs.copyFileSync(path.join(ROOT, 'src', 'list.js'), path.join(SITE, 'list.js'));
fs.copyFileSync(path.join(ROOT, 'src', 'food.js'), path.join(SITE, 'food.js'));
// サイトのアイコン（スピードダイヤル・ブックマーク・タブ）。元は src/icons/icon.svg・favicon.svg（PNGは Chrome で書き出し済み）
for (const f of fs.readdirSync(path.join(ROOT, 'src', 'icons'))) if (f !== 'icon.svg') fs.copyFileSync(path.join(ROOT, 'src', 'icons', f), path.join(SITE, f));

const head = (title, description, canonical) => `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">${canonical ? `<link rel="canonical" href="${canonical}">` : ''}
${canonical ? `<meta property="og:type" content="website"><meta property="og:site_name" content="FF11 ヴァナDB"><meta property="og:locale" content="ja_JP"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${ORIGIN}/icon-512.png"><meta property="og:image:width" content="512"><meta property="og:image:height" content="512"><meta name="twitter:card" content="summary">
` : ''}<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@800&text=%E3%83%B4%E3%82%A1%E3%83%8ADB&display=swap"><link rel="stylesheet" href="${BASE}style.css?v=${VER['style.css']}">
<link rel="icon" href="${BASE}favicon.ico" sizes="48x48"><link rel="icon" href="${BASE}favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${BASE}apple-touch-icon.png"><link rel="manifest" href="${BASE}site.webmanifest"><meta name="theme-color" content="#14254a">
${GA4_TAG}<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}" crossorigin="anonymous"></script><script src="${BASE}find.js?v=${VER['find.js']}" defer></script></head><body>
<header class="top"><div class="in"><a class="brand" href="${BASE}"><svg class="mk" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="13" fill="#132a55"/><rect x="2.5" y="2.5" width="59" height="59" rx="11" fill="none" stroke="#e5c46b" stroke-width="3.5"/><g transform="translate(32 32)"><polygon points="0,-25 -13,-6 0,-1" fill="#bfe8ff"/><polygon points="0,-25 13,-6 0,-1" fill="#7cc6ff"/><polygon points="-13,-6 0,-1 0,25" fill="#4d9fe8"/><polygon points="13,-6 0,-1 0,25" fill="#2a6fc4"/><polygon points="0,-25 -13,-6 0,25 13,-6" fill="none" stroke="#e9f7ff" stroke-width="2" stroke-linejoin="round"/></g></svg><span class="bn">ヴァナ<b>DB</b></span><small>FF11 データベース<i>VANA'DIEL DATABASE</i></small></a><span class="asof">データ ${esc(asof.date)} 時点（${esc(asof.note)}）</span><form class="hfind" action="${BASE}find.html" method="get" role="search"><span class="hf-ic" aria-hidden="true"></span><input name="q" type="search" placeholder="名前で探す（装備・アイテム・魔法・クエスト…）" autocomplete="off" aria-label="名前で探す"><button type="submit">探す</button></form></div>
<nav class="gnav"><a class="new" href="${BASE}#new">新装備・新アイテム</a><a href="${BASE}#job">ジョブ別</a><a href="${BASE}#weapon">武器</a><a href="${BASE}#armor">防具</a><a href="${BASE}#items">アイテム</a><a href="${BASE}#synth">合成</a><a href="${BASE}#ki">だいじなもの</a><a href="${BASE}#magic">魔法</a><a href="${BASE}#ws">スキル・成長性</a><a href="${BASE}#quest">ミッション・クエスト</a><a href="${BASE}#map">${mi('地図', 'エリア')}</a><a href="${BASE}#more">そのほか</a></nav></header>`;
const foot = `<footer class="foot"><p>装備の名前と性能の文はゲーム内の表記です。直してほしい所や、ほしい機能があれば <a href="${BASE}report.html">要望・修正・改善を送る</a></p>
<p>姉妹サイト：<a href="https://ff11ikou.blog.fc2.com/">【 FF11 】いこう！ の実験＆実用メモ帳</a>（ジョブ別の装備セットと選んだ理由）</p>
<p><a href="${BASE}about.html">このサイトについて・プライバシーポリシー・お問い合わせ</a>　<a href="${BASE}changes.html">更新履歴</a></p>
<p>役に立ったら <a href="https://ofuse.me/a16c39d3" target="_blank" rel="noopener">このサイトを応援する（OFUSE）</a></p>
<p class="cr">FINAL FANTASY XI © SQUARE ENIX CO., LTD. All Rights Reserved. このサイトは個人のファンサイトで、株式会社スクウェア・エニックスとは関係ありません。</p></footer></body></html>`;

// Rare/Ex/競売不可・NPCへの売値のバッジ（LandSandBoat の item_basic）
function rxBadges(id) { const f = lsb.flags[id] || ''; return (f.includes('R') ? '<span class="bd rx rare">Rare</span>' : '') + (f.includes('E') ? '<span class="bd rx exc">Ex</span>' : '') + (f.includes('A') ? '<span class="bd" title="Exでも、同じアカウント・同じワールドの別キャラへ宅配できる品（ゲーム内のヘルプの Alt の印）。オーグメントを付けた物は送れない品もある">別キャラへ宅配可（Alt）</span>' : '') + (f.includes('N') ? '<span class="bd">競売不可</span>' : '') + (lsb.sell[id] ? `<span class="bd">NPC売値 ${lsb.sell[id].toLocaleString()}ギル</span>` : ''); }
// 見た目が同じ装備（LandSandBoat の item_equipment：同じ部位で同じモデル番号 MId）と、ほかの部位も覆う印
const LOOK_SLOT = s => (s & 1 ? 'main' : s & 2 ? 'sub' : s & 4 ? 'range' : s & 16 ? 'head' : s & 32 ? 'body' : s & 64 ? 'hands' : s & 128 ? 'legs' : s & 256 ? 'feet' : '');
const lookKey = id => { const l = (lsb.look || {})[id]; if (!l) return ''; const s = LOOK_SLOT(l[1]); return s ? `${s}|${l[0]}` : ''; };
function lookGroups() {
  const m = new Map();
  for (const e of equip) { const k = lookKey(e.id); if (!k) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(e); }
  for (const l of m.values()) l.sort((a, b) => (a.it.level - b.it.level) || ((a.it.item_level || 0) - (b.it.item_level || 0)) || a.it.ja.localeCompare(b.it.ja, 'ja'));
  return m;
}
const COVER = [[16, '頭'], [64, '両手'], [128, '両脚'], [256, '両足']];
const coverOf = id => { const l = (lsb.look || {})[id]; if (!l || !l[2]) return []; return COVER.filter(([b]) => l[2] & b).map(([, n]) => n); };

// 見た目で探す：部位・武器の種類ごとに、同じ見た目の装備をまとめた一覧（画像は載せない）
function writeLooks() {
  fs.mkdirSync(path.join(SITE, 'looks'), { recursive: true });
  const groups = lookGroups();
  const pages = [];
  const cats = ALL_CATS.filter(c => ['head', 'body', 'hands', 'legs', 'feet'].includes(c[0]) || c[3] === 'weapon' || c[0] === 'shield');
  const perCat = cats.map(c => {
    const gs = [...groups.values()].map(l => l.filter(e => catOf.get(e.id) === c)).filter(l => l.length >= 1);
    gs.sort((a, b) => b.length - a.length || a[0].it.ja.localeCompare(b[0].it.ja, 'ja'));
    return [c, gs];
  }).filter(([, gs]) => gs.length);
  const nav = cur => `<nav class="catnav"><div><span class="lbl">シリーズ</span>${LS_PAGES.map(([k, ja]) => `<a href="${BASE}looks/series-${k}.html">${ja}</a>`).join('')}</div><div><span class="lbl">防具</span>${perCat.filter(([c]) => c[3] !== 'weapon').map(([c]) => c[0] === cur ? `<b>${esc(c[1])}</b>` : `<a href="${BASE}looks/${c[0]}.html">${esc(c[1])}</a>`).join('')}</div><div><span class="lbl">武器</span>${perCat.filter(([c]) => c[3] === 'weapon').map(([c]) => c[0] === cur ? `<b>${esc(c[1])}</b>` : `<a href="${BASE}looks/${c[0]}.html">${esc(c[1])}</a>`).join('')}</div></nav>`;
  for (const [c, gs] of perCat) {
    const multi = gs.filter(l => l.length >= 2), single = gs.filter(l => l.length === 1);
    const card = l => { const cv = coverOf(l[0].id); return `<div class="look" data-q="${esc(l.map(e => e.it.ja + ' ' + (e.it.en || '')).join(' ').toLowerCase())}"><h3>${esc(l[0].it.ja)}の見た目 <span class="cnt">${l.length}件</span>${cv.length ? ` <span class="bd cover">${esc(cv.join('・'))}も覆う</span>` : ''}</h3><p>${l.map(e => `<a href="${BASE}item/${e.id}.html">${esc(e.it.ja)}</a><small>Lv${e.it.level}${e.it.item_level ? '・IL' + e.it.item_level : ''}${raceNames(e.it.races) ? '・' + esc(raceNames(e.it.races)) : ''}</small>`).join('　')}</p></div>`; };
    const url = `${ORIGIN}/looks/${c[0]}.html`; pages.push(url);
    fs.writeFileSync(path.join(SITE, 'looks', `${c[0]}.html`), head(`${c[1]}の見た目で探す（同じ見た目の装備）｜${SITE_SHORT}`,
      `FF11の${c[1]}を、ゲームの中で同じ見た目になる物ごとにまとめた一覧。${multi.length}通りの見た目に2件以上の装備。${lookUse(c)}`, url)
      + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}looks/head.html">見た目で探す</a> › ${esc(c[1])}</p><h1>${esc(c[1])}の見た目で探す <span class="cnt">${gs.length}通り</span></h1>
<p class="lead">ゲームの中で同じ見た目になる${esc(c[1])}を、まとめて並べています（件数の多い順）。${c[3] === 'weapon' ? lookUse(c) : '見た目の固定（ロックスタイル）で、低いレベルの物や手に入れやすい物を探す時に。'}画像は載せていません。</p>
<div class="row"><input id="lq" type="search" placeholder="装備の名前で絞る（日本語・英語）"> <span id="lc" class="cnt"></span></div>
${nav(c[0])}
<h2>同じ見た目の装備が2件以上 <span class="cnt">${multi.length}通り</span></h2>
<div id="looks">${multi.map(card).join('')}</div>
${single.length ? `<h2>この見た目は1件だけ <span class="cnt">${single.length}件</span></h2><div class="looks1">${single.map(card).join('')}</div>` : ''}
<p class="note">元データ：有志が公開しているデータの、装備ごとのモデル番号。同じ部位で番号が同じ物を「同じ見た目」としています（参考）。見た目は FF11用語辞典などで確かめてください。種族専用の装備（ヒューム用・ガルカ用など）は、同じ組でもそれぞれの種族の体での見た目です。</p>
<script>(function(){var q=document.getElementById('lq'),c=document.getElementById('lc'),cards=[].slice.call(document.querySelectorAll('.look'));function N(s){return(s||'').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,function(c){return String.fromCharCode(c.charCodeAt(0)+96)}).replace(/[・'’]/g,'')}function f(){var v=N(q.value.trim()),n=0,w=v.split(/[ 　]+/);cards.forEach(function(d){var t=d.Q=d.Q||N(d.getAttribute('data-q')),ok=!v||w.every(function(x){return t.indexOf(x)>=0});d.hidden=!ok;if(ok)n++;});c.textContent=v?n+'通り':'';}q.addEventListener('input',f);setTimeout(f,0);addEventListener('load',function(){setTimeout(f,0)});})();</script>
</main>` + foot);
  }
  const total = [...groups.values()].filter(l => l.length >= 2).length;
  return { home: tile(`${BASE}looks/head.html`, '見た目で探す', total, '見', 'ex'), urls: pages, count: total };
}

// 見た目をシリーズで探す（画像なし）：防具5部位を、シリーズ（一式）ごとに部位を並べ、同じ見た目の装備をまとめる。見た目が全部同じシリーズは1枚に
// 2026-11-29 ボス「グラフィックは怪しいな。装備のシリーズ毎に仕分けと、同じ見た目の装備を纏めるようにしようか。前に言ってたDBの画像が無い版みたいな感じで」（Addness a770b654）
// シリーズ＝英語名の頭の語（'s を外す。Fighter's Mask → Fighter）が同じで、5部位のうち3部位以上ある物
const LS_SLOTS = [['head', '頭'], ['body', '胴'], ['hands', '両手'], ['legs', '両脚'], ['feet', '両足']];
const LS_PAGES = [['il', 'IL100〜119', b => b <= 3], ['lv91', 'Lv91〜99', b => b === 4 || b === 5], ['lv71', 'Lv71〜90', b => b >= 6 && b <= 8], ['lv41', 'Lv41〜70', b => b >= 9 && b <= 11], ['lv1', 'Lv1〜40', b => b >= 12]];
let LS_MEMO = null;
function lookSeries() {
  if (LS_MEMO) return LS_MEMO;
  const groups = lookGroups();
  const slotOf = e => { const k = lookKey(e.id); const s = k.split('|')[0]; return LS_SLOTS.some(([x]) => x === s) ? s : ''; };
  // 英語は略さない名前（enl＝academic's mortarboard）の頭の語。無ければ短い名前（en）。日本語の名前はゲームの中でも略した表記（ＡＧマスク）なので、名前の頭で呼ぶ
  const word = e => { const w = (((e.it.enl || e.it.en || '').split(' ')[0]) || '').replace(/['’]s$/i, '').replace(/[^A-Za-z0-9\-]/g, ''); return w ? w[0].toUpperCase() + w.slice(1) : ''; };
  const by = new Map();
  for (const e of equip) { const s = slotOf(e); const w = word(e); if (!s || w.length < 3) continue; const k = w.toLowerCase(); if (!by.has(k)) by.set(k, { w, list: [] }); by.get(k).list.push(e); }
  const base = j => j.replace(/[+＋][0-9０-９]+$/, '').replace(/[（(].*$/, '');
  // 名前：半分以上の装備に共通する、いちばん長い頭の文字（2文字以上）
  const prefix = l => { const ns = [...new Set(l.map(e => base(e.it.ja)))]; const need = Math.ceil(ns.length / 2); let best = ''; for (const n of ns) for (let L = n.length; L >= 2; L--) { if (L <= best.length) break; const p = n.slice(0, L); if (ns.filter(x => x.startsWith(p)).length >= need) { best = p; break; } } return best.replace(/[・\s]+$/, ''); };
  let ser = [...by.values()].flatMap(s => splitSeries(s, slotOf)).map(s => {
    const looks = new Set(s.list.map(e => lookKey(e.id)));
    const p = prefix(s.list);
    const top = s.list.reduce((a, e) => Math.min(a, bandOf(e.it)), 99);
    const maxLv = Math.max(...s.list.map(e => e.it.level)), maxIl = Math.max(...s.list.map(e => e.it.item_level || 0));
    return { w: s.w, id: seriesId(s), name: p.length >= 2 ? p : base(s.list[0].it.ja) + 'など', list: s.list, sig: [...looks].sort().join(','), looks, top, maxLv, maxIl };
  });
  // 見た目が全部同じシリーズ（部位と見た目の組が同じ）は1枚にまとめる
  const bySig = new Map(); for (const s of ser) { if (!bySig.has(s.sig)) bySig.set(s.sig, []); bySig.get(s.sig).push(s); }
  const cards = [...bySig.values()].map(l => { l.sort((a, b) => a.top - b.top || b.list.length - a.list.length); return { main: l[0], same: l.slice(1), top: Math.min(...l.map(s => s.top)) }; });
  const inCard = new Map(); for (const c of cards) for (const s of [c.main, ...c.same]) for (const e of s.list) inCard.set(e.id, c);
  // 部位ごとの行：そのシリーズの装備（段階違いはまとめず並べる）と、同じ見た目のほかの装備
  for (const c of cards) {
    const all = [c.main, ...c.same].flatMap(s => s.list), mine = new Set(all.map(e => e.id));
    c.rows = LS_SLOTS.map(([s, ja]) => {
      const es = all.filter(e => slotOf(e) === s).sort((a, b) => (b.it.item_level || 0) - (a.it.item_level || 0) || b.it.level - a.it.level || a.it.ja.localeCompare(b.it.ja, 'ja'));
      const lks = [...new Set(es.map(e => lookKey(e.id)))];
      const other = lks.flatMap(k => (groups.get(k) || []).filter(o => !mine.has(o.id)));
      return { s, ja, es, other };
    }).filter(r => r.es.length);
    c.page = LS_PAGES.find(([, , t]) => t(c.top)) || LS_PAGES[LS_PAGES.length - 1];
  }
  cards.sort((a, b) => a.top - b.top || b.main.maxIl - a.main.maxIl || b.main.maxLv - a.main.maxLv || a.main.name.localeCompare(b.main.name, 'ja'));
  LS_MEMO = { cards, inCard, urlOf: id => { const c = inCard.get(id); return c ? `${BASE}looks/series-${c.page[0]}.html#${c.main.id}` : ''; } };
  return LS_MEMO;
}
function writeLookSeries() {
  const { cards } = lookSeries();
  const pages = [];
  const nav = cur => `<nav class="catnav"><div><span class="lbl">シリーズ</span>${LS_PAGES.map(([k, ja]) => k === cur ? `<b>${ja}</b>` : `<a href="${BASE}looks/series-${k}.html">${ja}</a>`).join('')}</div><div><span class="lbl">部位ごと</span>${LS_SLOTS.map(([s, ja]) => `<a href="${BASE}looks/${s}.html">${ja}</a>`).join('')}</div></nav>`;
  const lk = e => `<a href="${BASE}item/${e.id}.html">${esc(e.it.ja)}</a><small>${e.it.item_level ? 'IL' + e.it.item_level : 'Lv' + e.it.level}${raceNames(e.it.races) ? '・' + esc(raceNames(e.it.races)) : ''}</small>`;
  const card = c => {
    const names = [c.main, ...c.same];
    const q = names.flatMap(s => s.list).map(e => e.it.ja + ' ' + (e.it.en || '')).join(' ').toLowerCase() + ' ' + names.map(s => s.name + ' ' + s.w).join(' ').toLowerCase();
    return `<div class="look lser" id="${c.main.id}" data-q="${esc(q)}"><h3>${esc(c.main.name)}一式 <small>${esc(c.main.w)}</small> <span class="cnt">${c.main.maxIl ? 'IL' + c.main.maxIl : 'Lv' + c.main.maxLv}</span></h3>`
      + (c.same.length ? `<p class="lsame">見た目が全部同じシリーズ：${c.same.map(s => `<b>${esc(s.name)}一式</b><small>${esc(s.w)}</small>`).join('・')}</p>` : '')
      + `<dl class="lrows">${c.rows.map(r => `<dt>${r.ja}</dt><dd>${r.es.map(lk).join('　')}${r.other.length ? `<div class="loth">同じ見た目：${r.other.slice(0, 6).map(lk).join('　')}${r.other.length > 6 ? ` <span class="cnt">ほか${r.other.length - 6}件</span>` : ''}</div>` : ''}</dd>`).join('')}</dl></div>`;
  };
  for (const [k, ja] of LS_PAGES) {
    const cs = cards.filter(c => c.page[0] === k);
    const url = `${ORIGIN}/looks/series-${k}.html`; pages.push(url);
    fs.writeFileSync(path.join(SITE, 'looks', `series-${k}.html`), head(`見た目をシリーズで探す（${ja}）｜防具の一式と同じ見た目の装備｜${SITE_SHORT}`,
      `FF11の防具（頭・胴・両手・両脚・両足）を、シリーズ（一式）ごとに部位を並べ、同じ見た目の装備をまとめた一覧（${ja}・${cs.length}シリーズ）。見た目の固定（ロックスタイル）選びに。`, url)
      + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › <a href="${BASE}looks/head.html">見た目で探す</a> › シリーズ（${ja}）</p><h1>見た目をシリーズで探す <span class="cnt">${ja}・${cs.length}シリーズ</span></h1>
<p class="lead">防具を、シリーズ（一式）ごとに頭・胴・両手・両脚・両足の順に並べ、その部位と同じ見た目になるほかの装備を下に添えています。見た目が全部同じシリーズは1つにまとめました。画像は載せていません。帯は、シリーズの中でいちばん高いレベル・ILで分けています。</p>
<div class="row"><input id="lq" type="search" placeholder="シリーズや装備の名前で絞る（日本語・英語）"> <span id="lc" class="cnt"></span></div>
${nav(k)}
<div id="looks">${cs.map(card).join('')}</div>
<p class="note">シリーズは英語名の頭の語が同じで、5部位のうち3部位以上ある物です（例：Fighter's Mask → Fighter）。見た目は、有志が公開しているデータの装備ごとのモデル番号が同じ部位で同じ物を「同じ見た目」としています（参考）。種族専用の装備は、それぞれの種族の体での見た目です。</p>
<script>(function(){var q=document.getElementById('lq'),c=document.getElementById('lc'),cards=[].slice.call(document.querySelectorAll('.look'));function N(s){return(s||'').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,function(c){return String.fromCharCode(c.charCodeAt(0)+96)}).replace(/[・'’]/g,'')}function f(){var v=N(q.value.trim()),n=0,w=v.split(/[ 　]+/);cards.forEach(function(d){var t=d.Q=d.Q||N(d.getAttribute('data-q')),ok=!v||w.every(function(x){return t.indexOf(x)>=0});d.hidden=!ok;if(ok)n++;});c.textContent=v?n+'シリーズ':'';}q.addEventListener('input',f);setTimeout(f,0);addEventListener('load',function(){setTimeout(f,0)});if(location.hash){var t=document.getElementById(location.hash.slice(1));if(t)t.classList.add('me');}})();</script>
</main>` + foot);
  }
  return { urls: pages, count: cards.length, home: tile(`${BASE}looks/series-il.html`, '見た目をシリーズで', cards.length, '式', 'ex') };
}

// 1装備1ページ（一覧の表の部品を使うので、ファイルの最後で呼ぶ）
const femTwin = new Map(); // 男女で品が分かれているだけの装備：女性用の番号→男性用の番号（種族の1行以外ほぼ同じ。検索には男性用のページだけ載せる・2026-12-28）
function writeItemPages() {
  // 合成のレシピ（有志のサーバー再現データ LandSandBoat の synth_recipes。fetch で data/synth.json）
  // ＋ LSB に無いレシピは外のウィキから（src/wikisynth.mjs・※付き）
  const synth = loadSynth(DATA, items).synth;
  // 装備が合成の素材になる物（ブロンズスピア→ギムレットスピアなど）。装備以外の品のページにだけ出ていた「使い道」を、装備のページにも出す（2026-12-31）
  const wearUses = new Map(); for (const r of synth) for (const [i] of r.ings) if (equipById.has(i) && r.result && (items.get(r.result) || {}).ja && items.get(r.result).ja !== '.') { if (!wearUses.has(i)) wearUses.set(i, new Set()); wearUses.get(i).add(r.result); }
  const muName = i => (items.get(i) || {}).ja || `#${i}`, muPage = i => equipById.has(i) || !!(items.get(i) && !['Weapon', 'Armor', 'Gil'].includes(items.get(i).category)), muHtml = matUse({ synth, iname: muName, ilink: i => (muPage(i) ? `<a href="${BASE}item/${i}.html">${esc(muName(i))}</a>` : esc(muName(i))), esc, BASE, hasPage: muPage, gear: gearLine });
  const wearUse = id => (wearUses.has(id) ? muHtml(id, [...wearUses.get(id)]) : ''); console.log('素材になる装備', wearUses.size);
  const recipesOf = new Map();
  for (const r of synth) for (const [res, q] of [[r.result, 'NQ'], ...r.hq.map((h, i) => [h, 'HQ' + (i + 1)])]) {
    if (!res) continue;
    if (!recipesOf.has(res)) recipesOf.set(res, []);
    if (!recipesOf.get(res).some(x => x.r === r)) recipesOf.get(res).push({ r, q });
  }
  const iname = id => (items.get(id) || {}).ja || `#${id}`;
  const eqLink = h => (equipById.has(h) || more.itemCatOf.has(h) ? `<a href="${BASE}item/${h}.html">${esc(iname(h))}</a>` : esc(iname(h)));
  const recipeHtml = ({ r, q }) => `<div class="recipe"><div class="rq">${q === 'NQ' ? '' : `<span class="bd il">${q}で出る</span>`}${r.wiki ? '<span class="bd" title="外のウィキから">※ウィキ</span>' : ''}${Object.entries(r.skills).map(([k, v]) => `<span class="bd">${esc(k)} ${v && v < 200 ? v : '?'}</span>`).join('')}<span class="bd">${esc(iname(r.crystal))}</span>${SX().ki(r)}</div>`
    + `<div class="ri">${r.ings.map(([id, n]) => `${equipById.has(id) ? `<a href="${BASE}item/${id}.html">${esc(iname(id))}</a>` : esc(iname(id))}${n > 1 ? ` ×${n}` : ''}`).join('　')}</div>`
    + `<div class="ro">${SX().out(r, eqLink)}</div></div>`;

  // 段階違い（＋1・＋2…）と、同じシリーズ（英語名の頭の語が同じで、部位をまたぐ一式）
  // 名前の略し方が違う強化版（ＥＭコロネット+1 など）も元の品とつなぐ（src/tiers.mjs・2026-12-27）
  const { baseOf, pairs: tierPairs } = tiersOf(), moreOf = seriesMore(equip, catOf);
  console.log('段階違い：略した名前をつないだ組', tierPairs.length, '品', new Set(tierPairs.flat()).size);
  if (process.env.TIERS_LOG) fs.writeFileSync(process.env.TIERS_LOG, JSON.stringify(tierPairs));
  const byBase = new Map();
  for (const e of equip) { const b = baseOf(e); if (!byBase.has(b)) byBase.set(b, []); byBase.get(b).push(e); }
  const seriesKey = e => { const w = (e.it.en || '').split(/[ ']/)[0]; return w.length >= 3 && catOf.get(e.id) ? `${w}|${e.it.item_level || 0}|${catOf.get(e.id)[3]}` : ''; };
  const bySeries = new Map();
  for (const e of equip) { const k = seriesKey(e); if (!k) continue; if (!bySeries.has(k)) bySeries.set(k, []); bySeries.get(k).push(e); }
  const catOrder = e => ALL_CATS.indexOf(catOf.get(e.id));

  const byLook = lookGroups();

  // 性能が近い装備（同じカテゴリー・同じ帯で、性能の向きが近い物）
  const vecOf = e => Object.entries(e.st.main).filter(([k]) => k !== '防');
  const groups = new Map();
  for (const e of equip) { const c = catOf.get(e.id); if (!c) continue; const k = c[0] + '|' + bandOf(e.it); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
  const norm = v => Math.sqrt(v.reduce((s, [, x]) => s + x * x, 0)) || 1;
  const similar = e => {
    const c = catOf.get(e.id); if (!c) return [];
    const va = vecOf(e), na = norm(va), ma = new Map(va);
    if (!va.length) return [];
    return (groups.get(c[0] + '|' + bandOf(e.it)) || []).filter(o => o.id !== e.id && baseOf(o) !== baseOf(e) && o.it.jobs & e.it.jobs) // 同じジョブが着けられない物は代わりにならない（2026-12-27）
      .map(o => { const vb = vecOf(o); let dot = 0; for (const [k, x] of vb) if (ma.has(k)) dot += ma.get(k) * x; return [o, dot / (na * norm(vb))]; })
      .filter(([, s]) => s > 0.75).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([o]) => o);
  };
  // 上で1つも出ない品（性能の種類が多い指・耳・腰など）は、性能ごとの桁をそろえて比べ直す（2026-12-27）。装備できるジョブが重なる物だけ、段階違いは1つだけ
  const scaleOf = new Map();
  const scale = k => { if (!scaleOf.has(k)) { const by = new Map(); for (const o of groups.get(k) || []) for (const [n, x] of vecOf(o)) { if (!by.has(n)) by.set(n, []); by.get(n).push(Math.abs(x)); } scaleOf.set(k, new Map([...by].map(([n, l]) => [n, l.sort((a, b) => a - b)[Math.floor((l.length - 1) * 0.9)] || 1]))); } return scaleOf.get(k); };
  const similar2 = e => {
    const c = catOf.get(e.id); if (!c) return [];
    const k = c[0] + '|' + bandOf(e.it), sc = scale(k), nv = o => vecOf(o).map(([n, x]) => [n, x / sc.get(n)]), va = nv(e);
    if (!va.length) return [];
    const ma = new Map(va), na = norm(va), seen = new Set([baseOf(e)]);
    return groups.get(k).filter(o => o.id !== e.id && o.it.jobs & e.it.jobs)
      .map(o => { const vb = nv(o); let dot = 0; for (const [n, x] of vb) if (ma.has(n)) dot += ma.get(n) * x; return [o, dot / (na * norm(vb))]; })
      .filter(([, v]) => v > 0.5).sort((a, b) => b[1] - a[1]).filter(([o]) => !seen.has(baseOf(o)) && seen.add(baseOf(o))).slice(0, 6).map(([o]) => o);
  };
  // 上の2つの候補を合わせ、性能ごとの桁をそろえた近さで並べ直す（2026-12-27）。HPなど値の大きい性能だけが似ていて中身の違う物（近さ0.4未満）は出さない。段階違いは1つだけ
  const similarAll = (e, s1) => {
    const c = catOf.get(e.id); if (!c) return [];
    const sc = scale(c[0] + '|' + bandOf(e.it)), nv = o => vecOf(o).map(([n, x]) => [n, x / sc.get(n)]), va = nv(e), ma = new Map(va), na = norm(va), seen = new Set([baseOf(e)]);
    return [...new Set([...s1, ...similar2(e)])]
      .map(o => { const vb = nv(o); let dot = 0; for (const [n, x] of vb) if (ma.has(n)) dot += ma.get(n) * x; return [o, dot / (na * norm(vb))]; })
      .filter(([, v]) => v >= 0.4).sort((a, b) => b[1] - a[1]).filter(([o]) => !seen.has(baseOf(o)) && seen.add(baseOf(o))).slice(0, 6).map(([o]) => o);
  };
  const ffo = ja => `https://wiki.ffo.jp/search.cgi?CCC=%E6%84%9B&amp;Command=Search&amp;qf=${encodeURIComponent(ja)}&amp;order=match&amp;ffotype=title&amp;type=title`;

  // 同じ名前の装備（レリック等の段階違い）は、題名に Lv/IL（それでも重なればD値→品番）を足して区別する
  const lvTag = it => it.item_level ? `IL${it.item_level}` : `Lv${it.level}`;
  const titleTag = new Map();
  {
    const byJa = new Map();
    for (const e of equip) { if (!byJa.has(e.it.ja)) byJa.set(e.it.ja, []); byJa.get(e.it.ja).push(e); }
    for (const list of byJa.values()) {
      if (list.length < 2) continue;
      const cnt = (f) => { const m = new Map(); for (const o of list) m.set(f(o), (m.get(f(o)) || 0) + 1); return m; };
      const c1 = cnt(o => lvTag(o.it));
      const c2 = cnt(o => lvTag(o.it) + '|' + (o.it.damage || ''));
      const pair = o => list.filter(x => lvTag(x.it) === lvTag(o.it));
      for (const o of list) {
        let t = lvTag(o.it);
        const tw = pair(o), male = tw.length === 2 && tw.find(x => x.it.races === 298), female = tw.length === 2 && tw.find(x => x.it.races === 212);
        if (male && female) { titleTag.set(o.id, o === female ? `${t}・女性用` : t); if (o === female) femTwin.set(o.id, male.id); continue; }
        if (c1.get(t) > 1) t += o.it.damage && c2.get(t + '|' + o.it.damage) === 1 ? `・D${o.it.damage}` : `・No.${o.id}`;
        const glow = x => x.text.includes('アフターグロウ');
        const sd = tw.filter(x => x.it.damage === o.it.damage);
        if (/・No\./.test(t) && sd.length === 2 && glow(sd[0]) !== glow(sd[1])) t = lvTag(o.it) + (tw.length > 2 && o.it.damage ? `・D${o.it.damage}` : '') + (glow(o) ? '・アフターグロウ' : ''); // 最終段階の武器の、アフターグロウ付きと無しの2品（番号では見分けられない・2026-12-28）
        titleTag.set(o.id, t);
      }
    }
  }

  for (const e of equip) {
    const { id, it, text, st, skill } = e;
    const slot = slotNames(it.slots); const sfx = sfxOf();
    const cat = catOf.get(id);
    const kind = cat ? cat[1] : (skill || slot);
    const lines = text.split('\n').map(esc).join('<br>');
    const fmtStat = (k, v) => `<li>${esc(k.replace(/%$/, ''))} <b>${v > 0 && k !== '防' ? '+' : ''}${v}${/%$/.test(k) ? '%' : ''}</b></li>`;
    const statRows = Object.entries(st.main).map(([k, v]) => fmtStat(k, v)).join('');
    const uses = blogUses.get(it.ja) || [];
    const variants = (byBase.get(baseOf(e)) || []).filter(o => catOf.get(o.id) === cat).sort((a, b) => tierOf(a.it) - tierOf(b.it) || a.it.ja.length - b.it.ja.length || a.it.ja.localeCompare(b.it.ja, 'ja'));
    const ser0 = bySeries.get(seriesKey(e)) || [], ser1 = moreOf(e).filter(o => !ser0.includes(o)), ser2 = [...ser0, ...ser1];
    const series = (ser1.length && ser2.length > 16 ? moreOf(e) : ser2).filter(o => baseOf(o) !== baseOf(e) || o.id === id);
    const seriesOk = series.length >= 2 && series.length <= 16 && new Set(series.map(o => catOf.get(o.id))).size >= 2;
    const sim1 = similar(e), sim = similarAll(e, sim1);
    const sameLook = (byLook.get(lookKey(id)) || []).slice().sort((a, b) => (a.it.level - b.it.level) || ((a.it.item_level || 0) - (b.it.item_level || 0)) || a.it.ja.localeCompare(b.it.ja, 'ja'));
    const cover = coverOf(id);
    const recs = recipesOf.get(id) || [];
    const sameLinks = cat ? Object.keys(st.main).filter(k => statIdx.has(k) && k !== '防' && statCount.get(k) >= 30).slice(0, 8)
      .map(k => { const u = statUrl(k, st.main[k]); return `<a href="${BASE}${u ? `${u}#${cat[3] === 'weapon' ? 'weapon' : cat[0]}` : `search.html?cat=${cat[0]}&amp;stat=${encodeURIComponent(k)}`}">${esc(k.replace(/%$/, ''))}</a>`; }).join('') : '';
    const mark = o => (o.id === id ? ' me' : '');
    const tbl = list => `<div class="tbl">${tableHead}${list.map(o => rowHtml(o).replace('<div class="r"', `<div class="r${mark(o)}"`)).join('')}</div>`;
    const descText = `${it.ja}（${kind}・Lv${it.level}${it.item_level ? '・IL' + it.item_level : ''}${titleTag.has(id) ? `・No.${id}` : ''}）の性能・装備できるジョブ・${recs.length ? '合成レシピ・' : ''}${variants.length > 1 ? '段階違い・' : ''}${sameLook.length > 1 ? '見た目が同じ装備・' : ''}性能が近い装備。` + text.replace(/\n/g, ' ').slice(0, 70);
    // 入手方法の要約（お店・クエスト・ドロップ等）を末尾に足し、160字で切る
    const acqT = acqText(id) || (obt().kinds(id).length ? '入手：' + obKinds(id).slice(0, 3).join('・') + '。' : '');
    const descTextC = [...(descText + (acqT ? ' ' + acqT : ''))].slice(0, 160).join('');
    const html = head(`${it.ja}${titleTag.has(id) ? `（${titleTag.get(id)}）` : ''}｜${kind}の性能${acqT || recs.length || absol.html(id) || synOf.has(id) || SX().toHtml(id) ? 'と入手方法' : ''}｜${SITE_SHORT}`, descTextC, `${ORIGIN}/item/${id}.html`)
      + `<main class="item"><p class="crumb"><a href="${BASE}">トップ</a> › ${cat ? `<a href="${BASE}list/${cat[0]}.html">${esc(cat[1])}の一覧</a>` : esc(slot)} › ${esc(it.ja)}</p>
<section class="ihead"><div class="nm"><h1>${esc(it.ja)}</h1><small>${esc(it.en)}</small></div>
<div class="badges">${cat ? `<a class="bd cat" href="${BASE}list/${cat[0]}.html">${esc(cat[1])}</a>` : ''}<span class="bd">Lv${it.level}</span>${it.item_level ? `<span class="bd il">IL${it.item_level}</span>` : ''}${it.superior_level ? `<span class="bd">Su${it.superior_level}</span>` : ''}${it.damage ? `<span class="bd">D${it.damage}／隔${it.delay}</span>` : ''}${raceNames(it.races) ? `<span class="bd">${esc(raceNames(it.races))}</span>` : ''}${cover.length ? `<span class="bd cover" title="着ている間、${esc(cover.join('・'))}の枠には装備できません">${esc(cover.join('・'))}も覆う</span>` : ''}${rxBadges(id)}</div>
<div class="jobsrow"><span class="lbl">装備できるジョブ</span>${jobCells(it.jobs || 0)}</div></section>
<div class="ingame">${wsLink(lines) || '（性能の文なし）'}</div>${useHtml(it, BASE)}${howHtml(id, text)}${krankHtml(id)}
${uses.length ? `<section class="box blogsets"><h2>この装備を使っているセット（姉妹ブログ）</h2><p class="note">実際に組んでいるセットです。場面ごとの組み合わせと選んだ理由は、各記事にあります。</p><ul class="uses">${uses.map(u => `<li><a href="${u.url}">${esc(u.job)}：${esc(u.set)}</a> <span class="k">（${esc(u.parts.join('・'))}）</span></li>`).join('')}</ul></section>` : ''}
<div class="extl"><a href="${ffo(it.ja)}" rel="noopener" target="_blank">FF11用語辞典で見る（入手方法・オーグメント）</a>${bgLink(id, it.en)}<a href="https://jp.ffxiah.com/item/${id}" rel="noopener" target="_blank">FFXIAH（競売の相場）</a></div>
${statRows ? `<h2>性能の内訳</h2><ul class="stats">${statRows}</ul>` : ''}
${Object.keys(st.pet).length ? `<h2>ペットの性能</h2><ul class="stats">${Object.entries(st.pet).map(([k, v]) => fmtStat(k, v)).join('')}</ul>` : ''}
${amHtml(id, it, text, (remaOf.get(id) || [])[0])}${sfx.html(id)}${vagueHtml(id, esc, BASE)}${jugPetHtml(id)}
${latentHtml(id)}
${Object.keys(st.cond).length ? `<p class="note">※潜在能力などの条件付きの性能は、内訳と絞り込みに含めていません（上のゲーム内の文を見てください）。</p>` : ''}
${variants.length > 1 ? `<h2>段階違い（＋1・＋2…）</h2>${tbl(variants)}` : ''}
${seriesOk ? `<h2>同じシリーズ</h2>${lookSeries().urlOf(id) ? `<p class="note"><a href="${lookSeries().urlOf(id)}">このシリーズの見た目（部位ごとの同じ見た目の装備）</a></p>` : ''}${tbl(series.sort((a, b) => catOrder(a) - catOrder(b) || a.it.ja.localeCompare(b.it.ja, 'ja')))}` : ''}
${sameLook.length > 1 ? `<h2>見た目が同じ装備（${sameLook.length}件）</h2><p class="note">ゲームの中で同じ見た目になる装備です（同じ部位でモデル番号が同じ物）。${lookUse(cat)}${cat ? ` <a href="${BASE}looks/${cat[0]}.html">${esc(cat[1])}の見た目で探す</a>` : ''}${lookSeries().urlOf(id) ? ` ／ <a href="${lookSeries().urlOf(id)}">シリーズで見る</a>` : ''}</p>${tbl(sameLook.slice(0, 40))}${sameLook.length > 40 ? `<p class="note">ほか${sameLook.length - 40}件。</p>` : ''}` : ''}
${au.pageHtml.get(id) || ''}
${nmUseHtml(id)}<h2>入手方法</h2>${absol.html(id)}${acqHtml(id)}${obt().html(id, !!acqHtml(id) || recs.length > 0)}${recs.length ? '<h3>合成</h3>' : ''}${recs.length ? `<p class="note">合成で作れます（数値は参考）。${recs.slice(0, 4).some(x => x.r.wiki) ? '「※ウィキ」のレシピは、元データに無いため外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）から足した物です。' : ''}</p>${recs.slice(0, 4).map(recipeHtml).join('')}` : ''}${SX().toHtml(id)}
${wearUse(id)}${SX().fromHtml(id)}${guildHtml(id)}
${/* 入手方法がこのページにある時は、辞典を見てくださいの文を出さない（上に辞典へのリンクがある・12/26） */ cutNote(acqHtml(id) || recs.length || absol.html(id) || obt().html(id, false), `<p class="note">${recs.length ? 'ほかの入手方法' : 'ドロップ・報酬・お店などの入手方法'}${/id="aug-cape"/.test(au.pageHtml.get(id) || '') ? '' : au.pageHtml.has(id) ? (/id="aug-nolan0"/.test(au.pageHtml.get(id)) ? 'と、オーグメントの中身' : /id="aug-(odyssey|nolan)"/.test(au.pageHtml.get(id)) ? 'と、オーグメントの途中のランクの値' : 'と、ほかのオーグメント（オデシーなど）') : 'と、オーグメント（追加の性能）の中身'}は、<a href="${ffo(it.ja)}" rel="noopener" target="_blank">FF11用語辞典の「${esc(it.ja)}」</a>を見てください。</p>`)}
${sim.length ? `${sim1.length ? '' : '<!--sim2-->'}<h2>性能が近い装備（同じ${esc(kind)}・同じ帯）</h2>${sim1.length ? '' : '<p class="note">とても近い装備は無いので、同じ性能を持つ装備を近い順に並べています。</p>'}${tbl(sim)}${sim1.length ? '' : '<!--/sim2-->'}` : ''}
${jsOf.has(id) ? `<p class="same"><a href="${BASE}jobsets.html#${jsOf.get(id)[0]}">${jsOf.get(id)[1]}の一覧（ジョブごと）</a></p>` : ''}${odyOf.has(id) ? `<p class="same"><a href="${BASE}odyssey.html">オデシー（シェオル ジェール）の装備の一覧</a></p>` : ''}${magianUp(id, it)}${remaOf.has(id) ? `<p class="same"><a href="${BASE}rema.html#${remaOf.get(id)[0]}">${remaOf.get(id)[1]}ウェポンの一覧（${remaOf.get(id)[0] === 'aeonic' ? '渡す証と欠片' : '強化の段階ごと'}）</a></p>` : ''}${raiseHtml(it.ja, BASE, id)}${ihenHtml(it.ja, BASE)}
${sameLinks ? `<h2>同じ${cat && cat[3] === 'weapon' ? '種類' : '部位'}（${esc(kind)}）を性能の大きい順で見る</h2><p class="same">${sameLinks}</p>` : ''}
</main>` + foot;
    fs.writeFileSync(path.join(SITE, 'item', `${id}.html`), html);
  }
}

// よく使う絞り込み（トップのリンク）→ 性能で探す（search.html）
const qs = o => Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&amp;');
const jobId = ens => JOB_LIST.find(j => j.ens === ens).id;
// トップの節を id で1つ取り出す（more.home には アイテム・魔法・WS・だいじなもの が入っている）
const homeSec = (html, id) => { const m = html.match(new RegExp(`<section class="box" id="${id}">[\\s\\S]*?</section>`)); return m ? m[0] : ''; };
const QUICK = [
  ['忍者・頭のヘイスト', qs({ job: jobId('NIN'), cat: 'head', stat: 'ヘイスト%' })],
  ['忍者・ヘイストと命中とストアTPが全部付く', qs({ job: jobId('NIN'), stat: 'ヘイスト%', with: '命中,ストアTP' })],
  ['赤魔・胴のファストキャスト', qs({ job: jobId('RDM'), cat: 'body', stat: 'ファストキャスト%' })],
  ['黒魔・MBダメージ', qs({ job: jobId('BLM'), stat: 'マジックバーストダメージ' })],
  ['全ジョブ装備・被ダメージ', qs({ stat: '被ダメージ%', all: 1 })],
  ['戦士・WSダメージ', qs({ job: jobId('WAR'), stat: 'ウェポンスキルのダメージ%' })],
  ['白魔・ケアル回復量', qs({ job: jobId('WHM'), stat: 'ケアル回復量%' })],
  ['ストアTP', qs({ stat: 'ストアTP' })],
  ['移動速度', qs({ stat: '移動速度%' })],
];

// 装備できるジョブ：22ジョブを1行に（ff11db の形）。全ジョブは「全ジョブ」
const jobCells = mask => {
  const n = JOB_LIST.filter(j => mask & (1 << j.id)).length;
  if (n >= 22) return '<span class="jb all">全ジョブ</span>';
  return `<span class="jb">${JOB_LIST.map(j => (mask & (1 << j.id) ? `<b title="${esc(j.ja)}">${esc(j.jas)}</b>` : `<i>${esc(j.jas)}</i>`)).join('')}</span>`;
};
const fxText = text => esc(text.replace(/\n+/g, '　'));
const rowHtml = e => {
  const it = e.it;
  const df = it.category === 'Weapon' && it.damage ? `D${it.damage}<br>隔${it.delay}` : (e.st.main['防'] != null ? `防${e.st.main['防']}` : '');
  return `<div class="r" data-id="${e.id}" data-j="${it.jobs || 0}"><div class="c-n"><a href="${BASE}item/${e.id}.html">${esc(it.ja)}</a>${rxTags(e.id)}<small>${esc(it.en)}${raceShort(it.races) ? `・${esc(raceShort(it.races))}` : ''}</small></div>`
    + `<div class="c-lv">${it.level}</div><div class="c-il">${it.item_level || ''}</div><div class="c-df">${df}</div>`
    + `<div class="c-jb">${jobCells(it.jobs || 0)}</div><div class="c-fx">${fxText(e.text) || '<span class="nl">（性能の文なし）</span>'}</div></div>`;
};
// 一覧のページ用：性能の文の下に、入手方法の一言を足した行（装備のページの「性能が近い装備」の表には足さない）
let _craft = null; // 合成で作れる品（NQ・HQ）
let _tiers = null; const tiersOf = () => _tiers || (_tiers = tierGroups(equip, loadSynth(DATA, items).synth)); // 段階違いの組（src/tiers.mjs）
const craftSet = () => _craft || (_craft = new Set(loadSynth(DATA, items).synth.flatMap(r => [r.result, ...r.hq]).filter(Boolean)), [...attachTwin(items)].forEach(([a, g]) => _craft.has(g) && _craft.add(a)), _craft);
const rowHtmlAcq = e => rowHtml(e).replace(/<\/div><\/div>$/, acqShort(e.id, craftSet().has(e.id)) + '</div></div>');
const tableHead = '<div class="r h"><div class="c-n">名前</div><div class="c-lv">Lv</div><div class="c-il">IL</div><div class="c-df">防／D</div><div class="c-jb">装備できるジョブ</div><div class="c-fx">性能（ゲーム内の表記）</div></div>';
const jobChips = `<div class="jfilter"><span class="lbl">ジョブで絞る：</span><button type="button" data-job="" class="on">すべて</button>${JOB_LIST.map(j => `<button type="button" data-job="${j.id}" title="${esc(j.ja)}">${esc(j.jas)}</button>`).join('')}</div>`;

// ── 一覧ページ（部位・武器の種類ごと）
fs.mkdirSync(path.join(SITE, 'list'), { recursive: true });
const RANK_SKILL = { h2h: 'hand_to_hand', dagger: 'dagger', sword: 'sword', gsword: 'great_sword', axe: 'axe', gaxe: 'great_axe', scythe: 'scythe', polearm: 'polearm', katana: 'katana', gkatana: 'great_katana', club: 'club', staff: 'staff', archery: 'archery', marksmanship: 'marksmanship', throwing: 'throwing', wind: 'wind_instrument', string: 'string_instrument', handbell: 'handbell' };
const wsAll = [...readLua(path.join(DATA, 'weapon_skills.lua')).values()].filter(w => w.ja && w.ja !== '.');
const listPages = [];
const catCount = new Map();
for (const [key, ja, , kind] of ALL_CATS) {
  const list = equip.filter(e => catOf.get(e.id) && catOf.get(e.id)[0] === key)
    .sort((a, b) => bandOf(a.it) - bandOf(b.it) || (b.it.item_level || 0) - (a.it.item_level || 0) || b.it.level - a.it.level || b.id - a.id);
  catCount.set(key, list.length);
  if (!list.length) continue;
  const groups = BANDS.map((label, i) => [label, list.filter(e => bandOf(e.it) === i)]).filter(([, l]) => l.length);
  const kindJa = kind === 'armor' ? '防具' : '武器';
  const url = `${ORIGIN}/list/${key}.html`;
  listPages.push(url);
  const searchLink = `${BASE}search.html?${qs({ cat: key })}`;
  const skillId = kind !== 'armor' && RANK_SKILL[key] ? (list.find(e => e.skill === ja) || { it: {} }).it.skill : 0;
  const lt = listTop({ baseOf: tiersOf().baseOf, key, ja, kind, list, JOB_LIST, esc, BASE, qs, LOWER_BETTER, ranks: RANK_SKILL[key] && lsb.ranks ? lsb.ranks[RANK_SKILL[key]] : null, skillId, wsList: skillId ? wsAll.filter(w => w.skill === skillId) : [], hasStat: k => statIdx.has(k) });
  fs.writeFileSync(path.join(SITE, 'list', `${key}.html`), head(`${ja}の${kindJa}一覧（${list.length.toLocaleString()}件）｜${SITE_SHORT}`,
    `FF11の${ja}の${kindJa}${list.length.toLocaleString()}件を、IL119からLv1まで帯ごとに一覧。装備できるジョブと性能を1行で見比べられ、ジョブで絞り込めます（${asof.note}）。`, url)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › ${kindJa} › ${esc(ja)}</p>
<h1>${esc(ja)}の${kindJa}一覧 <span class="cnt">${list.length.toLocaleString()}件</span></h1>
<p class="lead">IL・Lvの高い順に、帯ごとに並べています。ジョブを押すと、そのジョブが装備できる物だけになります。性能の数値で並べ替えたい時・2つ以上を横に並べて比べたい時は <a href="${searchLink}">性能で探す</a>。</p>
<p class="note">表の見方：ジョブの欄は22ジョブを1行で、濃い字が装備できるジョブです（全部なら「全ジョブ」）。性能はゲーム内の説明文のままで、オーグメントは入りません。名前を押すと、性能の内訳・入手方法・同じ部位の近い装備、姉妹ブログのセットで使っていればそのセットと記事が出ます。</p>
${catNav(key)}
<nav class="catnav"><div><span class="lbl">このページ</span>${lt.nav}</div></nav>
${lt.top || lt.sk ? `<details class="ltw" open><summary>${esc(ja)}のまとめ（押すと開け閉めできます）</summary>${lt.top}
${lt.sk}</details><script>if(/[?&]job=/.test(location.search))document.querySelector('.ltw').open=false</script>` : ''}
<h2 id="all">全部の一覧</h2>
${jobChips}
<nav class="bands">${groups.map(([label, l]) => `<a href="#${encodeURIComponent(label)}" data-band="${esc(label)}">${esc(label)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="tbl" data-ck="eq">${tableHead}${groups.map(([label, l]) => `<div class="band" id="${esc(label)}" data-band="${esc(label)}">${esc(label)} <span>${l.length}件</span></div>${l.map(rowHtmlAcq).join('')}`).join('')}</div>
<p class="none" hidden>このジョブが装備できる物はありません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);
}
function catNav(current) {
  const a = ([key, ja]) => key === current ? `<b>${esc(ja)}</b>` : `<a href="${BASE}list/${key}.html">${esc(ja)}</a>`;
  return `<nav class="catnav"><div><span class="lbl">防具</span>${ARMOR_CATS.map(a).join('')}</div><div><span class="lbl">武器</span>${WEAPON_CATS.map(a).join('')}</div></nav>`;
}

// ── 最新：バージョンアップごとに「新装備」と「新アイテム（装備以外）」を分けて出す
const updates = [];
for (const u of (fs.existsSync(path.join(DATA, 'updates.json')) ? JSON.parse(fs.readFileSync(path.join(DATA, 'updates.json'), 'utf8')) : [])) {
  const same = updates.find(x => x.label === u.label);
  if (same) same.ids.push(...u.ids); else updates.push({ label: u.label, ids: [...u.ids] });
}
const equipById = new Map(equip.map(e => [e.id, e]));
const updateBlock = (u, full) => {
  const eqs = u.ids.map(id => equipById.get(id)).filter(Boolean);
  const others = u.ids.filter(id => !equipById.has(id)).filter(id => { const it = items.get(id); return it && it.ja && it.ja !== '.'; });
  return `<section class="vu-block"><h3>${esc(u.label)} のバージョンアップ</h3>
<h4>新装備 <span>${eqs.length}件</span></h4>${eqs.length ? `<div class="tbl" data-ck="eq">${tableHead}${eqs.map(rowHtmlAcq).join('')}</div>` : '<p class="nl">新しい装備はありません。</p>'}
<h4>新アイテム（装備以外） <span>${others.length}件</span></h4>${others.length ? `<ul class="newitems">${others.slice(0, full ? 999 : 12).map(id => `<li><a href="${BASE}item/${id}.html">${esc(items.get(id).ja)}</a></li>`).join('')}${!full && others.length > 12 ? `<li class="more"><a href="${BASE}new.html">ほか${others.length - 12}件</a></li>` : ''}</ul>` : '<p class="nl">新しいアイテムはありません。</p>'}</section>`;
};
fs.writeFileSync(path.join(SITE, 'new.html'), head(`FF11の新装備・新アイテム（バージョンアップごと）｜${SITE_SHORT}`,
  `FF11のバージョンアップごとに増えた装備とアイテムの一覧（${updates.map(u => u.label).slice(0, 3).join('・')}など）。毎日自動で更新しています。`, `${ORIGIN}/new.html`)
  + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 新装備・新アイテム</p><h1>新装備・新アイテム</h1>
<p class="lead">バージョンアップごとに、ゲームのデータに増えた物を「装備」と「アイテム（装備以外）」に分けて並べています。データは毎日自動で取り込んでいます（${esc(asof.note)}）。</p>
${updates.map(u => updateBlock(u, true)).join('')}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);

// ── ジョブ別のページ：部位ごとの一覧（そのジョブで絞った一覧へ）と、部位×性能の件数
const ROLE = {
  melee: ['ヘイスト%', '命中', 'ダブルアタック%', 'ストアTP', 'ウェポンスキルのダメージ%', 'クリティカルヒット%', '被ダメージ%'],
  mage: ['ファストキャスト%', '魔攻', '魔命', 'マジックバーストダメージ', 'ケアル回復量%', 'リフレシュ', '被ダメージ%'],
  tank: ['被ダメージ%', '敵対心', 'HP', '魔回避', 'ヘイスト%', 'ファストキャスト%', '物理ダメージ上限%'],
};
const JOB_ROLE = { WHM: 'mage', BLM: 'mage', RDM: 'mage', SMN: 'mage', SCH: 'mage', GEO: 'mage', BRD: 'mage', PLD: 'tank', RUN: 'tank' };
const BLOG_JOB = { MNK: 89, RDM: 73, THF: 124, BST: 168, BRD: 154, NIN: 113, DRG: 60, SMN: 68, BLU: 169, COR: 54, PUP: 131, SCH: 67, GEO: 104, RUN: 71 };
fs.mkdirSync(path.join(SITE, 'job'), { recursive: true });
// ジョブ別ページの「アビリティ・魔法・WS・特性・メリポ・ジョブポイント」
const jobParts = (j, more, ex) => {
  const b = (more.byJob && more.byJob.get(j.id)) || {};
  const ml = (ex.meritByJob && ex.meritByJob.get(j.id)) || [];
  const jp = (ex.jpByJob && ex.jpByJob.get(j.id)) || [];
  const mRows = g => ml.filter(([x]) => x === g).sort((a, b2) => a[1].id - b2[1].id).map(([, m]) => `<div class="r"><div class="c-n"><b>${esc(m.ja)}</b><small>${esc(m.en)}</small></div><div class="c-fx">${esc(joinWrap(m.jadesc)).replace(/\n/g, '<br>')}${m.en === 'Blade Bash' ? '<br><small>（説明文は「両手刀」ですが、両手武器なら種類を問わず使えます）</small>' : ''}</div></div>`).join('');
  const mHtml = ml.length ? [1, 2].map(g => { const r = mRows(g); return r ? `<h4>${g}群</h4><div class="tbl simple2">${r}</div>` : ''; }).join('') : '';
  const jpHtml = jp.length ? `<div class="tbl simple2">${[...jp].sort((a, b2) => a.id - b2.id).map(p => `<div class="r"><div class="c-n"><b>${esc(p.ja)}</b><small>${esc(p.en)}</small></div><div class="c-fx">${esc(joinWrap(p.jadesc)).replace(/\n/g, '<br>')}</div></div>`).join('')}</div>` : '';
  return [
    ['jb-ab', 'アビリティ', b.ab, '覚えるレベルの順。印の意味は <a href="' + BASE + 'ability/index.html">アビリティの一覧</a> と同じです。'],
    ['jb-sp', '魔法', b.sp, '覚えるレベルの順（JPの数字はジョブポイントで覚える物）。名前を押すと魔法のページへ。'],
    ['jb-ws', 'ウェポンスキル', b.ws, '武器ごとに、覚えるスキル値の順。'],
    ['jb-tr', 'ジョブ特性', b.tr, '覚えるレベルの順（同じ特性はランクが上がる所ごと）。'],
    ['jb-mr', 'メリットポイント', { n: ml.length, html: mHtml }, ''],
    ['jb-jp', 'ジョブポイント', { n: jp.length, html: jpHtml }, ''],
    ['jb-gf', 'ジョブポイントのギフト', giftSection(j.id), 'そのジョブで使ったジョブポイントの合計が数字に届くと貰える効果です（ジョブポイントを割り振ると「使った」に数えられます）。'],
  ].filter(([, , x]) => x && x.n);
};
const jobNav = (j, more, ex) => `<nav class="catnav"><div><span class="lbl">見る</span><a href="#jb-eq">装備</a><a href="#jb-top">部位ごとの上位</a>${jobHowTitle(j.ens, lsb) ? `<a href="#jb-how">${jobHowTitle(j.ens, lsb)}</a>` : ''}${jobParts(j, more, ex).map(([id, ja, x]) => `<a href="#${id}">${ja}<span class="cnt">${x.n}</span></a>`).join('')}</div></nav>`;
const jobMore = (j, more, ex) => jobParts(j, more, ex).map(([id, ja, x, note]) => `<h2 id="${id}">${ja} <span class="cnt">${x.n}件</span></h2>${note ? `<p class="note">${note}</p>` : ''}${x.html}`).join('\n');
const jobPages = [];
const nameToId = new Map(equip.map(e => [e.it.ja, e.id]));
const writeJobPages = (more, ex) => { for (const j of JOB_LIST) {
  const mine = equip.filter(e => (e.it.jobs || 0) & (1 << j.id));
  const il119 = mine.filter(e => e.it.item_level === 119).length;
  const stats = ROLE[JOB_ROLE[j.ens] || 'melee'].filter(k => statIdx.has(k));
  // 武器はそのジョブがスキルを持つ種類だけ（全ジョブ装備できる物しか無い種類は出さない）
  const rk = key => { const s = RANK_SKILL[key]; return s && lsb.ranks && lsb.ranks[s] ? lsb.ranks[s][j.id] || '' : null; };
  const cats = ALL_CATS.map(c => [c, mine.filter(e => catOf.get(e.id) === c)]).filter(([c, l]) => l.length && c[0] !== 'fishing' && rk(c[0]) !== '');
  const cell = (key, l, k) => {
    const n = l.filter(e => k in e.st.main).length;
    const p = { job: j.id, cat: key, stat: k };
    return n ? `<a href="${BASE}search.html?${qs(p)}">${n}</a>` : '<span class="nl">—</span>';
  };
  const blog = BLOG_JOB[j.ens] ? `<p>このジョブの装備セットと選んだ理由は、姉妹ブログの <a href="https://ff11ikou.blog.fc2.com/blog-entry-${BLOG_JOB[j.ens]}.html">${esc(j.ja)}の装備の記事</a> にまとめています。</p>` : '';
  // 姉妹ブログで組んでいるセット（場面ごと）と、そのセットに入っている装備（このサイトのページへ）
  const bsets = new Map();
  for (const [name, us] of blogUses) for (const u of us) {
    if (!u.job.startsWith(j.ja)) continue;
    if (!bsets.has(u.key)) bsets.set(u.key, { job: u.job, set: u.set, url: u.url, items: [] });
    const b = bsets.get(u.key); if (!b.items.includes(name)) b.items.push(name);
  }
  const blogSets = bsets.size ? `<section class="box blogsets" id="jb-blog"><h2>姉妹ブログで組んでいる${esc(j.ja)}のセット <span class="cnt">${bsets.size}セット</span></h2>
<p class="note">装備は、場面（ウェポンスキル・魔法・待機・盾など）ごとに付け替えて使います。下は、姉妹ブログで実際に組んでいるセットと、そのセットに入っている装備です。セットの名前を押すと、組み合わせと選んだ理由の記事、装備の名前を押すと、このサイトの性能のページが開きます。</p>
<ul class="uses">${[...bsets.values()].map(b => `<li><a href="${b.url}">${esc(b.job === j.ja ? b.set : b.job.slice(j.ja.length) + ' ' + b.set)}</a> <span class="k">${b.items.map(n => nameToId.has(n) ? `<a href="${BASE}item/${nameToId.get(n)}.html">${esc(n)}</a>` : esc(n)).join('・')}</span></li>`).join('')}</ul></section>` : '';
  // 獣使いだけ：呼び出しペットの一覧へ（extra.mjs の jug-pets.html）
  const jugNote = j.ens === 'BST' && lsb.pets && Object.keys(lsb.pets).length ? `<p>「よびだす」で呼べるペットと使う壺は <a href="${BASE}jug-pets.html">獣使いの呼び出しペット（全${Object.keys(lsb.pets).length}種）</a> にまとめています。</p>` : '';
  // ペットを使うジョブ：ペットの性能が付いた装備の一覧へ（search.html の ?pet=。ビットは petBits と同じ）
  const PET_JOB = { BST: [1, 'ペット（種類なし）'], SMN: [2, '召喚獣'], PUP: [4, 'オートマトン'], DRG: [8, '飛竜'], GEO: [16, '羅盤'] }[j.ens];
  const petN = PET_JOB ? mine.filter(e => petBits(e.st.pet) & PET_JOB[0]).length : 0;
  const petNote = petN ? `<p>${PET_JOB[1]}の性能が付いた装備（${petN}件）は <a href="${BASE}search.html?${qs({ job: j.id, pet: PET_JOB[0] })}">性能で探す（${PET_JOB[1]}で絞った一覧）</a> で見られます。性能ごとの上位は <a href="${BASE}stat/${{ BST: "pet-jug", SMN: "pet-avatar", PUP: "pet-automaton", DRG: "pet-wyvern", GEO: "pet-luopan" }[j.ens]}.html">${PET_JOB[1].replace("（種類なし）", "")}を強くする装備</a> へ。</p>` : '';
  const url = `${ORIGIN}/job/${j.ens.toLowerCase()}.html`;
  jobPages.push(url);
  fs.writeFileSync(path.join(SITE, 'job', `${j.ens.toLowerCase()}.html`), head(`${j.ja}の装備${bsets.size ? '（セット・部位ごとの上位）' : '（部位ごとの上位）'}・アビリティ・魔法・WS・特性・メリポ｜${SITE_SHORT}`,
    `FF11 ${j.ja}の${bsets.size ? `装備セット${bsets.size}件（姉妹ブログ）と、` : ''}装備${mine.length.toLocaleString()}件（IL119は${il119}件）を部位・武器ごとに。覚えるアビリティ・魔法・ウェポンスキル・ジョブ特性をレベル順に、メリットポイント（1群・2群）とジョブポイントも。${jobHowTitle(j.ens, lsb) ? jobHowTitle(j.ens, lsb) + 'も説明。' : ''}`, url)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › ジョブ別 › ${esc(j.ja)}</p><h1>${esc(j.ja)}</h1>
${jobNav(j, more, ex)}
${blog}
${blogSets}
${jugNote}
${petNote}
<p>付けたいオーグメント（ストアTP・ダブルアタックなど）から${esc(j.ja)}の装備を選ぶ時は <a href="${BASE}augstat.html?job=${j.id}">オーグメントの性能から探す</a> が、アビリティごとに効き目を上げる装備は <a href="${BASE}abgear.html#${j.ens === 'BRD' ? 'mg-2' : 'job-' + j.ens.toLowerCase()}">アビリティ・魔法を強化する装備</a> が使えます。選んだ装備を全部着けた時の合計は <a href="${BASE}set.html?job=${j.id}">装備一式の合計</a> で計算できます（上限まであといくつかも出ます）。</p>
<h2 id="jb-eq">装備 <span class="cnt">${mine.length.toLocaleString()}件（IL119 ${il119}件）</span></h2>
<div class="tw"><table class="grid"><tr><th>一覧</th><th>件数</th>${stats.map(k => `<th>${esc(k.replace(/%$/, ''))}</th>`).join('')}</tr>
${cats.map(([[key, ja], l]) => `<tr><th><a href="${BASE}list/${key}.html?job=${j.id}">${esc(ja)}</a>${rk(key) ? `<span class="rk" title="${esc(j.ja)}の${esc(ja)}スキルの段位">${rk(key)}</span>` : ''}</th><td>${l.length}</td>${stats.map(k => `<td>${cell(key, l, k)}</td>`).join('')}</tr>`).join('\n')}</table></div>
<p class="note">武器は${esc(j.ja)}がスキルを持つ種類だけを出しています（右の A+〜F はスキルの段位）。部位・武器の名前を押すと、${esc(j.ja)}が装備できる物だけの一覧になります（全ジョブ装備できる物も入ります）。性能の列の数字は、その性能が付いている装備の件数で、押すと大きい順に並びます（潜在能力などの条件付きの性能とオーグメントは数えていません）。</p>
${jobTop({ baseOf: tiersOf().baseOf, j, cats, stats, esc, BASE, qs, LOWER_BETTER })}
${jobHow(j, lsb, BASE)}
${jobMore(j, more, ex)}
${jqs().html(j)}
<h2>ほかのジョブ</h2><p class="same">${JOB_LIST.map(o => o.id === j.id ? `<b>${esc(o.ja)}</b>` : `<a href="${BASE}job/${o.ens.toLowerCase()}.html">${esc(o.ja)}</a>`).join('　')}</p>
</main>` + foot);
} };

// ── 性能で探す（絞り込み・並べ替え）
fs.writeFileSync(path.join(SITE, 'search.html'), head(`装備検索｜ジョブ・部位・性能（ヘイスト・ファストキャストなど）で探す｜${SITE_SHORT}`,
  `FF11の装備検索。装備${equip.length.toLocaleString()}件を、ジョブ・部位・性能（ヘイスト・ファストキャスト・マジックバーストなど）で絞り込み、大きい順に並べられます。`, `${ORIGIN}/search.html`)
  + `<main class="finder"><p class="crumb"><a href="${BASE}">トップ</a> › 性能で探す</p><h1>装備検索 <span class="cnt">性能で探す</span></h1>
<p class="lead">ジョブ・部位・性能を押すと、FF11の装備${equip.length.toLocaleString()}件から合う物だけが並びます。</p>
<p class="same"><a href="${BASE}set.html">装備一式の合計を計算する（上限まであといくつ）</a></p>
<div class="quick"><b>よく使う：</b>${QUICK.map(([label, q]) => `<a href="${BASE}search.html?${q}">${esc(label)}</a>`).join('')}</div>
<details class="abmore"><summary>性能ごとの一覧（部位別の上位と、ジョブごとの合計）</summary>${statNav(BASE, esc)}</details>${petNav(BASE, esc)}
<div class="ctl">
 <div class="row"><label>ジョブ<details class="qh"><summary title="説明">？</summary><p>押したジョブが装備できる物に絞ります。2つ以上押すと「どれかのジョブが装備できる物」になります（全部のジョブが装備できる物だけにしたい時は下の「全ジョブ装備できる物だけ」）。もう一度押すと外れます。</p></details></label><div id="jobs" class="chips"></div></div>
 <div class="row"><label>防具<details class="qh"><summary title="説明">？</summary><p>部位（頭・胴・指輪など）で絞ります。防具と武器を合わせて2つ以上押すと「どれかの部位」になります。何も押さなければ全部の部位です。</p></details></label><div id="cats-armor" class="chips"></div></div>
 <div class="row"><label>武器</label><div id="cats-weapon" class="chips"></div></div>
 <div class="row"><label>性能<details class="qh"><summary title="説明">？</summary><p>ここで選べるのは1つです（ほかの性能も付いている物に絞る時は、下の「あわせて」）。その性能が付いている装備だけになり、値の大きい順に並びます（被ダメージなど小さい方が良い性能は、自動で小さい順）。押し直すと外れます。ボタンに無い性能は「そのほか」から。表の数字は装備そのものの値で、オーグメント・セット効果・条件付き（○○時）は入りません（オーグメントは<a href="${BASE}augstat.html">オーグメントの性能から探す</a>）。</p></details></label><div class="statpick" id="statpick"></div></div>
 <div class="row"><label>あわせて<details class="qh"><summary title="説明">？</summary><p>ここで選んだ性能も付いている装備だけにします。いくつでも足せます（例：性能でヘイスト、ここで命中とストアTP）。並びは上の「性能」の値の順です（「性能」を選んでいない時は、ILの高い順）。付けた物は押すと外れます。</p></details></label><div id="alsobox" class="chips"></div><select id="also" aria-label="あわせて付いていてほしい性能"><option value="">＋ 性能を足す</option></select></div>
 <div class="row"><label>並び</label><select id="dir"><option value="desc">大きい順</option><option value="asc">小さい順</option></select></div>
 <div class="row"><label>装備Lv<details class="qh"><summary title="説明">？</summary><p>装備できるレベルの範囲です。99と打てばLv99の装備だけになります。「IL装備だけ」はアイテムレベル（IL）の付いた物だけに絞ります。</p></details></label><input id="lvmin" type="number" min="1" max="99" value="1">〜<input id="lvmax" type="number" min="1" max="99" value="99">
  <label class="ck"><input id="il" type="checkbox">IL装備だけ</label><label class="ck"><input id="alljob" type="checkbox">全ジョブ装備できる物だけ</label></div>
 <div class="row"><label>ペット<details class="qh"><summary title="説明">？</summary><p>ペットの性能（召喚獣:魔攻+5 のような物）が付いた装備に絞ります。「ペット（種類なし）」は説明文に「ペット:」とだけ書いてある物（獣使いの呼び出しペットなど、どのペットにも効く物）です。</p></details></label><select id="pet"><option value="">（絞らない）</option><option value="31">ペットの性能あり（全部）</option><option value="2">召喚獣</option><option value="4">オートマトン</option><option value="8">飛竜</option><option value="16">羅盤（風水）</option><option value="1">ペット（種類なし）</option></select></div>
 <div class="row"><label>名前</label><input id="q" type="search" placeholder="名前の一部（日本語・英語）"></div>
</div>
<div id="cmp" hidden></div>
<p id="count" class="count"></p>
<p id="augh" class="note augh" hidden></p>
<div id="list" class="tbl"></div><div class="fbar"><button type="button" id="resbar" hidden></button><button type="button" id="cmpbar" hidden></button></div>
<p class="more"><button id="more" hidden>もっと見る</button></p>
<p class="note">「ファストキャスト効果アップ」のように、説明に数字の無い装備は、この並びに入っていません。<a href="${BASE}vague.html">数字の書いていない効果の値</a>で見られます。</p>
<noscript><p>絞り込みにはJavaScriptが要ります。</p></noscript>
</main><script src="${BASE}app.js?v=${VER['app.js']}"></script>` + foot);

// ── トップ：最新の枠 → 防具 → 武器 → ジョブ別 → 性能で探す
const ICON = { head: '頭', body: '胴', hands: '手', legs: '脚', feet: '足', neck: '首', waist: '腰', back: '背', ear: '耳', ring: '指', shield: '盾', h2h: '拳', dagger: '短', sword: '剣', gsword: '大', axe: '斧', gaxe: '鉞', scythe: '鎌', polearm: '槍', katana: '刀', gkatana: '太', club: '棍', staff: '杖', archery: '弓', marksmanship: '銃', throwing: '投', wind: '笛', string: '琴', handbell: '鈴', fishing: '竿', ammo: '矢', grip: '握' };
// トップの「そのほか」の節を、用途ごとの小見出しに分ける（2026-12-23 ボス「その他関係も上手く整理しといて」）。表に無いページは最後の組へ
const MORE_GROUPS = [
  ['はじめる・育てる', ['start', 'subjob', 'genkai', 'exp', 'masterlevel', 'level', 'training', 'skill', 'caps', 'trust', 'fame', 'storage']],
  ['毎日やる事・イベント・お金', ['daily', 'moggarden', 'mogmonster', 'gobbie', 'currency', 'season']],
  ['移動・場所・時間', ['travel', 'warps', 'zones', 'time', 'weather']],
  ['戦いの知識', ['contents', 'ambuscade', 'omen', 'sortie', 'divergence', 'limbus', 'domain', 'nyzul', 'einherjar', 'salvage', 'odyssey-guide', 'vagary', 'dynamis', 'besieged', 'menace', 'skirmish', 'incursion', 'sinister', 'reives', 'burrows', 'echoes', 'master', 'legion', 'mazemongers', 'conflict', 'pankration', 'coalition', 'magian', 'abyssea-guide', 'roe-list', 'roe-once', 'roe-goals', 'hightier', 'sealbf', 'enm', 'garrison', 'signet', 'fellow', 'enmity', 'rolls', 'status', 'buffs', 'index', 'monster-abilities', 'mob-resist', 'mob-detect']],
  ['NM・モンスターから取る', ['nm-adoulin', 'nm-lottery', 'nm-special', 'popnm', 'wanted', 'geas', 'abyssea-nm', 'voidwatch-nm', 'znm', 'roe-nm', 'steal']],
  ['装備の強化・見た目', ['augment', 'relic-reforge', 'abjuration', 'escutcheon', 'craftguild', 'abgear', 'setbonus', 'enchant', 'addeffect', 'condgear', 'vague', 'latent', 'head', 'series-il']],
  ['集める・ペット', ['titles', 'mounts', 'jug-pets', 'monstrosity']],
  ['宝箱・採集・栽培・チョコボ', ['chest', 'helm', 'garden', 'dig', 'chocobo']],
  ['設定・操作・手続き', ['basics', 'social', 'glossary', 'config', 'commands', 'worldtransfer']],
];
const groupMore = html => {
  const tiles = [...html.matchAll(/<a class="tile[^"]*" href="[^"]*?([a-z-]+)\.html">.*?<\/a>/g)].map(m => [m[1], m[0]]); // index＝mob/index.html（モンスターの系統）
  const used = new Set(); let out = '<section class="box" id="more"><h2>そのほか</h2>';
  for (const [ja, keys] of MORE_GROUPS) { const l = keys.map(k => tiles.find(t => t[0] === k)).filter(Boolean); if (!l.length) continue; l.forEach(t => used.add(t[0])); out += `<h3 class="tsub">${ja}</h3><div class="tiles">${l.map(t => t[1]).join('')}</div>`; }
  const rest = tiles.filter(t => !used.has(t[0])); if (rest.length) out += `<h3 class="tsub">ほかの一覧</h3><div class="tiles">${rest.map(t => t[1]).join('')}</div>`;
  return out + '</section>';
};
const tile = (href, label, n, ic, cls = '') => `<a class="tile ${cls}" href="${href}"><span class="ic">${esc(ic)}</span><span><b>${esc(label)}</b><span class="n">${n.toLocaleString()}件</span></span></a>`;
const synthAll = loadSynth(DATA, items).synth;
let _sx = null; // 合成のできる数・特殊技法・分解（src/synthx.mjs）
const SX = () => _sx || (_sx = synthX({ DATA, esc, BASE, iname: id => (items.get(id) || {}).ja || `#${id}`, ilink: id => ((items.get(id) || {}).ja ? `<a href="${BASE}item/${id}.html">${esc(items.get(id).ja)}</a>` : esc(`#${id}`)) }));
console.log('合成', loadSynth(DATA, items).stats);
const more = writeMore({ items, desc, JOB_LIST, skills, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, equipById, synth: synthAll, tile, VER, rxBadges, rxTags, lsb, gearLine, nmUseHtml, acqHtml, acqText, acqShort, mapZs, gardenData, gardenFeed, SX: SX(), guildHtml, blogUses, zoneJaById });
console.log('装備以外', JSON.stringify(more.counts));
const qs2 = writeQuests({ items, JOB_LIST, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile });
console.log('クエスト・ミッション', JSON.stringify(qs2.counts));
const ex = writeExtra({ BLOG_JOB, mobName, titleAcq: more.titleAcq, linkJa: more.linkJa, JOB_LIST, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile, items, desc, lsb, latent: { conds: latentConds, group: latentGroup, GROUPS: LATENT_GROUPS } });
const mp = writeMaps({ ROOT, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, lsb, fishHand, items, mobsData, mobName, hasPage: id => equipById.has(id) || more.itemCatOf.has(id) });
console.log('地図', mp.count);
const fam2 = writeFamilies({ lsb, mobsData, mobName, DATA, ROOT, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => fam2.tile + '</div></section>'); ex.urls.push(...fam2.urls); const lv2 = writeLevel({ mobsData, mobName, DATA, ROOT, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => lv2.tile + '</div></section>'); ex.urls.push(...lv2.urls); console.log('レベルから探す', lv2.bands, lv2.rows);
const ch2 = writeChest({ SITE, DATA, ROOT, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, mobsData, mobName, tile });
ex.home = ex.home.replace('</div></section>', () => ch2.tile + '</div></section>'); ex.urls.push(...ch2.urls); const sealb = writeSealbf({ SITE, DATA, ROOT, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
const sqP = writeSubquest({ SITE, DATA, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }); ex.home = ex.home.replace('</div></section>', () => sqP.tile + '</div></section>'); ex.urls.push(...sqP.urls); console.log('一覧に出ない頼まれごと 1ページ');
ex.home = ex.home.replace('</div></section>', () => sealb.tile + '</div></section>'); ex.urls.push(...sealb.urls); console.log("印章BF", sealb.count, "戦利品あり", sealb.withLoot);
const enmP = writeEnm({ SITE, DATA, ROOT, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => enmP.tile + '</div></section>'); ex.urls.push(...enmP.urls); console.log('ENM', enmP.count);
const regP = writeRegimes({ SITE, DATA, ROOT, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => regP.tile + '</div></section>'); ex.urls.push(...regP.urls); console.log('自主訓練', regP.zones, regP.count);
const znmP = writeZnm({ SITE, DATA, ROOT, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), mobsData, mobName, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => znmP.tile + '</div></section>'); ex.urls.push(...znmP.urls); console.log('花鳥風月', znmP.count);
const mgP = writeMogGarden({ SITE, DATA, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => mgP.tile + '</div></section>'); ex.urls.push(...mgP.urls); console.log('モグガーデン・飼育', mgP.count);
const esP = writeEscutcheon({ SITE, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => esP.tile + '</div></section>'); ex.urls.push(...esP.urls); console.log('エスカッション', esP.count);
const abjP = writeAbjuration({ SITE, items, JOB_LIST, acqText, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => abjP.tile + '</div></section>'); ex.urls.push(...abjP.urls); console.log('免罪符', abjP.count, abjP.names.join(' '));
const cgP = writeCraftGuild({ SITE, DATA, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => cgP.tile + '</div></section>'); ex.urls.push(...cgP.urls); console.log('合成ギルド', cgP.count);
const ovP = writeOrvail({ SITE, items, zoneJa: zoneJaById, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => ovP.tile + '</div></section>'); ex.urls.push(...ovP.urls); console.log('アドゥリンの新NM', ovP.count);
const roP = writeRoe({ SITE, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => roP.tile + '</div></section>'); ex.urls.push(...roP.urls); console.log('成長の目標', roP.count);
const rlP = writeRoeList({ SITE, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, zoneBy: (m => n => m.get(n))(new Map([...zonesW].filter(([z]) => z).reverse().map(([z, x]) => [x.ja, z]))) });
ex.home = ex.home.replace('</div></section>', () => rlP.tile + '</div></section>'); ex.urls.push(...rlP.urls); console.log('エミネンスの目標の一覧', rlP.count);
const sgP = writeSignet({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, DATA, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id) }); ex.home = ex.home.replace('</div></section>', () => sgP.tile + '</div></section>'); ex.urls.push(...sgP.urls);
const omP = writeOmen({ SITE, DATA, items, gear: gearLine, rf: rfg(), equip: equipById.keys(), head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => omP.tile + '</div></section>'); ex.urls.push(...omP.urls); console.log('オーメン', omP.count, 'AFの打ち直し', rfg().n, '使い道', rfg().size);
const soP = writeSortie({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => soP.tile + '</div></section>'); ex.urls.push(...soP.urls); console.log('ソーティ 宝箱', soP.count, 'ガリモーフリーの合計', soP.total);
const dvP = writeDiverge({ SITE, ROOT, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => dvP.tile + '</div></section>'); ex.urls.push(...dvP.urls); console.log('ダイバージェンス ボスとNM', dvP.count);
const lbP = writeLimbus({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => lbP.tile + '</div></section>'); ex.urls.push(...lbP.urls); console.log('リンバス フロア', lbP.floors, 'NM', lbP.count);
const dmP = writeDomain({ SITE, ROOT, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => dmP.tile + '</div></section>'); ex.urls.push(...dmP.urls); console.log('ドメインベージョン 交換品', dmP.count);
const nyP = writeNyzul({ SITE, ROOT, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => nyP.tile + '</div></section>'); ex.urls.push(...nyP.urls); console.log('ナイズル島 装備', nyP.count, 'ヘッド', nyP.heads);
const eiP = writeEinherjar({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => eiP.tile + '</div></section>'); ex.urls.push(...eiP.urls); console.log('エインヘリヤル ボス', eiP.count, '敵', eiP.mobs);
const svP = writeSalvage({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => svP.tile + '</div></section>'); ex.urls.push(...svP.urls); console.log('サルベージ NM', svP.count, '図案のNM', svP.plans);
const ogP = writeOdysseyGuide({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => ogP.tile + '</div></section>'); ex.urls.push(...ogP.urls); console.log('オデシーの進め方 NM', ogP.count, 'ボス', ogP.bosses);
const vgP = writeVagary({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => vgP.tile + '</div></section>'); ex.urls.push(...vgP.urls); console.log('ベガリーの進め方 ボス', vgP.count);
const dyP = writeDynamis({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => dyP.tile + '</div></section>'); ex.urls.push(...dyP.urls); console.log('デュナミスの進め方 エリア', dyP.count);
const bsP = writeBesieged({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => bsP.tile + '</div></section>'); ex.urls.push(...bsP.urls); console.log('ビシージの進め方 レベル', bsP.count);
const mnP = writeMenace({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => mnP.tile + '</div></section>'); ex.urls.push(...mnP.urls); console.log('メナスインスペクターの進め方 エリア', mnP.count);
const skP = writeSkirmish({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => skP.tile + '</div></section>'); ex.urls.push(...skP.urls); console.log('スカームの進め方 エリア', skP.count);
const mlP = writeMasterLevel({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => mlP.tile + '</div></section>'); ex.urls.push(...mlP.urls); console.log('マスターレベル 敵', mlP.mobs);
const ambP = writeAmbuscade({ SITE, DATA, items, rf: rfg(), equip: equipById.keys(), head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => ambP.tile + '</div></section>'); ex.urls.push(...ambP.urls); console.log('アンバスケード', ambP.count);
const rrP = writeRelicReforge({ SITE, items, rf: rfg(), head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => rrP.tile + '</div></section>'); ex.urls.push(...rrP.urls); console.log('レリックの打ち直し', rfg().nR, '使い道', rfg().sizeR);
const flP = writeFellow({ SITE, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }); ex.home = ex.home.replace('</div></section>', () => flP.tile + '</div></section>'); ex.urls.push(...flP.urls);
const enP = writeEnmity({ SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }); ex.home = ex.home.replace('</div></section>', () => enP.tile + '</div></section>'); ex.urls.push(...enP.urls);
const crP = writeRolls({ SITE, ROOT, lsb, jobOf: id => (JOB_LIST.find(j => j.id === id) || {}).ja || '', head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }); ex.home = ex.home.replace('</div></section>', () => crP.tile + '</div></section>'); ex.urls.push(...crP.urls);
const garP = writeGarrison({ SITE, DATA, ROOT, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), mobsData, mobName, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => garP.tile + '</div></section>'); ex.urls.push(...garP.urls); console.log('ガリスン', garP.count);
const nmP = writeNmLists({ SITE, DATA, ROOT, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => nmP.tile + '</div></section>'); ex.urls.push(...nmP.urls); console.log('ウォンテッド・ギアス・上位BF', nmP.count.join('・'));
const abP = writeAbyssea({ SITE, DATA, ROOT, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), mobName, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
const abG = writeAbysseaGuide({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => abG.tile + '</div></section>'); ex.urls.push(...abG.urls); console.log('アビセアの進め方 エリア', abG.count);
const inC = writeIncursion({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => inC.tile + '</div></section>'); ex.urls.push(...inC.urls); console.log('インカージョンの進め方 NM', inC.count);
const siC = writeSinister({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => siC.tile + '</div></section>'); ex.urls.push(...siC.urls); console.log('シニスターレインの進め方 相手', siC.count);
const reC = writeReives({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => reC.tile + '</div></section>'); ex.urls.push(...reC.urls); console.log('レイヴの進め方 エリア', reC.count);
const buC = writeBurrows({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => buC.tile + '</div></section>'); ex.urls.push(...buC.urls); console.log('ミーブル・バローズの進め方 プログラム', buC.count);
const ecC = writeEchoes({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => ecC.tile + '</div></section>'); ex.urls.push(...ecC.urls); console.log('ウォークオブエコーズの進め方 ウォーク', ecC.count);
const mtC = writeMaster({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => mtC.tile + '</div></section>'); ex.urls.push(...mtC.urls); console.log('マスタートライアルの進め方 戦い', mtC.count);
const lgC = writeLegion({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => lgC.tile + '</div></section>'); ex.urls.push(...lgC.urls); console.log('レギオンの進め方 間', lgC.count);
const mzC = writeMaze({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => mzC.tile + '</div></section>'); ex.urls.push(...mzC.urls); console.log('モブリンズメイズモンガーの進め方 ルーン', mzC.count);
const cfC = writeConflict({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => cfC.tile + '</div></section>'); ex.urls.push(...cfC.urls); console.log('コンフリクトと遠征軍の進め方 行き先', cfC.count);
const pkC = writePankration({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => pkC.tile + '</div></section>'); ex.urls.push(...pkC.urls); console.log('パンクラティオンの進め方 種族', pkC.count);
const coC = writeCoalition({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => coC.tile + '</div></section>'); ex.urls.push(...coC.urls); console.log('ワークスコールの進め方 依頼', coC.count);
const mgC = writeMagian({ SITE, DATA, items, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile }); ex.home = ex.home.replace('</div></section>', () => mgC.tile + '</div></section>'); ex.urls.push(...mgC.urls); console.log('メイジャンの試練の進め方 武器', mgC.count);
ex.home = ex.home.replace('</div></section>', () => abP.tile + '</div></section>'); ex.urls.push(...abP.urls); console.log('アビセアNM', abP.count);
const vwP = writeVoidwatch({ SITE, DATA, ROOT, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => vwP.tile + '</div></section>'); ex.urls.push(...vwP.urls); console.log('ヴォイドウォッチNM', vwP.count);
const poP = writePopnm({ SITE, DATA, ROOT, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), mobsData, mobName, acqText, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => poP.tile + '</div></section>'); ex.urls.push(...poP.urls); console.log('品を渡すNM', poP.count);
console.log('宝箱', ch2.count, '地図', ch2.maps, '装備など', ch2.gear, '店の値段', ch2.priced);
console.log('モンスターの系統', fam2.count, '検索に載せない', fam2.thin, '入口', fam2.link, '青魔法', fam2.blueN);
const asc = writeAscend({ items, desc, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), trustCount: more.counts.trust });
const js = writeJobsets({ SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, JOB_LIST, hasPage: id => equipById.has(id) || more.itemCatOf.has(id) });
const od = writeOdyssey({ items, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, jobNames, hasPage: id => equipById.has(id) || more.itemCatOf.has(id) });
const rm = writeRema({ items, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, jobNames, hasPage: id => equipById.has(id) || more.itemCatOf.has(id) });
const ge = writeGear({ mobsData, mobName, baseOf: tiersOf().baseOf, absol, GRADE, JOB_LIST, ROOT, SITE, DATA, equip, equipById, ALL_CATS, catOf, bandOf, rowHtml: rowHtmlAcq, tableHead, jobChips, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, asof });
const ct = writeContents({ gearPage: ge.pageOf, items, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, hasPage: id => equipById.has(id) || more.itemCatOf.has(id) });
const wp = writeWarps({ ROOT, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER });
console.log('ワープの場所', wp.count);
const tm = writeTime({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const dg = writeDig({ ROOT, items, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const ra = writeRaising({ items, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const se = writeSeason({ items, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, hasPage: id => equipById.has(id) || more.itemCatOf.has(id) });
const fa = writeFame({ SITE, DATA, quests: qs2.quests || [], head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const stp = writeStatPages({ raceShort, SITE, equip, catOf, ALL_CATS, JOB_LIST, acq: id => acqShort(id, craftSet().has(id)), coverOf, qs, head, foot, esc, BASE, ORIGIN, SITE_SHORT, tile, asof }); // 性能ごとの装備一覧（src/statpages.mjs）
ex.home = ex.home.replace('</div></section>', () => stp.tile + '</div></section>');
const pts = writePetStats({ SITE, equip, catOf, ALL_CATS, JOB_LIST, acq: id => acqShort(id, craftSet().has(id)), head, foot, esc, BASE, ORIGIN, SITE_SHORT, asof }); stp.urls.push(...pts.urls); // ペットを強くする装備（src/petstat.mjs）
const cp = writeCaps({ desc, items, hasPage: id => equipById.has(id), SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT, zones: zonesW });
const sj = writeSubjob({ SITE, DATA, items, quests: qs2.quests || [], hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const gk = writeGenkai({ SITE, DATA, items, quests: qs2.quests || [], hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const sk = writeSkill({ SITE, DATA, items, ranks: lsb.ranks, JOB_LIST, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const st = writeStatus({ SITE, DATA, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const tg = writeTrustGuide({ SITE, DATA, items, quests: qs2.quests || [], hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, readLua });
const sto = writeStorage({ SITE, DATA, items, quests: qs2.quests || [], hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const hd = writeHandy({ SITE, DATA, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT, mobsData, mobName });
console.log('早見表', hd.weather, hd.helm, hd.garden, hd.steal, hd.lot, hd.roe);
const tv = writeTravel({ SITE, DATA, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const xp = writeExp({ SITE, DATA, items, hasPage: id => equipById.has(id) || more.itemCatOf.has(id), head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const cu = writeCurrency({ items, SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT });
const sg = writeStart({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT });
  const dl = writeDaily({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT });
  const wt = writeWorldTransfer({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT }); // ワールド移転（公式の案内と用語辞典が元）
  const bsc = writeBasics({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT }); // 所属国・モグハウス・持ち物の基本（公式のゲームマニュアルと用語辞典が元）
  const soc = writeSocial({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT }); // 人と遊ぶ時の操作（公式のゲームマニュアルと用語辞典が元）
  const gl = writeGlossary({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT }); // 用語と略語の一覧（用語辞典とサイトの中のページが元）
  const cf = writeConfig({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT }); // コンフィグ（設定）の項目まとめ（公式のゲームマニュアルが元）
  const gb = writeGobbie({ SITE, head, foot, esc, BASE, ORIGIN, SITE_SHORT }); // 地図・品のページが出来た後に呼ぶ（リンク先があるかを見るため）
console.log('バトルコンテンツの入口', ct.count, '種', ct.links, 'リンク');
const cm = writeCommands({ SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, readLua, fs, path });
writeJobPages(more, ex); stp.toJobs();
console.log('そのほか', JSON.stringify(ex.counts));
const syn = writeSynergy({ items, SITE, DATA, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, lsb, hasPage: id => equipById.has(id) || more.itemCatOf.has(id) });
const sy = writeSynth({ items, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile, X: SX(), hasPage: id => equipById.has(id) || more.itemCatOf.has(id) });
console.log('合成レシピ', sy.count);
const syx = writeSynthX({ X: SX(), synth: synthAll, items, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, ilink: id => (equipById.has(id) || more.itemCatOf.has(id) ? `<a href="${BASE}item/${id}.html">${esc((items.get(id) || {}).ja || `#${id}`)}</a>` : esc((items.get(id) || {}).ja || `#${id}`)) });
const sku = writeSkillUp({ synth: synthAll, items, shopOf, sellOf: id => lsb.sell[id], X: SX(), head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, zoneJaById, iname: id => (items.get(id) || {}).ja || `#${id}`, ilink: id => (equipById.has(id) || more.itemCatOf.has(id) ? `<a href="${BASE}item/${id}.html">${esc((items.get(id) || {}).ja || `#${id}`)}</a>` : esc((items.get(id) || {}).ja || `#${id}`)) });
console.log('スキル上げ', sku.count, sku.per);
const vgw = writeVague({ items, desc, equipById, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT });
console.log('数字の無い効果', vgw.count);
const slh = writeSellHigh({ lsb, items, helmOf, gardenOf, drops: mobsData.drops, fams: mobsData.fams, mobName, CHANCE_JA, HELM_JA, sku, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, zoneJaById, mapZs, ilink: id => (equipById.has(id) || more.itemCatOf.has(id) ? `<a href="${BASE}item/${id}.html">${esc((items.get(id) || {}).ja || `#${id}`)}</a>` : esc((items.get(id) || {}).ja || `#${id}`)) });
console.log('店に売ると高い物', slh.count, slh.per);
const cel = writeCells({ items, desc, drops: mobsData.drops, mobName, CHANCE_JA, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, zoneJaById, mapZs, ilink: id => `<a href="${BASE}item/${id}.html">${esc((items.get(id) || {}).ja || `#${id}`)}</a>` });
const ins = writeInstincts({ items, desc, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT });
console.log('モンストロスの知識', ins.count, '組', ins.multi, '1つだけ', ins.single, '効果', ins.top);
console.log('真輝管', cel.count, '遺構', cel.zs.join('・'), '敵の行', cel.all, '両方', cel.both, '公開データだけ', cel.a, 'ウィキだけ', cel.w);
console.log('合成分解', syx.desynth, '特殊技法', syx.special);
const fi = writeFishing({ items, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile, lsb, hasPage: id => equipById.has(id) || more.itemCatOf.has(id),
  rodGet: id => { const sh = shopOf.get(id) || [], q = rewardOf.get(id) || []; return [...(sh.length ? [shopShort(sh)] : []), ...(q.length ? ['クエスト「' + q[0][2] + '」' + (q.length > 1 ? 'ほか' + (q.length - 1) + '件' : '') + 'の報酬'] : [])]; } });
console.log('釣り', fi.count);
const au = writeAugment({ ROOT, items, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile, hasPage: id => equipById.has(id) || more.itemCatOf.has(id) });
console.log('オーグメント', au.count);
const as2 = writeAugStat({ ROOT, items, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile, pageHtml: au.pageHtml, catOf, baseOf: id => ((equipById.get(id) || {}).st || {}).main || {}, cats: ALL_CATS.map(([k, ja]) => [k, ja]), jobs: JOB_LIST.map(j => [j.id, j.jas, j.ja]) }); stp.toAug(as2.best); console.log('ジョブの部位ごとの上位に足したオーグメント込み', jobTopAug({ best: as2.best, files: JOB_LIST.map(j => path.join(SITE, 'job', `${j.ens.toLowerCase()}.html`)), equipById, catOf, esc, BASE, qs, LOWER_BETTER }));
const en2 = writeEnchant({ items, desc, hasPage: id => equipById.has(id), acqShort, JOB_LIST, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => en2.tile + '</div></section>'); ex.urls.push(...en2.urls); console.log('使うと効果が出る装備', en2.count, en2.by, '効果なし', en2.miss);
const sb2 = writeSetBonus({ short: sfxOf().short, groupOf: sfxOf().groupOf, items, desc, hasPage: id => equipById.has(id), head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => sb2.tile + '</div></section>'); ex.urls.push(...sb2.urls); console.log('コンビネーション', sb2.count, sb2.kinds, sb2.by);
const ag2 = writeAbGear({ items, desc, DATA, lsb, hasPage: id => equipById.has(id), JOB_LIST, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => ag2.tile + '</div></section>'); ex.urls.push(...ag2.urls); console.log('アビリティを強化する装備', ag2.count, ag2.gear, '入口', ag2.link, ag2.by);
const ae2 = writeAddEffect({ items, desc, hasPage: id => equipById.has(id), catOf, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => ae2.tile + '</div></section>'); ex.urls.push(...ae2.urls); console.log('追加効果', ae2.count, ae2.kinds, ae2.by);
const cg2 = writeCondGear({ items, desc, hasPage: id => equipById.has(id), head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile });
ex.home = ex.home.replace('</div></section>', () => cg2.tile + tile(`${BASE}vague.html`, '数字の書いていない効果の値', vgw.count, '値', 'ex') + '</div></section>'); ex.urls.push(...cg2.urls); console.log('条件で強くなる装備', cg2.count, cg2.kinds, cg2.by);
console.log('比べるで足すオーグメント', writeAugSet({ SITE, pageHtml: au.pageHtml, catOf, stats: STATS, descOf: id => (desc.get(id) || {}).ja || '', isRare: id => (lsb.flags[id] || '').includes('R'), combos: [...sfxOf().G.values()], isOneJob: id => { const j = items.get(id).jobs || 0; return j > 0 && (j & (j - 1)) === 0; } })); const ss2 = writeSetSum({ SITE, ROOT, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile, stats: STATS, jobs: JOB_LIST }); au.home += ss2.tile; au.urls.push(...ss2.urls); au.home += as2.tile; au.urls.push(...as2.urls); console.log('強化の素材のページ', addAugMats({ items, esc, BASE, SITE, pageHtml: au.pageHtml, catOf, cats: ALL_CATS.map(([k, ja]) => [k, ja]) }));
console.log('オーグメントの逆引き', as2.count, '品・', as2.stats, '種類');
const gu = writeGuild({ items, head, foot, esc, BASE, ORIGIN, SITE, SITE_SHORT, VER, tile, lsb, hasPage: id => equipById.has(id) || more.itemCatOf.has(id) });
console.log('ギルドの納品', gu.count);
const lk = writeLooks();
console.log('見た目で探す', lk.count, '通り', lk.urls.length, 'ページ');
const ls = writeLookSeries();
console.log('見た目をシリーズで', ls.count, 'シリーズ', ls.urls.length, 'ページ');
fs.writeFileSync(path.join(SITE, 'index.html'), head(`${SITE_NAME}｜装備の検索と一覧・アイテム・魔法・ミッション`,
  `FF11の日本語データベース（FF11 database）。装備${equip.length.toLocaleString()}件を部位・武器・ジョブごとの一覧で見比べ、ヘイストやファストキャストなどの性能でも検索。バージョンアップごとの新装備も毎日自動で更新（${asof.note}）。`, `${ORIGIN}/`)
  + `<main class="wide home">
<section class="hero"><h1>FF11の装備・アイテム・魔法を、一覧でざっと見比べる</h1>
<form class="hfind big" action="${BASE}find.html" method="get" role="search"><span class="hf-ic" aria-hidden="true"></span><input name="q" type="search" placeholder="名前で探す　例：ニャメ、モグスーツ、ケアル、プロマシア" autocomplete="off" aria-label="名前で探す"><button type="submit">探す</button>
<div class="hf-ex"><span>例：</span><a href="${BASE}find.html?q=%E3%83%8B%E3%83%A3%E3%83%A1" data-q="ニャメ">ニャメ</a><a href="${BASE}find.html?q=%E3%83%95%E3%82%A7%E3%82%A4%E3%82%B9" data-q="フェイス">フェイス</a><a href="${BASE}find.html?q=%E7%99%BD%E9%AD%94%E6%B3%95%20%E3%82%B1%E3%82%A2%E3%83%AB" data-q="白魔法 ケアル">白魔法 ケアル</a><a href="${BASE}find.html?q=%E3%83%97%E3%83%AD%E3%83%9E%E3%82%B7%E3%82%A2" data-q="プロマシア">プロマシア</a><a href="${BASE}find.html?q=%E3%83%88%E3%83%A9%E3%83%90%E3%83%BC%E3%82%B5%E3%83%BC" data-q="トラバーサー">トラバーサー</a><span class="hf-n">装備・アイテム・魔法・称号・クエスト・お店・モンスターなど約5万件。ひらがな・英語でもOK</span></div><div class="hf-ex"><span>はじめて・久しぶりの人：</span><a href="${BASE}start.html">何から始めるか</a><a href="${BASE}start.html#back">戻った時に見る所</a><a href="${BASE}level.html">レベル上げの場所</a><a href="${BASE}genkai.html">限界突破</a><a href="${BASE}mission/index.html#start">ミッションの順番</a></div>${se.home}</form>
<p>装備${equip.length.toLocaleString()}件・アイテム${more.counts.items.toLocaleString()}件・だいじなもの${more.counts.ki.toLocaleString()}件・魔法${more.counts.spells}件・WS${more.counts.ws}件・アビリティ${more.counts.ab}件・クエスト${qs2.counts.quests}件・ミッション${qs2.counts.missions}件。装備は部位・武器の種類・ジョブごとに、IL・Lvの帯で並べています。装備できるジョブは22ジョブを1行で、性能はゲーム内の表記のまま。毎日、最新のデータを取り込んでいます（<b>${esc(asof.note)}</b>）。</p></section>
<section class="box guide" id="guide"><h2>このサイトの使い方</h2>
<ul>
<li><b>名前がわかる時</b>：上の「名前で探す」に名前の一部を入れます。ひらがな・英語でも出ます。</li>
<li><b>部位や武器で見比べたい時</b>：下の「<a href="#armor">防具</a>」「<a href="#weapon">武器</a>」の一覧で、IL・Lvの帯ごとに並んだ装備を見比べます。自分のジョブで絞るなら「<a href="#job">ジョブ別</a>」から入るのが近道です。</li>
<li><b>コンテンツやシリーズで探したい時</b>：「<a href="${BASE}gear/index.html">装備をまとめて探す</a>」で、ソーティ・オーメン・アンバスケードなど手に入るコンテンツごと、ニャメなどの防具のシリーズごとに、性能つきで並べて見られます。</li>
<li><b>性能で選びたい時</b>：「<a href="${BASE}search.html?cat=${ARMOR_CATS.map(([k]) => k).join(',')}">性能で探す</a>」（<a href="#armor">よく使う絞り込み</a>もあります）で、ヘイスト・ファストキャスト・ストアTPなどの値が大きい順に並べられます。気になる装備の「比べる」を押すと、性能を横に並べて見比べられます。数字は装備そのものの値で、オーグメント・セット効果・条件付き（○○時）の性能は入りません。</li>
<li><b>実際のセットの組み方を知りたい時</b>：姉妹ブログ「<a href="https://ff11ikou.blog.fc2.com/">【 FF11 】いこう！ の実験＆実用メモ帳</a>」のジョブ別の装備の記事に、場面ごとのセットと選んだ理由を書いています。装備のページには、その装備を使っているセットと記事へのリンクが出ます。</li>
</ul>
<p class="note"><b>データの元と更新</b>：名前・性能の文は、ゲーム内の表記を有志がまとめた公開データから取り込み、性能の内訳は機械で分けています。入手方法・一部のNM・クエストは外のウィキ FFXIclopedia（CC BY-SA 3.0）から足した物で、※印を付けています。毎朝5時ごろに自動で取り込み直すので、元のデータに新しい装備が入れば翌朝には並びます。敵が落とす物の出やすさは目安で、正確なドロップ率は載せていません。足したページ・データや直した所は「<a href="${BASE}changes.html">更新履歴</a>」に並べています。くわしくは「<a href="${BASE}about.html">このサイトについて</a>」、誤りは「<a href="${BASE}report.html">要望・修正・改善を送る</a>」からどうぞ。</p></section>
<section class="box latest" id="new"><h2>最新の新装備・新アイテム <a class="all" href="${BASE}new.html">バージョンアップごとの一覧へ</a></h2>
${updates.slice(0, 2).map(u => updateBlock(u, false)).join('')}</section>
<section class="box" id="job"><h2>ジョブ別</h2><div class="tiles small">${JOB_LIST.map(j => tile(`${BASE}job/${j.ens.toLowerCase()}.html`, j.ja, equip.filter(e => (e.it.jobs || 0) & (1 << j.id)).length, j.jas, 'j')).join('')}</div></section>
<section class="box" id="weapon"><h2>武器（種類ごと）</h2><div class="tiles">${tile(`${BASE}search.html?cat=${WEAPON_CATS.filter(([k]) => catCount.get(k)).map(([k]) => k).join(',')}`, '性能で探す', WEAPON_CATS.reduce((a, [k]) => a + (catCount.get(k) || 0), 0), '探', 'w hot')}${tile(`${BASE}gear/index.html#content`, 'コンテンツ別', ge.count, '戦', 'w hot').replace('件</span>', '種</span>')}${WEAPON_CATS.filter(([k]) => catCount.get(k)).map(([k, ja]) => tile(`${BASE}list/${k}.html`, ja, catCount.get(k), ICON[k], 'w')).join('')}${rm.count ? tile(`${BASE}rema.html`, 'レリック・ミシック・エンピリアン', rm.count, '★', 'w') : ''}</div></section>
<section class="box" id="armor"><h2>防具（部位ごと）</h2><div class="tiles">${tile(`${BASE}search.html?cat=${ARMOR_CATS.map(([k]) => k).join(',')}`, '性能で探す', ARMOR_CATS.reduce((a, [k]) => a + (catCount.get(k) || 0), 0), '探', 'hot')}${tile(`${BASE}gear/index.html#content`, 'コンテンツ別', ge.count, '戦', 'hot').replace('件</span>', '種</span>')}${tile(`${BASE}gear/index.html#series`, 'シリーズ別', ge.series, '式', 'hot').replace('件</span>', 'シリーズ</span>')}${ARMOR_CATS.map(([k, ja]) => tile(`${BASE}list/${k}.html`, ja, catCount.get(k) || 0, ICON[k])).join('')}${js.count ? tile(`${BASE}jobsets.html`, 'AF・レリック・エンピ装束', js.count, '◆') : ''}${od.count ? tile(`${BASE}odyssey.html`, 'オデシーの装備', od.count, '◎') : ''}</div>
<div class="quick"><b>性能で探す・よく使う：</b>${QUICK.map(([label, q]) => `<a href="${BASE}search.html?${q}">${esc(label)}</a>`).join('')}</div><details class="abmore"><summary>性能ごとの装備一覧（${stp.urls.length - pts.urls.length}種・部位別の上位とジョブ別の合計）</summary>${statNav(BASE, esc)}</details>${petNav(BASE, esc)}</section>
${homeSec(more.home, 'items')}
${sy.home.replace(/<\/div><\/section>\s*$/, tile(`${BASE}sell.html`, '店に売ると高い物（金策）', slh.count, '売', 'sy hot') + tile(`${BASE}synth/skillup-wood.html`, 'スキル上げ（お店の素材だけ）', sku.count, '上', 'sy') + tile(`${BASE}synth/desynth.html`, '合成分解', syx.desynth, '分', 'sy') + tile(`${BASE}synth/special.html`, '合成の特殊技法', syx.special, '技', 'sy') + syn.home + fi.home + gu.home + '</div></section>')}
${homeSec(more.home, 'ki')}
${homeSec(more.home, 'magic')}
<section class="box" id="ws"><h2>スキル・成長性</h2><div class="tiles">${[
  ['ws/index.html', 'ウェポンスキル', more.counts.ws, '技'], ['mb.html', '連携とマジックバースト', 29, '連'], ['traits.html', 'ジョブ特性', ex.counts.traits, '特'], ['ability/index.html', 'アビリティ', more.counts.ab, '能'],
  ['merits.html', 'メリットポイント', ex.counts.merits, 'メ'], ['jobpoints.html', 'ジョブポイント', ex.counts.jp, 'JP'], ['trust-ascend.html', 'フェイスアセンド', asc.count, '盟'], ['mounts.html', 'マウント', ex.counts.mounts, '騎'],
].map(([u, ja, n, ic]) => tile(`${BASE}${u}`, ja, n || 0, ic, 'w')).join('')}</div></section>
${qs2.home}
${mp.home}
${groupMore(ex.home.replace(/<a class="tile[^"]*" href="[^"]*\/(merits|jobpoints|traits)\.html">.*?<\/a>/g, '').replace('</div></section>', tile(`${BASE}start.html`, 'はじめての人・復帰した人の道しるべ', sg.count, '道', 'ex hot') + tile(`${BASE}daily.html`, '日課・週課のまとめ', dl.count, '課', 'ex') + tile(`${BASE}gobbie.html`, 'ゴブリンの不思議箱とダイヤルキー', gb.count, '箱', 'ex') + tile(`${BASE}worldtransfer.html`, 'ワールド移転のやり方と料金', wt.count, '転', 'ex') + tile(`${BASE}basics.html`, '所属国・モグハウス・持ち物の基本', bsc.count, '基', 'ex hot') + tile(`${BASE}social.html`, '人と遊ぶ時の操作', soc.count, '話', 'ex hot') + tile(`${BASE}glossary.html`, '用語と略語の一覧', gl.count, '語', 'ex hot') + tile(`${BASE}config.html`, 'コンフィグ（設定）の項目まとめ', cf.count, '設', 'ex') + tile(`${BASE}commands.html`, 'テキストコマンド', cm.count, '／', 'ex hot') + (ct.count ? tile(`${BASE}contents.html`, 'バトルコンテンツの入口', ct.count, '戦', 'ex') : '') + (wp.count ? tile(`${BASE}warps.html`, 'ホームポイントとサバイバルガイド', wp.count, '跳', 'ex') : '') + tile(`${BASE}time.html`, '曜日と時間・月齢', tm.count, '時', 'ex') + tile(`${BASE}currency.html`, '旧貨幣・ログインポイント・同盟戦績', cu.count, '貨', 'ex') + (dg.count ? tile(`${BASE}dig.html`, 'チョコボの穴掘り', dg.count, '掘', 'ex') : '') + tile(`${BASE}chocobo.html`, 'チョコボ育成', ra.count, '育', 'ex') + tile(`${BASE}season.html`, '季節のイベント', se.count, '季', 'ex') + tile(`${BASE}fame.html`, '名声の上げ方と名声ランク', fa.count, '名', 'ex') + tile(`${BASE}caps.html`, '能力の上限（キャップ）', cp.count, '限', 'ex') + tile(`${BASE}subjob.html`, 'サポートジョブ・ジョブの取り方', sj.count, '副', 'ex') + tile(`${BASE}travel.html`, '移動手段とワープのまとめ', tv.count, '移', 'ex') + tile(`${BASE}storage.html`, '収納の種類と増やし方', sto.count, '納', 'ex') + tile(`${BASE}trust.html`, 'フェイスの呼べる数と使い方', tg.count, '盟', 'ex') + tile(`${BASE}exp.html`, 'レベル上げと経験値', xp.count, '経', 'ex') + tile(`${BASE}skill.html`, 'スキルの上限とスキル上げ', sk.count, '技', 'ex') + tile(`${BASE}status.html`, '状態異常の効果と治し方', st.count, '治', 'ex') + tile(`${BASE}genkai.html`, '限界突破クエスト（レベル上限）', gk.count, '破', 'ex') + au.home + lk.home + ls.home + (hd.weather ? tile(`${BASE}weather.html`, '天候が出やすいエリア', hd.weather, '天', 'ex') : '') + (hd.helm ? tile(`${BASE}helm.html`, '採集で取れる物（伐採・採掘ほか）', hd.helm, '採', 'ex') : '') + (hd.garden ? tile(`${BASE}garden.html`, '栽培で取れる物', hd.garden, '栽', 'ex') : '') + (hd.steal ? tile(`${BASE}steal.html`, 'ぬすむで取れる物', hd.steal, '盗', 'ex') : '') + (hd.lot ? tile(`${BASE}nm-lottery.html`, '抽選で湧くNM（PH・確率）', hd.lot, 'NM', 'ex') : '') + (hd.special ? tile(`${BASE}nm-special.html`, '天候・月・時間で出るNM', hd.special, '天', 'ex') : '') + (hd.roe ? tile(`${BASE}roe-nm.html`, 'エミネンスで倒すNM', hd.roe, 'エ', 'ex') : '') + '</div></section>'))}
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot);


// このサイトについて（運営者・データ・プライバシーポリシー・お問い合わせ）
fs.writeFileSync(path.join(SITE, 'about.html'), head(`このサイトについて｜${SITE_SHORT}`, 'ヴァナDB（FF11 装備データベース）の運営者・データの出典・プライバシーポリシー・お問い合わせ。', `${ORIGIN}/about.html`)
  + `<main class="item"><h1>このサイトについて</h1>
<p>ヴァナDBは、ファイナルファンタジーXI（FF11）の装備を、ジョブ・部位・性能で絞り込んで比べられる日本語のデータベースです。毎日、最新のデータを取り込んで作り直しています（今は${esc(asof.note)}）。</p>
<h2>運営者</h2><p>FF11のブログ「<a href="https://ff11ikou.blog.fc2.com/">【 FF11 】いこう！ の実験＆実用メモ帳</a>」の運営者が、個人で運営しています。株式会社スクウェア・エニックスとは関係ありません。</p>
<h2>データについて</h2><p>装備の名前・性能の文は、ゲーム内の表記を有志がまとめて公開しているデータから取り込んでいます（出典と利用条件は下の「出典と利用条件」にまとめています）。性能の内訳と絞り込みは、その文を機械で分けた物です。条件付きの性能（潜在能力など）とオーグメントは、絞り込みに含めていません。アイテム・装備のページの「入手方法」の欄と錬成のレシピは、外のウィキ <a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>（<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）から集めた物で、名前とよく出る説明の文を機械で日本語にしています。固有の名前は、公式の日本語が確かめられた物だけを訳し、確かめられない物は英語のままにしています。オデシーやソーティなどのコンテンツは、入り方・敵・戦利品・交換品を「進め方」のページにまとめています（<a href="${BASE}contents.html">バトルコンテンツの一覧</a>から開けます）。敵が落とす物の出やすさは公開データからの目安で、正確なドロップ率や使い心地のように、遊んで確かめる情報は載せていません。誤りがあれば、下のお問い合わせから教えてください。</p>
<h3 id="sources">出典と利用条件</h3><ul>
<li>装備・アイテムの名前と性能の文：有志が公開しているゲームデータ（BSD 3-Clause）</li>
<li>ドロップ・ぬすむ・お店・合成・採集・オーグメント・見た目が同じ装備など：有志が公開しているサーバー再現データ（GPL-3.0）。モンスター名は英語のまま、出やすさは目安です。</li>
<li>クエスト・ミッションの一覧（名前・場所・NPC・条件・報酬）：有志が公開している日本語のクエスト一覧データ（GPL-3.0）</li>
<li>※印の入手方法・オデシー・Nolan・ユニティ・Oboro・Benjamien・Heemo-Weemo・錬成で強化する装備とジョブピアス・アビセアの討伐証の防具・レリック装束・鍵の箱などで出る古い装備のオーグメント・錬成のレシピ・一部のNM・クエストの補足・シナジー・釣り・モンスター飼育（照合と、店に並ぶ品）：<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>（<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）。この部分は同じ CC BY-SA 3.0 で使えます。</li>
<li>ミッションの進め方（行く場所・座標・相手）、モグガーデンとモンスター飼育の内容、オーグメントの値の一部（元データに値が無い首の装備やジョブマント・Nolanで強化する免罪装備・Oboro製ジョブ専用装備・スカームの武器と防具・七宝で付ける七支公の装備・リンバスの免罪防具とアウゲー武器・醴泉島の装備・アルビオン・スカームの装備・シニスターレインの報酬・幻光結晶のジョブのマント・レリック装束+2・リンバスの装備・メイジャンの試練の武器・追加シナリオの防具・「とある契約」の武器など、値が違った所）：<a href="https://wiki.ffo.jp/" rel="noopener" target="_blank">FF11用語辞典</a>。転載・改変・引用が自由な文章として公開されている物で、この部分も同じ条件で使えます。</li>
<li>テキストコマンドの説明：公式のゲームマニュアルを手本に、自分の言葉で書いています。用語の説明の一部は FF11用語辞典を確かめて書き、ページに出典を付けています。NMの名前のカタカナの読みも、FF11用語辞典の記事名の読みからです。</li>
<li>各ページの「くわしく見る」の外のサイト（FF11用語辞典・BG Wiki・FFXIAH）は、リンクだけで記事の中身は取り込んでいません（FF11用語辞典は、上に書いたオーグメントの値などを除く）。</li>
<li><a href="https://www.bg-wiki.com/" rel="noopener" target="_blank">BG Wiki</a>（<a href="https://creativecommons.org/licenses/by-nc-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-NC-SA 3.0</a>）は、ほかの資料で得た数字が合っているかの照合とリンクにだけ使い、文・表・一覧は写していません（例外は、短勁の防御無視のTP2000の値1つです）。</li>
</ul>
<details><summary>名前・性能の文のデータのライセンス（BSD 3-Clause）</summary><pre style="white-space:pre-wrap;font-size:.8em">Copyright © 2014 Windower Team
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
* Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
* Neither the name of the {organization} nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.</pre></details>
<h2>プライバシーポリシー</h2>
<p>当サイトは、第三者配信の広告サービス「Google アドセンス」を利用しています。広告配信事業者は、ユーザーの興味に応じた広告を表示するために Cookie を使用することがあります。Cookie を無効にする方法や Google アドセンスについては、<a href="https://policies.google.com/technologies/ads?hl=ja" rel="noopener">広告 – ポリシーと規約 – Google</a> をご覧ください。パーソナライズ広告は <a href="https://adssettings.google.com/" rel="noopener">広告設定</a> で無効にできます。</p>
<p>Google などの第三者配信事業者は、Cookie を使って、ユーザーがこのサイトやほかのサイトに過去にアクセスした情報に基づく広告を配信します。Google が広告 Cookie を使うことで、Google とそのパートナーは、このサイトやほかのサイトへのアクセス情報に基づいて、適切な広告を表示できます。Google 以外の第三者配信事業者がパーソナライズ広告に使う Cookie は、<a href="https://optout.aboutads.info/" rel="noopener">aboutads.info</a>（英語）で無効にできる物があります。</p>
<p>当サイトは、アクセスの傾向を知るために Google のアクセス解析ツール「Google アナリティクス」を利用しています。Google アナリティクスはデータの収集のために Cookie を使用します。このデータは匿名で収集されており、個人を特定するものではありません。この機能は Cookie を無効にすることで収集を拒否できます。詳しくは <a href="https://marketingplatform.google.com/about/analytics/terms/jp/" rel="noopener">Google アナリティクス利用規約</a> と <a href="https://policies.google.com/technologies/partner-sites?hl=ja" rel="noopener">Google のサービスを使用するサイトやアプリから収集した情報の Google による使用</a> をご覧ください。</p>
<p>当サイトは、Amazon.co.jp を宣伝しリンクすることによってサイトが紹介料を獲得できる手段を提供することを目的に設定されたアフィリエイトプログラムである、Amazon アソシエイト・プログラムの参加者です（姉妹ブログを含みます）。</p>
<h2>免責事項</h2><p>掲載している情報はできる限り正確にしていますが、正しさを保証するものではありません。当サイトの情報で生じた損害について、責任を負いかねます。</p>
<h2>お問い合わせ</h2><p>ほしい機能・ページの要望、データの修正、使いにくい所の改善は「<a href="${BASE}report.html">要望・修正・改善を送る</a>」からどうぞ（名前なしで送れます。受け付けた物と対応は同じページで見られます）。それ以外のご連絡は、姉妹ブログ「<a href="https://ff11ikou.blog.fc2.com/">【 FF11 】いこう！ の実験＆実用メモ帳</a>」の上のメニューにある「Contact」からお願いします。</p>
<h2>著作権</h2><p>FINAL FANTASY XI © SQUARE ENIX CO., LTD. All Rights Reserved. 記載されている会社名・製品名・システム名などは、各社の商標または登録商標です。</p>
</main>` + foot);
// 誤り・要望の窓口と、受け付けた物の一覧（12/4 ボス「不具合報告や問い合わせ用のページ…要望も含めてな」。src/reports.json・Addness da4b2e9c）
{
  const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'reports.json'), 'utf8'));
  const items = (R.items || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const cnt = s => items.filter(x => x.status === s).length;
  const row = x => `<div class="r"><div class="c-dt">${esc(x.date || '')}</div><div class="c-kd">${esc(x.kind || '')}</div><div class="c-n">${esc(x.summary || '')}${x.page ? `<small><a href="${BASE}${esc(String(x.page).replace(/^\//, ''))}">${esc(x.page)}</a></small>` : ''}</div><div class="c-st"><span class="st st-${x.status === '対応済み' ? 'ok' : x.status === '見送り' ? 'no' : 'wip'}">${esc(x.status || '検討中')}</span>${x.note ? `<small>${esc(x.note)}</small>` : ''}</div></div>`;
  const send = R.form
    ? `<p><a class="rpbtn" id="rpgo" href="${esc(R.form)}" rel="noopener" target="_blank">フォームを開いて送る</a></p><p class="note" id="rpfrom" hidden></p>
<script>(function(){var p=new URLSearchParams(location.search).get('p')||'';try{var r=document.referrer;if(!p&&r&&new URL(r).origin===location.origin&&!/\\/report\\.html/.test(r))p=new URL(r).pathname;}catch(e){}if(!p)return;var a=document.getElementById('rpgo'),u=new URL(a.href);${R.entry ? `u.searchParams.set('usp','pp_url');u.searchParams.set(${JSON.stringify(R.entry)},location.origin+p);a.href=u.toString();` : ''}var f=document.getElementById('rpfrom');f.textContent='さっき見ていたページ（'+p+'）について送れます。';f.hidden=false;})();</script>`
    : `<p class="note">送る所を準備しています。急ぎの時は、姉妹ブログ「<a href="https://ff11ikou.blog.fc2.com/">【 FF11 】いこう！ の実験＆実用メモ帳</a>」の上のメニューの「Contact」からどうぞ。</p>`;
  fs.writeFileSync(path.join(SITE, 'report.html'), head(`要望・修正・改善を送る｜${SITE_SHORT}`, 'ヴァナDBへの要望（ほしい機能・ページ）、修正（データの間違い・動かない所）、改善（使いにくい所）を送る窓口。受け付けた物と対応（対応済み・検討中・見送り）も一覧で見られます。', `${ORIGIN}/report.html`)
    + `<main class="item"><h1>要望・修正・改善を送る</h1>
<p>次のような声を、名前なしで送れます。送られた物は運営が読み、直す・作るを決めて、このページの一覧に載せます。</p>
<ul><li><b>要望</b>：「こんな絞り込みがほしい」「このページもほしい」</li><li><b>修正</b>：名前・性能・入手方法・${mi('地図', 'エリア')}などのデータが違う、ボタンが動かない</li><li><b>改善</b>：見にくい・探しにくい・スマホで使いにくい</li></ul>
<p class="note">送る時に分かると早い物：どのページか（このページの前に見ていたページは自動で入ります）・何が違うか・正しい情報の出典（ゲーム内の表記、公式のお知らせなど）。返事が要る場合は連絡先を書いてください（一覧には載せません）。</p>
${send}
${items.length ? `<h2>受け付けた報告・要望 <span class="cnt">${items.length}件</span></h2>` : ''}
${items.length ? `<p class="note">対応済み ${cnt('対応済み')}件・検討中 ${cnt('検討中')}件・見送り ${cnt('見送り')}件</p><div class="tbl reports"><div class="r h"><div class="c-dt">受付</div><div class="c-kd">種類</div><div class="c-n">中身</div><div class="c-st">対応</div></div>${items.map(row).join('')}</div>` : ''}
</main>` + foot);
}
// 更新履歴（git log から・Addness df41a4d5）
const chg = writeChanges({ ROOT, SITE, ORIGIN, BASE, head, foot, SITE_SHORT, esc });
console.log('更新履歴', chg.count, '件', chg.days || 0, '日分', chg.latest || '');
// 見つからないページ（GitHub Pages はどのURLでもこの 404.html を返す）。検索から来て消えたURLを踏んだ人を、名前で探す・一覧へ戻す（12/1）
// 中身の無いページに広告を出さないよう AdSense の読み込みは外し、検索にも載せない
fs.writeFileSync(path.join(SITE, '404.html'), head(`ページが見つかりません｜${SITE_SHORT}`, 'お探しのページは見つかりませんでした。名前で探すか、一覧からたどってください。', '')
  .replace(/<script async src="https:\/\/pagead2[^>]*><\/script>/, '').replace('<head>', '<head>\n<meta name="robots" content="noindex">')
  + `<main class="item"><h1>ページが見つかりません</h1>
<p>お探しのページ（<code id="nf-path"></code>）は見つかりませんでした。URLが変わったか、データの更新で無くなった可能性があります。</p>
<h2>名前で探す</h2>
<form action="${BASE}find.html" method="get" role="search"><input name="q" type="search" placeholder="装備・アイテム・魔法・クエストの名前" aria-label="名前で探す" style="width:min(100%,22em)"> <button type="submit">探す</button></form>
<h2>一覧からたどる</h2>
<ul><li><a href="${BASE}">トップ（部位・武器・ジョブごとの一覧）</a></li><li><a href="${BASE}search.html">性能で探す（ヘイスト・ファストキャストなど）</a></li><li><a href="${BASE}new.html">新装備・新アイテム</a></li><li><a href="${BASE}#quest">ミッション・クエスト</a></li><li><a href="${BASE}#map">${AREA}</a></li></ul>
<script>document.getElementById('nf-path').textContent=decodeURIComponent(location.pathname);</script>
</main>` + foot);
// IndexNow（Bing などへ、変わったページの住所を知らせる・2026-12-26 ボス「やっといて」）。鍵は公開して持ち主を示す物で、秘密ではない
fs.writeFileSync(path.join(SITE, INDEXNOW_KEY + '.txt'), INDEXNOW_KEY);
fs.writeFileSync(path.join(SITE, 'ads.txt'),`google.com, ${ADSENSE.replace('ca-', '')}, DIRECT, f08c47fec0942fa0
`);

writeItemPages();
const fd = writeFind({ gearFind: ge.find, ROOT, SITE, ORIGIN, head, foot, SITE_SHORT, BASE, VER, mobsData, mobName, yomi: await makeYomi(ROOT) }); // yomi＝漢字の名前の読み（npm ci で kuromoji を入れておく）
console.log('名前で探す', fd.count, Object.entries(fd.counts).map(([k, n]) => k + ' ' + n).join('・'));
// 歯止め：名前で探すの件数が、種類ごとに src/find_min.json の線（前に数えた件数の9割）より減ったら止めて公開しない
// （元データの形が変わって一覧が空になった・読み方がずれた時に、検索から黙って消えるのを防ぐ。2026-12-15）
{ const minF = path.join(ROOT, 'src', 'find_min.json');
  if (fs.existsSync(minF)) {
    const MIN = JSON.parse(fs.readFileSync(minF, 'utf8')), bad = [];
    for (const [k0, n] of Object.entries(MIN.kinds || {})) { const k = k0 === '地図' ? AREA : k0; if ((fd.counts[k] || 0) < n) bad.push(`${k} ${fd.counts[k] || 0}（線 ${n}）`); }
    if (fd.count < (MIN.total || 0)) bad.push(`合計 ${fd.count}（線 ${MIN.total}）`);
    if (bad.length) { console.error('歯止め：名前で探すの件数が減った → 公開しない：' + bad.join('、')); process.exit(1); }
    console.log('歯止め：名前で探す 種類 ' + Object.keys(MIN.kinds || {}).length + ' とも線の上');
  } }
{ // 装備のページ（build）と装備以外のページ（more）で別々に数えている
  const a = _obt ? _obt.trStat() : [0, 0], b = more.obtStat ? more.obtStat() : [0, 0];
  console.log('入手方法の訳', `${a[0] + b[0]} / ${a[1] + b[1]}`, `（装備 ${a[0]} / ${a[1]}・装備以外 ${b[0]} / ${b[1]}）`);
}

// 検索エンジン向け
fs.writeFileSync(path.join(SITE, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`);
fillQuestInfo({ SITE });
retitle({ SITE }); // 装備以外の品の題名を、出来上がった中身に合わせる（2026-12-26）
// サイトマップは種類ごとに分け、sitemap.xml はその索引（Search Console で種類ごとの登録率を見るため・12/1）
{
  const gearUrls = equip.map(e => `${ORIGIN}/item/${e.id}.html`);
  const gearSet = new Set(gearUrls);
  // 検索に載せるアイテムを絞る（noindex,follow・サイトマップからも外す。ページとサイト内リンク・名前で探すは残す・12/17 a4923878）
  // 12/1の基準（700字未満・入手方法なし）は、入手方法を全品に足した日に効かなくなっていたので作り直した。残す物：
  //  ・検索で表示された実績がある（src/search_keep.json）
  //  ・ブログの装備セットで使っている装備（12/25。「短い装備」で外れていた約半分が、名前で一番探されている物だった）
  //  ・装備：1,500字以上。ただし「＋1・＋2…」は、同じ部位に元の名前のページがあれば元だけ
  //  ・装備以外：700字以上、または作る・使う・納品・食べるなど探される用途の節がある
  //  ・同じ名前・同じ種類のページは、一番くわしい1つだけ
  //  似た物と比べる表（id="like"）は字数に数えない（似た表が並ぶページを検索に増やさない・12/25）。揃える効果（id="combo"・src/setfx.mjs）も同じ
  const thinSet = new Set();
  {
    const keep = new Set(JSON.parse(fs.readFileSync(new URL('./search_keep.json', import.meta.url), 'utf8')).ids);
    const USE = /^(作り方|使い道|ギルドに納品|食事の効果|チョコボ育成|この巻物)/;
    const pages = [];
    for (const u of new Set([...gearUrls, ...more.urls])) {
      const m = u.match(/\/item\/(\d+)\.html$/); if (!m) continue;
      const f = path.join(SITE, 'item', `${m[1]}.html`); if (!fs.existsSync(f)) continue;
      const h = fs.readFileSync(f, 'utf8');
      const body = ((h.match(/<main[^>]*>([\s\S]*?)<\/main>/) || [])[1] || '').replace(/<h2 id="like">[\s\S]*?(?=<h2|$)/, '').replace(/<!--(how|sim2)-->[\s\S]*?<!--\/\1-->/g, '').replace(/<h2 id="combo">[\s\S]*?<!--\/combo-->/, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
      const [nm = '', cat = ''] = ((h.match(/<title>([^<]*)/) || [])[1] || '').split('｜');
      const name = nm.replace(/の(?:入手方法|作り方|使い道)(?:・(?:作り方|使い道))*$/, '').replace(/（No\.\d+）/, '').trim(); // 題名の「の入手方法・作り方・使い道」（more.mjs）は品名ではない
      pages.push({ u, f, h, id: +m[1], gear: gearSet.has(u), len: body.length + [...h.matchAll(/<!--n(\d+)-->/g)].reduce((a, x) => a + +x[1], 0) + h.split('・日本語に訳して使用。').slice(1).length * NOTE_CUT, cat, name, base: name.replace(/[+＋]\d+$/, '').trim(), use: [...h.matchAll(/<h2[^>]*>([^<]*)/g)].some(x => USE.test(x[1])), set: h.includes('class="box blogsets"') });
    }
    const best = new Map();
    for (const p of pages) { const k = p.name + '|' + p.cat; if (!best.has(k) || p.len > best.get(k).len) best.set(k, p); }
    const why = {};
    for (const p of pages) {
      const w = keep.has(p.id) ? ''
        : femTwin.has(p.id) ? '男女違い'
        : best.get(p.name + '|' + p.cat) !== p ? '同名の重複'
        : /^(?:闇の[面胴手脚足]具|[面胴手脚足]具の破片)：/.test(p.name) ? 'ジョブ違いの破片' // 220品がジョブの字以外ほぼ同じ（12/26）
        : p.set ? '' // ブログの装備セットで実際に使っている装備は、性能の文が短くても探されるので残す（耳・指・背など・12/25）
        : p.gear ? (p.base !== p.name && best.has(p.base + '|' + p.cat) ? '＋N違い' : p.len < 1500 ? '短い装備' : '')
        : p.len >= 700 || p.use ? '' : '短いその他';
      if (!w) continue;
      why[w] = (why[w] || 0) + 1;
      fs.writeFileSync(p.f, p.h.replace('<head>', '<head>\n<meta name="robots" content="noindex,follow">'));
      thinSet.add(p.u);
    }
    console.log('検索から外したアイテム', thinSet.size, '/', pages.length, JSON.stringify(why));
    // 歯止め：データの変化で外れすぎた・外れなくなった時に気づけるように、割合が大きく動いたら公開しない
    const rate = thinSet.size / pages.length;
    if (rate < 0.3 || rate > 0.7) throw new Error(`検索から外すアイテムの割合が想定外（${(rate * 100).toFixed(0)}%）。条件かデータを確かめる`);
  }
  // 魔法：プレイヤーが覚えられず（敵専用・使われていない段）、中身が300字に満たないページは検索に載せない（12/25）。中身が増えれば自動で戻る
  { let n = 0; const keepS = u => { const f = path.join(SITE, u.slice(ORIGIN.length + 1)), h = fs.readFileSync(f, 'utf8'), t = ((h.match(/<main[^>]*>([\s\S]*?)<\/main>/) || [])[1] || '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
      if (t.length >= 300 || !/覚えるジョブとLv<\/span><span class="lvs"><span class="nl">—/.test(h)) return; fs.writeFileSync(f, h.replace('<head>', '<head>\n<meta name="robots" content="noindex,follow">')); thinSet.add(u); n++; };
    for (const u of new Set(more.urls)) if (/\/spell\/\d+\.html$/.test(u)) keepS(u); console.log('検索から外した魔法', n); if (n > 100) throw new Error('検索から外す魔法が多すぎる ' + n); }
  // エリア：地図の画像を外した後、そのエリアだけの中身が300字に満たないページは検索に載せない（2026-12-26・src/mapimg.mjs）。中身が増えれば自動で戻る
  // 数えない物：パンくず・注記・どのページにもある「できること」・同じ地方のほかのエリアの名前
  if (!MAP_IMG) { const thin = []; for (const u of new Set(mp.urls)) { const f = path.join(SITE, u.slice(ORIGIN.length + 1)), h = fs.readFileSync(f, 'utf8'), t = ((h.match(/<main[^>]*>([\s\S]*?)<\/main>/) || [])[1] || '').replace(/<p class="(?:crumb|note)">[\s\S]*?<\/p>/g, '').replace(/<h3>(?:このエリアでできること|[^<]*のほかのエリア) [\s\S]*?(?=<h3|<\/section)/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
      if (t.length >= 300) continue; fs.writeFileSync(f, h.replace('<head>', '<head>\n<meta name="robots" content="noindex,follow">')); thinSet.add(u); thin.push(`${((h.match(/<h1>([^<]*)/) || [])[1] || '').trim()}(${u.replace(/.*\/|\.html/g, '')}:${t.length}字)`); }
    console.log('検索から外したエリア', thin.length, '/', mp.urls.length, thin.join('・')); if (thin.length > 60) throw new Error('検索から外すエリアが多すぎる ' + thin.length); }
  const all = [...new Set([`${ORIGIN}/`, `${ORIGIN}/new.html`, `${ORIGIN}/search.html`, `${ORIGIN}/about.html`, ...chg.urls, ...listPages, ...jobPages, ...more.urls, ...qs2.urls, ...ex.urls, ...syx.urls, ...sku.urls, slh.url, cel.url, ins.url, ...vgw.urls, ...hd.urls, ...mp.urls, ...cm.urls, ...asc.urls, ...rm.urls, ...ge.urls, ...ct.urls, ...wp.urls, ...tm.urls, ...cu.urls, ...dg.urls, ...ra.urls, ...se.urls, ...fa.urls, ...cp.urls, ...stp.urls, ...sj.urls, ...tv.urls, ...sto.urls, ...tg.urls, ...sg.urls, ...dl.urls, ...gb.urls, ...wt.urls, ...bsc.urls, ...soc.urls, ...gl.urls, ...cf.urls, ...xp.urls, ...sk.urls, ...st.urls, ...gk.urls, ...od.urls, ...js.urls, ...syn.urls, ...sy.urls, ...fi.urls, ...au.urls, ...gu.urls, ...lk.urls, ...ls.urls, ...fd.urls, ...gearUrls])].filter(u => !thinSet.has(u));
  const groups = new Map();
  for (const u of all) {
    const rel = u.slice(ORIGIN.length + 1);
    const seg = rel.includes('/') ? rel.split('/')[0] : 'pages';
    const key = seg === 'item' ? (gearSet.has(u) ? 'item-gear' : 'item-other') : seg.replace(/[^a-z0-9-]/gi, '_');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(u);
  }
  // 最終更新日（lastmod）：ページ本文（<main>）の指紋を前回の公開分（ORIGIN/lastmod.json）と比べ、変わったページだけ今日の日付にする（12/1）。
  // 毎日の作り直しで全ページが今日にならないよう、本文以外（head・広告・?v=）は比べない。前回分が読めない時（接続の失敗）は lastmod を付けない。
  const lastmod = new Map();
  {
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    let prev = null;
    try {
      const r = await fetch(`${ORIGIN}/lastmod.json?x=${Date.now()}`, { signal: AbortSignal.timeout(30000) });
      if (r.ok) prev = await r.json();
      else if (r.status === 404) prev = {};
    } catch (e) { console.log('前回の lastmod.json が読めない（今回は lastmod を付けない）:', e.message); }
    if (prev) {
      const out = {}, chg = [];
      let changed = 0;
      for (const u of all) {
        const rel = u.slice(ORIGIN.length + 1) || 'index.html';
        const f = path.join(SITE, rel);
        if (!fs.existsSync(f)) continue;
        const h = fs.readFileSync(f, 'utf8');
        const main = (h.match(/<main[^>]*>([\s\S]*?)<\/main>/) || [])[1] ?? h.replace(/<head>[\s\S]*?<\/head>/, '');
        const fp = crypto.createHash('sha1').update(main.replace(/\?v=[\w.-]+/g, '').replace(/\s+/g, ' ')).digest('base64').slice(0, 12);
        const p = prev[rel];
        const d = p && p[0] === fp ? p[1] : today;
        if (!p || p[0] !== fp) { changed++; chg.push(u); }
        out[rel] = [fp, d];
        lastmod.set(u, d);
      }
      const gone = Object.keys(prev).filter(k => !out[k]), lost = gone.filter(k => !fs.existsSync(path.join(SITE, k))); // 前回あって今回無いページを、黙って消さずに出す（2026-12-27）
      console.log(`前回からサイトマップを外れたページ ${gone.length}${gone.length ? `（うちページごと無い ${lost.length}）：${(lost.length ? lost : gone).slice(0, 20).join(' ')}` : ''}`); // 0件の時も出す（出ないと、数えていないのと見分けられない）
      fs.writeFileSync(path.join(SITE, 'lastmod.json'), JSON.stringify(out));
      fs.writeFileSync(path.join(ROOT, 'indexnow.json'), JSON.stringify(Object.keys(prev).length ? chg : [])); // 公開した後に src/indexnow.mjs が送る
      console.log('lastmod：今日変わったページ', changed, '/', lastmod.size);
    }
  }
  for (const f of fs.readdirSync(SITE)) if (/^sitemap-.+\.xml$/.test(f)) fs.unlinkSync(path.join(SITE, f));
  const names = [];
  for (const [key, urls] of [...groups].sort((a, b) => a[0].localeCompare(b[0]))) {
    for (let i = 0; i < urls.length; i += 45000) {
      const name = `sitemap-${key}${i ? '-' + (i / 45000 + 1) : ''}.xml`;
      fs.writeFileSync(path.join(SITE, name), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + urls.slice(i, i + 45000).map(u => `<url><loc>${u}</loc>${lastmod.has(u) ? `<lastmod>${lastmod.get(u)}</lastmod>` : ''}</url>`).join('\n') + '\n</urlset>\n');
      names.push(name);
    }
  }
  fs.writeFileSync(path.join(SITE, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + names.map(n => `<sitemap><loc>${ORIGIN}/${n}</loc></sitemap>`).join('\n') + '\n</sitemapindex>\n');
  console.log('サイトマップ', all.length, '件 /', names.length, 'ファイル:', [...groups].map(([k, v]) => `${k} ${v.length}`).join('・'));
}
// 長い一覧なのに list.js を読んでいないページに足す（名前で絞る欄は list.js が自動で付ける・2026-12-26）。更新日の判定（上）に響かないよう、その後で入れる
{
  const l = ['guild.html', 'sell.html', 'garden.html', 'weather.html', 'nm-lottery.html', 'nm-special.html', 'roe-nm.html', ...['synth', 'stat'].flatMap(d => fs.readdirSync(path.join(SITE, d)).filter(x => /\.html$/.test(x)).map(x => d + '/' + x))]; let n = 0;
  for (const rel of l) { const p = path.join(SITE, rel), h = fs.readFileSync(p, 'utf8'); if (h.includes('list.js?v=') || (h.match(/<div class="r"/g) || []).length < 60 && (h.match(/<tr/g) || []).length < 150) continue; fs.writeFileSync(p, h.replace('</main>', `</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>`)); n++; }
  console.log('絞る欄のために list.js を足したページ', n);
}
// パンくずの構造化データ（BreadcrumbList）：画面の <p class="crumb"> から作り、</head> の前に入れる（検索結果にサイト内の階層を出すため・12/1）
// 途中のリンクの無い段（例「ジョブ別」）は飛ばす。最後の段はそのページ（canonical）。
{
  const unent = s => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
  let n = 0;
  for (const f of walk(SITE)) {
    const h = fs.readFileSync(f, 'utf8');
    if (h.includes('"BreadcrumbList"')) continue;
    const cm = h.match(/<p class="crumb">([\s\S]*?)<\/p>/); const can = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    if (!cm || !can) continue;
    const parts = cm[1].split(' › ');
    const list = [];
    parts.forEach((p, i) => {
      const a = p.match(/<a href="([^"]+)">([\s\S]*?)<\/a>/);
      const name = unent(a ? a[2] : p);
      if (!name) return;
      if (i === parts.length - 1) list.push({ name, item: can });
      else if (a) list.push({ name, item: new URL(a[1], can).href });
    });
    if (list.length < 2) continue;
    const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: x.item })) };
    fs.writeFileSync(f, h.replace('</head>', `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n</head>`));
    n++;
  }
  console.log('パンくずの構造化データ', n, 'ページ');
}
writeJumps(SITE); // 長い品のページとモンスターの系統に、節への目次（2026-12-30）
// 地図の画像があるページには広告を出さない（公式の利用条件に「営利目的は禁止」があるため・2026-12-26 ボス決定・src/mapimg.mjs）
// 検索に載せないページと、探す・送るための画面にも出さない（AdSenseの決まり「コンテンツの少ないページ・操作のための画面には置かない」・12/26）
{
  const NOAD = new Set(['find.html', 'search.html', 'report.html']); let thinN = 0, ads = 0;
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
  let n = 0;
  for (const f of walk(SITE)) {
    const h = fs.readFileSync(f, 'utf8');
    const map = /<(?:img|image)\b[^>]*maps\/img\//.test(h), thin = /<meta name="robots" content="noindex/.test(h) || NOAD.has(path.relative(SITE, f));
    if (!map && !thin) { if (/pagead2/.test(h)) ads++; continue; }
    let o = h.replace(/<script async src="https:\/\/pagead2[^>]*><\/script>/g, '');
    // 地図の画像があるページは、お金を受け取る応援のリンクも外す（同じ条件のため・2026-12-27）
    if (map) { o = o.replace(/<p>役に立ったら <a href="https:\/\/ofuse\.me\/[^"]*"[^>]*>[^<]*<\/a><\/p>\n?/, ''); if (/ofuse\.me/.test(o)) throw new Error('地図のページに応援のリンクが残る ' + f); }
    if (/pagead2|adsbygoogle/.test(o)) throw new Error('地図のページに広告が残る ' + f);
    if (o !== h) { fs.writeFileSync(f, o); if (map) n++; else thinN++; }
  }
  console.log('地図の画像があるので広告を外したページ', n, '・検索に載せない／操作の画面で外したページ', thinN, '・広告が残るページ', ads);
  if (ads < 10000) throw new Error('広告の残るページが少なすぎる ' + ads);
  if (MAP_IMG && n < 200) throw new Error('広告を外したページが少なすぎる ' + n);
}
fs.writeFileSync(path.join(SITE, '.nojekyll'), '');

console.log(`装備 ${equip.length}件 / 性能の種類 ${STATS.length}（ペット ${petCount.size}） / データ ${asof.date}`);
console.log('items.json', (fs.statSync(path.join(SITE, 'items.json')).size / 1024 / 1024).toFixed(2), 'MB');
