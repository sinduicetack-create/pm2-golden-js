'use strict'
const {initializeHarvestOpponent}=require('./harvest-initialize.cjs')
const labels=Object.freeze(['HP','MP','戰士評價','魔法評價','戰鬥意志'])
const signed16=value=>value&0x8000 ? (value&0xffff)-0x10000 : value&0xffff
function harvestAnitaPanel(rivalWords){
 const {combatWords:w}=initializeHarvestOpponent({date:{year:1211,month:10,day:1},opponentId:17,rivalWords})
 const transport=[w['9CDB'],w['9CDD'],(w['9CC3']+w['9CC5']+w['9CC7'])&65535,(w['9CCF']+w['9CD1']+w['9CD3'])&65535,w['9CD5']]
 const painted=transport.map(x=>Math.min(999,Math.max(0,signed16(x))))
 return {labels,transport,painted,decimal:painted.map(x=>String(x).padStart(3,' '))}
}
module.exports={harvestAnitaPanel}
