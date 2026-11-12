/* Copie autonome de test ; l'application complète conserve son import PDF. */
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const output=process.argv[2];
if(!output)throw new Error('Usage : node scripts/package-prototype.cjs /chemin/CapsoTime_Prototype.html');
const inline=source=>source.replace(/<\/script/gi,'<\\/script');
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>{
 const source=name==='lib/pdf-import.js' ?
  "window.CapsoPDF={extract:async()=>{throw new Error('Dans ce fichier autonome, collez les durées Excel/CSV. L’import PDF est disponible dans la version complète du dossier, ouverte en HTTP local.');}};" : fs.readFileSync(path.join(root,name),'utf8');
 return '<script>'+inline(source)+'</script>';
});
html=html.replace("url('vendor/inter-latin.woff2')",`url('data:font/woff2;base64,${fs.readFileSync(path.join(root,'vendor/inter-latin.woff2')).toString('base64')}')`);
html=html.replace('src="capsotime.png"',`src="data:image/png;base64,${fs.readFileSync(path.join(root,'capsotime.png')).toString('base64')}"`);
html=html.replace('<div id="root"></div>','<p style="margin:0;padding:10px 16px;background:#eef2ff;font:13px sans-serif">Prototype autonome : démo et collage Excel/CSV. Pour les PDF, utiliser le dossier complet en HTTP local. Données en mémoire uniquement.</p>\n    <div id="root"></div>');
const licenses=['vendor/react-18.3.1/LICENSE','vendor/react-dom-18.3.1/LICENSE','vendor/standalone-8.1.2/LICENSE','vendor/LICENSE-tailwindcss','vendor/LICENSE-Inter']
 .map(name=>name+'\n\n'+fs.readFileSync(path.join(root,name),'utf8')).join('\n\n');
html=html.replace('</body>','<script type="text/plain" id="licences-des-ressources">'+inline(licenses)+'</script>\n</body>');
fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});fs.writeFileSync(output,html);
console.log('Prototype autonome créé : '+path.resolve(output));
