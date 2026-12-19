'use strict'
const {nextDate,dateInfo,monthlyPeriods,monthLength}=require('./calendar.cjs')
const {step: workStep,rateFor}=require('./step.cjs')
const {next,scale}=require('./core.cjs')
const {settleSubtotal}=require('./settlement.cjs')
const {starterProfile}=require('./startup-zodiac.cjs')
const {applyWeatherEvent}=require('./month-weather.cjs')
const {creditWallet}=require('./wallet.cjs')
const clamp=(x,max=999)=>Math.max(0,Math.min(max,x))
const bloodTypes=['A','B','O','AB']
function start(config){
 const {parent,daughter,parentAge,parentMonth,parentDay,birthMonth,birthDay,blood}=config
 if(![parent,daughter].every(n=>typeof n==='string'&&n.trim()&&[...n].length<=8))throw Error('姓名需為 1 到 8 字')
 if(!Number.isInteger(parentAge)||parentAge<10||parentAge>99||!bloodTypes.includes(blood))throw Error('請確認年齡及血型')
 const birth={year:1200,month:birthMonth,day:birthDay},date={...birth,year:1210}
 dateInfo(date,birth)
 const fatherYear=1209-parentAge+Number(parentMonth<birthMonth)
 dateInfo({year:fatherYear,month:parentMonth,day:parentDay})
 const profile=starterProfile(birthMonth,birthDay)
 return {date,birth,parent,daughter,parentAge,parentMonth,parentDay,blood,age:10,gold:500,...profile,
  stress:0,preparedBodyBurden:0,preparedBodyBurdenWord:0,hidden:0,experience:0,plan:null,monthClosed:false}
}
function advanceDate(state,date){
 const d=dateInfo(date,state.birth)
 return {...state,date,age:d.age,birthdayNotice:d.birthday&&d.age!==state.age,newYear:d.newYear,season:d.season}
}
function closeMonth(st,weatherEvent){
 if (st.monthClosed) throw Error('month already closed')
 const s={...applyWeatherEvent(st,weatherEvent),monthClosed:true}
 if(s.blood==='A'){s.moral+=3;s.stress+=2}
 if(s.blood==='B')s.stress=Math.max(0,s.stress-2)
 if(s.blood==='AB')s.sense+=2
 if(Number.isInteger(s.stamina)&&Number.isInteger(s.stress)){
  s.preparedBodyBurden=clamp(((s.stress-s.stamina)<<16)>>16,100)
  s.preparedBodyBurdenWord=s.preparedBodyBurden
 }
 if(Number.isInteger(s.faith)){
  const gap=clamp(s.stress-Math.max(s.moral,s.faith),100)
  s.flag10=gap>=10;s.flag90=gap>=90
 }
 return s
}
function day(state,action,rand){
 const {date,plan}=state
 if(action.type==='cancel')return {state,outcome:null}
 if(action.type==='plan'){
  if(plan||state.monthClosed)throw Error('已有行程或本月已完成')
  const tomorrow=nextDate(date)
  return {state:{...state,gold:state.gold-30,plan:{next:tomorrow,periods:monthlyPeriods(tomorrow),sub:0,wins:0,work:0,rate:rateFor(4,state.experience)}},outcome:null}
 }
 if(action.type!=='day'||!plan||typeof rand!=='function')throw Error('需要有效行程與亂數來源')
 let s=advanceDate(state,plan.next)
 let p={...plan}, report={month:s.date.month,day:s.date.day,result:'休息',payout:0,draws:[]}
 const info=dateInfo(s.date,s.birth)
 const draw=(lo,hi)=>{
  const x=rand(lo,hi)
  if(!Number.isSafeInteger(x)||x<lo||x>hi)throw RangeError('亂數超出原版範圍')
  report.draws.push(x)
  return x
 }
 if(!info.holiday){
  const r=workStep({...s,week:info.week,a:0,b:0,rate:p.rate,work:p.work,wins:p.wins,wage:p.sub},'work',
   [draw(1,2),draw(0,s.stress+3)]).state
  for(const key of ['sense','charm','stress','hidden'])s[key]=r[key]
  p={...p,sub:r.wage,wins:r.wins,work:r.work}
  // The first-month slice does not yet maintain work experience between periods.
  report.result=r.ok?'成功':'失敗'
 }
 if(s.date.day===p.periods[0].hi){
  report.payout=settleSubtotal(p.sub,p.wins,p.work).wage
  s.gold=creditWallet(s.gold,report.payout)
  p={...p,periods:p.periods.slice(1),sub:0,wins:0,work:0}
 }
 s={...s,plan:p.periods.length?{...p,next:nextDate(s.date)}:null}
 if(!s.plan&&s.date.day===monthLength(s.date.year,s.date.month)){
  s=closeMonth(s,action.weatherEvent);report.monthClosed=true
 }
 return {state:s,outcome:report}
}
function seeded(seed){
 let value=seed>>>0
 return (lo,hi)=>scale(value=next(value),lo,hi)
}
function replay(state,action,rngValues){
 let used=0
 const r=day(state,action,()=>rngValues[used++])
 if(used!==rngValues.length)throw RangeError('未使用的亂數')
 return r
}
module.exports={start,day,replay,seeded,closeMonth,advanceDate}
