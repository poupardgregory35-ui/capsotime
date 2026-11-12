const test = require('node:test');
const assert = require('node:assert/strict');
const baseline = require('./fixtures/baseline-core.cjs');
let core;
if (process.env.CAPSOTIME_BASELINE === '1') {
  core = {...baseline};
  core.parseImport = text => ({agents:core.parseCSV(text),errors:[],pending:[],canImport:core.parseCSV(text).length>0});
} else core = require('../lib/core.js');
const options = {periodDays:14,confirmPeriod:true};
const parse = (text, opts={}) => core.parseImport(text,{...options,...opts});
const agent = r => r.agents[0];
const plain = x => JSON.parse(JSON.stringify(x));
const week = (a,b=0) => [a,0,0,0,0,0,0,b,0,0,0,0,0,0];
const labels7=['LUN','MAR','MER','JEU','VEN','SAM','DIM'];
const labels14=['L1','M1','M1','J1','V1','S1','D1','L2','M2','M2','J2','V2','S2','D2'];
// Chaque zéro est explicitement présent dans les fixtures, pas déduit par le parseur.
function horizontal(values=[],days=14,name='Alice',id='A1'){
 return ['Matricule;Nom;'+(days===7?labels7:labels14).join(';'),[id,name,...Array.from({length:days},(_,i)=>values[i]??0)].join(';')].join('\n');
}
function dated(entries=[],start='2026-03-02',days=14,id='A1',name='Alice'){
 const inputs=new Map(entries);const out=['Matricule;Nom;Date;Durée'];
 for(let i=0;i<days;i++){
  const date=new Date(Date.parse(start+'T00:00:00Z')+i*86400000).toISOString().slice(0,10);
  const text=date.slice(8,10)+'/'+date.slice(5,7)+'/'+date.slice(0,4);
  out.push([id,name,text,inputs.has(text)?inputs.get(text):'00:00'].join(';'));inputs.delete(text);
 }
 for(const [date,duration] of inputs)out.push([id,name,date,duration].join(';'));
 return out.join('\n');
}

