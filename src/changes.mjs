// 更新履歴のページ（changes.html）：git log の題から、サイトに出た変更を日付ごとに並べる（12/14 ボス「更新したことは…ヴァナDBの更新履歴のページで見せる」・Addness df41a4d5）
// 題は運営のメモを兼ねているので、内部の札（Addness の番号・ボスの言葉・AdSense の手直し などの括弧）を外し、最初の1文だけを見せる。
// 道具・README・取り込みの仕組みだけの変更は、見る人に関係ないので載せない。毎日5時の自動の取り込みは、コミットが無いので頭の一文で伝える。
// GitHub Actions では checkout の fetch-depth: 0 が要る（1だと最新の1件しか読めない）。git が読めない時はページを作らない（リンク切れにならないよう urls も空）。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const INNER = /（[^（）]*?(?:Addness|ボス|AdSense|ノウハウ帳|常駐|クロド|チャピ|帳\d|当て|run \d|entry\.\d|fetch_|ECONN|別のAI|取り込みの途中|住所の書き換え)[^（）]*）/g;
const SKIP = /(?:tools\/|README|workflow|deploy\.yml|の道具を|道具に|\.mjs|\.json|\.yaml|\.sql|^rema:|^fetch_|^取り込み：|DATA=|^Revert|^Merge|広告のコード|地図の画像650枚|検索に載せない|検索に載せる|noindex|lastmod|リポジトリ|localhost|GA4)/;
// 広告や検索の都合が混ざった題は、見る人に関係のある所だけにする（12/26）
const PLAIN = [[/^地図の画像650枚を戻し、.*$/, 'エリアのページの地図の画像を戻した'], [/^(フェイス14体のもらい方を品とつな)ぎ、.*$/, '$1いだ'], [/^(モンスターの耐性の「格」を5系統で補)い、.*$/, '$1った']];

// 作業のメモや外の資料の名前が混ざる行は出さない（2026-12-27。上限400件で直近4日分しか出ていなかったのを、全部読むようにした時に足した）
const MEMO = /BG-?Wiki|\[\[|外のウィキ|FFXIclopedia|\{\{|\(short\)|→\d+の型|手順書|記法|も固定する/i;
export function cleanSubject(s) {
  let t = String(s || '').trim();
  for (let i = 0; i < 3; i++) t = t.replace(INNER, '');            // 入れ子の括弧も外れるよう数回
  t = t.replace(/[・、]?\s*Addness\s*[0-9a-f]{8}/g, '')
       .replace(/[・、]?\s*ボス\s*\d{1,2}\/\d{1,2}「[^」]*」/g, '')
       .replace(/（\s*[・、]?\s*）/g, '').replace(/（[・、]/g, '（').replace(/[・、]）/g, '）');
  // 公開ページに外部ツールの名前を出さない（11/27 ボスの決まり・ノウハウ帳6節）
  t = t.replace(/(?:LandSandBoat|Windower(?:\s*Resources)?|Journal-FFXI-JP|LSB)(?:\s+(?:sql\/)?[a-z_]+(?:\.sql|\.yaml)?)*\s*/g, '元のデータ').replace(/元のデータのデータ/g, '元のデータ');
  const i = t.indexOf('。');
  if (i > 0) t = t.slice(0, i);
  let cutLong = false;
  if (t.length > 140) { t = t.slice(0, 138); cutLong = true; }
  // 「。」で切った時に括弧の中で切れたら、閉じていない「（」から後ろを落とす
  for (let g = 0; g < 3; g++) {
    const o = (t.match(/（/g) || []).length, c = (t.match(/）/g) || []).length;
    if (o <= c) break;
    let depth = 0, cut = -1;
    for (let k = t.length - 1; k >= 0; k--) { if (t[k] === '）') depth++; else if (t[k] === '（') { if (depth === 0) { cut = k; break; } depth--; } }
    if (cut < 0) break; t = t.slice(0, cut);
  }
  t = t.replace(/[。・、：\s]+$/, '');
  t = t.replace(/^抜き取り点検の?\d+回目：/, ''); // 運営の作業の呼び名は出さない（12/27）
  for (const [a, b] of PLAIN) if (a.test(t)) { t = t.replace(a, b); cutLong = false; }
  if (cutLong) t += '…';
  return t.replace('星唄89件', '星唄84件').replace('ダークエスクァイアなど12種', 'ダークエスクァイアなど13種'); // 12/25・12/27 の題の数の書き間違い
}

export function readLog(ROOT, max = 5000) {
  const out = execFileSync('git', ['log', '--no-merges', `-n${max}`, '--format=%at%x09%s'], {
    cwd: ROOT, encoding: 'utf8', // 日付はコミットした時の時刻帯（日本時間）のまま
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const rows = [];
  for (const line of out.split('\n')) {
    const k = line.indexOf('\t'); if (k < 0) continue;
    const date = new Date(Number(line.slice(0, k)) * 1000 + 9 * 3600e3).toISOString().slice(0, 10), subj = line.slice(k + 1); // 日本時間の日付
    if (SKIP.test(subj)) continue;
    const text = cleanSubject(subj);
    if (text.length < 6 || MEMO.test(text)) continue;
    rows.push({ date, text });
  }
  return rows;
}

export function writeChanges({ ROOT, SITE, ORIGIN, BASE, head, foot, SITE_SHORT, esc }) {
  let rows;
  try { rows = readLog(ROOT); } catch (e) { console.log('更新履歴：git log が読めないので作らない', e.message); return { urls: [], count: 0 }; }
  if (rows.length < 2) { console.log('更新履歴：履歴が', rows.length, '件しか読めないので作らない（fetch-depth を確かめる）'); return { urls: [], count: 0 }; }
  const byDate = new Map();
  for (const r of rows) { if (!byDate.has(r.date)) byDate.set(r.date, []); const a = byDate.get(r.date); if (!a.includes(r.text)) a.push(r.text); }
  const days = [...byDate.entries()];
  const fmt = d => { const [y, m, dd] = d.split('-').map(Number); const w = '日月火水木金土'[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]; return `${y}年${m}月${dd}日（${w}）`; };
  const body = days.map(([d, a]) => `<h2 id="d${d.replace(/-/g, '')}">${fmt(d)}</h2>\n<ul class="chg">${a.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`).join('\n');
  fs.writeFileSync(path.join(SITE, 'changes.html'), head(`更新履歴｜${SITE_SHORT}`,
    `ヴァナDBの更新履歴。足したページ・データ（NM・クエスト・入手方法など）、直した所を日付ごとに並べています（最新 ${days[0][0]}）。`, `${ORIGIN}/changes.html`)
    + `<main class="item"><h1>更新履歴</h1>
<p>ヴァナDBに足したページやデータ、直した所を、新しい順に並べています（${days.length}日分・${rows.length}件）。</p>
<p class="note">このほかに、毎朝5時ごろ元のデータを自動で取り込み直しています。新しい装備・アイテムは「<a href="${BASE}new.html">新装備・新アイテム</a>」で見られます。直してほしい所は「<a href="${BASE}report.html">要望・修正・改善を送る</a>」からどうぞ。</p>
${body}
</main>` + foot);
  return { urls: [`${ORIGIN}/changes.html`], count: rows.length, days: days.length, latest: days[0][0] };
}
