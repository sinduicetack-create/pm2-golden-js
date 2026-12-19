'use strict'
const {monthLength}=require('./calendar.cjs')
// Confirmed for this specific Golden Collection Win16 GNX layout; there is no write-back.
const RIVAL_GNX_OFFSETS=Object.freeze({
 '8AEB':0x0e02,'8AED':0x0e04,'8AFD':0x0e14,'8AFF':0x0e16,'8B01':0x0e18,
 '8B03':0x0e1a,'8B05':0x0e1c,'8B0F':0x0e26,'8B13':0x0e2a,'8B27':0x0e3e
})
function readGoldenSave(input){
 if(!(input instanceof Uint8Array)||input.byteLength!==8192)throw Error('只接受已確認版型的 8192 位元組 GNX')
 const raw=Uint8Array.from(input),v=new DataView(raw.buffer)
 const u=o=>v.getUint16(o,true), money=v.getUint32(0x70,true)
 const year=u(0),month=u(2),week=u(4),day=u(6),birthDay=u(0xac),birthMonth=u(0xb0),birthYear=u(0xb4),age=u(0xa8),bloodType=u(0xa4)
 if(year<1210||year>1219||month<1||month>12||day<1||day>monthLength(year,month)||week>6||money>99999||bloodType>3||age<10||age>18||birthMonth<1||birthMonth>12||birthDay<1||birthDay>monthLength(birthYear,birthMonth))throw Error('日期、金錢或血型不符已知版型')
 return {format:'pm2-golden-gnx-readonly',date:{year,month,day,week},
  birth:{year:birthYear,month:birthMonth,day:birthDay},age,blood:['A','B','O','AB'][bloodType],gold:money,
  preparedBodyBurdenWord:u(0xd4),preparedBodyBurden:v.getInt16(0xd4,true),stats:{stamina:u(0x3a),intelligence:u(0x3e),temperament:u(0x40),charm:u(0x42),moral:u(0x44),faith:u(0x46),sense:u(0x4a),stress:u(0x4c),art:u(0x64)},
  rivalRatings:Object.fromEntries(Object.entries(RIVAL_GNX_OFFSETS).map(([field,offset])=>[field,u(offset)])),
  martialFestivalWinsWord:u(0x0e20),martialFestivalWins:v.getInt16(0x0e20,true),
  originalBytes:raw}
}
module.exports={readGoldenSave,RIVAL_GNX_OFFSETS}
