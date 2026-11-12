const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const {makePDF} = require('./fixtures.cjs');
const root=path.resolve(__dirname,'..');
const output=process.env.CAPSOTIME_TEST_OUTPUT || path.join(root,'work/test-results');
fs.mkdirSync(output,{recursive:true});
const result={checks:[],pageErrors:[],externalRequests:[],console:[],runtime:{chromiumSandbox:true,tlsBypass:false,playwright:require('playwright/package.json').version}};
const headers='Matricule;Nom;L1;M1;M1;J1;V1;S1;D1;L2;M2;M2;J2;V2;S2;D2';
const row=(id,name,values=[])=>[id,'"'+name.replace(/"/g,'""')+'"',...Array.from({length:14},(_,i)=>values[i]??0)].join(';');
const source=(...rows)=>headers+'\n'+rows.join('\n');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const filename=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 if(!filename.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 try{
  const body=fs.readFileSync(filename);const extension=path.extname(filename);
  res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png','.woff2':'font/woff2'})[extension]||'application/octet-stream'});res.end(body);
 }catch{res.writeHead(404);res.end();}
});
let browser;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.CAPSOTIME_CHROMIUM || '/usr/bin/chromium',headless:true,chromiumSandbox:true});
 const context=await browser.newContext({viewport:{width:1440,height:1100},locale:'fr-FR',timezoneId:'Europe/Paris',acceptDownloads:true});
 await context.route('**/*',async route=>{
  const url=route.request().url();
  if(!url.startsWith(origin+'/')&&!url.startsWith('blob:')&&!url.startsWith('data:')){result.externalRequests.push(url);await route.abort();return;}
  await route.continue();
 });
 const page=await context.newPage();
 page.on('pageerror',error=>result.pageErrors.push(String(error)));
 page.on('console',message=>result.console.push({type:message.type(),text:message.text()}));
 const check=async(name,fn)=>{
  await fn();result.checks.push({name,status:'passed'});
  fs.writeFileSync(path.join(output,'browser.json'),JSON.stringify(result,null,2));console.log('OK',name);
 };
 const card=name=>page.locator('div.rounded-xl.border.mb-3').filter({has:page.getByRole('heading',{name,exact:true})});
 const openImport=async(text,days=14)=>{
  await page.getByTitle('Importer',{exact:true}).click();
  await page.getByLabel('Durée de la période importée').selectOption(String(days));
  await page.getByLabel('Données à importer').fill(text);
 };
 const importText=async(text,days=14)=>{
  await openImport(text,days);
  const period=page.getByLabel(/Je confirme la période/);if(await period.count())await period.check();
  const missing=page.getByLabel(/Je confirme que toutes les cellules/);if(await missing.count())await missing.check();
  const identity=page.getByLabel(/Je confirme que chaque nom/);if(await identity.count())await identity.check();
  await page.getByRole('button',{name:'Valider',exact:true}).click();
  await page.getByRole('dialog').waitFor({state:'hidden'});await page.getByRole('button',{name:'TOUS',exact:true}).click();
 };
 await page.goto(origin,{waitUntil:'networkidle'});
 await check('chargement local, démo et montant caractérisé',async()=>{
  assert.equal(await page.locator('.space-y-1 h3').count(),5);
  assert.match(await page.locator('div[title^="Rémunération des heures"]').textContent(),/776/);
  result.runtime.react=await page.evaluate(()=>React.version);result.runtime.babel=await page.evaluate(()=>Babel.version);
  await page.screenshot({path:path.join(output,'desktop.png'),fullPage:true});
 });
 await check('vues 7 et 14 jours préservées',async()=>{
  await page.getByRole('button',{name:'7 JOURS',exact:true}).click();assert.equal(await page.locator('.grid-7').count(),5);
  await page.getByRole('button',{name:'14 JOURS',exact:true}).click();assert.equal(await page.locator('.grid-14').count(),5);
 });
 await check('SIM visible et éditable avant et après le passage du curseur',async()=>{
  const item=card('Dupont Marie');const cell=item.locator('.grid-14 > button').nth(5);
  await cell.click();
  for(const pivot of [4,5,13,0,4]){
   await page.getByRole('slider').fill(String(pivot));
   assert.match(await cell.textContent(),/SIM5h00/);assert.equal(await cell.getAttribute('data-status'),'SIMULATED');assert.equal(await cell.isDisabled(),false);assert.match(await cell.getAttribute('title'),/Import initial : 0h00/);
   assert.equal(await page.getByRole('slider').inputValue(),String(pivot));
  }
  assert.equal(await item.locator('.grid-14 > button').nth(0).getAttribute('data-status'),'REALIZED');
  assert.equal(await item.locator('.grid-14 > button').nth(6).getAttribute('data-status'),'PLANNED');
  result.runtime.preserveSimulations=true;
 });
 await check('décimales françaises, en-tête et matricule',async()=>{
  await importText(source(row('A1','Decimal',['7,5'])));assert.match(await card('Decimal').textContent(),/7h30/);assert.equal(await page.getByRole('heading',{name:'Nom',exact:true}).count(),0);
 });
 await check('import invalide refusé atomiquement',async()=>{
  await openImport(source(row('A1','Invalide',['abc'])));assert.equal(await page.getByRole('button',{name:'Valider',exact:true}).isDisabled(),true);assert.match(await page.getByRole('dialog').textContent(),/invalide/);
  await page.getByRole('button',{name:'Annuler',exact:true}).click();assert.equal(await page.getByRole('heading',{name:'Decimal',exact:true}).count(),1);
 });
 await check('cellule vide signalée et jamais acceptée implicitement',async()=>{
  await openImport(source(row('A1','Vide',[8,'',7])));assert.equal(await page.getByRole('button',{name:'Valider',exact:true}).isDisabled(),true);
  assert.match(await page.getByRole('dialog').textContent(),/toutes les durées de la période sont obligatoires/);
  result.runtime.completeDurationsRequired=true;
  await page.getByRole('button',{name:'Annuler',exact:true}).click();
 });
 await check('homonymes sans matricule bloqués',async()=>{
  await openImport('Alice;8;0;0;0;0;0;0\nAlice;7;0;0;0;0;0;0',7);assert.equal(await page.getByRole('button',{name:'Valider',exact:true}).isDisabled(),true);assert.match(await page.getByRole('dialog').textContent(),/répété/);await page.getByRole('button',{name:'Annuler',exact:true}).click();
 });
 await check('homonymes avec matricules séparés',async()=>{
  await importText(source(row('A1','Homonyme',[8]),row('A2','Homonyme',[7])));assert.equal(await page.getByRole('heading',{name:'Homonyme',exact:true}).count(),2);
 });
 await check('radar importé explicitement séparé du scénario',async()=>{
  await importText(source(row('R1','Radar',[8,8,8])));await page.getByRole('slider').fill('0');await card('Radar').locator('.grid-14 > button').nth(1).click();
  assert.match(await card('Radar').textContent(),/Import LMM 24h00/);assert.match(await card('Radar').textContent(),/25h00/);
 });
 await check('navigation complète : valeurs, coûts, HS, filtre, tri et CSV invariants',async()=>{
  await importText(source(row('S1','Scenario',[9,9,9,8,8,0,0,9,9,8,8,8,0,0]),row('R1','Reference',[9,9,9,9,8,0,0,9,9,9,9,8,0,0])));
  await page.getByRole('slider').fill('4');await card('Scenario').locator('.grid-14 > button').nth(5).click();
  await page.getByRole('button',{name:'ROUGE',exact:true}).click();
  let firstExport;
  for(const pivot of [...Array(14).keys(),...[...Array(14).keys()].reverse()]){
   await page.getByRole('slider').fill(String(pivot));
   assert.equal(await page.getByRole('slider').inputValue(),String(pivot));
   assert.match(await card('Scenario').locator('.grid-14 > button').nth(5).textContent(),/SIM5h00/);
   assert.equal(await card('Scenario').locator('.grid-14 > button').nth(5).getAttribute('data-status'),'SIMULATED');
   assert.match(await card('Scenario').textContent(),/90h00/);assert.match(await card('Scenario').textContent(),/295/);
   assert.equal(await page.getByText('178h00',{exact:true}).count(),1);
   assert.equal(await page.getByText('14h00',{exact:true}).count(),1);
   assert.match(await page.getByText('HS 50%',{exact:true}).locator('..').textContent(),/8h00/);
   assert.match(await page.locator('div[title^="Rémunération des heures"]').textContent(),/536/);
   assert.deepEqual(await page.locator('.space-y-1 h3').allTextContents(),['Scenario','Reference']);
   if([0,5,13].includes(pivot)){
    const pending=page.waitForEvent('download');await page.getByTitle('Exporter le scénario filtré en CSV de consultation',{exact:true}).click();const file=await pending;
    await file.saveAs(path.join(output,`scenario-${pivot}.csv`));const text=fs.readFileSync(path.join(output,`scenario-${pivot}.csv`),'utf8');
    assert.ok(text.includes('Scenario;9;9;9;8;8;5;0;9;9;8;8;8;0;0;90'));
    if(firstExport===undefined)firstExport=text;else assert.equal(text,firstExport);
   }
  }
  await page.getByRole('button',{name:'TOUS',exact:true}).click();
  await page.screenshot({path:path.join(output,'simulation-financial.png'),fullPage:true});
 });
 await check('SIM zéro reste explicite et modifiable après le curseur',async()=>{
  await importText(source(row('Z1','Zero')));await page.getByRole('slider').fill('0');
  const cell=card('Zero').locator('.grid-14 > button').nth(1);
  for(let click=0;click<9;click++)await cell.click();
  assert.match(await cell.textContent(),/SIM0h00/);
  await page.getByRole('slider').fill('13');assert.match(await cell.textContent(),/SIM0h00/);assert.equal(await cell.isDisabled(),false);
  await cell.click();assert.match(await cell.textContent(),/SIM5h00/);
 });
 await check('simulation de seconde semaine conservée à travers les vues 7 et 14 jours',async()=>{
  await importText(source(row('W2','Seconde semaine')));await page.getByRole('slider').fill('0');
  await card('Seconde semaine').locator('.grid-14 > button').nth(12).click();await page.getByRole('slider').fill('13');
  await page.getByRole('button',{name:'7 JOURS',exact:true}).click();assert.match(await card('Seconde semaine').textContent(),/0h00/);
  await page.getByRole('button',{name:'14 JOURS',exact:true}).click();assert.match(await card('Seconde semaine').locator('.grid-14 > button').nth(12).textContent(),/SIM5h00/);
 });
 await check('tri sur les totaux du scénario affiché',async()=>{
  await importText(source(row('A1','Agent A',[8]),row('A2','Agent B',[7])));await page.getByRole('slider').fill('0');await card('Agent B').locator('.grid-14 > button').nth(1).click();assert.deepEqual(await page.locator('.space-y-1 h3').allTextContents(),['Agent B','Agent A']);
 });
 await check('multisélection des filtres',async()=>{
  await importText(source(row('B','Bas',[8,8,8,8,8]),row('M','Moyen',[8,8,8,8,8,1]),row('H','Haut',[9,9,9,9,9])));await page.getByRole('button',{name:'7 JOURS',exact:true}).click();
  await page.getByRole('button',{name:'ROUGE',exact:true}).click();assert.deepEqual(await page.locator('.space-y-1 h3').allTextContents(),['Haut']);
  await page.getByRole('button',{name:'ORANGE',exact:true}).click();assert.deepEqual(await page.locator('.space-y-1 h3').allTextContents(),['Haut','Moyen','Bas']);await page.getByRole('button',{name:'TOUS',exact:true}).click();
 });
 let csv;
 await check('CSV téléchargé : décimales, quoting et formule neutralisée',async()=>{
  await importText(source(row('E1','=1+1;"Test"',['7,5'])));
  const downloaded=page.waitForEvent('download');await page.getByTitle('Exporter le scénario filtré en CSV de consultation',{exact:true}).click();const file=await downloaded;await file.saveAs(path.join(output,'consultation.csv'));csv=fs.readFileSync(path.join(output,'consultation.csv'),'utf8');
  assert.ok(csv.includes('"\'=1+1;""Test"""'));assert.ok(csv.includes(';7,5;'));assert.match(file.suggestedFilename(),/Consultation/);
 });
 await check('réimport de consultation refusé sans altération',async()=>{
  await openImport(csv);assert.equal(await page.getByRole('button',{name:'Valider',exact:true}).isDisabled(),true);assert.match(await page.getByRole('dialog').textContent(),/pas une sauvegarde/);await page.getByRole('button',{name:'Annuler',exact:true}).click();assert.equal(await page.getByRole('heading',{name:'=1+1;"Test"',exact:true}).count(),1);
 });
 const pdfLines=['Matricule;Nom;Date;Duree',...Array.from({length:14},(_,i)=>`P1;PDF Agent;${String(i+2).padStart(2,'0')}/03/2026;${i===0?'08:30':i===1?'07:15':'00:00'}`)];
 await check('PDF valide : extraction locale avec PDF.js maintenu',async()=>{
  await openImport('');await page.locator('input[type=file]').setInputFiles({name:'valide.pdf',mimeType:'application/pdf',buffer:makePDF(pdfLines)});
  await page.waitForFunction(()=>document.querySelector('textarea').value.includes('PDF Agent'));
  assert.equal(await page.getByRole('button',{name:'Valider',exact:true}).isDisabled(),true);
  await page.getByLabel(/Je confirme la période/).check();await page.getByRole('button',{name:'Valider',exact:true}).click();await page.getByRole('dialog').waitFor({state:'hidden'});assert.match(await card('PDF Agent').textContent(),/15h45/);
  result.runtime.pdfjs=await page.evaluate(async()=> (await import('/vendor/pdfjs-dist-6.5.438/pdf.min.mjs')).version);assert.equal(result.runtime.pdfjs,'6.5.438');
 });
 const invalidPDF=async(name,buffer,pattern)=>{
  await openImport('');await page.locator('input[type=file]').setInputFiles({name,mimeType:'application/pdf',buffer});await page.getByText(pattern).waitFor();assert.equal(await page.getByRole('button',{name:'Valider',exact:true}).isDisabled(),true);await page.getByRole('button',{name:'Annuler',exact:true}).click();assert.equal(await page.getByRole('heading',{name:'PDF Agent',exact:true}).count(),1);
 };
 await check('signature PDF invalide expliquée',async()=>invalidPDF('faux.pdf',Buffer.from('Fichier fictif invalide'),/signature PDF valide/));
 await check('PDF endommagé intercepté par PDF.js',async()=>invalidPDF('corrompu.pdf',Buffer.from('%PDF-1.7\nnot a PDF'),/PDF invalide ou endommagé/));
 await check('PDF sans texte refusé sans OCR',async()=>invalidPDF('vide.pdf',makePDF([]),/ne contient pas de texte exploitable/));
 await check('PDF partiellement sans texte refusé atomiquement',async()=>invalidPDF('mixte.pdf',makePDF([pdfLines,[]],2),/La page 2 ne contient pas de texte exploitable/));
 await check('limite de 25 pages appliquée',async()=>invalidPDF('long.pdf',makePDF(['Fictif'],26),/maximum 25 pages/));
 await check('limite de 10 Mio appliquée avant extraction',async()=>invalidPDF('gros.pdf',Buffer.alloc(10*1024*1024+1),/maximum 10 Mio/));
 await check('import de 7 jours et vue 14 jours protégée',async()=>{
  await importText('Matricule;Nom;LUN;MAR;MER;JEU;VEN;SAM;DIM\nS1;Semaine;8;8;8;8;8;0;0',7);assert.equal(await page.getByRole('button',{name:'14 JOURS',exact:true}).isDisabled(),true);assert.match(await card('Semaine').textContent(),/40h00/);
 });
 await check('rechargement et effacement, limite de mémoire explicite',async()=>{
  await page.reload({waitUntil:'networkidle'});assert.equal(await page.getByRole('heading',{name:'Dupont Marie',exact:true}).count(),1);await page.getByTitle('Tout effacer',{exact:true}).click();assert.equal(await page.getByText('Aucune donnée',{exact:true}).count(),1);
 });
 await check('captures ordinateur/mobile et absence de fuite réseau',async()=>{
  await page.reload({waitUntil:'networkidle'});await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(output,'mobile.png'),fullPage:true});assert.deepEqual(result.externalRequests,[]);assert.deepEqual(result.pageErrors,[]);
 });
 result.status='passed';console.log(result.checks.length+' contrôles navigateur réussis.');
})().catch(error=>{result.status='failed';result.failure=String(error);console.error(error);process.exitCode=1;}).finally(async()=>{
 fs.writeFileSync(path.join(output,'browser.json'),JSON.stringify(result,null,2));
 if(browser)await browser.close();server.close();
});
