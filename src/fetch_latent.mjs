// 潜在能力などの効く条件を、items.yaml の名前（condition・param）から番号に直す（LandSandBoat・GPLv3）→ { 品番: [[条件の番号, [値…]]] }
// 2026-12-31 に sql/item_latents.sql が消えて items.yaml に移った。番号の意味は latent.mjs（2027-01-01。消える直前の表と全品を照らした）
// 値の番号は data/enums/*.yaml と status_effects・ecosystems・pets・zone から引く。引けない条件は、間違った文を出さないよう、その1つだけ外して記録に出す
import { itemTable } from './fetch_itemnames.mjs';
const RAW = 'https://raw.githubusercontent.com/LandSandBoat/server/base/data/';
const get = async f => { for (let i = 0; ; i++) { try { const r = await fetch(RAW + f); if (!r.ok) throw new Error(`data/${f}: ${r.status}`); return await r.text(); } catch (e) { if (i >= 2) throw e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); } } };
// 「  名前: 番号」の表
const flat = async f => new Map([...(await get(`enums/${f}.yaml`)).split(/^values:/m)[1].matchAll(/^  ([a-z0-9_]+):\s*(\d+)/gm)].map(m => [m[1], Number(m[2])]));
// 「名前:」の次の行が「id: 番号」の表（n＝名前の字下げ）
const nest = async (f, n) => new Map([...(await get(f)).matchAll(new RegExp(`^ {${n}}([a-z0-9_]+):\\s*\\r?\\n {${n + 2}}id:\\s*(\\d+)`, 'gm'))].map(m => [m[1], Number(m[2])]));
const KIND = {
  status_effect_active: 'status', subjob: 'job', mainjob: 'job', job_in_party: 'job', zone: 'zone', time_of_day: 'time', moon_phase: 'moon', weather_element: 'element',
  nation_citizen: 'nation', zone_home_nation: 'region', nation_control: 'control', vs_ecosystem: 'eco', pet_id: 'pet', avatar_in_party: 'pet', food_active: 'item', synth_trainee: 'craft', equipped_in_slot: 'slot',
};
export async function latentTable() {
  const { latent, names } = await itemTable();
  const [cond, status, job, zone, time, moon, element, nation, control, eco, pet, craft, region] = await Promise.all([
    flat('latent'), nest('status_effects.yaml', 2), flat('job'), flat('zone'), flat('time_of_day'), flat('moon_phase'), flat('element'), flat('nation'), flat('nation_control'), nest('ecosystems.yaml', 2), nest('pets.yaml', 6), flat('skill_type'), flat('region')]);
  const T = { status, job, zone, time, moon, element, nation, control, eco, pet, craft, region, item: new Map(names), slot: new Map([['main', 0], ['sub', 1], ['ranged', 2], ['ammo', 3]]) };
  const lt = {}, bad = new Map();
  for (const [it, list] of latent) for (const [c, v] of list) {
    const id = cond.get(c), k = KIND[c];
    const p = c === 'avatar_in_party' && v === 'any' ? 21 : v === '' ? 0 : /^-?\d+$/.test(v) ? Number(v) : k && T[k].get(v);
    if (id === undefined || p === undefined) { bad.set(`${c}=${v}`, it); continue; }
    const a = (lt[it] ||= []); let e = a.find(x => x[0] === id); if (!e) a.push((e = [id, []]));
    if (!e[1].includes(p)) e[1].push(p);
  }
  for (const a of Object.values(lt)) for (const e of a) e[1].sort((x, y) => x - y);
  if (bad.size) console.log('潜在能力の条件で番号を引けなかった物', bad.size, [...bad].slice(0, 10).map(x => x.join('@')).join(' '));
  return lt;
}
