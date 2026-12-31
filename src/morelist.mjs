// 長い一覧：はじめの n 件を出し、残りは「ほか◯件」を開くと見られる形にする（2026-12-31・Addness fc1958b6）。li は <li>…</li> の配列
export const more20 = (li, n, unit, cls) => `<ul class="${cls}">${li.slice(0, n).join('')}</ul>${li.length > n ? `<details><summary>ほか${li.length - n}${unit}</summary><ul class="${cls}">${li.slice(n).join('')}</ul></details>` : ''}`;
