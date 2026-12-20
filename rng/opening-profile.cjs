'use strict'
const {monthLength}=require('./calendar.cjs')
const {starterProfile}=require('./startup-zodiac.cjs')
const styles=[1,2,3,2,3,2,1,2,1,1]
const lines=[
 [0xfc0,0xfe3,0x1316,0x1339,0x1376,0x1399,0x13b0,0x1593],
 [0x104c,0x1073,0x13df,0x1402,0x1449,0x1478,0x148f,0x1593],
 [0x10de,0x1101,0x14be,0x14e1,0x1528,0x1557,0x156e,0x1593]
]
function openingProfile(month,day){
 const {planet}=starterProfile(month,day),style=styles[planet]
 return {month,day,planet,style,face:187+planet,name:0x25a2+24*planet,lines:lines[style-1].slice()}
}
const openingMonthLength=month=>monthLength(1200,month)
module.exports={openingProfile,openingMonthLength}
