const test=require('node:test');
const assert=require('node:assert/strict');
const core=require('../lib/core.js');
const p=require('../lib/pilotage.js');
const schedule=(a,b=0)=>{const days=n=>Array.from({length:7},(_,i)=>i<4?Math.min(10,Math.max(0,n-i*10)):i===4?Math.max(0,n-40):0);return [...days(a),...days(b)];};
const agent=(a,b=0)=>({id:'A',schedule:schedule(a,b),tactical:schedule(a,b)});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);
test('49/0 : 6 HS 50 et dépassement 48 restent deux alertes indépendantes',()=>{
 const r=p.inspect(schedule(49),'14J');assert.equal(r.has50,true);assert.equal(r.over48,true);assert.equal(r.h50,6);
 assert.equal(p.matches(r,'HS50'),true);assert.equal(p.matches(r,'OVER48'),true);assert.equal(r.priority,3);
});
test('44/40 donne 14 HS25 et aucune HS50 au régime 14J',()=>{
 const r=p.inspect(schedule(44,40),'14J');assert.equal(r.has50,false);assert.equal(r.h25,14);assert.equal(r.flexible,true);assert.equal(r.over48,false);
});
test('86 heures sans HS50, puis 86,25 heures avec HS50',()=>{
 assert.equal(p.inspect(schedule(43,43),'14J').has50,false);assert.equal(p.inspect(schedule(43,43.25),'14J').has50,true);
});
test('48 atteint ne déclenche pas le repli existant, 48 dépassé le déclenche',()=>{
 assert.equal(p.inspect(schedule(48,30),'14J').fallback,false);assert.equal(p.inspect(schedule(48.01,30),'14J').fallback,true);
 assert.equal(p.inspect(schedule(30,48.01),'14J').fallback,true);
 assert.equal(p.inspect([6.9,6.9,6.9,6.9,6.9,6.9,6.6,...schedule(30).slice(0,7)],'14J').fallback,false);
});
test('7J S2 : seules les durées de la seconde semaine sont calculées',()=>{
 const r=p.inspect(schedule(35,45),'7J',1);assert.equal(r.total,45);assert.equal(r.h25,8);assert.equal(r.h50,2);close(r.cost,236.1034);
 assert.equal(p.inspect(schedule(35,45),'7J',0).cost,0);
});
test('comparaison import/scénario précise au quart d’heure, sans modifier la source',()=>{
 const a=agent(41);const edited=core.setSimulatedHours(a,5,2.25);const r=p.compare(edited,'7J');
 assert.equal(r.before.total,41);assert.equal(r.after.total,43.25);assert.equal(r.delta.h50,.25);close(r.delta.cost,52.215175);
 assert.equal(a.schedule[5],0);assert.equal(edited.schedule[5],0);
});
test('simulation S2 : comparaison, total et export utilisent la même fenêtre',()=>{
 const a=core.setSimulatedHours(agent(35,41),12,2.25);const r=p.compare(a,'7J',1);
 const csv=core.exportCSV([{...a,name:'Test'}],'7J',core.DEFAULT_CONFIG,[p.windowSchedule(core.scenarioSchedule(a),'7J',1)]);
 assert.equal(r.after.total,43.25);assert.match(csv,/;2,25;0;43,25/);assert.equal(p.compare(a,'7J',0).delta.total,0);
});
test('SIM zéro et égale à l’import : statuts préservés à tous les repères',()=>{
 let a=core.setSimulatedHours(agent(41),5,0);a=core.setSimulatedHours(a,1,a.schedule[1]);const expected=p.compare(a,'14J');
 for(let pivot=0;pivot<14;pivot++){
  assert.equal(core.dayState(a,5,pivot).status,'SIMULATED');assert.equal(core.dayState(a,1,pivot).status,'SIMULATED');assert.deepEqual(p.compare(a,'14J'),expected);
 }
});
test('delta lors du repli 48/30 → 50/30 correspond au recalcul intégral',()=>{
 const r=p.compare(core.setSimulatedHours(agent(48,30),5,2),'14J');
 assert.equal(r.before.fallback,false);assert.equal(r.after.fallback,true);close(r.before.cost,181.618);close(r.after.cost,372.3169);
 close(r.delta.cost,190.6989);close(r.delta.premiumCost,63.5663);assert.equal(r.delta.h50,7);
});
test('coûts consolidés avant/après : calcul individuel puis somme sans arrondis intermédiaires',()=>{
 const rows=[core.setSimulatedHours(agent(41),5,2),core.setSimulatedHours(agent(43),5,2)];
 const sum=rows.map(a=>p.compare(a,'7J')).reduce((acc,r)=>acc+r.delta.cost,0);close(sum,99.8899);
});
test('priorisation : dépassement48, HS50, flexibilité25, sansHS',()=>{
 const cases=[35,39,44,49].map(h=>p.inspect(schedule(h),'7J'));
 assert.deepEqual(cases.map(r=>r.priority),[0,1,2,3]);
 assert.deepEqual(cases.map(r=>['NONE','HS25','HS50','OVER48'].filter(f=>p.matches(r,f))),[['NONE'],['HS25'],['HS50'],['HS50','OVER48']]);
});
test('façade de présentation fidèle à analyze sur chaque régime et semaine',()=>{
 for(const [a,b] of [[0,0],[39,39],[49,0],[48,30],[35,45],[43,42.5]])for(const mode of ['7J','14J'])for(const week of [0,1]){
  const r=p.inspect(schedule(a,b),mode,week);const original=core.analyze(p.windowSchedule(schedule(a,b),mode,week),mode,core.DEFAULT_CONFIG);
  for(const key of ['total','h25','h50','cost','premiumCost','status'])assert.equal(r[key],original[key]);
 }
});
test('Reset global : toutes les SIM, y compris zéro, identique et seconde semaine',()=>{
 let a=core.setSimulatedHours(agent(40,35),1,8);a=core.setSimulatedHours(a,12,0);
 const b=core.setSimulatedHours(agent(43,40),5,2.25);
 const before=structuredClone([a,b]);assert.equal(p.simulationCount([a,b]),3);
 const reset=p.resetSimulations([a,b]);assert.equal(p.simulationCount(reset),0);
 assert.deepEqual([a,b],before);
 reset.forEach((item,i)=>{assert.deepEqual(item.schedule,before[i].schedule);assert.deepEqual(item.tactical,before[i].schedule);assert.equal(item.id,before[i].id);});
});
test('Reset : les coûts et volumes reviennent à la référence sur 7J S1/S2 et 14J',()=>{
 const rows=[core.setSimulatedHours(agent(48,30),5,2),core.setSimulatedHours(agent(35,43),12,2.25)];
 const reset=p.resetSimulations(rows);
 for(const mode of ['7J','14J'])for(const week of [0,1])for(const item of reset){
  const result=p.compare(item,mode,week);assert.deepEqual(result.before,result.after);assert.deepEqual(result.delta,{total:0,h25:0,h50:0,cost:0,premiumCost:0});
 }
});
test('Reset ne remplace pas un import sans SIM par des zéros',()=>{
 const a=agent(40,45);Object.freeze(a.schedule);Object.freeze(a.tactical);Object.freeze(a);
 const reset=p.resetSimulations([a]);assert.deepEqual(reset[0].schedule,a.schedule);assert.notEqual(reset[0].tactical,a.schedule);assert.equal(p.simulationCount(reset),0);
});
