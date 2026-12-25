// カンパニエの任務（246件）の、やる事・人数・報酬・必要な勲章（2026-12-26・Addness fc1958b6）
// src/campaign_ops.json（tools/campaign/make.mjs が用語辞典 13969 の表から作る）と、src/missions_fill.json の minrank（FFXIclopedia）を使う。やる事の文は自分の言葉
import fs from 'node:fs'; import path from 'node:path';
const WHAT = [
  ['獣人血盟軍支配エリアでの カンパニエバトル', '獣人が支配するエリアで、カンパニエバトルに参加する'], ['自国軍支配エリアで カンパニエバトル', '所属する国が支配するエリアで、カンパニエバトルに参加する'],
  ['専用エリアにて 敵軍の御大将', '専用のエリアで、敵の総大将と戦う（フェイスを呼べる）。入る人の全員が、この任務を受けておく'], ['NMの討伐', 'NMを倒す'], ['専用エリアにて 逃走する', '専用のエリアで、逃げるモンスターを倒す'],
  ['専用エリアにて獣人を討伐', '専用のエリアで、獣人を倒す'], ['専用エリアにて NPCを守り', '専用のエリアで、味方を守りながらモンスターを倒す'], ['獣人血盟軍支配エリアの 拠点の調査', '獣人が支配するエリアの拠点を調べる'],
  ['獣人拠点に赴き', '獣人の拠点へ行き、？？？を調べる'], ['魔写器で', '魔写器で獣人を写す'], ['獣人血盟軍支配エリアの 拠点への工作', '獣人が支配するエリアの拠点に、破壊などの工作をする'], ['専用エリアにて NPCの訓練', '専用のエリアで、味方の訓練を手伝う'],
  ['専用エリアにて 負傷', '専用のエリアで、けがをした味方を助ける'], ['指定されたアイテム', '決められた品を集めて渡す'], ['敵を倒し補給物資', '敵を倒して、補給物資を奪う'], ['NPCの誘導', '味方を目的地まで案内する'],
  ['スノールを誘導', 'スノールを誘導して、敵の拠点にダメージを与える'], ['敵拠点の構造物', '敵の拠点の構造物を壊す'], ['だいじなものの運搬 （ヘヴィ', 'だいじなものを運ぶ（ヘヴィ・アムネジア・静寂が付く）'],
  ['だいじなものの運搬', 'だいじなものを運ぶ、または探す'], ['状況に応じた', '状況に合う輸送の道順を選ぶ'], ['合成レシピのクイズ', '合成のレシピのクイズに答える'], ['エリア内にある不審物', 'エリアの中の不審な物を見つける'], ['モンスターの討伐', 'モンスターを倒す'],
  ['画面内に次々', '次々に来る人へ、合う返事を選び続ける'], ['チョコボに乗り', 'チョコボに乗って、時間内に拠点へ着く'],
];
export function campaign({ ROOT, DATA, readLua, esc }) {
  const rd = f => { const p = path.join(ROOT, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}; };
  const O = rd('src/campaign_ops.json'), M = rd('src/missions_fill.json'), kF = path.join(DATA, 'key_items.lua'), medal = new Map(), miss = new Set();
  if (fs.existsSync(kF)) for (const x of readLua(kF).values()) if (/∮/.test(x.en || '')) medal.set(x.en.replace(/\s*∮+/, '').toLowerCase(), x.ja);
  const row = no => {
    const o = O[no]; if (!o) return '';
    const w = WHAT.find(([a]) => o.what.startsWith(a)); if (!w && !miss.has(o.what)) { miss.add(o.what); console.log('カンパニエ：文の無いやる事', o.what); }
    const mr = medal.get(((M['campaign:' + no] || {}).minrank || '').toLowerCase()), num = s => /^\d/.test(s) ? s.replace(/～/g, '〜').replace(/\d+/g, n => (+n).toLocaleString('en-US')) : '', e = num(o.exp), a = num(o.an);
    return [`<b>やる事</b>${w ? esc(w[1]) + '・' : ''}${esc(o.n.replace(/～/g, '〜'))}人（${esc(o.cat)}）`, e && a ? `<b>報酬</b>経験値 ${esc(e)}・連合軍戦績 ${esc(a)}` : '<b>報酬</b>経験値と連合軍戦績は無し（用語辞典の表による）', mr ? `<b>必要な勲章</b>${esc(mr)}から` : ''].filter(Boolean).map(h => `<small class="acq1 mf">${h}</small>`).join('');
  };
  const n = Object.keys(O).length;
  const top = n ? `<p class="lead">カンパニエの任務は、三国の過去の町にいる担当者から、受領券1枚で1つ受けられます。先に、三国のどれかの軍に入っておきます。券は7枚までたまり、途中で取り消すと戻りません。勲章の期限（地球時間で30日）が切れている間は受けられません。券は地球時間で1日に1枚もらえて、だいじなもの「星唄の煌めき【六奏】」があると10分に1枚になります。経験値は達成した時、連合軍戦績は報告した時にもらえます。</p>` : '';
  const note = n ? `<p class="note">「やる事」の人数と種類・報酬の数は、FF11用語辞典の<a href="https://wiki.ffo.jp/html/13969.html" rel="noopener" target="_blank">カンパニエops</a>の表から取りました（文は自分の言葉です）。報酬は大成功の時の幅で、レベルが低いと減ります。「必要な勲章」は FFXIclopedia（CC BY-SA 3.0）の欄からです。ゲームの中では確かめていません。</p>` : '';
  return { row, top, note, n };
}
