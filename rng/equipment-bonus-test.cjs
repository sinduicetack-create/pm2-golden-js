'use strict'
const assert=require('node:assert/strict')
const j=require('./journey.cjs')
const {equippedStats,equipmentBonusLabel,equip,wearClothing}=require('./town.cjs')
const {sellItem,saleCatalog}=require('./shop-sale.cjs')
const act=(s,actions)=>actions.reduce(j.act,s)

// Outfit 51 (國王的新衣 / 星辰織錦): wearing grants 氣質 +100, derived, reverted on change.
let s=act(j.create('Joy',false,'A'),['town-z','mystery','grant10','town-z','mystery','mystery-lower','buy51','back','back','back','wardrobe'])
assert.deepEqual(s.bag,[51])
const base=s.temperament
assert.equal(equippedStats(s).temperament,base)
s=j.act(s,'wear51')
assert.equal(s.outfit,51)
assert.equal(s.temperament,base,'learned 氣質 is not mutated')
assert.equal(equippedStats(s).temperament,base+100)
assert.equal(equippedStats(j.load(j.save(s))).temperament,base+100,'bonus survives save/load without doubling')
s=j.act(s,'wear43')
assert.equal(equippedStats(s).temperament,base,'unequip reverts +100')
s=j.act(s,'wear51')
assert.equal(equippedStats(s).temperament,base+100)
assert.equal(equipmentBonusLabel(51),'氣質+100')

// Original clothing effects (13:0324)
assert.equal(equipmentBonusLabel(46),'氣質+15')
assert.equal(equipmentBonusLabel(47),'氣質+40')
assert.equal(equipmentBonusLabel(48),'魅力+50 道德−20')
assert.equal(equipmentBonusLabel(49),'感受+40 道德−30')
assert.equal(equipmentBonusLabel(50),'魅力+40')
assert.equal(equipmentBonusLabel(52),'魅力+45 道德−100')
assert.equal(equipmentBonusLabel(53),'魅力+28 抗魔+12')
const leather=equippedStats({...s,outfit:48,charm:10,moral:5})
assert.deepEqual([leather.charm,leather.moral],[60,0],'道德 floors at 0')
assert.equal(equippedStats({...s,outfit:53,magicDefenseHidden:3}).pMDef,j.gear({...s,outfit:53,magicDefenseHidden:3}).pMDef+12)

// Weapons / armor labels from the original table
assert.equal(equipmentBonusLabel(2),'攻擊+6')
assert.equal(equipmentBonusLabel(4),'戰鬥技術−2 攻擊+12')
assert.equal(equipmentBonusLabel(5),'攻擊+18 防禦−4')
assert.equal(equipmentBonusLabel(8),'攻擊+12 氣質+50')
assert.equal(equipmentBonusLabel(9),'戰鬥技術+20 攻擊+30')
assert.equal(equipmentBonusLabel(10),'戰鬥技術+18 攻擊+25 防禦+10')
assert.equal(equipmentBonusLabel(14),'防禦+22 抗魔+15')
assert.equal(equipmentBonusLabel(15),'防禦+2 魅力+50')

// Prize swords can be equipped; status-effective values include them and revert.
let g={...s,outfit:43,bag:[8,9,10,14],weapon:null,armor:null}
const naked=equippedStats(g)
g=equip(g,8)
assert.equal(g.weapon,8)
assert.deepEqual([equippedStats(g).pAtk,equippedStats(g).temperament],[naked.pAtk+12,naked.temperament+50])
g=equip(g,9)
assert.deepEqual([equippedStats(g).pAtk,equippedStats(g).pSkill,equippedStats(g).temperament],[naked.pAtk+30,naked.pSkill+20,naked.temperament])
g=equip(g,10)
assert.deepEqual([equippedStats(g).pAtk,equippedStats(g).pDef],[naked.pAtk+25,naked.pDef+10])
g=equip(g,14)
assert.deepEqual([equippedStats(g).pDef,equippedStats(g).pMDef],[naked.pDef+10+22,naked.pMDef+15])
g=equip(g,10)
assert.equal(g.weapon,null)
assert.deepEqual(equippedStats(g).pAtk,naked.pAtk)

// Mystery shop sells the full original shelves (debug shop), including 武神之劍 id 9.
let m=act(j.create('Joy',false,'A'),['town-z','mystery','grant10','town-z','mystery','mystery-upper'])
const gold=m.gold
m=j.act(m,'buy9')
assert.deepEqual([m.gold,m.bag],[gold-5000,[9]])
m=j.act(m,'buy8')
assert.deepEqual(m.bag,[9,8])
m=j.act(j.act(m,'back'),'mystery-lower')
const charm=m.charm
m=j.act(m,'buy42')
assert.equal(m.charm,charm+10)

// Selling 恩賜之劍 triggers the original 恩賜之劍的賣出 penalty.
let v={...j.create('Joy',false,'A'),bag:[8,2],warrior:100,socialRatingPenalty:0,castleOriginalRelations:{king:41,general:20}}
const idx=saleCatalog(v).findIndex(r=>r.id===8)
assert.equal(saleCatalog(v)[idx].status,'ready')
assert.equal(saleCatalog(v)[idx].value,1250)
const sold=sellItem(v,idx)
assert.equal(sold.gold,v.gold+1250)
assert.equal(sold.socialRatingPenalty,30)
assert.equal(sold.warrior,70)
assert.deepEqual([sold.castleOriginalRelations.king,sold.castleOriginalRelations.general],[21,10])
assert.equal(sold.lastSale.royalSwordSold,true)
assert.equal(sold.lastSale.relationDrop,30)
const plain=sellItem({...v,bag:[2]},0)
assert.equal(plain.warrior,100)
assert.equal(plain.lastSale.royalSwordSold,undefined)
console.log('equipment bonus / mystery shelf / royal sword sale checks passed')
