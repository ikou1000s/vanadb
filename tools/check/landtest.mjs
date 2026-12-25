// 検索の候補（find.json・find-x.json）の行き先を、スマホの幅で開き、飛んだ行が画面の中に見えて光っているかを見る（読むだけ）
// 使い方：node src/build.mjs のあと  node tools/check/landtest.mjs 組 組の数 [id]  （行き先のページごとに2件ずつ・決まった順のくじ）
const k=Number(process.argv[2]||0),K=Number(process.argv[3]||1);
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process';
const MT={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml'},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const srv=http.createServer((q,s)=>{const f=path.join('site',decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end();}s.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s);}).listen(0);const P=srv.address().port,port=9500+k*50+(process.pid%50);
const cp=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(),'vw-'))}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'});
let l;for(let i=0;i<60;i++){try{l=await(await fetch(`http://localhost:${port}/json/list`)).json();break;}catch{await sleep(200);}}
const ws=new WebSocket(l.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>(ws.onopen=r));let id=0,load=null,errs=[];const pend=new Map();
ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){pend.get(d.id)?.(d);pend.delete(d.id);}else if(d.method==='Page.loadEventFired')load?.();else if(d.method==='Runtime.exceptionThrown')errs.push(d.params.exceptionDetails.exception?.description?.slice(0,160));};
const send=(method,params={})=>new Promise(r=>{pend.set(++id,r);ws.send(JSON.stringify({id,method,params}));}),ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});return r.result.exceptionDetails?{ex:r.result.exceptionDetails.exception?.description}:r.result.result.value;};
await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Network.setBlockedURLs',{urls:['*googlesyndication*','*googletagmanager*','*google-analytics*']});
await send('Emulation.setDeviceMetricsOverride',{width:360,height:900,deviceScaleFactor:1,mobile:true});

let seed=11;const rnd=n=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)%n};
const by=new Map();for(const f of ['find.json','find-x.json'])for(const r of JSON.parse(fs.readFileSync('site/'+f,'utf8')).rows){if(r[0]!==2||!r[1].includes('#'))continue;const [p,h]=r[1].split('#'),key=p+'|'+(/^[rn]-/.exec(h)||['id'])[0];if(!by.has(key))by.set(key,[]);by.get(key).push(r);}
const ids=[...by].filter(([k])=>k.endsWith('|id')).flatMap(x=>x[1]),KNOWN=/^(item\/26120\.html#knowledge-rank|chest\.html#map|moggarden\.html#grove|mogmonster\.html#food)$/;
const picks=(process.argv[4]==='id'?[...ids.filter(r=>KNOWN.test(r[1])),...Array.from({length:120},()=>ids[rnd(ids.length)])]:[...by.values()].flatMap(a=>[a[rnd(a.length)],a[a.length-1]])).filter((r,i,a)=>a.findIndex(x=>x[1]===r[1])===i).filter((r,i)=>i%K===k);
let ok=0,bad=0;for(const r of picks){errs=[];await send('Page.navigate',{url:'about:blank'});const done=new Promise(x=>(load=x));await send('Page.navigate',{url:'http://localhost:'+P+'/'+r[1]});await Promise.race([done,sleep(8000)]);await sleep(800);
 const g=await ev(`(()=>{const h=decodeURIComponent(location.hash.slice(1)),e=/^[rn]-/.test(h)?document.querySelector('.me'):document.getElementById(h);if(!e)return '行が無い';const b=e.getBoundingClientRect();if(!b.height)return '隠れている';const y=b.top+Math.min(b.height,40)/2,x=b.left+Math.min(b.width/2,60);if(y<0||y>innerHeight)return '画面の外 '+Math.round(b.top)+' 高さ'+document.documentElement.scrollHeight;const t=document.elementFromPoint(Math.max(x,2),y);if(!t||!(e.contains(t)||t.contains(e)))return 'ほかの物が重なる '+(t?t.tagName+'.'+t.className:'')+' '+Math.round(b.top);return ''})()`);
 if(g||errs.length){bad++;console.log('違う',r[2],'→',r[1],g,errs[0]||'')}else ok++;}
console.log('組',k,'件',picks.length,'ok',ok,'違う',bad);ws.close();cp.kill();srv.close();process.exitCode=bad?1:0;
