const DIET_POLICIES=Object.freeze({normal:{idx:0,cost:30,stamina:0,label:'普通飲食'},rich:{idx:1,cost:80,stamina:10,label:'增強體力'},maintain:{idx:2,cost:10,stamina:-5,label:'節約飲食'},slim:{idx:3,cost:5,stamina:-20,label:'減肥節食'}});
'use strict'
const defaults=require('./standard-start.cjs')
const martialNames=require('./martial-names.json')
const {stock,marketStock,price,purchase,purchaseMarket,gear,forestGearAllowed,forestGear,equip,equipRegionalAccessory,clothingStock,mysteryClothing,outfitNames,buyClothing,wearClothing,equippedStats,equipmentBonusLabel,outfitBonus,mysteryGoods,buyMysteryGood}=require('./town.cjs')
const {MARRIAGE_METRIC_KEYS,GUIDE_STAT_KEYS,evaluateMarriageStatus,getStatGuide,listStatGuides}=require('./stat-guide.cjs')
const {CAREER_CATEGORIES,STAT_LABELS,STAT_SHORT_LABELS,listAnchorableCareers,listAnchorableCareersByCategory,getCareerSpec,evaluateCareerAnchor,getRecommendedActivities,setCareerAnchor,clearCareerAnchor}=require('./career-anchor.cjs')
const {BASE_COLORS,BASE_UNDERWEAR_LIST,EXPANSION_OUTFITS,defaultWardrobeState,normalizeWardrobe,expansionClothingStock,expansionOutfitPrice,buyExpansionOutfit,setBaseColor,equipExpansionOutfit,unequipOuterOutfit,expansionSpriteUrl,activeOutfitSummary,listOwnedOutfits}=require('./wardrobe.cjs')
const {start,advanceDate,closeMonth}=require('./web-nursery.cjs')
const {dateInfo,nextDate,monthlyPeriods,monthLength}=require('./calendar.cjs')
const {step,rateFor}=require('./step.cjs')
const {farmDay}=require('./farm-day.cjs')
const {workCatalog,byKey:workByKey,jobMenu,jobRate,closePaidPeriod}=require('./work-catalog.cjs')
const {ordinaryWorkDay,ordinaryWorkIds}=require('./ordinary-work-day.cjs')
const {tavernDay,tavernRate,tavernAvailable}=require('./tavern-day.cjs')
const {scienceDayWithClock}=require('./science-day.cjs')
const {updateRivalDate}=require('./monthly-rival-ratings.cjs')
const {simulateMartialTournament}=require('./martial-tournament.cjs')
const {westGold,ruinsResult,westSpringVisit,westSpringAnniversary,westHouseCrystalChoice,westElderVisit}=require('./adventure-motion.cjs')
const {forestCarry}=require('./forest-carry.cjs')
const {chestAmount,chestItem,forestPickupResult,forestPickupAward,trailFindItems}=require('./forest-events.cjs')
const {CAMP_ZONES,NORTH_CHESTS,fairyBallResult,fairyTeaResult,unicornCampResult,westDemonDealResult,westDemonDealTrial}=require('./expedition-camp.cjs')
const {southAwards}=require('./adventure-motion.cjs')
const {next,scale}=require('./core.cjs')
const {debitWalletRaw,creditWallet}=require('./wallet.cjs')
const {meals,mealCost,mealDate,mealPurchase}=require('./restaurant.cjs')
const {courseNames,courseUnpaidLine,course,lesson,courseClip,church,freeActionDay}=require('./activities.cjs')
const {careerInput,occupation,careerPresentationCode}=require('./career-ending.cjs')
const {resolveEnding,CAREER_ENDINGS,MARRIAGE_ENDINGS}=require('./ending-resolver.cjs')
const {dispatchSpecialEvents,applyEventChoice,getPalaceRoster,computeWallPainting,buildRoyalSwordSoldEvent}=require('./event-dispatcher.cjs')
const {i16,add16,sub16}=require('./win16-width.cjs')
const {marriageCandidates,marriageScore,marriageStyle,marriageLines,spouses,dragonProposalGate,demonBanquetGate,demonBoonStats}=require('./butler-ending.cjs')
const {secondaryChoice}=require('./secondary-opening.cjs')
const {secondaryOpening,supportsSecondary,secondaryDropEffect}=require('./secondary-registry.cjs')
const {event1Trial,event1Turn,event1Settlement}=require('./secondary-settlement.cjs')
const {forestTreeVisit,forestStoryTrigger}=require('./forest-story-study.cjs')
const {eastDragonSettlement,eastDragonTrial,regionalDragonOpportunity}=require('./east-dragons-study.cjs')
const {dragonBountyGate,dragonBounty}=require('./dragon-bounty.cjs')
const {appearance}=require('./physique.cjs')
const {homeTrack,sceneTrack}=require('./scene-music.cjs')
const {castleGuard,castleRoster,guardAllowed,castleVisitors,castleAudience,knightAudience,castleDateRoster,jesterHomeGate}=require('./castle.cjs')
const {castleOriginalVisitors,castleOriginalMenu,castleOriginalAudience,castleOriginalCues,connections,effectiveDiscountWord}=require('./castle-fidelity.cjs')
const {jobOpeningVariant,jobClipStep,repeatRange,allJobRepeatRange,extendedJobClipStep}=require('./job-presentation.cjs')
const {weatherEligibility,weatherLottery}=require('./month-weather.cjs')
const {merchantStock,merchantGate,merchantBuy}=require('./visiting-merchant.cjs')
const {finishAllowanceOuting,restAllowanceGate}=require('./allowance-outing.cjs')
const Daily=require('./daily-events.cjs')
const {dayKey,allowanceAmount,recentTalk,allowance,newTopic,reprimand,voiceCue,abnormalTalk}=require('./father-talk.cjs')
const {healthStatus,healthNotice,healthNotices}=require('./health.cjs')
const {scheduleCareWarning,hospitalQuote,hospitalTreatment,careKinds,restOptions,careStart,careDay,chronicIllness,surveillanceDay,surveillanceClose}=require('./care.cjs')
const {danceCostume,danceVisualDress,danceOutfits,canDance,danceContest,settleDance}=require('./dance-festival.cjs')
const {paintings,readyPainting,artContest,settleArt}=require('./art-festival.cjs')
const {priorEggGate,consumeEgg,cookingServingOrder,cookingContest,settleCooking,recipeGate,settleRecipeStage}=require('./cooking-festival.cjs')
const {homeItems,useHomeItem,formatHomeItemUseLine,classifyBagItem,ITEM_UNUSABLE_HOME_LINE,BAG_ITEM_NAMES}=require('./home-items.cjs')
const {saleCatalog,sellItem}=require('./shop-sale.cjs')
const {travelKinds,vacationFee,vacationStart,vacationDay,vacationClose,vacationArtIndex}=require('./vacation.cjs')
const {expeditionReturnDates}=require('./adventure-return.cjs')
const {expeditionVitals,expeditionMedicine,guardianTrial,dragonTrial,dragonReward,prepareTrial,runTrialRound,aftermath}=require('./forest-attack-study.cjs')
const farm=require('./job-wages-static.json').entries.find(x=>x.segment===35)
function check(ok,msg='此階段不接受該操作'){if(!ok)throw Error(msg)}
function create(name,lab=false,blood='A',birthMonth=1,birthDay=2){
 check(typeof lab==='boolean')
 const s=start({parent:'家長',daughter:name,parentAge:30,parentMonth:1,parentDay:1,birthMonth,birthDay,blood})
 // Zero placeholders are local defaults, not observed initial rival stats.
 const rivals=Object.fromEntries(Array.from({length:37},(_,i)=>[(0x8ae5+2*i).toString(16).toUpperCase(),0]))
 return {...s,lab,rivals,seed:1,phase:'plan',queue:monthlyPeriods(nextDate(s.date)),farmExp:0,
   warrior:lab?700:0,magic:lab?535:0,butler:0,months:0,annual:0,history:[],log:[],awards:[]}
}
const campaignMonthLength=month=>monthLength(1210,month)
function bountyPreview(s){
 const flags=['eastDragonWon','southDragonWon','northDragonWon'].map((f,i)=>
  s[f]?(s.dragonBountyPaid?.includes(i+1)?2:1):0)
 if(!dragonBountyGate(flags))return null
 const q=dragonBounty({flags,warrior:s.warrior,magic:s.magic,gold:s.gold,visits:s.dragonBountyVisits??0})
 return {...q,ids:[1,2,3].filter(i=>flags[i-1]===1),amount:q.gold-s.gold,bonus:q.count*30}
}
function finish(s,draw,resumed=false,modeledSlotResolved=false,eggSlot=false){
 // Preserve the old priority and draw count unless the new action was recorded.
 const ordered=s.daily?.monthly
 if(!resumed&&ordered&&s.months>0){
  const health=healthStatus(s),ageEvent=dateInfo(s.date,s.birth).ageEvent
  if(s.westFixedRules&&s.westSpringKeptMonth)s.westSpringDry=true
  if(s.seasonalWardrobe)Object.assign(s,weatherEligibility(s.date.month,s).flags)
  if(priorEggGate(s,health,draw)){
   s.daily.missing=true
   resumed=modeledSlotResolved=eggSlot=true
  }else if(s.eggRules&&(s.eggAward||s.eggDeferred&&s.bag?.includes(34))){
   s.seed=draw.seed();s.phase=s.eggAward?'egg-choice':'egg-hatch'
   if(!s.eggAward)delete s.eggDeferred
   return s
  }else{
   if(s.eggRules)delete s.eggDeferred
   if([2,3].includes(ageEvent))resumed=modeledSlotResolved=eggSlot=true
   else if(!health.sick&&health.trouble===100){
    s.daily.loss=Daily.reduceRatings(s,careerInput(s).ratings,false)
    s.seed=draw.seed();s.phase='daily-intervention'
    return s
   }
  }
 }
 if(!resumed&&s.westFixedRules&&(!ordered||s.months>0)){
  if(s.westSpringKeptMonth)s.westSpringDry=true
  if(westSpringAnniversary(s.date,s.westSpringReturnedOn)){
   s.seed=draw.seed();s.phase='west-spring-anniversary';return s
  }
 }
 // 7:019C is ahead of ordinary weather. Earlier unported month
 // events may take priority in the original.
 if(!ordered&&!resumed&&s.eggRules&&(s.eggAward||s.eggDeferred)){
  if(s.seasonalWardrobe)Object.assign(s,weatherEligibility(s.date.month,s).flags)
  if(priorEggGate(s,healthStatus(s),draw)){
   // Earlier event occupies this slot. Its own story is not modeled.
   s.eggDelay={...s.date}
   eggSlot=resumed=modeledSlotResolved=true
  }else if(s.eggAward||s.bag?.includes(34)){
   s.seed=draw.seed()
   s.phase=s.eggAward?'egg-choice':'egg-hatch'
   return s
  }else delete s.eggDeferred
 }
 if(!eggSlot&&s.dragonBounties&&bountyPreview(s)){
  s.phase='dragon-bounty'
  s.seed=draw.seed()
  return s
 }
 if(s.seasonalWardrobe&&!resumed){
  const eligible=weatherEligibility(s.date.month,s)
  Object.assign(s,eligible.flags)
  // Upper dispatcher is incomplete. Respect only verified age gates in this opt-in slice.
  const beforeBirthday=(s.birth.month+10)%12+1
  if(eligible.kind&&s.age<18&&!(s.age===17&&s.date.month===beforeBirthday)){
   const result=weatherLottery(s.date.month,s,[draw(1,4)])
   if(result.event){
    s[result.event==='heat'?'usedHeat':'usedCold']=true
    const target=result.event==='heat'?44:45
    s.pendingSeason={kind:result.event,target}
    s.seed=draw.seed()
    s.phase='seasonal'
    return s
   }
  }
 }

 // 7:021A: visiting merchant follows weather and takes the modeled event slot.
 if(s.dailyVisitors&&!resumed&&merchantGate(s)){
  s.merchantVisits=(s.merchantVisits??0)+1
  s.seed=draw.seed()
  s.phase='visiting-merchant'
  return s
 }
 // The full upstream event queue remains incomplete; apply this known lower-
 // priority gate on the currently modeled month-end route, after weather.
 const beforeBirthday=(s.birth.month+10)%12+1
 if(!resumed&&!modeledSlotResolved&&s.recipeRules&&s.months>0&&s.age<18&&
    !(s.age===17&&s.date.month===beforeBirthday)&&recipeGate(s,careerInput(s).ratings[3])){
  s.seed=draw.seed()
  s.phase='recipe-visit'
  return s
 }
 if(!modeledSlotResolved&&!s.jesterPendingDone&&s.months>0&&s.age<18&&!(s.age===17&&s.date.month===beforeBirthday)&&
    jesterHomeGate(s.knightAudiences??0,s.jesterHomeVisits??0)){
  s.jesterHomeVisits=add16(s.jesterHomeVisits??0,1)
  s.jesterPendingDone=true
  s.seed=draw.seed()
  s.phase='jester-home'
  return s
 }
 // 7:0383. Seat the proposal after earlier supported monthly visitors; keep
 // this slot opt-in so legacy v1 action tapes do not encounter a new prompt.
 if(s.marriageRoutes&&!resumed&&!modeledSlotResolved&&s.age<18&&dragonProposalGate(s)){
  s.dragonProposalDone=true
  s.phase='dragon-proposal'
  s.seed=draw.seed()
  return s
 }
 delete s.jesterPendingDone
 if(s.daily?.amount){
  if(Math.max(s.moral,s.faith)>s.charm)s.daily.amount=0
  else {
   s.phase='daily-offer'
   s.seed=draw.seed()
   return s
  }
 }
 return settleMonth(s,draw)
}
function settleMonth(s,draw){
 if(s.daily)Daily.refresh(s)
 const dietSpec=DIET_POLICIES[s.diet]
 if(dietSpec&&dietSpec.stamina!==0)s.stamina=Math.max(0,Math.min(999,add16(s.stamina??0,dietSpec.stamina)))
 const dietIdx=Number.isInteger(s.dietPolicy)?s.dietPolicy:(dietSpec?dietSpec.idx:0)
 if(dietIdx!==0||s.dietHistory){if(!s.dietHistory)s.dietHistory=Array(s.months??0).fill(0);s.dietHistory.push(dietIdx)}
 if(s.diet!==undefined&&s.diet!=='rich'&&(i16(s.stamina??0)<20||appearance(s).weight<=2800)){s.diet='rich';s.dietPolicy=1;s.stewardDietWarning={year:s.date.year,month:s.date.month,reason:i16(s.stamina??0)<20?'low-stamina':'underweight'}}
 s=closeMonth(s,null)
 if(s.healthRules){
  const h=healthStatus(s),id=s.months>0?healthNotice(s.previousMonthHealth,h):0
  s.previousMonthHealth=h
  s.lastHealthNotice=id?{id,date:{...s.date}}:null
  delete s.parentalAllowanceRebel
  if(s.careRules&&s.months>0){
   const illness=chronicIllness(s.severeIllnessMonths??0,h.illness)
   s.severeIllnessMonths=illness.months
   if(illness.terminal){
    s.seed=draw.seed();s.months++;s.phase='illness-ending';s.queue=[]
    return s
   }
  }
 }
 const words={'7D3F':s.fightHidden,'7D41':s.swordHidden,'7D43':0,'7D45':s.magicHidden,'7D47':s.magicPowerHidden,'7D23':s.stamina,'7D4D':s.art,'7D33':s.sense}
 s.rivals=updateRivalDate(s.date,words,s.rivals,draw)
 s.seed=draw.seed()
 s.months++
 if(s.date.month===10)s.annual++
 s.phase=s.date.month===9?'announcement':'plan'
 s.queue=monthlyPeriods(nextDate(s.date))
 if(s.daily?.missing)s.phase='daily-missing'
 return s
}
function clock(seed){
 const draw=(lo,hi)=>scale(seed=next(seed),lo,hi)
 draw.seed=()=>seed
 return draw
}
function jobAllowed(s,key){
 if(s.workRules)return Object.hasOwn(workByKey,key)&&s.age>=workByKey[key].age
 return ['farm','church','nursery','job43'].includes(key)
}
function canWatch(s,job){return s.careRules&&job==='surveillance'&&restOptions(s).includes(job)}
function schedule(s,job,presentation,paidTrip=null){
 const debtWork=!!s.restaurantDebt
 if(debtWork)check(job==='job37','第一期須在餐廳打工抵餐費。')
 const tier=course(job,s.log)
 const traveling=s.vacationRules&&Object.hasOwn(travelKinds,job)
 check(tier||job==='free'||traveling||(job==='surveillance'&&s.careRules&&s.workConditionsRules)||(s.careRules&&Object.hasOwn(careKinds,job))||jobAllowed(s,job)||debtWork,'此工種尚未開放或未達年齡門檻')
 if(job==='job43')check(tavernAvailable(s),'酒店需年滿 14 歲；異常狀態下的打工待驗證。')
 const draw=clock(s.seed),[p,...queue]=s.queue
 // Narrow opt-in slice: job/course dispatch under age 14 and below the
 // earlier evaluation gates. Rest, age-14+ events, and expedition keep their existing paths.
 const allowanceScope=!s.daily&&s.allowanceOutingRules&&s.parentalAllowanceRebel&&s.age<14&&
  (tier||jobAllowed(s,job))&&Math.max(...careerInput(s).ratings.slice(0,3))<150
 if(allowanceScope){
  delete s.parentalAllowanceRebel
  if(healthStatus(s).illness<90&&s.gold>=200)finishAllowanceOuting(s,draw)
 }
 snapshotWorkConditions(s,p)
 if(!paidTrip&&(s.monthClosed||!s.log.length))s.gold=debitWalletRaw(s.gold,DIET_POLICIES[s.diet]?.cost??30)
 const care=s.careRules&&Object.hasOwn(careKinds,job)?careStart(s,job,p.hi-p.lo+1):null
 const opening=paidTrip?s.gold+paidTrip.fee:s.gold
 const vacation=paidTrip?{...paidTrip,job}:traveling?vacationStart(s,job,dateInfo({year:p.year,month:p.month,day:p.lo}).season,appearance(s).weight):null
 if(s.closureRules&&s.usedCold&&job==='vacation-mountain'&&vacation?.paid){
  s.phase='mountain-closed'
  s.paidTrip=vacation
  return s
 }
 const catalogJob=s.workRules||debtWork?workByKey[job]:null
 const experienceBefore=catalogJob?(s[catalogJob.experienceKey]??0):null
 const rate=catalogJob?jobRate(job,experienceBefore):job==='job43'?tavernRate(s.tavernExp??0):job==='church'?1+[10,30,60,90].filter(n=>(s.churchExp??0)>=n).length:job==='farm'?farm.normalRateByExperience[[10,30,60,90].filter(n=>s.farmExp>=n).length]:rateFor(4,s.experience)
 s={...s,queue,monthClosed:false,rate,work:0,wins:0,wage:0,a:0,b:0}
 delete s.lastSeason
 const surveillanceStatus=job==='surveillance'?healthStatus(s):null
 const restStatus=job==='free'&&s.restOutingRules?healthStatus(s):null
 const sceneHealth=s.healthRules?healthStatus(s):null
 const presentationDays=presentation?.allDays===true
 let jobTimers=[0,0,0,0],representativeShown=false,insufficientTuition=false
 const pushScene=scene=>presentation.push(presentationDays?{...scene,date:{...s.date}}:scene)
 for(let day=p.lo;day<=p.hi;day++){
  s=advanceDate(s,{year:p.year,month:p.month,day})
  const info=dateInfo(s.date,s.birth)
  if(care){careDay(s,care);continue}
  if(vacation){vacationDay(s,vacation);continue}
  if(job==='surveillance'){surveillanceDay(s);continue}
  if(job==='free'){
   const rest=freeActionDay(s.stress,s.familyRelation??0)
   s.stress=rest.stress
   if(s.familyRelation!==undefined)s.familyRelation=rest.word8a65
   continue
  }
  if(info.holiday)continue
  s.week=info.week
  const show=Array.isArray(presentation)&&(!presentation.length||presentationDays)
  const extendedJobScene=!tier&&!Object.hasOwn(repeatRange,job)&&Object.hasOwn(allJobRepeatRange,job)&&presentationDays
  if(!tier&&!Object.hasOwn(repeatRange,job)&&!extendedJobScene&&show&&!representativeShown){pushScene({kind:job});representativeShown=true}
  if(!catalogJob&&job==='nursery')s=step(s,'work',[draw(1,2),draw(0,s.stress+3)]).state
  if(!catalogJob&&job==='farm')s=farmDay(s,[draw(0,s.stress+3)]).state
  if(!catalogJob&&job==='church')church(s,draw)
  if(!catalogJob&&job==='job43')tavernDay(s,draw)
  if(catalogJob&&ordinaryWorkIds.includes(job))ordinaryWorkDay(s,job,draw,s.workConditions)
  if(show&&Object.hasOwn(repeatRange,job)){
   if(presentationDays){
    const clip=jobClipStep(job,jobTimers,s.ok,!!s.flag10,clock(draw.seed()))
    jobTimers=clip.timers
    pushScene({kind:job,variant:clip.variant})
   }else pushScene({kind:job,variant:jobOpeningVariant(job,s.ok,!!s.flag10,draw.seed())})
  }
  if(show&&extendedJobScene){
   const jobHasBurden=!!s.flag10||(sceneHealth?sceneHealth.illness>=10:(s.stress??0)>=80)
   const clip=extendedJobClipStep(job,jobTimers,!!s.ok,jobHasBurden,clock(draw.seed()))
   jobTimers=clip.timers
   pushScene({kind:job,variant:clip.variant})
  }
  if(tier&&job!=='science'){
   if(s.gold<tier.fee){
    insufficientTuition=true
    if(show&&(presentationDays||!representativeShown)){pushScene({kind:job,insufficientGold:true});representativeShown=true}
   }else{
    const passed=lesson(s,tier,draw,s.daily?s.workConditions:undefined)
    // 53:0EE8 selects the ordinary clip from success, unless a prepared
    // mental burden of at least 30 overrides a failure with clip 2.
    // The old save shape has only boolean burden flags, not the exact word.
    if(show&&(job==='poetry'||presentationDays||!representativeShown)){
     const variant=sceneHealth?courseClip(passed,sceneHealth.illness,sceneHealth.trouble):job!=='poetry'?courseClip(passed,0,0):passed?0:(s.preparedBodyBurden>=30||!s.flag10)?1:s.flag90?2:undefined
     pushScene({kind:job,variant,unverified:variant===undefined&&job==='poetry'})
     representativeShown=true
    }
   }
  }
  if(job==='science'){
   if(s.gold<tier.fee){
    insufficientTuition=true
    if(show&&(presentationDays||!representativeShown)){pushScene({kind:'science',insufficientGold:true});representativeShown=true}
   }else{
    // Keep RNG, condition override and animations on the same decision tape.
    const r=scienceDayWithClock(s,draw,tier,s.week,s.daily?s.workConditions:undefined)
    if(show)pushScene({kind:'science',variant:sceneHealth?courseClip(r.passed,sceneHealth.illness,sceneHealth.trouble):r.passed?0:1,rolls:r.calls.filter(c=>c.type==='presentation').map(c=>c.value)})
    s=r.state;s.work++;s.wins+=Number(r.passed)
   }
  }
 }
 if(catalogJob){
  if(catalogJob.paid){
   const close=closePaidPeriod(job,{experience:experienceBefore,work:s.work,wins:s.wins,subtotal:s.wage})
   if(debtWork){
    // 37:07F8 updates work experience before 37:0826 bypasses all pay.
    delete s.restaurantDebt
    Object.assign(s,{base:0,bonus:0,wage:0})
   }else{
    if(close.allSuccess||s.wins>0)s.gold=creditWallet(s.gold,close.wage)
    Object.assign(s,{base:close.base,bonus:close.bonus,wage:close.wage})
   }
   s[catalogJob.experienceKey]=close.experience
  }else s[catalogJob.experienceKey]=add16(experienceBefore,Number(s.wins>0))
 }else if(['nursery','farm','church','job43'].includes(job)){
  s=step(s,'settle',[]).state
  if(job==='church')s.churchExp=(s.churchExp??0)+Number(s.wins>0)
  else if(job==='job43')s.tavernExp=(s.tavernExp??0)+Number(s.wins>0)
  else if(s.wins)s[job==='farm'?'farmExp':'experience']++
 }
 if(job==='painting'&&s.artFestivalRules){
  const completed=s.log.filter(x=>x.job==='painting').length+1
  const work=readyPainting(completed,Math.min(100,Math.max(0,s.artHidden??s.art)),s.artwork)
  if(work)s.artwork=work
 }
 if(vacation)vacationClose(s,vacation)
 // These receipt cues do not touch gameplay, replay, or the RNG.
 if(presentation?.sceneReceipts){
  if(vacation?.paid){
   pushScene({kind:job,soundOnly:true,paid:true,days:vacation.days,season:vacation.season,age:s.age,art:vacationArtIndex(job,vacation.season,s.age)})
   if(vacation.coastalCharm)pushScene({kind:job,soundOnly:true,paid:true,stage:'coastal-charm',season:vacation.season,age:s.age,art:vacationArtIndex(job,vacation.season,s.age)})
  }else if(!vacation&&(care||job==='free'||job==='surveillance'))pushScene({kind:job,soundOnly:true})
 }
 const surveillance=surveillanceStatus?surveillanceClose(s,surveillanceStatus,draw):null
 if(surveillance)s.surveillancePeriods=add16(s.surveillancePeriods??0,1)
 const restOuting=restStatus&&restAllowanceGate(s,restStatus,draw)?finishAllowanceOuting(s,draw):null
 s.log.push({...p,job,delta:s.gold-opening,...(insufficientTuition?{insufficientTuition:true}:{}),...(restOuting?{restOuting}:{}),...(debtWork?{restaurantRepayment:true}:{}),wins:s.wins,work:s.work,...(catalogJob?{rate,experienceBefore,experienceAfter:s[catalogJob.experienceKey]}:{}),...(vacation?{vacation}:{}),...(surveillance?{surveillance}:{}),...(care?{care}:{}),...(catalogJob&&s.workConditions?{workTrouble:s.workConditions.trouble}:{})})
 s.seed=draw.seed()
 return afterPeriod(s,draw,tier?0:catalogJob?1:3)
}
function afterPeriod(s,draw,kind){
 if(s.daily){
  let event=Daily.dispatch(s,kind,careerInput(s).ratings,draw)
  if(!event&&s.allowanceOutingRules&&s.parentalAllowanceRebel){
   delete s.parentalAllowanceRebel
   if(healthStatus(s).illness<90&&s.gold>=200){
    const receipt=finishAllowanceOuting(s,draw)
    event={id:52,receipt}
    s.log.at(-1).delta-=receipt.paid
   }
  }
  s.seed=draw.seed()
  if(event){
   s.log.at(-1).dailyEvent=event
   s.phase='daily-event'
   return s
  }
 }
 return s.queue.length?s:finish(s,draw)
}
// Lab-only handoff between the planner and exploration. Until encounters and
// departure effects are verified, no normal play action exposes this slice.
function checkRestMenu(s,job){
 if(Object.hasOwn(travelKinds,job))check(s.vacationRules&&restOptions(s).includes(job),'請在未生病時安排渡假。')
 if(job==='surveillance')check(canWatch(s,job),'監視活動須在不良、未生病時安排。')
 if(s.careRules&&[...Object.keys(careKinds),'free'].includes(job))
  check(restOptions(s).includes(job),'請改選符合目前健康狀況的休養方式')
}
function westElderOptions(s){
 return {gift:!!s.westElderDressGift,track:s.itemBustTrack??appearance(s).bustTrack,space:(s.bag?.length??0)<50}
}
function expeditionAvailable(s,region){
 return s?.phase==='plan'&&s.queue.length>0&&!(s.age>=18&&s.monthClosed)&&
  ['east','west','south','north'].includes(region)
}
function expeditionRegion(a){
 return /^expedition-(east|west|south|north)$/.exec(a)?.[1]
}
function runItinerarySlot(s,presentation){
 check(s.phase==='plan'&&s.itinerary?.length&&s.itinerary.length===s.queue.length)
 const [first,...rest]=s.itinerary
 if(s.restaurantDebt)check(first==='job37','第一期須在餐廳打工抵餐費。')
 if(expeditionRegion(first)){
  check(expeditionAvailable(s,expeditionRegion(first)))
  s.phase='expedition-queued'
  return s
 }
 if(rest.length)s.itinerary=rest
 else delete s.itinerary
 s=schedule(s,first,presentation)
 if(s.itinerary?.length&&s.phase==='plan'){check(s.phase==='plan');s.phase='itinerary'}
 return s
}
function snapshotWorkConditions(s,period){
 if(s.workConditionsRules){
  const key=period.year*12+period.month
  if(s.workConditions?.key!==key)s.workConditions={key,trouble:healthStatus(s).trouble}
  if(s.daily)s.workConditions.scandal=!!s.daily.since
 }
}
function departExpedition(s,region){
 check(expeditionAvailable(s,region))
 const [period]=s.queue
 snapshotWorkConditions(s,period)
 if(s.monthClosed||!s.log.length)s.gold=debitWalletRaw(s.gold,DIET_POLICIES[s.diet]?.cost??30)
 s=advanceDate(s,{year:period.year,month:period.month,day:period.lo})
 s.phase='expedition'
 s.monthClosed=false
 s.expedition={region,period}
 if(region==='west'&&s.westHouseRules){
  // Like other expedition draws, keep this on the trip tape.
  const draw=forestDraw(s)
  s.expedition.westHouseResident=draw(2)===2
  s.expedition.battleSeed=draw.seed()
 }
 delete s.lastSeason
 return s
}
function finishExpedition(s,day){
 check(day>=s.date.day)
 const {period,region}=s.expedition
 const returnedOn={year:period.year,month:period.month,day}
 const atHome=expeditionReturnDates(returnedOn,period)
 while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
 for(const date of atHome)s=advanceDate(s,date)
 s.log.push({...period,job:'expedition',region,returnedDay:day,homeDays:atHome.length,delta:s.expedition.loot??0,wins:0,work:0})
 delete s.expedition
 s.queue=s.queue.slice(1)
 s.phase=s.itinerary?.length?'itinerary':'plan'
 return afterPeriod(s,clock(s.seed),2)
}
// Battle meters live only in the current journey. Old saves with no attack
// do not gain any fields, and presentation seeds never replace the career seed.
function treeVisit(s,accept=false){
 const e=s.expedition
 check(s.phase==='expedition'&&e.region==='east'&&!e.treeEncounter&&!e.lastBattle)
 return forestTreeVisit({sensitivity:s.sense,weapon:s.weapon??0,armour:s.armor??0,
  visits:s.eastTreeVisits??0,technique:gear(s).pSkill,magicSkill:s.magicHidden,
  magicAttack:s.magicPowerHidden,magicDefence:gear(s).pMDef},accept)
}
function forestDraw(s){
 const seed=s.expedition.battleSeed??s.seed
 const draw=clock(seed)
 const limit=n=>draw(1,n)
 limit.seed=draw.seed
 return limit
}
function applyRobberyArrest(s){
 if(!s||!(s.attackCount>0)||s.attackCount%10!==0||(s.lastArrestAttackCount??0)>=s.attackCount)return false
 const r=careerInput(s).ratings
 s.warrior=Math.max(0,i16(s.warrior??0)-Math.trunc(r[0]/2))
 s.magic=Math.max(0,i16(s.magic??0)-Math.trunc(r[1]/2))
 s.socialRatingPenalty=(s.socialRatingPenalty??0)+Math.trunc(r[2]/2)
 s.householdFestivalBonus=(s.householdFestivalBonus??0)-Math.trunc(r[3]/2)
 s.temperament=0
 s.guardRelationship=0
 s.castleOriginalRelations={}
 s.lastArrestAttackCount=s.attackCount
 s.lastRobberyArrest={count:s.attackCount,date:s.date?{...s.date}:null}
 return true
}
function forestAttack(s,day,id,region){
 check(s.expedition.region===region&&forestGearAllowed(s)&&day>=s.date.day&&day<=s.expedition.period.hi)
 while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
 const e=s.expedition, v=e.vitals??expeditionVitals(s.stamina,s.preparedBodyBurden,s.intelligence,s.warrior,s.magic)
 check(v.hp>0,'沒有足夠生命參戰。')
 const draw=forestDraw(s)
 const trial=prepareTrial(id,{hp:v.hp,maxHp:v.maxHp,mp:v.mp,will:v.resolve,...forestGear(s),
  pMSkill:s.magicHidden,pMAtk:s.magicPowerHidden},s,draw)
 e.vitals=v
 e.battle=trial
 Object.assign(s,{moral:trial.cost.morality,faith:trial.cost.faith,sin:trial.cost.sin,attackCount:trial.cost.count,phase:'expedition-combat'})
 applyRobberyArrest(s)
 return concludeForestRound(s,draw)
}
function startGuardian(s,day){
 const e=s.expedition
 check(e.region==='north'&&!s.guardianCleared&&day>=s.date.day&&day<=e.period.hi)
 while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
 const v=e.vitals??expeditionVitals(s.stamina,s.preparedBodyBurden,s.intelligence,s.warrior,s.magic)
 check(v.hp>0,'沒有足夠生命參戰。')
 e.vitals=v
 e.battle=guardianTrial(v,forestGear(s),s.magicHidden,s.magicPowerHidden)
 s.phase='expedition-combat'
 return s
}
function startDragon(s,day){
 const e=s.expedition
 check(e.region==='west'&&!s.westDragonCleared&&!e.insideRuins&&s.gold>=200&&
  day>=s.date.day&&day<=e.period.hi)
 while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
 const v=e.vitals??expeditionVitals(s.stamina,s.preparedBodyBurden,s.intelligence,s.warrior,s.magic)
 check(v.hp>0,'沒有足夠生命參戰。')
 e.vitals=v
 e.battle=dragonTrial(v,forestGear(s),s.magicHidden,s.magicPowerHidden)
 s.ruinsVisits=(s.ruinsVisits??0)+1
 s.phase='expedition-combat'
 return s
}
function guardianOutcome(s,t,draw){
 const status=t.status
 if(status===1||status===4)s.guardianCleared=true
 let item=0
 if(status===1){
  s.sin=add16(s.sin??0,3)
  draw(100)
  if((s.bag?.length??0)<50)item=9
 }
 return {gold:s.gold,item,butler:status===2?Math.min(100,s.butler+2):s.butler}
}
function concludeEastDragon(s,status,choice,draw){
 const e=s.expedition
 const stage=e.eastDragonPending===true?1:e.eastDragonPending
 const r=eastDragonSettlement(stage,{choice,status,region:stage===1?0:stage===2?2:3,gold:s.gold,bag:s.bag?.length??0,
  butler:s.butler,encounters:s.eastDragonEncounters??0,direction:stage===3?4:stage===2?3:1,sin:s.sin??0,charm:s.charm??0})
 for(const n of r.draws)draw(n)
 s.eastDragonEncounters=r.encounters
 if(r.sin!==undefined)s.sin=r.sin
 if(r.charm!==undefined)s.charm=r.charm
 e.eastDragonSeen=r.tripLock
 delete e.eastDragonPending
 if(r.marked)s[['eastDragonWon','southDragonWon','northDragonWon'][r.marked-1]]=true
 return r
}
function secondaryOutcome(s,t,draw){
 const result=event1Settlement({status:t.status,reward:t.reward,gold:s.gold,sin:s.sin??0,
  wins:s.secondaryWins??0,butler:s.butler,bag:s.bag?.length??0,event:t.specialEvent,demonSwordClaimed:!!s.demonSwordClaimed},draw)
 if(t.status===1){
  s.sin=result.sin;s.secondaryWins=result.wins
  if(t.specialEvent===16)s.expedition.westFixed16Won=true
 }
 if(result.item===52)s.demonSwordClaimed=true
 return result
}
// Engine only. A browser caller still needs verified scheduling and original local dialogue.
function openRegionalSpecial(s,day,region,event=1){
 const e=s.expedition
 check(e.region===region&&supportsSecondary(region,event)&&!e.eastDragonPending&&day>=s.date.day&&day<=e.period.hi)
 if(event===16)check(!e.westFixed16Won)
 check(forestGearAllowed(s))
 const v=e.vitals??expeditionVitals(s.stamina,s.preparedBodyBurden,s.intelligence,s.warrior,s.magic)
 check(v.hp>0)
 while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
 const draw=forestDraw(s)
 e.secondary={event,opening:secondaryOpening(event,s,draw),retry:false}
 e.battleSeed=draw.seed()
 s.phase='expedition-secondary'
 return s
}
function chooseSouthSpecial(s,choice,presentation){
 const e=s.expedition,q=e.secondary
 const c=/^(east|south|west|north)-special-choice:([0-3])$/.exec(choice)
 check(supportsSecondary(e.region,q?.event)&&c?.[1]===e.region&&(!q.retry||c[2]!=='3'))
 const draw=forestDraw(s),result=secondaryChoice(q.opening,Number(c[2]),q.event===16?s.intelligence:s.stamina,draw)
 e.battleSeed=draw.seed()
 if(Array.isArray(presentation))presentation.push({kind:'south-special-choice',hint:result.hint})
 if(result.path==='retry'){q.retry=true;q.hint=result.hint;return s}
 delete e.secondary
 if(result.path==='leave'){s.phase='expedition';return s}
 const v=e.vitals??expeditionVitals(s.stamina,s.preparedBodyBurden,s.intelligence,s.warrior,s.magic)
 e.vitals=v
 e.battle=event1Trial(v,forestGear(s),s.magicHidden,s.magicPowerHidden,q.opening)
 s.phase='expedition-combat'
 return s
}
function concludeForestRound(s,draw){
 const e=s.expedition,t=e.battle
 if(t.status){
  const r=t.secondary?secondaryOutcome(s,t,draw):t.guardian?guardianOutcome(s,t,draw):
   t.eastDragon?concludeEastDragon(s,t.status,'fight',draw):
   t.demonDeal?{gold:s.gold,item:0,butler:t.status===2?Math.min(100,add16(s.butler,2)):s.butler}:
   t.dragon?dragonReward(t.status,s.butler,s.bag?.length??0,s.gold,draw):
   aftermath(e.region==='south'?2:0,t.id,t.status,s.butler,s.bag?.length??0,t.foe.amount,s.gold,draw)
  if(t.dragon&&!t.eastDragon&&(t.status===1||t.status===4)){
   e.insideRuins=true
   s.westDragonCleared=true
  }
  const delta=r.gold-s.gold
  if(delta)e.loot=(e.loot??0)+delta
  s.gold=r.gold;s.butler=r.butler
  if(r.item)forestCarry(s,r.item,t.secondary?secondaryDropEffect(t.specialEvent):0,!!s.regionalExpeditionRules)
  Object.assign(e.vitals,{hp:t.hero.hp,mp:t.hero.mp,resolve:t.hero.resolve})
  e.lastBattle={status:t.status,delta,item:r.item,turn:t.turn,...(r.rescued?{rescued:true}:{})}
  delete e.battle
  s.phase='expedition'
 }
 e.battleSeed=draw.seed()
 return s
}
function player(s){
 const stats=s.lab?{hp:600,mp:20,will:500,pSkill:460,pAtk:610,pDef:190,pMSkill:160,pMAtk:190,pMDef:185}:
 {hp:Math.max(0,s.stamina-s.preparedBodyBurden),mp:s.intelligence,will:Math.max(s.warrior,s.magic),pSkill:s.fightHidden,pAtk:s.swordHidden,pDef:s.defenseHidden??0,pMSkill:s.magicHidden,pMAtk:s.magicPowerHidden,pMDef:s.magicDefenseHidden}
 return {...stats,...(s.lab?{}:gear(s)),...(s.lab||s.outfit!==53?{}:{pMDef:equippedStats(s).pMDef}),gold:s.gold,warrior:s.warrior,magic:s.magic,pCritFlag:0,freePlayerMagic:Number((s.bag??[]).includes(37)),bagSpace:true,butlerRelation:s.butler}
}
class Pause extends Error{}
function battle(s,presentation){
 let i=0
 const motion=presentation?{opponent:null,frames:[]}:null
 try{
  const r=simulateMartialTournament({player:player(s),seed:s.seed,rivalWords:s.rivals,selector:0,choose:ctx=>{
   if(i===s.moves.length)throw Object.assign(new Pause(),{ctx})
   const move=s.moves[i++]
   if(motion&&i===s.moves.length)motion.opponent=ctx.opponent
   return move
  },observe:motion?({opponent,frame})=>{
   if(opponent===motion.opponent&&['pChoice','eChoice','drawPanel','winner'].includes(frame.type))motion.frames.push(frame)
  }:undefined})
  const a=r.award
  const bouts=r.stages.flatMap(({stage,games})=>games.filter(g=>g.kind==='player').map(g=>({
   stage,opponent:g.opponent,won:g.winner===1,bonus:g.bonus
  })))
  s.awards.push({year:s.date.year,place:a.place,wins:r.wins,bonus:a.bonus,delta:a.gold-s.gold,item:a.item??null,
   champion:r.placement.champion,runnerUp:r.placement.runnerUp,bouts,stages:r.stages.map(x=>x.games.map(g=>g.winner))})
   // Champion prize 恩賜之劍 (item 8) goes into the bag so it can be equipped or sold.
   if(a.item&&(s.bag?.length??0)<50)s.bag=[...(s.bag??[]),8]
  Object.assign(s,{phase:'post',gold:a.gold,warrior:a.warrior,magic:a.magic,butler:a.noWinsField,seed:r.seed,prompt:null})
 }catch(e){if(!(e instanceof Pause))throw e;s.prompt=e.ctx}
 if(motion?.frames.length)presentation.push({kind:'martial',opponent:motion.opponent,frames:motion.frames})
 return s
}
function fresh(name,blood='A',birthMonth=1,birthDay=2){
 return act(create(name,false,blood,birthMonth,birthDay),defaults.standardMarker)
}
function act(old,a,presentation){
 check(typeof a==='string'&&old.history.length<defaults.historyLimit(old.history))
 if(a===defaults.standardMarker){
  check(!old.lab&&old.phase==='plan'&&old.history.length===0)
  const s=defaults.standardActions.reduce((state,feature)=>act(state,feature),old)
  s.history=[a]
  return s
 }
 let s=structuredClone(old)
 s.history.push(a)
 switch(s.phase){
 case 'plan':{
  if(a==='daily-priority-enable'){
   check(s.daily&&!s.daily.monthly)
   s.daily.monthly=true;return s
  }
  if(a==='daily-events-enable'){
   check(s.workConditionsRules&&s.careRules&&s.vacationRules&&!s.daily)
   s.daily={age:s.age,parentYear:s.date.year}
   return s
  }
  if(a==='marriage-routes-enable'){check(!s.marriageRoutes);s.marriageRoutes=true;return s}
  if(a==='west-fixed-events-enable'){check(!s.westFixedRules);s.westFixedRules=true;s.westHouseRules=true;s.westSpringRules=true;return s}
  if(a==='west-spring-enable'){check(!s.westSpringRules);s.westSpringRules=true;return s}
  if(a==='west-house-enable'){check(!s.westHouseRules);s.westHouseRules=true;return s}
  if(a==='regional-expedition-enable'){
   check(!s.regionalExpeditionRules);s.regionalExpeditionRules=true;s.trailCarryRules=true;return s
  }
  if(a==='trail-carry-enable'){check(!s.trailCarryRules);s.trailCarryRules=true;return s}
  if(a==='recipe-enable'){check(s.workRules&&!s.recipeRules);s.recipeRules=true;return s}
  if(a==='egg-enable'){check(!s.eggRules);s.eggRules=true;return s}
  if(a==='dance-prize-enable'){check(!s.dancePrizeRules);s.dancePrizeRules=true;return s}
  if(a==='festival-prizes-enable'){check(s.artFestivalRules&&!s.festivalPrizeRules);s.festivalPrizeRules=true;return s}
  if(a==='festival-art-enable'){check(!s.artFestivalRules);s.artFestivalRules=true;return s}
  if(a==='coastal-charm-enable'){check(s.vacationRules&&s.trailCarryRules&&!s.coastalCharmRules);s.coastalCharmRules=true;return s}
  if(a==='closure-enable'){check(s.vacationRules&&s.seasonalWardrobe&&!s.closureRules);s.closureRules=true;return s}
  if(a==='vacation-enable'){check(s.careRules&&!s.vacationRules);s.vacationRules=true;return s}
  if(a==='care-enable'){check(s.healthRules&&!s.careRules);s.careRules=true;return s}
  if(a==='work-conditions-enable'){check(s.workRules&&s.healthRules&&!s.workConditionsRules);s.workConditionsRules=true;return s}
  if(a==='work-enable'){check(!s.workRules);s.workRules=true;return s}
  if(a==='health-enable'){check(!s.healthRules);s.healthRules=true;s.previousMonthHealth=healthStatus(s);return s}
  if(a==='allowance-market-enable'){check(s.allowanceOutingRules&&!s.allowanceMarketRules);s.allowanceMarketRules=true;return s}
  if(a==='rest-outing-enable'){check(s.allowanceOutingRules&&!s.restOutingRules);s.restOutingRules=true;return s}
  if(a==='allowance-outing-enable'){check(s.healthRules&&!s.allowanceOutingRules);s.allowanceOutingRules=true;return s}
  if(a==='daily-visitors-enable'){check(!s.dailyVisitors);s.dailyVisitors=true;return s}
  if(a==='bounty-enable'){check(!s.dragonBounties);s.dragonBounties=true;return s}
  if(a==='adulthood'){
   check(s.age===18&&s.monthClosed,'需完成滿十八歲當月')
   const result=occupation(s)
   s.phase='ending';s.ending=result;return s
  }
  if(a==='gear-region-accessory4')return equipRegionalAccessory(s,4)
  if(/^gear[1-9][0-9]?$/.test(a))return equip(s,Number(a.slice(4)))
  if(a==='castle-fidelity-enable'){check(!s.castleFidelity);s.castleFidelity=true;return s}
  if(a.startsWith('special-event:')){const [,evId,idxStr]=a.split(':');const res=applyEventChoice(s,evId,Number(idxStr));res.state.lastSpecialEvent={id:evId,reply:res.reply,voiceId:res.voiceId,portraitId:res.portraitId};return res.state}
  if(a.startsWith('diet:')){const k=a.slice(5);check(Object.hasOwn(DIET_POLICIES,k),'無效的飲食方針');s.diet=k;s.dietPolicy=DIET_POLICIES[k].idx;return s}
  if(a==='father-talk'){s.phase='father-talk';return s}
  if(a==='home-items'){s.phase='home-items';return s}
  if(a==='wardrobe'){s.phase='wardrobe';return s}
  if(a==='fortune'){s.phase='fortune';s.fortuneReturn='plan';return s}
  if(a.startsWith('career-anchor:set:'))return setCareerAnchor(s,a.slice(18))
  if(a==='career-anchor:clear')return clearCareerAnchor(s)
  if(a==='castle'){
   if(s.castleFidelity){check(s.castleDateVisited!==dayKey(s),'今天已經拜訪過王城。');s.castleDateVisited=dayKey(s);s.castleCount=add16(s.castleCount??0,1)}
   s.phase='castle';return s
  }
  if(a==='town'||a==='town-z'){
   s.phase='town';s.special=a==='town-z';return s
  }
  const region=expeditionRegion(a)
  if(region){check(!s.restaurantDebt,'第一期須在餐廳打工抵餐費。');return departExpedition(s,region)}
  if(a.startsWith('itinerary:')){
   check(!(s.age>=18&&s.monthClosed),'已滿十八歲，請進入成年結局')
   const agenda=a.slice(10).split(',')
   check(agenda.length===s.queue.length&&agenda.some(expeditionRegion))
   if(s.restaurantDebt)check(agenda[0]==='job37','第一期須在餐廳打工抵餐費。')
   for(const [index,job] of agenda.entries()){
    checkRestMenu(s,job)
    const to=expeditionRegion(job)
    check(to?expeditionAvailable(s,to):course(job,s.log)||job==='free'||canWatch(s,job)||(s.vacationRules&&Object.hasOwn(travelKinds,job))||(s.careRules&&Object.hasOwn(careKinds,job))||jobAllowed(s,job)||(index===0&&s.restaurantDebt&&job==='job37'))
   }
   s.itinerary=agenda
   return runItinerarySlot(s,presentation)
  }
  if(!a.startsWith('month:')){check(!(s.age>=18&&s.monthClosed),'已滿十八歲，請進入成年結局');checkRestMenu(s,a);return schedule(s,a,presentation)}
  check(!(s.age>=18&&s.monthClosed),'已滿十八歲，請進入成年結局')
  const jobs=a.slice(6).split(',')
  check(jobs.length===s.queue.length,'需填滿剩餘行程')
  for(const job of jobs)checkRestMenu(s,job)
  if(s.daily){s.itinerary=jobs;return runItinerarySlot(s,presentation)}
  return jobs.reduce((state,job,i)=>{
   if(state.phase==='mountain-closed'){
    state.afterTrip??=[]
    state.afterTrip.push(job)
    return state
   }
   try{return schedule(state,job,presentation)}catch(e){throw Error('第 '+(i+1)+' 期未完成，整份安排未套用。'+e.message)}
  },s)
 }
 case 'daily-intervention':
  check(a==='daily-continue')
  delete s.daily.loss
  return finish(s,clock(s.seed),true,true,true)
 case 'daily-missing':{
  check(a==='daily-wait')
  const p=s.queue[0],days=monthLength(p.year,p.month)
  for(let i=0;i<days;i++)s=advanceDate(s,nextDate(s.date))
  const loss=Daily.reduceRatings(s,careerInput(s).ratings,true)
  s.log.push({...p,hi:days,job:'daily-wait',loss,delta:0,work:0,wins:0})
  s.daily.age=s.age;s.daily.parentYear=s.date.year
  delete s.daily.missing
  s.monthClosed=false
  Daily.refresh(s,true)
  return finish(s,clock(s.seed),true,true,true)
 }
 case 'daily-duel':
  check(a==='duel-hit'||a==='duel-magic')
  return require('./daily-duel.cjs').play(s,player(s),careerInput(s).ratings,healthStatus(s).illness,a)
 case 'duel-result':
 case 'daily-event':
  if(s.phase==='daily-event'&&s.log.at(-1).dailyEvent.id===21){
   check(a==='duel-accept'||a==='duel-refuse')
   return require('./daily-duel.cjs').play(s,player(s),careerInput(s).ratings,healthStatus(s).illness,a)
  }
  check(a==='daily-continue')
  s.phase=s.itinerary?.length?'itinerary':'plan'
  return s.queue.length?s:finish(s,clock(s.seed))
 case 'daily-offer':{
  check(a==='daily-discourage'||a==='daily-allow')
  const draw=clock(s.seed)
  Daily.follow(s,a==='daily-discourage',draw)
  return settleMonth(s,draw)
 }
 case 'mountain-closed':{
  check(a==='vacation-mountain'||a==='vacation-coast')
  if(a==='vacation-mountain'){if(s.history.at(-1)==='vacation-mountain')s.history.pop();return s}
  const {paidTrip,afterTrip=[]}=s
  delete s.paidTrip
  delete s.afterTrip
  s.phase='plan'
  s=schedule(s,a,presentation,paidTrip)
  if(s.itinerary?.length&&s.phase==='plan')s.phase='itinerary'
  for(const [i,job] of afterTrip.entries()){
   s=schedule(s,job,presentation)
   if(s.phase==='mountain-closed'){
    if(i+1<afterTrip.length)s.afterTrip=afterTrip.slice(i+1)
    break
   }
  }
  return s
 }
 case 'itinerary':
  check(a==='itinerary-next'||a==='itinerary-free')
  s.phase='plan'
  if(a==='itinerary-free')s.itinerary=s.itinerary.map(()=>s.careRules&&healthStatus(s).sick?'care-steward':'free')
  return runItinerarySlot(s,presentation)
 case 'expedition-queued':{
  check(a==='scheduled-expedition')
  const [next,...rest]=s.itinerary
  const region=expeditionRegion(next)
  check(region)
  if(rest.length)s.itinerary=rest
  else delete s.itinerary
  s.phase='plan'
  return departExpedition(s,region)
 }
 case 'expedition-secondary':return chooseSouthSpecial(s,a,presentation)
 case 'expedition-combat':{
  const action={'forest-hit':'attack','forest-spell':'spell','forest-pill':'pill','forest-bomb':'bomb'}
  const t=s.expedition.battle
  check(Object.hasOwn(action,a)&&!(a==='forest-pill'&&(t.guardian||t.dragon&&!t.eastDragon))&&
    (a!=='forest-bomb'||t.eastDragon||t.secondary||(!t.guardian&&!t.dragon)))
  const draw=forestDraw(s)
  if(a==='forest-pill'||a==='forest-bomb'){
   const i=s.bag?.indexOf(a==='forest-pill'?16:17)??-1
   check(i>=0,'行囊沒有這件道具。')
   s.bag.splice(i,1)
  }
  s.expedition.battle=t.secondary?event1Turn(t,action[a],draw):runTrialRound(t,action[a],draw)
  return concludeForestRound(s,draw)
 }
 case 'expedition': {
  const use=/^forest-use:([1-9][0-9]?):(16|39|104|105)$/.exec(a)
  if(use){
   const e=s.expedition,day=Number(use[1]),item=Number(use[2]),index=s.bag?.indexOf(item)??-1
   check(index>=0&&!e.lastBattle&&!e.eastDragonPending&&day>=s.date.day&&day<=e.period.hi,'這個道具現在不能使用。')
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   if(item===16){
    const draw=forestDraw(s),v=e.vitals??expeditionVitals(s.stamina,s.preparedBodyBurden,s.intelligence,s.warrior,s.magic)
    const r=expeditionMedicine(v,draw)
    e.vitals={...v,hp:r.hp}
    e.battleSeed=draw.seed()
    e.lastItem={item,gained:r.gained}
    s.bag.splice(index,1)
   }else{
    s=useHomeItem(s,index)
    e.lastItem={item,field:s.homeItemReceipt.field,delta:s.homeItemReceipt.delta}
    delete s.homeItemReceipt
   }
   return s
  }
  if(a==='forest-battle-continue'){
   check(s.expedition.lastBattle)
   const {status}=s.expedition.lastBattle
   if(status===2)return finishExpedition(s,s.date.day)
   delete s.expedition.lastBattle
   return s
  }
  check(!s.expedition.lastBattle)
  const special=/^(east|south|west|north)-special-open:([1-9][0-9]?)(?::([1-9][0-9]?))?$/.exec(a)
  if(special)return openRegionalSpecial(s,Number(special[2]),special[1],special[3]?Number(special[3]):1)
  const east=/^east-dragon-(gate|spare|fight):([1-9][0-9]?)(?::(\d{1,3}):(\d{1,3}):(\d{1,4}))?$/.exec(a)
  if(east){
   const e=s.expedition,day=Number(east[2]),choice=east[1],area={east:1,south:3,north:4}[e.region]
   check(area&&day>=s.date.day&&day<=e.period.hi)
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   const draw=forestDraw(s)
   if(choice==='gate'){
    check(!e.eastDragonPending)
    check((area===1)===(east[3]===undefined))
    const first=Number(!!s.eastDragonWon),second=Number(!!s.southDragonWon),third=Number(!!s.northDragonWon),seen=Number(!!e.eastDragonSeen)
    const event=area===1?forestStoryTrigger(53,49,{priorChain:first,dragonEncounter:seen},draw):
     regionalDragonOpportunity({area,x:Number(east[3]),y:Number(east[4]),signal:Number(east[5]),first,second,third,seen},draw)
    if(event)e.eastDragonPending=area===1?true:area===3?2:3
    e.battleSeed=draw.seed()
    return s
   }
   check(e.eastDragonPending&&east[3]===undefined)
   if(choice==='spare'){
    const r=concludeEastDragon(s,0,'spare',draw)
    e.loot=(e.loot??0)+r.gold-s.gold
    s.gold=r.gold
    return s
   }
   check(forestGearAllowed(s),'這組裝備的原版效果尚未核對。')
   const v=e.vitals??expeditionVitals(s.stamina,s.preparedBodyBurden,s.intelligence,s.warrior,s.magic)
   check(v.hp>0,'沒有足夠生命參戰。')
   e.vitals=v
   e.battle=eastDragonTrial(e.eastDragonPending===true?1:e.eastDragonPending,v,forestGear(s),s.magicHidden,s.magicPowerHidden)
   s.phase='expedition-combat'
   return s
  }
  check(!s.expedition.eastDragonPending)
  const springRing=/^west-spring-ring:(return|keep):([1-9][0-9]?)$/.exec(a)
  if(springRing){
   const [,choice,when]=springRing,day=Number(when),e=s.expedition,index=s.bag?.indexOf(22)??-1
   check(e.region==='west'&&s.westSpringRules&&westSpringVisit(s)==='wet'&&index>=0&&day>=s.date.day&&day<=e.period.hi)
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   s.westSpringSeen=true
   s.westSpringRingDecision={choice,date:{...s.date}}
   if(s.westFixedRules){
    e.westSpringSeen=true;s.westLastFixedEvent=0x1c
    if(choice==='return')s.westSpringReturnedOn={...s.date}
    else s.westSpringKeptMonth=s.date.month
   }
   if(choice==='return'){
    s.bag.splice(index,1)
    s.temperament=add16(s.temperament,50)
   }else s.sense=sub16(s.sense,require('./adventure-motion.cjs').westSpringRingLoss(s.sense))
   return s
  }
  const spring=/^west-spring:([1-9][0-9]?)$/.exec(a)
  if(spring){
   const day=Number(spring[1]),e=s.expedition
   const visit=westSpringVisit(s)
   check(e.region==='west'&&s.westSpringRules&&visit&&(visit==='dry'||!s.bag?.includes(22))&&day>=s.date.day&&day<=e.period.hi)
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   if(visit==='wet')s.sense=add16(s.sense,2)
   s.westSpringSeen=true
   if(s.westFixedRules){e.westSpringSeen=true;s.westLastFixedEvent=0x1c}
   return s
  }
  const hut=/^west-house-crystal:(grow|shrink|slim|leave)$/.exec(a)
  if(hut){
   const e=s.expedition,count=s.bag?.filter(id=>id===27).length??0
   check(e.region==='west'&&s.westHouseRules&&!e.westCrystalSeen&&count>0)
   const before=appearance(s),after=westHouseCrystalChoice(hut[1],before.height,before.weight)
   if(after.height!==before.height)s.westHouseHeightDelta=add16(s.westHouseHeightDelta??0,after.height-before.height)
   if(after.weight!==before.weight)s.westHouseWeightDelta=add16(s.westHouseWeightDelta??0,after.weight-before.weight)
   s.bag=s.bag.filter(id=>id!==27)
   if(s.forestCrystalCount!==undefined)s.forestCrystalCount=Math.max(0,sub16(s.forestCrystalCount,count))
   e.westCrystalSeen=true
   if(s.westFixedRules)s.westLastFixedEvent=0x23
   s.westCrystalVisits=add16(s.westCrystalVisits??0,1)
   s.westCrystalDecision={choice:hut[1],date:{...s.date},consumed:count}
   return s
  }
  if(a==='west-house'){
   const e=s.expedition
   check(e.region==='west'&&s.westHouseRules&&!s.bag?.includes(27))
   if(e.westHouseResident)e.westHouseVisits=add16(e.westHouseVisits??0,1)
   return s
  }
  const banquet=/^west-banquet:([1-9][0-9]?):([0-9]{1,3}):([0-9]{1,3}):(leave|[0-4])$/.exec(a)
  if(banquet){
   const day=Number(banquet[1]),x=Number(banquet[2]),y=Number(banquet[3]),choice=banquet[4]
   check(s.marriageRoutes&&s.expedition.region==='west'&&demonBanquetGate(x,y,s.expedition.demonBanquetSeen)&&day>s.expedition.period.lo&&day>=s.date.day&&day<=s.expedition.period.hi)
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   s.expedition.demonBanquetSeen=true
   if(s.westFixedRules)s.westLastFixedEvent=0x31
   s.demonBanquetVisits=add16(s.demonBanquetVisits??0,1)
   if(s.faith<20)s.sin=add16(s.sin??0,80)
   else if(choice!=='leave'){
    const draw=forestDraw(s),stat=demonBoonStats[Number(choice)]
    const bonus=44+draw(16),cost=9+draw(11)
    s.expedition.battleSeed=draw.seed()
    s[stat]=add16(s[stat],bonus)
    s.faith=Math.max(0,sub16(s.faith,cost))
    s.sin=add16(s.sin??0,25)
    s.demonBargains=add16(s.demonBargains??0,1)
    s.lastDemonBoon={stat,bonus,cost,date:{...s.date}}
   }
   return s
  }
  const gift=/^west-elder-gift:(accept|decline)$/.exec(a)
  if(gift){
   const e=s.expedition
   check(e.region==='west'&&e.westElderGift&&!s.westElderDressGift)
   if(gift[1]==='accept'){
    check((s.bag?.length??0)<50)
    s.bag=[...(s.bag??[]),53]
    s.westElderDressGift=true
   }
   s.westElderGiftDecision={accepted:gift[1]==='accept',date:{...s.date}}
   delete e.westElderGift
   return s
  }
  check(!s.expedition.westElderGift,'請先回覆老龍的贈禮。')
  const elder=/^west-elder:([1-9][0-9]?)$/.exec(a)
  if(elder){
   const e=s.expedition,day=Number(elder[1])
   check(e.region==='west'&&!e.elderSeen&&day>=s.date.day&&day<=e.period.hi)
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   const result=westElderVisit(s.westElderVisits,s.age,s.charm,s.westFixedRules?westElderOptions(s):null)
   check(result)
   s.westElderVisits=add16(s.westElderVisits??0,1)
   if(result.affinity)s.westElderAffinity=add16(s.westElderAffinity??0,1)
   if(result.gold)s.gold=creditWallet(s.gold,result.gold)
   if(result.offer)s.expedition.westElderGift=true
   s.expedition.elderSeen=true
   if(s.westFixedRules)s.westLastFixedEvent=0x20
   return s
  }
  const tree=/^east-tree:(no|yes):([1-9][0-9]?)$/.exec(a)
  if(tree){
   const day=Number(tree[2]),accept=tree[1]==='yes'
   check(day>=s.date.day&&day<=s.expedition.period.hi)
   const result=treeVisit(s,accept)
   check(result.lock&&(!accept||result.offers))
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   s.expedition.treeEncounter=true
   s.eastTreeVisits=result.visits
   if(accept){
    // Keep learned values separate from equipment bonuses. The change
    // to effective magic defence likewise applies to its underlying word.
    s.fightHidden=add16(s.fightHidden,-5)
    s.magicHidden=result.magicSkill
    s.magicPowerHidden=result.magicAttack
    s.magicDefenseHidden=add16(s.magicDefenseHidden,5)
   }
   return s
  }
  const camp=/^expedition-camp:([1-9][0-9]?):(stump|ruins|island-ball|island-tea|unicorn-return|unicorn-keep|rest)$/.exec(a)
  if(camp){
   const e=s.expedition,day=Number(camp[1]),zone=camp[2]
   check(day>=s.date.day&&day<=e.period.hi)
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   const draw=forestDraw(s)
   e.campNights=(e.campNights??0)+1
   if(zone==='stump'||zone==='island-ball'){
    const wantRegion=zone==='stump'?'east':'south'
    check(e.region===wantRegion&&!e.fairyBallSeen)
    const r=fairyBallResult(e.region,s.sense,draw)
    check(r,'感受不足，無法觸發妖精的舞會。')
    s.stamina=Math.max(0,sub16(s.stamina,r.staminaLoss))
    s.art=add16(s.art,r.artGain)
    s.stress=0
    e.fairyBallSeen=true
    s.fairyBallVisits=add16(s.fairyBallVisits??0,1)
    s.lastCampEvent={...r,date:{...s.date}}
   }else if(zone==='ruins'||zone==='island-tea'){
    const wantRegion=zone==='ruins'?'east':'south'
    check(e.region===wantRegion&&!e.fairyTeaSeen)
    const r=fairyTeaResult(e.region,s.sense,draw)
    check(r,'感受不足，無法觸發妖精的茶會。')
    s.cook=add16(s.cook,r.cookGain)
    s.stress=0
    e.fairyTeaSeen=true
    s.fairyTeaVisits=add16(s.fairyTeaVisits??0,1)
    s.lastCampEvent={...r,date:{...s.date}}
   }else if(zone==='unicorn-return'||zone==='unicorn-keep'){
    const idx=s.bag?.indexOf(23)??-1
    check(!e.unicornSeen&&idx>=0,'行囊內沒有獨角獸之笛。')
    const choice=zone==='unicorn-return'?'return':'keep'
    const r=unicornCampResult(choice,s.sense,s.temperament)
    if(r.consumeItem)s.bag=s.bag.filter((_,i)=>i!==idx)
    s.sense=r.sense
    s.temperament=r.temperament
    e.unicornSeen=true
    s.unicornVisits=add16(s.unicornVisits??0,1)
    s.unicornDecision={choice,date:{...s.date},temperamentLoss:r.temperamentLoss}
    s.lastCampEvent={...r,date:{...s.date}}
   }else{
    s.lastCampEvent={event:'camp_rest',region:e.region,date:{...s.date}}
   }
   e.battleSeed=draw.seed()
   return s
  }
  const demonDeal=/^west-demon-deal:([1-9][0-9]?):(power|cash|cash-haggle|refuse)$/.exec(a)
  if(demonDeal){
   const e=s.expedition,day=Number(demonDeal[1]),choice=demonDeal[2],idx=s.bag?.indexOf(24)??-1
   check(e.region==='west'&&!e.westDemonDealSeen&&idx>=0&&day>=s.date.day&&day<=e.period.hi)
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   const r=westDemonDealResult(choice,s)
   if(r.consumeItem)s.bag=s.bag.filter((_,i)=>i!==idx)
   e.westDemonDealSeen=true
   s.westDemonDealVisits=add16(s.westDemonDealVisits??0,1)
   s.westDemonDealDecision={choice,date:{...s.date},goldGain:r.goldGain}
   if(r.battle){
    check(forestGearAllowed(s),'這組裝備的原版效果尚未核對。')
    const v=e.vitals??expeditionVitals(s.stamina,s.preparedBodyBurden,s.intelligence,s.warrior,s.magic)
    check(v.hp>0,'沒有足夠生命參戰。')
    e.vitals=v
    e.battle=westDemonDealTrial(v,forestGear(s),s.magicHidden,s.magicPowerHidden)
    s.phase='expedition-combat'
    return s
   }
   if(r.goldGain){
    e.loot=(e.loot??0)+r.goldGain
    s.gold=r.gold
   }
   s.magicPowerHidden=r.magicPowerHidden
   s.temperament=r.temperament
   s.charm=r.charm
   s.moral=r.moral
   return s
  }
  const northHut=/^north-house-crystal:(grow|shrink|slim|leave)$/.exec(a)
  if(northHut){
   const e=s.expedition,count=s.bag?.filter(id=>id===27).length??0
   check(e.region==='north'&&!e.northCrystalSeen&&count>0)
   const before=appearance(s),after=westHouseCrystalChoice(northHut[1],before.height,before.weight)
   if(after.height!==before.height)s.westHouseHeightDelta=add16(s.westHouseHeightDelta??0,after.height-before.height)
   if(after.weight!==before.weight)s.westHouseWeightDelta=add16(s.westHouseWeightDelta??0,after.weight-before.weight)
   s.bag=s.bag.filter(id=>id!==27)
   if(s.forestCrystalCount!==undefined)s.forestCrystalCount=Math.max(0,sub16(s.forestCrystalCount,count))
   e.northCrystalSeen=true
   s.northCrystalVisits=add16(s.northCrystalVisits??0,1)
   s.northCrystalDecision={choice:northHut[1],date:{...s.date},consumed:count}
   return s
  }
  if(/^north-chest:[123]$/.test(a)){
   const id=Number(a.at(-1)),reward=NORTH_CHESTS[id]
   check(s.expedition.region==='north'&&!s.northChests?.includes(id))
   if(reward.item)check((s.bag?.length??0)<50,'行囊已滿')
   s.northChests=[...(s.northChests??[]),id]
   if(reward.item)forestCarry(s,reward.item,reward.type)
   else{
    const before=s.gold
    s.gold=creditWallet(before,reward.gold)
    s.expedition.loot=(s.expedition.loot??0)+s.gold-before
   }
   return s
  }
  const rolledPickup=/^(east|south|north|west)-pickup:([1-9][0-9]?)$/.exec(a)
  if(rolledPickup){
   const region=rolledPickup[1],day=Number(rolledPickup[2])
   check(s.expedition.region===region&&day>=s.date.day&&day<=s.expedition.period.hi)
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   const draw=forestDraw(s)
   const pick=forestPickupResult(draw)
   const award=forestPickupAward(s.gold,s.bag?.length??0,pick.item,pick.gold)
   if(award.item)forestCarry(s,award.item,trailFindItems[award.item].type)
   if(award.gold!==s.gold){
    s.expedition.loot=(s.expedition.loot??0)+award.gold-s.gold
    s.gold=award.gold
   }
   s.expedition.lastPickup={...pick,awardedItem:award.item,goldGain:award.gold-s.gold,day}
   s.expedition.battleSeed=draw.seed()
   return s
  }
  if(/^south-chest:[123]$/.test(a)){
   const id=Number(a.at(-1)),reward=southAwards[id]
   check(s.expedition.region==='south'&&!s.southChests?.includes(id))
   if(reward.item)check((s.bag?.length??0)<50,'行囊已滿')
   s.southChests=[...(s.southChests??[]),id]
   if(reward.item)forestCarry(s,reward.item,4000)
   else{
    const before=s.gold
    s.gold=creditWallet(before,reward.gold)
    s.expedition.loot=(s.expedition.loot??0)+s.gold-before
   }
   return s
  }
  if(a==='north-bridge-close'){
   check(s.expedition.region==='north'&&s.northStairsSeen&&!s.northBridgeGone)
   s.northBridgeGone=true
   return s
  }
  if(a==='north-stairs'){
   check(s.expedition.region==='north'&&s.guardianCleared&&s.northBlessing&&!s.northStairsSeen)
   s.northStairsSeen=true
   return s
  }
  if(a==='north-blessing'){
   check(s.expedition.region==='north'&&s.guardianCleared&&!s.northBlessing)
   const stat=['temperament','sense','moral','intelligence','faith','charm','temperament','sense','intelligence','sense'][s.planet]
   check(stat&&Number.isInteger(s[stat]))
   s[stat]=add16(s[stat],100)
   s.northBlessing=stat
   return s
  }
  const guardian=/^north-(?:fight|talk):([1-9][0-9]?)$/.exec(a)
  if(guardian)return startGuardian(s,Number(guardian[1]))
  const strike=/^(east|south|north|west)-attack:([1-9][0-9]?):([1-9])$/.exec(a)
  if(strike)return forestAttack(s,Number(strike[2]),Number(strike[3]),strike[1])
  // The lab's map clock is not part of the career seed. Record the
  // sampled outcome, not the wall clock, so return/save replay is deterministic.
  const found=/^(east|south|north|west)-find:([1-9][0-9]?):(i|g)([1-9][0-9]?)$/.exec(a)
  if(found){
   const day=Number(found[2]),value=Number(found[4]),item=found[3]==='i'
   check(s.expedition.region===found[1]&&day>=s.date.day&&day<=s.expedition.period.hi)
   const award=forestPickupAward(s.gold,s.bag?.length??0,item?value:0,item?0:value)
   while(s.date.day<day)s=advanceDate(s,nextDate(s.date))
   if(award.item)forestCarry(s,award.item,trailFindItems[award.item].type)
   if(award.gold!==s.gold){
    s.expedition.loot=(s.expedition.loot??0)+award.gold-s.gold
    s.gold=award.gold
   }
   return s
  }
  const dragon=/^west-fight:([1-9][0-9]?)$/.exec(a)
  if(dragon)return startDragon(s,Number(dragon[1]))
  if(a==='west-pay'||a==='west-leave'||a==='west-out'){
   check(s.expedition.region==='west')
   const inside=!!s.expedition.insideRuins
   check(inside===(a==='west-out'))
   if(inside)delete s.expedition.insideRuins
   else{
    const gate=ruinsResult(s.gold,a==='west-pay'?0:1)
    check(a!=='west-pay'||gate.offered)
    if(gate.pass){
     s.expedition.insideRuins=true
     s.expedition.loot=(s.expedition.loot??0)-200
     s.gold=gate.gold
    }
    s.ruinsVisits=(s.ruinsVisits??0)+1
   }
   return s
  }
  if(a==='west-item:1'){
   check(s.expedition.insideRuins||s.westDragonCleared)
   check(s.expedition.region==='west'&&!s.westChests?.includes(1))
   check((s.bag?.length??0)<50,'行囊已滿')
   s.westChests=[...(s.westChests??[]),1]
   s.bag=[...(s.bag??[]),28]
   return s
  }
  if(/^west-chest:[234]$/.test(a)){
   const id=Number(a.at(-1))
   check(s.expedition.region==='west'&&!s.westChests?.includes(id))
   const before=s.gold
   s.gold=creditWallet(before,westGold(id))
   s.westChests=[...(s.westChests??[]),id]
   s.expedition.loot=(s.expedition.loot??0)+s.gold-before
   return s
  }
  if(a==='east-item:2'){
   check(s.expedition.region==='east'&&!s.eastChests?.includes(2))
   const item=chestItem(s.bag?.length??0,50)
   check(item,'行囊已滿')
   s.eastChests=[...(s.eastChests??[]),2]
   s.bag=[...(s.bag??[]),item]
   return s
  }
  if(/^east-chest:[13]$/.test(a)){
   const id=Number(a.at(-1))
   check(s.expedition.region==='east'&&!s.eastChests?.includes(id))
   s.eastChests=[...(s.eastChests??[]),id]
   const before=s.gold
   s.gold=creditWallet(before,chestAmount(id))
   s.expedition.loot=(s.expedition.loot??0)+s.gold-before
   return s
  }
  check(/^expedition-return:[1-9][0-9]?$/.test(a))
  return finishExpedition(s,Number(a.split(':')[1]))
 }
 case 'father-talk':{
  if(a==='back'){s.phase='plan';return s}
  const h=s.healthRules?healthStatus(s):null
  if(h&&(h.sick||h.bad)&&['father-recent','father-allowance','father-reprimand'].includes(a)){
   s=abnormalTalk(s,a.slice(7),h);s.phase='father-reply';return s
  }
  check(h||appearance(s).pose==='standing','請先啟用生病與不良事件')
  if(a==='father-allowance')s=allowance(s)
  else if(a==='father-reprimand')s=reprimand(s)
  else{
   check(['father-recent','father-study','father-other'].includes(a))
   const draw=clock(s.seed)
   if(a==='father-recent')s=recentTalk(s,draw(1,7))
   if(a==='father-study')s=newTopic(s,'study',draw(1,3),careerInput(s))
   if(a==='father-other')s=newTopic(s,'other',draw(1,13),appearance(s))
   s.seed=draw.seed()
  }
  s.phase='father-reply';return s
 }
 case 'father-reply':
  check(a==='back');delete s.fatherReply;s.phase='father-talk';return s
 case 'home-items':{
  if(a==='back'){s.phase='plan';return s}
  const match=/^home-item-offer:([0-9]|[1-4][0-9])$/.exec(a)
  check(match&&Object.hasOwn(homeItems,s.bag?.[Number(match[1])]),'此物品不能在家使用。')
  s.homeItemIndex=Number(match[1]);s.phase='home-item-offer';return s
 }
 case 'home-item-offer':{
  check(a==='home-item-use'||a==='back')
  if(a==='home-item-use')s=useHomeItem(s,s.homeItemIndex)
  delete s.homeItemIndex;s.phase=a==='back'?'home-items':'home-item-result';return s
 }
 case 'home-item-result':
  check(a==='back');delete s.homeItemReceipt;s.phase='home-items';return s
 case 'town':
  if(a==='back'){s.phase='plan';delete s.special;return s}
  if(a==='arms'){s.phase='arms';s.seed=next(s.seed);return s}
  if(a==='clothes'){s.phase='clothes';delete s.special;return s}
  if(a==='hospital'){check(s.careRules);s.phase='hospital';delete s.special;return s}
  if(a==='church-visit'){s.phase='church-visit';return s}
  if(a==='fortune'){s.phase='fortune';s.fortuneReturn='town';return s}
  if(a.startsWith('career-anchor:set:'))return setCareerAnchor(s,a.slice(18))
  if(a==='career-anchor:clear')return clearCareerAnchor(s)
  if(a==='market'){delete s.special;s.phase='market';s.seed=next(s.seed);return s}
  if(a==='restaurant'){
   delete s.special
   s.phase='restaurant'
   if(!s.restaurantDebt&&s.lastMeal!==mealDate(s))s.seed=next(s.seed)
   return s
  }
  if(a==='donate'){
   check(s.gold>=100,'持有金額不足')
   s.gold-=100;s.sin=Math.max(0,(s.sin??0)-10);s.donations=(s.donations??0)+1;return s
  }
  check(s.special&&a==='mystery')
  delete s.special
  s.seed=next(s.seed);s.phase='mystery'
  return s
 case 'castle':
  if(a==='back'){s.phase='plan';return s}
  if(a==='castle-officer'){
   check(castleDateRoster(s.date,s.jesterHomeVisits).officer)
   s.officerVisits=add16(s.officerVisits??0,1)
   s.phase='castle-officer';return s
  }
  const person=a.slice('castle-'.length)
  if(s.castleFidelity){
   check(a.startsWith('castle-')&&castleOriginalMenu(s.date,s.jesterHomeVisits).includes(person),'今日本人未在王城')
   const cap=x=>Math.max(0,Math.min(100,x??0))
   if(person==='guard'){
    s.castleVisit=castleOriginalAudience('guard',cap(s.mannerHidden),equippedStats(s).temperament,s.guardRelationship??0)
    s.guardRelationship=(s.guardRelationship??0)+s.castleVisit.gain
   }else if(person==='jester'){
    const detail=castleOriginalAudience(person,cap(s.mannerHidden),cap(s.conversationHidden),careerInput(s).ratings[2])
    s.sense=add16(s.sense,detail.sense)
    if(detail.result==='talked')s.knightAudiences=add16(s.knightAudiences??0,1)
    if(detail.socialCost)s.socialRatingPenalty=(s.socialRatingPenalty??0)+detail.socialCost
    s.castleVisit={...detail,person}
   }else{
    const stats=castleOriginalVisitors[person],total=s.castleOriginalRelations?.[person]??0
    const value=stats.field.endsWith('Hidden')?cap(s[stats.field]):s[stats.field]
    const detail=castleOriginalAudience(person,cap(s.mannerHidden),value,total)
    s.castleOriginalRelations={...s.castleOriginalRelations,[person]:total+detail.gain}
    s.castleVisit={...detail,person}
   }
   s.phase='castle-guard';return s
  }
  check(a.startsWith('castle-')&&(['guard','knight'].includes(person)||Object.hasOwn(castleVisitors,person))&&guardAllowed(s),'請先換回平常衣服並卸下裝備')
  if(person==='knight'){
   const social=careerInput(s).ratings[2]
   const detail=knightAudience(Math.max(0,Math.min(100,s.conversationHidden)),social)
   s.sense=add16(s.sense,detail.sense)
   if(detail.result==='talked')s.knightAudiences=add16(s.knightAudiences??0,1)
   if(detail.socialCost)s.socialRatingPenalty=(s.socialRatingPenalty??0)+detail.socialCost
   s.castleVisit={...detail,person}
   s.phase='castle-guard';return s
  }
  if(person==='jester')check(castleDateRoster(s.date,s.jesterHomeVisits).jester)
  if(person!=='guard'){
   const stats=castleVisitors[person],total=s.castleRelations?.[person]??0
   const value=stats.field.endsWith('Hidden')?Math.max(0,Math.min(100,s[stats.field])):s[stats.field]
   const detail=castleAudience(person,Math.max(0,Math.min(100,s.mannerHidden)),value,total)
   s.castleRelations={...s.castleRelations,[person]:total+detail.gain}
   s.castleVisit={...detail,person}
   s.phase='castle-guard'
   return s
  }
  s.castleVisit=castleGuard(Math.max(0,Math.min(100,s.mannerHidden)),equippedStats(s).temperament,s.guardRelationship??0)
  s.guardRelationship=(s.guardRelationship??0)+s.castleVisit.gain
  s.phase='castle-guard'
  return s
 case 'dragon-proposal':{
  check(a==='dragon-proposal-accept'||a==='dragon-proposal-decline')
  if(a==='dragon-proposal-accept'){
   s.dragonBetrothed=true
   s.gold=creditWallet(s.gold,10000)
   s.moral=Math.max(0,sub16(s.moral,30))
   s.familyRelation=Math.max(0,sub16(s.familyRelation??0,20))
  }else{
   // 67:14C9 / 14DE, the refusal recovers the daughter's trust.
   s.temperament=add16(s.temperament,5)
   s.familyRelation=Math.min(100,add16(s.familyRelation??0,10))
  }
  if(s.westFixedRules){
   s.westDragonProposalResult={accepted:a==='dragon-proposal-accept',date:{...s.date}}
   s.phase='dragon-proposal-result'
   return s
  }
  return finish(s,clock(s.seed),true,true)
 }
 case 'dragon-proposal-result':
  check(a==='west-proposal-close')
  return finish(s,clock(s.seed),true,true)
 case 'dragon-bounty':{
  check(a==='bounty-claim'&&s.dragonBounties)
  const r=bountyPreview(s)
  check(r)
  Object.assign(s,{gold:r.gold,warrior:r.warrior,magic:r.magic,dragonBountyVisits:r.visits,
   dragonBountyPaid:r.flags.flatMap((flag,i)=>flag===2?[i+1]:[]),
   lastDragonBounty:{date:{...s.date},kind:r.kind,bonus:r.bonus,pay:r.pay,amount:r.amount}})
  return finish(s,clock(s.seed))
 }
 case 'visiting-merchant':{
  if(a==='merchant-leave')return finish(s,clock(s.seed),true,true)
  const id=/^merchant-offer:([0-9]+)$/.exec(a)
  check(id&&merchantStock.some(([item])=>item===Number(id[1])))
  s.merchantOffer=Number(id[1]);s.phase='visiting-merchant-offer';return s
 }
 case 'visiting-merchant-offer':{
  check(a==='merchant-confirm'||a==='merchant-cancel')
  const id=s.merchantOffer
  if(a==='merchant-confirm')s=merchantBuy(s,id)
  delete s.merchantOffer
  if(a==='merchant-confirm')return finish(s,clock(s.seed),true,true)
  s.phase='visiting-merchant';return s
 }
 case 'jester-home':
  check(a==='jester-continue')
  if(s.jesterHomeVisits===2&&(s.bag?.length??0)<50)s.bag=[...s.bag??[],38]
  return finish(s,clock(s.seed),true)
 case 'castle-officer':
  check(a==='officer-accept'||a==='officer-decline')
  if(a==='officer-accept')s.officerRelation=add16(s.officerRelation??0,12)
  s.officerReply=a==='officer-accept'
  s.phase='castle-officer-result';return s
 case 'castle-officer-result':
  check(a==='back');delete s.officerReply;s.phase='plan';return s
 case 'castle-guard':
  check(a==='back')
  delete s.castleVisit;s.phase='plan';return s
 case 'hospital':
  if(a==='back'){s.phase='town';return s}
  check(a==='hospital-treat'&&hospitalQuote(s).sick)
  {const r=hospitalTreatment(s);s={...r.state,phase:'hospital-result',hospitalReceipt:r.receipt};return s}
 case 'hospital-result':
  check(a==='back');delete s.hospitalReceipt;s.phase='town';return s
 case 'church-visit':
  if(a==='back'){s.phase='town';return s}
  check(a==='donate'&&s.gold>=100,'捐獻金額不足')
  s.gold-=100;s.sin=Math.max(0,(s.sin??0)-10);s.donations=(s.donations??0)+1;return s
 case 'restaurant':{
  if(a==='back'){s.phase='town';return s}
  check(!s.restaurantDebt,'請先到餐廳打工抵餐費')
  check(s.lastMeal!==mealDate(s),'今天已經用過餐')
  const id=Number(/^restaurant-order:(39|40|41)$/.exec(a)?.[1])
  check(meals.some(row=>row[0]===id))
  s.mealOffer=id;s.phase='restaurant-offer';return s
 }
 case 'restaurant-offer':
  check(a==='back'||a==='restaurant-confirm')
  if(a==='back'){delete s.mealOffer;s.phase='restaurant';return s}
  {const result=mealPurchase(s,s.mealOffer);s={...result.state,mealReceipt:result.receipt}
   delete s.mealOffer;s.phase='restaurant-result';return s}
 case 'restaurant-result':
  check(a==='back');delete s.mealReceipt;s.phase='town';return s
 case 'market':{
  if(a==='shop-sell'){s.phase='shop-sell';return s}
  if(a==='back'){s.phase='town';return s}
  const item=/^market-offer:(1[6-9]|2[01])$/.exec(a)
  check(item&&marketStock.some(([id])=>id===Number(item[1])))
  s.marketOffer=Number(item[1]);s.phase='market-offer';return s
 }
 case 'shop-sell':{
  if(a==='back'){s.phase='market';return s}
  const row=/^shop-sale:([0-9]|[1-4][0-9])$/.exec(a)
  check(row,'請選擇背包中的物品')
  s.saleIndex=Number(row[1]);check(saleCatalog(s)[s.saleIndex])
  s.phase='shop-sale-offer';return s
 }
 case 'shop-sale-offer':
  if(a==='shop-sale-confirm'){
   s=sellItem(s,s.saleIndex);s.phase='shop-sale-result'
  }else{check(a==='back');s.phase='shop-sell'}
  delete s.saleIndex;return s
 case 'shop-sale-result':
  check(a==='back');s.phase='shop-sell';return s
 case 'market-offer':
  check(a==='market-confirm'||a==='market-confirm-original'||a==='back')
  if(a==='market-confirm-original')s=purchaseMarket(s,s.marketOffer)
  // Existing saves use the legacy receipt without carry effects.
  if(a==='market-confirm')s=purchase(s,s.marketOffer,marketStock)
  delete s.marketOffer;s.phase='market';return s
 case 'arms':
  if(a==='back'){s.phase='town';return s}
  check(/^buy[1-9][0-9]?$/.test(a))
  return purchase(s,Number(a.slice(3)))
 case 'clothes':
  if(a==='back'){s.phase='town';return s}
  if(a.startsWith('buy-exp:'))return buyExpansionOutfit(s,a.slice(8))
  check(/^buy(?:44|45|46|47|48|49)$/.test(a))
  return buyClothing(s,Number(a.slice(3)))
 case 'seasonal':{
  const p=s.pendingSeason,already=(s.outfit??43)===p.target,owned=s.bag?.includes(p.target)
  if(owned&&!already)check(a==='season-wear'||a==='season-decline')
  else check(a==='season-continue')
  let loss=0,relief=0
  if(a==='season-wear'){
   s=wearClothing(s,p.target)
   const before=s.stress
   s.stress=Math.max(0,s.stress-5)
   relief=before-s.stress
  }else if(!owned&&!already){
   loss=Math.trunc(s.stamina/3)
   s.stamina-=loss
  }
  s.lastSeason={kind:p.kind,loss,relief}
  delete s.pendingSeason
  // With the opt-in dispatcher, a selected weather branch owns this month's modeled slot.
  return finish(s,clock(s.seed),true,!!s.dailyVisitors)
 }
 case 'fortune':
  if(a==='back'){s.phase=s.fortuneReturn||'plan';delete s.fortuneReturn;return s}
  if(a.startsWith('career-anchor:set:'))return setCareerAnchor(s,a.slice(18))
  if(a==='career-anchor:clear')return clearCareerAnchor(s)
  check(false,'無效的占卜屋指令')
 case 'wardrobe':
  if(a==='season-enable'){check(!s.seasonalWardrobe);s.seasonalWardrobe=true;return s}
  if(a==='back'){s.phase='plan';return s}
  if(a==='wardrobe:unequip')return unequipOuterOutfit(s)
  if(a.startsWith('wardrobe:base:'))return setBaseColor(s,a.slice(14))
  if(a.startsWith('wardrobe:equip:')){
   const target=a.slice(15)
   if(/^(?:4[3-9]|5[0-3])$/.test(target))return wearClothing(s,Number(target))
   return equipExpansionOutfit(s,target)
  }
  check(/^wear(?:4[3-9]|5[0-3])$/.test(a))
  return wearClothing(s,Number(a.slice(4)))
 case 'mystery-upper':
 case 'mystery-lower':
  if(a==='back'){s.phase='mystery';return s}
  check(/^buy[0-9]{1,3}$/.test(a))
  return buyMysteryGood(s,Number(a.slice(3)),s.phase)
 case 'mystery':
  if(a==='mystery-upper'||a==='mystery-lower'){s.phase=a;return s}
  check(['back','grant1','grant10'].includes(a))
  if(a!=='back'){s.gold=creditWallet(s.gold,a==='grant1'?1000:10000);s.phase='plan';return s}
  // Leaving the mystery shop returns to the street, like every other shop.
  s.phase='town';s.special=true
  return s
 case 'announcement':
  check(a==='continue');s.phase='choice';break
 case 'choice':
  check(a==='enter'||a==='festival-lobby'||a==='festival-cooking'||(a==='festival-dance'&&canDance(s))||(a==='festival-art'&&s.artFestivalRules&&s.artwork)||a==='skip'||a==='festival-rest')
  if(a==='festival-rest'||(a==='skip'&&s.daily)){
   const opening=s.gold
   const year=s.date.year
   s.gold=debitWalletRaw(s.gold,DIET_POLICIES[s.diet]?.cost??30)
   s.monthClosed=false
   for(let day=1;day<=31;day++){
    s=advanceDate(s,{year,month:10,day})
    const rest=freeActionDay(s.stress,s.familyRelation??0)
    s.stress=rest.stress
    if(s.familyRelation!==undefined)s.familyRelation=rest.word8a65
   }
   s.queue=[]
   s.log.push({year,month:10,lo:1,hi:31,job:'festival-rest',delta:s.gold-opening,wins:0,work:0,message:'『沒參加收穫季，只好留在家中悠閒的渡過了一個月。』'})
   return finish(s,clock(s.seed))
  }
  if(a==='skip'){s.phase='plan';break}
  s=advanceDate(s,nextDate(s.date));s.monthClosed=false
  if(a==='festival-dance'){s.phase='festival-dance';return s}
  if(a==='festival-art'){s.phase='festival-art';return s}
  if(a==='festival-cooking'){s.phase='festival-cooking';return s}
  if(a==='festival-lobby'){s.phase='festival-lobby';return s}
  s.phase='battle';s.moves=[];return battle(s)
 case 'festival-dance':{
  const match=/^festival-dress:(4[6-9]|5[0-3])$/.exec(a)
  check(match&&danceOutfits(s).includes(Number(match[1])))
  const id=Number(match[1]),fitting=danceCostume(id,s.age,appearance(s).form==='heavy')
  check(!fitting.tooYoung,'這件舞衣要滿 '+fitting.minAge+' 歲才能穿。')
  check(!fitting.tooHeavy,'這件舞衣目前穿不下，請換一件。')
  s.danceDress=id;s.phase='festival-dance-ready';return s
 }
 case 'festival-dance-ready':{
  if(a==='festival-dance-back'){delete s.danceDress;s.phase='festival-dance';return s}
  check(a==='festival-dance-perform'||a==='festival-dance-original')
  const draw=clock(s.seed),result=danceContest(s,draw)
  s=settleDance(s,result);s.seed=draw.seed()
  s.festivalResult={kind:'dance',year:s.date.year,...result,...(a==='festival-dance-original'?{presentation:true,dress:s.danceDress,visualDress:danceVisualDress(s.danceDress,s.history)}: {})};s.phase='festival-contest-result';return s
 }
 case 'festival-art':{
  check(a==='festival-show-art'||a==='festival-art-original')
  const draw=clock(s.seed),result=artContest(s,draw)
  s=settleArt(s,result);s.seed=draw.seed()
  s.festivalResult={kind:'art',year:s.date.year,...result,...(a==='festival-art-original'?{presentation:true}: {})};s.phase='festival-contest-result'
  return s
 }
 case 'festival-cooking':
  {
   check(a==='festival-cook'||a==='festival-cook-original')
   const draw=clock(s.seed),order=a==='festival-cook-original'?cookingServingOrder(draw):null
   const result=cookingContest({...s,secretRecipe:s.recipeRules&&s.bag?.includes(32)},draw)
   if(s.eggRules&&result.item===34)s.eggAward=true
   s=settleCooking(s,result);s.seed=draw.seed()
   s.festivalResult={kind:'cooking',year:s.date.year,...result,...(order?{servingOrder:order}:{})};s.phase='festival-contest-result'
   return s
  }
 case 'west-spring-anniversary':{
  check(a==='west-annual-continue'&&s.westSpringReturnedOn)
  s.gold=creditWallet(s.gold,2000)
  s.sense=add16(s.sense,100)
  s.westSpringAnnualVisits=add16(s.westSpringAnnualVisits??0,1)
  delete s.westSpringReturnedOn
  return finish(s,clock(s.seed),true,true)
 }
 case 'recipe-visit':
  check(a==='recipe-continue')
  s=settleRecipeStage(s)
  s.phase='plan'
  return finish(s,clock(s.seed),true,true)
 case 'egg-choice':
  check(a==='egg-eat'||a==='egg-keep')
  delete s.eggAward
  if(a==='egg-eat')consumeEgg(s,'stamina')
  else s.eggDeferred=true
  s.phase='plan'
  return finish(s,clock(s.seed),true,true,true)
 case 'egg-hatch':
  check(a==='egg-continue')
  consumeEgg(s,'sense')
  delete s.eggDeferred
  s.phase='plan'
  return finish(s,clock(s.seed),true,true,true)
 case 'festival-contest-result':
  check(a==='festival-return-plan')
  delete s.danceDress
  s=advanceDate(s,{...s.date,day:31});return finish(s,clock(s.seed))
 case 'festival-lobby':
  check(a==='festival-arena');s.phase='festival-arena';return s
 case 'festival-arena':
  check(a==='festival-fight');s.phase='battle';s.moves=[];return battle(s)
 case 'battle':
  check(a==='hit'||(a==='spell'&&s.prompt.mp>=10))
  s.moves.push(Number(a==='spell'));return battle(s,presentation)
 case 'post':
  check(a==='return')
  s=advanceDate(s,{...s.date,day:31});return finish(s,clock(s.seed))
 case 'illness-ending':throw Error('已進入久病結局')
 case 'ending':throw Error('已達成年結算')
 default:throw Error('未知階段')
 }
 return s
}
function save(s){return JSON.stringify({format:'pm2-js',version:1,state:s})}
function load(raw){
 check(typeof raw==='string'&&raw.length<=defaults.maxSaveBytes&&new TextEncoder().encode(raw).byteLength<=defaults.maxSaveBytes,'檔案過大')
 const doc=JSON.parse(raw)
 check(doc?.format==='pm2-js'&&doc.version===1,'不支援的版本')
 const {daughter,lab,history,birth}=doc.state
 check(defaults.isStandard(history)||raw.length<=defaults.originalSaveLimit,'檔案過大')
 check(Array.isArray(history)&&history.length<=defaults.historyLimit(history),'無效操作紀錄')
 const s=history.reduce((state,action)=>act(state,action),create(daughter,lab,doc.state.blood,birth?.month,birth?.day))
 // Existing v1 saves can omit these purely derived results fields.
 const awardDetail=['champion','runnerUp','bouts']
 const compatible=structuredClone(s)
 if(!Object.hasOwn(doc.state,'wardrobe'))delete compatible.wardrobe
 if(!Object.hasOwn(doc.state,'anchoredCareerId'))delete compatible.anchoredCareerId
 // A v1 replay made before these occupation routes were connected could only show an unresolved result.
 if(s.phase==='ending'&&s.ending.code>=1&&s.ending.code<=74&&doc.state.ending?.code===null)compatible.ending={code:null}
 // Older restaurant endings read cleaning instead of the original cooking word.
 if(s.phase==='ending'&&s.ending.code===28&&doc.state.ending?.code===28){
  const legacy=i16(s.cleaningHidden)
  if(doc.state.ending.variant===(legacy>=80?1:legacy>=50?2:3))compatible.ending.variant=doc.state.ending.variant
 }
 if(s.phase==='ending'&&s.ending.code===63&&doc.state.ending?.code===63&&Object.keys(doc.state.ending).length===1)compatible.ending={code:63}
 for(const [i,award] of compatible.awards.entries()){
  const old=doc.state.awards?.[i]
  if(old&&awardDetail.every(key=>!Object.hasOwn(old,key)))for(const key of awardDetail)delete award[key]
 }
 check(save(compatible)===JSON.stringify(doc),'重演結果不同，未讀入')
 return s
}
// Calendar notices are derived, never consumed as additional decisions.
function notices(s){
 const last=s.log.at(-1)
 if(!last||last.month!==s.date.month)return []
 const events=[]
 for(let day=last.lo;day<=last.hi;day++){
  const info=dateInfo({year:last.year,month:last.month,day},s.birth)
  if(info.newYear)events.push('元旦 · '+info.age+' 歲')
  if(info.birthday)events.push('生日 · '+info.age+' 歲')
 }
 if(s.monthClosed){
  if(s.preparedBodyBurden)events.push('身體負擔 '+s.preparedBodyBurden)
  if(!s.healthRules&&(s.flag90||s.flag10))events.push('狀態門檻 '+(s.flag90?90:10)+'（後續事件未接）')
 }
 return events
}
// 86:113F, 1229, 184C. Only show candidate 3 when the first two
// cannot qualify, regardless of unmodeled relationship scores.
function butlerOutcome(s){
 if(s.phase!=='ending'||s.age!==18||s.planet!==6)return null
 if(!require('./butler-ending.cjs').butlerMarriageEligible({relationship:s.butler,charm:s.charm,sense:s.sense}))return null
 if(s.temperament>=200||Math.max(s.moral,s.faith)>=16384)return null
 return {primary:3,marriageScore:0}
}
// Recompute from the adult replay, not from editable receipt fields.
function marriageOutcome(s){
 if(s.phase!=='ending'||s.age!==18)return null
 const {primary,alternative}=marriageCandidates(s)
 if(!primary)return null
 const style=marriageStyle[s.planet]
 return {primary,alternative,marriageScore:marriageScore(primary),style,
  narrative:marriageLines[primary][style-1],name:spouses[primary],alternativeName:spouses[alternative]}
}
module.exports={MARRIAGE_METRIC_KEYS,GUIDE_STAT_KEYS,evaluateMarriageStatus,getStatGuide,listStatGuides,CAREER_CATEGORIES,STAT_LABELS,STAT_SHORT_LABELS,listAnchorableCareers,listAnchorableCareersByCategory,getCareerSpec,evaluateCareerAnchor,getRecommendedActivities,isDirectDissolveOutfit:require('./wardrobe.cjs').isDirectDissolveOutfit,shouldUseDirectDissolve:require('./wardrobe.cjs').shouldUseDirectDissolve,BASE_COLORS,BASE_UNDERWEAR_LIST,EXPANSION_OUTFITS,defaultWardrobeState,normalizeWardrobe,expansionClothingStock,expansionOutfitPrice,expansionSpriteUrl,activeOutfitSummary:s=>activeOutfitSummary(s,outfitNames),listOwnedOutfits:s=>listOwnedOutfits(s,outfitNames),CAMP_ZONES,NORTH_CHESTS,fairyBallResult,fairyTeaResult,unicornCampResult,westDemonDealResult,buildRoyalSwordSoldEvent,duelRatings:s=>careerInput(s).ratings.slice(0,2),ratings:s=>careerInput(s).ratings,resolveEnding,CAREER_ENDINGS,MARRIAGE_ENDINGS,DIET_POLICIES,connections,effectiveDiscountWord,applyRobberyArrest,dispatchSpecialEvents,applyEventChoice,getPalaceRoster,computeWallPainting,festivalStageTrack:require('./scene-music.cjs').festivalStageTrack,campaignMonthLength,careerPresentationCode,...require('./opening-profile.cjs'),demonBanquetGate,demonBoonStats,meals,mealCost,mealDate,butlerOutcome,marriageOutcome,danceCostume,danceOutfits,canDance,paintings,homeItems,formatHomeItemUseLine,classifyBagItem,ITEM_UNUSABLE_HOME_LINE,BAG_ITEM_NAMES,travelKinds,vacationFee,vacationArtIndex,saleCatalog,scheduleCareWarning,hospitalQuote,careKinds,restOptions,workCatalog,workByKey,jobMenu,jobRate,healthStatus,healthNotices,dayKey,allowanceAmount,voiceCue,merchantStock,martialNames,homeTrack,sceneTrack,castleRoster,guardAllowed,castleVisitors,castleDateRoster,castleOriginalVisitors,castleOriginalMenu,castleOriginalCues,tavernAvailable,create,fresh,act,save,load,maxSaveBytes:defaults.maxSaveBytes,notices,courseNames,courseUnpaidLine,course,stock,marketStock,price,gear,forestGearAllowed,clothingStock,mysteryClothing,mysteryGoods,outfitNames,equippedStats,equipmentBonusLabel,outfitBonus,appearance,treeVisit,bountyPreview,westElderOptions,expeditionAvailable}
