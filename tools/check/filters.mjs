// 手元の site/ の一覧ページを開き、絞る欄の動き・横のはみ出し・JSのエラーを見る（読むだけ・計測と広告は止める）。3つに分けて同時に回すと約25秒
// 使い方：for k in 0 1 2; do node tools/check/filters.mjs $k 3 & done; wait
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process';
const k=Number(process.argv[2]),K=Number(process.argv[3]);
const few=new Set(['item','spell','maps','mob','ws','stat']);let all=[];
for(const d of ['',...fs.readdirSync('site',{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name)]){let l=fs.readdirSync(path.join('site',d)).filter(f=>f.endsWith('.html')).map(f=>(d?d+'/':'')+f);if(few.has(d)){const st=Math.ceil(l.length/15);l=l.filter((_,i)=>i%st===0);}all.push(...l);}
all=all.filter((_,i)=>i%K===k);
const MT={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml'},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const srv=http.createServer((q,s)=>{const f=path.join('site',decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end();}s.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s);}).listen(0);const P=srv.address().port,port=9500+k*50+(process.pid%50);
const cp=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(),'vw-'))}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'});
let l;for(let i=0;i<60;i++){try{l=await(await fetch(`http://localhost:${port}/json/list`)).json();break;}catch{await sleep(200);}}
const ws=new WebSocket(l.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>(ws.onopen=r));let id=0,load=null,errs=[];const pend=new Map();
ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){pend.get(d.id)?.(d);pend.delete(d.id);}else if(d.method==='Page.loadEventFired')load?.();else if(d.method==='Runtime.exceptionThrown')errs.push(d.params.exceptionDetails.exception?.description?.slice(0,160));};
const send=(method,params={})=>new Promise(r=>{pend.set(++id,r);ws.send(JSON.stringify({id,method,params}));}),ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});return r.result.exceptionDetails?{ex:r.result.exceptionDetails.exception?.description}:r.result.result.value;};
await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Network.setBlockedURLs',{urls:['*googlesyndication*','*googletagmanager*','*google-analytics*']});
await send('Emulation.setDeviceMetricsOverride',{width:360,height:900,deviceScaleFactor:1,mobile:true});
const T0=Date.now();let n=0,filt=0,bad=0;
for(const u of all){if(Date.now()-T0>75000){console.log('時間切れ 残り',all.length-n);break;}n++;errs=[];const done=new Promise(r=>(load=r));await send('Page.navigate',{url:`http://localhost:${P}/${u}`});await Promise.race([done,sleep(5000)]);await sleep(60);
 const r=await ev(`(async()=>{const W=t=>new Promise(r=>setTimeout(r,t)),out={};const de=document.documentElement;if(de.scrollWidth>de.clientWidth)out.over=de.scrollWidth-de.clientWidth;
 const inp=document.querySelector('#afq,.tfilter');if(inp){out.f=1;const T=inp.dataset.for?document.getElementById(inp.dataset.for):document.querySelector('main');const rows=()=>[...T.querySelectorAll('.r:not(.h),table.grid tr')].filter(e=>e.querySelector('.c-n,td'));const vis=()=>rows().filter(e=>!e.hidden).length;const R=rows();if(!R.length){out.norow=1;return out}const before=vis();
 for(const r of [R[0],R[R.length-1]]){const c=r.querySelector('.c-n b,.c-n a,.c-n,td');const nm=(c.textContent||'').trim().slice(0,30);if(!nm)continue;inp.value=nm;inp.dispatchEvent(new Event('input',{bubbles:true}));await W(30);if(r.hidden||!r.offsetHeight)out.miss=(out.miss||'')+nm+' / ';}
 inp.value='ずゞ存在しない語';inp.dispatchEvent(new Event('input',{bubbles:true}));await W(30);if(vis())out.nohide=vis();inp.value='';inp.dispatchEvent(new Event('input',{bubbles:true}));await W(30);if(vis()!==before)out.back=before+'→'+vis();}
 return out})()`);
 if(r?.f)filt++;if(r)delete r.f;if(errs.length||(r&&Object.keys(r).length)||!r){bad++;console.log(u,JSON.stringify(r),errs.join('|'));}}
console.log(`組${k}: ${n}/${all.length}ページ 絞る欄あり${filt} 気になる物${bad} ${Math.round((Date.now()-T0)/1000)}秒`);ws.close();cp.kill();srv.close();process.exit(0);
