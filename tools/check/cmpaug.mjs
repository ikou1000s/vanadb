// 「比べる」の表にオーグメントを足した値を、装備ページの文から別に計算した答えと突き合わせる（60組・押す/外す/戻るの動きも。読むだけ）
// 使い方：node src/build.mjs のあと  node tools/check/cmpaug.mjs 5 1（1つ目の数字を変えると別の組。同時に回してよい）
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process';
const k=Number(process.argv[2]),K=Number(process.argv[3]);
const MT={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml'},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const srv=http.createServer((q,s)=>{const f=path.join('site',decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end();}s.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s);}).listen(0);const P=srv.address().port,port=9500+k*50+(process.pid%50);
const cp=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(),'vw-'))}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'});
let l;for(let i=0;i<60;i++){try{l=await(await fetch(`http://localhost:${port}/json/list`)).json();break;}catch{await sleep(200);}}
const ws=new WebSocket(l.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>(ws.onopen=r));let id=0,load=null,errs=[];const pend=new Map();
ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){pend.get(d.id)?.(d);pend.delete(d.id);}else if(d.method==='Page.loadEventFired')load?.();else if(d.method==='Runtime.exceptionThrown')errs.push(d.params.exceptionDetails.exception?.description?.slice(0,160));};
const send=(method,params={})=>new Promise(r=>{pend.set(++id,r);ws.send(JSON.stringify({id,method,params}));}),ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});return r.result.exceptionDetails?{ex:r.result.exceptionDetails.exception?.description}:r.result.result.value;};
await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Network.setBlockedURLs',{urls:['*googlesyndication*','*googletagmanager*','*google-analytics*']});
await send('Emulation.setDeviceMetricsOverride',{width:360,height:900,deviceScaleFactor:1,mobile:true});

const D=JSON.parse(fs.readFileSync('site/items.json','utf8')),S=D.meta.stats,CT=D.meta.cats;const rows=D.rows.map(r=>({id:r[0],name:r[1],lv:r[2],il:r[3],jobs:r[4],dmg:r[7],delay:r[8],st:new Map((r[9]||'').split(',').filter(Boolean).map(p=>{const [k,v]=p.split(':');return [+k,+v]})),pet:r[10],cat:r[13]>=0?CT[r[13]][0]:''}));
const ix=n=>S.findIndex(s=>s[0]===n);let seed=7+k*1000;const rnd=n=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)%n};let kinds={};
const pop=S.map((s,i)=>[i,s[1]]).filter(x=>x[1]>=60).map(x=>x[0]);let ok=0,bad=0,zero=0,hintOk=0;
const open=async u=>{errs=[];const done=new Promise(r=>(load=r));await send('Page.navigate',{url:'http://localhost:'+P+'/'+u});await Promise.race([done,sleep(8000)]);for(let i=0;i<50;i++){if(await ev("!!document.querySelector('#count b')"))break;await sleep(40);}};


const A=JSON.parse(fs.readFileSync('site/augset.json','utf8')).i,byId=new Map(rows.map(r=>[r.id,r]));
const T=s=>s.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').trim();
const names=new Set(S.map(s=>s[0])),AB=['STR','DEX','VIT','AGI','INT','MND','CHR'];
// 装備ページから、その型の行を探して性能を読む（augstat.mjs とは別の書き方）
function page(id,lab,how){const h=fs.readFileSync('site/item/'+id+'.html','utf8');for(const s of h.split('<h2 ').slice(1)){const t=T('<h2 '+s.slice(0,s.indexOf('</h2>')));if(!t.startsWith('オーグメント（'+how))continue;
 for(const r of s.split('<div class="r">').slice(1)){const l=T(r.slice(0,r.indexOf('<div class="c-fx">')).replace(/<small>.*?<\/small>/g,''));if(l!==lab&&'ランク'+l!==lab)continue;const st={};let d=0,rest=0;
  for(const c of r.split('<span class="aug">').slice(1).map(x=>T(x.slice(0,x.indexOf('</span>'))))){if(c.includes(':')||c.startsWith('時々')){rest++;continue;}
   for(const w of c.split(' ')){let x;if((x=/^詠唱中断率(\d+)%ダウン$/.exec(w))){st['詠唱中断率%']=(st['詠唱中断率%']||0)-x[1];continue;}x=/^(\D+?)([+-]\d+)(%?)$/.exec(w);if(!x){rest++;continue;}
    let n=x[1],v=+x[2];if(n==='Ｄ'||n==='Ｄに'){d+=v;continue;}if(n==='ALLBP'){for(const q of AB)st[q]=(st[q]||0)+v;continue;}
    if(x[3])n=names.has(n+'%')?n+'%':n;else if(n==='ヘイスト'||n==='トリプルアタック'||!names.has(n))n+='%';if(!names.has(n)){rest++;continue;}st[n]=(st[n]||0)+v;}}
  return {st,d,rest};}}return null;}
