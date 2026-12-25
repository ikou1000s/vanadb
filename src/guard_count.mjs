// data/*.json の節（いちばん上の項目）ごとの数。5未満の節は数の揺れが大きいので見ない
import fs from 'node:fs'; import path from 'node:path';
const FILES = ['lsb.json', 'mobs.json', 'quests.json', 'synth.json', 'desynth.json', 'aug.json', 'shops.json', 'helm.json', 'treasure.json', 'weather.json', 'garden.json', 'guildpoints.json', 'furnishing.json', 'puppet.json', 'automaton.json', 'jpgifts.json', 'despoil.json'];
export function counts(DATA) {
  const out = {};
  for (const f of FILES) { let o; try { o = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { continue; }
    const c = {}; if (Array.isArray(o)) c['（全体）'] = o.length; else for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') { const n = Array.isArray(v) ? v.length : Object.keys(v).length; if (n >= 5) c[k] = n; }
    out[f] = c; }
  return out;
}
