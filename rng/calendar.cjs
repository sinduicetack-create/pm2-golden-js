'use strict'
const {splitMonthlySchedule}=require('./calendar-periods.cjs')
const baseMonthLength=Object.freeze([31,28,31,30,31,30,31,31,30,31,30,31])
// 29:1D36 tests year-1 before it tests year itself. Do not substitute Date's leap rule.
function isGameLeapYear(year){
 if(!Number.isInteger(year)||year<1||year>9999)throw RangeError('game year')
 return (year-1)%400===0||((year-1)%100!==0&&year%4===0)
}
function monthLength(year,month){
 const leap=isGameLeapYear(year)
 if(!Number.isInteger(month)||month<1||month>12)throw RangeError('game month')
 return month===2&&leap?29:baseMonthLength[month-1]
}
function validate({year,month,day}){
 if(!Number.isInteger(day)||day<1||day>monthLength(year,month))throw RangeError('game day')
}
function weekday(date){
 validate(date)
 const prev=date.year-1
 const ordinal=dayOfYear(date)
 return (prev+Math.floor(prev/4)-Math.floor(prev/100)+Math.floor(prev/400)+ordinal)%7
}
function nextDate(date){
 validate(date)
 const {year,month,day}=date
 if(day<monthLength(year,month))return {year,month,day:day+1}
 if(month<12)return {year,month:month+1,day:1}
 if(year===9999)throw RangeError('game year')
 return {year:year+1,month:1,day:1}
}
function monthlyPeriods(start){
 validate(start)
 const {year,month,day}=start
 return splitMonthlySchedule(day,monthLength(year,month)).map(([lo,hi])=>({year,month,lo,hi}))
}
// Calendar only. The activity decides whether to work or study on each day.
function* daysOfPeriod(period){
 const {year,month,lo,hi}=period
 validate({year,month,day:lo})
 validate({year,month,day:hi})
 if(lo>hi)throw RangeError('inverted game period')
 for(let day=lo;day<=hi;day++){
  const date={year,month,day}
  yield {...date,weekday:weekday(date)}
 }
}
module.exports={isGameLeapYear,monthLength,weekday,nextDate,monthlyPeriods,daysOfPeriod}

function dayOfYear(date){
 validate(date)
 const {year,month,day}=date
 return baseMonthLength.slice(0,month-1).reduce((a,b)=>a+b,day)+Number(month>2&&isGameLeapYear(year))
}
function ageOn(date,birth){
 validate(date);validate(birth)
 if(birth.year>=date.year)return 0
 const reached=date.month>birth.month||(date.month===birth.month&&date.day>=birth.day)
 return date.year-birth.year-Number(!reached)
}
function dateInfo(date,birth){
 const ordinal=dayOfYear(date)
 const week=weekday(date)
 const {year,month,day}=date
 const leap=Number(isGameLeapYear(year))
 const season=ordinal<=59+leap?4:ordinal<=151+leap?1:ordinal<=243+leap?2:ordinal<=334+leap?3:4
 const newYear=month===1&&day===1, leapDay=month===2&&day===29, dec24=month===12&&day===24
 const sept21OrLater=month===9&&day>=21
 const age=birth?ageOn(date,birth):null
 const birthday=birth!=null&&month===birth.month&&day===birth.day
 const monthsBeforeBirthday=birth?(birth.month-month+12)%12:0
 const ageEvent=age===10&&birthday?1:age>=18?2:age===17&&monthsBeforeBirthday>=1&&monthsBeforeBirthday<=4?2+monthsBeforeBirthday:0
 return {week,ordinal,season,newYear,leapDay,dec24,holiday:week===0||newYear||dec24,sept21OrLater,age,birthday,ageEvent}
}
Object.assign(module.exports,{dayOfYear,ageOn,dateInfo})
