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

// Règles de simulation validées pour le profil de la mission 6.
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);
function assertOvertime(result, h25, h50) {
 assert.equal(result.h25,h25);
 assert.equal(result.h50,h50);
 close(result.cost,(h25*1.25+h50*1.5)*12.79*1.42);
 close(result.premiumCost,(h25*.25+h50*.5)*12.79*1.42);
}
for(const [hours,h25,h50] of [[0,0,0],[35,0,0],[35.25,.25,0],[39,4,0],[43,8,0],[43.25,8,.25],[44,8,1],[48,8,5],[49,8,6]]){
 test(`règle métier 7J : ${hours} h`,()=>{
  assertOvertime(core.analyze(week(hours),'7J'),h25,h50);
 });
}
for(const [a,b,h25,h50] of [[35,35,0,0],[35,35.25,.25,0],[37,37,4,0],[39,39,8,0],[43,42,15,0],[43,43,16,0],[43,43.25,16,.25],[45,45,16,4],[48,48,16,10],[48,30,8,0],[49,29,8,6],[38,48.25,11,5.25]]){
 test(`règle métier 14J : ${a} h / ${b} h`,()=>{
  assertOvertime(core.analyze(week(a,b),'14J'),h25,h50);
 });
}
test('frontières des couleurs et seuils 14J actualisés',()=>{
 assert.deepEqual([39,43,43.01].map(h=>core.analyze(week(h),'7J',core.DEFAULT_CONFIG).status),['ORANGE','ORANGE','RED']);
 assert.deepEqual([69.99,70,86,86.01].map(h=>core.analyze(week(h/2,h/2),'14J',core.DEFAULT_CONFIG).status),['GREEN','ORANGE','ORANGE','RED']);
});
test('1 000 comparaisons déterministes : semaine et repli historiques, barème 14J corrigé',()=>{
 assert.equal(core.DEFAULT_CONFIG.RATE,baseline.DEFAULT_CONFIG.RATE);
 assert.equal(core.DEFAULT_CONFIG.CHARGES,baseline.DEFAULT_CONFIG.CHARGES);
 const compare = (actual, expected, keys) => keys.forEach(key => close(actual[key],expected[key]));
 let seed=1752;
 for(let i=0;i<500;i++){
  const minutes=Array.from({length:14},()=>{seed=(seed*1664525+1013904223)>>>0;return seed%900;});
  const hours=minutes.map(n=>n/60);
  const weekly=core.analyze(hours,'7J');
  const oldWeekly=baseline.analyze(hours,'7J',baseline.DEFAULT_CONFIG);
  compare(weekly,oldWeekly,['total','h25','h50','cost']);
  assert.equal(weekly.status,oldWeekly.status);
  const fortnight=core.analyze(hours,'14J');
  const oldFortnight=baseline.analyze(hours,'14J',baseline.DEFAULT_CONFIG);
  const first=minutes.slice(0,7).reduce((a,b)=>a+b,0);
  const second=minutes.slice(7,14).reduce((a,b)=>a+b,0);
  close(fortnight.total,oldFortnight.total);
  if(first>48*60 || second>48*60) compare(fortnight,oldFortnight,['h25','h50','cost']);
  else {
   const h25=Math.max(0,Math.min(first+second-70*60,16*60))/60;
   const h50=Math.max(0,first+second-86*60)/60;
   close(fortnight.h25,h25);
   close(fortnight.h50,h50);
   close(fortnight.cost,(h25*1.25+h50*1.5)*12.79*1.42);
  }
 }
});
test('48 h composées de fractions restent au seuil strict',()=>{
 const schedule=[6.66,6.28,8.8,9.55,7.11,8.88,.72,30,0,0,0,0,0,0];
 assert.equal(core.sumHours(schedule.slice(0,7)),48);
 assertOvertime(core.analyze(schedule,'14J'),8,0);
 schedule[0]+=.01;
 const above=core.analyze(schedule,'14J');
 assert.equal(above.h25,8);
 close(above.h50,5.01);
});
test('paramètres économiques modifiables : virgule, date et coûts non arrondis',()=>{
 const update=core.parseEconomicParameters({rate:'16,00',charges:'1.25',effectiveDate:'2028-02-29'});
 assert.deepEqual(update,{RATE:16,CHARGES:1.25,EFFECTIVE_DATE:'2028-02-29'});
 const config={...core.DEFAULT_CONFIG,...update};
 for(const [durations,mode] of [[week(43.25),'7J'],[week(43,43.25),'14J'],[week(49,43.25),'14J']]){
  const current=core.analyze(durations,mode,config);
  const original=core.analyze(durations,mode);
  assert.deepEqual([current.h25,current.h50],[original.h25,original.h50]);
  close(current.cost,(current.h25*1.25+current.h50*1.5)*20);
  close(current.premiumCost,(current.h25*.25+current.h50*.5)*20);
 }
 const result=core.analyze(week(43.25),'7J',config);
 assert.equal(result.cost,207.5);
 assert.equal(result.premiumCost,42.5);
});
test('saisie économique invalide refusée sans valeur partielle',()=>{
 const defaults={rate:'12,79',charges:'1,42',effectiveDate:''};
 assert.deepEqual(core.parseEconomicParameters(defaults),{RATE:12.79,CHARGES:1.42,EFFECTIVE_DATE:''});
 for(const invalid of [{rate:''},{rate:'12€'},{rate:'0'},{charges:'-1'},{charges:'Infinity'},{rate:'1e300',charges:'1e300'},{effectiveDate:'2026-02-29'},{effectiveDate:'01/03/2026'}]){
  assert.equal(core.parseEconomicParameters({...defaults,...invalid}),null);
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
  assert.deepEqual({total:fortnight.total,h25:fortnight.h25,h50:fortnight.h50,status:fortnight.status},{total:90,h25:16,h50:4,status:'RED'});
  assert.ok(Math.abs(fortnight.cost-472.2068)<1e-8);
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
