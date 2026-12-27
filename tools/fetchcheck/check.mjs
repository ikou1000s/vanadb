// 毎日の自動作成で、データの取得が本当に通ったかを見る（読むだけ・約10秒）
// 取得に失敗しても控えのデータで公開が「成功」になるため、実行の結果だけでは気付けない（2026-12-28・Addness fc1958b6）
// 使い方: node tools/fetchcheck/check.mjs   終了コード 0=正常 1=要対応 2=読めなかった
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
const run = promisify(execFile);

// 1回分の判定。取得の段の後ろにある「控えに戻す」段が動いていれば、取得は失敗している
export function judge(steps) {
  const i = steps.findIndex(s => s.name.includes('src/fetch.mjs'));
  if (i < 0) return 'なし';
  if (steps[i].conclusion === 'skipped') return '使い回し';
  if (steps[i].conclusion !== 'success') return steps[i].conclusion === 'cancelled' ? '中断' : '失敗';
  return steps.slice(i + 1).some(s => s.name.includes('cache/restore') && s.conclusion !== 'skipped') ? '失敗' : '成功';
}

// 新しい順の rows [{at, event, r}] から知らせる文を作る
export function report(rows, now) {
  const out = [];
  const real = rows.filter(x => x.r === '成功' || x.r === '失敗');
  let n = 0;
  while (n < real.length && real[n].r === '失敗') n++;
  if (n) out.push(`取得が${n}回続けて失敗。控えのデータで公開中`);
  const ok = real.find(x => x.r === '成功');
  if (!ok) out.push('見た範囲に、取得に成功した回が無い');
  else if (now - new Date(ok.at) > 36 * 3600e3) out.push('最後に取得できてから36時間を超えた');
  const sch = rows.find(x => x.event === 'schedule');
  if (!sch || now - new Date(sch.at) > 36 * 3600e3) out.push('毎日の自動の回が、36時間以内に見当たらない');
  return out;
}

const jst = t => new Date(new Date(t).getTime() + 9 * 3600e3).toISOString().slice(5, 16).replace('T', ' ');
async function main() {
  const gh = async a => JSON.parse((await run('gh', a, { timeout: 30000, maxBuffer: 1 << 25 })).stdout);
  const f = 'databaseId,createdAt,event';
  const base = ['run', 'list', '--workflow', 'deploy.yml', '--status', 'completed', '--json', f];
  const [a, b] = await Promise.all([gh([...base, '--limit', '15']), gh([...base, '--event', 'schedule', '--limit', '3'])]);
  const list = [...new Map([...a, ...b].map(x => [x.databaseId, x])).values()].sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  const rows = [];
  for (let i = 0; i < list.length; i += 6) // 6件ずつ同時に読む
    rows.push(...await Promise.all(list.slice(i, i + 6).map(async x => {
      const { jobs } = await gh(['run', 'view', String(x.databaseId), '--json', 'jobs']);
      return { id: x.databaseId, at: x.createdAt, event: x.event, r: judge(jobs.find(j => j.name === 'build')?.steps ?? []) };
    })));
  for (const x of rows.filter(x => x.r !== '使い回し').slice(0, 6)) console.log(`${jst(x.at)} ${x.event === 'schedule' ? '毎日の回' : '手で送った回'} ${x.r} ${x.id}`);
  const bad = report(rows, Date.now());
  console.log(bad.length ? '要対応：' + bad.join('／') + '\n理由は gh run view <番号> --log で fetch の所を見る（404は待っても直らない。503・429は次の回で直ることが多い）' : '正常：最後の取得は成功');
  process.exitCode = bad.length ? 1 : 0;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(e => { console.log('読めなかった：' + e.message.split('\n')[0]); process.exitCode = 2; });
