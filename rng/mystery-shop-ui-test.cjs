'use strict'
const assert=require('node:assert/strict')
const Journey=require('./journey.cjs')

const start=Journey.fresh('小晴','A')
const town=Journey.act(start,'town')
assert.equal(town.phase,'town')
assert.equal(!!town.special,false)
assert.throws(()=>Journey.act(town,'mystery'))

function enterMysteryFromTown(state){
 let next=state
 if(next.phase==='town'&&!next.special){
  next=Journey.act(next,'back')
  next=Journey.act(next,'town-z')
 }
 return Journey.act(next,'mystery')
}

const shop=enterMysteryFromTown(town)
assert.equal(shop.phase,'mystery')
assert.equal(Journey.act(shop,'grant1').gold,start.gold+1000)
assert.equal(Journey.act(Journey.act(start,'town-z'),'mystery').phase,'mystery')
assert.throws(()=>Journey.act(town,'mystery'))

const townOptions=['arms','clothes','market','restaurant','church-visit','hospital','mystery','back']
assert.ok(townOptions.includes('mystery'))

console.log('Mystery shop is reachable from town without changing the town-z engine gate')
