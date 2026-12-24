// レリック装束（打ち直し品。109・+1〜+4 の110組・550品）に、はじめから付いているオーグメントを src/augrelic.json にする
// 使い方：node tools/augwiki/relic.mjs <fetch_ffo.mjs の出力.json> <fetch.mjs の出力（ウィキの本文）.json> <打ち直す前の+2（10650〜10749）とリンバスの4品の fetch_ffo.mjs の出力.json>
// 名前は、FF11用語辞典の装備の記事の性能欄にあって、ゲーム内の説明文（data/item_descriptions.lua）に無い行。5段とも同じ名前の時だけ書き出す
// 効果（E）は、ウィキ（FFXIclopedia・CC BY-SA 3.0）の説明を日本語にした物。「1段」＝メリットポイントの1段階。ウィキの説明が別の装備の文だったり、値が空欄だったりする物は入れない（ページには「効果の値は未確認」と出る）
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const [F, W, F2] = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), items = readLua('data/items.lua'), desc = readLua('data/item_descriptions.lua');
const E = {
  "Hesychast's Crown": '相手のインヒビットTPを1段につきさらに-2', 'Vitiation Chapeau': '弱体魔法の効果時間が1段につき+3秒、魔命が1段につき+2', "Plunderer's Bonnet": '盗む強化が1つ増える', "Fallen's Burgeonet": 'ダークシール中に唱えた魔法の効果時間が1段につき+10%', 'Sakonji Kabuto': '意気衝天を使った時、1段につきクリティカルヒット+1%',
  'Mochizuki Hatsuburi': '陽忍は1段につきHP+10、陰忍は敵の後ろから攻撃した時に1段につきウェポンスキルのダメージ+1%', 'Pteroslaver Armet': 'ワイバーンのブレスの効果が1段につき+10%', 'Glyphic Horn': '効果時間+30秒（使った後は外してよい）', 'Luhlaza Keffiyeh': 'コンバージェンス中、1段につき魔命+2', 'Lanun Tricorne': 'ファントムロールの効果時間が1段につきさらに+6秒',
  'Pitre Taj': 'オートマトンのクリティカルヒットダメージが1段につき+1%、魔法クリティカルヒットダメージが1段につき+2%', 'Horos Tiara': '効果時間+20秒', 'Pedagogy Mortarboard': 'この2つの章で唱えた魔法に、天候に合った魔命のボーナスが付く確率が1段につき+15%', 'Futhark Bandeau': '受け流した時のカウンターのダメージが1段につき+4%', "Hesychast's Cyclas": '効果時間が1段につき+6秒',
  'Mochizuki Chainmail': '1段につき飛攻+20', "Fallen's Cuirass": '効果時間+10秒', 'Futhark Coat': '効果時間+10秒', 'Glyphic Doublet': '特修履行の消費MPが1段につき約7.3減る', 'Horos Casaque': '使った時に1段につきTP+50（5段で+250）', 'Lanun Frac': 'ランダムディールで使用間隔中のアビリティが選ばれる確率が1段につきさらに+10%', 'Luhlaza Jubbah': 'TPボーナスが1段につき+50', 'Pedagogy Gown': '学者の魔法スキルが1段につき+2', 'Pitre Tobe': '効果時間+20秒',
  "Plunderer's Vest": 'アンブッシュの効果に、1段につきトリプルアタック+1%が付く', 'Pteroslaver Mail': '効果時間+20秒', 'Vitiation Tabard': '効果時間+30秒（打ち直す前の+2 は、FF11用語辞典では+20秒）', "Hesychast's Gloves": '練気に、1段につき毎回HP+2のリジェネが付く（使った後は外してよい）', "Hesychast's Hose": '効果時間+15秒', 'Vitiation Tights': '魔法剣の元のダメージが1段につき+1、命中が1段につき+2', 'Vitiation Gloves': '強化魔法の効果時間が1段につき+3秒', "Plunderer's Armlets": '効果時間+10秒',
  "Fallen's Finger Gauntlets": '効果時間が1段につき+6秒', 'Sakonji Kote': '追加効果の悪疫の時間が1段につき+20%', 'Mochizuki Tekko': '忍具の知識が発動した時、1段につき魔命+5%', 'Pteroslaver Finger Gauntlets': '敵の防御力ダウンが1段につきさらに1%', 'Glyphic Bracers': 'マジックバーストのダメージが1段につき魔攻+8の分だけ増える', 'Luhlaza Bazubands': '効果時間+10秒', 'Lanun Gants': '2つ目のロールかバストも消す確率が1段につき+20%', 'Pitre Dastanas': 'オートマトンのクリティカルヒットと魔法クリティカルヒットの確率が、1段につき+1%ずつ',
  'Horos Bangles': '減っていく物理ダメージカットの下限が1段につき+1%', 'Pedagogy Bracers': 'この2つの章で、天候のボーナスが付く確率が1段につき+15%', 'Futhark Mitons': 'ソードプレイ中、1段につき命中と回避+3', 'Mochizuki Hakama': 'ダメージ+50%', "Fallen's Flanchard": 'ソウルイーター中、1段につき残心+3%', 'Futhark Trousers': '1段につきファストキャストがさらに+2%（5段で合計60%）', 'Glyphic Spats': '特修履行の魔命が1段につき+5', 'Horos Tights': '減っていくダブルアタックの下限が1段につき+1%', 'Lanun Trews': 'スネークアイの使用間隔が0になる確率が1段につき+4%',
  'Luhlaza Shalwar': '1段につき魔法クリティカルヒット+3%', 'Pedagogy Pants': '効果時間+30秒', 'Pitre Churidars': '入れ替える敵対心のボーナスが1段につき5%', "Plunderer's Culottes": '敵の回避ダウンが1段につきさらに-10', 'Pteroslaver Brais': 'ワイバーンがブレスを使った時、TPを得る（量は未確認）', 'Sakonji Haidate': '渡したTPのうち、1段につき10%が自分に残る', "Hesychast's Gaiters": '最大HPアップが1段につきさらに+2%', "Plunderer's Poulaines": 'アサシンチャージの1発目に、1段につきクリティカルヒット+1%', "Fallen's Sollerets": 'ラストリゾート中、1段につきモクシャ+3',
  'Sakonji Sune-Ate': '着けている間、明鏡止水中のウェポンスキルの消費TPが750になる', 'Pteroslaver Greaves': 'ワイバーンに付く強化の時間が1段につき+10%', 'Glyphic Pigaches': '特修履行の魔法クリティカルヒットのダメージが、1段につき魔攻+4の分だけ増える', 'Luhlaza Charuqs': '青魔法の効果時間が1段につき+5%', 'Lanun Bottes': '出目が1か2の時、1回だけ振り直す', 'Pitre Babouches': '1段につきHP+50', 'Horos Toe Shoes': '1段につきストアTP+3（最大+15）', 'Pedagogy Loafers': '「陣」の魔法で上がるステータスが1段につきさらに+1', 'Futhark Boots': '効果時間が1段につき+1秒',
  'Agoge Mask': 'TPボーナスが1段につき+4（使う時に着けていればよい）', 'Piety Cap': '渡すMPが1段につき+5%', 'Agoge Mufflers': '効果時間+15秒', 'Piety Mitts': '回復量が1段につき+10%', 'Agoge Cuisses': '1段につきクリティカルヒット+1%', "Archmage's Petasos": '古代魔法の魔攻が1段につき+3、マジックバーストダメージが1段につき+3%', 'Caballarius Coronet': '1段につきファストキャスト+3%', 'Ankusa Helm': '効果時間が1段につき+4秒', 'Bihu Roundlet': '味方への歌を歌っている間、自分の被物理ダメージが1段につき-1%', 'Arcadian Beret': 'リサイクルが発動した時のTPが、「リサイクル確率」の1段につき+10',
  'Agoge Lorica': 'アグレッサー中、1段につきAGI+3', 'Piety Bliaut': '使った時の敵対心-50', "Archmage's Coat": '効果時間+30秒（打ち直す前の+2 は、FF11用語辞典では+20秒）', 'Caballarius Surcoat': '効果時間が1段につき+4秒', 'Ankusa Jackcoat': 'テラーの時間が1段につき+1秒', 'Bihu Justaucorps': '歌の効果時間が1段につきさらに+4秒', 'Arcadian Jerkin': '1段につきダブルショット+1%', 'Caballarius Gauntlets': '回復するMPが1段につきさらに+5%', 'Bihu Cuffs': '味方への歌を歌っている間、自分の被魔法ダメージが1段につき-1%', 'Arcadian Bracers': '距離による威力の低下が1段につき20%減る', 'Bagua Mitaines': '回復量が1段につきさらに+2%', 'Bagua Tunic': '効果時間+30秒',
  "Archmage's Tonban": '精霊魔法のステータスダウンの効果時間が1段につき+6秒、下げる量が1段につき2、ダメージが1段につき1増える', 'Caballarius Breeches': '効果時間+10秒', 'Arcadian Braccae': 'ダメージ+25%', 'Bagua Pants': '回復量が1段につき7%（元は5%）', 'Caballarius Leggings': 'センチネルの効果時間が1段につき+2秒', 'Bihu Slippers': '効果時間が1段につき+4秒', 'Arcadian Socks': '1段につきさらに敵対心-5', 'Bagua Sandals': '回復するMPが1段につき+5%',
};
// ウィキの説明が使えない物のうち、打ち直す前のレリック装束+2 の用語辞典の記事に、同じ名前のオーグメントの説明がある物（ページにもそう書く）
const E2 = {
  'Sakonji Domaru': '敵の正面からウェポンスキルを使った時、1段につきTP+10（5段で+50）', 'Agoge Calligae': '敵の特殊防御力ダウンの量が1段につき+1%', 'Mochizuki Kyahan': '遁術のダメージが1段につき+5%（魔命の値は未確認）', 'Ankusa Gloves': '呼び出したペットのレベル上限アップが、1段につき+2から+3になる（5段で+15）', 'Ankusa Trousers': '魅了時間+10分、ペットのヘイスト+10%',
  'Bihu Cannions': '効果時間+30秒', 'Ankusa Gaiters': 'いたわるのリジェネの回復量が1段につき+1', 'Piety Pantaloons': 'バニシュ系の魔法の魔攻が上がる（量は未確認）', 'Piety Duckbills': 'ホーリー系の魔法の魔攻が上がる（量は未確認）',
};
// 打ち直す前の+2 で、用語辞典の数字が打ち直し品のウィキの説明と違う物（+2 のページには辞典の方を出す）
const E3 = { 10673: '効果時間+20秒', 10674: '効果時間+20秒', 10704: '特修履行のマジックバーストのダメージが1段につき+6%', 10684: '特修履行の消費MPが1段につき-4%' };
const n = s => s.normalize('NFKC'), key = s => n(s).replace(/\s/g, ''), byJa = new Map([...items.values()].map(x => [n(x.ja), x.id])), ids = {}, set = [];
const groups = new Map(); for (const [t, x] of Object.entries(W)) { const m = /^(.+) \+[1-4]$/.exec(t); if (m && /augmented/i.test(x.text)) for (const id of x.ids) if (F[id]) groups.set(m[1], F[id]); }
for (const [t, x] of Object.entries(W)) for (const id of x.ids) if (F[id] && !/ \+[1-4]$/.test(t) && E[t]) groups.set(t, F[id]);
for (const [en, f] of groups) {
  const t = f.t.slice(f.t.lastIndexOf('リンク') + 1), v = {}; let cur = t[3];
  if (!t.some(x => /レリック装束|サブクエスト「(フサルク|バグア)装束」|大悟徹底効果アップ/.test(x))) continue;
  for (let i = 4; i < t.length; i++) {
    if (byJa.has(n(t[i])) && /^(Aug|Rare|Ex|20\d\d年)/.test(t[i + 1] || '')) cur = t[i];
    if (!/^Aug/.test(t[i])) continue;
    const id = byJa.get(n(cur)), d = key((desc.get(id) || {}).ja || ''), l = []; if (!id || !d) throw new Error('品番か説明文が無い ' + cur);
    for (i++; i < t.length && !/^Lv\d/.test(t[i]); i++) if (!/[+\-]\d/.test(t[i]) && !d.includes(key(t[i]))) l.push(t[i]);
    v[id] = l;
  }
  // 辞典の見出しの書き方が違って1段だけ拾えない組は、英語の正式名（enl）から補う（ほかの4段が同じ時だけ）
  if (Object.keys(v).length === 4 && new Set(Object.values(v).map(l => l.join('/'))).size === 1) { const g = ['', ' +1', ' +2', ' +3', ' +4'].map(p => [...items.values()].find(x => (x.enl || '').toLowerCase() === (en + p).toLowerCase())).filter(Boolean).filter(x => !v[x.id]); if (g.length === 1) { console.log('補った', g[0].id, g[0].ja); v[g[0].id] = Object.values(v)[0]; } }
  const s = new Set(Object.values(v).map(l => l.join('/'))); if (s.size !== 1 || ![...s][0] || Object.keys(v).length !== 5) throw new Error('5段がそろわない ' + en + JSON.stringify(v));
  for (const id of Object.keys(v)) { if (ids[id] !== undefined) throw new Error('二重 ' + id); ids[id] = set.length; } set.push({ en, a: Object.values(v)[0], ...(E[en] ? { e: E[en] } : E2[en] ? { e: E2[en], b: 1 } : {}), no: +/(\d+)\.html/.exec(f.u)[1] });
}
const miss = Object.keys(E).filter(x => !set.some(y => y.en === x)); if (miss.length) throw new Error('組が見つからない ' + miss);
// ---- 打ち直す前のレリック装束+2（100品・メイジャンの試練 4954〜5053）---- 名前と試練の番号は用語辞典の「追加オーグメント」の表。効果は同じジョブ・同じ部位の打ち直し品と名前が同じ時だけ使う
const slot = x => JSON.stringify([x.jobs, x.slots]), bySlot = new Map(Object.entries(ids).map(([id, i]) => [slot(items.get(+id)), i])), p2 = {}, odd = [];
for (let id = 10650; id <= 10749; id++) {
  const t = F2[id].t, i = t.indexOf('追加オーグメント', t.lastIndexOf('メイジャンの試練')), a = []; let k = i + 1; while (!/^(49|50)\d\d$/.test(t[k])) if (++k > i + 5) throw new Error('試練の番号が無い ' + id + t.slice(i, i + 6));
  const tr = +t[k]; for (k++; k < t.length && !/装備した状態|対応エリア|経験値/.test(t[k]) && a.length < 4; k++) a.push(t[k].replace(/^[「"]|[」"]$/g, ''));
  const si = bySlot.get(slot(items.get(id))), x = set[si], same = x && key(x.a.join('')) === key(a.join('')), e = E3[id] || (same ? x.e : ''); if (!same) odd.push([id, items.get(id).ja, a.join('/'), x && x.a.join('/')].join(' '));
  p2[id] = { a, tr, ...(e ? { e } : {}), no: +/(\d+)\.html/.exec(F2[id].u)[1] };
  const l = t.slice(k).filter(y => /オーグメントの?効果は|オーグメントは|アップは、?|能力値1|1段階|1振り/.test(y) && /\d/.test(y) && !/元々|バージョンアップ/.test(y)).join(' ').normalize('NFKC'); if (l && e) { const miss = [...e.normalize('NFKC').matchAll(/\d+/g)].map(m => m[0]).filter(m => m !== '1' && !l.includes(m)); if (miss.length) console.log('△', id, items.get(id).ja, 'こちら：' + e, '／辞典：' + l.slice(0, 200)); else p2[id].c = 1; }
}
if (new Set(Object.values(p2).map(x => x.tr)).size !== 100) throw new Error('試練の番号が100にならない');
console.log('+2', Object.keys(p2).length, '品／辞典の数字と照合できた', Object.values(p2).filter(x => x.c).length, '／名前が違う', odd.length); for (const x of odd) console.log('  ', x);
// ---- リンバスの4品（ランク30）---- 用語辞典のランクの表の30の行と、ウィキの最大の値が同じ時だけ
const lim = {};
for (const id of [26119, 26275, 26234, 26276]) {
  const t = F2[id].t.join(' ').normalize('NFKC'), r = / 30 ([^\d].*?) (?:[\d,]+|-) [\d,]+(?: |$)/.exec(t.slice(t.indexOf('Total RP'))); if (!r) throw new Error('ランク30が無い ' + id);
  const x = Object.values(W).find(y => y.ids.includes(id)), w = [...x.text.slice(x.text.indexOf('Max Rank')).split('per-rank')[0].matchAll(/\|([+\-]\d+)%?\}/g)].map(m => m[1]).sort().join(), v = [...r[1].matchAll(/[+\-]\d+/g)].map(m => m[0]).sort().join();
  console.log(items.get(id).ja, r[1], w === v ? '一致' : '違う ウィキ ' + w); if (w !== v) throw new Error('値が違う'); lim[id] = { l: r[1].replace(/ - ?/g, ' ').replace('攻撃+', '攻+').replace('ALL BP', 'ALLBP').trim(), no: +/(\d+)\.html/.exec(F2[id].u)[1] };
}
fs.writeFileSync('src/augrelic.json', JSON.stringify({ ids, set, p2, lim }) + '\n');
console.log('レリック装束', set.length, '組', Object.keys(ids).length, '品／効果の値が未確認', set.filter(x => !x.e).map(x => x.en + '（' + x.a.join('・') + '）').join('、'));
