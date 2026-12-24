// 組み立ての前後で変わったファイルを数える： node tools/ws/cmp.mjs save 控え.json ／ node tools/ws/cmp.mjs diff 控え.json
import fs from 'node:fs'; import p from 'node:path'; import { createHash } from 'node:crypto';
const [, , mode, file] = process.argv, now = {};
const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const q = p.join(d, f.name); if (f.isDirectory()) walk(q); else if (/\.(html|json|xml)$/.test(f.name)) now[q] = createHash('md5').update(fs.readFileSync(q, 'utf8').replace(/\?v=\w+/g, '')).digest('hex'); } };
walk('site');
if (mode === 'save') fs.writeFileSync(file, JSON.stringify(now)); else { const B = JSON.parse(fs.readFileSync(file, 'utf8')), nw = {}, ch = {}; for (const [q, h] of Object.entries(now)) { const k = p.dirname(q); if (!B[q]) nw[k] = (nw[k] || 0) + 1; else if (B[q] !== h) (ch[k] ||= []).push(p.basename(q)); } console.log('新しい', nw, '消えた', Object.keys(B).filter(q => !now[q]).length); for (const k in ch) console.log(k, ch[k].length, ch[k].slice(0, 14).join(' ')); }
console.log(Object.keys(now).length);
