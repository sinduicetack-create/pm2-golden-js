'use strict'
const {i16}=require('./win16-width.cjs')
const castleRoster=Object.freeze(['守衛','近衛騎士','將軍','大臣','主教','寵妃','王妃','國王'])
// Original 16:06CB and 16:0728..075E. Inputs are effective manners,
// temperament and the existing relationship with the guard (7DC3).
function castleGuard(manners,temperament,relation){
 if(i16(manners)<10)return {result:'refused',gain:0}
 const room=i16(30-i16(relation))
 if(room<=0)return {result:'full',gain:0}
 return {result:'talked',gain:Math.min(room,15,Math.trunc(i16(temperament)/5))}
}
function guardAllowed(s){return (s.outfit??43)===43&&!s.weapon&&!s.armor}
module.exports={castleGuard,castleRoster,guardAllowed}
