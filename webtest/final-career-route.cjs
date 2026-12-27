const J=require('../rng/journey.cjs'),C=require('../rng/career-ending.cjs')
function route(kind,name='Test',opts={}){
 let s=J.create(name,false,'O'),actions=[]
 const act=k=>{s=J.act(s,k);actions.push(k)}
 for(const k of ['work-enable','festival-art-enable','festival-prizes-enable'])act(k)

 if(['highBalanced','upperBalanced'].includes(kind))for(const k of ['egg-enable','recipe-enable'])act(k)
 const rgGoals=opts.goals??(kind==='highBalanced'?[385,385,385,385]:kind==='midBalanced'?[320,320,320,320]:[245,245,245,245])
 for(let i=0;!(s.age>=18&&s.monthClosed)&&i<360;i++){
  if(s.phase==='jester-home'){act('jester-continue');continue}
  if(s.phase==='egg-choice'){act('egg-keep');continue}
  if(s.phase==='egg-hatch'){act('egg-continue');continue}
  if(s.phase==='recipe-visit'){act('recipe-continue');continue}
  if(s.phase==='announcement'){
   act('continue')
   if(['highBalanced','upperBalanced'].includes(kind)&&(s.householdFestivalBonus??0)<(opts.medals??120)){act('festival-cooking');act('festival-cook-original');act('festival-return-plan')}
   else if(s.artwork){act('festival-art');act('festival-art-original');act('festival-return-plan')}else act('skip')
   continue
  }
  if(opts.jester&&J.tavernAvailable(s)&&s.conversationHidden>=40&&(s.jesterHomeVisits??0)<3){
   for(let visit=0;visit<7;visit++){act('castle');act('castle-knight');act('back')}
  }
  const R=C.careerInput(s),p=s.queue[0],days=p.hi-p.lo+1
  let a='free'
  if(kind==='art') a=(s.artHidden??s.art)<(opts.artGoal??110)?(opts.dance?'dance':'painting'):opts.science&&s.intelligence<310?'science':'free'
  if(opts.jester&&J.tavernAvailable(s)&&s.age>=14&&s.conversationHidden<80)a='job43';
  if(kind==='evilPortrait'){
   const year=p.year, dx=(year-1210)*12+p.month;
   a=dx<15?s.stamina<190?'farm':'free':dx<37&&(s.artwork?.score??0)<99?'painting':'free'
   if(dx>=31&&s.gold>=1300){
    if(R.ratings[0]<(opts.martial??0))a='combat';
    else if(s.temperament<205)a='etiquette';
    else if(opts.conversation&&s.conversationHidden<74&&J.tavernAvailable(s))a='job43';
   }
   if(year>=(opts.conversation?1213:1215) && s.charm<75)a='dance';
   if(opts.conversation&&s.age>=14&&s.conversationHidden<76&&J.tavernAvailable(s))a='job43';
   if(s.age>=15 && (!opts.conversation||s.conversationHidden>=70) && s.charm>=75 && ((s.sin??0)<(opts.sinGoal??100)||s.charm<(opts.charm??0))) a='job44';
   if((s.sin??0)>=(opts.sinGoal??100)&&s.charm>=(opts.charm??0)&&dx>=66){
    if(opts.conversation&&s.conversationHidden<72&&J.tavernAvailable(s))a='job43';
    else if(s.serviceHidden<(opts.service??0))a='housework';
    else if(s.temperament<205)a='etiquette';
   }
  }
  if(kind==='evil'){
   a=s.charm<75?'dance':R.ratings[0]<(opts.martial??0)?'combat':R.ratings[1]<(opts.magic??0)?'magic':
     s.conversationHidden<(opts.conversation??0)&&J.tavernAvailable(s)?'job43':s.temperament<(opts.temperament??0)?'etiquette':s.serviceHidden<(opts.service??0)?'housework':'free'
   if(s.age>=15&&(s.sin??0)<(opts.sinGoal??105)&&s.charm>=75)a='job44'
   if(s.charm<(opts.charm??0)&&s.age>=16&&s.charm>=75)a='job44'
  }
  if(kind.endsWith('Balanced')){
   let x=R.ratings.map((r,j)=>(rgGoals[j]-r)).map((r,j)=>[r,j]).sort((a,b)=>b[0]-a[0])[0]
   a=x[0]>0?['combat','magic','etiquette','housework'][x[1]]:'free'
  }
  if(['highBalanced','upperBalanced'].includes(kind)&&p.year<1214&&(s.householdFestivalBonus??0)<(opts.medals??120)){
   if(s.cookingHidden<85)a='job37'; else if(s.sense<(opts.sense??180))a='nursery';
   else if((s.recipeStage??0)<4 && p.year<1213)a='housework'
  }
  if(opts.scienceGoal&&p.year>=(opts.scienceYear??1215)&&s.intelligence<opts.scienceGoal&&s.gold>(opts.scienceGold??1250))a='science'
  if(opts.churchGoal&&p.year>=1215&&s.faith<opts.churchGoal)a='church'
  if(opts.lastTrain&&p.year>=1217&&p.month>=9&&R.ratings[1]<421)a='magic'
  const fee=J.course(a,s.log)?.fee??0
  if((a!=='free'&&(s.stamina<(opts.minStamina??170)||s.gold<days*fee+40))||s.gold<60)a=s.stamina>=700&&['art','evilPortrait'].includes(kind)?'job34':'farm'
  if(s.stress>Math.min(opts.cap??10000,Math.max(30,s.stamina*(opts.stress??.45))))a='free'
  act(a)
 }
 if(s.age!==18||!s.monthClosed||s.phase!=='plan')throw Error('expected adulthood '+kind+' '+JSON.stringify([s.date,s.age,s.phase]))
 return {before:s,actions,input:C.careerInput(s)}
}
// Fund the tier-four training from lumber, not from the prior farm route:
// the earned forestry experience must actually beat the farm counter.
function paidLumberRoute(){
 let s=J.create('Test',false,'O'),actions=[]
 const act=a=>{s=J.act(s,a);actions.push(a)}
 act('work-enable')
 for(let i=0;!(s.age===18&&s.monthClosed)&&i<350;i++){
  if(s.phase==='announcement'){act('continue');act('skip');continue}
  const p=s.queue[0],days=p.hi-p.lo+1,r=C.careerInput(s).ratings
  const low=r.indexOf(Math.min(...r)),spread=Math.max(...r)-r[low]
  const training=['combat','magic','etiquette','housework'][low]
  const ready=s.age>=11&&s.strength>=92
  let a=r[low]<225?training:'free'
  if((p.year<=1212&&s.stamina<126)||s.stamina<80||s.strength<100)a='farm'
  if(ready&&(s.lumberExp??0)<=Math.max(10,s.farmExp)+1&&p.year>=1212&&(p.year<=1216||spread<38)&&(s.gold<1100||r[low]>=125))a='job38'
  if(ready&&s.gold<1100&&p.year>=1213)a='job38'
  if(p.year>=1217&&Math.max(...r)>=211&&spread>=36&&r[low]<225)a=training
  const fee=(J.course(a,s.log)?.fee??0)*days
  if((fee&&s.gold<fee+38)||(s.gold<47&&a==='free'&&p.year<=1217))a=ready?'job38':'farm'
  if(s.stress>Math.max(22,s.stamina*.33))a='free'
  act(a)
 }
 if(s.age!==18||s.phase!=='plan'||!s.monthClosed)throw Error('Expected earned lumber adulthood')
 return {before:s,actions,input:C.careerInput(s)}
}
const routes={
 artsJester:['art',{jester:true},64],
 artsScholar:['art',{science:true},65],
 artsPainter:['art',{},66],
 artsDancer:['art',{dance:true},67],
 evilArtMartial:['evilPortrait',{martial:210,charm:200},68],
 evilLowCharm:['evilPortrait',{martial:210},69],
 evilSocialWorkshop:['evilPortrait',{conversation:true,service:72,charm:200},71],
 evilFallback:['evil',{},73],
 evilMartial:['evil',{martial:220},70],
 evilSocial:['evil',{conversation:73},72],
 evilSupreme:['evil',{martial:306,magic:208,sinGoal:500,stress:.51},74],
 balancedUpperFaith:['highBalanced',{"medals":150,"churchGoal":200,"stress":0.55,"minStamina":155},3],
 balancedUpperIntellect:['highBalanced',{"medals":150,"scienceGoal":125,"stress":0.65,"minStamina":140},5],
 balancedHighest:['highBalanced',{medals:180,lastTrain:true,stress:.55,minStamina:170},2],
 balancedSense:['highBalanced',{medals:150,stress:.55,minStamina:140},4],
 balancedMidFaith:['highBalanced',{medals:80,churchGoal:106},6],
 balancedPaid:['lowBalanced',{},11],
 balancedPaidLumber:['paidLumber',{},14],
 balancedMoral:['midBalanced',{},7],
 balancedMidIntellect:['midBalanced',{scienceYear:1217,scienceGoal:45,scienceGold:380,stress:.52,goals:[325,325,325,325]},8],
}
function finalCareerRoute(kind){
 const [type,opts,code]=routes[kind]
 const plan=type==='paidLumber'?paidLumberRoute():route(type,'Test',opts)
 const state=J.act(plan.before,'adulthood')
 return {...plan,code,state,actions:[...plan.actions,'adulthood']}
}
const expected={
 artsJester:[64,1,100],artsScholar:[65,3,100],artsPainter:[66,3,100],artsDancer:[67,2,100],
 evilArtMartial:[68,2,-150],evilLowCharm:[69,3,-500],evilSocialWorkshop:[71,3,-350],
 evilFallback:[73,2,-350],evilMartial:[70,3,-350],evilSocial:[72,3,-350],evilSupreme:[74,3,-1000],
 balancedUpperFaith:[3,2,350],balancedUpperIntellect:[5,1,300],
 balancedHighest:[2,3,400],balancedSense:[4,3,320],balancedMidFaith:[6,2,150],balancedPaid:[11,1,100],balancedPaidLumber:[14,1,100],balancedMoral:[7,3,200],balancedMidIntellect:[8,3,120]
}
module.exports={finalCareerRoute,routes,expected}
