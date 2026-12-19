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
// Standard audiences with the special 8B99 event absent.
const castleVisitors=Object.freeze({
 general:{name:'將軍',manners:30,field:'temperament',divisor:8,perVisit:25,cap:50},
 minister:{name:'大臣',manners:50,field:'charm',divisor:5,perVisit:50,cap:100},
 bishop:{name:'主教',manners:70,field:'intelligence',divisor:10,perVisit:60,cap:120},
 favorite:{name:'寵妃',manners:80,field:'faith',divisor:10,perVisit:60,cap:120},
 queen:{name:'王妃',manners:85,field:'conversationHidden',divisor:10,perVisit:60,cap:120},
 king:{name:'國王',manners:90,field:'serviceHidden',divisor:10,perVisit:80,cap:160}
})
function castleAudience(person,manners,stat,relation){
 if(!Object.hasOwn(castleVisitors,person))throw Error('unsupported castle audience')
 const ref=castleVisitors[person]
 if(i16(manners)<ref.manners)return {result:'refused',gain:0}
 const room=i16(ref.cap-i16(relation))
 if(room<=0)return {result:'full',gain:0}
 return {result:'talked',gain:Math.min(room,ref.perVisit,Math.trunc(i16(stat)/ref.divisor))}
}
module.exports={castleGuard,castleRoster,guardAllowed,castleVisitors,castleAudience}
