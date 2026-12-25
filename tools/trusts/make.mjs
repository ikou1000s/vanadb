// フェイスの特徴の表（src/trusts.json）を作る。手で回す道具。使い方：node tools/trusts/make.mjs <拾った表.json> <習得と動き方の文.json>
// 元：FF11用語辞典の各フェイスの記事の「特徴」の表（ジョブ・武器・WS・アビリティ・魔法・そのほか）。文は写さず、名前と数字だけ。
// 確かめ：メインジョブとWSを data/lsb.json（trustJob・trustUse）と照らし、WSの名前はゲームのデータにある物だけ残す
import fs from 'node:fs'; import { readLua } from '../../src/lua.mjs';
const T = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), L = JSON.parse(fs.readFileSync('data/lsb.json', 'utf8')), V = f => [...readLua(`data/${f}.lua`).values()];
const X = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : {}; // {番号:{get:[…],act:[…]}}。材料と決まりの控えは家PC _work/vanadb-steps（RULE_T.md）
const ids = Object.keys(T).map(Number).sort((a, b) => a - b), keys = Object.keys(L.trustUse), JB = new Map(V('jobs').map(j => [j.ja, j.id]));
const nm = new Map(), en = new Map(); for (const f of ['weapon_skills', 'monster_abilities', 'monster_skills', 'job_abilities']) if (fs.existsSync(`data/${f}.lua`)) for (const x of V(f)) if (x.ja) { nm.set(x.ja, f); (en.get(x.ja) || en.set(x.ja, new Set()).get(x.ja)).add(k1(x.en)); }
function k1(e) { return String(e).toLowerCase().replace(/['.]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
const SC = /^(?:光|闇|核熱|分解|湾曲|重力|貫通|収縮|溶解|切断|振動|衝撃|炸裂|硬化|極光|黒闇)$/;
const note = s => s.replace(/注釈\d+[^\n]*/g, '').replace(/[ 　]+/g, ' ').trim();
const flat = s => note(s).replace(/\n+/g, '、').replace(/、+/g, '、').replace(/^、|、$/g, '');
const out = {}, rep = { job: [], wsOnlyF: [], wsOnlyL: [], drop: [] }; let same = 0, wsame = 0;
ids.forEach((id, i) => { const x = T[id], key = keys[i], two = /II$|\(UC\)$/.test(x.ja) && x.t.length > 1, t = x.t[two ? 1 : 0], R = {}; for (const r of t.r) if (r.length === 2) R[r[0]] = r[1];
  const js = note(R['ジョブ'] || '').split(/[／/]/).map(s => JB.get(s.trim()) || 0), lj = L.trustJob[key] || [0, 0]; if (lj[0] && js[0] && lj[0] !== js[0]) rep.job.push(`${x.ja} 辞典${js}/元${lj}`); else if (lj[0] === js[0]) same++;
  const ws = [], kset = new Set(L.trustUse[key].ws.map(w => w.replace(/_\d+$/, ''))), hit = new Set();
  // 括弧の中の改行・読点では切らない
  const parts = []; let dep = 0, cur = ''; for (const c of note(R['WS'] || '')) { if (/[(（]/.test(c)) dep++; if (/[)）]/.test(c)) dep = Math.max(0, dep - 1); if (!dep && /[\n、]/.test(c)) { parts.push(cur); cur = ''; } else cur += c === '\n' ? '' : c; } parts.push(cur);
  for (const p of parts) { const n = p.replace(/[(（].*$/s, '').trim(); if (!n || n === 'なし') continue; if (!nm.has(n)) { rep.drop.push(x.ja + ':' + p); continue; }
    const br = [...p.matchAll(/[(（]([^()（）]*)[)）]/g)].map(m => m[1].trim()), sc = br.map(b => b.split(/[/／・]/).map(s => s.trim())).find(b => b.length && b.every(s => SC.test(s))) || [], ex = br.filter(b => !b.split(/[/／・]/).every(s => SC.test(s.trim())));
    if (!ws.some(w => w[0] === n)) ws.push([n, sc.join('・'), ex.join('・').replace(/~/g, '〜')]); for (const e of en.get(n) || []) if (kset.has(e)) { hit.add(e); wsame++; break; } }
  for (const w of kset) if (!hit.has(w)) rep.wsOnlyL.push(x.ja + ':' + w);
  out[id] = { k: key, j: js, w: flat(R['武器'] || ''), ws, ab: flat(R['アビリティ'] || ''), m: flat(R['魔法'] || ''), o: flat([R['特性'], R['その他']].filter(Boolean).join('、')), get: (X[id] || {}).get || [], act: (X[id] || {}).act || [] }; });
fs.writeFileSync('src/trusts.json', JSON.stringify(out)); console.log('名前の対応', ids.map((id, i) => T[id].en + '=' + keys[i]).filter(s => { const [a, b] = s.split('='); return k1(a).slice(0, 4) !== b.slice(0, 4); }).join(' '));
console.log('メインジョブ一致', same, '違い', rep.job.join('・')); console.log('WS一致', wsame, '元だけにある', rep.wsOnlyL.length, rep.wsOnlyL.join(' ')); console.log('名前がデータに無く外した', rep.drop.length, rep.drop.join(' ・ '));
