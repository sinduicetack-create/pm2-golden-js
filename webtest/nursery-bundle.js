(function(){
"use strict";const mods={"./calendar-periods.cjs":function(module,exports,require){
'use strict'
// Static Windows NE scheduler, segment 15:0B8D..0BFE.
// Inputs are resolved first calendar day and actual last day of month.
function splitMonthlySchedule(start,end){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||start>end||end<28||end>31)throw RangeError('calendar bounds');
 const periods=[];
 for(let i=0;i<3;i++){
  const last=i===2||start+12>=end?end:start+9;
  periods.push([start,last]);
  if(last===end)return periods;
  start=last+1;
 }
 return periods;
}
module.exports={splitMonthlySchedule};

},
"./calendar.cjs":function(module,exports,require){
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

},
"./settlement.cjs":function(module,exports,require){
'use strict'
const {i16,add16,percentLong16}=require('./win16-width.cjs');

// Currency evidence: PM2WIN nursery 33:0780-079A; 119:0F06.
function settleSubtotal(subtotal,wins,work,bonusPercent=50){
 const base=i16(subtotal);
 const allSuccess=i16(wins)===i16(work);
 const bonus=allSuccess?percentLong16(base,bonusPercent):0;
 return {base,bonus,wage:add16(base,bonus),allSuccess};
}
// Only scheduled workdays belong here. false = worked but failed.
// Sundays/absence are handled by the scheduling layer, not guessed here.
function settleOutcomes(outcomes,rate,bonusPercent=50){
 if(!Array.isArray(outcomes)||!outcomes.every(v=>typeof v==='boolean'))throw TypeError('workday success flags');
 if(!Number.isInteger(rate)||rate<0||rate>32767||!Number.isInteger(bonusPercent)||bonusPercent<0||bonusPercent>100)throw RangeError('rate / bonus');
 let subtotal=0,wins=0;
 for(const ok of outcomes)if(ok){subtotal=add16(subtotal,rate);wins++;}
 return {wins,work:outcomes.length,...settleSubtotal(subtotal,wins,outcomes.length,bonusPercent)};
}
module.exports={settleSubtotal,settleOutcomes};

},
"./step.cjs":function(module,exports,require){
'use strict'
const {settleSubtotal}=require('./settlement.cjs');
const {creditWallet}=require('./wallet.cjs');
const {i16,percentLow16}=require('./win16-width.cjs')
// Values are scaled guest draws. Decision replay starts after 05c8.
function step(state,action,rngValues){
 const s={...state}, calls=[],branches=[]
 if(!Array.isArray(rngValues))throw TypeError('supply draws explicitly')
 function draw(site,lo,hi){
  const value=rngValues[calls.length]
  if(value===undefined)throw RangeError('exhausted at '+site)
  if(!Number.isInteger(value)||value<lo||value>hi)throw RangeError('range at '+site)
  calls.push({ordinal:calls.length+1,site,lo,hi,value})
  return value
 }
 function done(){
  if(calls.length!==rngValues.length)throw RangeError('unused draws')
  return {state:s,calls,count:calls.length,branches}
 }
 if(action==='settle'){
  // 全成功加給只比較成功日與實際工作日。
  const {base,bonus,wage,allSuccess}=settleSubtotal(s.wage,s.wins,s.work);
  branches.push(allSuccess?'equal':s.wins?'partial':'none');
  Object.assign(s,{base,bonus,wage});
  if(allSuccess||s.wins>0)s.gold=creditWallet(s.gold,s.wage)
  return done()
 }
 if(!['decision','work'].includes(action))throw Error('unsupported attendance')
 if(!s.week){branches.push('Sunday');return done()}
 if(action==='work'){
  if(!Number.isInteger(s.hidden))throw Error('missing DS:8A69')
  // Original helper counter DS:8A69: draw 1 => +0, draw 2 => +1. Not paid job experience.
  s.hidden=i16(s.hidden+draw('33:05C8',1,2)-1)
 }else branches.push('05C8 unobserved')
 s.sense=i16(s.sense+1);s.charm=Math.max(0,i16(s.charm-1))
 s.stress=i16(s.stress+3);s.work=i16(s.work+1)
 // Workday puts +3 fatigue on the character before drawing the inclusive score penalty.
 s.score=i16(s.stamina-draw('33:0643',0,s.stress))
 if(s.a){branches.push('A');if(draw('33:10E0',1,100)<=20)s.score=0}
 if(s.b>=10){
  const high=s.b>=30
  branches.push(high?'B80':'B40')
  if(draw(high?'33:1127':'33:110B',1,100)<=(high?80:40))s.score=0
 }
 s.ok=+(s.score>=20)
 branches.push(s.ok?'success':'failed-present')
 if(s.ok){s.wins=i16(s.wins+1);s.wage=i16(s.wage+s.rate)}
 return done()
}
module.exports={step}
function rateFor(base,experience){
 if(!Number.isInteger(experience)||experience<0||experience>32767||base!==4)throw RangeError('nursery base 4 only')
 const tier=[10,30,60,90].filter(n=>experience>=n).length
 if(!tier)return base
 const delta=percentLow16(base,[0,20,44,73,108][tier])||1
 return Math.max(tier+1,i16(base+delta))
}
module.exports.rateFor=rateFor

},
"./core.cjs":function(module,exports,require){
'use strict';
// Only the observed babysitting job. No hidden draw defaults for status checks.
function next(state){return (Math.imul(state,0x015a4e35)+1)>>>0}
function scale(state,lo,hi){
 return lo+Math.floor(((state>>>16)&32767)*(hi-lo+1)/32768)
}
function work(before,rand){
 const {week,stamina,charm,sense,stress,rate,a,b}=before;
 if(!week)return {charm,sense,stress,add:0};
 let score=stamina-rand(0,stress+3);
 if(a && rand(1,100)<=20)score=0;
 if(b>=10 && rand(1,100)<=(b>=30?80:40))score=0;
 const ok=+(score>=20);
 return {score,ok,add:ok*rate,charm:Math.max(0,charm-1),sense:sense+1,stress:stress+3}
}
function settle(wage,wins,days){return wage+(days>0&&wins===days?Math.floor(wage/2):0)}
module.exports={next,scale,work,settle}

},
"./web-nursery.cjs":function(module,exports,require){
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

},
"./golden-save-read.cjs":function(module,exports,require){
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

},
"./startup-zodiac.cjs":function(module,exports,require){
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

},
"./month-weather.cjs":function(module,exports,require){
'use strict'
const selectors={heat:'7:01D3',cold:'7:0202'}
function weatherEligibility(month,{usedHeat=false,usedCold=false}={}){
 if(!Number.isInteger(month)||month<1||month>12)throw RangeError('month')
 const flags={usedHeat:month===8?false:!!usedHeat,usedCold:month===2?false:!!usedCold}
 const kind=!flags.usedHeat&&(month===6||month===7)?'heat':!flags.usedCold&&(month===11||month===1)?'cold':null
 return {flags,kind}
}
// Call only if the original event dispatcher has reached this priority.
// Both the decision and the explicit roll consumption are exposed for replay.
function weatherLottery(month,flags,draws){
 const e=weatherEligibility(month,flags)
 if(!Array.isArray(draws)||draws.length!==Number(!!e.kind))throw RangeError('weather draws: exact arity')
 if(!e.kind)return {...e,event:null,calls:[]}
 const v=draws[0]
 if(!Number.isInteger(v)||v<1||v>4)throw RangeError('weather draw range [1,4]')
 return {...e,event:v===4?e.kind:null,calls:[{ordinal:1,site:selectors[e.kind],lo:1,hi:4,value:v}]}
}
// Apply a confirmed event. Do not invent a random result when a trace supplies none.
function applyWeatherEvent(s,e){
 if(!e)return {...s}
 if(e.kind!=='heat'&&e.kind!=='cold')throw RangeError('weather event')
 if(!Number.isInteger(s.stamina)||s.stamina<0)throw RangeError('weather stamina')
 const needed=e.kind==='heat'?'summer':'winter'
 if(!['ordinary','summer','winter'].includes(e.outfit))throw RangeError('weather attire')
 if(e.outfit!==needed&&e.ownsMatching!==false)throw Error('resolve original outfit-change prompt first')
 const loss=e.outfit===needed?0:Math.trunc(s.stamina/3)
 return {...s,stamina:s.stamina-loss,weather:{kind:e.kind,outfit:e.outfit,loss},
  usedHeat:e.kind==='heat'||!!s.usedHeat,usedCold:e.kind==='cold'||!!s.usedCold}
}
module.exports={weatherEligibility,weatherLottery,applyWeatherEvent}

},
"./wallet.cjs":function(module,exports,require){
'use strict'
// Golden PM2 Win16 wallet primitives. Amount is a signed 16-bit word; balance
// is the signed result of 32-bit guest arithmetic. Read-only GNX stays separate.
function signedWalletBalance(value){
 if(!Number.isSafeInteger(value)||value< -2147483648||value>4294967295)throw RangeError('wallet balance word pair')
 return value|0
}
function signedWalletAmount(value){
 if(!Number.isSafeInteger(value)||value< -32768||value>65535)throw RangeError('wallet argument word')
 return value<<16>>16
}
function moveWallet(balance,amount,direction){
 return (signedWalletBalance(balance)+direction*signedWalletAmount(amount))|0
}
function creditWallet(balance,amount){return Math.min(99999,moveWallet(balance,amount,1))}
function debitWalletFloor(balance,amount){return Math.max(0,moveWallet(balance,amount,-1))}
function debitWalletRaw(balance,amount){return moveWallet(balance,amount,-1)}
module.exports={creditWallet,debitWalletFloor,debitWalletRaw}

},
"./win16-width.cjs":function(module,exports,require){
'use strict';
// Match guest word stores and signed reads; choose the width at the original instruction.
const u16 = value => value & 0xffff;
const i16 = value => (value << 16) >> 16;
const add16 = (a,b) => i16(i16(a)+i16(b));
const sub16 = (a,b) => i16(i16(a)-i16(b));
const clampSigned16 = (value,min,max) => Math.max(min,Math.min(max,i16(value)));
// 119:0F06 sign-extends each operand, multiplies as a signed doubleword
// and truncates division toward zero. Caller stores only the low result word.
const percentLong16 = (value,percent) => i16(Math.trunc(i16(value)*i16(percent)/100));
// 113:1E97 (wage tier) and 13:0E0C (martial variation) discard DX
// with CWD before dividing. This is intentionally not interchangeable.
const percentLow16 = (value,percent) => i16(Math.trunc(i16(i16(value)*i16(percent))/100));
module.exports={i16,u16,add16,sub16,clampSigned16,percentLong16,percentLow16};

},
"./butler-ending.cjs":function(module,exports,require){
'use strict';
const {i16,u16}=require('./win16-width.cjs');
const consolationButlerRelationship=(wins,relationship)=>i16(wins)<=0?u16(Math.min(100,i16(relationship+5))):relationship;
const butlerMarriageEligible=({relationship,charm,sense})=>i16(relationship)===100&&i16(charm)>=200&&i16(sense)>=250;
// 86:1145–116A: the officer is the first marriage candidate.
const officerMarriageEligible=({relationship,charm,temperament,moral,sin})=>
 i16(relationship)>=90&&i16(charm)>=200&&i16(temperament)>=250&&i16(moral)>=30&&i16(sin)<100;
// Receives already-evaluated eligibility flags in original priority order (IDs 1–5).
function marriageCandidateOrder(flags){
 if(!Array.isArray(flags)||flags.length!==5)throw new RangeError('five candidate flags required');
 const f=flags.flatMap((x,i)=>x?[i+1]:[]);
 return {primary:f[0]??0,alternative:f[1]??0};
}
// 86:1170 / 11E7 / 1215. Compare signed 16-bit words, including the doubled thresholds.
function parentMarriageEligible({relationship,intelligence,temperament,charm,moral,faith,sin}){
 const m=i16(moral),f=i16(faith),threshold=i16(2*Math.max(m,f));
 return i16(relationship)===100&&m>=100&&f>=100&&i16(sin)<100&&
  [intelligence,temperament,charm].every(v=>i16(v)>=threshold);
}
const demonMarriageEligible=({bargains,charm,temperament,moral,sin})=>
 i16(bargains)>0&&i16(charm)>=300&&i16(temperament)>=200&&i16(sin)>=i16(2*i16(moral));
const dragonMarriageEligible=accepted=>i16(accepted)!==0;
const spouses=Object.freeze(['','青年武官（王子）','養父','管家','魔王路西弗','龍族青年']);
const marriageStyle=Object.freeze([1,2,3,2,3,2,1,2,1,1]);
const marriageLines=Object.freeze([null,[0xc71,0xce4,0xd43],[0xdb4,0xe1f,0xe98],[0xf09,0xf86,0xfdd],[0x1036,0x109d,0x1124],[0x11ab,0x11f8,0x124d]]);
function marriageCandidates(s){
 const flags=[
  officerMarriageEligible({...s,relationship:s.officerRelation}),
  parentMarriageEligible({...s,relationship:s.familyRelation}),
  butlerMarriageEligible({...s,relationship:s.butler}),
  demonMarriageEligible({...s,bargains:s.demonBargains}),
  dragonMarriageEligible(s.dragonBetrothed?1:0)
 ];
 return {...marriageCandidateOrder(flags),flags};
}
function marriageScore(primary){
 return primary===1?200:primary===4?-200:0;
}
const dragonProposalGate=s=>i16(s.age)>=16&&!!s.westDragonCleared&&i16(s.westElderAffinity)>=2&&!s.dragonProposalDone;
// 14:15F6–1619. Coordinates are the original foot tile checked after choosing to camp.
const demonBanquetGate=(x,y,seen)=>!seen&&Number.isInteger(x)&&Number.isInteger(y)&&x>=77&&x<=91&&y>=61&&y<=72;
const demonBoonStats=Object.freeze(['stamina','strength','intelligence','temperament','charm']);
module.exports={consolationButlerRelationship,butlerMarriageEligible,officerMarriageEligible,parentMarriageEligible,demonMarriageEligible,
 dragonMarriageEligible,marriageCandidateOrder,marriageCandidates,marriageScore,marriageStyle,marriageLines,spouses,
 dragonProposalGate,demonBanquetGate,demonBoonStats};

},
"./martial-full-bracket.cjs":function(module,exports,require){
'use strict'
const {next,scale}=require('./core.cjs')
const sword=Object.freeze({name:'恩賜之劍',attack:12,temperament:50})
const i16=n=>(n<<16)>>16
const openBracket=(seed,selector=0)=>{
 let state=seed>>>0
 const slots=Array.from({length:16},(_,i)=>i+1)
 for(let i=0;i<40;i++){
  const a=scale(state=next(state),1,16)-1
  const b=scale(state=next(state),1,16)-1
  ;[slots[a],slots[b]]=[slots[b],slots[a]]
 }
 if(selector===1||selector===2)slots[slots.indexOf(1)^1]=16+selector
 return {slots,state,draws:80}
}
const opponentEvent=id=>{
 if(!Number.isInteger(id)||id<2||id>18)throw new RangeError('unknown martial opponent')
 return 0x5c+id
}
const stagePairs=entrants=>{
 if(!Array.isArray(entrants)||![2,4,8,16].includes(entrants.length)||new Set(entrants).size!==entrants.length)throw new RangeError('invalid martial stage entrants')
 return Array.from({length:entrants.length/2},(_,i)=>entrants.slice(2*i,2*i+2))
}
const recordStage=(entrants,winners)=>{
 const pairs=stagePairs(entrants)
 if(!Array.isArray(winners)||winners.length!==pairs.length||pairs.some((pair,i)=>!pair.includes(winners[i])))throw new RangeError('invalid martial stage winners')
 return {nextEntrants:[...winners],placement:pairs.length===1?{champion:winners[0],runnerUp:pairs[0].find(id=>id!==winners[0])}:null}
}
const {creditWallet:addGold}=require('./wallet.cjs')
const {consolationButlerRelationship}=require('./butler-ending.cjs')
function matchPurse({gold,won,playerWarrior,playerMagic,opponentWarrior,opponentMagic}){
 const bonus=won ? Math.min(300,Math.max(0,...[playerWarrior,playerMagic,opponentWarrior,opponentMagic].map(i16))) : 0
 return {bonus,gold:won?addGold(gold,bonus):gold,victoriesAdded:won?1:0}
}
function ceremony({gold,champion,runnerUp,physicalDamage,magicDamage,warrior,magic,wins=0,bagSpace=false,noWinsField=0}){
 const place=champion===1 ? 1 : runnerUp===1 ? 2 : null
 const bonus=place===1?3000:place===2?1000:0
 const value=place===1?20:place===2?10:0
 const physical=i16(physicalDamage)>i16(magicDamage) || (i16(physicalDamage)===i16(magicDamage)&&i16(warrior)>=i16(magic))
 return {place,bonus,gold:place===null?gold:addGold(gold,bonus),warrior:(warrior+(physical?value:0))&65535,
  magic:(magic+(!physical?value:0))&65535,item:place===1&&bagSpace?sword:null,
  noWinsField:place===null?consolationButlerRelationship(wins,noWinsField):noWinsField}
}
module.exports={openBracket,opponentEvent,stagePairs,recordStage,matchPurse,ceremony}

},
"./martial-npc-battle.cjs":function(module,exports,require){
'use strict'
const {next}=require('./core.cjs')
const {initializeHarvestOpponent}=require('./harvest-initialize.cjs')
const i16=n=>(n<<16)>>16
const u16=n=>n&65535
function fighterForNpc(id,rivalWords){
 const w=initializeHarvestOpponent({date:{year:1211,month:10,day:1},opponentId:id,rivalWords}).combatWords
 return {id,hp:w['9CDB'],mp:w['9CDD'],will:w['9CD5'],skill:w['9CC3'],attack:w['9CC5'],defense:w['9CC7'],
  magicSkill:w['9CCF'],magicAttack:w['9CD1'],magicDefense:w['9CD3'],crit:w['9CD9'],escapeChance:id===10?999:w['9CD7']}
}
function simulateNpcBout({left,right,seed,leftCritScratch,maxRounds=65536,trace=false}){
 if(!Number.isInteger(leftCritScratch))throw new TypeError('carry original DS:9CA1 into every NPC bout')
 const fighters=[{...left},{...right}], actions=[], seeds=[]
 let state=seed>>>0,count=0,result=0,rounds=0
 const rand=(lo,hi)=>{
  state=next(state);count++
  if(trace)seeds.push(state)
  const raw=(state>>>16)&32767
  return i16(lo+Math.trunc(raw*i16(hi-lo+1)/32768))
 }
 const jitter=(value,percent)=>{
  const x=i16(value)
  const spread=Math.trunc(i16(x*2*percent)/100)
  return Math.max(0,i16(rand(0,spread)-Math.trunc(spread/2)+x))
 }
 const chooseMagic=f=>{
  const denom=i16(f.hp+f.mp)
  const chance=denom===0?100:i16(Math.trunc(100*i16(f.mp)/denom))
  return chance>=rand(1,100)&&i16(f.mp)>=10
 }
 for(;rounds<maxRounds && !result;rounds++){
  for(let side=0;side<2 && !result;side++){
   const a=fighters[side],b=fighters[side^1]
   const magic=chooseMagic(a)
   if(magic)a.mp=Math.max(0,i16(a.mp-10))
   const atk=jitter(magic?a.magicSkill:a.skill,30)
   const def=jitter(magic?b.magicSkill:b.skill,30)
   const hit=atk>def
   let damage=1,crit=false
   if(hit){
    damage=i16(jitter(magic?a.magicAttack:a.attack,20)-i16(magic?b.magicDefense:b.defense))
    if(damage<0)damage=1
    crit=i16(side===0?leftCritScratch:a.crit)>=rand(1,100)
    if(crit)damage=i16(damage*3)
   }
   damage=Math.max(2,damage)
   b.hp=i16(b.hp-damage)
   if(b.hp<=0){b.hp=0;result=side===0?1:2}
   else{
    b.will=i16(b.will-damage)
    if(b.will<=0){
     b.will=0
     if(rand(1,30)<=10){
      if(side===0)result=4
      else if(i16(a.escapeChance)>=rand(1,100))result=3
     }
    }
   }
   if(trace)actions.push({side:side+1,magic,atk,def,hit,crit,damage,hp:b.hp,will:b.will,result,count})
  }
 }
 if(!result)throw new Error('NPC numeric simulation exceeded lab round limit')
 const winnerSide=(result===1||result===4)?1:2
 return {result,winnerSide,winnerId:fighters[winnerSide-1].id,seed:state,drawCount:count,rounds,
  final:fighters.map(({hp,mp,will})=>[hp,mp,will]),...(trace?{seeds,actions}:{})}
}
module.exports={fighterForNpc,simulateNpcBout}

},
"./martial-battle.cjs":function(module,exports,require){
'use strict';
// Martial tournament only. Scope: ordinary nonnegative in-game stats; not other battle engines.
const {i16,u16,percentLow16}=require('./win16-width.cjs');
const div = (x, y) => Math.trunc(x / y);
function simulateMartialBattle(input, choose, nextRaw, observe) {
  const q = {...input, result: 0, winner: 0, turnIndex: 0};
  const stages = [], draws = [], answers = [];
  const snap = type => {const frame={type,...q};stages.push(frame);observe?.(frame);};
  const range = (lo, hi) => {
    const raw = nextRaw();
    if (!Number.isInteger(raw) || raw < 0 || raw > 32767) throw new RangeError('invalid game draw');
    draws.push({round:q.turnIndex,raw});
    return lo + Math.trunc(raw * i16(hi - lo + 1) / 32768);
  };
  const variation = (value,pct) => {
    // 13:0E25 CWD discards the high product word before signed division.
    const span = percentLow16(value,pct*2);
    return Math.max(0,i16(range(0,span) - div(span,2) + i16(value)));
  };
  const hit = (atkSkill, defSkill, critRate, attack, armor, isPlayer) => {
    q.scoreA = variation(atkSkill,30); q.scoreB = variation(defSkill,30);
    q.hitFlag = q.scoreA > q.scoreB ? 1 : 2;
    const crit = critRate >= range(1,100);
    q[isPlayer ? 'criticalP' : 'criticalE'] = +crit;
    const difference = i16(variation(attack,20) - i16(armor));
    const damage = difference < 0 ? 1 : difference; // exact zero remains zero
    q.blocked = +(difference < 0);
    q.pDamage = q.eDamage = damage;
    if (q.hitFlag !== 1) return;
    const amount = i16(damage * (crit ? 3 : 1));
    q[isPlayer ? 'pDamage' : 'eDamage'] = u16(amount);
    if (isPlayer) {
      const counter = q.pAction === 1 ? 'physicalTotal' : 'magicTotal';
      q[counter] = u16(q[counter] + amount);
    }
    const hp = isPlayer ? 'eHp' : 'hp', will = isPlayer ? 'eWill' : 'will';
    q[hp] = Math.max(0,i16(q[hp] - amount));
    if (q[hp] === 0) q.result = isPlayer ? 1 : 2;
    else {
      q[will] = Math.max(0,i16(q[will] - amount));
      if (q[will] === 0) q.result = isPlayer ? 4 : 3;
    }
  };
  q.playerCritRate = q.pCritFlag === 0 ? 3 : 6;
  for (;;) {
    snap('playerStart');
    let pick; do {
      pick = choose(q.turnIndex,{hp:q.hp,mp:q.mp,will:q.will,opponentHp:q.eHp,opponentMp:q.eMp,opponentWill:q.eWill});
      if (pick !== 0 && pick !== 1) throw new RangeError('invalid action');
      answers.push({round:q.turnIndex,choice:pick});
    } while (pick === 1 && q.mp < 10);
    q.pAction = pick + 1;
    snap('pChoice'); // after original inc, before its stores have different staging
    if (pick === 0) hit(q.pSkill,q.eSkill,q.playerCritRate,q.pAtk,q.eDef,true);
    else {
      if (!q.freePlayerMagic) q.mp -= 10;
      hit(q.pMSkill,q.eMSkill,q.playerCritRate,q.pMAtk,q.eMDef,true);
    }
    snap('drawPanel');
    if (q.result) break;
    snap('enemyStart');
    const denominator = i16(q.eHp + q.eMp);
    const ratio = denominator === 0 ? 100 : div(q.eMp * 100, denominator);
    const eMagic = ratio >= range(1,100) && q.eMp >= 10;
    q.eAction = eMagic ? 2 : 1;
    snap('eChoice');
    if (eMagic) {
      q.eMp -= 10;
      hit(q.eMSkill,q.pMSkill,q.eCrit,q.eMAtk,q.pMDef,false);
    } else {
      hit(q.eSkill,q.pSkill,q.eCrit,q.eAtk,q.pDef,false);
    }
    snap('drawPanel');
    if (q.result) break;
    snap('nextTurn');
    q.turnIndex++;
    if (q.turnIndex >= 10) break;
  }
  snap('endTurns');
  q.winner = q.result === 0 ? (q.hp >= q.eHp ? 1 : 2) : ([1,4].includes(q.result) ? 1 : 2);
  snap('winner');
  return {output:q,stages,draws,answers};
}
module.exports = {simulateMartialBattle};

},
"./martial-tournament.cjs":function(module,exports,require){
'use strict';
const {openBracket,stagePairs,recordStage,matchPurse,ceremony}=require('./martial-full-bracket.cjs');
const {fighterForNpc,simulateNpcBout}=require('./martial-npc-battle.cjs');
const {simulateMartialBattle}=require('./martial-battle.cjs');
const {next}=require('./core.cjs');
const {i16}=require('./win16-width.cjs');

function simulateMartialTournament({seed,selector=0,rivalWords,player,choose,observe,priorNpcCritScratch=0}){
 if(typeof choose!=='function')throw new TypeError('player strategy/choices required');
 if(!Number.isInteger(priorNpcCritScratch))throw new TypeError('invalid persisted NPC critical scratch');
 const open=openBracket(seed,selector);
 let entrants=open.slots, state=open.state, scratch=priorNpcCritScratch, placement;
 let gold=player.gold, wins=0, physicalTotal=0, magicTotal=0, npcDraws=0, playerDraws=0;
 const stages=[];
 const raw=()=>{state=next(state);playerDraws++;return (state>>>16)&32767;};
 for(let stage=1;stage<=4;stage++){
  const games=stagePairs(entrants).map((ids,i)=>{
   const [left,right]=ids, pairNumber=i+1, before=state;
   if(left!==1&&right!==1){
    const n=simulateNpcBout({left:fighterForNpc(left,rivalWords),right:fighterForNpc(right,rivalWords),seed:state,leftCritScratch:scratch});
    state=n.seed;npcDraws+=n.drawCount;
    return {ids,pairNumber,kind:'npc',winner:n.winnerId,draws:n.drawCount,seedBefore:before,seedAfter:state,result:n.result};
   }
   const id=left===1?right:left, opp=fighterForNpc(id,rivalWords);
   const start={...player,physicalTotal,magicTotal,eHp:opp.hp,eMp:opp.mp,eWill:opp.will,eSkill:opp.skill,
    eAtk:opp.attack,eDef:opp.defense,eMSkill:opp.magicSkill,eMAtk:opp.magicAttack,eMDef:opp.magicDefense,eCrit:opp.crit};
   let repeat=0,lastTurn=-1;
   const duel=simulateMartialBattle(start,(turn,roundState)=>{
    repeat=turn===lastTurn?repeat+1:0;lastTurn=turn;
    if(repeat>32)throw new Error('player strategy repeated an unavailable move');
    return choose({stage,pairNumber,opponent:id,turn,...roundState});
   },raw,observe?frame=>observe({stage,pairNumber,opponent:id,frame}):undefined);
   const q=duel.output;
   scratch=q.playerCritRate;
   physicalTotal=q.physicalTotal;magicTotal=q.magicTotal;
   const won=q.winner===1;
   const pay=matchPurse({gold,won,playerWarrior:player.warrior,playerMagic:player.magic,opponentWarrior:i16(opp.skill+opp.attack+opp.defense),opponentMagic:i16(opp.magicSkill+opp.magicAttack+opp.magicDefense)});
   gold=pay.gold;wins+=pay.victoriesAdded;
   return {ids,pairNumber,kind:'player',opponent:id,winner:won?1:id,draws:duel.draws.length,seedBefore:before,seedAfter:state,result:q.result,bonus:pay.bonus};
  });
  const step=recordStage(entrants,games.map(g=>g.winner));
  entrants=step.nextEntrants;placement=step.placement;
  stages.push({stage,games});
 }
 const result=ceremony({...placement,gold,wins,physicalDamage:physicalTotal,magicDamage:magicTotal,warrior:player.warrior,magic:player.magic,
  bagSpace:player.bagSpace,noWinsField:player.butlerRelation});
 return {initial:open.slots,stages,placement,seed:state,leftCritScratch:scratch,wins,npcDraws,playerDraws,physicalTotal,magicTotal,award:result};
}
module.exports={simulateMartialTournament};

},
"./harvest-initialize.cjs":function(module,exports,require){
'use strict'
// The source words are the current in-memory rival data, not a GNX file read.
const fixed=require('./harvest-fixed-fighters.json')
const fields=Object.freeze(['9CDB','9CDD','9CD5','9CC3','9CC5','9CC7','9CD9','9CCF','9CD1','9CD3','9CD7'])
const sourceFor=id=>Array.from({length:9},(_,i)=>((id===17?0x8ae5:0x8af7)+2*i).toString(16).toUpperCase())
function initializeHarvestOpponent({date,opponentId,rivalWords,ratingAsOf=null}){
 if(!Number.isInteger(date?.year)||date.month!==10||date.day!==1)throw RangeError('harvest martial opening takes place October 1')
 if(!Number.isInteger(opponentId)||opponentId<2||opponentId>18)throw RangeError('unknown festival opponent')
 let values,source
 if(opponentId<=16){values=fixed[opponentId];source={kind:'fixed-entry'}}
 else{
  const cols=sourceFor(opponentId)
  values=cols.map(k=>{
   const x=rivalWords?.[k]
   if(!Number.isInteger(x)||x<0||x>65535)throw RangeError('missing or invalid original rival field '+k)
   return x
  })
  values.splice(6,0,opponentId===17?15:10)
  values.push(9999)
  source={kind:'current-rival-words',fields:cols,ratingAsOf}
 }
 return {date:{...date},opponentId,source,combatWords:Object.fromEntries(fields.map((k,i)=>[k,values[i]]))}
}
module.exports={initializeHarvestOpponent}

},
"./startup-zodiac.json":function(module){module.exports={
  "evidence": "original startup instructions in isolation; two native app checkpoints",
  "scope": "classification and 19 table outputs, not other startup events or later growth",
  "nativeConfirmed": [
    {
      "birth": [
        1,
        2
      ],
      "sign": 9,
      "planet": 6,
      "traits": {
        "stamina": 25,
        "strength": 20,
        "intelligence": 17,
        "temperament": 15,
        "charm": 10,
        "moral": 38,
        "faith": 20,
        "sense": 13,
        "fightHidden": 15,
        "swordHidden": 2,
        "magicHidden": 15,
        "magicPowerHidden": 8,
        "magicDefenseHidden": 5,
        "mannerHidden": 20,
        "art": 10,
        "conversationHidden": 11,
        "cookingHidden": 19,
        "cleaningHidden": 22,
        "serviceHidden": 28
      }
    },
    {
      "birth": [
        5,
        21
      ],
      "sign": 2,
      "planet": 3,
      "traits": {
        "stamina": 19,
        "strength": 18,
        "intelligence": 36,
        "temperament": 14,
        "charm": 14,
        "moral": 7,
        "faith": 10,
        "sense": 35,
        "fightHidden": 14,
        "swordHidden": 2,
        "magicHidden": 18,
        "magicPowerHidden": 19,
        "magicDefenseHidden": 15,
        "mannerHidden": 10,
        "art": 25,
        "conversationHidden": 30,
        "cookingHidden": 8,
        "cleaningHidden": 10,
        "serviceHidden": 11
      }
    }
  ],
  "bands": [
    {
      "starts": [
        1,
        1
      ],
      "sign": 9,
      "planet": 6
    },
    {
      "starts": [
        1,
        20
      ],
      "sign": 10,
      "planet": 7
    },
    {
      "starts": [
        2,
        19
      ],
      "sign": 11,
      "planet": 8
    },
    {
      "starts": [
        3,
        21
      ],
      "sign": 0,
      "planet": 2
    },
    {
      "starts": [
        4,
        20
      ],
      "sign": 1,
      "planet": 5
    },
    {
      "starts": [
        5,
        21
      ],
      "sign": 2,
      "planet": 3
    },
    {
      "starts": [
        6,
        22
      ],
      "sign": 3,
      "planet": 1
    },
    {
      "starts": [
        7,
        23
      ],
      "sign": 4,
      "planet": 0
    },
    {
      "starts": [
        8,
        23
      ],
      "sign": 5,
      "planet": 3
    },
    {
      "starts": [
        9,
        23
      ],
      "sign": 6,
      "planet": 5
    },
    {
      "starts": [
        10,
        24
      ],
      "sign": 7,
      "planet": 9
    },
    {
      "starts": [
        11,
        23
      ],
      "sign": 8,
      "planet": 4
    },
    {
      "starts": [
        12,
        22
      ],
      "sign": 9,
      "planet": 6
    }
  ],
  "profiles": [
    {
      "stamina": 45,
      "strength": 45,
      "intelligence": 13,
      "temperament": 10,
      "charm": 7,
      "moral": 14,
      "faith": 21,
      "sense": 6,
      "fightHidden": 38,
      "swordHidden": 5,
      "magicHidden": 8,
      "magicPowerHidden": 14,
      "magicDefenseHidden": 10,
      "mannerHidden": 10,
      "art": 15,
      "conversationHidden": 10,
      "cookingHidden": 18,
      "cleaningHidden": 18,
      "serviceHidden": 4
    },
    {
      "stamina": 33,
      "strength": 28,
      "intelligence": 23,
      "temperament": 25,
      "charm": 24,
      "moral": 32,
      "faith": 20,
      "sense": 19,
      "fightHidden": 10,
      "swordHidden": 3,
      "magicHidden": 17,
      "magicPowerHidden": 18,
      "magicDefenseHidden": 25,
      "mannerHidden": 21,
      "art": 20,
      "conversationHidden": 8,
      "cookingHidden": 19,
      "cleaningHidden": 16,
      "serviceHidden": 23
    },
    {
      "stamina": 19,
      "strength": 18,
      "intelligence": 36,
      "temperament": 14,
      "charm": 14,
      "moral": 7,
      "faith": 10,
      "sense": 35,
      "fightHidden": 14,
      "swordHidden": 2,
      "magicHidden": 18,
      "magicPowerHidden": 19,
      "magicDefenseHidden": 15,
      "mannerHidden": 10,
      "art": 25,
      "conversationHidden": 30,
      "cookingHidden": 8,
      "cleaningHidden": 10,
      "serviceHidden": 11
    },
    {
      "stamina": 18,
      "strength": 18,
      "intelligence": 24,
      "temperament": 29,
      "charm": 33,
      "moral": 25,
      "faith": 30,
      "sense": 33,
      "fightHidden": 15,
      "swordHidden": 2,
      "magicHidden": 24,
      "magicPowerHidden": 28,
      "magicDefenseHidden": 23,
      "mannerHidden": 17,
      "art": 20,
      "conversationHidden": 20,
      "cookingHidden": 17,
      "cleaningHidden": 20,
      "serviceHidden": 17
    },
    {
      "stamina": 50,
      "strength": 50,
      "intelligence": 7,
      "temperament": 42,
      "charm": 18,
      "moral": 23,
      "faith": 10,
      "sense": 9,
      "fightHidden": 32,
      "swordHidden": 5,
      "magicHidden": 2,
      "magicPowerHidden": 6,
      "magicDefenseHidden": 8,
      "mannerHidden": 15,
      "art": 8,
      "conversationHidden": 15,
      "cookingHidden": 7,
      "cleaningHidden": 9,
      "serviceHidden": 2
    },
    {
      "stamina": 14,
      "strength": 5,
      "intelligence": 28,
      "temperament": 45,
      "charm": 30,
      "moral": 32,
      "faith": 35,
      "sense": 31,
      "fightHidden": 7,
      "swordHidden": 1,
      "magicHidden": 15,
      "magicPowerHidden": 18,
      "magicDefenseHidden": 32,
      "mannerHidden": 25,
      "art": 18,
      "conversationHidden": 15,
      "cookingHidden": 29,
      "cleaningHidden": 30,
      "serviceHidden": 30
    },
    {
      "stamina": 25,
      "strength": 22,
      "intelligence": 30,
      "temperament": 24,
      "charm": 20,
      "moral": 20,
      "faith": 21,
      "sense": 26,
      "fightHidden": 14,
      "swordHidden": 2,
      "magicHidden": 13,
      "magicPowerHidden": 14,
      "magicDefenseHidden": 15,
      "mannerHidden": 18,
      "art": 18,
      "conversationHidden": 28,
      "cookingHidden": 16,
      "cleaningHidden": 15,
      "serviceHidden": 15
    },
    {
      "stamina": 28,
      "strength": 20,
      "intelligence": 22,
      "temperament": 9,
      "charm": 42,
      "moral": 10,
      "faith": 27,
      "sense": 39,
      "fightHidden": 10,
      "swordHidden": 2,
      "magicHidden": 30,
      "magicPowerHidden": 30,
      "magicDefenseHidden": 20,
      "mannerHidden": 14,
      "art": 21,
      "conversationHidden": 4,
      "cookingHidden": 12,
      "cleaningHidden": 11,
      "serviceHidden": 8
    },
    {
      "stamina": 38,
      "strength": 35,
      "intelligence": 24,
      "temperament": 23,
      "charm": 11,
      "moral": 10,
      "faith": 12,
      "sense": 20,
      "fightHidden": 19,
      "swordHidden": 4,
      "magicHidden": 19,
      "magicPowerHidden": 12,
      "magicDefenseHidden": 12,
      "mannerHidden": 8,
      "art": 16,
      "conversationHidden": 13,
      "cookingHidden": 21,
      "cleaningHidden": 13,
      "serviceHidden": 10
    },
    {
      "stamina": 25,
      "strength": 20,
      "intelligence": 17,
      "temperament": 15,
      "charm": 10,
      "moral": 38,
      "faith": 20,
      "sense": 13,
      "fightHidden": 15,
      "swordHidden": 2,
      "magicHidden": 15,
      "magicPowerHidden": 8,
      "magicDefenseHidden": 5,
      "mannerHidden": 20,
      "art": 10,
      "conversationHidden": 11,
      "cookingHidden": 19,
      "cleaningHidden": 22,
      "serviceHidden": 28
    },
    {
      "stamina": 17,
      "strength": 18,
      "intelligence": 42,
      "temperament": 12,
      "charm": 10,
      "moral": 13,
      "faith": 8,
      "sense": 28,
      "fightHidden": 15,
      "swordHidden": 2,
      "magicHidden": 15,
      "magicPowerHidden": 12,
      "magicDefenseHidden": 23,
      "mannerHidden": 11,
      "art": 22,
      "conversationHidden": 22,
      "cookingHidden": 15,
      "cleaningHidden": 23,
      "serviceHidden": 6
    },
    {
      "stamina": 16,
      "strength": 15,
      "intelligence": 15,
      "temperament": 32,
      "charm": 31,
      "moral": 24,
      "faith": 30,
      "sense": 45,
      "fightHidden": 10,
      "swordHidden": 2,
      "magicHidden": 18,
      "magicPowerHidden": 20,
      "magicDefenseHidden": 18,
      "mannerHidden": 24,
      "art": 20,
      "conversationHidden": 15,
      "cookingHidden": 16,
      "cleaningHidden": 14,
      "serviceHidden": 18
    }
  ],
  "cases": {
    "base": {
      "birth": [
        5,
        21
      ],
      "sign": 2,
      "planet": 3,
      "traits": {
        "stamina": 19,
        "strength": 18,
        "intelligence": 36,
        "temperament": 14,
        "charm": 14,
        "moral": 7,
        "faith": 10,
        "sense": 35,
        "fightHidden": 14,
        "swordHidden": 2,
        "magicHidden": 18,
        "magicPowerHidden": 19,
        "magicDefenseHidden": 15,
        "mannerHidden": 10,
        "art": 25,
        "conversationHidden": 30,
        "cookingHidden": 8,
        "cleaningHidden": 10,
        "serviceHidden": 11
      }
    },
    "same-sign-5-22": {
      "birth": [
        5,
        22
      ],
      "sign": 2,
      "planet": 3,
      "traits": {
        "stamina": 19,
        "strength": 18,
        "intelligence": 36,
        "temperament": 14,
        "charm": 14,
        "moral": 7,
        "faith": 10,
        "sense": 35,
        "fightHidden": 14,
        "swordHidden": 2,
        "magicHidden": 18,
        "magicPowerHidden": 19,
        "magicDefenseHidden": 15,
        "mannerHidden": 10,
        "art": 25,
        "conversationHidden": 30,
        "cookingHidden": 8,
        "cleaningHidden": 10,
        "serviceHidden": 11
      }
    },
    "before-boundary-5-20": {
      "birth": [
        5,
        20
      ],
      "sign": 1,
      "planet": 5,
      "traits": {
        "stamina": 33,
        "strength": 28,
        "intelligence": 23,
        "temperament": 25,
        "charm": 24,
        "moral": 32,
        "faith": 20,
        "sense": 19,
        "fightHidden": 10,
        "swordHidden": 3,
        "magicHidden": 17,
        "magicPowerHidden": 18,
        "magicDefenseHidden": 25,
        "mannerHidden": 21,
        "art": 20,
        "conversationHidden": 8,
        "cookingHidden": 19,
        "cleaningHidden": 16,
        "serviceHidden": 23
      }
    },
    "same-sign-6-21": {
      "birth": [
        6,
        21
      ],
      "sign": 2,
      "planet": 3,
      "traits": {
        "stamina": 19,
        "strength": 18,
        "intelligence": 36,
        "temperament": 14,
        "charm": 14,
        "moral": 7,
        "faith": 10,
        "sense": 35,
        "fightHidden": 14,
        "swordHidden": 2,
        "magicHidden": 18,
        "magicPowerHidden": 19,
        "magicDefenseHidden": 15,
        "mannerHidden": 10,
        "art": 25,
        "conversationHidden": 30,
        "cookingHidden": 8,
        "cleaningHidden": 10,
        "serviceHidden": 11
      }
    },
    "after-boundary-6-22": {
      "birth": [
        6,
        22
      ],
      "sign": 3,
      "planet": 1,
      "traits": {
        "stamina": 18,
        "strength": 18,
        "intelligence": 24,
        "temperament": 29,
        "charm": 33,
        "moral": 25,
        "faith": 30,
        "sense": 33,
        "fightHidden": 15,
        "swordHidden": 2,
        "magicHidden": 24,
        "magicPowerHidden": 28,
        "magicDefenseHidden": 23,
        "mannerHidden": 17,
        "art": 20,
        "conversationHidden": 20,
        "cookingHidden": 17,
        "cleaningHidden": 20,
        "serviceHidden": 17
      }
    },
    "parent-age-only": {
      "birth": [
        5,
        21
      ],
      "sign": 2,
      "planet": 3,
      "traits": {
        "stamina": 19,
        "strength": 18,
        "intelligence": 36,
        "temperament": 14,
        "charm": 14,
        "moral": 7,
        "faith": 10,
        "sense": 35,
        "fightHidden": 14,
        "swordHidden": 2,
        "magicHidden": 18,
        "magicPowerHidden": 19,
        "magicDefenseHidden": 15,
        "mannerHidden": 10,
        "art": 25,
        "conversationHidden": 30,
        "cookingHidden": 8,
        "cleaningHidden": 10,
        "serviceHidden": 11
      }
    },
    "blood-only": {
      "birth": [
        5,
        21
      ],
      "sign": 2,
      "planet": 3,
      "traits": {
        "stamina": 19,
        "strength": 18,
        "intelligence": 36,
        "temperament": 14,
        "charm": 14,
        "moral": 7,
        "faith": 10,
        "sense": 35,
        "fightHidden": 14,
        "swordHidden": 2,
        "magicHidden": 18,
        "magicPowerHidden": 19,
        "magicDefenseHidden": 15,
        "mannerHidden": 10,
        "art": 25,
        "conversationHidden": 30,
        "cookingHidden": 8,
        "cleaningHidden": 10,
        "serviceHidden": 11
      }
    },
    "names-only": {
      "birth": [
        5,
        21
      ],
      "sign": 2,
      "planet": 3,
      "traits": {
        "stamina": 19,
        "strength": 18,
        "intelligence": 36,
        "temperament": 14,
        "charm": 14,
        "moral": 7,
        "faith": 10,
        "sense": 35,
        "fightHidden": 14,
        "swordHidden": 2,
        "magicHidden": 18,
        "magicPowerHidden": 19,
        "magicDefenseHidden": 15,
        "mannerHidden": 10,
        "art": 25,
        "conversationHidden": 30,
        "cookingHidden": 8,
        "cleaningHidden": 10,
        "serviceHidden": 11
      }
    },
    "parent-birthday-only": {
      "birth": [
        5,
        21
      ],
      "sign": 2,
      "planet": 3,
      "traits": {
        "stamina": 19,
        "strength": 18,
        "intelligence": 36,
        "temperament": 14,
        "charm": 14,
        "moral": 7,
        "faith": 10,
        "sense": 35,
        "fightHidden": 14,
        "swordHidden": 2,
        "magicHidden": 18,
        "magicPowerHidden": 19,
        "magicDefenseHidden": 15,
        "mannerHidden": 10,
        "art": 25,
        "conversationHidden": 30,
        "cookingHidden": 8,
        "cleaningHidden": 10,
        "serviceHidden": 11
      }
    },
    "birthday-blood": {
      "birth": [
        5,
        20
      ],
      "sign": 1,
      "planet": 5,
      "traits": {
        "stamina": 33,
        "strength": 28,
        "intelligence": 23,
        "temperament": 25,
        "charm": 24,
        "moral": 32,
        "faith": 20,
        "sense": 19,
        "fightHidden": 10,
        "swordHidden": 3,
        "magicHidden": 17,
        "magicPowerHidden": 18,
        "magicDefenseHidden": 25,
        "mannerHidden": 21,
        "art": 20,
        "conversationHidden": 8,
        "cookingHidden": 19,
        "cleaningHidden": 16,
        "serviceHidden": 23
      }
    }
  },
  "birthdayDays": 366
}
; },
"./harvest-fixed-fighters.json":function(module){module.exports={
  "2": [
    245,
    0,
    230,
    67,
    58,
    41,
    0,
    0,
    0,
    10,
    9999
  ],
  "3": [
    611,
    0,
    280,
    48,
    80,
    30,
    10,
    0,
    0,
    0,
    9999
  ],
  "4": [
    225,
    0,
    200,
    85,
    45,
    28,
    30,
    40,
    0,
    18,
    9999
  ],
  "5": [
    185,
    0,
    150,
    67,
    45,
    24,
    20,
    0,
    0,
    24,
    9999
  ],
  "6": [
    300,
    150,
    250,
    55,
    60,
    70,
    0,
    45,
    70,
    29,
    9999
  ],
  "7": [
    118,
    0,
    60,
    50,
    45,
    55,
    20,
    0,
    0,
    30,
    9999
  ],
  "8": [
    480,
    0,
    400,
    65,
    75,
    25,
    15,
    0,
    0,
    15,
    9999
  ],
  "9": [
    148,
    80,
    128,
    78,
    35,
    18,
    45,
    60,
    25,
    22,
    9999
  ],
  "10": [
    180,
    0,
    170,
    82,
    45,
    23,
    35,
    0,
    0,
    40,
    9999
  ],
  "11": [
    395,
    0,
    380,
    88,
    70,
    45,
    0,
    0,
    0,
    3,
    9999
  ],
  "12": [
    298,
    355,
    240,
    70,
    70,
    38,
    0,
    77,
    80,
    32,
    9999
  ],
  "13": [
    298,
    0,
    250,
    80,
    60,
    5,
    15,
    70,
    0,
    5,
    9999
  ],
  "14": [
    222,
    0,
    185,
    45,
    38,
    20,
    20,
    0,
    0,
    0,
    9999
  ],
  "15": [
    820,
    0,
    780,
    75,
    89,
    60,
    0,
    0,
    0,
    0,
    9999
  ],
  "16": [
    328,
    0,
    300,
    90,
    75,
    46,
    30,
    0,
    0,
    25,
    9999
  ]
}
; }},cache={};function req(id){if(!cache[id]){if(!mods[id])throw Error(id);cache[id]={exports:{}};mods[id](cache[id],cache[id].exports,req)}return cache[id].exports}globalThis.PM2Core={...req("./web-nursery.cjs"),...req("./golden-save-read.cjs"),...req("./martial-tournament.cjs")};})();
