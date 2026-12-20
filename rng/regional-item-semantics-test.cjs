'use strict'
const a=require('node:assert/strict')
const {forestCarry}=require('./forest-carry.cjs')
const {equip,equipRegionalAccessory,forestGear,forestGearAllowed}=require('./town.cjs')
const start={bag:[4,11],fightHidden:0,swordHidden:0,defenseHidden:0,magicDefenseHidden:0,charm:10,stamina:20,stress:6,trailCarryRules:true}
const shop=equip(start,4)
a.equal(shop.weapon,4);a.equal(shop.armor,undefined)
a.equal(forestGearAllowed(shop),false) // Legacy restriction; still an ordinary shop weapon.
a.throws(()=>equipRegionalAccessory(shop))
const loot=structuredClone(start)
a.equal(forestCarry(loot,4,2000,true),true)
a.deepEqual(loot.bag,[4,11,4])
a.equal(loot.regionalAccessory4Count,1)
a.equal(loot.fightHidden,0);a.equal(loot.swordHidden,0)
a.equal(equip(loot,4).weapon,4)
a.throws(()=>equip({...loot,bag:[11,4]},4))
const reconstructed=JSON.parse(JSON.stringify(loot))
let state=equipRegionalAccessory(reconstructed)
a.equal(state.weapon,undefined);a.equal(state.armor,4)
a.deepEqual(forestGear(state),{pSkill:0,pAtk:12,pDef:0,pMDef:0,charm:10,critical:3})
for(const id of [4,5,12,13])a.throws(()=>equip({...state,bag:[...state.bag,id]},id));
const removed=equipRegionalAccessory(state);a.equal(removed.armor,null);a.deepEqual(forestGear(removed),{pSkill:2,pAtk:0,pDef:0,pMDef:0,charm:10,critical:3});a.equal(removed.bag.length,3)
state=equip(state,11)
a.deepEqual(forestGear(state),{pSkill:2,pAtk:0,pDef:8,pMDef:0,charm:10,critical:3})
a.deepEqual(state.bag,[4,11,4])
a.equal(state.regionalAccessory4Equipped,false)
const legacy=structuredClone(start)
forestCarry(legacy,4,2000)
a.equal(legacy.regionalAccessory4Count,undefined)
const full={...start,bag:Array(50).fill(4)}
a.equal(forestCarry(full,4,2000,true),false)
a.equal(full.regionalAccessory4Count,undefined)
for(const [item,typ] of [[52,3000],[104,5000]]){
 const copy=structuredClone(start)
 a.equal(forestCarry(copy,item,typ,true),true)
 a.deepEqual(copy,{...start,bag:[...start.bag,item]})
}
