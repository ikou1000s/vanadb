// ソーティの戦利品の「使い道」と、プライムウェポンの段階ごとの強化の素材（2026-12-26・Addness fc1958b6）
// 元：用語辞典 38554（プライムウェポン）・38604・38800・38606・38926・39070・39071・39088。第2段階・サファイア・星・小箱は FFXIclopedia（src/obtain.json）とも一致。第3〜5段階の数は用語辞典だけ（公式フォーラム 60794 は素材の種類・ミッションの条件・月5個の上限だけを出していて、個数は無い。2026-12-26に原文を確認）
// FFXIclopedia の武器のページは、どの段階にも第2段階の素材（エイコンドライト1個・10,000）が書いてあるので、obtain.mjs でその節を出さない
import fs from 'node:fs'; import path from 'node:path';
const ST = [['第2段階', 'エイコンドライト', 1, 0, '10,000'], ['第3段階', 'オクタヘドライト', 2, 5, '1,000,000'], ['第4段階', 'ヘキサヘドライト', 3, 10, '2,500,000'], ['第5段階', 'メソシデライト', 4, 15, '5,000,000']];
export function primeIds(DATA) { const r = JSON.parse(fs.readFileSync(path.join(DATA, 'rema.json'), 'utf8')).prime; return new Set(r.filter(([n]) => !/^(プライム|原始)/.test(n)).flatMap(([, l]) => (l.length === 4 ? l : [])).concat([26492, 26493, 26494, 26495])); } // 後ろの4つ＝盾のドゥバン（rema.json に無い）
export function sortieUse({ DATA, items, esc, BASE }) {
  const by = new Map(); for (const [i, x] of items) if (x.ja && !by.has(x.ja)) by.set(x.ja, i);
  const l = n => { const i = by.get(n); if (!i) throw new Error('ソーティの使い道：品が無い ' + n); return `<a href="${BASE}item/${i}.html">${esc(n)}</a>`; }, id = n => { l(n); return by.get(n); };
  const tbl = `<div class="tw"><table class="grid"><tr><th>強化した後</th><th>ソーティの鉱石</th><th>${l('蝕みのプシュケー')}</th><th>ガリモーフリー</th></tr>${ST.map(([s, m, c, p, g]) => `<tr><th>${s}</th><td>${l(m)} ${c}個</td><td>${p ? p + '個' : '−'}</td><td>${g}</td></tr>`).join('')}</table></div>`;
  const how = `<p>シルバー・ナイフの Gama-Shama に、前の段階の武器と、次の物を渡します。受け取りは、ヴァナ・ディールの次の日です。第3段階から先は、「蝕世のエンブリオ」のミッションを全部終えている必要があります。</p>${tbl}<p class="note">第3段階から先に要る素材の種類と、ミッションの条件は、公式の告知（2023年5月24日）と同じです。公式は個数を出していないので、個数は用語辞典が元です。</p>`;
  const P = primeIds(DATA), use = new Map(), rema = `<a href="${BASE}rema.html#prime">プライムウェポンの一覧</a>`;
  const ore = ['いずれかのプライムウェポンの第1段階', 'いずれかのプライムウェポンの第2段階', 'いずれかのプライムウェポンの第3段階', 'プライムウェポンの第4段階'];
  ST.forEach(([s, m, c], k) => use.set(id(m), `<p>プライムウェポンを${s}に強化する時に、${c}個渡します。ソーティで、${ore[k]}を持っている人だけが手に入れられます。${k === 3 ? '下層のボスと、高い難易度（「深い闇へ……」）で戦った時に出ます。' : ''}</p>${how}<p class="note">${rema}</p>`));
  use.set(id('蝕みのプシュケー'), `<p>プライムウェポンを第3段階から先に強化する時に渡します。第5段階まで、合わせて30個です。手に入るのは1か月に5個までなので（公式の告知）、30個ためるには6か月かかります。</p>${how}<p class="note">${rema}</p>`);
  const emp = `<p class="note">相手は、リファーリア（H-8）の Ruspix です。要る物は、それぞれの装備のページにあります。<a href="${BASE}jobsets.html#empyrean">エンピリアン装束の一覧</a></p>`;
  use.set(id('カザナルサファイア'), `<p>エンピリアン装束（IL119）を「+1」から「+2」に打ち直す時に、1部位につき1個渡します。どのジョブも、どの部位も同じです。</p>${emp}`);
  use.set(id('大冥宮の星'), `<p>エンピリアン装束（IL119）を「+2」から「+3」に打ち直す時に、1部位につき1個渡します。どのジョブも、どの部位も同じです。</p>${emp}`);
  use.set(id('古びた小箱'), `<p>使うと、「？？？ピアス」（侍と忍者は「？？？耳飾り」）が1つ出ます。まれに「+1」が出ます。出たピアスを使うと、そのジョブだけが着けられる、性能の付いたピアスに変わります。</p><p class="note">付く性能は<a href="${BASE}augment.html">オーグメントの一覧</a>にあります。</p>`);
  return { acq: i => (P.has(+i) ? `<h3 id="reforge">強化で手に入る</h3>${how}` : ''), html: i => (use.has(+i) ? `<h2 id="sortieuse">使い道（ソーティ）</h2>${use.get(+i)}` : ''), size: use.size, n: P.size };
}
