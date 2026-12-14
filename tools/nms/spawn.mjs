// 湧き方（FFXIclopedia の本文から・2026-12-15 常駐 fc1958b6）
// sp：'force'＝トリガー（???に品を渡す・クエスト中など）／'time'＝時間で湧く／'lot'＝PH（置き換わる元の敵）の抽選
// rt：[下, 上]（秒）＝時間で湧くNMの湧き直しの間隔。「[[Timed Spawn]]」の行に時間が書いてある時だけ
// どれが先に書いてあるかで決める（本文の最初の湧き方の説明を正とする）。本文に無く、カテゴリにだけ Forced Spawn がある時は force
const KIND = [['force', /\[\[\s*Forced Spawn/i], ['time', /\[\[\s*Timed Spawn/i], ['lot', /\[\[\s*Lottery Spawn/i]];
const UNIT = { h: 3600, m: 60 };
export function spawnOf(src) {
  const s = src.replace(/<!--[\s\S]*?-->/g, '');
  const hit = KIND.map(([k, re]) => [k, s.search(re)]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1])[0];
  if (!hit) return /\[\[\s*Category:\s*Forced Spawn/i.test(s) ? { sp: 'force' } : {};
  const o = { sp: hit[0] };
  if (hit[0] === 'time') {
    const line = s.slice(s.lastIndexOf('\n', hit[1]) + 1, (s.indexOf('\n', hit[1]) + 1 || s.length + 1) - 1).replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
    const m = /(?<![\d.:<>])(\d+(?:\.\d+)?)(?![:\d])(?:\s*(?:-|~|–|to)\s*(\d+(?:\.\d+)?))?\s*-?\s*(hours?|hrs?|minutes?|mins?)\b/i.exec(line);
    if (m) {
      const u = UNIT[m[3][0].toLowerCase()], a = +m[1] * u, b = (m[2] ? +m[2] : +m[1]) * u;
      if (a > 0 && b >= a && b <= 7 * 86400) o.rt = [a, b];
    }
  }
  return o;
}
