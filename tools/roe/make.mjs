// エミネンス・レコードの「成長の目標」→ src/roe.json（手で回す・2026-12-25・Addness fc1958b6）
// 使い方：node tools/roe/make.mjs <作業フォルダ>　作業フォルダに mg/30979.html（用語辞典 チュートリアル（目標））・mg/40250.html（フェイスアセンド（目標））
import fs from 'node:fs'; import { tables } from '../nmlist/table.mjs';
const W = process.argv[2], T = tables(fs.readFileSync(W + '/mg/30979.html', 'utf8')), A = tables(fs.readFileSync(W + '/mg/40250.html', 'utf8')).filter(t => /取得EMI/.test((t.rows[0] || []).flat().join()));
const c = x => (x || []).join('').replace(/注釈\d+/g, '').trim(), rw = s => s.replace(/^(特別)?報酬[:：]/, '').replace(/(特別)?報酬[:：]/g, '／').replace(/^─$|^-$/, '');
const conv = t => { const H = t.rows[0].map(c), g = (r, k) => c(r[H.indexOf(k)]), L = H.findIndex(h => /備考|特別報酬/.test(h)); return t.rows.slice(1).map(r => [g(r, '目標'), g(r, '概要'), g(r, '指定数'), g(r, '繰返し') === '×' ? 0 : 1, +g(r, '取得EMI').replace(/,/g, '') || 0, rw((r[L] || []).join('／').replace(/注釈\d+/g, ''))]); };
const pick = n => conv(T.find(t => (t.rows[1] || []).some(x => c(x) === n)));
const out = { basic: pick('始まりの軌跡'), mid: pick('メインジョブのレベルを99にする'), adv: pick('アンバスケードの防具を入手'), grow: pick('メリットポイント解放'), slot: A.flatMap(conv) };
fs.writeFileSync('src/roe.json', JSON.stringify(out).replace(/\],\["/g, '],\n["')); for (const k in out) { console.log('##', k, out[k].length); for (const r of out[k]) console.log('  ', r.join(' | ').slice(0, 230)); }
