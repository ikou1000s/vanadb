// モンスターの技の「どうなるか」を、有志の公開データの処理（技1つ＝1ファイルの決まった書き方）から短い日本語にする → src/mobskill_fx.json（2026-12-25・Addness fc1958b6）
// 使い方：node tools/mobskill/make.mjs <LandSandBoat/server の控え（data と scripts/actions/mobskills）>。読めた事だけを書き、敵や運で変わる物は付く状態を書かない
import fs from 'node:fs'; import path from 'node:path'; import { readLua } from '../../src/lua.mjs';
const R = process.argv[2], D = 'data/', rd = f => fs.readFileSync(path.join(R, f), 'utf8').replace(/\r/g, '');
const blocks = (t, f) => { for (const b of t.split(/\n(?=  [A-Za-z0-9_]+:\s*$)/m)) { const k = /^  ([A-Za-z0-9_]+):\s*$/m.exec(b), id = /^    id:\s*(\d+)\b/m.exec(b); if (k && id) f(k[1], +id[1], b); } };
const buff = readLua(D + 'buffs.lua'), mab = readLua(D + 'monster_abilities.lua'), effJa = new Map(), nz = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
blocks(rd('data/status_effects.yaml'), (k, id) => { const b = buff.get(id); if (b && b.ja && !/^ＳＴ|未使用/.test(b.ja)) effJa.set(k.toUpperCase(), b.ja); });
const EL = { FIRE: '火', ICE: '氷', WIND: '風', EARTH: '土', THUNDER: '雷', LIGHTNING: '雷', WATER: '水', LIGHT: '光', DARK: '闇' };
const out = {}, st = { 名前違い: 0, 処理なし: 0, 書けた: 0, 書けない: 0 }, unk = new Map(), bad = [];
const ABFX = JSON.parse(fs.readFileSync('src/abfx.json', 'utf8')), pact = new Map(); for (const a of readLua(D + 'job_abilities.lua').values()) if (/^BloodPact/.test(a.type) && ABFX[a.id]) pact.set(a.ja, ABFX[a.id]); st.履行 = 0;
const uniq = a => [...new Set(a)];
blocks(rd('data/mob_skills.yaml'), (k, id, b) => {
  const w = mab.get(id); if (!w || !w.ja || w.ja === '.') return; if (/bloodpact/.test(b) && pact.has(w.ja)) { out[id] = pact.get(w.ja); st.履行++; return; } const name = (/^    name:\s*(\S+)/m.exec(b) || [])[1] || k;
  if (!nz(name).startsWith(nz(w.en))) { st.名前違い++; bad.push(`${id} ${name}≠${w.en}`); return; }
  const f = path.join(R, 'scripts/actions/mobskills', name + '.lua'); if (!fs.existsSync(f)) { st.処理なし++; return; }
  const src = fs.readFileSync(f, 'utf8').replace(/\r/g, '').replace(/--\[\[[\s\S]*?\]\]/g, '').replace(/--.*$/gm, ''), i = src.indexOf('onMobWeaponSkill'), s = i < 0 ? '' : src.slice(i).replace(/onMobSkillCheck[\s\S]*?\nend/, '');
  const vary = /getPool|getID\(|isNM|AnimationSub|\bif[^\n]*math\.random|\[math\.random|(?:rand\w*|roll|chance|effect\w*|pick\w*)\s*=\s*math\.random|getFamily|getZone|getMainJob|getRace|getLocalVar|isMobType|getSystem|getHPP|\bskill:getParam|dayElement|getVanadiel/.test(s);
  const vars = new Map(), many = new Set(); for (const m of s.matchAll(/(\w+)\s*=\s*xi\.effect\.(\w+)/g)) { if (vars.has(m[1]) && vars.get(m[1]) !== m[2]) many.add(m[1]); vars.set(m[1], m[2]); }
  const eff = x => { x = x.trim(); const m = /^xi\.effect\.(\w+)$/.exec(x); const n = m ? m[1] : many.has(x) ? '' : vars.get(x); if (!n) return ''; const j = effJa.get(n); if (!j) unk.set(n, (unk.get(n) || 0) + 1); return j || ''; };
  const list = (fn, at) => uniq([...s.matchAll(new RegExp(`xi\\.mobskills\\.${fn}\\(([^)]*)`, 'g'))].map(m => eff(m[1].split(',')[at] || '')));
  const stat = list('mobStatusEffectMove', 2).concat(list('mobPhysicalStatusEffectMove', 3)), gaze = list('mobGazeMove', 2), self = list('mobBuffMove', 1);
  const aoe = /\n    aoe:/.test(b), cone = /cone:\s*\{origin:\s*(\w+)/.exec(b), sph = /sphere:\s*\{origin:\s*(\w+)/.exec(b), onSelf = /\n    target:\s*\[self\]/.test(b), ally = /affects:\s*\[(?!hostile)/.test(b);
  const where = cone ? (cone[1] === 'front' ? '前方の範囲' : cone[1] === 'back' || cone[1] === 'rear' ? '後方の範囲' : '範囲') : sph ? (sph[1] === 'caster' ? '自分の周り' : '相手の周り') : aoe ? '範囲' : '1体';
  const p = [], par = n => { const a = uniq([...s.matchAll(new RegExp(`params\\.${n}\\s*=\\s*([^\\n]+)`, 'g'))].map(m => m[1].trim())); return a.length === 1 ? a[0] : ''; }, last = x => x.split('.').pop();
  const el = EL[last(par('element'))] || EL[last(par('damageType'))] || '', h = +par('numHits') || 0;
  const kinds = ['Physical', 'Ranged', 'Magical', 'Breath'].filter(x => s.includes(`xi.mobskills.mob${x}Move(`));
  if (kinds.length === 1) { const kd = kinds[0]; p.push(`${where}に${kd === 'Physical' ? `物理ダメージ` : kd === 'Ranged' ? `遠隔物理ダメージ` : `${el ? el + '属性の' : ''}${kd === 'Magical' ? '魔法' : 'ブレス'}ダメージ`}${h > 1 && (kd === 'Physical' || kd === 'Ranged') ? `（${h}回攻撃）` : ''}`); }
  const dr = uniq([...s.matchAll(/drainType\.(\w+)/g)].map(m => m[1])); if (dr.length && !vary) p.push(`${p.length ? '' : where + 'の'}${dr.join('・')}を吸収`);
  if (!vary) {
    const add = stat.filter(Boolean); if (stat.length && stat.every(Boolean) && stat.length <= 6) p.push(p.length ? `追加効果：${add.join('・')}` : `${where}に${add.join('・')}`); else if (stat.length) p.push(p.length ? '状態異常の追加効果あり' : '');
    if (gaze.length && gaze.every(Boolean)) p.push(`${p.length ? '' : where + 'に'}${gaze.join('・')}（視線の技。後ろを向くと防げる）`);
    if (/dispelAllStatusEffect/.test(s)) p.push(p.length ? '強化を全部消す' : `${where}の強化を全部消す`); else if (/:dispelStatusEffect/.test(s)) p.push(p.length ? '強化を消す' : `${where}の強化を消す`);
    if (/stealStatusEffect/.test(s)) p.push(p.length ? '強化を奪う' : `${where}の強化を奪う`);
    if (/mob:charm\(/.test(s)) p.push(p.length ? '魅了' : `${where}を魅了する`);
    if (/target:setTP\(0\)/.test(s)) p.push('TPを0にする'); if (/mob:resetEnmity\(/.test(s)) p.push('敵対心をリセット'); if (/target:unequipItem|unequipRandomSlots/.test(s)) p.push('装備を外す');
    const own = self.filter(Boolean); if (self.length && self.every(Boolean)) p.push(`${ally ? '自分と仲間' : '自分'}に${own.join('・')}`);
    if (/mobHealMove\(/.test(s)) p.push(`${ally ? '自分と仲間' : '自分'}のHPを回復`);
  }
  const t = p.filter(Boolean); if (!t.length) { st.書けない++; return; }
  if (/\n    knockback:/.test(b)) t.push('ノックバック');
  const sh = uniq([...s.matchAll(/shadowBehavior\s*=\s*xi\.mobskills\.shadowBehavior\.(\w+)/g)].map(m => m[1])); if (kinds.length === 1 && sh.length === 1) { const n = /NUMSHADOWS_(\d+)/.exec(sh[0]); t.push(sh[0] === 'WIPE_SHADOWS' ? '分身を全部消す' : sh[0] === 'IGNORE_SHADOWS' ? '分身では防げない' : n ? (aoe ? '分身を複数枚消す' : `分身${n[1]}枚で防げる`) : ''); }
  out[id] = t.filter(Boolean).join('。'); st.書けた++;
});
fs.writeFileSync('src/mobskill_fx.json', JSON.stringify(out)); console.log(st, '状態の名前が引けない', [...unk].map(x => x.join(':')).join(' ')); console.log('名前違い', bad.slice(0, 25).join(' / '));
const v = Object.entries(out); console.log(v.length, '種類', new Set(v.map(x => x[1])).size); for (let i = 0; i < 40; i++) { const [id, t] = v[Math.floor(i * v.length / 40)]; console.log(id, mab.get(+id).ja, '｜', t); }
