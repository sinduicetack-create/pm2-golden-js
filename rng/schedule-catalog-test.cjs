'use strict'
const assert=require('node:assert/strict')
const Journey=require('./journey.cjs')

const fresh=Journey.fresh('小晴','A')
assert.equal(fresh.workRules,true)
assert.deepEqual(Object.keys(Journey.courseNames),['science','poetry','theology','strategy','sword','combat','magic','etiquette','painting','dance'])
assert.deepEqual(Journey.workCatalog.map(row=>row.key),['housework','nursery','job34','farm','church','job37','job38','hairdresser','job39','job40','job41','job42','job43','job44','nightclub'])
assert.deepEqual(Journey.jobMenu(10).map(row=>row.key),['housework','nursery','job34','farm','church','job37'])
assert.equal(Journey.jobMenu(16).length,Journey.workCatalog.length)
assert.deepEqual(['east','west','south','north'].every(region=>Journey.expeditionAvailable(fresh,region)),true)
assert.ok(Journey.restOptions(fresh).includes('free'))
assert.ok(Journey.restOptions(fresh).includes('vacation-mountain'))
assert.ok(Journey.restOptions(fresh).includes('vacation-coast'))

const locked=Journey.workCatalog.filter(row=>row.age>fresh.age)
assert.ok(locked.some(row=>row.key==='nightclub'))
assert.ok(locked.every(row=>!Journey.jobMenu(fresh.age).some(open=>open.key===row.key)))

const fees=Object.keys(Journey.courseNames).map(id=>Journey.course(id,fresh.log).fee)
assert.ok(fees.every(fee=>Number.isInteger(fee)&&fee>0))
assert.equal(Journey.jobRate('farm',0),Journey.workByKey.farm.rates[0])

console.log('Native schedule catalog jobs, classes, expeditions, and rest options passed')
