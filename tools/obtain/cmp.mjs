import fs from 'node:fs';
const a=JSON.parse(fs.readFileSync(process.argv[2])),b=JSON.parse(fs.readFileSync(process.argv[3]));
let n=0;const seen=new Map();
for(const f of Object.keys(b)){if(a[f]===b[f])continue;n++;const x=a[f].split('\n'),y=new Set(b[f].split('\n')),xs=new Set(x);
 const rem=x.filter(l=>!y.has(l)),add=[...y].filter(l=>!xs.has(l));
 const k=rem.join(' / ')+'  =>  '+add.join(' / ');if(!seen.has(k))seen.set(k,f);}
console.log('変わったページ',n,'違いの種類',seen.size);
for(const [k,f] of seen)console.log(f+'\t'+k.slice(0,600));
