'use strict'
const {initializeHarvestOpponent}=require('./harvest-initialize.cjs')
const labels=Object.freeze(['HP','MP','戰士評價','魔法評價','戰鬥意志'])
const {i16,u16,clampSigned16}=require('./win16-width.cjs')
const word=(m,k)=>{
 const x=m?.[k]
 if(!Number.isInteger(x)||x< -32768||x>65535)throw RangeError('missing/invalid Win16 word '+k)
 return u16(x)
}
function paint(words){
 const transport=words.map(x=>u16(x))
 const painted=transport.map(x=>clampSigned16(x,0,999))
 return {labels,transport,painted,decimal:painted.map(x=>String(x).padStart(3,' '))}
}
// This models the opening martial panel, not subsequent damage, duel AI or outcome.
function initBattlePanel(spec){
 if(spec?.side==='opponent'){
  const {combatWords:w}=initializeHarvestOpponent(spec)
  return paint([w['9CDB'],w['9CDD'],w['9CC3']+w['9CC5']+w['9CC7'],w['9CCF']+w['9CD1']+w['9CD3'],w['9CD5']])
 }
 if(spec?.side==='player'){
  const w=spec.words
  const hp=Math.max(0,i16(word(w,'7D23')-word(w,'7DBD'))),mp=Math.max(0,i16(word(w,'7D27')))
  const warrior=word(w,'7D37'),magic=word(w,'7D39')
  return paint([hp,mp,warrior,magic,Math.max(i16(warrior),i16(magic))])
 }
 throw TypeError('side must be player or opponent')
}
module.exports={initBattlePanel}
