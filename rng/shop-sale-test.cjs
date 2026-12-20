'use strict'
const a=require('node:assert/strict')
const {saleCatalog,saleValue,sellItem}=require('./shop-sale.cjs')
const J=require('./journey.cjs')
a.equal(saleValue(15),7)
const original={gold:99997,bag:[4,4,43,44,18,19,27],regionalAccessory4Count:1,armor:4,
 regionalAccessory4Equipped:true,outfit:44,sense:50,stress:0,temperament:5,forestCrystalCount:1}
const list=saleCatalog(original)
a.deepEqual(list.map(x=>x.status),['ready','equipped','ordinary','equipped','ready','ready','ready'])
a.throws(()=>sellItem(original,1))
const out=sellItem(original,0)
a.equal(out.gold,99999);a.equal(out.regionalAccessory4Count,1);a.equal(out.lastSale.received,2)
const field=sellItem({...original,armor:null,regionalAccessory4Equipped:false},1)
a.equal(field.regionalAccessory4Count,0)
const passive=sellItem(original,4);a.deepEqual([passive.sense,passive.stress],[45,40])
a.equal(sellItem(original,5).temperament,0)
a.equal(sellItem(original,6).forestCrystalCount,0)
let s=J.create('Test');const act=x=>{s=J.act(s,x)}
for(const key of ['town','arms','buy1','back','market','shop-sell','shop-sale:0'])act(key)
a.equal(J.save(J.load(J.save(s))),J.save(s))
act('back');act('shop-sale:0');act('shop-sale-confirm')
a.equal(s.gold,492);a.equal(s.bag.length,0);a.equal(J.save(J.load(J.save(s))),J.save(s))
