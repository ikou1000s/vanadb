const fs=require('fs');const path=require('path');const D0=__dirname,D=process.argv[2];const S=path.join(D0,'..','..','site','job')+path.sep;const pg={};
for(const f of fs.readdirSync(S).filter(x=>x.endsWith('.html'))){const s=fs.readFileSync(S+f,'utf8');for(const r of s.split(/<div class="r"[^>]*>/).slice(1)){const m=r.match(/c-n"><b>([\s\S]*?)<\/b>/),t=r.match(/c-m">([\s\S]*?)<\/div>/),k=r.match(/c-ty">([\s\S]*?)<\/div>/);if(m&&t&&k){const n=m[1].replace(/<[^>]+>/g,'').trim();pg[n]??=t[1].replace(/<[^>]+>/g,'').trim()}}}
const sec=x=>{let t=0,m;if(m=x.match(/(\d+)時間/))t+=m[1]*3600;if(m=x.match(/(\d+)分/))t+=m[1]*60;if(m=x.match(/(\d+)秒/))t+=+m[1];return t};
const T=JSON.parse(fs.readFileSync(D+'/threads.json','utf8')).filter(x=>/^20/.test(x[1]));const last={};
for(const [id,t] of T){const d=t.match(/20[\d.]+/)[0];const L=fs.readFileSync(D+'/'+id+'.txt','utf8').split('\n');let cur=[],curI=-99;
 L.forEach((l,i)=>{const ns=Object.keys(pg).filter(n=>l.includes('「'+n+'」')||l===n||l.split('（')[0].trim()===n);if(ns.length){cur=ns;curI=i}
 if(/能力値1|短縮される/.test(l))return;const j=l+(/^(→)$/.test(L[i+1]||'')?' → '+(L[i+2]||''):'');
 let m=j.match(/(?:再使用|使用)(?:時間|間隔)[^→]*?→\s*(?:再使用時間|使用間隔)?\s*((?:\d+時間)?(?:\d+分)?(?:\d+秒)?)/)||j.match(/(?:再使用時間|再使用間隔|使用間隔)[：: ]?\s*((?:\d+時間)?(?:\d+分)?(?:\d+秒)?)/);
 if(m&&m[1]&&i-curI<=8)for(const n of cur)last[n]=[d,m[1],j.slice(0,130)]})}
let ok=0;const ng=[];for(const n in last){const a=sec(pg[n]),b=sec(last[n][1]);if(a===b)ok++;else ng.push(n+'｜ページ '+pg[n]+'｜公式 '+last[n].join(' '))}
console.log('ページの数',Object.keys(pg).length,'照らせた',Object.keys(last).length,'一致',ok,'違い',ng.length);console.log(ng.join('\n'));
