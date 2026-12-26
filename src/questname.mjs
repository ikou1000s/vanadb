// 一覧の一言が「クエスト」だけの品に、クエストの名前を出す（2026-12-27・Addness fc1958b6）
// 元は src/obtain.json の「Quest」の節。行の頭がクエスト名のリンクか、「◯◯の途中でもらえる」とはっきり書いてある文（SAY）で、サイトのクエスト一覧にある物だけを使う。
// 「◯◯を終えた後に」のように受ける条件として出る名前は使わない（別の名前のクエストの事があるため）
import fs from 'node:fs';
import path from 'node:path';
import { fixQuests, JA_FIX } from './quest_fix.mjs';
// クエスト一覧に無いサブクエストや、クエストではない手に入れ方（2026-12-27）。用語辞典の記事で確かめた物（アドゥリンの指輪+1の7つは、アドゥリンリングの記事と、同じ組の前からある言い方に合わせた）。オファーリストに載らない物も、記事の呼び名のまま
export const QUEST_HAND = (() => { const o = {}, put = (t, ...ids) => ids.forEach(i => { o[i] = t; });
  put('クエスト：山師の海図', 91, 105, 15556); put('クエスト：山師の海図（2005年12月まで）', 15553); put('クエスト：海賊の海図', 18020, 18104);
  put('クエスト：ある刀鍛冶の依頼', 1153); put('クエスト：「虚ろなる闇」の調査', 14811);
  put('クエスト：コルセア装束', 14522, 14929, 15685); put('クエスト：ダンサー装束', 15002, 15003, 15746, 15747, 16138, 16139);
  put('クエスト：ジオ装束', 27786, 27926, 28346); put('クエスト：ルーニスト装束', 28347);
  put('獣人財宝', 13400, 13655, 14626); put('ミニクエスト', 5256, 5257, 5259); put('カードを束ねる', 5403, 5406, 5409);
  put('オートマトン工房で作ってもらう', 8194, 8195, 8196, 8197, 8198, 8225, 8226, 8227);
  put('ユグナス調査指令3', 25817); put('ユグナス調査指令4', 26523); put('アドゥリンの指輪の強化', 26192, 26193, 26195, 26197, 26198, 26199, 26202);
  put('あますず祭り', 3451); put('アルザビでの寄付', 5354); put('Hurr the Betrayer に作ってもらう', 1197); return o; })();
const qk = s => String(s || '').replace(/_/g, ' ').replace(/#.*$/, '').replace(/\s*\((Quest|Jeuno|Abyssea)\)\s*$/i, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const L = '\\[\\[:?([^\\]|]+)(?:\\|[^\\]]*)?\\]\\]', PRE = "^[\\s*:#;'•~-]*";
export const isQuestHead = h => /^\W*Quests?\W*$/i.test(String(h || ''));
const HEAD = new RegExp(PRE + '(?:Quest: |\\[\\[Abyssea - [^\\]]+\\]\\] - )?' + L);
const SAY = ['Given to you by \\[\\[[^\\]]+\\]\\] at the start of ', 'Reward for completing ', 'One of the four possible rewards from ', 'Obtained by starting the quest ', 'Trigger the ', 'As an optional objective of ',
  'After receiving the first cut scene in ', 'After flagging the (?=\\[\\[[^\\]]+\\]\\] quest)', 'Check the .{0,80} while on the quest ', '(?=\\[\\[[^\\]]+\\]\\] must be active)'].map(s => new RegExp(PRE + s + L, 'i'));
export function questNames(ROOT) {
  const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), Q = fixQuests(J('data/quests.json')), N = new Map(), own = new Set();
  // 同じ英語名で日本語名の違う物が2つある時（ミッションと同じ名前も）は、どれの事か分からないので使わない
  const put = (en, ja) => { const k = qk(en); if (k && ja) N.set(k, N.has(k) && N.get(k) !== ja ? '' : ja); };
  for (const a of Q.quests) for (const q of a.list) { own.add(qk(q.en)); put(q.en, q.ja || JA_FIX[a.key + '|' + q.en]); }
  for (const a of J('src/quests_wiki.json').areas) for (const q of a.list) if (!own.has(qk(q.en))) put(q.en, q.ja || JA_FIX[a.key + '|' + q.en]);
  for (const a of Q.missions || []) for (const m of a.list || []) put(m.en, m.ja);
  put('The Silent Forest', '静かなる森'); // どちらの元にも無く、src/quests.mjs で足しているクエスト
  const name = l => { for (const re of [HEAD, ...SAY]) { const m = re.exec(l), n = m && N.get(qk(m[1])); if (n) return n; } return ''; };
  const mark = l => /^[*:#]*/.exec(l)[0];
  return secs => { // 「クエスト」の節 → 一言（「クエスト：◯◯」）。2つ以上ある時は「ほか」を付ける。分からなければ空
    const out = []; let more = false;
    for (const [h, ls] of secs || []) if (isQuestHead(h)) { let open = true, m0 = null;
      for (const l of ls) { if (/^\s*\[\[[a-z]{2}:/.test(l)) continue; const n = name(l);
        if (n) { if (!out.includes(n)) out.push(n); m0 = m0 ?? mark(l); continue; }
        // 同じ段に並ぶ、一覧に無い手に入れ方（遠征軍など）。文や材料の並びが始まったら見ない
        if (open && m0 && mark(l) === m0 && HEAD.test(l)) more = true; else if (mark(l).length <= (m0 || '').length) open = false; } }
    return out.length ? `クエスト：${out[0]}${out.length > 1 || more ? 'ほか' : ''}` : ''; };
}
