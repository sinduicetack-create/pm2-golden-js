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
 king:{name:'國王',manners:90,field:'serviceHidden',divisor:10,perVisit:80,cap:160},
 jester:{name:'小丑',manners:95,field:'warrior',divisor:10,perVisit:150,cap:300}
})
function castleAudience(person,manners,stat,relation){
 if(!Object.hasOwn(castleVisitors,person))throw Error('unsupported castle audience')
 const ref=castleVisitors[person]
 if(i16(manners)<ref.manners)return {result:'refused',gain:0}
 const room=i16(ref.cap-i16(relation))
 if(room<=0)return {result:'full',gain:0}
 return {result:'talked',gain:Math.min(room,ref.perVisit,Math.trunc(i16(stat)/ref.divisor))}
}
function knightAudience(conversation,social){
 if(i16(conversation)<40)return {result:'refused',sense:0,socialCost:0}
 return {result:'talked',sense:15,socialCost:Math.min(15,Math.max(0,i16(social)))}
}
function castleDateRoster(date,jesterHomeVisits=0){
 return {jester:jesterHomeVisits<3,officer:date.month===1&&date.day===31}
}
// Lower-priority native month-event gate (7:02F2), evaluated after weather.
function jesterHomeGate(knightAudiences,visits){
 return Number.isInteger(visits)&&visits>=0&&visits<3&&i16(knightAudiences)>=7*(visits+1)
}
module.exports={castleGuard,castleRoster,guardAllowed,castleVisitors,castleAudience,knightAudience,castleDateRoster,jesterHomeGate}
