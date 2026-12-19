'use strict'
const {monthLength}=require('./calendar.cjs')
const zodiac=require('./startup-zodiac.json')
function starterProfile(month,day){
 if(!Number.isInteger(month)||!Number.isInteger(day)||month<1||month>12||day<1||day>monthLength(1200,month))throw RangeError('女兒生日不符原版開局日曆')
 const key=month*32+day
 let b=zodiac.bands[0]
 for(const candidate of zodiac.bands){
  const [m,d]=candidate.starts
  if(m*32+d>key)break
  b=candidate
 }
 return {...zodiac.profiles[b.sign],sign:b.sign,planet:b.planet}
}
module.exports={starterProfile}
