// 装備の入手方法（FFXIclopedia・CC BY-SA 3.0 の「How to Obtain」。src/obtain.json・tools/obtain/fetch.mjs）を、日本語の名前に置き換えて出す
// 見出し（入手の種類）は日本語に、地名・アイテム名・だいじなものは日本語の名前に（地名は地図へリンク）。説明の文は英語のまま。
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';

const HEAD = {
  'odyssey': 'オデシー', 'sortie': 'ソーティ', 'ambuscade': 'アンバスケード', 'omen': 'オーメン', 'dynamis': 'デュナミス', 'dynamis - divergence': 'デュナミス-ダイバージェンス', 'dynamis divergence': 'デュナミス-ダイバージェンス',
  'mog bonanza': 'モグボナンザ', 'high-tier mission battlefields': '高難度ミッションバトル', 'high-tier battlefields': '高難度バトル', 'unity concord': 'ユニティ', 'unity': 'ユニティ', 'unity wanted battles': 'ユニティ・ウォンテッド',
  'sparks': 'スパークス', 'sparks of eminence': 'スパークス', 'records of eminence': 'エミネンス・レコード', 'domain invasion': 'ドメインベージョン', 'geas fete': 'ギアスフェット', 'escha': 'エスカ', 'reisenjima': '醴泉島',
  'vagary': 'ヴァガリー', 'skirmish': 'スカーム', 'voidwatch': 'ヴォイドウォッチ', 'abyssea': 'アビセア', 'assault': 'アサルト', 'salvage': 'サルベージ', 'nyzul isle': 'ナイズル島', 'nyzul isle investigation': 'ナイズル島',
  'einherjar': 'アインヘリヤル', 'limbus': 'リンバス', 'campaign': 'カンパニエ', 'wildskeeper reives': 'ワイルドキーパー・レイヴ', 'reives': 'レイヴ', 'coalition assignments': '傭兵の依頼',
  'quest': 'クエスト', 'quests': 'クエスト', 'mission': 'ミッション', 'missions': 'ミッション', 'synthesis': '合成', 'crafting': '合成', 'desynthesis': '合成分解', 'synergy': '錬成',
  'purchased from': 'お店', 'vendor': 'お店', 'vendors': 'お店', 'npc': 'NPC', 'dropped from': 'ドロップ', 'drop': 'ドロップ', 'drops': 'ドロップ', 'stolen from': 'ぬすむ', 'treasure casket': '宝箱（トレジャーキャスケット）', 'treasure chests': '宝箱', 'chests': '宝箱',
  'aeonic weapons': 'エーオニック', 'mythic weapons': 'ミシック', 'relic weapons': 'レリック', 'empyrean weapons': 'エンピリアン', 'ergon weapons': 'エルゴン', 'magian trials': '魔法試練', 'magian': '魔法試練',
  'reforged artifact armor': 'AF（リフォージ）', 'reforged relic armor': 'レリック装束（リフォージ）', 'reforged empyrean armor': 'エンピリアン装束（リフォージ）', 'reforged artifact armor +2': 'AF＋2（リフォージ）', 'reforged artifact armor +3': 'AF＋3（リフォージ）',
  'reforged relic armor +2': 'レリック装束＋2', 'reforged relic armor +3': 'レリック装束＋3', 'reforged empyrean armor +2': 'エンピリアン装束＋2', 'reforged empyrean armor +3': 'エンピリアン装束＋3',
  'login campaign': 'ログインキャンペーン', 'kupon': 'クーポン', 'gobbie mystery box': 'ゴブリンの不思議箱', 'mog garden': 'モグガーデン', 'fishing': '釣り', 'chocobo digging': 'チョコボ掘り', 'helm': '採集',
  'battlefield': 'バトルフィールド', 'bcnm': 'BCNM', 'ksnm': 'KSNM', 'enm': 'ENM', 'hennetiel': 'ヘンネ', 'delve': 'メナス', 'master trials': 'マスタートライアル', 'ambuscade armor': 'アンバスケード装束',
  'auction house': '競売', 'bazaar': 'バザー', 'trade': 'トレード', 'exchange': '交換', 'conquest points': '個人戦績', 'imperial standing': '軍票', 'allied notes': '戦績', 'bayld': 'ベヤルド', 'gallimaufry': 'ガリモーフリ',
  'dropped by': 'ドロップ', 'trial of the magians': '魔法試練', 'merchants': 'お店', 'guild merchants': 'ギルドのお店', 'special event': 'イベント', 'special events': 'イベント', 'dealer moogle': 'ディーラーモーグリ',
  'abjuration': '呪物（アブジュレーション）', 'ambuscade rewards': 'アンバスケード', "aurix's relic reforging service": 'レリックの強化（Aurix）', 'unity concord wanted battles': 'ユニティ・ウォンテッド', 'walk of echoes': 'ウォークオブエコーズ', 'domain points exchange': 'ドメインポイントの交換',
  'reforged relic armor +4': 'レリック装束＋4', 'reforged artifact armor +4': 'AF＋4', 'reforged empyrean armor +1': 'エンピリアン装束＋1', 'reforged relic armor +1': 'レリック装束＋1', 'reforged artifact armor +1': 'AF＋1', 'meeble burrows': 'ミーブル・バローズ', 'tenshodo coffer': '天晶堂の箱',
  'nyzul isle uncharted area survey': 'ナイズル島（未踏査区域）', 'festive moogle': 'フェスティブモーグリ', "peacekeepers' coalition": '傭兵（平和維持の連合）', 'repeat login campaigns': 'ログインキャンペーン', 'repeat login campaign': 'ログインキャンペーン', 'curio vendor moogle': 'よろず屋モーグリ', 'legion': 'レギオン',
  'notes': 'メモ', 'prime weapon tempering': 'プライム武器の鍛錬', 'other': 'そのほか', 'assault points': 'アサルトの戦績', 'limbus rewards': 'リンバス', 'battle trophies': '戦利品', 'gold sturdy pyxis': '頑丈な箱（金）', 'wildskeeper reive': 'ワイルドキーパー・レイヴ', 'garrison': '駐屯軍（ガリスン）',
  'skcnm': 'SKCNM', 'voidwatch notorious monsters': 'ヴォイドウォッチ', 'moblin maze mongers': 'メイズモンガー', 'alluvion skirmish': 'アルビオン・スカーム', 'mellidopt wing exchange': 'メリドプトの羽根の交換', 'merchant': 'お店', 'quest rewards': 'クエスト', 'mission rewards': 'ミッション',
};
const EL = { fire: '火', ice: '氷', wind: '風', earth: '土', lightning: '雷', thunder: '雷', water: '水', light: '光', dark: '闇' };

