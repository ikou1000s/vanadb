// エリアの天候（LandSandBoat data/weather.yaml・GPLv3）→ data/weather.json
// 2026-12-21 に LSB が sql/zone_weather.sql を消し、天候は data/weather.yaml（天候の束ごとの重み・続く長さ）へ移った。
// 天候は 2160日（ヴァナ・ディール日）の周期でくり返し、周期の中身は決まった乱数の列から作られる（src/map/weather/schedule.cpp・stream.cpp）。
// ここでは同じ手順で1周期ぶんの天候の移り変わりを作り、天候ごとの「出ている時間の割合（%）」を出す。
//  ・乱数：1999年版の種の入れ方をしたメルセンヌ・ツイスタ（種 4357）。1回の抽選で3つ使う（天候・長さ・切り替わりの速さ）。
//  ・重み：1年を rows 行・1日を cols 個に分けた表を、その時刻の前後4つでならす。全体の 10/256 に満たない天候は外す。after がある天候は、その天候の後にだけ出る。
//  ・束の rolls [始め, 終わり] と、作った抽選の数が合うかを確かめる（合わなければ手順が変わった合図）。
// エリア → 束 の対応は、束の上のコメント（エリアの英名の並び）と data/enums/zone.yaml（英名 → 番号）から取る。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/';
// 通信が一時的に切れることがあるので、3回まで待って取り直す
const get = async f => { for (let i = 0; ; i++) { try { const r = await fetch(RAW + f); return r.ok ? await r.text() : ''; } catch (e) { if (i >= 3) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };

const CYCLE_MIN = 2160 * 1440, DAY = 1440, YEAR = 360;
const BANDS = 4, BAND_MIN = DAY / BANDS;   // 時刻の帯：0〜6時・6〜12時・12〜18時・18〜24時

// ---- 乱数（std::mt19937 と同じ出方。種の入れ方だけ1999年版）----
function makeStream() {
  const mt = new Uint32Array(624);
  let v = 4357;
  for (let i = 0; i < 624; i++) {
    const high = v & 0xFFFF0000;
    v = (Math.imul(69069, v) + 1) >>> 0;
    mt[i] = (high | (v >>> 16)) >>> 0;
    v = (Math.imul(69069, v) + 1) >>> 0;
  }
  let idx = 624;
  const next = () => {
    if (idx >= 624) {
      for (let k = 0; k < 624; k++) {
        const y = ((mt[k] & 0x80000000) | (mt[(k + 1) % 624] & 0x7fffffff)) >>> 0;
        mt[k] = (mt[(k + 397) % 624] ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0)) >>> 0;
      }
      idx = 0;
    }
    let y = mt[idx++];
    y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; y ^= y >>> 18;
    return y >>> 0;
  };
  const nums = [];
  return i => { while (nums.length < i * 3 + 3) nums.push(next()); return [nums[i * 3], nums[i * 3 + 1], nums[i * 3 + 2]]; };
}

// ---- weather.yaml を読む（決まった形なので行ごとに読む）----
function parsePools(src, weatherId, zoneId) {
  const pools = [];
  let pool = null, w = null, lastComment = '', inWeather = false, inWeights = false;
  const pair = s => { const m = /base:\s*(\d+),\s*span:\s*(\d+)/.exec(s); return m ? [Number(m[1]), Number(m[2])] : null; };
  for (const line of src.split(/\r?\n/)) {
    if (/^weather:\s*$/.test(line)) { inWeather = true; continue; }
    if (!inWeather) continue;
    let m;
    if ((m = /^ {2}# (.+)$/.exec(line))) { lastComment = m[1]; continue; }
    if ((m = /^ {2}([A-Za-z0-9_]+):\s*$/.exec(line))) {
      pool = { name: m[1], zones: lastComment.split(',').map(s => s.trim()).filter(s => s in zoneId).map(s => zoneId[s]), weathers: [] };
      pools.push(pool); lastComment = ''; w = null; inWeights = false; continue;
    }
    if (!pool) continue;
    if ((m = /^ {4}rolls:\s*\[(\d+),\s*(\d+)\]/.exec(line))) { pool.start = Number(m[1]); pool.end = Number(m[2]); continue; }
    if ((m = /^ {4}initial_weather:\s*([a-z_]+)/.exec(line))) { pool.initial = weatherId[m[1]]; continue; }
    if ((m = /^ {6}([a-z_]+):\s*$/.exec(line))) { w = { id: weatherId[m[1]], after: [], rows: [] }; pool.weathers.push(w); inWeights = false; continue; }
    if (!w) continue;
    if ((m = /^ {8}duration:(.*)$/.exec(line))) { w.dur = pair(m[1]); inWeights = false; continue; }
    if ((m = /^ {8}fade:(.*)$/.exec(line))) { inWeights = false; continue; }
    if ((m = /^ {8}after:\s*\[(.*)\]/.exec(line))) { w.after = m[1].split(',').map(s => weatherId[s.trim()]); inWeights = false; continue; }
    if (/^ {8}weights:\s*$/.test(line)) { inWeights = true; continue; }
    if (inWeights && (m = /^ {10}\d+:\s*\[(.*)\]/.exec(line))) w.rows.push(m[1].split(',').map(s => Number(s.trim())));
  }
  return pools;
}

// ---- 1つの束の1周期を作り、天候ごとの時間の割合と、使った抽選の数を返す ----
function rollPool(pool, roll) {
  const W = pool.weathers, rows = W[0].rows.length, cols = W[0].rows[0].length;
  const between = (pos, len, n) => { const sp = Math.floor(len / n), l = Math.floor(pos / sp); return [l, (l + 1) % n, sp - pos % sp, pos % sp]; };
  const pick = (minute, prev, number) => {
    const [r0, r1, rs0, rs1] = between(Math.floor(minute / DAY) % YEAR, YEAR, rows);
    const [c0, c1, cs0, cs1] = between(minute % DAY, DAY, cols);
    const wt = W.map(e => { const b = i => e.rows[i][c0] * cs0 + e.rows[i][c1] * cs1; return b(r0) * rs0 + b(r1) * rs1; });
    const total = wt.reduce((a, b) => a + b, 0);
    for (let i = 0; i < wt.length; i++) if (wt[i] * 256 < total * 10) wt[i] = 0;
    for (let i = 0; i < wt.length; i++) if (W[i].after.length && !W[i].after.includes(prev)) wt[i] = 0;
    const remaining = wt.reduce((a, b) => a + b, 0), share = number % 100000;
    let reached = 0;
    for (let i = 0; i < wt.length; i++) { reached += wt[i]; if (share * remaining < reached * 100000) return W[i]; }
    return W[W.length - 1];
  };
  let cur = W.find(e => e.id === pool.initial), minute = 0, index = pool.start;
  const rolls = [];
  for (; minute < CYCLE_MIN; index++) {
    const [rw, rd] = roll(index);
    if (minute > 0) cur = pick(minute, cur.id, rw);
    rolls.push([minute, cur.id]);
    minute += cur.dur[0] + rd % cur.dur[1];
  }
  // 同じ天候が続く抽選はまとめ、最後の移り変わりは出さない（本家の動き）
  const changes = rolls.filter((r, i) => i === 0 || r[1] !== rolls[i - 1][1]);
  if (changes.length > 1) changes.pop();
  const mins = {};
  changes.forEach((c, i) => { const end = i + 1 < changes.length ? changes[i + 1][0] : CYCLE_MIN; mins[c[1]] = (mins[c[1]] || 0) + end - c[0]; });
  const share = {};
  for (const [w, n] of Object.entries(mins)) { const p = Math.round(n / CYCLE_MIN * 1000) / 10; if (p > 0) share[w] = p; }
  // 属性の天候（火・水・土・風・氷・雷・光・闇。弱い方と強い方を合わせる）が、月ごと・時刻の帯ごとに出ている時間の割合（%）。
  // 周期の0分は天晶暦の1月1日0時（本家 cycleMinute：起点からの経過分を周期で割った余り。起点は886年1月1日0時で、周期はちょうど6年）。
  const acc = {};
  changes.forEach((c, i) => {
    if (c[1] < 4) return;
    const el = (c[1] - 4) >> 1, end = i + 1 < changes.length ? changes[i + 1][0] : CYCLE_MIN;
    const a = acc[el] || (acc[el] = { m: new Array(12).fill(0), h: new Array(BANDS).fill(0), all: 0 });
    for (let t = c[0]; t < end;) {
      const nx = Math.min(end, (Math.floor(t / BAND_MIN) + 1) * BAND_MIN);
      a.m[Math.floor(Math.floor(t / DAY) % YEAR / 30)] += nx - t; a.h[Math.floor(t % DAY / BAND_MIN)] += nx - t; a.all += nx - t; t = nx;
    }
  });
  const when = {};
  for (const [el, a] of Object.entries(acc)) if (a.all / CYCLE_MIN >= 0.005)
    when[el] = [...a.m.map(n => Math.round(n / (CYCLE_MIN / 12) * 100)), ...a.h.map(n => Math.round(n / (CYCLE_MIN / BANDS) * 100))];
  return { share, when, lastRoll: index - 1 };
}

const enumOf = src => Object.fromEntries([...src.matchAll(/^ {2}([a-z0-9_]+):\s*(\d+)/gm)].map(m => [m[1], Number(m[2])]));

let zones = {}, why = '';
let whenPools = [], whenOf = {};   // 月・時刻ごとの割合は束ごとに1つ持ち、エリアは束の番号で引く（同じ束のエリアで重ねて持たない）
try {
  const [src, wEnum, zEnum] = await Promise.all([get('data/weather.yaml'), get('data/enums/weather.yaml'), get('data/enums/zone.yaml')]);
  if (!src || !wEnum || !zEnum) why = '元のファイルが取れない';
  else {
    const pools = parsePools(src, enumOf(wEnum.split(/^values:/m)[1] || ''), enumOf(zEnum.split(/^values:/m)[1] || ''));
    const roll = makeStream();
    let bad = 0;
    for (const p of pools) {
      if (!p.weathers.length || p.weathers.some(e => e.id === undefined || !e.dur || !e.rows.length) || p.initial === undefined || p.start === undefined) { bad++; continue; }
      const r = rollPool(p, roll);
      if (r.lastRoll !== p.end) { bad++; if (process.env.WEATHER_DEBUG) console.log('合わない', p.name, r.lastRoll, p.end); continue; }   // 抽選の数が元データと合わない＝手順が変わった
      for (const z of p.zones) zones[z] = r.share;
      if (Object.keys(r.when).length) { whenPools.push(r.when); for (const z of p.zones) whenOf[z] = whenPools.length - 1; }
    }
    console.log('天候の束', pools.length, '／合わない束', bad);
    if (bad) { why = '抽選の数が合わない束が ' + bad; zones = {}; }
    console.log('月・時刻ごとの割合がある束', whenPools.length, '／エリア', Object.keys(whenOf).length);
  }
} catch (e) { why = String(e && e.message || e); zones = {}; }

// 形がまた変わった時の歯止め：エリアが250に満たなければ書かない（2026-12 は 298）
if (Object.keys(zones).length >= 250) fs.writeFileSync(path.join(DATA, 'weather.json'), JSON.stringify({ source: 'https://github.com/LandSandBoat/server (data/weather.yaml)', license: 'GPL-3.0', note: 'share of time over the 2160-day cycle, rolled the same way as src/map/weather/schedule.cpp. when: per pool, element (0 fire,1 water,2 earth,3 wind,4 ice,5 thunder,6 light,7 dark) -> 12 monthly % then 4 six-hour-band %', zones, whenPools, whenOf }));
// 最後の手：取れない・形が変わった時は、最後に確かめた値の控え（src/weather_frozen.json）を使う
else {
  const frozen = path.join(ROOT, 'src', 'weather_frozen.json');
  if (fs.existsSync(frozen)) { fs.copyFileSync(frozen, path.join(DATA, 'weather.json')); console.log('天候：新しい元データから作れないので控え（' + JSON.parse(fs.readFileSync(frozen, 'utf8')).frozen + ' の値）を使った。理由：' + (why || 'エリア数が足りない')); }
}
console.log('天候', Object.keys(zones).length, 'エリア');