const ids=Object.keys(A).map(Number).filter(i=>byId.has(i));let used=0;const secs={};
let full=0,fullBad=0;if(k%10===0)for(const i of ids)A[i].forEach(a=>{const p=page(i,a[0],a[1]);full++;const w=p&&Object.entries(p.st).map(([n,v])=>ix(n)+':'+v).sort().join(),g=a[2].split(',').filter(Boolean).sort().join();if(!p||w!==g||p.d!==a[3]||!!p.rest!==!!a[4]){fullBad++;if(fullBad<8)console.log('データが違う',i,a,p);}});if(full)console.log('全部の型',full,'違う',fullBad);
const read="(()=>{const T=document.querySelector('.cmpt');return T&&document.querySelector('.agsel')?{r:[...T.querySelectorAll('tbody tr')].map(r=>[r.cells[0].textContent,[...r.querySelectorAll('td')].map(c=>{const s=c.querySelector('small.ag');const g=s?s.textContent:'';return c.textContent.slice(0,c.textContent.length-g.length)+(c.querySelector('b.hit')?'*':'')+(g?'|'+g:'')})]),over:document.documentElement.scrollWidth-document.documentElement.clientWidth}:null})()";
for(let n=0;n<60;n++){const m=2+rnd(5),p=[...new Set(Array.from({length:m},()=>ids[rnd(ids.length)]))].map(i=>[byId.get(i),rnd(4)?1+rnd(A[i].length):0]);if(!p.some(x=>x[1]))p[0][1]=1;
 await open('search.html?cmp='+p.map(([r,a])=>r.id+(a?'.'+a:'')).join(','));let g=null;for(let i=0;i<40&&!g;i++){g=await ev(read);if(!g)await sleep(30);}let why=errs[0]||'';if(!g)why='表が出ない';else{
 if(g.over>0)why='はみ出し';const ad=p.map(([r,a])=>{if(!a)return{st:{},d:0};const x=A[r.id][a-1];used++;secs[x[1]]=(secs[x[1]]||0)+1;return page(r.id,x[0],x[1]);});
 const keys=[...new Set([...p.flatMap(([r])=>[...r.st.keys()]),...ad.flatMap(a=>Object.keys(a.st).map(ix))])];
 for(const key of keys){const nm=S[key][0],pc=/%$/.test(nm)?'%':'',sg=x=>(x>0?'+':'')+x,v=p.map(([r],i)=>nm in ad[i].st?(r.st.get(key)||0)+ad[i].st[nm]:r.st.get(key)),num=v.map(x=>x??0),same=num.every(x=>x===num[0]),bst=S[key][2]?Math.min(...num):Math.max(...num);
  const want=v.map((x,i)=>(x===undefined?'—':(nm==='防'?x:sg(x))+pc+(!same&&x===bst&&!/敵対心$/.test(nm)?'*':''))+(nm in ad[i].st?'|うち'+sg(ad[i].st[nm])+pc:''));if(!g.r.some(x=>x[0]===nm.replace(/%$/,'')&&x[1].join()===want.join()))why=nm+' '+want.join()+' / '+JSON.stringify(g.r.filter(x=>x[0]===nm.replace(/%$/,'')));}
 const extra=g.r.filter(x=>!['種類','Lv／IL','D／隔','ジョブ','ほか','オーグメント','オーグメントのほかの性能'].includes(x[0])).length;if(extra!==keys.length)why='行の数 '+extra+' '+keys.length;
 if(p.some(([r])=>r.dmg)){const w=p.map(([r],i)=>r.dmg?(r.dmg+ad[i].d)+'／'+r.delay+(ad[i].d?'|うち+'+ad[i].d:''):'—').join(),q=(g.r.find(x=>x[0]==='D／隔')||['',[]])[1].join();if(w!==q)why='D '+w+' / '+q;}}
 if(why){bad++;console.log('違う',p.map(([r,a])=>r.id+'.'+a).join(),why)}else ok++;}
console.log('オーグメントを足した表 合った',ok,'違う',bad,'選んだ型',used,JSON.stringify(secs));
await open('search.html?cmp=23761,23732');for(let i=0;i<40&&!(await ev(read));i++)await sleep(30);
console.log('操作',JSON.stringify(await ev("(async()=>{const W=()=>new Promise(r=>setTimeout(r,60)),o=[],q=()=>(location.search.match(/cmp=[^&]*/)||[''])[0],s=()=>document.querySelector('.agsel[data-id=\"23761\"]');const f=v=>{s().value=v;s().dispatchEvent(new Event('change',{bubbles:true}))};o.push([...s().options].map(x=>x.text));f('2');await W();o.push(q(),s().value);document.querySelector('.cmpt [data-off=\"23761\"]').click();o.push(q());f0=0;return o})()")),'エラー',errs.length,errs[0]||'');
await open('search.html?cmp=23761.9,23732.1,99999999.1,abc');for(let i=0;i<40&&!(await ev(read));i++)await sleep(30);console.log('おかしい番号',await ev("location.search+' '+document.querySelectorAll('.cmpt thead a').length"),'エラー',errs.length);
await open('search.html?cmp=23761.2,23732');for(let i=0;i<40&&!(await ev(read));i++)await sleep(30);await ev("document.getElementById('cmp').scrollIntoView({block:'start'})");await sleep(250);fs.writeFileSync(process.env.TEMP+'/cmpaug360_'+k+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).result.data,'base64'));
await send('Emulation.setDeviceMetricsOverride',{width:1200,height:1000,deviceScaleFactor:1,mobile:false});await sleep(250);await ev("document.getElementById('cmp').scrollIntoView({block:'start'})");await sleep(200);fs.writeFileSync(process.env.TEMP+'/cmpaug1200_'+k+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).result.data,'base64'));
ws.close();cp.kill();srv.close();process.exit(0);
