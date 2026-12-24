import fs from 'node:fs';
for (const f of process.argv.slice(2)) console.log('=====', f, '\n' + fs.readFileSync(f, 'utf8').replace(/^[\s\S]*<main/, '<main').replace(/<\/main>[\s\S]*/, '').replace(/<\/(h\d|p|div|summary|li)>/g, '\n').replace(/<br>/g, '\n').replace(/<[^>]+>/g, '').replace(/\n\s*\n+/g, '\n').slice(0, 5500));
