'use strict'
const assert=require('node:assert/strict')
const r=require('./martial-full-bracket-oracle.json')
const m=require('./martial-full-bracket.cjs')
for(const orig of r.bracket){
 let stage=m.openBracket(orig.seed,orig.selector)
 assert.deepEqual(stage.slots,orig.initial)
 assert.equal(stage.draws,80)
 let entrants=stage.slots, got, playerMatches=[]
 for(const {stage:s,pairs} of orig.stages){
  assert.deepEqual(m.stagePairs(entrants),pairs.map(x=>x.ids))
  for(const p of pairs)if(p.controlledPlayerResult){
   const enemy=p.ids.find(x=>x!==1)
   playerMatches.push([s,p.pairNumber,enemy,m.opponentEvent(enemy),p.winner===1])
  }
  got=m.recordStage(entrants,pairs.map(x=>x.winner));entrants=got.nextEntrants
 }
 assert.deepEqual(playerMatches,orig.playerMatches)
 assert.deepEqual(got.placement,{champion:orig.champion,runnerUp:orig.runnerUp})
}
for(const [value,physicalDamage,magicDamage,warrior,magic,bonus,physical] of r.placeRewards){
 const x=m.ceremony({gold:2450,champion:value===20?1:2,runnerUp:value===10?1:2,physicalDamage,magicDamage,warrior,magic,bagSpace:true})
 assert.deepEqual([x.bonus,x.gold,x.warrior,x.magic],[bonus,2450+bonus,warrior+(physical?value:0),magic+(physical?0:value)])
 assert.equal(!!x.item,value===20)
}
for(const [stats,gold,bonus,endGold] of r.matchRewards){
 const [playerWarrior,playerMagic,opponentWarrior,opponentMagic]=stats
 const x=m.matchPurse({gold,won:true,playerWarrior,playerMagic,opponentWarrior,opponentMagic})
 assert.deepEqual(x,{bonus,gold:endGold,victoriesAdded:1})
}
assert.deepEqual(m.matchPurse({gold:2450,won:false,playerWarrior:300}),{bonus:0,gold:2450,victoriesAdded:0})
console.log('PASS: '+r.bracket.length+' original bracket sequences, '+r.placeRewards.length+' rank cases, '+r.matchRewards.length+' match-purse cases. NPC simulation results are injected fixtures, not yet a JS NPC engine.')
