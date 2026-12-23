import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const {toTpl}=await import(pathToFileURL(process.cwd()+'/tools/obtain/tpl.mjs').href);
const o=JSON.parse(fs.readFileSync('src/obtain.json')),tr=JSON.parse(fs.readFileSync('src/obtain_ja.json'));
const LIST=t=>/\{N\d/.test(t)&&/^[\sx,&]*$/.test(t.replace(/\{[ND]\d+\}/g,'').replace(/\band\b/g,''));
const m=new Map();let li=0,lt=0;
for(const [id,secs] of Object.entries(o))for(const [h,ls] of secs)for(const l of ls){if(/^[*#:]*\s*(\{\||\||!)/.test(l)||/^\{\{|\}\}$|^<\/?[a-z]/i.test(l))continue;const [t]=toTpl(l);if(!/[a-z]{3}/i.test(t.replace(/\{[NTJD]\d+\}/g,'')))continue;if(tr[t])continue;if(LIST(t)){li++;continue}m.set(t,(m.get(t)||0)+1)}
const a=[...m].sort((x,y)=>y[1]-x[1]);console.log(a.length,a.reduce((s,x)=>s+x[1],0),'材料の行',li,'2件以上',a.filter(x=>x[1]>1).length);
a.slice(+process.argv[2],+process.argv[3]).forEach(([t,n])=>console.log(n+'\t'+t.slice(0,420)));
