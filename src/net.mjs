// 取得元（GitHub の raw）が 429（アクセスが多すぎる）か 5xx で断った時に、待ってから取り直す（2026-12-25）
// 続けて公開した時に 429 で作成が失敗していた（12/24・12/25）。fetch.mjs の先頭で読み込むと、同じ処理の中の取り込みが全部これを通る
const real = globalThis.fetch, WAIT = [30, 60, 90, 120], WAIT5 = [2, 5, 20, 60]; // 秒。取得元が Retry-After を返した時は長い方に合わせる（5分まで）
// 最後まで取れなかった物（failed）と、置き場に無かった物（missing）を控える（2026-12-25）。取り込みの多くは、取れない時に空文字で読み進める。
// そのままだと「相手の混雑」を「0件」と数えて、節の一部が黙って消えたサイトが公開される。fetch.mjs の最後で failed があれば止める＝前の日のサイトが残る
export const failed = [], missing = [];
const short = u => String(u).split('/').slice(6).join('/');
export const patient = (base, sleep) => async (u, o) => {
  const host = new URL(typeof u === 'string' ? u : u.url || u).hostname, raw = host === 'raw.githubusercontent.com';
  for (let i = 0; ; i++) {
    let r; try { r = await base(u, o); } catch (e) { // つながらない・途中で切れた時も、短く待って取り直す
      if (!raw) throw e; if (i >= WAIT5.length) { failed.push(short(u) + '（' + e.message + '）'); throw e; }
      await sleep(WAIT5[i] * 1000); continue; }
    if (raw && r.status === 404) missing.push(short(u));
    if (!raw || !(r.status === 429 || r.status >= 500)) return r;
    if (i >= WAIT.length) { failed.push(short(u) + '（' + r.status + '）'); return r; }
    const s = Math.min(300, Math.max((r.status === 429 ? WAIT : WAIT5)[i], // 5xx は取得元の一瞬の不調が多いので短く待つ（12/25：1ファイル30秒の待ちが重なって公開に13分以上かかった）
      +r.headers.get('retry-after') || 0)); console.log(`取得元が ${r.status}：${s}秒待って取り直す（${i + 1}回目）${String(u).split('/').slice(-2).join('/')}`);
    await r.arrayBuffer().catch(() => {}); await sleep(s * 1000);
  }
};
globalThis.fetch = patient(real, ms => new Promise(z => setTimeout(z, ms)));