export function makeObtain(ctx) {
  const { ROOT, DATA, items, esc, BASE, hasPage, mapZs } = ctx;
  const f = path.join(ROOT, 'src', 'obtain.json');
  const data = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  const low = s => String(s || '').trim().toLowerCase();
  const itemBy = new Map(); for (const it of items.values()) for (const k of [it.en, it.enl, (it.enl || '').replace(/^[a-z]+(?: [a-z]+)? of /, '')]) if (k && !itemBy.has(low(k))) itemBy.set(low(k), it.id);
  const Z = fs.existsSync(path.join(DATA, 'zones.lua')) ? readLua(path.join(DATA, 'zones.lua')) : new Map();
  const zoneBy = new Map(); for (const z of Z.values()) if (z.en && z.ja && z.ja !== 'unknown') zoneBy.set(low(z.en), z);
  const KI = fs.existsSync(path.join(DATA, 'key_items.lua')) ? readLua(path.join(DATA, 'key_items.lua')) : new Map();
  const kiBy = new Map(); for (const k of KI.values()) if (k.en && k.ja) kiBy.set(low(k.en), k.ja);
  const zoneHtml = (name, grid) => { const z = zoneBy.get(low(name)); const ja = z ? z.ja : name; const t = esc(ja) + (grid ? ` (${esc(grid)})` : ''); return z && mapZs.has(z.id) ? `<a href="${BASE}maps/${z.id}.html">${t}</a>` : t; };
  const linkHtml = (target, text) => {
    const t = target.replace(/#.*$/, '').replace(/_/g, ' ').trim();
    const id = itemBy.get(low(t)); if (id) return hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc((items.get(id) || {}).ja || t)}</a>` : esc((items.get(id) || {}).ja || t);
    const z = zoneBy.get(low(t)); if (z) return zoneHtml(t);
    const k = kiBy.get(low(t)); if (k) return `「${esc(k)}」`;
    const h = HEAD[low(t)]; if (h) return esc(h);
    return esc(text || t);
  };
  // 1行の書き方（ウィキの記法）を HTML に
  const line = s => {
    let h = esc(s);
    h = h.replace(/\{\{KeyItem\}\}\s*/gi, 'だいじなもの');
    h = h.replace(/\{\{Location\|([^|}]+)(?:\|([^|}]+))?[^}]*\}\}/gi, (m, z, g) => '\u0000' + zoneHtml(z.replace(/&amp;/g, '&'), g) + '\u0001');
    h = h.replace(/\{\{Price\|([\d,]+)[^}]*\}\}/gi, (m, n) => Number(n.replace(/,/g, '')).toLocaleString() + 'ギル');
    h = h.replace(/\{\{Element\|([A-Za-z]+)[^}]*\}\}/gi, (m, e) => EL[low(e)] || e);
    h = h.replace(/\{\{Cl\|([^|}]+)(?:\|([^|}]+))?\}\}/gi, (m, a, b) => '\u0000' + linkHtml(a.replace(/&amp;/g, '&'), b || a) + '\u0001');
    h = h.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, a, b) => '\u0000' + linkHtml(a.replace(/&amp;/g, '&').replace(/&#39;|&quot;/g, "'"), b) + '\u0001');
    h = h.replace(/\[https?:[^\s\]]+\s+([^\]]+)\]/g, '$1').replace(/\{\{[^}]*\}\}/g, '').replace(/\{\{.*$/, '').replace(/^.*?\}\}/, '').replace(/'''|''/g, '').replace(/\s*-\s*$/, '');
    return h.replace(/\u0000|\u0001/g, '').replace(/\s+/g, ' ').trim();
  };
  const head = s => { const t = s.replace(/\{\{cl\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1').replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1').replace(/'''|''/g, '').trim(); return HEAD[low(t)] || t; };
  const html = (id, hasOwn) => {
    const secs = data[id]; if (!secs) return '';
    const body = secs.map(([hd, ls]) => {
      // ウィキの表：{| |} ! の行は外し、|- で行を区切り、| の行のセルを「・」でつなぐ
      const rows = []; let cur = [];
      const flush = () => { if (cur.length) rows.push(cur.join(' ・ ')); cur = []; };
      let depth = 0; // 何行にもまたがる {{ … }} は読み飛ばす
      for (let l of ls) {
        const open = (l.match(/\{\{/g) || []).length, close = (l.match(/\}\}/g) || []).length;
        if (depth > 0) { depth += open - close; continue; }
        if (open > close) { depth = open - close; continue; }
        l = l.replace(/^[*#:]+\s*(?=\{\||\||!)/, '');
        if (/^\{\||^\|\}|^!/.test(l)) { if (/^\|\}/.test(l)) flush(); continue; }
        if (/^\|-/.test(l)) { flush(); continue; }
        if (/^\|/.test(l)) {
          for (const c of l.slice(1).split('||')) { const parts = c.split('|'); const v = parts.length > 1 && /=/.test(parts[0]) && !/\[\[|\{\{/.test(parts[0]) ? parts.slice(1).join('|') : c; if (v.trim()) cur.push(v.trim()); }
          continue;
        }
        flush(); rows.push(l);
      }
      flush();
      const items_ = rows.map(l => line(l.replace(/^[*#:]+\s*/, ''))).filter(Boolean).slice(0, 30);
      if (!items_.length && !hd) return '';
      return `${hd ? `<h4>${esc(head(hd))}</h4>` : ''}${items_.length ? `<ul class="acq wk">${items_.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}`;
    }).join('');
    if (!body) return '';
    const note = `<p class="note">外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener" target="_blank">CC BY-SA 3.0</a>）から。地名・アイテム名などは日本語にしています。説明の文は元の英語のままです。</p>`;
    return hasOwn ? `<details class="wkobt"><summary>ほかの入手方法（外のウィキから）</summary>${body}${note}</details>` : `<h3>入手方法（外のウィキから）</h3>${body}${note}`;
  };
  const kinds = id => { const secs = data[id]; return secs ? [...new Set(secs.map(([h]) => h && head(h)).filter(Boolean))] : []; };
  return { html, kinds, count: Object.keys(data).length };
}
