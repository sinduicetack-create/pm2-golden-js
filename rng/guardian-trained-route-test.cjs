'use strict'
const assert=require('node:assert/strict'),Journey=require('./journey.cjs'),training=require('./guardian-trained-route.cjs')
const {state,periods,actions}=training()
assert.equal(periods,159)
assert.deepEqual(actions.reduce(Journey.act,Journey.create('QA',true)),state)
assert.deepEqual(state.date,{year:1214,month:5,day:31})
assert.deepEqual([state.stamina,state.fightHidden,state.swordHidden,state.defenseHidden],[746,237,151,41])
let s=Journey.act(state,'expedition-north')
s=Journey.act(s,'north-fight:'+s.date.day)
let hits=0
while(s.phase==='expedition-combat'&&hits<60){s=Journey.act(s,'forest-hit');hits++}
assert.equal(hits,12)
assert.equal(s.expedition.lastBattle.status,1)
s=['forest-battle-continue','north-blessing','expedition-return:1'].reduce(Journey.act,s)
assert.deepEqual([s.guardianCleared,s.bag.filter(id=>id===9).length,s.northBlessing],[true,1,'temperament'])
assert.deepEqual(Journey.load(Journey.save(s)),s)
const again=Journey.act(s,'expedition-north')
assert.throws(()=>Journey.act(again,'north-blessing'))
assert.throws(()=>Journey.act(again,'north-fight:'+again.date.day))
