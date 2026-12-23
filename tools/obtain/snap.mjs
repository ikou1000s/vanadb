import fs from 'node:fs';
const out={};for(const d of ['item','gear']){for(const f of fs.readdirSync('site/'+d)){if(!f.endsWith('.html'))continue;const h=fs.readFileSync('site/'+d+'/'+f,'utf8');
 out[d+'/'+f]=h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').replace(/<\/(li|h\d|p|tr|div|summary|title)>/g,'\n').replace(/<[^>]*>/g,'').split('\n').map(x=>x.trim()).filter(Boolean).join('\n')}}
fs.writeFileSync(process.argv[2],JSON.stringify(out));console.log(Object.keys(out).length);
