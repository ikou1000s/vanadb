// フェイス1体ずつのページに足す節（2026-12-25・Addness fc1958b6）
//  ・src/trusts.json＝ジョブ・武器・WS・アビリティ・特性・習得・動き方（元はFF11用語辞典の各フェイスの記事。事実だけを自分の言葉で。手で回す：tools/trusts/）
//  ・data/lsb.json の trustUse＝使う魔法と使い始めるレベル（毎日取り直す）
import fs from 'node:fs'; import path from 'node:path';
const k1 = e => String(e).toLowerCase().replace(/['.]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const clean = s => String(s || '').replace(/[(（][^()（）]*[?？][^()（）]*[)）]/g, '').split('、').map(x => x.trim()).filter(x => x && x !== 'なし' && !/[?？]/.test(x)).join('、').replace(/~/g, '〜').replace(/～/g, '〜');
export function trustPage({ ROOT, lsb, spells, wss, items, esc, BASE, SC_JA, hasPage, cipherOf, spAcq, jobJa }) {
  const f = path.join(ROOT, 'src', 'trusts.json'), T = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}, U = (lsb && lsb.trustUse) || {}, SK = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'trust_wsskill.json'), 'utf8')); // SK＝技と参照スキル（公式の2026年5月の告知 64114 の表）
  const spBy = new Map(); for (const s of spells.values()) if (s.ja && s.type !== 'Trust' && !spBy.has(k1(s.en))) spBy.set(k1(s.en), s);
  const wsBy = new Map(); for (const w of wss.values()) if (w.ja && !wsBy.has(w.ja)) wsBy.set(w.ja, w);
  const name = id => (spells.get(id) || {}).ja || '', ln = id => `<a href="${BASE}spell/${id}.html">${esc(name(id))}</a>`;
  // 使い始めるLv：メインジョブが覚えない魔法で、サポートジョブのLvの2倍に届いていない数字は、サポの半減を見込んでいない（ライオンIIの空蝉など）ので出さない。用語辞典に数字があればそれを使う
  const learn = s => new Map([...String(s.levels || '').matchAll(/\[(\d+)\]\s*=\s*(\d+)/g)].map(m => [+m[1], +m[2]]));
  const useOf = x => (U[x.k] || { sp: [] }).sp.map(([k, lv]) => { const s = spBy.get(k); if (!s) return null; const t = [...String(x.m).matchAll(/([^、()（）\s]+)[(（]Lv\s*(\d+)/g)].find(m => m[1] === s.ja); if (t) return [s, +t[2]]; const l = learn(s), sub = l.get(x.j[1]); return [s, !l.has(x.j[0]) && !(sub && lv >= Math.min(sub * 2, 99)) ? 0 : lv]; }).filter(Boolean);
  // 用語辞典の「使う魔法」のうち、元データ（trustUse）に同じ種類が1つも無い物（2026-12-31）。段（I〜V）の違いと、「状態異常回復魔法」「精霊」などのまとめ書きは比べない
  const sbase = n => n.replace(/[:：][壱弐参]$/, '').replace(/(VIII|VII|VI|IV|V|III|II|I)$/, ''), sBase = new Map(); for (const z of spells.values()) if (z.ja && z.type !== 'Trust' && !sBase.has(sbase(z.ja))) sBase.set(sbase(z.ja), z);
  const songs = ['メヌエット', 'ミンネ', 'マーチ', 'マドリガル', 'エレジー', 'ピーアン', 'バラード', 'プレリュード'];
  const more = (x, sp) => { const have = sp.map(([o]) => sbase(o.ja)), l = []; for (const t of String(x.m).replace(/[(（][^)）]*[)）]/g, '').replace(/[光闇]モード：/g, '').split(/[、/・]/)) { const b = sbase(t.trim().replace(/[I1]+[~～〜].*$/, '')); if (!b || l.includes(b) || have.some(h => h === b || h.endsWith(b))) continue; if (sBase.has(b) || songs.includes(b)) l.push(b); } return l; };
  const lvT = lv => (lv ? ` <small>Lv${lv}</small>` : '');
  const bySpell = new Map(), byWs = new Map();
  for (const [id, x] of Object.entries(T)) { if (!name(+id)) continue; for (const [s, lv] of useOf(x)) { if (!bySpell.has(s.id)) bySpell.set(s.id, []); bySpell.get(s.id).push([+id, lv]); } for (const [n] of x.ws) { const w = wsBy.get(n); if (w) { if (!byWs.has(w.id)) byWs.set(w.id, []); byWs.get(w.id).push(+id); } } }
  const jobs = s => { const x = T[s.id]; return x && jobJa(x.j[0]) ? [x.j[0], x.j[1]] : null; };
  const html = s => { const x = T[s.id]; if (!x) return ''; let h = '';
    const c = cipherOf.get(s.ja), get = (x.get || []).map(g => `<li>${esc(g)}</li>`); if (c && hasPage(c)) get.unshift(`<li>「<a href="${BASE}item/${c}.html">${esc(items.get(c).ja)}</a>」を、三国のフェイス担当の人に渡す${spAcq(s)}</li>`);
    if (get.length) h += `<h2 id="get">習得のしかた</h2><ul class="acq">${get.join('')}</ul>`;
    if ((x.act || []).length) h += `<h2 id="act">動き方</h2><ul class="acq">${x.act.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`;
    const row = (n, v) => (v ? `<li>${n}：${esc(v)}</li>` : ''), ft = row('武器', clean(x.w)) + row('アビリティ', clean(x.ab)) + row('特性・そのほか', clean(x.o));
    const sp = useOf(x);
    if (ft) h += `<h2 id="ft">武器・アビリティ・特性</h2><ul class="acq">${ft}</ul>`;
    if (x.ws.length) h += `<h2 id="uws">使うWS <span class="cnt">${x.ws.length}件</span></h2><div class="tw"><table class="grid"><tr><th>WS</th><th>連携属性</th><th>補足</th></tr>${x.ws.map(([n, sc, ex]) => { const w = wsBy.get(n), c2 = sc || (w ? [w.skillchain_a, w.skillchain_b, w.skillchain_c].filter(Boolean).map(z => SC_JA[z] || z).join('・') : ''); return `<tr><th>${w ? `<a href="${BASE}ws/${w.id}.html">${esc(n)}</a>` : esc(n)}</th><td>${esc(c2) || '—'}</td><td>${esc(clean(ex)) || '—'}</td></tr>`; }).join('')}</table></div>`;
    if (SK[s.id]) { const g = new Map(); for (const [t, k] of SK[s.id]) { if (!g.has(k)) g.set(k, []); g.get(k).push(t); } h += `<h2 id="skl">戦闘スキルで強さが変わる技</h2><ul class="acq">${[...g].map(([k, l]) => `<li><b>${esc(k)}スキル</b>：${l.map(esc).join('・')}</li>`).join('')}</ul><p class="note">2026年5月から、これらの技が戦闘スキルの値を使うようになりました（公式の告知）。<a href="${BASE}trust.html#strong">フェイスポイント</a>で戦闘スキルを上げると、技にも効きます。</p>`; }
    if (sp.length) h += `<h2 id="usp">使う魔法と、使い始めるレベル <span class="cnt">${sp.length}件</span></h2><p class="same">${sp.map(([o, lv]) => `<a href="${BASE}spell/${o.id}.html">${esc(o.ja)}${lvT(lv)}</a>`).join('')}</p>${(l => (l.length ? `<p>FF11用語辞典には、ほかに次の魔法も使うと書かれています：${l.map(n => { const z = sBase.get(n); return z ? `<a href="${BASE}spell/${z.id}.html">${esc(n)}</a>` : esc(n); }).join('・')}（使い始めるレベルは未確認）</p>` : ''))(more(x, sp))}`; else if (clean(x.m)) h += `<h2 id="usp">使う魔法</h2><p>${esc(clean(x.m))}</p>`;
    return h + `<p class="note">フェイスの動きや使う技は、バージョンアップで変わることがあります。キャンペーンやイベントでもらう物は、時期によって手に入りません。呼べる数の増やし方は <a href="${BASE}trust.html">フェイスの呼べる数と使い方</a>。</p>\n`; };
  const spellUsers = s => { const l = bySpell.get(s.id); return l ? `<h2 id="tru">${esc(s.ja)}を使うフェイス <span class="cnt">${l.length}体</span></h2><p class="same">${l.sort((a, b) => (a[1] || 999) - (b[1] || 999) || a[0] - b[0]).map(([id, lv]) => `<a href="${BASE}spell/${id}.html">${esc(name(id))}${lvT(lv)}</a>`).join('')}</p><p class="note">Lvは、そのフェイスが使い始めるレベルです。書いていない物は、レベルが確かめられていません。</p>\n` : ''; };
  const wsUsers = w => { const l = byWs.get(w.id); return l ? `<h2 id="tru">${esc(w.ja)}を使うフェイス <span class="cnt">${l.length}体</span></h2><p class="same">${l.map(ln).join('')}</p>\n` : ''; };
  // 説明文（検索結果に出る文）に入れる習得のしかた。長い時は手順の区切りで止めて「ほか」（2026-12-26）
  const getText = s => { const x = T[s.id]; if (!x) return ''; const c = cipherOf.get(s.ja), g = [...(x.get || [])]; if (!g.length && c && hasPage(c)) g.push(`「${items.get(c).ja}」を三国のフェイス担当の人に渡す`); const l = []; for (const t of g) { if (l.length && (l.join(' → ') + t).length > 90) { l.push('ほか'); break; } l.push(t); } return l.join('／'); };
  return { html, jobs, spellUsers, wsUsers, getText, n: Object.keys(T).length };
}
