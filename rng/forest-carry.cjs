'use strict'
const {add16}=require('./win16-width.cjs')
// Grab effects only for known type-4000 adventure records, not the same
// action as consuming a potion or equipping an item from the bag.
const carryValues=Object.freeze({
 26:[['defenseHidden',3]],27:[['forestCrystalCount',1]],28:[['warrior',20]],
 29:[['coastalCharmCount',1]],30:[['magicDefenseHidden',5]],
 36:[['stamina',10],['stress',-10]],42:[['charm',10]]
})
const floorFields=new Set(['defenseHidden','forestCrystalCount','warrior','coastalCharmCount','magicDefenseHidden','stress','charm'])
function forestCarry(s,item,kind,typedRegionalLoot=false){
 const bag=s.bag??[]
 if(bag.length>=50)return false
 s.bag=[...bag,item]
 // Same ID as a shop weapon, but this drop record is type 2000 (armor slot).
 if(typedRegionalLoot&&item===4&&kind===2000)s.regionalAccessory4Count=(s.regionalAccessory4Count??0)+1
 if(!s.trailCarryRules||kind!==4000||!Object.hasOwn(carryValues,item))return true
 for(const [key,delta] of carryValues[item]){
  const result=add16(s[key]??0,delta)
  s[key]=floorFields.has(key)?Math.max(0,result):result
 }
 return true
}
module.exports={forestCarry,carryValues}
