'use strict'
const assert=require('node:assert/strict')
const j=require('./journey.cjs')
const rest='month:free,free,free',work='month:farm,free,free'
function start(bag=false){
 let s=j.create('Joy',false,'A')
 if(bag)s=['town','clothes','buy44','buy45','back','back'].reduce(j.act,s)
 return ['wardrobe','season-enable','back'].reduce(j.act,s)
}
function nextMonth(s,plan){
 if(s.phase==='announcement')s=['continue','skip'].reduce(j.act,s)
 return j.act(s,plan)
}
function firstEvent(s,plan){
 for(let i=0;i<13;i++){
  s=nextMonth(s,plan)
  if(s.phase==='seasonal')return s
 }
 assert.fail('No seasonal decision')
}
const noClothes=firstEvent(start(),work)
assert.deepEqual(noClothes.date,{year:1210,month:6,day:30})
const lost=j.act(j.load(j.save(noClothes)),'season-continue')
assert.equal(lost.stamina,noClothes.stamina-Math.trunc(noClothes.stamina/3))
assert.equal(lost.moral,noClothes.moral+3)
assert.equal(lost.months,noClothes.months+1)
assert.throws(()=>j.act(lost,'season-continue'))

const carrying=firstEvent(start(true),rest)
assert.equal(carrying.pendingSeason.kind,'cold')
const restored=j.load(j.save(carrying))
const declined=j.act(restored,'season-decline')
const changed=j.act(restored,'season-wear')
assert.equal(declined.stamina,carrying.stamina)
assert.equal(declined.outfit,undefined)
assert.equal(changed.stamina,carrying.stamina)
assert.equal(changed.outfit,45)
assert.deepEqual(changed.bag,[44,45])
assert.equal(changed.usedCold,true)
assert.equal(changed.seed,declined.seed)
assert.equal(changed.moral,declined.moral)
assert.equal(changed.stress,Math.max(0,carrying.stress-5)+2)
assert.equal(j.load(j.save(changed)).outfit,45)
let across=changed
for(let i=0;i<14;i++){
 across=nextMonth(across,work)
 if(across.phase==='seasonal'){
  const match=across.outfit===across.pendingSeason.target
  across=j.act(across,match?'season-continue':'season-decline')
 }
 assert.equal(across.outfit,45)
 across=j.load(j.save(across))
}
assert(across.date.year>carrying.date.year)
const preWorn=['wardrobe','wear45','back'].reduce(j.act,start(true))
const dressed=firstEvent(preWorn,rest)
assert.equal(dressed.pendingSeason.kind,'cold')
assert.throws(()=>j.act(dressed,'season-wear'))
assert.equal(j.act(dressed,'season-continue').lastSeason.loss,0)
