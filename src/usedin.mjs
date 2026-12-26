// 品のページの「使い道（外のウィキから）」：使うクエスト・ミッション、メイジャンの試練、装束・レリック武器の強化、昇級試験、カードとフュエル（2026-12-25・Addness fc1958b6）
// 元：src/usedin.json（tools/usedin/make.mjs。FFXIclopedia・CC BY-SA 3.0 の「Other Uses」を、サイトの日本語名につないだ物）
import fs from 'node:fs';
const D = JSON.parse(fs.readFileSync(new URL('./usedin.json', import.meta.url), 'utf8'));
// 記事に名前が出るだけで、渡しても進まない物（用語辞典 9453・33862 と照らした・12/26）。usedin.json を作り直しても外れるように、ここで外す
const { _説明, ...NOT } = JSON.parse(fs.readFileSync(new URL('./usedin_not.json', import.meta.url), 'utf8'));
for (const [q, l] of Object.entries(NOT)) for (const i of l) for (const T of [D, ...Object.values(D)]) { const x = T && T[i]; if (x && Array.isArray(x.q)) { x.q = x.q.filter(v => v[2] !== q); if (!x.q.length) delete x.q; if (!Object.keys(x).length) delete T[i]; } }
const G = { 木工: 'wood', 鍛冶: 'smith', 彫金: 'gold', 裁縫: 'cloth', 革細工: 'leather', 骨細工: 'bone', 錬金術: 'alchemy', 調理: 'cook', 釣り: 'fish' }, EL = '炎氷風土雷水光闇', CARD = ['ファイア', 'アイス', 'ウィンド', 'アース', 'サンダー', 'ウォータ', 'ライト', 'ダーク'].map(x => x + 'カード');
const src = '<p class="note">外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）から。いくつかの品から1つを選んで渡すクエストも入っています。これで全部とは限りません。</p>';
import { questMark } from './questinfo.mjs';
// 作った時に日本語名が当たらなかったクエスト（2026-12-26。名前が空で出ていた9品）
const QJA = { 'jeuno:Past Reflections': '双対の力', 'other:Glittering Gals': 'たね★うえ？', 'jeuno:Hook, Line, and Sinker': '冤罪' };
for (const T of [D, ...Object.values(D)]) for (const x of Object.values(T || {})) if (x && Array.isArray(x.q)) { for (const v of x.q) if (!v[3]) v[3] = QJA[v[2]] || ''; const l = x.q.filter(v => v[3]); if (l.length < x.q.length) { console.log('使うクエストの名前が空', x.q.filter(v => !v[3]).map(v => v[2]).join('・')); x.q = l; } }
export function usedIn(id, { items, esc, BASE, has, gear = () => '' }) { // gear(装備の番号)：部位・Lv・ジョブと性能の文の1行（装備以外の品のページだけ・2026-12-26）
  // has(クエストの行id)：進め方から出した「渡す品」に、もうあるか
  const x = D[id] || {}, it = items.get(id) || {}, li = l => { const f = l.slice(0, 12), r = l.slice(12); return `<ul class="acq">${f.join('')}</ul>${r.length ? `<details><summary>残りの${r.length}件も見る</summary><ul class="acq">${r.join('')}</ul></details>` : ''}`; };
  const il = i => { const e = items.get(i); return e ? `<li><b><a href="${BASE}item/${i}.html">${esc(e.ja)}</a></b>${wear ? '' : gear(i)}</li>` : ''; }, wear = ['Weapon', 'Armor'].includes(it.category), cnt = n => ` <span class="cnt">${n}件</span>`; let h = '';
  if (CARD.includes(it.ja)) h += `<p><a href="${BASE}job/cor.html">コルセア</a>のアビリティ「クイックドロー」で使います。</p>`;
  else if (/^[炎氷風土雷水光闇]のフュエル$/.test(it.ja || '')) h += `<p><a href="${BASE}synergy.html">錬成</a>で使う錬成窯に渡すと、${it.ja[0]}のフュエルが50増えます。</p>`;
  const q = (x.q || []).filter(v => !has(v[2])); if (q.length) h += `<h3>使うクエスト・ミッション${cnt(q.length)}</h3>${li(q.map(v => `<li><b><a href="${BASE}${v[0]}/${v[1]}.html#r-${encodeURIComponent(v[2])}">${esc(v[3])}</a></b>${wear || v[0] !== 'quest' ? '' : questMark(v[2], 'all')}</li>`))}`;
  if (x.t) h += `<h3>メイジャンの試練で使う${cnt(x.t.length)}</h3><p>この品を使う試練で、次の装備ができます。</p>${li(x.t.map(il))}`;
  if (x.u) h += `<h3>装備の強化で使う${cnt(x.u.length)}</h3>${li(x.u.map(il))}`;
  if (x.g) h += `<h3>合成の昇級試験で使う</h3>${li(x.g.map(v => `<li><b><a href="${BASE}craftguild.html#${G[v[0]]}">${v[0]}の昇級試験</a></b></li>`))}`;
  return h ? `<h2 id="use2">使い道${q.length || x.t || x.u || x.g ? '（クエスト・試練・強化）' : ''}</h2>${h}${src}` : '';
}
