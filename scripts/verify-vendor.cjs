const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const root = path.join(__dirname,'..');
const files = JSON.parse(fs.readFileSync(path.join(root,'vendor/manifest.json'),'utf8'));
for (const file of files) {
 const digest=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file.file))).digest('hex');
 if(digest!==file.sha256) throw new Error('Empreinte incorrecte : '+file.file);
}
console.log(files.length+' ressources locales vérifiées (SHA-256).');
