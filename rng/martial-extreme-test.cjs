'use strict';
const assert=require('node:assert/strict');
const {simulateMartialBattle}=require('./martial-battle.cjs');
const deck=require('./martial-extreme-oracle.json');
let calls=0,stages=0;
const diff=['type','hp','mp','will','eHp','eMp','eWill','turnIndex','result','physicalTotal','magicTotal','playerCritRate'];
for(const [idx,r] of deck.inRange.entries()){
 let d=0,p=0;
 const got=simulateMartialBattle(r.input,()=>r.choices[p++]??0,()=>r.draws[d++]?.raw);
 assert.deepEqual(got.draws,r.draws.map(({round,raw})=>({round,raw})),r.name);
 assert.deepEqual(got.answers,r.answers,r.name);
 assert.equal(got.stages.length,r.observations.length,r.name);
 for(const [j,actual] of got.stages.entries()){
  const ref=r.observations[j];
  let names=[...diff];
  if(['drawPanel','nextTurn'].includes(actual.type))names.push('hitFlag','blocked','scoreA','scoreB','pDamage','eDamage','pAction','eAction');
  if(actual.type==='winner')names.push('winner');
  for(const k of names)assert.equal(actual[k]??0,ref[k],r.name+' '+j+' '+actual.type+' '+k);
  stages++;
 }
 assert.equal(got.output.winner,r.output.winner,r.name);
 calls+=d;
}
assert.deepEqual(deck.item.filter(([,on])=>on),[[37,1,0]]);
console.log({originalBoundaryBattles:deck.inRange.length,rawOriginalDiagnostics:deck.rawOnly.length,stages,calls,items:deck.item.length});
