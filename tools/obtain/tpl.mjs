// 行 → [型, 穴の中身]（名前 [[...]]・テンプレート {{...}}・ジョブ名・数字 を {N1} {T1} {J1} {D1} の穴に）
// obtain.mjs の toTpl と同じ決まり（変える時は両方）
export const JOB_EN = ['Warrior', 'Monk', 'White Mage', 'Black Mage', 'Red Mage', 'Thief', 'Paladin', 'Dark Knight', 'Beastmaster', 'Bard', 'Ranger', 'Samurai', 'Ninja', 'Dragoon', 'Summoner', 'Blue Mage', 'Corsair', 'Puppetmaster', 'Dancer', 'Scholar', 'Geomancer', 'Rune Fencer'];
const JRE = new RegExp('\\b(' + JOB_EN.join('|') + ')\\b', 'g');
export const clean = l => l.replace(/^[*#:]+\s*/, '').replace(/'''|''/g, '').replace(/<ref[\s\S]*?<\/ref>/gi, '').replace(/<br\s*\/?>/gi, ' ').replace(/&nbsp;/gi, ' ').replace(/<\/?font[^>]*>/gi, '').replace(/==\s*Notes\s*==|__NOTOC__/gi, '').replace(/\[https?:[^\s\]]+\s+([^\]]+)\]/g, '$1').trim();
export const toTpl = l => {
  const N = [], T = [], D = [], J = [];
  let s = clean(l);
  s = s.replace(/\[\[[^\]]*\]\]/g, m => { N.push(m); return '\u0001N' + N.length + '\u0002'; });
  s = s.replace(/\{\{[^}]*\}\}/g, m => { T.push(m); return '\u0001T' + T.length + '\u0002'; });
  s = s.replace(JRE, m => { J.push(m); return '\u0001J' + J.length + '\u0002'; });
  s = s.replace(/\d[\d,.]*/g, (m, off, str) => { if (/[NTJ]/.test(str[off - 1])) return m; D.push(m); return '\u0001D' + D.length + '\u0002'; });
  s = s.replace(/\u0001([NTJD]\d+)\u0002/g, '{$1}').replace(/\s+/g, ' ').trim();
  return [s, { N, T, D, J }];
};
