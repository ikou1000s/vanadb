// 取得元（GitHub の raw）が 429（アクセスが多すぎる）か 5xx で断った時に、待ってから取り直す（2026-12-25）
// 続けて公開した時に 429 で作成が失敗していた（12/24・12/25）。fetch.mjs の先頭で読み込むと、同じ処理の中の取り込みが全部これを通る
const raw = globalThis.fetch, WAIT = [30, 60, 90, 120], WAIT5 = [2, 5, 20, 60]; // 秒。取得元が Retry-After を返した時は長い方に合わせる（5分まで）
export const patient = (base, sleep) => async (u, o) => {
  for (let i = 0; ; i++) {
    const r = await base(u, o), host = new URL(typeof u === 'string' ? u : u.url || u).hostname;
    if (host !== 'raw.githubusercontent.com' || !(r.status === 429 || r.status >= 500) || i >= WAIT.length) return r;
    const s = Math.min(300, Math.max((r.status === 429 ? WAIT : WAIT5)[i], // 5xx は取得元の一瞬の不調が多いので短く待つ（12/25：1ファイル30秒の待ちが重なって公開に13分以上かかった）
      +r.headers.get('retry-after') || 0)); console.log(`取得元が ${r.status}：${s}秒待って取り直す（${i + 1}回目）${String(u).split('/').slice(-2).join('/')}`);
    await r.arrayBuffer().catch(() => {}); await sleep(s * 1000);
  }
};
globalThis.fetch = patient(raw, ms => new Promise(z => setTimeout(z, ms)));
