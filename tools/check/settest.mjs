// 装備一式の合計（set.html）を、items.json と augset.json から別に足した答えと突き合わせる（40組。控えとの差・選ぶ画面の動きも。読むだけ）
// 使い方：node src/build.mjs のあと  node tools/check/settest.mjs 20 1（1つ目の数字を変えると別の組。同時に回してよい）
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

const D=JSON.parse(fs.readFileSync('site/items.json','utf8')),S=D.meta.stats,CT=D.meta.cats;const rows=D.rows.map(r=>({id:r[0],name:r[1],lv:r[2],il:r[3],jobs:r[4],dmg:r[7],delay:r[8],st:new Map((r[9]||'').split(',').filter(Boolean).map(p=>{const [k,v]=p.split(':');return [+k,+v]})),slots:r[5],pet:r[10],cat:r[13]>=0?CT[r[13]][0]:''}));
const ix=n=>S.findIndex(s=>s[0]===n);let seed=7+k*1000;const rnd=n=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)%n};let kinds={};
const pop=S.map((s,i)=>[i,s[1]]).filter(x=>x[1]>=60).map(x=>x[0]);let ok=0,bad=0,zero=0,hintOk=0;
const open=async u=>{errs=[];const done=new Promise(r=>(load=r));await send('Page.navigate',{url:'http://localhost:'+P+'/'+u});await Promise.race([done,sleep(8000)]);for(let i=0;i<50;i++){if(await ev("!!document.querySelector('#scount b')"))break;await sleep(40);}};



const J=JSON.parse(fs.readFileSync('site/augset.json','utf8')),SL='main:1 sub:2 range:4 ammo:8 head:16 neck:512 ear1:6144 ear2:6144 body:32 hands:64 ring1:24576 ring2:24576 back:32768 waist:1024 legs:128 feet:256'.split(' ').map(x=>x.split(':')),JA={main:'メイン',sub:'サブ',range:'遠隔',ammo:'矢弾',head:'頭',neck:'首',ear1:'左耳',ear2:'右耳',body:'胴',hands:'両手',ring1:'左指',ring2:'右指',back:'背',waist:'腰',legs:'両脚',feet:'両足'};
const pool=Object.fromEntries(SL.map(([k,m])=>[k,rows.filter(r=>r.slots&m&&r.st.size&&(r.il>=119||rnd(6)===0))]));
const CAP={'ヘイスト%':25,'ファストキャスト%':80,'マジックバーストダメージ':40,'ケアル回復量%':50,'モクシャ':50,'スナップショット':70,'連携ボーナス':50};
const WPN=new Set(CT.filter(c=>c[2]==='weapon').map(c=>c[0]));
const mk=()=>{const o=[];for(const [k] of SL)if(rnd(10)<8){let r=pool[k][rnd(pool[k].length)];if(rnd(2)){const w=pool[k].filter(x=>J.i[x.id]);if(w.length)r=w[rnd(w.length)];}const n=(J.i[r.id]||[]).length;o.push([k,r,n&&rnd(4)?1+rnd(n):0]);}return o;};
const add=set=>{const t={};for(const [k,r,a] of set){const off=n=>k==='sub'&&WPN.has(r.cat)&&(r.slots&1)&&n.endsWith('スキル'),put=(n,v)=>{if(off(n))return;t[n]=t[n]||{};t[n][k]=(t[n][k]||0)+v;};for(const [i,v] of r.st)put(S[i][0],v);if(a){const x=J.i[r.id][a-1];if((x[5].includes('右耳')&&k!=='ear2')||(x[5].includes('メイン')&&k!=='main'))continue;x[2].split(',').filter(Boolean).forEach(p=>{const [i,v]=p.split(':');put(J.k[i],+v)});}}
 const s={};for(const n in t){const v=Object.values(t[n]);s[n]=n==='移動速度%'?Math.max(0,...v):v.reduce((x,y)=>x+y,0);}return s;};
