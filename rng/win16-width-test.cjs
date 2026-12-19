'use strict';
const assert=require('node:assert/strict');
const o=require('./win16-width-oracle.json');
const {i16,u16,add16,percentLow16}=require('./win16-width.cjs');
const {settleSubtotal}=require('./settlement.cjs');
const {farmDay}=require('./farm-day.cjs');
const {scienceDay}=require('./science-day.cjs');
const {updateCareerRatings}=require('./career-ratings.cjs');
const tier={fee:1,statChangeInputs:[
 {min:3,max:3,operation:'add'},{min:2,max:2,operation:'subtract-with-floor'},{min:1,max:1,operation:'subtract-with-floor'}
]};
for(const r of o.tier)assert.equal(add16(r.base,percentLow16(r.base,r.pct)||1),r.out);
for(const r of o.settle){
 const got=settleSubtotal(r.subtotal,1,1);
 assert.deepEqual([got.base,got.bonus,got.wage],[i16(r.subtotal),r.bonus,r.paid]);
}
for(const r of o.farm){
 const b=i16(r.base);
 const base={week:1,a:0,b:0,strength:b,stamina:b,temperament:b,stress:995,work:b,wins:b,wage:b,rate:93};
 const growth=farmDay(base,[0]).state;
 const work=farmDay({...base,stamina:100},[0]).state;
 for(const [k,v,got] of [['7D23','stamina',growth],['7D25','strength',growth],['7D29','temperament',growth],['7D35','stress',growth],
 ['9AD1','work',growth],['9AD3','wins',work],['9AE1','wage',work]])
  assert.equal(got[v],r.out[k],r.base+': '+k);
}
for(const r of o.farmFatigue) assert.equal(add16(r.base,3),r.out);
for(const r of o.science){
 const s={gold:10,stamina:100,stress:r.base,a:0,intelligence:r.base,faith:r.base,magicDefenseHidden:r.base};
 const x=scienceDay(s,[0,0,1,1,1,1,1,1,1,1],tier,1).state;
 assert.deepEqual([x.intelligence,x.faith,x.magicDefenseHidden,x.stress],[r.out['7D27'],r.out['7D2F'],r.out['7CDB'],r.fatigue]);
}
for(const r of o.ratings){
 const out=updateCareerRatings(r.before);
 assert.deepEqual(Object.fromEntries(Object.keys(r.out).map(k=>[k,out[k]])),r.out);
}
assert.equal(u16(-1),65535);
assert.equal(i16(32768),-32768);
assert.equal(i16(65535),-1);
assert.equal(i16(65536),0);
const n=Object.entries(o).filter(([k])=>k!=='bodyDiagnostic').reduce((s,[,r])=>s+r.length,0);
console.log(n+' original width rows verified against JS; '+o.bodyDiagnostic.length+' original body diagnostics are separate.');
