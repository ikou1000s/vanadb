// 釣り：魚ごとの必要スキル・大きさ・釣れる場所・よく掛かるエサ（LandSandBoat・GPLv3）
import fs from 'node:fs';
import path from 'node:path';
import { readLua } from './lua.mjs';

// LandSandBoat の釣りの表はアドゥリン以後（ウルブカ・醴泉島・エスカ）やアビセアの魚を持っていない（12/10 ボス「センローサーディン・センローフロッグが無い」）。
// その分を、入手方法の取り込み（src/obtain.json・FFXIclopedia・CC BY-SA 3.0）の {{Fishing}} の欄から足す。
// 同じ日本語名の魚が LSB 側にある物（品番違いの堀ブナ 5789 など）・武器・金魚すくい（Super Scoop だけ）の観賞魚は足さない。
function wikiFish({ DATA, items, zones, have }) {
  const f = path.join(path.dirname(DATA), 'src', 'obtain.json');
  if (!fs.existsSync(f)) return [];
  const data = JSON.parse(fs.readFileSync(f, 'utf8'));
  const low = s => String(s || '').trim().toLowerCase();
  const itemBy = new Map(); for (const it of items.values()) for (const k of [it.en, it.enl]) if (k && !itemBy.has(low(k))) itemBy.set(low(k), it.id);
  const znorm = s => low(s).replace(/\s*\(([usd])\)$/, ' [$1]').replace(/^the /, '').replace(/['’]/g, '');
  const zoneBy = new Map(); for (const z of zones.values()) if (z.en && z.ja && z.ja !== 'unknown' && !zoneBy.has(znorm(z.en))) zoneBy.set(znorm(z.en), z.id);
  const haveJa = new Set([...have].map(id => (items.get(id) || {}).ja).filter(Boolean));
  const out = [];
  for (const [sid, secs] of Object.entries(data)) {
    const id = Number(sid); if (have.has(id)) continue;
    const it = items.get(id); if (!it || it.category === 'Weapon' || haveJa.has(it.ja)) continue;
    const sec = secs.find(s => s[0] === 'Fishing' && s[1].some(x => x.startsWith('{{Fishing'))); if (!sec) continue;
    // 「| 欄名 = 値」の後に「*…」の行が続く形
    const field = k => { const L = sec[1]; const i = L.findIndex(x => new RegExp('^\\|\\s*' + k + '\\s*=', 'i').test(x)); if (i < 0) return []; const v = [L[i].replace(/^[^=]*=\s*/, '')]; for (let j = i + 1; j < L.length && !L[j].startsWith('|') && L[j] !== '}}'; j++) v.push(L[j]); return v.filter(s => s.trim()); };
    const cap = field('skill cap').join(' ').replace(/\{\{[^}]*\}\}/g, '').replace(/'''.*$/, '').trim();
    let skill = null, skillTxt = '', m;
    if ((m = /unknown\s*\((\d+)\s*[~〜-]\s*(\d+)\)/i.exec(cap))) { skill = +m[1]; skillTxt = `${m[1]}〜${m[2]}?`; }
    else if ((m = /less than (\d+)/i.exec(cap))) { skill = +m[1] - 1; skillTxt = `${m[1]}未満`; }
    else if ((m = /^(\d+)\s*-\s*(\d+)/.exec(cap))) { skill = +m[1]; skillTxt = `${m[1]}〜${m[2]}`; }
    else if ((m = /^(\d+)\s*\+/.exec(cap))) { skill = +m[1]; skillTxt = `${m[1]}以上`; }
    else if ((m = /^(\d+)/.exec(cap))) { skill = +m[1]; skillTxt = m[1]; }
    const size = /large/i.test(field('size').join(' ')) ? 1 : 0;
    const where = [];
    for (const line of field('location')) {
      const zn = (/\{\{Location Tooltip\|[^}]*?area\s*=\s*([^|}]+)/i.exec(line) || /\{\{Location\|([^|}]+)/i.exec(line) || /\[\[([^\]|#]+)/.exec(line) || [])[1];
      const z = zn && zoneBy.get(znorm(zn.replace(/_/g, ' '))); if (z == null) continue;
      // 場所の細かい説明（12/10 ボス「場所の細かい説明も足して」）：エリア名の後ろの「(Lake)」「Ingress #5」「(F-5)」などを、LSB の釣り場の名前と同じく英語のまま小さく出す
      let note = line.replace(/^\s*\*\s*/, '').replace(/\[\[File:[^\]]*\]\]/gi, '')
        .replace(/\{\{Location Tooltip\|[^}]*?pos\s*=\s*([^|}]+)[^}]*\}\}/gi, ' $1 ')
        .replace(/\{\{Location\|[^|}]+((?:\|[^}]*)?)\}\}/gi, (m, rest) => ' ' + rest.split('|').map(s => s.trim()).filter(s => s && !/^map\s*=/i.test(s)).join(' ') + ' ')
        .replace(/\{\{[^}]*\}\}/g, '');
      let first = true;
      note = note.replace(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (m, t, x) => { if (first && zoneBy.get(znorm(t.replace(/_/g, ' '))) === z) { first = false; return ''; } return x || t; })
        .replace(/<br\s*\/?>/gi, ' ').replace(/'''?/g, '').replace(/&dagger;|†|⇦|\?{3}/g, ' ')
        .replace(/\s+/g, ' ').trim().replace(/^[-–:：,、\s]+/, '').replace(/[-–:：,、\s]+$/, '');
      if (/^\([^()]*\)$/.test(note)) note = note.slice(1, -1).trim();
      if (note.length > 60) note = note.slice(0, 58).replace(/\s+\S*$/, '') + '…';
      where.push([z, note]);
    }
    const baits = [];
    for (const line of field('bait')) {
      const b = /\[\[\s*([^\]|#]+)/.exec(line); const bid = b && itemBy.get(low(b[1])); if (!bid || baits.some(x => x[0] === bid)) continue;
      baits.push([bid, /\{\{fishing\|rec/i.test(line) ? 2 : 1]);
    }
    if (baits.length && baits.every(([b]) => low((items.get(b) || {}).en) === 'super scoop')) continue;
    if (!where.length && !baits.length) continue;
    out.push({ id, skill, skillTxt, size, where, baits: baits.sort((a, b) => b[1] - a[1]), wiki: true });
  }
  return out;
}

export function writeFishing(ctx) {
  const { items, head, foot, esc, BASE, ORIGIN, SITE, DATA, SITE_SHORT, VER, tile, lsb, hasPage } = ctx;
  if (!lsb || !lsb.fish || !lsb.fish.length) return { home: '', urls: [], count: 0 };
  const zones = fs.existsSync(path.join(DATA, 'zones.lua')) ? readLua(path.join(DATA, 'zones.lua')) : new Map();
  const iname = id => (items.get(id) || {}).ja || `#${id}`;
  const ilink = id => (hasPage(id) ? `<a href="${BASE}item/${id}.html">${esc(iname(id))}</a>` : esc(iname(id)));
  const zname = z => (zones.get(z) || {}).ja || `#${z}`;
  const base = lsb.fish.filter(f => items.get(f.id) && items.get(f.id).category !== 'Gil' && f.id < 65535);
  const extra = wikiFish({ DATA, items, zones, have: new Set(lsb.fish.map(f => f.id)) });
  const sk = f => f.skill == null ? 9999 : f.skill;
  const fish = [...base, ...extra].sort((a, b) => sk(a) - sk(b) || iname(a.id).localeCompare(iname(b.id), 'ja'));
  const band = s => s == null ? 'スキル不明' : s <= 10 ? '素人（〜10）' : s <= 20 ? '見習（11〜20）' : s <= 30 ? '徒弟（21〜30）' : s <= 40 ? '下級職人（31〜40）' : s <= 50 ? '名取（41〜50）' : s <= 60 ? '目録（51〜60）' : s <= 70 ? '印可（61〜70）' : s <= 80 ? '高弟（71〜80）' : s <= 90 ? '皆伝（81〜90）' : s <= 100 ? '師範（91〜100）' : '高級（101〜）';
  const groups = new Map(); for (const f of fish) { const g = band(f.skill); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(f); }
  const whereTxt = f => {
    const byZone = new Map(); for (const [z, a] of f.where) { if (!byZone.has(z)) byZone.set(z, new Set()); if (a && a !== 'Whole Zone') byZone.get(z).add(a); }
    const zl = [...byZone];
    if (!zl.length) return '<span class="nl">—</span>';
    return zl.slice(0, 8).map(([z, as]) => `${esc(zname(z))}${as.size ? `<small class="en">（${[...as].slice(0, 3).map(esc).join('・')}${as.size > 3 ? '…' : ''}）</small>` : ''}`).join('、') + (zl.length > 8 ? `<small class="nl">　ほか${zl.length - 8}か所</small>` : '');
  };
  const rel = 'fishing.html';
  const html = head(`釣りの一覧（${fish.length}種）｜必要スキル・釣れる場所・エサ｜${SITE_SHORT}`,
    `FF11の釣れる魚${fish.length}種を、必要スキルの低い順に。大きさ（小物・大物）、釣れるエリア、よく掛かるエサつき。釣った魚にチェックを付けられます。`, `${ORIGIN}/${rel}`)
    + `<main class="wide"><p class="crumb"><a href="${BASE}">トップ</a> › 釣り</p><h1>釣り <span class="cnt">${fish.length}種</span></h1>
<p class="lead">魚を必要スキルの低い順に並べています。エサは、よく掛かる（相性の良い）物を上から出しています。</p><section class="box"><h2 id="how" data-a="釣りの始め方・釣りのやり方・釣りギルド・釣りの上限">釣りのやり方</h2><ul><li>用意：竿を遠隔武器の欄に、エサを矢弾の欄に装備します。</li><li>始める：水辺で、メニューの「釣り」を選ぶか、/fish と打ちます。</li><li>掛かったら：左右に出る矢印と同じ向きのキーを押して、魚の体力を減らします。無くなったら決定キーで釣り上げます。体力が残ったまま決定キーを押すと、竿が折れるか、糸が切れます。</li><li>やめる時：モンスターなどが掛かった時は、キャンセルで糸を切れます。エサは無くなります。</li><li>1日に釣り上げられるのは200回ほどまで。日本時間の0時に戻ります。レベル20以上のジョブが1つも無い人と、始めて2週間たっていない人は、1日10回ほどで釣れなくなります。</li><li>釣りギルドはウィンダス港（C-8）の Thubu Parohren。営業時間と昇級試験は<a href="${BASE}craftguild.html">合成ギルドのページ</a>で。</li></ul><p class="note">外のウィキ（<a href="https://www.bg-wiki.com/ffxi/Category:Fishing" rel="noopener" target="_blank">BG-Wiki</a>）から（2026-12-25 に確認）。</p></section>
<div class="row"><label>名前</label><input type="search" class="tfilter" data-for="fs" placeholder="魚・エリア・エサの名前で絞る"></div>
<nav class="bands">${[...groups].map(([g, l]) => `<a href="#${encodeURIComponent(g)}" data-band="${esc(g)}">${esc(g)}<span>${l.length}</span></a>`).join('')}</nav>
<div class="tbl fishing" id="fs" data-ck="fs"><div class="r h"><div class="c-lv">スキル</div><div class="c-n">魚</div><div class="c-sz">大きさ</div><div class="c-fx">釣れる場所</div><div class="c-bt">よく掛かるエサ</div></div>
${[...groups].map(([g, l]) => `<div class="band" id="${esc(g)}" data-band="${esc(g)}">${esc(g)} <span>${l.length}件</span></div>` + l.map(f => `<div class="r" data-id="${f.id}"><div class="c-lv">${f.wiki ? esc(f.skillTxt || '—') : f.skill}</div><div class="c-n">${ilink(f.id)}${f.wiki ? '<sup class="nl" title="外のウィキから">※</sup>' : ''}<small>${esc((items.get(f.id) || {}).en || '')}</small></div><div class="c-sz">${f.size ? '<span class="tag big">大物</span>' : '小物'}</div><div class="c-fx">${whereTxt(f)}</div><div class="c-bt">${f.baits.slice(0, 5).map(([b]) => ilink(b)).join('、') || '<span class="nl">—</span>'}</div></div>`).join('')).join('')}</div>
<h2>釣り竿</h2><div class="tbl simple3"><div class="r h"><div class="c-n">竿</div><div class="c-fx">英語名</div></div>${lsb.rods.filter(r => items.get(r.id)).map(r => `<div class="r"><div class="c-n">${ilink(r.id)}</div><div class="c-fx">${esc(items.get(r.id).en)}</div></div>`).join('')}</div>
<p class="note">元データ：有志が公開しているデータ。必要スキル・場所・エサの相性は参考です。</p>${extra.length ? `<p class="note">※の付いた魚（${fish.filter(f => f.wiki).length}種・主にアドゥリン以後とアビセアの魚）は、外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・<a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener" target="_blank">CC BY-SA 3.0</a>）の釣りの欄から。スキルの「〜?」は目安です。場所の後ろの小さい字は、ウィキにある釣り場の説明（英語のまま）と地図の位置（F-5 など）です。この部分は同じ CC BY-SA 3.0 で使えます。</p>` : ''}</main><script src="${BASE}list.js?v=${VER['list.js']}"></script>` + foot;
  fs.writeFileSync(path.join(SITE, rel), html);
  const home = tile(`${BASE}fishing.html`, '釣り', fish.length, '釣', 'ex');
  return { home, urls: [`${ORIGIN}/${rel}`], count: fish.length };
}