const q=s=>s.map(([k,r,a])=>k+'.'+r.id+(a?'.'+a:'')).join(','),R=v=>Math.round(v*100)/100;
const read="(()=>[...document.querySelectorAll('.stt tbody tr')].map(r=>[r.cells[0].textContent,...[...r.cells].slice(1).map(c=>c.querySelector('span')?c.querySelector('span').textContent:c.classList.contains('stc')?'':c.textContent)]))()";
for(let n=0;n<40;n++){const A=mk(),B=n%2?mk():null;await open('set.html?s='+q(A)+(B?'&b='+q(B):''));const g=await ev(read),a=add(A),b=B?add(B):{};let why=errs[0]||'';
 const names=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(x=>x!=='Ｄ'&&x!=='隔');const D=o=>o['被ダメージ%']||0;let dt=0;
 for(const [ja,p] of [['物理','被物理ダメージ%'],['魔法','被魔法ダメージ%'],['ブレス','被ブレスダメージ%']]){const v=R(D(a)+(a[p]||0)),w=R(D(b)+(b[p]||0)),r=g.find(x=>x[0]==='被'+ja+'ダメージの合計');if(D(a)||a[p]||w){dt++;if(!r||r[1]!==(v>0?'+':'')+v+'%')why=ja+v+JSON.stringify(r);else{const l=R(v+50),want='上限−50%　'+(l<0?-l+'% 余り':l===0?'ちょうど':'あと'+l+'%');if(r.at(-1)!==want)why=want+r.at(-1);}}else if(r)why='余計な行 '+ja;}
 for(const nm of names){const pc=nm.endsWith('%')?'%':'',v=R(a[nm]||0),t=(v>0&&nm!=='防'?'+':'')+v+pc,d=R(v-(b[nm]||0)),dd=d?(d>0?'+':'−')+Math.abs(d)+pc:'同じ',c=CAP[nm]?(l=>'上限+'+CAP[nm]+pc+'　'+(l<0?-l+pc+' 余り':l===0?'ちょうど':'あと'+l+pc))(R(CAP[nm]-v)):null;
  if(!g.some(r=>r[0]===nm.replace(/%$/,'')&&r[1]===t&&(!B||r[2]===dd)&&(!c||r.at(-1)===c)))why=nm+' '+t+' '+dd+' '+c+' / '+JSON.stringify(g.filter(r=>r[0]===nm.replace(/%$/,'')));}
 if(g.length!==names.length+dt)why=why||'行の数 '+g.length+' '+names.length+' '+dt;if(await ev('document.documentElement.scrollWidth>document.documentElement.clientWidth'))why='はみ出し';
 if(why){bad++;if(bad<5)console.log('違う',q(A),why)}else ok++;}
console.log('装備一式の合計 合った',ok,'違う',bad);
await open('set.html?job=1');
console.log('操作',JSON.stringify(await ev("(async()=>{const W=()=>new Promise(r=>setTimeout(r,60)),o=[],$=i=>document.getElementById(i),C=(e,t)=>e.dispatchEvent(new Event(t,{bubbles:true}));document.querySelector('[data-open=head]').click();await W();o.push($('pick').open,$('pn').textContent);const s=$('ps');s.value=[...s.options].find(x=>x.text==='ウェポンスキルのダメージ%'||x.text==='ウェポンスキルのダメージ').value;C(s,'change');o.push($('pl').querySelector('.pi').textContent.slice(0,60));$('pq').value='にゃめ';C($('pq'),'input');o.push($('pn').textContent,$('pl').querySelector('.pi').textContent.slice(0,50));$('pl').querySelector('.pi').click();await W();o.push($('pick').open,location.search);$('skeep').click();document.querySelector('[data-aug=head]').value='1';C(document.querySelector('[data-aug=head]'),'change');await W();o.push(location.search,document.querySelectorAll('.stt .sd').length);$('sback').click();o.push(location.search);$('skeep').click();$('sclear').click();o.push(location.search,$('sum').textContent.slice(0,20));return o})()")),'エラー',errs.length,errs[0]||'');
await open('set.html?job=1&s=main.1,head.23761.2,head.999999,zzz.3,neck.23761');console.log('おかしい番号',await ev("location.search"),'エラー',errs.length);
const w=n=>rows.find(r=>r.name===n),demo=[['head','ニャメヘルム',2],['body','ニャメメイル',2],['hands','ニャメガントレ',2],['legs','ニャメフランチャ',2],['feet','ニャメソルレット',2]].filter(x=>w(x[1]));
const shot=async f=>{await sleep(200);fs.writeFileSync(process.env.TEMP+'/'+f+'_'+k+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).result.data,'base64'))};
await open('set.html?job=1&s='+demo.map(([k,n,a])=>k+'.'+w(n).id+'.'+a).join(','));await ev("document.getElementById('sjob').scrollIntoView({block:'start'})");await shot('set360a');await ev("document.getElementById('sum').scrollIntoView({block:'start'})");await shot('set360b');await ev("document.querySelector('[data-open=waist]').click();var s=document.getElementById('ps');s.value=[...s.options].find(x=>/^ヘイスト/.test(x.text)).value;s.dispatchEvent(new Event('change'))");await shot('set360c');
await send('Emulation.setDeviceMetricsOverride',{width:1200,height:1000,deviceScaleFactor:1,mobile:false});await ev("document.getElementById('pick').close();document.querySelector('h1').scrollIntoView()");await shot('set1200');
ws.close();cp.kill();srv.close();process.exit(0);
