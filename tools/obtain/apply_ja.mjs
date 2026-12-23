import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const {toTpl}=await import(pathToFileURL(process.cwd()+'/tools/obtain/tpl.mjs').href);
const o=JSON.parse(fs.readFileSync('src/obtain.json')),tr=JSON.parse(fs.readFileSync('src/obtain_ja.json'));
const all=new Map();for(const s of Object.values(o))for(const [,ls] of s)for(const l of ls){const t=toTpl(l)[0];all.set(t,(all.get(t)||0)+1)}
const add={};for(const L of fs.readFileSync(process.argv[2],'utf8').split('\n')){if(!L.trim())continue;const [e,j]=L.split('\t');add[e]=j}
const R={Amateur:'素人',Recruit:'見習',Initiate:'徒弟',Novice:'下級職人',Apprentice:'名取',Journeyman:'目録'},G={Smithing:'鍛冶',Goldsmithing:'彫金',Bonecraft:'骨細工',Clothcraft:'裁縫',Woodworking:'木工',Leathercraft:'革細工',Alchemy:'錬金術',Cooking:'調理'};
for(const g in G)for(const r in R){const k=`;${g} (${r})`;if(all.has(k))add[k]=`${G[g]}（${R[r]}）`}
let n=0,l=0;for(const [e,j] of Object.entries(add)){
 if(!all.has(e)){console.log('無い型',e.slice(0,110));continue}if(tr[e]){console.log('既にある',e.slice(0,80));continue}
 const h=s=>[...new Set(s.match(/\{[NTJD]\d+\}/g)||[])].sort().join();if(h(e)!==h(j))console.log('穴が違う',e.slice(0,90),'|',h(e),'|',h(j));
 tr[e]=j;n++;l+=all.get(e)}
fs.writeFileSync('src/obtain_ja.json',JSON.stringify(tr));console.log('足した型',n,'行',l,'全',Object.keys(tr).length);
