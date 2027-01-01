// 品名 → 品番（LandSandBoat data/items.yaml・GPLv3）。2026-12-31 に scripts/enum/item.lua が消え、items.yaml から作られる形になった（55e6676）ので、同じ形の文字列をここで作る（2027-01-01）
// 1回の取り込みで何度も使うので、読んだ物を使い回す。品が少ない時は止める（0件と数えて節が消えるのを防ぐ）
const URL_ = 'https://raw.githubusercontent.com/LandSandBoat/server/base/data/items.yaml';
let memo;
const load = async () => { for (let i = 0; ; i++) { try { const r = await fetch(URL_); if (!r.ok) throw new Error(`data/items.yaml: ${r.status}`);
  const l = [...(await r.text()).matchAll(/^  ([^\s:]+):\s*\n    id:\s*(\d+)/gm)].map(m => [m[1], Number(m[2])]);
  if (l.length < 20000) throw new Error(`data/items.yaml の品が少ない（${l.length}）`);
  return l; } catch (e) { if (i >= 2) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };
export const itemNames = () => (memo = memo || load()); // [[小文字の品名, 品番], …]
export const itemEnumText = async () => (await itemNames()).map(([k, v]) => `    ${k.toUpperCase().replace(/[^A-Z0-9_]/g, '_')} = ${v},`).join('\n'); // 前の item.lua と同じ「NAME = 番号,」
