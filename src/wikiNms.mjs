// LandSandBoat（data/mobs.json の nms）に無い、アドゥリン以後のエリアのNMを足す（2026-12-10 ボス「詳細は最悪足りなくても、項目は全部載せる勢いに」）。
// 元は FFXIclopedia（CC BY-SA 3.0）の Category:Notorious Monsters の各ページ（tools/nms/fetch.mjs → src/wiki_nms.json）。
// 足すのは、エリア番号 256 以上（アドゥリン・ウルブカ・エスカ・醴泉島など）と Sortie の〔Ｕ２〕で、同じエリアに同じ名前のNM（エミネンスの記録を含む）が無い物だけ。
// mobsData を直す：nms[エリア] に名前を足し、nmWiki['エリア|名前'] = [落とす物のアイテム番号...] を置く（地図ページで ※印・出典の注記に使う）
import fs from 'node:fs';
import path from 'node:path';

export const WIKI_NM_MIN_ZONE = 256;
// 256 未満でも足すエリア：ラ・カザナル宮外郭〔Ｕ２〕（Sortie の舞台）・〔Ｕ３〕
const EXTRA_ZONES = new Set([133, 189]);
// ウィキの地名の書き方 → data/zones.lua の英語名
const ZALIAS = { "outer ra'kaznar (u)": "outer ra'kaznar [u1]", "outer ra'kaznar (u1)": "outer ra'kaznar [u1]", "outer ra'kaznar (u2)": "outer ra'kaznar [u2]", "outer ra'kaznar (u3)": "outer ra'kaznar [u3]" };

export function addWikiNms(mobsData, { ROOT, items, zones, mobName = n => n }) {
  const f = path.join(ROOT, 'src', 'wiki_nms.json');
  mobsData.nmWiki = {};
  if (!fs.existsSync(f) || !mobsData.nms) return 0;
  const W = JSON.parse(fs.readFileSync(f, 'utf8'));
  const low = s => String(s || '').trim().toLowerCase();
  const znorm = s => { let k = low(s); k = ZALIAS[k] || k; return k.replace(/\s*\(([a-z]\d?)\)$/, ' [$1]').replace(/^the /, '').replace(/['’]/g, ''); };
  const zoneBy = new Map(); for (const z of zones.values()) if (z.en && z.ja && z.ja !== 'unknown' && !zoneBy.has(znorm(z.en))) zoneBy.set(znorm(z.en), z.id);
  const itemBy = new Map(); for (const it of items.values()) if (it.ja && it.ja !== '.' && it.category !== 'Gil') for (const k of [it.en, it.enl]) if (k && !itemBy.has(low(k))) itemBy.set(low(k), it.id);
  const nk = s => low(mobName(s)).replace(/[^a-z0-9]/g, '');
  const have = new Map(); const add = (z, n) => { if (!have.has(+z)) have.set(+z, new Set()); have.get(+z).add(nk(n)); };
  for (const [z, l] of Object.entries(mobsData.nms)) for (const n of l) add(z, n);
  for (const [, n, zs] of mobsData.roe || []) for (const z of zs) add(z, n);
  let added = 0;
  for (const [title, o] of Object.entries(W).sort((a, b) => a[0].localeCompare(b[0]))) {
    const name = title.replace(/\s*\(NM\)$/i, '').trim();
    for (const [zn, drops] of o.d) {
      let z = zoneBy.get(znorm(zn));
      // Sortie のNM（Aita・Leshonn など）はウィキでは Delve と同じ「Outer Ra'Kaznar (U)」。〔Ｕ２〕に置く
      if (o.s && /^outer ra'kaznar \(u\d?\)$/i.test(zn.trim())) z = 133;
      if (z == null || (z < WIKI_NM_MIN_ZONE && !EXTRA_ZONES.has(z))) continue;
      const k = z + '|' + name;
      if (!(k in mobsData.nmWiki)) {
        if ((have.get(z) || new Set()).has(nk(name))) continue;
        (mobsData.nms[z] = mobsData.nms[z] || []).push(name); add(z, name); added++;
        mobsData.nmWiki[k] = [];
      }
      for (const d of drops) { const id = itemBy.get(low(d)); if (id && !mobsData.nmWiki[k].includes(id)) mobsData.nmWiki[k].push(id); }
    }
  }
  return added;
}
