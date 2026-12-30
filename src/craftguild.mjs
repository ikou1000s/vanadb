// 合成ギルドの場所・店の営業時間・合成サポート・昇級試験の品 → craftguild.html（2026-12-25・Addness fc1958b6）
// 元：FF11用語辞典の各ギルド（木工 3619・鍛冶 914・彫金 913・織工 1267・革工 3617・骨工 1266・錬金術 1663・調理 3618・漁師 2484）・合成サポート 3564・昇級認定試験 2231・合成ランク返上 26652。
// 照らした物：営業時間は有志の公開データの guild_shops.lua と全部一致、昇級試験の90品と合成サポートの人・時間・料金は guild_master.lua・image_support.lua と FFXIclopedia「Synthesis Image Support」と一致
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';
const RANKS = ['素人', '見習', '徒弟', '下級職人', '名取', '目録', '印可', '高弟', '皆伝', '師範'];
// [合成, 記号, ギルドの名前, ギルドマスター, 上級の人, ふつうの人, 指定生産品の人, 合成セットの人, 場所[エリア, マス目, 店の時間, 合成サポートの人（アトルガン）, 一言], 昇級試験の品, レシピのページ]
const G = [
  ['木工', 'wood', '木工ギルド', 'Cheupirudaux', 'Ulycille', ['Amarefice', 'Ramua'], 'Andreas', 'Luren', [['北サンドリア', 'E-3', '6:00〜21:00', 1], ['アルザビ', 'G-10', '6:00〜21:00', 'Yudi Yolhbi'], ['ギルド桟橋', 'H-8', '5:00〜22:00', 0]], '作業台・メープルテーブル・ハープ・トラベルシエール・ローズワンド・カマン・エボニーワンド・コモード・神代の杖・ベヨビスワンド'],
  ['鍛冶', 'smith', '鍛冶ギルド', 'Mevreauche（北サンドリア）・Ghemp（大工房）', '', [], 'Macuillie（北サンドリア）・Lorena（大工房）', 'Ore Guzzler（北サンドリア）・Esvin（大工房）', [['北サンドリア', 'E-6', '8:00〜23:00', 1, '', ['Pinok-Morok', 'Beadurinc'], 'Greubaque'], ['大工房', 'F-7', '8:00〜23:00', 1, '店は F-8', ['Hugues', 'Romero'], 'Wise Owl'], ['アルザビ', 'H-9', '8:00〜23:00', 'Macici'], ['マウラ', 'G-9', '8:00〜23:00', 0]], 'サイフォス・アスピス・ビルボ・ウォーピック・ミスリルピック・ダークファルシオン・バシニット・バスタードソード・チェラータ・ゴルカリククリ'],
  ['彫金', 'gold', '彫金ギルド', 'Reinberta', 'Fatimah', ['Wulfnoth', 'Ulrike'], 'Ellard', 'Puyutete', [['バストゥーク商業区', 'H-8', '8:00〜23:00', 1], ['アルザビ', 'J-10', '8:00〜23:00', 'Rajaaha'], ['マウラ', 'G-9', '8:00〜23:00', 0]], '銅の髪飾り・黄銅の髪飾り・銀の髪飾り・チェーンゴルゲット・ミスリルリング・ミスリルゴルゲット・ミスリルブレスト・トルク・クリシュマルド・イベイダーピアス'],
  ['裁縫', 'cloth', '織工ギルド', 'Ponono', 'Terude-Harude', ['Nikkoko', 'Anillah'], 'Hauh Colphioh', 'Julissois', [['ウィンダス森の区', 'F-12', '6:00〜21:00', 1], ['アルザビ', 'J-10', '6:00〜21:00', 'Gidappa'], ['セルビナ', 'H-9', '6:00〜21:00', 0]], 'ケープ・コットンケープ・兵児帯・フェザーカラー・ウールブレーサー・レッドケープ・ウールダブレット・シルククローク・羅漢筒袴・スイスケープ'],
  ['革細工', 'leather', '革工ギルド', 'Faulpie', 'Orechiniel', ['Kipopo', 'Tek Lengyon'], 'Alivatand', 'Wolden-Bolden', [['南サンドリア', 'D-8', '3:00〜18:00', 1], ['アルザビ', 'G-11', '', 'Zwaluh']], 'ラビットマント・リザードセスタス・ダルメルマント・マジックベルト・クイルブゥイ・ラプトルジャーキン・バトルブーツ・タイガーグローブ・クァールマスク・ウルジャトラウザ'],
  ['骨細工', 'bone', '骨工ギルド', 'Peshi Yohnts', 'Lih Pituu', ['Ronana', 'Kyaa Taali'], 'Samigo-Pormigo', 'Tergil', [['ウィンダス森の区', 'H-12', '8:00〜23:00', 1], ['アルザビ', 'G-11', '', 'Nudahaal']], 'シェルリング・ボーンリング・ビートルピアス・ホーンリング・カラパスゴルゲット・アストラガルス・ボーンパタ・珊瑚の髪飾り・コーラルバングル・ハイドゥクリング'],
  ['錬金術', 'alchemy', '錬金術ギルド', 'Abd-al-Raziq', 'Azima', ['Titus', 'Sieglinde'], 'Hemewmew', 'Yek Falimeygo', [['バストゥーク鉱山区', 'K-7', '8:00〜23:00', 1], ['アトルガン白門', 'G-5', '8:00〜23:00', 'Sulbahn', 'ふつうの支援は Hadayah・Shahau']], 'にかわ・毒薬・暗闇薬・発火薬・ファイアソード・ハイポーション・アシッドククリ・エクスポーション・ブラッディソード・サイダリング'],
  ['調理', 'cook', '調理ギルド', 'Piketo-Puketo', 'Kipo-Opo', ['Jacodaut', 'Hakeem'], 'Qhum Knaidjn', 'Isanie', [['ウィンダス水の区', '北 E-9', '5:00〜20:00', 1], ['アルザビ', 'J-8', '', 'Numaaf']], 'サーモンサンド・豆のスープ・草粥・ミスラ風山の幸串焼・アップルパイ・ヤグードドリンク・レーズンブレッド・白身魚のシチュー・シーフードシチュー・ダンシングスープ'],
  ['釣り', 'fish', '漁師ギルド', 'Thubu Parohren', 'Panja-Nanja', ['Erabu-Fumulubu', 'Degong'], 'Fennella', '', [['ウィンダス港', 'C-8', '3:00〜18:00', 1], ['セルビナ', '', '3:00〜18:00', 0], ['ビビキー湾', '', '1:00〜18:00', 0], ['アトルガン白門', '', '1:00〜18:00', 'Kemha Flasehp']], '堀ブナ・シュヴァルサーモン・オオナマズ・ググリュートゥーナ・モンケオンケ・ベッフェルマリーン・ブレードフィッシュ・三眼魚・ギガントスキッド・タイガーシャーク'],
];
export function writeCraftGuild({ SITE, DATA, items, hasPage, head, foot, esc, BASE, ORIGIN, SITE_SHORT, VER, tile }) {
  const miss = [], ids = new Map(), zs = new Map();
  for (const [id, it] of items) if (it.ja) { const o = ids.get(it.ja); if (o == null || (!hasPage(o) && hasPage(id))) ids.set(it.ja, id); }
  for (const [id, z] of readLua(path.join(DATA, 'zones.lua'))) if (z.ja && !zs.has(z.ja)) zs.set(z.ja, id);
  const a = (h, t) => `<a href="${BASE}${h}">${t}</a>`;
  const item = n => { const id = ids.get(n); if (id == null) { miss.push(n); return esc(n); } return hasPage(id) ? a(`item/${id}.html`, esc(n)) : esc(n); };
  const zone = n => { const id = zs.get(n); if (id == null) { miss.push(n); return esc(n); } return fs.existsSync(path.join(SITE, 'maps', id + '.html')) ? a(`maps/${id}.html`, esc(n)) : esc(n); };
  const row = (n, v) => `<div class="r"><div class="c-n"><b>${n}</b></div><div class="c-fx">${v}</div></div>`, tbl = (x, y, b) => `<div class="tbl simple2"><div class="r h"><div class="c-n">${x}</div><div class="c-fx">${y}</div></div>${b}</div>`;
  const spot = ([z, g]) => zone(z) + (g ? `（${g}）` : '');
  const sect = ([c, k, gn, gm, adv, fr, ord, set, pl, tests]) => `<h2 id="${k}" data-a="${gn}・${gn}の場所・${c}ギルド・${c}のギルドマスター・${c}の昇級試験・${c}の合成サポート">${c}（${gn}）</h2>`
    + tbl('場所', '店の営業時間（ヴァナ時間）と、合成サポート', pl.map(p => row(spot(p), `${p[2] ? `店 ${p[2]}` : '店は無い'}・${p[3] === 1 ? `合成サポートあり（ふつう：${(p[5] || fr).map(esc).join('・')}、上級：${esc(p[6] || adv)}）` : p[3] ? `合成サポートあり（${esc(p[3])}・上級はアトルガン青銅貨）` : '合成サポートは無い'}${p[4] ? `・${p[4]}` : ''}`)).join(''))
    + `<ul><li>ギルドマスター（入会・昇級試験）：${esc(gm)}</li><li>指定生産品（ギルドポイント）：${esc(ord)}</li>${set ? `<li>合成セットの受け取り（職人ポイント）：${esc(set)}</li>` : ''}</ul>`
    + `<h3>昇級試験で渡す品</h3><div class="tw"><table class="grid"><tr><th>スキル</th><th>今のランク</th><th>渡す品</th></tr>${tests.split('・').map((n, i) => `<tr><th>${i * 10 + 8}から</th><td>${RANKS[i]}</td><td>${item(n)}</td></tr>`).join('')}</table></div>`
    + `<p class="same">${k === 'fish' ? a('fishing.html', '釣りの一覧') : a(`synth/${k}.html`, `${c}のレシピ一覧`)}${a(`guild.html#g${['釣り', '木工', '鍛冶', '彫金', '裁縫', '革細工', '骨細工', '錬金術', '調理'].indexOf(c)}`, `${c}の指定生産品`)}${k === 'fish' ? '' : a(`escutcheon.html#${k}`, `${c}のエスカッション`)}</p>`;
  const rel = 'craftguild.html', html = head(`合成ギルドの場所と営業時間・合成サポート・昇級試験の品｜${SITE_SHORT}`, 'FF11の合成ギルドと漁師ギルドの場所、店の営業時間、合成サポートの効果・時間・料金と担当の人、昇級試験でギルドマスターに渡す品を、9つの合成ごとにまとめました。', `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb">${a('', 'トップ')} › 合成ギルド</p><h1>合成ギルドの場所と、合成サポート・昇級試験</h1>
<p class="lead">合成のスキルは、ギルドマスターの昇級試験に受かるたびに、上限が10ずつ上がります。ギルドでは、短い時間だけスキルを上げてもらうこともできます。</p>
<nav class="bands"><a href="#start">合成の始め方</a><a href="#place">場所</a><a href="#support">合成サポート</a><a href="#exam">昇級試験</a><a href="#return">ランクの返上</a>${G.map(g => `<a href="#${g[1]}">${g[0]}</a>`).join('')}</nav>
<h2 id="start" data-a="合成の始め方・合成のやり方・合成の仕方・合成の上げ方・クリスタル合成・合成とは">合成の始め方</h2>
<ol><li>上げたい合成を1つ決めます。どの合成も、同じ人が何種類でもできます。ただし、70を超えて伸ばせる分には<a href="#return">合わせて40までの上限</a>があります。</li><li>レシピに書かれた属性の${a('items/crystal.html', 'クリスタル')}1個と、素材を用意します。はじめは、素材が全部お店で買えるレシピが楽です：${[['wood', '木工'], ['smith', '鍛冶'], ['gold', '彫金'], ['cloth', '裁縫'], ['leather', '革細工'], ['bone', '骨細工'], ['alchemy', '錬金術'], ['cook', '調理']].map(([k, n]) => a(`synth/skillup-${k}.html`, n)).join('・')}</li><li>持ち物のクリスタルを使い、素材を入れて合成します。失敗すると、クリスタルは無くなり、素材も減ることがあります。</li><li>スキルが8・18・28…になったら、ギルドで<a href="#exam">昇級試験</a>を受けます。受からないと、10・20・30…で止まります。</li></ol>
<h2 id="place" data-a="合成ギルド・ギルドの場所・ギルドショップ・ギルドの営業時間・ギルドマスターの場所・ギルドの休み">ギルドの場所の早見表</h2>
<div class="tw"><table class="grid"><tr><th>合成</th><th>本部</th><th>アトルガン</th><th>店だけ</th></tr>${G.map(g => { const at = g[8].filter(p => typeof p[3] === 'string'), ho = g[8].filter(p => p[3] === 1), sh = g[8].filter(p => p[3] === 0); return `<tr><th><a href="#${g[1]}">${g[0]}</a></th>${[ho, at, sh].map(l => `<td>${l.map(spot).join('<br>') || '—'}</td>`).join('')}</tr>`; }).join('')}</table></div>
<p>昇級試験は本部だけです。店の休みの日は、2014年6月に無くなりました。漁師ギルドの店は、船の中（機船航路・外洋航路・銀海航路）にもあり、1:00〜23:00に開いています。</p>
<p>アルザビの店は、街の店の人がビシージで捕虜になっている間は使えません（木工は Chayaya、鍛冶は Kahah Hobichai、彫金は Zafif、裁縫は Allard）。</p>
<h2 id="support" data-a="合成サポート・ギルドサポート・上級サポート・合成イメージ・マイスター効果・Synthesis Image Support・サポ">合成サポート</h2>
${tbl('種類', '効果と、受け方', row('ふつうの支援', 'スキル+1・2分間・無料（釣りは1時間）') + row('上級の支援', `スキル+3・8分間（釣りは +2・2時間）。本部ではギル、アトルガンでは${item('アトルガン青銅貨')}1枚を、担当の人に渡します。`))}
<div class="tw"><table class="grid"><tr><th>今のランク</th><th>上級の料金（本部）</th></tr>${[...RANKS, '高級職人'].map((r, i) => `<tr><th>${r}</th><td>${(i + 1) * 30}ギル</td></tr>`).join('')}</table></div>
<ul><li>上がったスキルは、成功率とHQの出やすさにも効きます。昇級試験を受けられるスキルには数えません。</li><li>一度に受けられるのは1つだけです。違うギルドの支援を受けると入れ替わります。同じギルドの支援は、切れるまで受け直せません。</li><li>自分では消せません。</li></ul>
<h2 id="exam" data-a="昇級認定試験・昇級試験・昇格試験・ランクアップ試験・合成のランク上げ・スキルキャップ・Rank Evaluation">昇級試験の受け方</h2>
<ul><li>スキルの一の位が8になると受けられます（8・18・28…98）。</li><li>決まった品を1つ、ギルドマスターにトレードすると合格です。品は返ってきません。</li><li>HQ品は、FF11用語辞典には受け取ってもらえないとあり、BG-Wikiには受け取ってもらえるとあります。どちらが正しいかは確かめていないので、ふつうの品（NQ）を用意するのが確実です。</li><li>「皆伝」から「師範」に上がる試験までは、買った品でもかまいません。</li><li>「師範」から「高級職人」に上がる試験だけは、ギルドポイント20,000で「ギルド指南書」をもらい、自分の銘が入った品を渡します（釣りの魚には銘が入りません）。</li></ul>
<h2 id="return" data-a="合成ランク返上・印可返上・スキル40・サブスキル・合成スキルの上限">合成ランクの返上</h2>
<p>スキル70を超えた分は、釣りと錬成を除く全部の合成を合わせて40までです。いっぱいの時にほかの合成を上げると、どれかの合成がその分だけ下がります。釣りを除くギルドマスターに頼むと、1つだけ残して、ほかの合成をまとめて「印可」・スキル70まで下げられます。残した合成が下がる心配が無くなります。70を超えていた分のスキルは無くなり、昇級試験の前の状態に戻ります。エスカッションを強化している合成は返上できません。</p>
${G.map(sect).join('')}
<p class="note">「FF11用語辞典」の各ギルド・合成サポート・昇級認定試験・合成ランク返上の記事が元です。営業時間・昇級試験の品・合成サポートの人と料金は、有志が公開しているデータとも一致しました。公式では確かめていません。</p>
</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  if (miss.length) console.log('合成ギルド：見つからない名前', [...new Set(miss)].join('、'));
  fs.writeFileSync(path.join(SITE, rel), html);
  return { urls: [`${ORIGIN}/${rel}`], count: G.length, tile: tile(`${BASE}${rel}`, '合成ギルドの場所・合成サポート・昇級試験', G.length, '職', 'ex') };
}
