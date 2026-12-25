// 装備のページ：ゲーム内の説明に数字の無い効果（「二刀流効果アップ」など）の値（2026-12-25・Addness fc1958b6）
// 元：src/vague_fx.json（tools/vague/make.mjs。元データと外のウィキの数字が同じ物だけ）
import fs from 'node:fs';
const D = JSON.parse(fs.readFileSync(new URL('./vague_fx.json', import.meta.url), 'utf8'));
export const vagueHtml = (id, esc) => { const o = D[id]; if (!o) return ''; const t = k => (k === 'ストンスキン効果アップ' ? '吸収する量 +' : k === 'マーシャルアーツ効果アップ' ? '+' : '+'); return `<h2 id="vague">数字の書いていない効果の値</h2><ul class="acq">${Object.entries(o).map(([k, v]) => `<li>${esc(k)}：<b>${t(k)}${esc(v)}</b></li>`).join('')}</ul><p class="note">ゲーム内の説明には数字が出ません。有志が公開しているデータと外のウィキ（<a href="https://ffxiclopedia.fandom.com/" rel="noopener" target="_blank">FFXIclopedia</a>・CC BY-SA 3.0）の値が同じ物だけを載せています。数値は参考です。</p>`; };
