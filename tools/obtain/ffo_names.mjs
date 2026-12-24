import fs from 'node:fs';
const min=+process.argv[2]||4, out=(process.argv[4]||'.')+'/ffo_res.json';
const res=fs.existsSync(out)?JSON.parse(fs.readFileSync(out,'utf8')):{};
const beast=/^(Goblin|Yagudo|Orcish|Tonberry|Mamool Ja|Troll|Lamia|Demon|Paramount|Soaring|Mired|Nightmare|Repeat Login|\w+ (Quadav|Sahagin|Moogle|Merchant)|(Researcher|Assistant|Instructor)|(January|February|March|April|May|June|July|August|September|October|November|December) )/;
const names=fs.readFileSync(process.argv[3],'utf8').split('\n').map(l=>l.split('\t')).filter(([n,t])=>+n>=min&&/^[A-Z"0-9]/.test(t)&&/[ ,'!?]/.test(t.trim())&&!beast.test(t)&&!/^[A-Z][\w']+ [A-Z][a-z']+$/.test(t)|| +n>=min&&t&&/\b(of|the|and|to|in|for|with|Your|You|My)\b/i.test(t)).map(x=>x[1].trim());
// 2語の名前は人名が多いが、BFの名前もあるので別に足す
const two=fs.readFileSync(process.argv[3],'utf8').split('\n').map(l=>l.split('\t')).filter(([n,t])=>+n>=min&&t&&/^[A-Z][\w'-]+ [A-Z][\w']+[!?]?$/.test(t)&&!beast.test(t)).map(x=>x[1]);
const q=[...new Set([...names,...two])].filter(t=>!(t in res));console.log('引く',q.length);
const t0=Date.now();let i=0,err=0;
const un=s=>s.replace(/<[^>]*>/g,' ').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
async function w(){while(i<q.length&&Date.now()-t0<55000&&err<15){const n=q[i++];try{
 const r=await fetch('https://wiki.ffo.jp/search.cgi?'+new URLSearchParams({Command:'Search',qf:n,order:'match',ffotype:'title',type:'title'}),{headers:{'User-Agent':'Mozilla/5.0'},signal:AbortSignal.timeout(15000)});
 if(!r.ok){err++;continue}
 const h=await r.text();if(!/html\/\d+/.test(r.url)){res[n]=null;continue}
 const title=un((/<title>([\s\S]*?)<\/title>/.exec(h)||[])[1]||'').replace(/\/FF11用語辞典.*/,'');
 const k=h.indexOf('記事名読み');const yomi=un(h.slice(k,h.indexOf('<ins',k))).replace(/^記事名読み\s*/,'');
 const cat=un((/<ol[^>]*breadcrumb[\s\S]*?<\/ol>/.exec(h)||[h.slice(Math.max(0,h.indexOf(title,3000)-700),h.indexOf(title,3000))])[0]);
 res[n]={ja:title,yomi:yomi.slice(0,160),cat:cat.slice(-60),url:r.url.replace(/.*html\//,'')};
}catch(e){err++}}}
await Promise.all([1,2,3,4].map(w));fs.writeFileSync(out,JSON.stringify(res,null,1));
console.log('済',Object.keys(res).length,'残り',q.length-i,'失敗',err,(Date.now()-t0)/1000);
const low=s=>s.toLowerCase().replace(/[’]/g,"'").trim();
const hit=Object.entries(res).filter(([n,x])=>x&&x.yomi.split('/').slice(1).some(y=>low(y)===low(n)));
const non=Object.entries(res).filter(([n,x])=>x&&!hit.some(h=>h[0]===n));
console.log('一致',hit.length);for(const[n,x]of hit)if(/[ぁ-んァ-ヶ一-龠]/.test(x.ja))console.log(n+'\t'+x.ja+'\t'+x.cat);
console.log('--- 飛んだが英語名が一致しない',non.length);for(const[n,x]of non)console.log(n+'\t'+x.ja+'\t'+x.yomi+'\t'+x.cat);
