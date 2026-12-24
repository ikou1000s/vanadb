// 組み立てを速くする（2026-12-25）：site/ に書いたページの中身を覚えておき、後の処理（検索・サイトマップ・パンくずなど）が読み直す時はディスクでなくそれを返す。
// 書き出しは今までどおりその場でディスクへ行うので、出来るファイルは同じ。覚えるのは文字列で書いた物だけ。消す・写す・名前を変える時は忘れる。
import fs from 'node:fs';
import path from 'node:path';
const M = new Map(), IN = path.sep + 'site' + path.sep, { writeFileSync, readFileSync } = fs; let hit = 0;
const key = p => (typeof p === 'string' ? path.resolve(p) : null);
const utf8 = o => o === 'utf8' || (o && o.encoding === 'utf8');
fs.writeFileSync = (p, d, o) => {
  const k = key(p), r = writeFileSync(p, d, o);
  if (k) { if (typeof d === 'string' && k.includes(IN) && (o == null || utf8(o))) M.set(k, d); else M.delete(k); }
  return r;
};
fs.readFileSync = (p, o) => {
  if (M.size && utf8(o)) { const k = key(p); if (k && M.has(k)) { hit++; return M.get(k); } }
  return readFileSync(p, o);
};
for (const n of ['appendFileSync', 'unlinkSync', 'copyFileSync']) { const f = fs[n]; fs[n] = (...a) => { const r = f(...a); for (const x of a.slice(0, 2)) { const k = key(x); if (k) M.delete(k); } return r; }; }
for (const n of ['rmSync', 'cpSync', 'renameSync']) { const f = fs[n]; fs[n] = (...a) => { const r = f(...a); if (M.size) for (const x of a.slice(0, 2)) { const k = key(x); if (k) for (const m of [...M.keys()]) if (m === k || m.startsWith(k + path.sep)) M.delete(m); } return r; }; }
process.on('exit', () => console.log('読み直しを省いた数', hit));
