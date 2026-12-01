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
 const card=name=>page.getByTestId('agent-card').filter({has:page.getByRole('heading',{name,exact:true})});
 const openImport=async(text,days=14)=>{
  await page.getByRole('button',{name:'Actualiser les données',exact:true}).click();
  await page.getByLabel('Durée de la période importée').selectOption(String(days));
  await page.getByLabel('Données à importer').fill(text);
 };
 const importText=async(text,days=14)=>{
  await openImport(text,days);
  const period=page.getByLabel(/Je confirme la période/);if(await period.count())await period.check();
  const missing=page.getByLabel(/Je confirme que toutes les cellules/);if(await missing.count())await missing.check();
  const identity=page.getByLabel(/Je confirme que chaque nom/);if(await identity.count())await identity.check();
  await page.getByRole('button',{name:'Valider',exact:true}).click();
  await page.getByRole('dialog').waitFor({state:'hidden'});await page.getByRole('button',{name:/^TOUS \(/}).click();
  await page.getByRole('button',{name:days===14?'14 JOURS':'7 JOURS',exact:true}).click();
 };

 const enterDirection=async()=>{
  if(await page.getByRole('button',{name:'Quitter Direction',exact:true}).count())return;
  await page.getByRole('button',{name:'Direction',exact:true}).click();
  await page.getByLabel('Code d’accès démo',{exact:true}).fill('CAPSO-DEMO');
  await page.getByRole('button',{name:'Entrer en Direction',exact:true}).click();
  await page.getByRole('dialog').waitFor({state:'hidden'});
 };
 const assertNoFinance=async()=>{
  assert.doesNotMatch(await page.locator('body').innerText(),/€|Coût chargé|Coût HS|Coût import|Coût scénario|Paramètres économiques|Dont majorations chargées/);
  assert.equal(await page.getByRole('tab',{name:'Pilotage économique',exact:true}).count(),0);
  assert.equal(await page.getByTestId('economic-view').count(),0);
 };
 const edit=async(name,index,value)=>{
  await card(name).locator(`button[data-day-index="${index}"]`).click();
  await page.getByLabel('Durée simulée',{exact:true}).fill(value);
  await page.getByRole('button',{name:'Appliquer la simulation',exact:true}).click();
  await page.getByRole('dialog').waitFor({state:'hidden'});
 };
 const filter=label=>page.getByRole('button',{name:new RegExp('^'+label+' \\(')});
 const globalText=()=>page.getByTestId('global-comparison').innerText();
 await page.goto(origin,{waitUntil:'networkidle'});
 await check('démo interactive, régime entreprise et statut de la validation des règles',async()=>{
  assert.equal(await page.getByTestId('agent-card').count(),5);
  assert.match(await page.getByText(/Seuils de simulation validés/).textContent(),/porteur du projet.*conditions de repos/);
  assert.match(await globalText(),/Avant/);assert.match(await globalText(),/Après/);
  result.runtime.react=await page.evaluate(()=>React.version);result.runtime.babel=await page.evaluate(()=>Babel.version);
  await page.screenshot({path:path.join(output,'desktop.png'),fullPage:true});
 });
 await check('Régulation par défaut : aucun montant financier ni onglet économique',async()=>{
  await assertNoFinance();assert.equal(await page.getByRole('button',{name:'Reset simulations',exact:true}).isDisabled(),true);
  await page.getByRole('button',{name:'Direction',exact:true}).click();
  assert.match(await page.getByRole('dialog').textContent(),/n’est pas une sécurité réelle/);
  await page.getByLabel('Code d’accès démo',{exact:true}).fill('incorrect');await page.getByRole('button',{name:'Entrer en Direction',exact:true}).click();
  await page.getByRole('alert').filter({hasText:'Code de démonstration incorrect'}).waitFor();
  await page.getByRole('button',{name:'Annuler',exact:true}).click();await assertNoFinance();
 });
 await check('entrée Direction : même interface, indicateurs et onglet supplémentaires',async()=>{
  const names=await page.locator('.space-y-1 h3').allTextContents();await enterDirection();
  assert.deepEqual(await page.locator('.space-y-1 h3').allTextContents(),names);
  assert.equal(await page.getByRole('tab',{name:'Pilotage économique',exact:true}).count(),1);
  assert.match(await globalText(),/Coût chargé estimé/);
 });
 await check('49/0 auparavant vert : visible dans les deux filtres, placé avant 84h sans HS50',async()=>{
  await importText(source(row('A','Risque',[10,10,10,10,9]),row('B','Volume',[9,9,9,9,8,0,0,8,8,8,8,8])));
  assert.deepEqual(await page.locator('.space-y-1 h3').allTextContents(),['Risque','Volume']);
  assert.match(await card('Risque').textContent(),/HS 50 % · vigilance économique/);assert.match(await card('Risque').textContent(),/Volume hebdomadaire > 48 h/);
  await filter('HS 50 %').click();assert.equal(await page.getByTestId('agent-card').count(),1);assert.equal(await card('Risque').count(),1);
  await filter('TOUS').click();await filter('48 h dépassées').click();assert.equal(await card('Risque').count(),1);await filter('TOUS').click();
 });
 await check('simulation exacte 2h15, aperçu immédiat sans application puis annulation',async()=>{
  await importText(source(row('A','Exact',[10,10,10,10,1])));await page.getByRole('button',{name:'7 JOURS',exact:true}).click();
  const before=await globalText();await card('Exact').locator('button[data-day-index="5"]').click();
  await page.getByLabel('Durée simulée',{exact:true}).fill('02:15');
  assert.match(await page.getByRole('dialog').textContent(),/43h15/);assert.match(await page.getByRole('dialog').textContent(),/0h15/);assert.match(await page.getByRole('dialog').textContent(),/52,22/);
  assert.equal(await globalText(),before);await page.screenshot({path:path.join(output,'simulation-preview.png'),fullPage:true});await page.getByRole('button',{name:'Annuler',exact:true}).click();assert.equal(await globalText(),before);
 });
 await check('simulation précise appliquée : même résultat dans fiche et consolidation',async()=>{
  await edit('Exact',5,'2,25');assert.match(await card('Exact').textContent(),/SIM2h15/);assert.match(await card('Exact').textContent(),/188,43/);
  assert.match(await globalText(),/43h15/);assert.match(await globalText(),/52,22/);assert.match(await globalText(),/188,43/);
 });
 await check('validation, raccourcis ±2h, clavier et maintien du foyer',async()=>{
  const cell=card('Exact').locator('button[data-day-index="5"]');await cell.click();
  await page.getByLabel('Durée simulée',{exact:true}).fill('');assert.equal(await page.getByRole('button',{name:'Appliquer la simulation',exact:true}).isDisabled(),true);
  await page.getByLabel('Durée simulée',{exact:true}).fill('07:99');assert.equal(await page.getByRole('button',{name:'Appliquer la simulation',exact:true}).isDisabled(),true);
  await page.getByLabel('Durée simulée',{exact:true}).fill('7,75');await page.getByRole('button',{name:'+2 h',exact:true}).click();assert.equal(await page.getByLabel('Durée simulée',{exact:true}).inputValue(),'9,75');
  await page.getByRole('button',{name:'−2 h',exact:true}).click();assert.equal(await page.getByLabel('Durée simulée',{exact:true}).inputValue(),'7,75');
  await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog').count(),0);assert.equal(await cell.evaluate(el=>el===document.activeElement),true);
 });
 await check('SIM conservée sur 14 repères aller/retour : coûts, filtres, tri, CSV invariants',async()=>{
  await importText(source(row('S1','Scenario',[9,9,9,8,8,0,0,9,9,8,8,8,0,0]),row('R1','Reference',[9,9,9,9,8,0,0,9,9,9,9,8,0,0])));
  await edit('Scenario',5,'5');await filter('HS 50 %').click();const expected=await globalText();let firstExport;
  for(const pivot of [...Array(14).keys(),...[...Array(14).keys()].reverse()]){
   await page.getByRole('slider').fill(String(pivot));const cell=card('Scenario').locator('button[data-day-index="5"]');
   assert.equal(await cell.getAttribute('data-status'),'SIMULATED');assert.equal(await cell.isDisabled(),false);assert.match(await cell.textContent(),/SIM5h00/);assert.equal(await globalText(),expected);
   assert.deepEqual(await page.locator('.space-y-1 h3').allTextContents(),['Scenario','Reference']);
   if([0,5,13].includes(pivot)){
    const pending=page.waitForEvent('download');await page.getByTitle('Exporter le scénario filtré en CSV de consultation',{exact:true}).click();const file=await pending;
    const filename=path.join(output,`scenario-${pivot}.csv`);await file.saveAs(filename);const csv=fs.readFileSync(filename,'utf8');assert.match(csv,/Scenario;9;9;9;8;8;5;0;9;9;8;8;8;0;0;90/);
    if(firstExport===undefined)firstExport=csv;else assert.equal(csv,firstExport);
   }
  }
  await filter('TOUS').click();await page.screenshot({path:path.join(output,'simulation-financial.png'),fullPage:true});
 });
 await check('SIM zéro et identique à l’import, conservée au passage du repère',async()=>{
  await importText(source(row('Z','Zero',[0,7.75])));await edit('Zero',2,'0');await edit('Zero',1,'7,75');await page.getByRole('slider').fill('13');
  for(const index of [1,2])assert.equal(await card('Zero').locator(`button[data-day-index="${index}"]`).getAttribute('data-status'),'SIMULATED');
  await card('Zero').locator('button[data-day-index="1"]').click();assert.equal(await page.getByLabel('Durée simulée',{exact:true}).inputValue(),'7,75');await page.keyboard.press('Escape');
 });
 await check('bonne semaine S2 : 45h et 2 HS50, simulation S2 et export cohérents',async()=>{
  await importText(source(row('W','Semaine cible',[10,10,10,5,0,0,0,10,10,10,10,5])));
  await page.getByRole('button',{name:'7 JOURS',exact:true}).click();await page.getByRole('button',{name:'Semaine 2',exact:true}).click();
  assert.match(await card('Semaine cible').textContent(),/45h00/);assert.match(await card('Semaine cible').textContent(),/HS 50 % : 2h00/);assert.equal(await card('Semaine cible').locator('button[data-day-index="0"]').count(),0);
  await edit('Semaine cible',12,'2,25');assert.match(await card('Semaine cible').textContent(),/47h15/);
  const pending=page.waitForEvent('download');await page.getByTitle('Exporter le scénario filtré en CSV de consultation',{exact:true}).click();const file=await pending;
  await file.saveAs(path.join(output,'semaine2.csv'));assert.match(fs.readFileSync(path.join(output,'semaine2.csv'),'utf8'),/Semaine cible;10;10;10;10;5;2,25;0;47,25/);assert.match(file.suggestedFilename(),/_S2/);
  await page.getByRole('button',{name:'Semaine 1',exact:true}).click();assert.match(await card('Semaine cible').textContent(),/35h00/);
  await page.getByRole('slider').fill('13');assert.match(await card('Semaine cible').textContent(),/47h15/);
  await page.getByRole('button',{name:'14 JOURS',exact:true}).click();assert.match(await card('Semaine cible').locator('button[data-day-index="12"]').textContent(),/SIM2h15/);
 });
 await check('repli 48/30 → 50/30 : coûts 181,62 € et 372,32 €, écart 190,70 €',async()=>{
  await importText(source(row('F','Bascule',[10,10,10,10,8,0,0,10,10,10])));
  await card('Bascule').locator('button[data-day-index="5"]').click();await page.getByRole('button',{name:'+2 h',exact:true}).click();
  assert.match(await page.getByRole('dialog').textContent(),/181,62.*372,32.*190,70/);assert.match(await page.getByRole('dialog').textContent(),/Changement de branche/);
  await page.getByRole('button',{name:'Appliquer la simulation',exact:true}).click();assert.match(await globalText(),/372,32/);assert.match(await card('Bascule').textContent(),/Repli du modèle/);
 });
 await check('HS25 flexibilité sans alarme50 et filtres cumulables',async()=>{
  await importText(source(row('A','Flexible',[8,8,8,8,8]),row('B','Vigilance',[9,9,9,9,9])));await page.getByRole('button',{name:'7 JOURS',exact:true}).click();
  assert.match(await card('Flexible').textContent(),/zone de flexibilité/);await filter('HS 50 %').click();assert.equal(await page.getByTestId('agent-card').count(),1);
  await filter('HS 25 % seules').click();assert.equal(await page.getByTestId('agent-card').count(),2);await filter('TOUS').click();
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
 await check('filtre réduit les fiches, sans modifier les totaux de tous les collaborateurs',async()=>{
  await importText(source(row('A','Sans',[7,7,7,7,7]),row('B','Alerte',[9,9,9,9,9])));await page.getByRole('button',{name:'7 JOURS',exact:true}).click();
  const expected=await globalText();await filter('HS 50 %').click();assert.equal(await page.getByTestId('agent-card').count(),1);assert.equal(await globalText(),expected);await filter('TOUS').click();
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
 await check('captures ordinateur/mobile, cellules lisibles et absence de fuite réseau',async()=>{
  await page.reload({waitUntil:'networkidle'});await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
  assert.ok(await page.getByTestId('agent-card').first().locator('button[data-day-index]').first().evaluate(el=>el.clientWidth>=40));
  await page.screenshot({path:path.join(output,'mobile.png'),fullPage:true});assert.deepEqual(result.externalRequests,[]);assert.deepEqual(result.pageErrors,[]);
 });

 await page.setViewportSize({width:1440,height:1100});await page.reload({waitUntil:'networkidle'});
 await check('8h → 6h : modification individuelle, référence réalisée et autre salarié conservés',async()=>{
  await importText(source(row('A','Alpha',[8,8,8,8,8]),row('B','Bravo',[9,9,9,9,9])));
  await page.getByRole('button',{name:'7 JOURS',exact:true}).click();
  const sourceCell=card('Alpha').locator('button[data-day-index="0"]');assert.equal(await sourceCell.isDisabled(),true);
  assert.match(await sourceCell.textContent(),/RÉAL.8h00/);
  await card('Alpha').locator('button[data-day-index="1"]').click();
  assert.match(await page.getByRole('dialog').textContent(),/40h00/);await page.getByLabel('Durée simulée',{exact:true}).fill('6');
  assert.match(await page.getByRole('dialog').textContent(),/38h00/);assert.doesNotMatch(await page.getByRole('dialog').textContent(),/€/);
  await page.getByRole('button',{name:'Appliquer la simulation',exact:true}).click();
  assert.match(await card('Alpha').textContent(),/SIM6h00/);assert.match(await card('Alpha').textContent(),/Import 40h00 → Scénario 38h00/);
  assert.match(await card('Alpha').locator('button[data-day-index="1"]').getAttribute('title'),/Import initial : 8h00/);
  assert.match(await sourceCell.textContent(),/RÉAL.8h00/);assert.equal(await sourceCell.isDisabled(),true);
  assert.match(await card('Bravo').textContent(),/45h00/);assert.equal(await card('Bravo').locator('[data-status="SIMULATED"]').count(),0);
  await assertNoFinance();
 });
 await check('plusieurs journées et salariés : aller-retour par recherche sans perte des SIM',async()=>{
  await edit('Alpha',2,'7');await page.getByLabel('Rechercher un salarié',{exact:true}).fill('Bravo');
  await edit('Bravo',2,'10');assert.match(await card('Bravo').textContent(),/46h00/);
  await page.getByLabel('Rechercher un salarié',{exact:true}).fill('Alpha');
  assert.match(await card('Alpha').textContent(),/SIM6h00/);assert.match(await card('Alpha').textContent(),/SIM7h00/);assert.match(await card('Alpha').textContent(),/37h00/);
  await page.getByRole('slider').fill('13');assert.equal(await card('Alpha').locator('[data-status="SIMULATED"]').count(),0);
  await page.getByRole('button',{name:'14 JOURS',exact:true}).click();assert.equal(await card('Alpha').locator('[data-status="SIMULATED"]').count(),2);
  await page.getByRole('button',{name:'7 JOURS',exact:true}).click();await page.getByRole('button',{name:'Semaine 1',exact:true}).click();
  assert.match(await page.getByTestId('simulation-count').textContent(),/3 journée/);await assertNoFinance();
 });
 await check('Direction : effets économiques des mêmes SIM et consolidation complète malgré recherche',async()=>{
  await enterDirection();assert.match(await card('Alpha').textContent(),/SIM6h00/);assert.match(await card('Alpha').textContent(),/45,40/);
  await page.getByRole('tab',{name:'Pilotage économique',exact:true}).click();
  assert.equal(await page.getByTestId('economic-details').locator('tbody tr').count(),2);
  assert.match(await page.getByTestId('economic-comparison').textContent(),/85h00/);assert.match(await page.getByTestId('economic-comparison').textContent(),/83h00/);
  assert.match(await page.getByTestId('economic-comparison').textContent(),/349,61/);assert.match(await page.getByTestId('economic-comparison').textContent(),/308,75/);assert.match(await page.getByTestId('economic-comparison').textContent(),/40,86/);
  const economicDownload=page.waitForEvent('download');await page.getByTitle('Exporter tous les collaborateurs du scénario courant en CSV de consultation',{exact:true}).click();
  const economicCSV=await economicDownload;await economicCSV.saveAs(path.join(output,'direction-scenario.csv'));
  const economicText=fs.readFileSync(path.join(output,'direction-scenario.csv'),'utf8');assert.match(economicText,/Alpha;8;6;7;8;8;0;0;37/);assert.match(economicText,/Bravo;9;9;10;9;9;0;0;46/);
  await page.screenshot({path:path.join(output,'direction-economique.png'),fullPage:true});
  await page.getByTestId('economic-details').getByRole('button',{name:/Bravo/}).click();assert.match(await card('Bravo').textContent(),/SIM10h00/);
  await page.getByRole('button',{name:'Quitter Direction',exact:true}).click();await assertNoFinance();assert.match(await card('Bravo').textContent(),/SIM10h00/);
 });
 await check('Reset général en un clic : annule aussi les SIM hors du filtre sans effacer les imports',async()=>{
  await page.getByLabel('Rechercher un salarié',{exact:true}).fill('Alpha');await page.getByRole('button',{name:'Reset simulations',exact:true}).click();
  assert.equal(await card('Alpha').locator('[data-status="SIMULATED"]').count(),0);assert.match(await card('Alpha').textContent(),/40h00/);
  await page.getByLabel('Rechercher un salarié',{exact:true}).fill('Bravo');assert.equal(await card('Bravo').locator('[data-status="SIMULATED"]').count(),0);assert.match(await card('Bravo').textContent(),/45h00/);
  assert.equal(await page.getByRole('button',{name:'Reset simulations',exact:true}).isDisabled(),true);assert.match(await page.getByTestId('simulation-count').textContent(),/0 journée/);
  await page.getByLabel('Rechercher un salarié',{exact:true}).fill('');
 });
 await check('actualisation invalide : conserve SIM, valeurs source, régime et horodatage',async()=>{
  await edit('Alpha',1,'6');const previousTime=await page.getByTestId('last-update').locator('time').getAttribute('datetime');
  await openImport(source(row('A','Alpha',['invalide'])));assert.equal(await page.getByRole('button',{name:'Valider',exact:true}).isDisabled(),true);
  await page.getByRole('button',{name:'Annuler',exact:true}).click();assert.match(await card('Alpha').textContent(),/SIM6h00/);
  assert.equal(await page.getByTestId('last-update').locator('time').getAttribute('datetime'),previousTime);assert.match(await card('Alpha').textContent(),/Calcul 7 jours/);
 });
 await check('actualisation valide : remplace, efface les SIM, conserve le régime et recalcule',async()=>{
  const previousTime=await page.getByTestId('last-update').locator('time').getAttribute('datetime');
  await openImport(source(row('A','Alpha',[9,8,8,8,8,0,0,9,9,9,9,9]),row('B','Bravo',[8,8,8,8,8])));
  await page.getByRole('button',{name:'Valider',exact:true}).click();await page.getByRole('dialog').waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-status="SIMULATED"]').count(),0);assert.match(await card('Alpha').textContent(),/41h00/);assert.match(await card('Alpha').textContent(),/Calcul 7 jours/);
  assert.match(await card('Alpha').locator('button[data-day-index="0"]').textContent(),/RÉAL.9h00/);assert.equal(await card('Alpha').locator('button[data-day-index="0"]').isDisabled(),true);
  assert.notEqual(await page.getByTestId('last-update').locator('time').getAttribute('datetime'),previousTime);
  assert.match(await page.getByRole('status').textContent(),/simulations précédentes ont été effacées/);await assertNoFinance();
 });
 await check('Direction 7J S2 et 14J : tableaux économiques et alertes cohérents avec le même régime',async()=>{
  await enterDirection();await page.getByRole('button',{name:'Semaine 2',exact:true}).click();
  assert.match(await card('Alpha').textContent(),/45h00/);await page.getByRole('tab',{name:'Pilotage économique',exact:true}).click();
  assert.match(await page.getByTestId('economic-comparison').textContent(),/236,10/);
  await page.getByRole('button',{name:'14 JOURS',exact:true}).click();
  assert.match(await page.getByTestId('economic-comparison').textContent(),/126h00/);assert.match(await page.getByTestId('economic-comparison').textContent(),/363,24/);
  await page.getByRole('tab',{name:'Régulation',exact:true}).click();assert.match(await card('Alpha').textContent(),/HS 50 % : 0h00/);
 });
 await check('Reset depuis l’onglet économique : consolidation recalculée immédiatement',async()=>{
  await page.getByRole('slider').fill('0');await edit('Alpha',5,'2');await page.getByRole('tab',{name:'Pilotage économique',exact:true}).click();
  assert.match(await page.getByTestId('economic-comparison').textContent(),/417,72/);
  await page.getByRole('button',{name:'Reset simulations',exact:true}).click();
  assert.match(await page.getByTestId('economic-comparison').textContent(),/363,24/);assert.doesNotMatch(await page.getByTestId('economic-comparison').textContent(),/417,72/);
  assert.match(await page.getByTestId('simulation-count').textContent(),/0 journée/);await page.getByRole('tab',{name:'Régulation',exact:true}).click();
 });
 await check('aucun stockage persistant, session et simulations absentes après rechargement',async()=>{
  await page.getByRole('slider').fill('0');await edit('Alpha',5,'2');
  const storage=await page.evaluate(async()=>({local:localStorage.length,session:sessionStorage.length,databases:(await indexedDB.databases()).length,caches:(await caches.keys()).length,workers:(await navigator.serviceWorker.getRegistrations()).length}));
  assert.deepEqual(storage,{local:0,session:0,databases:0,caches:0,workers:0});assert.deepEqual(await context.cookies(),[]);
  await page.reload({waitUntil:'networkidle'});await assertNoFinance();assert.equal(await page.getByRole('heading',{name:'Alpha',exact:true}).count(),0);
  assert.equal(await page.locator('[data-status="SIMULATED"]').count(),0);assert.match(await page.getByTestId('last-update').textContent(),/aucun import ERP/);
  await page.screenshot({path:path.join(output,'regulation.png'),fullPage:true});
 });
 await check('Direction mobile : même application, tableau économique défilant et retour Régulation',async()=>{
  await page.setViewportSize({width:390,height:844});await enterDirection();await page.getByRole('tab',{name:'Pilotage économique',exact:true}).click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
  assert.ok(await page.getByTestId('economic-details').evaluate(el=>el.scrollWidth>el.parentElement.clientWidth));
  await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(output,'direction-mobile.png'),fullPage:true});
  await page.getByRole('button',{name:'Quitter Direction',exact:true}).click();await assertNoFinance();
  assert.deepEqual(result.externalRequests,[]);assert.deepEqual(result.pageErrors,[]);
 });
 await check('PC clavier : ouvrir, saisir et appliquer avec Entrée, annuler avec Échap, puis accéder à Direction',async()=>{
  await page.setViewportSize({width:1440,height:1100});await page.reload({waitUntil:'networkidle'});
  await page.getByRole('button',{name:'7 JOURS',exact:true}).click();await page.getByRole('button',{name:'Semaine 2',exact:true}).click();
  const cell=card('Dupont Marie').locator('button[data-day-index="8"]');await cell.focus();await page.keyboard.press('Enter');
  assert.equal(await page.getByLabel('Durée simulée',{exact:true}).evaluate(el=>el===document.activeElement),true);
  await page.keyboard.press('ControlOrMeta+A');await page.keyboard.type('6');await page.keyboard.press('Enter');
  await page.getByRole('dialog').waitFor({state:'hidden'});assert.match(await cell.textContent(),/SIM6h00/);assert.equal(await cell.evaluate(el=>el===document.activeElement),true);
  const other=card('Dupont Marie').locator('button[data-day-index="9"]');await other.focus();await page.keyboard.press('Enter');await page.keyboard.press('Escape');
  assert.equal(await other.getAttribute('data-status'),'PLANNED');assert.equal(await other.evaluate(el=>el===document.activeElement),true);
  await page.getByRole('button',{name:'Direction',exact:true}).focus();await page.keyboard.press('Enter');await page.keyboard.type('CAPSO-DEMO');await page.keyboard.press('Enter');
  await page.getByRole('dialog').waitFor({state:'hidden'});assert.match(await cell.textContent(),/SIM6h00/);
  await page.getByRole('tab',{name:'Pilotage économique',exact:true}).focus();await page.keyboard.press('Enter');assert.equal(await page.getByTestId('economic-view').count(),1);
  await page.getByRole('button',{name:'Quitter Direction',exact:true}).focus();await page.keyboard.press('Enter');await assertNoFinance();
  assert.deepEqual(result.externalRequests,[]);assert.deepEqual(result.pageErrors,[]);
 });
 await check('barème Direction : validation de la saisie et coûts cohérents sur deux salariés',async()=>{
  await importText(source(
   row('A','Fraction',[10,10,10,10,3,0,0,10,10,10,10,'03:15']),
   row('B','Quatorzaine',[10,10,10,7,0,0,0,10,10,10,7])
  ));
  await assertNoFinance();
  await enterDirection();
  await page.getByRole('tab',{name:'Pilotage économique',exact:true}).click();
  const comparison=page.getByTestId('economic-comparison');
  const cost=comparison.getByRole('row',{name:/Coût chargé estimé des HS/});
  const premium=comparison.getByRole('row',{name:/Dont majorations chargées/});
  const form=page.getByRole('form',{name:'Paramètres économiques'});
  const applied=page.getByTestId('applied-economic-settings');
  const apply=form.getByRole('button',{name:'Appliquer les paramètres'});
  assert.match(await cost.textContent(),/460,86/);
  assert.match(await applied.textContent(),/12,79.*1,42.*non renseignée/);
  await form.getByLabel('Taux horaire brut (€)',{exact:true}).fill('0');
  assert.equal(await apply.isDisabled(),true);
  assert.match(await form.getByRole('alert').textContent(),/strictement positifs/);
  await form.getByLabel('Taux horaire brut (€)',{exact:true}).fill('16');
  await form.getByLabel('Coefficient de charges patronales',{exact:true}).fill('1,25');
  await form.getByLabel('Date d’effet',{exact:true}).fill('2026-12-01');
  assert.match(await cost.textContent(),/460,86/);
  await apply.click();
  assert.equal(await applied.locator('time').getAttribute('datetime'),'2026-12-01');
  assert.match(await applied.textContent(),/16.*1,25.*01\/12\/2026/);
  assert.match(await cost.textContent(),/507,50.*507,50/);
  assert.match(await premium.textContent(),/102,50.*102,50/);
  const table=page.getByTestId('economic-details');
  assert.match(await table.getByRole('row',{name:/Fraction/}).textContent(),/16h00.*0h15.*407,50/);
  assert.match(await table.getByRole('row',{name:/Quatorzaine/}).textContent(),/4h00.*100,00/);
  await table.getByRole('button',{name:/Fraction/}).click();
  assert.match(await card('Fraction').textContent(),/407,50.*82,50/);
  await card('Fraction').locator('button[data-day-index="5"]').click();
  await page.getByLabel('Durée simulée',{exact:true}).fill('00:15');
  const dialog=page.getByRole('dialog');
  assert.match(await dialog.getByRole('row',{name:/Coût chargé estimé des HS/}).textContent(),/407,50.*415,00.*7,50/);
  assert.match(await dialog.getByRole('row',{name:/Dont majorations chargées/}).textContent(),/82,50.*85,00.*2,50/);
  await dialog.getByRole('button',{name:'Appliquer la simulation'}).click();
  assert.match(await globalText(),/515,00/);
  await page.getByRole('tab',{name:'Pilotage économique',exact:true}).click();
  assert.match(await cost.textContent(),/507,50.*515,00/);
  await page.getByRole('button',{name:'Reset simulations',exact:true}).click();
  assert.match(await cost.textContent(),/507,50.*507,50/);
  assert.equal(await applied.locator('time').getAttribute('datetime'),'2026-12-01');
 });
 await check('barème de session préservé à l’actualisation, masqué en Régulation et réinitialisé au rechargement',async()=>{
  const economicTab=page.getByRole('tab',{name:'Pilotage économique',exact:true});
  await page.getByRole('tab',{name:'Régulation',exact:true}).click();
  await importText(source(row('Q','Nouvel import',[10,10,10,7,0,0,0,10,10,10,7])));
  await economicTab.click();
  const applied=page.getByTestId('applied-economic-settings');
  assert.equal(await applied.locator('time').getAttribute('datetime'),'2026-12-01');
  assert.match(await page.getByTestId('economic-comparison').textContent(),/100,00/);
  await page.getByRole('button',{name:'Quitter Direction',exact:true}).click();
  await assertNoFinance();
  await enterDirection();await economicTab.click();
  assert.equal(await applied.locator('time').getAttribute('datetime'),'2026-12-01');
  await page.reload({waitUntil:'networkidle'});await assertNoFinance();
  await enterDirection();await economicTab.click();
  assert.match(await applied.textContent(),/12,79.*1,42.*non renseignée/);
  assert.deepEqual(result.externalRequests,[]);assert.deepEqual(result.pageErrors,[]);
 });
 await check('écart monétaire arrondi après calcul à pleine précision',async()=>{
  await page.getByRole('tab',{name:'Régulation',exact:true}).click();
  await importText('Matricule;Nom;LUN;MAR;MER;JEU;VEN;SAM;DIM\nR;Arrondi;10;10;10;10;3;0;0',7);
  await card('Arrondi').locator('button[data-day-index="5"]').click();
  await page.getByLabel('Durée simulée',{exact:true}).fill('2');
  const cost=page.getByRole('dialog').getByRole('row',{name:/Coût chargé estimé des HS/});
  assert.match(await cost.textContent(),/181,62.*236,10.*54,49/);
  await page.keyboard.press('Escape');
  assert.deepEqual(result.externalRequests,[]);assert.deepEqual(result.pageErrors,[]);
 });
 result.status='passed';console.log(result.checks.length+' contrôles navigateur réussis.');
})().catch(error=>{result.status='failed';result.failure=String(error);console.error(error);process.exitCode=1;}).finally(async()=>{
 fs.writeFileSync(path.join(output,'browser.json'),JSON.stringify(result,null,2));
 if(browser)await browser.close();server.close();
});
