/* Vérification du fichier livré, sans charger les autres ressources du dépôt. */
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const assert=require('node:assert/strict');
const output=process.env.CAPSOTIME_TEST_OUTPUT || path.resolve(__dirname,'../work/standalone-results');
fs.mkdirSync(output,{recursive:true});
const filename=path.resolve(__dirname,'../prototype/CapsoTime_Prototype.html');
const result={checks:[],pageErrors:[],externalRequests:[],runtime:{chromiumSandbox:true},directFileOpening:'Non vérifiée : la politique du navigateur de mission bloque file://. Vérification du monofichier en HTTP local, sans ressource auxiliaire.'};
const server=http.createServer((req,res)=>{
 if(req.url!=='/'){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(filename));
});
let browser;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=`http://127.0.0.1:${server.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CAPSOTIME_CHROMIUM || '/usr/bin/chromium',headless:true,chromiumSandbox:true});
 const page=await browser.newPage({viewport:{width:1440,height:1050},locale:'fr-FR',timezoneId:'Europe/Paris'});
 await page.route('**/*',route=>{
  const requested=route.request().url();
  if(requested===url || requested.startsWith('data:') || requested.startsWith('blob:'))return route.continue();
  result.externalRequests.push(requested);return route.abort();
 });
 page.on('pageerror',e=>result.pageErrors.push(String(e)));
 const check=async(name,fn)=>{await fn();result.checks.push({name,status:'passed'});console.log('OK',name);};
 const card=()=>page.getByTestId('agent-card').filter({has:page.getByRole('heading',{name:'Portable',exact:true})});
 await page.goto(url,{waitUntil:'networkidle'});
 await check('monofichier : Régulation sans finance ni onglet économique',async()=>{
  assert.equal(await page.getByTestId('agent-card').count(),5);assert.doesNotMatch(await page.locator('body').innerText(),/€/);
  assert.equal(await page.getByRole('tab',{name:'Pilotage économique',exact:true}).count(),0);
 });
 await check('collage CSV strict dans le fichier autonome',async()=>{
  await page.getByRole('button',{name:'Actualiser les données',exact:true}).click();
  await page.getByLabel('Données à importer').fill('Matricule;Nom;L1;M1;M1;J1;V1;S1;D1;L2;M2;M2;J2;V2;S2;D2\nA;Portable;8;8;8;8;8;0;0;0;0;0;0;0;0;0');
  await page.getByRole('button',{name:'Valider',exact:true}).click();await page.getByRole('dialog').waitFor({state:'hidden'});
  await page.getByRole('button',{name:'7 JOURS',exact:true}).click();assert.match(await card().textContent(),/40h00/);
 });
 await check('8h → 6h et aperçu horaire sans montant financier',async()=>{
  await card().locator('button[data-day-index="1"]').click();await page.getByLabel('Durée simulée',{exact:true}).fill('6');
  assert.match(await page.getByRole('dialog').textContent(),/38h00/);assert.doesNotMatch(await page.getByRole('dialog').textContent(),/€/);
  await page.getByRole('button',{name:'Appliquer la simulation',exact:true}).click();assert.match(await card().textContent(),/SIM6h00/);
 });
 await check('accès démo et onglet Direction sans perte de simulation',async()=>{
  await page.getByRole('button',{name:'Direction',exact:true}).click();await page.getByLabel('Code d’accès démo',{exact:true}).fill('CAPSO-DEMO');
  await page.getByRole('button',{name:'Entrer en Direction',exact:true}).click();await page.getByRole('dialog').waitFor({state:'hidden'});
  assert.match(await card().textContent(),/SIM6h00/);await page.getByRole('tab',{name:'Pilotage économique',exact:true}).click();
  assert.match(await page.getByTestId('economic-comparison').textContent(),/113,51/);assert.match(await page.getByTestId('economic-comparison').textContent(),/68,11/);
 });
 await check('Reset économique, retour Régulation et annulation de toutes les SIM',async()=>{
  await page.getByRole('button',{name:'Reset simulations',exact:true}).click();
  assert.doesNotMatch(await page.getByTestId('economic-comparison').textContent(),/68,11/);assert.match(await page.getByTestId('economic-comparison').textContent(),/113,51/);
  await page.getByRole('button',{name:'Quitter Direction',exact:true}).click();assert.doesNotMatch(await page.locator('body').innerText(),/€/);assert.equal(await page.locator('[data-status="SIMULATED"]').count(),0);
 });
 await check('rechargement : aucun scénario ni session restaurés',async()=>{
  await card().locator('button[data-day-index="1"]').click();await page.getByLabel('Durée simulée',{exact:true}).fill('6');await page.getByRole('button',{name:'Appliquer la simulation',exact:true}).click();
  await page.reload({waitUntil:'networkidle'});assert.equal(await page.locator('[data-status="SIMULATED"]').count(),0);
  assert.equal(await page.getByRole('button',{name:'Direction',exact:true}).count(),1);assert.equal(await card().count(),0);assert.doesNotMatch(await page.locator('body').innerText(),/€/);
 });
 await check('autonomie : aucune ressource réseau supplémentaire ou erreur JavaScript',async()=>{
  assert.deepEqual(result.externalRequests,[]);assert.deepEqual(result.pageErrors,[]);
  assert.deepEqual(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length})),{local:0,session:0});
 });
 result.status='passed';console.log(result.checks.length+' contrôles du prototype autonome réussis.');
})().catch(e=>{result.status='failed';result.failure=String(e);console.error(e);process.exitCode=1;}).finally(async()=>{
 fs.writeFileSync(path.join(output,'standalone.json'),JSON.stringify(result,null,2)+'\n');
 if(browser)await browser.close();server.close();
});
