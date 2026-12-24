// FF11用語辞典の「まとめの記事」から、組で決まっているオーグメントを src/augsets.json にする（12/25）
// sk＝スカームの武器14種×3段と防具（Divainy-Gamainy。上限はヴァナ・ディール通信comで公開された値の写し）／ob＝Oboro製ジョブ専用装備22品（ランク15）／nk＝七支公装備 IL115（七宝で2つ選ぶ）
// 使い方：node tools/augwiki/sets.mjs <{"記事名":{u,t:[本文の行]}…}.json>
import fs from 'node:fs';
import { readLua } from '../../src/lua.mjs';
const F = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), items = readLua('data/items.lua'), byJa = new Map(); // 同じ名前は IL か Lv99 の物を採る
for (const [id, x] of items) if (x.ja && (x.category === 'Weapon' || x.category === 'Armor')) { const k = x.ja.normalize('NFKC'); if (!byJa.has(k)) byJa.set(k, []); byJa.get(k).push(id); }
const one = n => { const l = byJa.get(n) || []; if (l.length !== 1) throw new Error('品が1つに決まらない ' + n + ' ' + l); return l[0]; };
const body = k => { const t = F[k].t.map(x => x.normalize('NFKC')); return t.slice(t.lastIndexOf('リンク') + 1); }, no = k => +/(\d+)\.html/.exec(F[k].u)[1];
const PCT = /^(ダブルアタック|クリティカルヒット|クリティカルヒットダメージ|ウェポンスキルのダメージ|(ペット:)?被(物理|魔法)?ダメージ|ケアル詠唱時間|ケアル回復量|歌の詠唱時間|マジックバーストダメージ|ワルツ回復量|魔法クリティカルヒット|ヘイスト)$/;
const stat = (n, v, pet) => {
  if (n === 'HP&MP') return `HP+${v} MP+${v}`; if (n === '詠唱中断率') return `詠唱中断率${v}%ダウン`;
  const s = n.endsWith('-') ? '-' : '+'; n = n.replace(/-$/, '').replace('D値', 'Ｄ').replace('ウェポンスキル:ダメージ', 'ウェポンスキルのダメージ').replace('魔法防御力アップ', '魔防').replace(/^マジックバースト$/, 'マジックバーストダメージ').replace('歌再詠唱間隔', '歌再詠唱時間');
  if (pet) { n = n.replace('召喚獣:', 'ペット:'); if (/^ペット:(攻|命中)$/.test(n)) return `${n}+${v} 飛${n.endsWith('攻') ? '攻' : '命'}+${v}`; } // ハゴンデス：スカーム防具の記事と装備のページは「ペット:」。飛攻・飛命も一緒に付くのはウィキの記載
  return `${n}${s}${v}${PCT.test(n) ? '%' : ''}`;
};
const tables = k => { const t = body(k), r = []; for (let i = 0; i < t.length; i++) if (t[i] === '効果最高値') { const g = []; let j = i + 2; while (/^\d枠目$/.test(t[j])) { const l = []; j++; while (/^\d+$/.test(t[j + 1]) && /^\d+$/.test(t[j + 2])) { l.push(stat(t[j], +t[j + 2], k === 'ハゴンデス装備')); j += 3; } g.push(l); } r.push(g); } return r; };
const sk = {};
for (const n of ['ニンザ', 'レイシロヌ', 'イズアース', 'クロバッチ', 'ファイジール', 'イックラマー', 'イイザマル', 'カツノッチ', '鉋切', '七支刀', 'イドルド', 'レブレイルグ', 'ウッフラット', 'ヒガフィリシャン', 'ボカルアムニ']) {
  const t = tables(n); if (t.map(g => g.length).join() !== '2,3,3') throw new Error(n + ' ' + t.map(g => g.length));
  const nm = byJa.has(n + '改') ? [n, n + '改', '真' + n] : [n, n + '+1', n + '+2'];
  nm.forEach((x, i) => { sk[one(x)] = { no: no(n), m: [3954, 4033, 3951][i], g: t[i] }; });
}
for (const [a, h, parts] of [['キィジン', 'CI', 'ヘルム メイル マフラ ブリーチズ グリーヴ'], ['オトロニフ', 'OT', 'マスク ハーネス グローブ ブレー ブーツ'], ['ユイトル', 'IU', 'ヘッドギア ベスト リスト タイツ ゲートル'], ['ゲンデサ', 'GE', 'カウビーン ブリオー ゲージ スパッツ ガロッシュ'], ['ハゴンデス', 'HA', 'ハット コート カフス パンツ サボ'], ['ビアテフィ', 'BF', 'バルワク']]) {
  const k = a === 'ビアテフィ' ? 'ビアテフィバルワク' : a + '装備', t = tables(k); if (t.map(g => g.length).join() !== '2,3') throw new Error(k + ' ' + t.map(g => g.length));
  for (const p of parts.split(' ')) { sk[one(a + p)] = { no: no(k), m: 4033, g: t[0] }; sk[one(h + p + '+1')] = { no: no(k), m: 3951, g: t[1] }; }
}
// Oboro製ジョブ専用装備：一覧の表の「[1]〜[3]」。装備ごとの記事がある物は、そちらのランク15とも突き合わせる
const o = body('Oboro製ジョブ専用装備'), ob = {}; let chk = 0; const tight = s => s.replace(/^\[\d\]\s*/, '').replace('%', '%').trim();
for (let i = o.indexOf('(Rank:15の場合)'), last = 0; i < o.length; i++) {
  if (/^\[1\]/.test(o[i])) { const l = o.slice(i, i + 3).map(tight).map(x => x.replace(/^D\+/, 'Ｄ+')), id = last; if (!id || ob[id]) throw new Error('Oboro ' + o[i]); ob[id] = l; const nm = items.get(id).ja; if (F[nm]) { const t = body(nm), a = t.lastIndexOf('15'), m = t.slice(a + 1, a + 4).map(tight).map(x => x.replace(/^D\+/, 'Ｄ+')); if (m.join() !== l.join()) console.log('記事どうしで違う', nm, l.join(' '), '／', m.join(' ')); else chk++; } }
  else if (o[i - 1] && [...o[i - 1]].length === 1 && byJa.has(o[i])) last = one(o[i]);
}
if (Object.keys(ob).length !== 22) throw new Error('Oboro の数 ' + Object.keys(ob).length);
// 七宝：共通枠から1つと、渡した七宝の固有枠から1つ
const t7 = body('七宝'), at = t7.findIndex((x, i) => x === '武器' && t7[i + 1] === '七宝'), bt = t7.findIndex((x, i) => i > at && x === '防具' && t7[i + 1] === '七宝'), grp = l => { const g = []; for (const x of l) if (x === '共通' || /^七宝.+【/.test(x)) g.push([x, []]); else if (g.length && x !== '(遠隔武器のみ)') g[g.length - 1][1].push(x); return g; };
const nk = { no: no('七宝'), w: grp(t7.slice(at, bt)), a: grp(t7.slice(bt, t7.lastIndexOf('関連項目'))), ids: {} };
if (nk.w.length !== 7 || nk.a.length !== 7) throw new Error('七宝の表');
const c0 = t7.indexOf('交換できるアクセサリ等'), c1 = t7.findIndex((x, i) => i > c0 && x === 'アーケイン・グリプト'), miss = [];
for (const n of t7.slice(c0 + 1, c1).join('、').split(/[、,]/).filter(Boolean)) { const l = (byJa.get(n) || []).filter(id => items.get(id).item_level === 115); if (n === 'アニミキーブレット') continue; /* 七宝の記事に、付けられないとある */ if (l.length === 1) nk.ids[l[0]] = items.get(l[0]).category === 'Weapon' ? 'w' : 'a'; else miss.push(n + l.length); }
// 1品ずつの残り（src/augrest.json と同じ形）。ドゥエオマーモール＝クエスト「とある契約」、none＝付く事だけ分かっていて値が分からない物（ケペル2品は錬成の結果のHQの値が辞典も「?」）
const dm = body('ドゥエオマーモール'), di = dm.findIndex(x => /確認されているオーグメントは以下の表/.test(x)), ex = { [one('ドゥエオマーモール')]: { k: 'con', no: no('ドゥエオマーモール'), g: [['', dm.slice(di + 1, di + 5).map(x => x.replace(/~([+-]?)/g, '〜$1'))]] } };
if (!ex[one('ドゥエオマーモール')].g[0][1].every(x => /[+-]\d/.test(x))) throw new Error('ドゥエオマーモール');
for (const n of ['ケペルケックス', 'ケペルジャケット', 'エザンスマント', 'ウォーボウ+1', '破軍']) ex[one(n)] = { k: 'none' };
// アウゲー武器（2026/6/10 追加・リンバスの免罪武器。16種×3段）：装備の記事のランクの表で、値が書いてある一番上の段だけを読む。最大はランク30で、そこまで書いてあるのは一部
const ag = {};
for (const k of ['アウゲーナックル', 'アウゲーナイフ', 'アウゲーソード', 'アウゲーセイバー', 'アウゲークレイモア', 'アウゲーアクス', 'アウゲーチョッパー', 'アウゲーサイズ', 'アウゲーハルバード', '五光の忍刀', '五光の刀', 'アウゲーモール', 'アウゲースタッフ', 'アウゲーボウ', 'アウゲーグリップ', 'アウゲーシールド']) {
  const t = body(k), at = t.lastIndexOf('Rank'); let r = 0, l = []; if (at < 0) throw new Error(k + ' に表が無い');
  for (let i = at; i < t.length; i++) if (/^\d+$/.test(t[i]) && +t[i] > r && +t[i] <= 30 && /[+-]\d+%?$/.test(t[i + 1] || '')) { r = +t[i]; l = []; for (let j = i + 1; /[+-]\d+%?$/.test(t[j] || ''); j++) l.push(t[j].replace(/^D\+/, 'Ｄ+').replace(/^攻撃\+/, '攻+')); }
  for (const n of /^五光/.test(k) ? [k, k.replace('五光', '聖光'), k.replace('五光', '極光')] : [k, k.replace('アウゲー', 'ダデュコ'), k.replace('アウゲー', 'テロパノ')]) ag[one(n)] = { no: no(k), r, l };
}
console.log('アウゲー武器', Object.keys(ag).length, Object.values(ag).filter((x, i) => i >= 0 && x.l.length).map(x => x.r).join());
// リンバスの免罪防具（2025/12/10 追加・スペリア付き・5系統×5部位×3段＝75品）：「◯◯装束」の記事の表のランク30（最大）の段。3つの段で表は1つ。品番の並びは src/absolved.mjs と同じ（系統15件ずつ・頭胴両手両脚両足×3段）
const ab = {};
for (const [k, id0, stone, stats, un] of [['ホープ', 24120, 10001, ['ダブルアタック', '物理ダメージ上限']], ['トラスト', 24135, 10002, ['トリプルアタック', '被ファランクス']], ['ブレーブ', 24150, 10003, ['魔攻', '契約の履行ダメージ'], 1], ['ジャスト', 24165, 10004, ['ストアTP', 'トリプルアタック']], ['慈悲', 24180, 10005, ['クワッドアタック', '敵対心']]]) {
  const t = body(k + '装束'), at = t.lastIndexOf('30'), all = [], parts = [], names = t.slice(t.lastIndexOf('Rank'), at + 12).join(' ');
  for (const s of stats) if (!names.includes(s)) throw new Error(k + '装束 に性能名が無い ' + s);
  for (const x of t.slice(at + 1, at + 9)) { const m = /^頭([+-]\d+%?) 胴([+-]\d+%?) 両手([+-]\d+%?) 両脚([+-]\d+%?) 両足([+-]\d+%?)$/.exec(x); if (m) parts.push(m.slice(1)); else if (!parts.length && /^(ペット:)?(命中|魔命)\+30/.test(x)) all.push(x); }
  if (parts.length !== 2 || !all.length) throw new Error(k + '装束 の表の形 ' + parts.length + all.length);
  for (let i = 0; i < 15; i++) { const id = id0 + i, p = Math.floor(i / 3); if (i === 0 && !items.get(id).ja.startsWith(k)) throw new Error('品番 ' + id); ab[id] = { no: no(k + '装束'), m: stone, l: [...all, ...stats.map((s, j) => s + parts[j][p])], ...(un ? { un } : {}) }; }
}
console.log('免罪防具', Object.keys(ab).length); for (const i of [24120, 24138, 24156, 24174, 24192]) console.log(items.get(i).ja, ab[i].l.join(' ｜ '));
fs.writeFileSync('src/augsets.json', JSON.stringify({ sk, ob: { no: no('Oboro製ジョブ専用装備'), ids: ob }, nk, ag, ab, ex }) + '\n');
console.log('スカーム', Object.keys(sk).length, '／Oboro', Object.keys(ob).length, '（装備の記事とも一致', chk + '）／七宝', Object.keys(nk.ids).length, 'IL115でない名前：' + miss.join(' ')); console.log(JSON.stringify(nk));
for (const id of [20539, 28654, 28301, 28297]) console.log(items.get(id).ja, JSON.stringify(sk[id].g));