test('décimale française conservée dans une seule cellule',()=>{
 const r=parse(horizontal(['7,5']));assert.equal(r.canImport,true);assert.deepEqual(plain(agent(r).schedule.slice(0,3)),[7.5,0,0]);
});
test('cellule vide conserve son jour et bloque toujours le calcul',()=>{
 const text=horizontal([8,'',7]);const r=parse(text,{confirmMissing:true});assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='MISSING'));assert.equal(agent(r).schedule[1],null);assert.equal(agent(r).schedule[2],7);
});
test('en-tête horizontal ignoré',()=>{const r=parse(horizontal([8]));assert.equal(r.agents.length,1);assert.equal(agent(r).name,'Alice');});
test('durées HH:MM prises en charge aussi en horizontal',()=>{assert.equal(agent(parse(horizontal(['08:30']))).schedule[0],8.5);});
for(const value of ['abc','-1','Infinity','NaN','08:60','8:99','8h30','8abc','1e999','0x10']){
 test('durée invalide bloquée : '+value,()=>{const r=parse(horizontal([value]));assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='DURATION'));});
}
test('liste datée : mercredi reste mercredi',()=>{const r=parse(dated([['04/03/2026','08:30']]));assert.equal(r.canImport,true);assert.equal(r.periodStart,'2026-03-02');assert.deepEqual(plain(agent(r).schedule.slice(0,4)),[0,0,8.5,0]);});
test('confirmation explicite de la période datée',()=>{const r=parse(dated(),{confirmPeriod:false});assert.equal(r.canImport,false);assert.ok(r.pending.includes('period'));});
test('date inexistante bloquée',()=>{const r=parse(dated([['31/02/2026','08:00']]));assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='DATE'));});
test('changement heure été ne fusionne pas les jours',()=>{const r=parse(dated([['28/03/2026','08:00'],['29/03/2026','08:00'],['30/03/2026','08:00']],'2026-03-23'));assert.equal(r.canImport,true);assert.deepEqual(plain(agent(r).schedule.slice(5,9)),[8,8,8,0]);});
test('changement heure hiver ne décale pas les jours',()=>{const r=parse(dated([['24/10/2026','08:00'],['25/10/2026','08:00'],['26/10/2026','08:00']],'2026-10-19'));assert.deepEqual(plain(agent(r).schedule.slice(5,9)),[8,8,8,0]);});
test('période 7 jours refuse une huitième journée sans troncature',()=>{const r=parse(dated([['09/03/2026','08:00']],'2026-03-02',7),{periodDays:7});assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='PERIOD'));});
test('période 14 jours conserve les deux semaines',()=>{const r=parse(dated([['02/03/2026','08:00'],['15/03/2026','07:00']]));assert.equal(r.canImport,true);assert.equal(agent(r).schedule[13],7);});
test('jour hors période signalé, import atomique',()=>{const r=parse(dated([['16/03/2026','09:00']]));assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='PERIOD'));});
test('homonymes horizontaux sans matricule bloqués',()=>{const r=parse('Alice;8;0;0;0;0;0;0\nAlice;7;0;0;0;0;0;0');assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='IDENTITY'));});
test('noms seuls refusés même avec une attestation dans les options',()=>{const r=parse('Alice;8;0;0;0;0;0;0',{periodDays:7,confirmUniqueNames:true});assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='IDENTITY'));});
test('homonymes avec matricules distincts séparés',()=>{const text=horizontal([8])+'\n'+horizontal([7],14,'Alice','A2').split('\n')[1];const r=parse(text);assert.equal(r.canImport,true);assert.equal(r.agents.length,2);assert.notEqual(r.agents[0].id,r.agents[1].id);});
test('ambiguïté de deux lignes même nom même date sans matricule bloquée',()=>{const r=parse('Alice 02/03/2026 08:00\nAlice 02/03/2026 07:00');assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='IDENTITY'));});
test('format vertical délimité et homonymes identifiés',()=>{const text=dated([['02/03/2026','08:30']])+'\n'+dated([['02/03/2026','07:00']],'2026-03-02',14,'A2').split('\n').slice(1).join('\n');const r=parse(text);assert.equal(r.canImport,true);assert.equal(r.agents.length,2);});
test('ligne malformée non ignorée dans une liste',()=>{const r=parse(dated()+'\nligne incomplète');assert.equal(r.canImport,false);assert.ok(r.errors.length>0);});
test('journée absente refusée sans zéro inventé',()=>{const r=parse('Matricule;Nom;Date;Durée\nA1;Alice;02/03/2026;08:00',{confirmMissing:true});assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='MISSING'));assert.equal(agent(r).schedule[1],null);});
test('formatage reporte correctement les minutes',()=>{assert.equal(core.fmtHours(7.999),'8h00');assert.equal(core.fmtHours(7.5),'7h30');assert.equal(core.fmtHours(0),'0h00');});
test('formatage invalide explicite',()=>{for(const x of [-0.5,Infinity,NaN,null,undefined])assert.equal(core.fmtHours(x),'—');});
test('quoting CSV et formules neutralisées',()=>{
 const csv=core.exportCSV([{name:'=1+1;"Alice"',schedule:week(7.5),tactical:week(7.5)}],'7J',core.DEFAULT_CONFIG);
 assert.ok(csv.includes('"\'=1+1;""Alice"""'));assert.ok(csv.includes(';7,5;'));assert.ok(csv.includes('Total'));
});
test('export consultation reconnu et refusé en réimport',()=>{
 const csv=core.exportCSV([{name:'Alice',schedule:week(7.5),tactical:week(7.5)}],'7J',core.DEFAULT_CONFIG);const r=parse(csv);assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='CONSULTATION'));
});
test('séparateur ambigu refusé plutôt que deviné',()=>{const r=parse('Alice,7,5,0,0,0,0,0,0');assert.equal(r.canImport,false);});
test('limite de texte contrôlée avant parsing',()=>{const r=parse('x'.repeat(2_000_001));assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='LIMIT'));});

