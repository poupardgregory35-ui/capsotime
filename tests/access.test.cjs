const test=require('node:test');
const assert=require('node:assert/strict');
const {DEMO_CODE,createDemoProvider}=require('../lib/access.js');
test('accès démo : un code incorrect ne crée pas de session Direction',async()=>{
 const provider=createDemoProvider();assert.equal(await provider.getSession(),null);
 await assert.rejects(provider.signIn({code:'incorrect'}),/incorrect/);assert.equal(await provider.getSession(),null);
});
test('accès démo : contrat asynchrone, entrée Direction et fermeture de session',async()=>{
 const provider=createDemoProvider();const session=await provider.signIn({code:DEMO_CODE});
 assert.equal(session.role,'direction');assert.equal(session.demonstration,true);assert.equal(await provider.getSession(),session);
 await provider.signOut();assert.equal(await provider.getSession(),null);
});
test('accès démo : une nouvelle instance ne restaure pas une session précédente',async()=>{
 const previous=createDemoProvider();await previous.signIn({code:DEMO_CODE});
 const fresh=createDemoProvider();assert.equal(await fresh.getSession(),null);assert.equal((await previous.getSession()).role,'direction');
});