// Caractérisation du code audité. Ces attentes ne valident pas le droit applicable.
for(const [hours,h25,h50] of [[0,0,0],[35,0,0],[39,4,0],[43,8,0],[44,8,1]]){
 test(`caractérisation conventionnelle existante 7J : ${hours}h`,()=>{
  const r=core.analyze(week(hours),'7J',core.DEFAULT_CONFIG);assert.equal(r.h25,h25);assert.equal(r.h50,h50);assert.ok(Math.abs(r.cost-(h25*1.25+h50*1.5)*12.79*1.42)<1e-9);
 });
}
for(const [a,b,h25,h50] of [[39,39,0,0],[43,42,7,0],[43,43,7,1],[48,30,0,0],[49,29,8,6]]){
 test(`caractérisation conventionnelle existante 14J : ${a}/${b}`,()=>{
  const r=core.analyze(week(a,b),'14J',core.DEFAULT_CONFIG);assert.equal(r.h25,h25);assert.equal(r.h50,h50);assert.ok(Math.abs(r.cost-(h25*1.25+h50*1.5)*12.79*1.42)<1e-9);
 });
}
test('caractérisation des frontières de couleur existantes',()=>{
 assert.deepEqual([39,43,43.01].map(h=>core.analyze(week(h),'7J',core.DEFAULT_CONFIG).status),['ORANGE','ORANGE','RED']);
 assert.deepEqual([78,85,85.01].map(h=>core.analyze(week(h/2,h/2),'14J',core.DEFAULT_CONFIG).status),['ORANGE','ORANGE','RED']);
});
test('moteur et paramètres identiques au commit audité',()=>{
 assert.deepEqual(plain(core.DEFAULT_CONFIG),plain(baseline.DEFAULT_CONFIG));
 for(const name of ['calcWeekCost','analyze']) assert.equal(core[name].toString().replace(/\s/g,''),baseline[name].toString().replace(/\s/g,''));
 let seed=1752;
 for(let i=0;i<500;i++){
  const hours=Array.from({length:14},()=>{seed=(seed*1664525+1013904223)>>>0;return (seed%900)/60;});
  for(const mode of ['7J','14J'])assert.deepEqual(plain(core.analyze(hours,mode,core.DEFAULT_CONFIG)),plain(baseline.analyze(hours,mode,baseline.DEFAULT_CONFIG)));
 }
});
test('CSV quoted conserve les séparateurs dans un nom',()=>{
 const r=parse('Matricule;Nom;LUN;MAR;MER;JEU;VEN;SAM;DIM\nA1;"Alice; \"\"Test\"\"";7,5;0;0;0;0;0;0',{periodDays:7});
 assert.equal(r.canImport,true);assert.equal(agent(r).name,'Alice; "Test"');assert.equal(agent(r).schedule[0],7.5);
});
test('guillemets CSV malformés ne sont pas ignorés',()=>{const r=parse('"Alice;8;0;0;0;0;0;0');assert.equal(r.canImport,false);assert.ok(r.errors.length);});
test('matricule répété avec deux noms refusé',()=>{const r=parse('Matricule;Nom;Date;Durée\nA1;Alice;02/03/2026;08:00\nA1;Bob;03/03/2026;08:00');assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='IDENTITY'));});
test('année bissextile vérifiée',()=>{assert.equal(core.calendarDate('29/02/2025'),null);assert.notEqual(core.calendarDate('29/02/2024'),null);});
test('radar importé reste distinct du scénario',()=>{
 const item={schedule:week(8),tactical:week(8)};item.schedule[1]=8;item.schedule[2]=8;item.tactical=[...item.schedule];item.tactical[1]=9;
 assert.equal(item.schedule.slice(0,3).reduce((a,b)=>a+b),24);
 assert.equal(core.scenarioSchedule(item,0).slice(0,3).reduce((a,b)=>a+b),25);
 assert.deepEqual(item.schedule.slice(0,3),[8,8,8]);
});
test('simulations conservées sur tous les curseurs, dans les deux vues',()=>{
 const item={schedule:week(8),tactical:week(8)};item.tactical[5]=5;const before=plain(item);
 for(const pivot of [...Array(14).keys(),...[...Array(14).keys()].reverse()]){
  const scenario=core.scenarioSchedule(item,pivot);
  assert.equal(scenario[5],5);
  for(const mode of ['7J','14J'])assert.equal(core.analyze(scenario,mode,core.DEFAULT_CONFIG).total,13);
 }
 assert.deepEqual(item,before);
});
test('statuts réalisé, prévu et SIM distincts, SIM prioritaire au curseur',()=>{
 const initial={schedule:week(8),tactical:week(8)};
 const simulated=core.setSimulatedHours(initial,5,5);
 assert.equal(core.dayState(simulated,0,4).status,'REALIZED');
 assert.equal(core.dayState(simulated,6,4).status,'PLANNED');
 for(let pivot=0;pivot<14;pivot++){
  assert.deepEqual(core.dayState(simulated,5,pivot),{value:5,status:'SIMULATED'});
 }
 assert.deepEqual(initial,{schedule:week(8),tactical:week(8)});
});
test('zéro simulé et valeur simulée égale à l’import restent SIM',()=>{
 const initial={schedule:week(8),tactical:week(8)};
 const simulated=core.setSimulatedHours(core.setSimulatedHours(initial,1,0),0,8);
 for(let pivot=0;pivot<14;pivot++){
  assert.deepEqual(core.dayState(simulated,1,pivot),{value:0,status:'SIMULATED'});
  assert.deepEqual(core.dayState(simulated,0,pivot),{value:8,status:'SIMULATED'});
 }
 assert.equal(initial.simulatedDays,undefined);
});
test('projection financière correspond au scénario affiché pour chaque curseur',()=>{
 const values=[9,9,9,8,8,0,0,9,9,8,8,8,0,0];
 const item=core.setSimulatedHours({name:'Scenario',schedule:values,tactical:[...values]},5,5);
 const before=plain(item);
 for(let pivot=0;pivot<14;pivot++){
  const displayed=core.scenarioSchedule(item,pivot);
  assert.deepEqual(displayed,[9,9,9,8,8,5,0,9,9,8,8,8,0,0]);
  const fortnight=core.analyze(displayed,'14J',core.DEFAULT_CONFIG);
  assert.deepEqual({total:fortnight.total,h25:fortnight.h25,h50:fortnight.h50,status:fortnight.status},{total:90,h25:7,h50:5,status:'RED'});
  assert.ok(Math.abs(fortnight.cost-295.12925)<1e-8);
  const weekly=core.analyze(displayed,'7J',core.DEFAULT_CONFIG);
  assert.equal(weekly.total,48);assert.ok(Math.abs(weekly.cost-317.8315)<1e-8);
 }
 assert.deepEqual(item,before);
});
test('export par défaut et affichage utilisent la même simulation',()=>{
 const item=core.setSimulatedHours({name:'Scenario',schedule:week(8),tactical:week(8)},5,5);
 const csv=core.exportCSV([item],'7J');assert.ok(csv.includes('Scenario;8;0;0;0;0;5;0;13'));
});
test('simulation en seconde semaine conservée après consultation de la première',()=>{
 const item=core.setSimulatedHours({schedule:week(8),tactical:week(8)},12,5);
 assert.equal(core.analyze(core.scenarioSchedule(item,6),'7J',core.DEFAULT_CONFIG).total,8);
 assert.equal(core.analyze(core.scenarioSchedule(item,13),'14J',core.DEFAULT_CONFIG).total,13);
 assert.equal(core.dayState(item,12,13).status,'SIMULATED');
});
test('en-têtes répétés reconnus sans faux collaborateur',()=>{
 const text=horizontal([8]);const r=parse(text+'\n'+text.split('\n')[0]);assert.equal(r.canImport,true);assert.equal(r.agents.length,1);assert.ok(r.warnings.some(w=>w.includes('en-tête répété')));
});
test('même matricule : pointages additionnés sans dépasser la borne technique',()=>{
 const r=parse(dated([['02/03/2026','08:00']])+'\nA1;Alice;02/03/2026;07:00');assert.equal(r.canImport,true);assert.equal(agent(r).schedule[0],15);
});
test('dernière cellule tabulée vide préservée puis refusée',()=>{
 const text=horizontal([8,8,8,8,8,0,''],7).replace(/;/g,'\t');
 const r=parse(text,{periodDays:7});assert.equal(r.canImport,false);assert.ok(r.errors.some(e=>e.code==='MISSING'));assert.equal(agent(r).schedule[6],null);
});
