const qaMode=globalThis.PM2_QA===true
'use strict'
const $=id=>document.getElementById(id)
const key='pm2-journey-v1'
const items={1:'狼牙棒',2:'銅劍',3:'鐵短劍',4:'鐵長劍',5:'雙手鐵劍',6:'米斯里劍',7:'東方片刃劍',8:'恩賜之劍',9:'武神之劍',10:'威魯吉利亞劍',11:'皮甲',12:'鎖子甲',13:'鐵鎧甲',14:'米斯里鎧甲',15:'絲甲',38:'王家的豎琴'}
const outfits={...Journey.outfitNames,44:'夏服',45:'冬服'}
const expeditionNames={east:'東部森林',west:'西部沙漠',south:'南部水鄉',north:'北部冰山'}
const labels={
 'shop-sell':'賣二手貨','shop-sale-confirm':'確認出售',
 'castle-fidelity-enable':'啟用原版王城拜訪（試作）',
 'regional-expedition-enable':'啟用四區遠征進階規則（試作）',
 'daily-events-enable':'啟用期末事件與決鬥',
 'daily-priority-enable':'啟用月底強制事件（含失蹤與評價降低）','daily-wait':'等候一個月',
 'duel-accept':'接受挑戰','duel-refuse':'拒絕（評價降低）','duel-hit':'物理攻擊','duel-magic':'魔法攻擊（10 MP）',
 'daily-continue':'確認並繼續','daily-discourage':'勸她放棄','daily-allow':'不干涉','festival-art-original':'開始原版藝術展','festival-dance-original':'開始原版舞會','marriage-routes-enable':'啟用魔王與龍族婚姻事件','dragon-proposal-accept':'答應提親','dragon-proposal-decline':'婉拒提親','festival-cook-original':'開始原版賽程','festival-cook':'快速結算（相容舊存檔）','west-spring-enable':'啟用西部泉水（初訪試作）','allowance-market-enable':'啟用零用錢外出的原版雜貨效果','rest-outing-enable':'啟用休息期末的零用錢外出（試作）','west-house-enable':'啟用西部小屋（無水晶分支）','allowance-outing-enable':'啟用零用錢外出（未滿 14 歲打工／課程試作）',restaurant:'餐廳','restaurant-confirm':'確認點餐','recipe-enable':'啟用家事秘方事件（試作）','recipe-continue':'繼續','dance-prize-enable':'啟用皇家舞會首獎效果（試作）','egg-enable':'啟用料理首獎後續（試作）','egg-eat':'吃掉','egg-keep':'保留','egg-continue':'繼續','closure-enable':'啟用寒流封山（試作）','festival-prizes-enable':'啟用藝術首獎道具效果（試作）','coastal-charm-enable':'啟用海邊護符奇遇（試作）','trail-carry-enable':'啟用外出護符效果（試作）','festival-dance':'參加皇家舞會','festival-dance-perform':'快速結算（相容舊存檔）','festival-dance-back':'重新挑選服裝','festival-art-enable':'啟用畫作與藝術大展（試作）','festival-art':'參加藝術大展','festival-show-art':'快速結算（相容舊存檔）','festival-cooking':'參加烹飪大賽','festival-return-plan':'回家安排十月行程','home-items':'攜帶道具','home-item-use':'確定使用',...Journey.travelKinds,'vacation-enable':'啟用山海渡假（試作）',surveillance:'監視活動','work-conditions-enable':'啟用不良狀態影響打工（試作）',...Journey.careKinds,'care-enable':'啟用醫院與病中休養（試作）',hospital:'醫院','hospital-treat':'同意診治','work-enable':'啟用全工種（一般工作日試作）','health-enable':'啟用生病與不良事件（試作）','father-voice':'播放原版語音','father-study':'學習狀況','father-other':'其他話題','father-reprimand':'說教','father-talk':'父女談話','father-recent':'最近情況','father-allowance':'給零用錢','daily-visitors-enable':'啟用月底來訪商人（試作）','merchant-leave':'不購買','merchant-confirm':'確認購買','merchant-cancel':'再看看','itinerary-next':'執行下一期','itinerary-free':'剩餘行程改為休息','scheduled-expedition':'確認出發',
 ...Object.fromEntries(Object.entries(expeditionNames).map(([k,v])=>['expedition-'+k,'武者修行：'+v])),
 'bounty-enable':'啟用月底王城懸賞（試作）','bounty-claim':'領取懸賞','mystery-upper':'購買物品：上排服裝','mystery-lower':'購買物品：下排服裝','season-enable':'啟用換季事件（試作）','season-wear':'換上','season-decline':'先不換','season-continue':'繼續',clothes:'服裝店',castle:'拜訪王城','castle-guard':'與守衛交談','castle-officer':'青年武官','officer-accept':'願意','officer-decline':'拒絕','jester-continue':'繼續',wardrobe:'換裝',fortune:'占卜屋','church-visit':'教堂',arms:'武器屋',market:'雜貨店','market-confirm':'購買',donate:'教堂捐獻 100G',town:'商店',back:'離開',mystery:'神秘商店',grant1:'加一千元',grant10:'加一萬元',...Journey.courseNames,church:'教堂',farm:'農場',nursery:'育幼院',job43:'酒店',free:'自由行動',expedition:'武者修行',continue:'確認公告',enter:'參加武鬥','festival-arena':'前往中央競技場','festival-fight':'比賽開始',skip:'照常排程',return:'回到 10 月底',adulthood:'查看成年結算',hit:'攻擊',spell:'魔法'}
for(const row of Journey.workCatalog)if(!Object.hasOwn(labels,row.key))labels[row.key]=row.name
let current,shortcut=false
function setShortcut(active){
 shortcut=active
 const b=$('touch-shortcut')
 if(b)b.setAttribute('aria-pressed',String(active))
}
document.addEventListener('keydown',e=>{
 if(e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='z'&&current?.phase==='plan'&&!e.target.matches('input,textarea,select,[contenteditable]')){
  e.preventDefault();setShortcut(true)
 }
})
function render(s){
 if(current!==s)clearFatherVoice()
 finishScroll(false);scrollPicture=null;openingScene=null
 if(wanted==='opening')stop()
 current=s;shortcut=false
 if(adventureLab)endAdventureLab(false)
 refreshAdventureAvailability()
 refreshOutfitArt()
 $('setup').hidden=true;$('game').hidden=false;$('save').disabled=false
 $('status').textContent=s.daughter+'　'+s.age+' 歲　'+s.blood+' 型'
 $('date').textContent=[s.date.year,s.date.month,s.date.day].join(' / ')+'　'+s.gold+' G'
 $('info').textContent='體力 '+s.stamina+'　疲勞 '+s.stress+'　智力 '+s.intelligence+'　感受 '+s.sense+'　談話 '+Math.max(0,Math.min(100,s.conversationHidden))+'\n戰士評價 '+s.warrior+'　魔法評價 '+s.magic
 const proportions=Journey.appearance(s)
 $('info').textContent+='\n身高 '+(proportions.height/100).toFixed(2)+' cm　體重 '+(proportions.weight/100).toFixed(2)+' kg'
 $('info').textContent+='\n服裝 '+outfits[s.outfit??43]
 const p=s.queue[0],q=s.prompt,r=s.awards.at(-1)
 const entrant=id=>id===1?s.daughter:(Journey.martialNames[id]??('選手 '+id))
 let text,options
 switch(s.phase){
 case 'plan':if(s.age===18&&s.monthClosed){text='已滿十八歲，可查看成年結算。';options=['adulthood'];break}text=p.month+' 月 '+p.lo+'–'+p.hi+' 日　選擇本期行程';options=['nursery','farm','science','free','father-talk','town','castle','wardrobe','home-items',...(!s.castleFidelity?['castle-fidelity-enable']:[]),...(s.daily&&!s.daily.monthly?['daily-priority-enable']:[]),...(s.workConditionsRules&&s.careRules&&s.vacationRules&&!s.daily?['daily-events-enable']:[]),...(!s.marriageRoutes?['marriage-routes-enable']:[]),...(!s.trailCarryRules?['trail-carry-enable']:[]),...(!s.regionalExpeditionRules?['regional-expedition-enable']:[]),...(!s.westFixedRules?['west-fixed-events-enable']:[]),...(!s.westSpringRules?['west-spring-enable']:[]),...(!s.westHouseRules?['west-house-enable']:[]),...(s.vacationRules&&s.trailCarryRules&&!s.coastalCharmRules?['coastal-charm-enable']:[]),...(!s.dancePrizeRules?['dance-prize-enable']:[]),...(!s.artFestivalRules?['festival-art-enable']:!s.festivalPrizeRules?['festival-prizes-enable']:[]),...(!s.dragonBounties?['bounty-enable']:[]),...(!s.dailyVisitors?['daily-visitors-enable']:[]),...(s.healthRules&&!s.allowanceOutingRules?['allowance-outing-enable']:[]),...(s.allowanceOutingRules&&!s.allowanceMarketRules?['allowance-market-enable']:[]),...(s.allowanceOutingRules&&!s.restOutingRules?['rest-outing-enable']:[]),...(!s.healthRules?['health-enable']:[]),...(!s.workRules?['work-enable']:[]),...(s.healthRules&&!s.careRules?['care-enable']:[]),...(!s.eggRules?['egg-enable']:[]),...(s.workRules&&!s.recipeRules?['recipe-enable']:[]),...(s.vacationRules&&s.seasonalWardrobe&&!s.closureRules?['closure-enable']:[]),...(s.careRules&&!s.vacationRules?['vacation-enable']:[]),...(s.healthRules&&s.workRules&&!s.workConditionsRules?['work-conditions-enable']:[])];break
 case 'mountain-closed':
  text='寒流封山，山路無法通行。已付旅費 '+s.paidTrip.fee+' G，請改選海邊。重新選擇不另收費。'
  options=['vacation-mountain','vacation-coast'];break
 case 'daily-intervention':
  text='不良事件。罪孽與疲勞歸零，四項評價各剩一成。\n戰士、魔法、社交、家庭評價減少 '+s.daily.loss.join('、')
  options=['daily-continue'];break
 case 'daily-missing':
  text='女兒不知去向。等候一個月後，四項評價各扣除一成。'
  options=['daily-wait'];break
 case 'daily-duel':{
  const e=s.log.at(-1).dailyEvent,r=s.duel.panel
  text='第 '+(r.turn+1)+'／10 回合\n'+s.daughter+'　HP '+r.hp+'　MP '+r.mp+'　意志 '+r.will+
   '\n'+entrant(e.opponent)+'　HP '+r.opponentHp+'　MP '+r.opponentMp+'　意志 '+r.opponentWill
  options=r.mp>=10?['duel-hit','duel-magic']:['duel-hit'];break
 }
 case 'duel-result':{
  const r=s.log.at(-1).dailyEvent.duel
  text=['拒絕挑戰','決鬥獲勝','決鬥落敗'][r.winner]+(r.field?'　'+(r.field==='warrior'?'戰士':'魔法')+'評價 '+(r.delta>0?'+':'')+r.delta:'')
  options=['daily-continue'];break
 }
 case 'daily-offer':
  text='這次提議的報酬是 '+s.daily.amount+'G。勸阻會提高親子關係，但她未必聽從。接受會降低氣質與道德。'
  options=['daily-discourage','daily-allow'];break
 case 'daily-event':{
  const e=s.log.at(-1).dailyEvent
  options=e.id===21?['duel-accept','duel-refuse']:['daily-continue']
  if(e.id===21)text=entrant(e.opponent)+' 前來挑戰。拒絕會降低較高的評價，最多 15 點。'
  else if(e.id===52)text='零用錢外出，支出 '+e.receipt.paid+'G。'
  else if(e.id===24)text='收到'+['戰士','魔法','社交','家庭'][e.rival-1]+'對手的挑戰。疲勞由 '+e.stress+' 降至 0。'
  else if(e.id===20)text='報酬提議 '+e.offer+'G。'+(e.accepted?'她有意接受，月底再商量。':'她拒絕了。')
  else if(e.id===23){
   text=e.setsFlag?'傳聞開始影響打工與學習。':'這次沒有留下傳聞。'
  }else text=({55:'父女生日',56:'女兒生日',57:'父親生日'})[e.id]+'優先結算，本期不再抽選其他事件。'
  break
 }
 case 'itinerary':
  text='本期已結束。剩餘安排：'+s.itinerary.map(a=>labels[a]).join(' → ')
  options=['itinerary-next','itinerary-free'];break
 case 'expedition-queued':
  text='本期安排了'+labels[s.itinerary[0]]+'。'+(!outfitDisc?'請先載入自備的黃金合輯 ISO。':'')
  options=['scheduled-expedition'];break
 case 'father-talk':{
  const h=s.healthRules?Journey.healthStatus(s):null
  const normal=h?!(h.sick||h.bad):proportions.pose==='standing'
  const given=s.fatherAllowanceDate===Journey.dayKey(s),allowance=Journey.allowanceAmount(s.age)
  text=normal?'父女談話 · 最近情況'+(given?'。今天給過零用錢。':'，或給 '+allowance+'G 零用錢。'):'身體狀況：'+(h?.sick?'身體不適':'')+(h?.sick&&h?.bad?'、':'')+(h?.bad?'有不良傾向':'')+'。'
  options=normal||h?['father-recent','father-study','father-other',...(!given?['father-allowance']:[]),'father-reprimand','back']:['back'];break
 }
 case 'father-reply':{
  const r=s.fatherReply,summary=r.kind==='allowance'?'零用錢 '+r.amount+'G，疲勞 −'+r.relief+'。':r.gain?'親子關係 '+(r.gain>0?'+':'')+r.gain+'。':'這次沒有改變親子關係。'
  const detail=r.kind==='abnormal'?(r.amount?'零用錢 '+r.amount+'G。':'')+
   (r.relief?'疲勞 '+(r.relief>0?'−':'+')+Math.abs(r.relief)+'。':'')+summary:summary
  text=detail;options=['back']
  const disc=outfitDisc
  if(disc&&Journey.voiceCue(r))options.unshift('father-voice')
  if(disc&&r.text!=null)void disc.fatherTalkLine(r).then(line=>{
   if(current===s&&outfitDisc===disc){$('event').textContent=line+'\n'+detail;globalThis.PM2Classic640?.onFatherLine?.(s,line,detail)}
  }).catch(()=>{})
  break
 }
 case 'home-items':{
  const usable=(s.bag??[]).flatMap((id,i)=>{
   if(!Object.hasOwn(Journey.homeItems,id))return []
   const action='home-item-offer:'+i
   labels[action]=Journey.homeItems[id].name
   return [action]
  })
  text=usable.length?'選擇要使用的道具。':'目前沒有能在家使用的道具。'
  options=[...usable,'back'];break
 }
 case 'home-item-offer':text='要使用 '+Journey.homeItems[s.bag[s.homeItemIndex]].name+' 嗎？';options=['home-item-use','back'];break
 case 'home-item-result':{
  const r=s.homeItemReceipt
  text=typeof Journey.formatHomeItemUseLine==='function'?Journey.formatHomeItemUseLine(r.id,s.daughter):('已使用 '+Journey.homeItems[r.id].name+'，消耗 1 個。')
  options=['back'];break
 }
 case 'town':text=(globalThis.OrigDialogues?.getDialogue('shop.street.prompt'))||'到街上逛逛，要去那兒好呢？';options=['arms','clothes','market','restaurant','church-visit',...(s.careRules?['hospital']:[]),'mystery','fortune','back'];break
 case 'castle':
  text='王城 · 守衛提醒，來拜訪城裡的人要講禮儀。'
  const roster=Journey.castleDateRoster(s.date,s.jesterHomeVisits)
  if(roster.officer)text+='\n今天可遇見青年武官。'
  if(!s.castleFidelity&&!Journey.guardAllowed(s))text+='\n此路線尚未校對裝備加成，請先換回平常衣服並卸下裝備。'
  if(s.castleFidelity){
   for(const [key,char] of Object.entries(Journey.castleOriginalVisitors))labels['castle-'+key]=char.name+'（禮儀 '+char.manners+'）'
   labels['castle-jester']='小丑（談話 40）'
   const original=Journey.castleOriginalMenu(s.date,s.jesterHomeVisits)
   options=original.map(k=>'castle-'+k).concat('back')
   break
  }
  for(const [key,char] of Object.entries(Journey.castleVisitors))labels['castle-'+key]=char.name+'（禮儀 '+char.manners+'）'
  labels['castle-knight']='近衛騎士（談話 40）'
  options=Journey.guardAllowed(s)?['castle-guard','castle-knight',...Object.keys(Journey.castleVisitors).filter(key=>key!=='jester'||roster.jester).map(key=>'castle-'+key),...(roster.officer?['castle-officer']:[]),'back']:[...(roster.officer?['castle-officer']:[]),'back'];break
 case 'west-spring-anniversary':{
  text='泉水的一年之約'
  labels['west-annual-continue']='接受答謝，繼續月底結算'
  options=['west-annual-continue']
  const disc=outfitDisc
  if(disc?.fatherTalkLine)void Promise.all(Expedition.westSpringSceneLines.map(text=>disc.fatherTalkLine({segment:63,text}))).then(lines=>{
   if(current===s&&disc===outfitDisc)$('event').textContent=text+'\n'+lines.map(line=>line.replace(/%s/g,()=>s.daughter)).join('\n')
  }).catch(()=>{})
  break
 }
 case 'dragon-proposal':{
  text='西部來訪 · 龍族提親'
  options=['dragon-proposal-accept','dragon-proposal-decline']
  const disc=outfitDisc
  const cues=s.westFixedRules?Expedition.westDragonProposalScenes.intro:[0x585,0x5be]
  if(disc?.fatherTalkLine)void Promise.all(cues.map(async at=>(await disc.fatherTalkLine({segment:67,text:at})).replace(/%s/g,()=>[0x7c,0x5be].includes(at)?s.parent:s.daughter))).then(lines=>{
   if(current===s&&disc===outfitDisc)$('event').textContent=text+'\n'+lines.join('\n')
  }).catch(()=>{})
  break
 }
 case 'dragon-proposal-result':{
  const accepted=s.westDragonProposalResult.accepted
  text=accepted?'已接受龍族提親':'已婉拒龍族提親'
  labels['west-proposal-close']='繼續月底結算'
  options=['west-proposal-close']
  const disc=outfitDisc,cues=Expedition.westDragonProposalScenes[accepted?'accept':'decline']
  if(disc?.fatherTalkLine)void Promise.all(cues.map(async at=>(await disc.fatherTalkLine({segment:67,text:at})).replace(/%s/g,()=>at===0x82e?s.parent:s.daughter))).then(lines=>{
   if(current===s&&disc===outfitDisc)$('event').textContent=text+'\n'+lines.join('\n')
  }).catch(()=>{})
  break
 }
 case 'dragon-bounty':{
  const r=Journey.bountyPreview(s)
  text='月底・王城官員來訪\n可領 '+r.count+' 份懸賞，合計 '+r.pay+'G。'+(r.kind===1?'戰士':'魔法')+'評價 +'+r.bonus+'。'
  if(r.amount!==r.pay)text+='因持有金額上限，實際入帳 '+r.amount+'G。'
  options=['bounty-claim']
  const disc=outfitDisc
  if(disc?.dragonBountyReader)void disc.dragonBountyReader().then(reader=>{
   if(current===s&&outfitDisc===disc)$('event').textContent=reader(s,r).join('\n')+
    (r.amount!==r.pay?'\n因持有金額上限，實際入帳 '+r.amount+'G。':'')
  }).catch(()=>{})
  break
 }
 case 'visiting-merchant':
  text='月底・來訪商人。可購買一件，或結束會面。'
  options=Journey.merchantStock.map(([id,cost,name])=>{
   const key='merchant-offer:'+id
   labels[key]=name+' '+cost+'G'
   return key
  }).concat('merchant-leave');break
 case 'visiting-merchant-offer':{
  const [,cost,name]=Journey.merchantStock.find(([id])=>id===s.merchantOffer)
  text=name+' '+cost+'G。要購買嗎？'
  options=['merchant-confirm','merchant-cancel'];break
 }
 case 'jester-home':
  if(s.jesterHomeVisits===1)text='宮廷小丑來訪，留下一個線索：有位青年每年一月才會回到王城。'
  else if(s.jesterHomeVisits===2)text='小丑第二次登門，帶來王家的豎琴。'+((s.bag?.length??0)>=50?'行囊已滿，這版無法收下。':'繼續後將放進行囊。')
  else text='第三次登門，小丑來道別。他要回故鄉，往後不再列在王城名單。'
  options=['jester-continue'];break
 case 'castle-officer':
  text=s.officerVisits===1?'初次遇到青年武官。他問明年還能不能再見面。':'青年武官再次拜訪，問明年是否再見。'
  options=['officer-accept','officer-decline'];break
 case 'castle-officer-result':
  text=s.officerReply?'答應明年再見。與青年武官的關係 +12。':'這次沒有答應再見，關係維持不變。'
  options=['back'];break
 case 'castle-guard':{
  const v=s.castleVisit
  const original=s.castleFidelity
  const names=original?Journey.castleOriginalVisitors:Journey.castleVisitors
  const name=original&&v.person==='jester'?'小丑':!original&&v.person==='knight'?'近衛騎士':names[v.person]?.name??'守衛'
  const total=v.person?((original?s.castleOriginalRelations:s.castleRelations)?.[v.person]??0):s.guardRelationship
  text=v.result==='refused'?name+'拒絕交談。':v.result==='full'?name+'已沒有更多人際關係可提升。':'與'+name+'交談。人際關係 '+(v.gain>=0?'+':'')+v.gain+'（累計 '+total+'）'
  if(v.person===(original?'jester':'knight'))text=v.result==='refused'?'談話能力不足，'+name+'拒絕交談。':name+'的會面：感受 +'+v.sense+'，社交評價 −'+v.socialCost+'。'
  options=['back'];break
 }
 case 'church-visit':text=(globalThis.OrigDialogues?.getDialogue('shop.church.donation.ask'))||'『歡迎妳到教堂來，請問妳是否願意捐贈１００Ｇ幫助教會呢？』';options=['donate','back'];break
 case 'hospital':{
  const q=Journey.hospitalQuote(s),OD=globalThis.OrigDialogues
  text=q.sick
   ?((OD?.getDialogue('shop.hospital.diagnose')||'『來吧！我來幫妳診斷病因。』')+'\n'+(OD?.formatDialogue('shop.hospital.quote',q.cost)||('『嗯～這次的診療需要花費'+q.cost+'Ｇ，妳說好不好呢？』')))
   :(OD?.getDialogue('shop.hospital.not_sick')||'『這裡是醫院，請妳生病的時候再來。』')
  options=q.sick?['hospital-treat','back']:['back'];break
 }
 case 'hospital-result':{
  const q=s.hospitalReceipt,OD=globalThis.OrigDialogues
  text=q.kind==='treated'
   ?((OD?.formatDialogue('shop.hospital.fatigue_down',q.relief)||('疲勞下降了'+q.relief+'點數。'))+'\n'+(OD?.getDialogue('shop.hospital.after_treatment')||'『治療之後，仍然會感到疲勞，不過下個月就會完全恢復了。』'))
   :(OD?.getDialogue('shop.hospital.insufficient')||'『抱歉！沒錢的話，沒辦法幫妳看病。』')
  options=['back'];break
 }
 case 'illness-ending':text='久病結局：女兒因病離世。';options=[];break
 case 'restaurant':{
  const OD=globalThis.OrigDialogues
  text=s.restaurantDebt
   ?(OD?.getDialogue('shop.restaurant.debt.notice')||'『從明天開始工作。』')
   :s.lastMeal===Journey.mealDate(s)
    ?(OD?.getDialogue('shop.restaurant.closed')||'『今天已經打烊了！』')
    :(OD?.getDialogue('shop.restaurant.greet.owner')||'『歡迎光臨！請來享用精緻的餐點。』')
 }
  options=(s.restaurantDebt||s.lastMeal===Journey.mealDate(s)?[]:Journey.meals.map(row=>{
   const key='restaurant-order:'+row[0]
   labels[key]=row[2]+' '+Journey.mealCost(row,s.discountWord??0)+'G';return key
  })).concat('back');break
 case 'restaurant-offer':{
  const row=Journey.meals.find(row=>row[0]===s.mealOffer),cost=Journey.mealCost(row,s.discountWord??0),OD=globalThis.OrigDialogues
  text=OD?.formatDialogue('shop.restaurant.price',row[2],cost)||('『'+row[2]+'的價格是'+cost+'Ｇ。』')
  options=['restaurant-confirm','back'];break
 }
 case 'restaurant-result':{
  const r=s.mealReceipt,OD=globalThis.OrigDialogues
  const wInt=Math.floor((r.weight||0)/100),wDec=String((r.weight||0)%100).padStart(2,'0')
  const parts=[
   OD?.getDialogue('shop.restaurant.finished')||'『吃完了，感覺真棒！』',
   OD?.formatDialogue('shop.restaurant.fatigue_down',r.relief)||('疲勞下降了'+r.relief+'點數！'),
   OD?.formatDialogue('shop.restaurant.stamina_up',r.stamina)||('體力上升了'+r.stamina+'點數！'),
   OD?.formatDialogue('shop.restaurant.weight_up',wInt,wDec)||('體重增加了'+wInt+'.'+wDec+'公斤‧‧‧‧'),
   r.unpaid
    ?((OD?.getDialogue('shop.restaurant.insufficient')||'『小姐！妳的錢不夠唷～』')+'\n'+(OD?.getDialogue('shop.restaurant.debt.notice')||'『從明天開始工作。』'))
    :(OD?.formatDialogue('shop.restaurant.bill.owner',r.cost)||('『一共是'+r.cost+'Ｇ。』'))
  ]
  text=parts.join('\n')
  options=['back'];break
 }
 case 'market':
  text=(globalThis.OrigDialogues?.getDialogue('shop.general.greet.owner'))||'『妳好！這裡是雜貨店。』'
  options=Journey.marketStock.map(([id,,name])=>{
   const a='market-offer:'+id
   labels[a]=name+' '+Journey.price(id,s.discountWord??0,Journey.marketStock)+'G'
   return a
  }).concat('shop-sell','back');break
 case 'shop-sell':{
  const OD=globalThis.OrigDialogues
  options=Journey.saleCatalog(s).map(row=>{
   const key='shop-sale:'+row.index,name=row.name??items[row.id]??('道具 #'+row.id)
   labels[key]=name+(row.field?'（遠征防具欄）':'')+(row.status==='ready'?' · '+row.value+'G':' · 不出售')
   return key
  }).concat('back')
  text=options.length===1?(OD?.getDialogue('shop.general.sell.nothing')||'沒有東西可以賣。'):(OD?.getDialogue('shop.general.greet.owner')||'『妳好！這裡是雜貨店。』')
  break
 }
 case 'shop-sale-offer':{
  const OD=globalThis.OrigDialogues,row=Journey.saleCatalog(s)[s.saleIndex],name=row.name??items[row.id]??('道具 #'+row.id)
  text=row.status==='ready'
   ?(OD?.formatDialogue('shop.general.sell.offer.owner',name,row.value)||('『'+name+'我出'+row.value+'Ｇ向妳買好嗎？』'))
   :row.status==='equipped'
    ?(OD?.getDialogue('shop.general.sell.equipped.owner')||'『裝備在身上的東西是不能賣的！』')
    :row.status==='ordinary'
     ?(OD?.getDialogue('shop.general.sell.plain_clothes.owner')||'『這件普通的衣服我這兒隨地都是，所以不收普通的衣服唷。』')
     :'這件物品的原版賣價仍待確認。'
  options=row.status==='ready'?['shop-sale-confirm','back']:['back'];break
 }
 case 'shop-sale-result':{
  const OD=globalThis.OrigDialogues,r=s.lastSale
  const thanks=OD?.getDialogue('shop.general.sell.done.owner')||'『好的，非常謝謝妳！』'
  text=(r.royalSwordSold?'恩賜之劍賣出：社交−30、戰士−30、人際−'+r.relationDrop+'。\n':'')+thanks
  options=['back'];break
 }
 case 'market-offer':{
  const OD=globalThis.OrigDialogues,row=Journey.marketStock.find(([id])=>id===s.marketOffer),cost=Journey.price(row[0],s.discountWord??0,Journey.marketStock)
  text=OD?.formatDialogue('shop.general.price',row[2],cost)||('『'+row[2]+'的價格是'+cost+'Ｇ。』')
  options=['market-confirm','back'];break
 }
 case 'arms':
  text=(globalThis.OrigDialogues?.getDialogue('shop.weapon.greet.owner'))||'『歡迎光臨！這裡擁有齊全的武器及防具。』'
  options=Journey.stock.map(([id])=>{
   labels['buy'+id]=items[id]+' '+Journey.price(id,s.discountWord??0)+'G'
   return 'buy'+id
  }).concat('back');break
 case 'clothes':{
  text=(globalThis.OrigDialogues?.getDialogue('shop.clothes.greet'))||'『歡迎光臨，請問小姐喜歡什麼款式的服裝？』'
  const w=Journey.normalizeWardrobe?Journey.normalizeWardrobe(s):{ownedOutfits:[]}
  const discWord=Journey.effectiveDiscountWord?Journey.effectiveDiscountWord(s):0
  const origOpts=Journey.clothingStock.map(([id,cost])=>{
   labels['buy'+id]=outfits[id]+' '+cost+'G'
   return 'buy'+id
  })
  const expOpts=(Journey.expansionClothingStock?Journey.expansionClothingStock('clothes'):[]).map(item=>{
   const act='buy-exp:'+item.id
   const owned=w.ownedOutfits.includes(item.id)
   const finalPrice=Journey.expansionOutfitPrice?Journey.expansionOutfitPrice(item.id,discWord):item.price
   const bonus=Journey.equipmentBonusLabel?Journey.equipmentBonusLabel(item.id):''
   labels[act]=item.name+'（擴充） '+(owned?'已擁有':(finalPrice+'G'+(bonus?'・'+bonus:'')))
   return act
  })
  options=[...origOpts,...expOpts,'back'];break
 }
 case 'fortune':{const ev=Journey.evaluateCareerAnchor?Journey.evaluateCareerAnchor(s):null;text=ev?('占卜屋 · 目前目標職業：'+ev.name+'（'+ev.metCount+'/'+ev.totalCount+' 達標）'):'占卜屋 · 選擇目標職業進行錨定';options=['back'];break}
 case 'wardrobe':{
  const sum=Journey.activeOutfitSummary?Journey.activeOutfitSummary(s):{name:outfits[s.outfit??43],baseColor:'pink',baseName:'淡粉紅',kind:'original',id:s.outfit??43}
  const owned=Journey.listOwnedOutfits?Journey.listOwnedOutfits(s):{original:[43,...new Set((s.bag??[]).filter(id=>outfits[id]))],expansion:[],baseColor:'pink',outerRemoved:false,equippedExpansionOutfitId:null}
  text='現在穿著：'+sum.name+'（基底內衣：'+sum.baseName+'）'
  const origOpts=owned.original.map(id=>{
   const act='wardrobe:equip:'+id
   const eq=sum.kind==='original'&&sum.id===id
   labels[act]=(eq?'已穿著：':'換上：')+outfits[id]
   return act
  })
  const expOpts=owned.expansion.map(item=>{
   const act='wardrobe:equip:'+item.id
   const eq=sum.kind==='expansion'&&sum.id===item.id
   labels[act]=(eq?'已穿著：':'換上：')+item.name+'（擴充）'
   return act
  })
  labels['wardrobe:unequip']=owned.outerRemoved?'已脫下外衣（基底內衣）':'脫下外衣（基底內衣）'
  const baseOpts=(Journey.BASE_UNDERWEAR_LIST||[]).map(b=>{
   const act='wardrobe:base:'+b.id
   labels[act]='基底內衣：'+b.shortName+(owned.baseColor===b.id?'（使用中）':'')
   return act
  })
  options=[...origOpts,...expOpts,'wardrobe:unequip',...baseOpts,...(s.seasonalWardrobe?[]:['season-enable']),'back'];break
 }
 case 'seasonal':{
  const e=s.pendingSeason,already=(s.outfit??43)===e.target,owned=s.bag?.includes(e.target)
  const weather=e.kind==='heat'?'酷暑':'寒流', garment=outfits[e.target]
  if(already){text=weather+'到了。已穿'+garment+'，不用再換。';options=['season-continue']}
  else if(owned){text=weather+'到了。要換上背包裡的'+garment+'嗎？';options=['season-wear','season-decline']}
  else{text=weather+'到了。沒有'+garment+'，體力會減少。';options=['season-continue']}
  break
 }
 case 'mystery':text=(globalThis.OrigDialogues?.getDialogue('shop.mystery.greet'))||'『歡迎進入神秘商店。』';options=['mystery-upper','mystery-lower','grant1','grant10','back'];break
 case 'mystery-upper':
 case 'mystery-lower':
  text=s.phase==='mystery-upper'?'神秘商店・上排服裝':'神秘商店・下排服裝'
  text=s.phase==='mystery-upper'?'神秘商店・上排貨物':'神秘商店・下排貨物'
  options=(Journey.mysteryGoods?.[s.phase]??Journey.mysteryClothing[s.phase]).map(([id,cost,name])=>{labels['buy'+id]=(name??outfits[id]??items[id]??('道具 #'+id))+' '+cost+'G';return 'buy'+id}).concat('back');break
 case 'announcement':text='收穫祭公告　明日可選擇武鬥或照常排程，尚未報名。';options=['continue'];break
 case 'choice':text='選擇十月行程';options=['enter',...(s.artwork?['festival-art']:[]),...(Journey.canDance(s)?['festival-dance']:[]),'festival-cooking','skip'];break
 case 'festival-dance':
  text='皇家舞會 · 請挑選舞衣。部分服裝有年齡與合身限制。'
  options=Journey.danceOutfits(s).map(id=>{const key='festival-dress:'+id;labels[key]=outfits[id];return key});break
 case 'festival-dance-ready':text='已選 '+outfits[s.danceDress]+'。技術、藝術與優勝由評審分別選出。';options=['festival-dance-original','festival-dance-perform','festival-dance-back'];break
 case 'festival-art':text='藝術大展 · 參賽作品：'+Journey.paintings[s.artwork.grade]+'。展覽期間會用掉十月其餘日期。';options=['festival-art-original','festival-show-art'];break
 case 'festival-cooking':text='烹飪大賽 · 六位參賽者現場做菜，由評審選出前三名。';options=['festival-cook-original','festival-cook'];break
 case 'recipe-visit':{
  const stage=(s.recipeStage??0)+1
  text='家事專長 · 第 '+stage+'／4 階。'+(stage===4?(s.bag?.length??0)>=50?' 行囊已滿，本階留待下次。':' 繼續可獲得幸福的麵包粉。':' 這次歷練會記入下一階。')
  options=['recipe-continue'];break
 }
 case 'egg-choice':text='料理冠軍獎品 · 天堂鳥的蛋。現在吃掉可增加 50 點體力，也可以先保留。';options=['egg-eat','egg-keep'];break
 case 'egg-hatch':text='天堂鳥孵化了。繼續後感受增加 100 點，消耗一枚蛋。';options=['egg-continue'];break
 case 'festival-contest-result':{
  const result=s.festivalResult
  if(result.kind==='dance'){
   const own=result.winners.flatMap((entry,i)=>entry===1?[['技術獎','藝術獎','總優勝'][i]]:[])
   const dancer=result.scores.find(line=>line.entry===1)
   labels['festival-return-plan']='回家安排十月行程'
   text='皇家舞會 · 技術 '+dancer.artistry+'，優雅 '+dancer.grace+'，總分 '+dancer.total+'。'+
    (own.length?' 得獎：'+own.join('、')+'。':' 本次未獲獎。')+' 獎金 '+result.prize+'G，社交評價 +'+result.evaluation+'。'
   if(result.item===33)text+=' 獎品：貴婦人的戒指。'+(s.dancePrizeRules?' 氣質 +25。':'')
   options=['festival-return-plan'];break
  }
  const own=result.rankings.flatMap(({entry},i)=>entry===1?[i+1]:[])
  const art=result.kind==='art'
  labels['festival-return-plan']=art?'結束展覽，回家安排十一月':'回家安排十月行程'
  text=(art?'藝術大展':'烹飪大賽')+(art?' · 得分 ':' · 初評得分 ')+result.scores[0]+(!art&&own.includes(1)&&result.rankings[0].score!==result.scores[0]?'（正式首獎得分 '+result.rankings[0].score+'）':'')+'\n'+
   (own.length?'名次：第 '+own.join('、')+' 名。':'未進前三名。')+
   ' 獎金 '+result.prize+'G，'+(art?'社交':'家事')+'評價 +'+result.evaluation+'。'
  if(!art&&result.item===34)text+=' 獎品：天堂鳥的蛋。'
  if(art&&result.item===35)text+=' 獎品：名匠的畫筆。'+(s.festivalPrizeRules?' 繪畫能力 +50。':'')
  options=['festival-return-plan'];break
 }
 case 'festival-lobby':text='10 月 1 日・收穫祭會場。選擇武鬥大會後，管家陪同前往中央競技場。';options=['festival-arena'];break
 case 'festival-arena':text='中央競技場・大會採單淘汰制，抽籤決定對手。';options=['festival-fight'];break
 case 'battle':text='第 '+q.stage+' 輪　對手 '+entrant(q.opponent)+'　回合 '+(q.turn+1)+'\n我方 HP '+q.hp+'　MP '+q.mp+'　對手 HP '+q.opponentHp;options=q.mp>=10?['hit','spell']:['hit'];break
 case 'post':{
  const lines=[(r.place===1?'冠軍':r.place===2?'亞軍':'賽事結束')+'　'+r.wins+' 勝',
   '冠軍：'+entrant(r.champion)+'　亞軍：'+entrant(r.runnerUp),
   ...r.bouts.map(b=>'第 '+b.stage+' 輪　對 '+entrant(b.opponent)+'　'+(b.won?'勝':'負')+'　'+b.bonus+' G'),
   '名次獎金 '+r.bonus+' G　｜　實際入帳 '+r.delta+' G']
  if(r.item)lines.push('獲得 '+r.item.name)
  text=lines.join('\n');options=['return'];break
 }
 case 'ending':text=s.ending.code===24?'成年結算 · 保姆（職業代碼 24）　職業分 '+s.ending.occupationScore:s.ending.code===25?'成年結局 · 經營旅館的（職業代碼 25）　職業分 '+s.ending.occupationScore:s.ending.code===28?'成年結局 · 餐廳的店員（職業代碼 28）　職業分 '+s.ending.occupationScore:s.ending.code===26?'成年結算 · 農場（職業代碼 26）　職業分 '+s.ending.occupationScore:s.ending.code===27?'成年結算 · 教會中的工作（職業代碼 27）　職業分 '+s.ending.occupationScore:s.ending.code===29?'成年結算 · 和樹木為伍的（職業代碼 29）　職業分 '+s.ending.occupationScore:s.ending.code===30?'成年結算 · 美髮師（職業代碼 30）　職業分 '+s.ending.occupationScore:s.ending.code===31?'成年結算 · 水泥匠（職業代碼 31）　職業分 '+s.ending.occupationScore:s.ending.code===32?'成年結算 · 獵人（職業代碼 32）　職業分 '+s.ending.occupationScore:s.ending.code===33?'成年結算 · 守墓者（職業代碼 33）　職業分 '+s.ending.occupationScore:s.ending.code===34?'成年結算 · 家庭教師（職業代碼 34）　職業分 '+s.ending.occupationScore:s.ending.code===35?'成年結算 · 酒家的店員（職業代碼 35）　職業分 '+s.ending.occupationScore:s.ending.code===36?'成年結算 · 不正當場所的女主人（職業代碼 36）　職業分 '+s.ending.occupationScore:s.ending.code===37?'成年結算 · 舞蹈師（職業代碼 37）　職業分 '+s.ending.occupationScore:s.ending.code===38?'成年結算 · 在家幫忙（職業代碼 38）':Number.isInteger(s.ending.code)?'成年結算 · 職業代碼 '+s.ending.code+'　職業分 '+s.ending.occupationScore:'成年結算 · 此組能力不在已驗證的職業範圍。未硬套其他結局。';options=[];break
 }
 if(s.phase==='plan'&&s.castleFidelity&&s.castleDateVisited===Journey.dayKey(s))options=options.filter(a=>a!=='castle')
 if(s.phase==='plan'&&s.restaurantDebt&&options.includes('town')){
  options=['job37',...options.filter(a=>!['nursery','farm','science','free'].includes(a))]
  text+='\n餐費尚未付清：第一期先在餐廳無薪打工，後續仍可安排休養或其他行程。'
 }
 labels['west-fixed-events-enable']='開啟西部完整固定事件'
 const notices=Journey.notices(s)
 if(s.lastHealthNotice?.date.year===s.date.year&&s.lastHealthNotice.date.month===s.date.month&&s.lastHealthNotice.date.day===s.date.day)
  notices.push(Journey.healthNotices[s.lastHealthNotice.id])
 const bounty=s.lastDragonBounty
 if(bounty&&bounty.date.year===s.date.year&&bounty.date.month===s.date.month&&bounty.date.day===s.date.day)
  notices.push('龍族懸賞：入帳 '+bounty.amount+'G，'+(bounty.kind===1?'戰士':'魔法')+'評價 +'+bounty.bonus)
 if(s.monthClosed&&s.lastSeason){
  const w=s.lastSeason
  notices.push((w.kind==='heat'?'酷暑':'寒流')+'：體力 −'+w.loss+'，疲勞 −'+w.relief)
 }
 $('calendar').textContent=notices.join('　')
 if(s.daily?.since)$('info').textContent+='\n傳聞影響中，起於 '+s.daily.since.year+' 年 '+s.daily.since.month+' 月'
 if(s.months===96&&s.phase==='plan')text='八年育成已完成。\n'+text
 $('info').hidden=!!(festivalLive?.result===s.festivalResult&&s.festivalResult&&s.phase==='festival-contest-result')
 $('event').hidden=!!(festivalLive?.result===s.festivalResult&&s.festivalResult&&s.phase==='festival-contest-result')
 $('event').textContent=text
 if(s.castleFidelity&&outfitDisc?.fatherTalkLine){
  const disc=outfitDisc,cues=Journey.castleOriginalCues(s)
  if(cues.length)void Promise.all(cues.map(async cue=>{
   const args=[...cue.args]
   return (await disc.fatherTalkLine(cue)).replace(/%[sdu]/g,()=>args.shift()??'')
  })).then(lines=>{
   if(current===s&&outfitDisc===disc)$('event').textContent=lines.join('\n')+'\n'+text
  }).catch(()=>{})
 }
 void renderCityService(s)
 $('duelFace')?.remove()
 if(['daily-event','daily-offer','daily-duel','duel-result','daily-missing','daily-intervention'].includes(s.phase))void renderDailyLines(s,text)
 delete $('event').dataset.occupation
 renderContestBoard(s)
 const face=$('careerFace'),title=$('careerTitle'),backdrop=$('careerBackdrop'),scenes=$('careerScenes')
 face.hidden=title.hidden=backdrop.hidden=scenes.hidden=true
 $('careerCueControls')?.remove()
 const oldReview=$('openCampaignReview')
 if(oldReview)oldReview.remove()
 if(s.phase==='ending'){
  const button=document.createElement('button')
  button.id='openCampaignReview';button.type='button'
  button.textContent='成年回顧與原版製作名單'
  button.disabled=!outfitDisc?.campaignReview
  if(button.disabled)button.title='載入原版 ISO 後開啟'
  button.onclick=()=>void openCampaignReview(s)
  $('event').after(button)
 }
 const presentationCode=s.phase==='ending'?Journey.careerPresentationCode(s):null
 if(presentationCode){
  const disc=outfitDisc
  $('event').textContent=text+'\n'+(disc?.occupationArt?'正在讀取職業結尾':'保留職業代碼與分數。載入合輯 ISO 可顯示原版敘事與表情。')
  const view=presentationCode!==s.ending.code?{...s,ending:{...s.ending,code:presentationCode}}:s
  const drawCareer=(canvas,image,asset)=>{
   if(!image)return
   canvas.width=image.width;canvas.height=image.height
   canvas.getContext('2d').putImageData(new ImageData(image.rgba,image.width,image.height),0,0)
   canvas.dataset.asset=asset;canvas.hidden=false
  }
  if(disc?.occupationArt)disc.occupationArt(view).then(art=>{
   if(current!==s||disc!==outfitDisc)return
   const {lines,pic,face:id,jobName,title:opening,backdrop:background,stages}=art
   const special=presentationCode!==s.ending.code
   const score=Number.isInteger(s.ending.occupationScore)?'　職業分 '+s.ending.occupationScore:''
   const header=jobName?(special?'特殊結尾 · ':'成年結局 · ')+jobName+'（'+(special?'原':'')+'職業代碼 '+s.ending.code+'）'+score:text
   $('event').textContent=header+'\n'+lines.join('\n')
   if(jobName)$('event').dataset.occupation=jobName
   drawCareer(title,opening,'Z074')
   drawCareer(backdrop,background,'W017A')
   scenes.hidden=title.hidden&&backdrop.hidden
   if(presentationCode!==74){drawCareer(face,pic,id);return}
   // The original F7 scene displays different actors across its narration.
   // Cursor controls don't alter the adulthood result or its save/replay tape.
   const nav=document.createElement('nav'),back=document.createElement('button'),next=document.createElement('button')
   nav.id='careerCueControls';back.type=next.type='button'
   back.textContent='上一段';next.textContent='下一段'
   nav.append(back,next);$('event').after(nav)
   let cue=0
   const show=()=>{
    const stage=stages[cue],last=cue===stages.length-1
    $('event').textContent=header+'\n'+(cue+1)+'／'+stages.length+'\n'+(stage.line??jobName)
    back.disabled=cue===0;next.disabled=last
    face.hidden=!stage.pic
    backdrop.hidden=scenes.hidden=!stage.art
    if(stage.pic)drawCareer(face,stage.pic,stage.face)
    if(stage.art)drawCareer(backdrop,stage.art,stage.asset)
   }
   back.onclick=()=>{if(cue>0){cue--;show()}}
   next.onclick=()=>{if(cue<stages.length-1){cue++;show()}}
   show()
  }).catch(()=>{if(current===s&&disc===outfitDisc)$('event').textContent=text+'\n無法讀取這條路線的職業結尾素材。'})
 }
 prepareEndingAssessment(s)
 $('marriage')?.remove()
 $('marriageArt')?.remove()
 const marriage=Journey.marriageOutcome(s)
 if(marriage&&presentationCode!==74){
  const line=document.createElement('p'),disc=outfitDisc
  const canvas=document.createElement('canvas')
  canvas.id='marriageArt';canvas.width=640;canvas.height=480;canvas.hidden=true
  canvas.style.cssText='width:min(100%,640px);height:auto;image-rendering:pixelated'
  canvas.setAttribute('aria-label','原版婚姻結算：守護星敘事')
  line.id='marriage'
  line.dataset.primary=marriage.primary;line.dataset.alternative=marriage.alternative
  line.textContent='婚姻結算 · '+marriage.name+'（代碼 '+marriage.primary+'）　婚姻分 '+marriage.marriageScore+
   (marriage.alternative?'　次順位：'+marriage.alternativeName:'')
  $('event').after(line,canvas)
  if(disc?.fatherTalkLine)disc.fatherTalkLine({segment:85,text:marriage.narrative}).then(value=>{
   if(current!==s||disc!==outfitDisc)return
   const args=[s.daughter,s.parent]
   line.textContent+='\n'+value.replace(/%s/g,()=>args.shift()??'')
  }).catch(()=>{if(current===s&&disc===outfitDisc)line.textContent+=' · 無法讀取原版婚姻敘事'})
  else line.textContent+=' · 載入合輯 ISO 可讀取婚姻敘事'
  if(disc?.marriageArt)void disc.marriageArt(s.planet).then(art=>{
   if(!art||current!==s||disc!==outfitDisc)return
   const ctx=canvas.getContext('2d')
   for(const [im,x,y] of [[art.background,0,0],[art.frame,480,160],[art.face,488,168]])
    ctx.putImageData(new ImageData(im.rgba,im.width,im.height),x,y)
   canvas.dataset.asset='Z075/FRM02/F'+art.faceId
   canvas.hidden=false
  }).catch(()=>{})
 }
 if(!qaMode)options=options.filter(id=>!id.endsWith('-enable')&&!['festival-dance-perform','festival-show-art','festival-cook'].includes(id))
 if(!qaMode)options=options.filter(id=>!['grant1','grant10'].includes(id))
 if(!qaMode&&classicLegacyMode())options=options.filter(id=>id!=='mystery'||s.special||s.phase!=='town')
 $('actions').replaceChildren(...options.map(a=>{
 const b=document.createElement('button');b.id=a;b.textContent=a==='job37'&&s.restaurantDebt?'先到餐廳打工抵餐費':labels[a];
 if(a==='father-voice')prepareFatherVoice(s,b)
 b.onclick=()=>{if(['father-recent','father-study','father-other','father-allowance','father-reprimand'].includes(a))armFatherVoiceAutoPlay();return a==='father-voice'?playFatherVoice(s):a==='scheduled-expedition'?openAdventureLab(true,s.itinerary[0].slice(11),true):
  a==='mystery'&&s.phase==='town'&&!s.special?enterMysteryShop(s):
  takeAction(s,a==='town'&&shortcut?'town-z':a==='enter'?'festival-lobby':a==='market-confirm'?'market-confirm-original':a)};return b}))
 const panel=$('planner')
 panel.replaceChildren()
 if(s.phase==='plan'&&!(s.age===18&&s.monthClosed)){
  const heading=document.createElement('h3');heading.textContent='安排本月剩餘行程'
  const cost=document.createElement('p'),submit=document.createElement('button')
  submit.id='confirm';submit.textContent=(!qaMode&&!classicLegacyMode())?'開始本月行程':'確認整份安排'
  panel.append(heading)
  const tours=Object.keys(expeditionNames).filter(to=>Journey.expeditionAvailable(s,to)).map(to=>'expedition-'+to)
  const workIds=s.workRules?Journey.jobMenu(s.age).map(x=>x.key):['nursery','farm','church',...(Journey.tavernAvailable(s)?['job43']:[])]
  const restIds=s.careRules?Journey.restOptions(s):['free']
  const fields=s.queue.map((period,i)=>{
   const select=document.createElement('select')
   select.id='period'+i
   const span=period.month+' 月 '+period.lo+'–'+period.hi+' 日'
   select.setAttribute('aria-label',span)
   const repayment=!!s.restaurantDebt&&i===0
   const groups=repayment?[['抵餐費',['job37']]]:[
    ['休息',restIds],
    ['打工',workIds],
    ['課程',Object.keys(Journey.courseNames)],
    ['修行',tours]
   ]
   for(const [name,ids] of groups){
    if(!ids.length)continue
    const group=document.createElement('optgroup');group.label=name
    for(const id of ids){
     const course=Journey.course(id,s.log)
     const work=s.workRules&&Journey.workByKey[id]
     const extra=course?' L'+course.level+' 每堂 '+course.fee+'G':work&&work.paid?' 日薪 '+Journey.jobRate(id,s[work.experienceKey]??0)+'G':Object.hasOwn(Journey.travelKinds,id)?' 旅費 '+Journey.vacationFee(s.age)+'G':''
     group.append(new Option(labels[id]+extra,id))
    }
    select.append(group)
   }
   if(repayment){select.disabled=true;select.options[0].textContent+='（無薪抵餐費）'}
   panel.append(span,select)
   select.onchange=()=>{preview();paintPlannerCatalog(s,fields)}
   return select
  })
  paintPlannerCatalog(s,fields)
  const action=()=>(fields.some(f=>f.value.startsWith('expedition-'))?'itinerary:':'month:')+fields.map(f=>f.value).join(',')
  function preview(){
   const log=s.log.slice()
   cost.textContent=fields.map(f=>{
    const job=f.value,t=Journey.course(job,log)
    log.push({job})
    const w=s.workRules&&Journey.workByKey[job]
    return labels[job]+(s.restaurantDebt&&f===fields[0]?'（無薪抵餐費）':t?' L'+t.level+' 每堂 '+t.fee+'G':Object.hasOwn(Journey.travelKinds,job)?' 旅費 '+Journey.vacationFee(s.age)+'G':w&&w.paid?' 目前日薪 '+Journey.jobRate(job,s[w.experienceKey]??0)+'G':'')
   }).join(' → ')+(s.monthClosed||!s.log.length?'　生活費 30G':'')
   const warning=s.careRules?Journey.scheduleCareWarning(s,fields.map(f=>f.value)):0
   if(warning)cost.textContent+=warning===2?'　病情嚴重，這份行程沒有安排休養。':'　她身體不適，可以安排休養。'
  }
  submit.onclick=()=>{
   if(action().startsWith('itinerary:')&&!outfitDisc){$('error').textContent='安排武者修行前，請先載入自備的黃金合輯 ISO。';return}
   takeAction(s,action())
  }
  panel.append(cost,submit)
  if(fields.length){
   const first=document.createElement('button')
   first.type='button';first.id='confirm-first';first.textContent='只執行本期'
   function updateFirst(){first.disabled=fields[0].value.startsWith('expedition-')}
   first.onclick=()=>takeAction(s,fields[0].value)
   fields[0].addEventListener('change',updateFirst);updateFirst()
   panel.append(first)
  }
  preview()
 }
 if(s.phase==='plan'&&!(s.age===18&&s.monthClosed)){
  const details=document.createElement('details')
  const summary=document.createElement('summary');summary.textContent='觸控快捷鍵'
  const button=document.createElement('button')
  button.id='touch-shortcut';button.textContent='準備 Ctrl+Z（下次進商店）'
  button.setAttribute('aria-pressed','false')
  button.onclick=()=>setShortcut(!shortcut)
  details.append(summary,button)
  panel.append(details)
 }
 if(s.lastAllowanceOuting&&s.phase==='plan'){
  const r=s.lastAllowanceOuting,row=(r.kind==='meal'?Journey.meals:Journey.marketStock).find(x=>x[0]===r.id)
  const line=document.createElement('p');line.id='allowanceOutingReceipt'
  const name=r.kind==='clothes'?Journey.outfitNames[r.id]:row?.[2]
  line.textContent=r.date.month+' 月零用錢外出 · '+name+' · 扣款 '+r.paid+'G'
  if(r.paid!==r.cost)line.textContent+='（應付 '+r.cost+'G，餘額歸零）'
  panel.append(line)
 }
 if(s.bag?.length&&s.phase==='plan'){
  const g=Journey.gear(s)
  const line=document.createElement('p')
  line.textContent='裝備試算 · 技巧 '+g.pSkill+'　攻擊 '+g.pAtk+'　防禦 '+g.pDef+'　魔防 '+g.pMDef+'　魅力 '+g.charm
  const box=document.createElement('article')
  box.append(line)
  const fieldCopies=s.regionalAccessory4Count??0
  const shopSword4=s.bag.filter(id=>id===4).length>fieldCopies
  for(const id of new Set(s.bag.filter(id=>items[id]&&(id!==4||shopSword4)))){
   const button=document.createElement('button')
   button.id='gear'+id
   button.textContent=((s.weapon===id||s.armor===id&&!s.regionalAccessory4Equipped)?'卸下':'裝備')+items[id]
   button.onclick=()=>run(()=>Journey.act(s,button.id))
   box.append(button)
  }
  if(fieldCopies){
   const button=document.createElement('button')
   button.id='gear-region-accessory4'
   button.textContent=(s.regionalAccessory4Equipped?'卸下':'裝備')+items[4]+'（遠征戰利品・防具位置）'
   button.onclick=()=>run(()=>Journey.act(s,button.id))
   box.append(button)
  }
  panel.prepend(box)
 }
 if(s.bag?.length)$('info').textContent+='\n行囊 '+s.bag.length+'/50　'+s.bag.map(id=>id===28?'龍之牙':id===32?'幸福的麵包粉':id===104?'古代的牛奶':items[id]??outfits[id]).join('、')
 renderSurveillanceRecap(s)
 const last=s.log.at(-1)
 const periodDetails=(entry,index)=>{
  const tier=Journey.course(entry.job,s.log.slice(0,index))
  if(!tier)return ''
  return '　課程 Lv '+tier.level+'，每堂 '+tier.fee+'G，成功 '+entry.wins+'/'+entry.work+' 堂。'
 }
 void refreshFestivalArt()
 refreshSceneAudio()
 $('notes').textContent=(last?'上期 '+labels[last.job]+'　收支 '+last.delta+' G　':'')+'已結算 '+s.months+' 個月　年度更新 '+s.annual+' 次'+'\n'+s.log.slice(-3).map((x,i)=>x.month+'/'+x.lo+'–'+x.hi+' '+labels[x.job]+' '+x.wins+'/'+x.work+'　'+x.delta+' G'+periodDetails(x,s.log.length-Math.min(s.log.length,3)+i)+(x.vacation?(x.vacation.paid?'　旅費 '+x.vacation.fee+'G，出遊 '+x.vacation.days+' 天。'+(x.vacation.coastalCharm?'　海邊奇遇：消耗 '+x.vacation.coastalCharm.removed+' 件護符，魅力 +50、感受 +20。':''):'　旅費不足，這期沒有出遊。'):'')+(x.restOuting?'　休息後外出，實付 '+x.restOuting.paid+'G。':'')+(x.surveillance?.encountered?'　管家遇見外出的女兒，管家關係最多 +5。':'')+(x.care?(x.care.fallback?'　費用不足，改由管家照顧。':'　實際休養 '+x.care.daysTreated+'/'+x.care.days+' 日'):'')+(Number.isInteger(x.rate)&&Journey.workByKey[x.job]?
  '　'+(x.restaurantRepayment?'無薪抵餐費，':Journey.workByKey[x.job].paid?'日薪 '+x.rate+'G，':'無薪，')+'經驗 '+x.experienceBefore+'→'+x.experienceAfter+
  (!x.restaurantRepayment&&Journey.workByKey[x.job].paid&&Journey.jobRate(x.job,x.experienceAfter)>x.rate?'（下期 '+Journey.jobRate(x.job,x.experienceAfter)+'G）':'')+(Number.isInteger(x.workTrouble)&&x.workTrouble>=10?'　期初不良 '+x.workTrouble+'，本期工作成敗受影響。':''):'')).join('\n')
 if(typeof syncClassicWindow==='function')syncClassicWindow(s)
 globalThis.PM2Classic640?.onRender?.(s)
 if(typeof refreshRoomArt==='function')void refreshRoomArt(s)
}
function paintPlannerCatalog(s,fields){
 const panel=$('planner')
 if(!panel)return
 panel.querySelector('#plannerTabs')?.remove()
 panel.querySelector('#plannerCatalog')?.remove()
 const tabs=document.createElement('div');tabs.id='plannerTabs'
 const catalog=document.createElement('div');catalog.id='plannerCatalog'
 const workIds=s.workRules?Journey.jobMenu(s.age).map(x=>x.key):['nursery','farm','church',...(Journey.tavernAvailable(s)?['job43']:[])]
 const restIds=s.careRules?Journey.restOptions(s):['free']
 const rows=[
  ['課程',Object.keys(Journey.courseNames).map(id=>{
   const tier=Journey.course(id,s.log)
   return {id,ok:true,detail:'L'+tier.level+' 每堂 '+tier.fee+'G'}
  })],
  ['打工',Journey.workCatalog.map(row=>{
   const ok=workIds.includes(row.key)
   const reason=!s.workRules&&!['nursery','farm','church','job43'].includes(row.key)?'需啟用全工種':s.age<row.age?'需年滿 '+row.age+' 歲':ok?'':'目前不可安排'
   return {id:row.key,ok,detail:ok?(row.paid?'日薪 '+Journey.jobRate(row.key,s[row.experienceKey]??0)+'G':'無薪'):reason}
  })],
  ['修行',Object.keys(expeditionNames).map(to=>({id:'expedition-'+to,ok:Journey.expeditionAvailable(s,to),detail:Journey.expeditionAvailable(s,to)?'可排入本期':'目前不可出發'}))],
  ['休息',[
   ...['free',...Object.keys(Journey.travelKinds||{}),...Object.keys(Journey.careKinds||{}),'surveillance'].map(id=>{
    const ok=restIds.includes(id)
    const reason=ok?'可安排':id==='free'?'生病時改為休養':Object.hasOwn(Journey.travelKinds||{},id)?(!s.vacationRules?'需啟用渡假':'生病時不可渡假'):Object.hasOwn(Journey.careKinds||{},id)?'僅生病時可安排':!s.workConditionsRules?'需啟用不良狀態規則':'僅不良且未生病時可安排'
    return {id,ok,detail:ok&&Object.hasOwn(Journey.travelKinds||{},id)?'旅費 '+Journey.vacationFee(s.age)+'G':reason}
   })
  ]]
 ]
 let active='課程'
 function draw(){
  catalog.replaceChildren()
  const group=rows.find(([name])=>name===active)?.[1]||[]
  for(const row of group){
   const line=document.createElement('button')
   line.type='button'
   line.className=row.ok?'':'locked'
   line.disabled=!row.ok
   line.textContent=(labels[row.id]||row.id)+'　'+row.detail
   line.onclick=()=>{
    const select=fields[0]
    if(select&&[...select.options].some(o=>o.value===row.id)){select.value=row.id;select.dispatchEvent(new Event('change'))}
   }
   catalog.append(line)
  }
 }
 for(const [name] of rows){
  const tab=document.createElement('button')
  tab.type='button';tab.textContent=name
  tab.onclick=()=>{active=name;draw()}
  tabs.append(tab)
 }
 panel.append(tabs,catalog)
 draw()
}
// 118:13A2. Replaying this settled scene never runs the event again.
const surveillanceCues=[0x1275,0x129e,0x12c9,0x12e6,0x131d,0x133a,0x1375]
const surveillanceSpeaker=index=>index%2?'管家':'女兒'
let surveillanceWords=[],surveillanceIndex=0,surveillanceRead=0
function stopSurveillanceScene(){
 $('surveillanceScene').hidden=true
 $('surveillancePlay').hidden=!surveillanceWords.length
 $('surveillanceLines').hidden=false
}
function clearSurveillanceScene(){
 surveillanceRead++
 surveillanceWords=[]
 $('surveillanceLines').replaceChildren()
 stopSurveillanceScene()
}
function paintSurveillanceLine(){
 $('surveillanceSpeaker').textContent=surveillanceSpeaker(surveillanceIndex)+'　'+(surveillanceIndex+1)+'／'+surveillanceWords.length
 $('surveillanceSpeech').textContent=surveillanceWords[surveillanceIndex]
 $('surveillanceNext').textContent=surveillanceIndex===surveillanceWords.length-1?'看完':'下一句'
}
$('surveillancePlay').onclick=()=>{
 if(!surveillanceWords.length)return
 surveillanceIndex=0
 $('surveillancePlay').hidden=true
 $('surveillanceLines').hidden=true
 $('surveillanceScene').hidden=false
 paintSurveillanceLine()
 $('surveillanceNext').focus()
}
function returnToSurveillanceList(){
 stopSurveillanceScene()
 $('surveillancePlay').focus()
}
$('surveillanceNext').onclick=()=>{
 if(surveillanceIndex+1>=surveillanceWords.length)returnToSurveillanceList()
 else {surveillanceIndex++;paintSurveillanceLine()}
}
$('surveillanceStop').onclick=returnToSurveillanceList
function renderSurveillanceRecap(s){
 const box=$('surveillanceRecap')
 box.hidden=s?.phase!=='plan'||!s.log.slice(-3).some(entry=>entry.surveillance?.encountered)
 if(box.hidden){box.open=false;clearSurveillanceScene()}
}
$('surveillanceRecap').ontoggle=async()=>{
 const box=$('surveillanceRecap'),lines=$('surveillanceLines'),status=$('surveillanceMessage'),disc=outfitDisc
 clearSurveillanceScene()
 if(!box.open||box.hidden)return
 const ticket=surveillanceRead
 status.textContent=disc?.fatherTalkLine?'讀取自備 ISO 中的原版對話…':'載入自備的黃金合輯 ISO 後可查看原版對話。'
 if(!disc?.fatherTalkLine)return
 const stillOpen=()=>ticket===surveillanceRead&&disc===outfitDisc&&box.open&&!box.hidden
 try{
  const words=await Promise.all(surveillanceCues.map(text=>disc.fatherTalkLine({segment:118,text})))
  if(!stillOpen())return
  if(words.some(text=>!text.trim()||text.includes('�')))throw Error('Incomplete dialogue')
  surveillanceWords=words
  lines.replaceChildren(...words.map((text,index)=>{
   const li=document.createElement('li')
   li.textContent=text;li.dataset.speaker=surveillanceSpeaker(index)
   return li
  }))
  $('surveillancePlay').hidden=false
  status.textContent=''
 }catch{
  if(stillOpen())status.textContent='此映像未能讀取監視活動原版對話。'
 }
}
// Use the already settled record. Rendering and reloading never roll again.
function renderContestBoard(s){
 const panel=$('contestBoard'),recap=$('festivalRecap'),r=s.festivalResult
 const live=!!r&&s.phase==='festival-contest-result',review=!!r&&s.phase==='plan'
 panel.hidden=!live;recap.hidden=!review
 $('contestTables').replaceChildren();$('festivalRecapTables').replaceChildren()
 if(!live&&!review)return
 const body=$(live?'contestTables':'festivalRecapTables')
 if(review){
  const title={cooking:'烹飪大賽',art:'藝術大展',dance:'皇家舞會'}[r.kind]
  $('festivalRecapTitle').textContent=r.year+' 年｜上次參賽：'+title
  const prize={33:'貴婦人的戒指',34:'天堂鳥的蛋',35:'名匠的畫筆'}[r.item]
  const evaluation=r.kind==='cooking'?'家事':'社交'
  $('festivalRecapAward').textContent='賽事獎金 '+r.prize+'G，'+evaluation+'評價 +'+r.evaluation+'。'+(prize?' 獎品：'+prize+'。':'')
 }
 const name=entry=>entry===1?'女兒':'參賽者 '+entry
 function table(title,head,rows){
  const t=document.createElement('table'),cap=t.createCaption()
  cap.textContent=title;t.style.width='100%';t.style.fontVariantNumeric='tabular-nums'
  const h=t.createTHead().insertRow(),tb=t.createTBody()
  for(const label of head){const cell=document.createElement('th');cell.scope='col';cell.textContent=label;h.append(cell)}
  for(const [entry,...values] of rows){
   const row=tb.insertRow();row.dataset.entry=entry
   for(const value of values)row.insertCell().textContent=value
  }
  body.append(t)
 }
 if(r.kind==='dance'){
  table('皇家舞會得獎者',['獎項','得獎者'],
   r.winners.map((entry,i)=>[entry,['技術獎','藝術獎','總優勝'][i],name(entry)]))
  table('皇家舞會評分',['參賽者','技術','優雅','總分'],
   r.scores.map(({entry,artistry,grace,total})=>[entry,name(entry),artistry,grace,total]))
 }else{
  table('正式名次',['名次','參賽者','得分'],
   r.rankings.map(({entry,score},i)=>[entry,i+1,name(entry),score]))
  table(r.kind==='cooking'?'烹飪初評':'藝術評分',['參賽者','得分'],
   r.scores.map((score,i)=>[i+1,name(i+1),r.kind==='art'&&i===2&&score===0?'未參賽':score]))
 }
}
let animationEpoch=0,animationTimer=0,activityMusic=null
const activityNames={...Journey.courseNames,nursery:'育幼院',farm:'農場',church:'教堂',housework:'家事',job34:'旅館',job37:'餐廳',job38:'伐木場',hairdresser:'美髮師',job39:'工地',job40:'狩獵區',job41:'墓園',job42:'家庭教師',job43:'酒店',job44:'酒家',nightclub:'大夜總會'}
for(const [id,name] of Object.entries(activityNames))$('activityPick').add(new Option(name,id))
$('previewActivity').onclick=()=>{stopActivityAnimation();void playActivity({kind:$('activityPick').value,preview:true})}
function clearActivityMusic(){
 if(activityMusic===null)return
 activityMusic=null
 refreshSceneAudio()
}
function stopActivityAnimation(restoreScene=true){
 const wasPlaying=document.body.classList.contains('activity-playing')||!$('activityAnimation').hidden||!!globalThis.PM2Classic640?.isActivityPlaying?.()
 animationEpoch++
 if(restoreScene)clearActivityMusic();else activityMusic=null
 clearTimeout(animationTimer)
 $('activityAnimation').hidden=true
 $('activitySkip').hidden=true
 document.body.classList.remove('activity-playing')
 if(restoreScene&&wasPlaying)globalThis.PM2Classic640?.onActivityEnd?.()
 else if(!restoreScene&&wasPlaying)globalThis.PM2Classic640?.onActivityReset?.()
}
let periodAnimators=new Map()
function finishClassicPlayback(){
 periodAnimators.clear()
 $('activitySkip').hidden=true
 document.body.classList.remove('activity-playing')
 $('activityAnimation').hidden=true
 clearActivityMusic()
 globalThis.PM2Classic640?.onActivityEnd?.()
}
$('activitySkip').onclick=stopActivityAnimation
$('activityDaily').onchange=()=>{if(!$('activityDaily').checked)stopActivityAnimation()}
let martialEpoch=0,martialTimer=null
function stopMartialPresentation(){
 martialEpoch++;clearTimeout(martialTimer)
 $('martialMotion').hidden=true
 $('martialSkip').hidden=true
}
$('martialSkip').onclick=stopMartialPresentation
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMartialPresentation()})
async function playMartialMotion(state,entry){
 const disc=outfitDisc,epoch=++martialEpoch
 if(!disc?.martialArt||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const canvas=$('martialCanvas'),context=canvas.getContext('2d'),wrapper=$('martialMotion')
 try{
  const clips=MartialPresentation.martialRoundPresentation(entry.frames,entry.opponent)
  if(!clips.length)return
  const {scene,atlases}=await disc.martialArt(entry.opponent,state.weapon??null,state.age)
  if(!scene||epoch!==martialEpoch||current!==state||disc!==outfitDisc)return
  let clip=0,frame=0
  wrapper.hidden=false;$('martialSkip').hidden=false
  function step(){
   if(epoch!==martialEpoch||current!==state||disc!==outfitDisc||document.hidden)return
   const timing=clips[clip],tick=timing.frames[frame]
   if(!tick){stopMartialPresentation();return}
   if(frame===0)canvas.dataset.cue=timing.key
   canvas.dataset.frame=String(frame)
   canvas.dataset.opponent=String(entry.opponent)
   context.putImageData(new ImageData(MartialPresentation.compositeMartialTick(scene,atlases,tick.draws),640,480),0,0)
   $('martialCue').textContent=({ready:'準備',playerPhysical:'我方物理攻擊',playerMagic:'我方施法',enemyPhysical:'對手物理攻擊',enemyMagic:'對手施法',playerWin:'我方獲勝',enemyWin:'對手獲勝'})[timing.key]
   if(++frame===timing.frames.length){clip++;frame=0}
   martialTimer=setTimeout(()=>clip<clips.length?step():stopMartialPresentation(),16)
  }
  step()
 }catch{if(epoch===martialEpoch)stopMartialPresentation()}
}
function classicLegacyMode(){
 return new URLSearchParams(location.search).get('mode')==='legacy'
}
function enterMysteryShop(state){
 let next=state
 if(next.phase==='town'&&!next.special){
  next=Journey.act(next,'back')
  next=Journey.act(next,'town-z')
 }
 return takeAction(next,'mystery')
}
function classicMonthPlayback(){
 return !qaMode&&!classicLegacyMode()
}
function activityResultText(before,after,entry){
 if(!entry)return ''
 const gold=(after?.gold??0)-(before?.gold??0)
 const bits=[(labels[entry.job]||entry.job)+'　'+entry.wins+'/'+entry.work+'　收支 '+(entry.delta??gold)+' G']
 if(Number.isInteger(entry.delta))bits.push('本期收支 '+entry.delta+' G')
 return bits.join('\n')
}
function showClassicActivityCard(scene,before,after,index){
 const frame=$('activityAnimation')
 if(!frame)return
 const entry=(after?.log||[]).find(row=>scene?.date&&row.month===scene.date.month&&scene.date.day>=row.lo&&scene.date.day<=row.hi)||after?.log?.at(-1)
 frame.hidden=false
 document.body.classList.add('activity-playing')
 frame.dataset.activity=scene?.kind||entry?.job||''
 $('activityCaption').textContent=(scene?.date?scene.date.month+'/'+scene.date.day+' ':'')+(activityNames[scene?.kind]||labels[scene?.kind]||labels[entry?.job]||scene?.kind||'行程')
 if($('activityProgress'))$('activityProgress').textContent=index?('進度 '+index[0]+'／'+index[1]):(entry?entry.month+' 月 '+entry.lo+'–'+entry.hi+' 日':'')
 if($('activityResult'))$('activityResult').textContent=activityResultText(before,after,entry)
 globalThis.PM2Classic640?.onActivityUpdate?.({scene,before,after,entry,index})
}
function playClassicMonthFallback(before,after){
 const added=(after?.log||[]).slice(before?.log?.length||0)
 if(!added.length)return
 const epoch=++animationEpoch
 let i=0
 const step=()=>{
  if(epoch!==animationEpoch)return
  if(i>=added.length){
   finishClassicPlayback()
   return
  }
  const entry=added[i]
  activityMusic={kind:entry.job}
  refreshSceneAudio()
  showClassicActivityCard({kind:entry.job,date:{month:entry.month,day:entry.lo}},before,after,[i+1,added.length])
  if($('activityResult'))$('activityResult').textContent=activityResultText(before,after,entry)
  i++
  animationTimer=setTimeout(step,900)
 }
 step()
}
globalThis.PM2Bridge={takeAction:(a)=>takeAction(current,a),enterMysteryShop:()=>enterMysteryShop(current),getState:()=>current,getDisc:()=>outfitDisc,getLabels:()=>labels,getOutfits:()=>outfits,getItems:()=>items,getActivityNames:()=>activityNames,unlockAudio:()=>{if(typeof unlockSceneAudio==='function')unlockSceneAudio()}}
function takeAction(state,action){
 if(typeof unlockSceneAudio==='function')unlockSceneAudio()
 const scene=[]
 const classicPlay=classicMonthPlayback()
 const show=outfitDisc&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 if(outfitDisc&&!qaMode)scene.sceneReceipts=true
 if((show&&$('activityDaily').checked)||classicPlay)scene.allDays=true
 if(classicPlay&&typeof setClassicPanel==='function')setClassicPanel('hub')
  const result=run(()=>Journey.act(state,action,(show||scene.sceneReceipts||classicPlay)?scene:undefined),action)
 if(!result){queueMicrotask(()=>globalThis.PM2Classic640?.onActionSettled?.(result));return}
 if(classicPlay&&!scene.length){
  const added=(result?.log||[]).slice(state?.log?.length||0)
  if(added.length&&!document.hidden){
   globalThis.PM2Classic640?.onActivityStart?.({before:state,after:result,entry:added[0]})
   playClassicMonthFallback(state,result)
  }
  queueMicrotask(()=>globalThis.PM2Classic640?.onActionSettled?.(result))
  return
 }
 if(!scene.length){queueMicrotask(()=>globalThis.PM2Classic640?.onActionSettled?.(result));return}
 const martial=scene.find(entry=>entry.kind==='martial')
 if(martial){queueMicrotask(()=>globalThis.PM2Classic640?.onActionSettled?.(result));void playMartialMotion(result,martial);return}
 const plan=scene.filter(entry=>!entry.unverified)
 if(!plan.length){queueMicrotask(()=>globalThis.PM2Classic640?.onActionSettled?.(result));return}
 if(document.hidden){
  finishClassicPlayback()
  queueMicrotask(()=>globalThis.PM2Classic640?.onActionSettled?.(result))
  return
 }
 globalThis.PM2Classic640?.onActivityStart?.({scene:plan[0],before:state,after:result,entry:result?.log?.at(-1),index:[1,plan.length]})
 queueMicrotask(()=>globalThis.PM2Classic640?.onActionSettled?.(result))
 periodAnimators=new Map()
 const periodMap=periodAnimators
 if(!scene.allDays&&!plan.some(clip=>clip.soundOnly)){void playActivity(plan[0],null,null,state,result,periodMap);return}
 const epoch=animationEpoch
 $('activitySkip').hidden=!plan.length
 function sequence(i){
  if(epoch!==animationEpoch)return
  if(document.hidden){finishClassicPlayback();return}
  if(i===plan.length){finishClassicPlayback();return}
  void playActivity(plan[i],()=>sequence(i+1),[i+1,plan.length],state,result,periodMap)
 }
 sequence(0)
}
async function playActivity(scene,complete,index,before,after,periodMap){
 const epoch=animationEpoch,disc=outfitDisc
 if(document.hidden){finishClassicPlayback();return}
 if(classicMonthPlayback())showClassicActivityCard(scene,before,after,index)
 if(!disc){
  if(!classicMonthPlayback()){finishClassicPlayback();return}
  activityMusic=scene;refreshSceneAudio()
  animationTimer=setTimeout(()=>{
   if(epoch!==animationEpoch)return
   if(document.hidden){finishClassicPlayback();return}
   if(complete)complete();else finishClassicPlayback()
  },900)
  return
 }
 if(scene.soundOnly){
  const frame=$('activityAnimation'),canvas=$('activityCanvas')
  canvas.hidden=true
  frame.dataset.activity=scene.stage??scene.kind
  delete frame.dataset.variant
  $('activityCaption').textContent=scene.stage==='coastal-charm'?'海邊的奇遇':
   (labels[scene.kind]??scene.kind)+(scene.days?'・'+scene.days+' 日':'')
  activityMusic=scene;refreshSceneAudio();frame.hidden=false
  document.body.classList.add('activity-playing')
  animationTimer=setTimeout(()=>{
   if(epoch!==animationEpoch)return
   if(document.hidden){finishClassicPlayback();return}
   if(complete)complete();else finishClassicPlayback()
  },scene.art?3200:1800)
  if(scene.art&&disc?.vacationArt){
   disc.vacationArt(scene.art).then(pic=>{
    if(!pic||epoch!==animationEpoch||disc!==outfitDisc)return
    canvas.width=pic.width;canvas.height=pic.height
    canvas.getContext('2d').putImageData(new ImageData(pic.rgba instanceof Uint8ClampedArray?pic.rgba:new Uint8ClampedArray(pic.rgba),pic.width,pic.height),0,0)
    canvas.hidden=false
    frame.hidden=false
   }).catch(()=>{})
  }
  return
 }
 if(!Object.hasOwn(activityNames,scene.kind)||matchMedia('(prefers-reduced-motion: reduce)').matches){
  if(classicMonthPlayback()){
   animationTimer=setTimeout(()=>{if(epoch===animationEpoch)complete?.()},700)
   return
  }
  complete?.();return
 }
 try{
  let clip=null,frameDetails=null
  const AA=globalThis.ActivityAnimator
  if(AA?.getActivitySpec?.(scene.kind)&&disc.activityAssets&&DiscMedia?.composeActivity){
   let holder=null
   if(scene.preview){
    holder={animator:new AA.ActivityAnimator(scene.kind),assetsPromise:disc.activityAssets(scene.kind)}
   }else{
    const map=periodMap||periodAnimators
    holder=map.get(scene.kind)
    if(!holder){
     holder={animator:new AA.ActivityAnimator(scene.kind),assetsPromise:disc.activityAssets(scene.kind)}
     map.set(scene.kind,holder)
    }
   }
   const assets=await holder.assetsPromise
   if(epoch!==animationEpoch||disc!==outfitDisc)return
   if(document.hidden){finishClassicPlayback();return}
   if(assets){
    const stepRes=scene.preview
     ?holder.animator.previewCycle(scene.variant??0)
     :holder.animator.stepDay(scene.variant??0,scene.rolls)
    frameDetails=stepRes.frameDetails
    clip=DiscMedia.composeActivity({frames:stepRes.frames,delays:stepRes.delays},assets.bg,assets.atlases)
    clip.frameMs=stepRes.frameMs
   }
  }
  if(!clip){
   clip=scene.kind==='science'&&!scene.preview?await disc.scienceAnimation(scene.variant,scene.rolls):await disc.activityAnimation(scene.kind,scene.variant)
  }
  if(epoch!==animationEpoch||disc!==outfitDisc)return
  if(document.hidden){finishClassicPlayback();return}
  if(!clip){
   if(classicMonthPlayback()){animationTimer=setTimeout(()=>{if(epoch===animationEpoch)complete?.()},700);return}
   complete?.();return
  }
  if(!scene.preview){activityMusic=scene;refreshSceneAudio()}
  const canvas=$('activityCanvas'),frame=$('activityAnimation')
  $('activityCaption').textContent=(scene.date?scene.date.month+'/'+scene.date.day+' ':'')+activityNames[scene.kind]+(scene.preview?'（預覽）':index?'（'+index.join('/')+'）':'')
  canvas.hidden=false
  frame.dataset.activity=scene.kind
  frame.dataset.variant=scene.variant===undefined?'representative':String(scene.variant)
  document.body.classList.add('activity-playing')
  let n=0
  function next(){
   if(epoch!==animationEpoch)return
   if(document.hidden){finishClassicPlayback();return}
   const pic=clip.frames[n]
   if(canvas.width!==pic.width||canvas.height!==pic.height){canvas.width=pic.width;canvas.height=pic.height}
   canvas.getContext('2d').putImageData(new ImageData(pic.rgba,pic.width,pic.height),0,0)
   canvas.dataset.frame=String(n)
   const fd=frameDetails?.[n]
   if(fd){
    canvas.dataset.day=String(fd.dayIndex)
    canvas.dataset.variant=String(fd.variant)
    if(fd.motion){
     canvas.dataset.dir=String(fd.motion.dir)
     canvas.dataset.actorX=String(fd.motion.x)
     canvas.dataset.turned=fd.motion.turned?'1':'0'
    }else{
     delete canvas.dataset.dir;delete canvas.dataset.actorX;delete canvas.dataset.turned
    }
   }
   frame.hidden=false
   if(++n<clip.frames.length)animationTimer=setTimeout(next,clip.frameMs)
   else animationTimer=setTimeout(()=>{if(epoch!==animationEpoch)return;if(complete)complete();else clearActivityMusic()},clip.frameMs)
  }
  next()
 }catch{if(epoch===animationEpoch){if(document.hidden)finishClassicPlayback();else complete?.()}} // Unsupported local asset leaves gameplay unaffected.
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stopActivityAnimation(true)}
 else if(globalThis.PM2Classic640?.isActivityPlaying?.()&&!document.body.classList.contains('activity-playing')){stopActivityAnimation(true)}
})
function run(fn,action){
 stopActivityAnimation(false);stopMartialPresentation()
 $('error').textContent=''
 try{const s=fn();if(['festival-art-original','festival-dance-original','festival-cook-original'].includes(action))festivalArmed=s.festivalResult
 render(s)
 try{localStorage.setItem(key,Journey.save(s));$('notice').textContent='已存入此瀏覽器'}catch{$('notice').textContent='本機儲存失敗，請匯出 JSON'}}
 catch(e){$('error').textContent=e.message;globalThis.PM2Classic640?.onError?.(e.message);return null}
 return current
}
$('new-default').onclick=()=>{
 if(typeof unlockSceneAudio==='function')unlockSceneAudio()
 const start=()=>Journey.fresh($('name').value,$('blood').value,...chosenBirthday())
 if(!scrollPicture||(!scenePCM.G02&&!(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G02').url))||current)return run(start)
 const name=$('name').value,blood=$('blood').value,birthday=chosenBirthday()
 if(!scrollRun)$('openingScroll').click()
 if(!scrollRun)return run(start)
 scrollRun.startStandard=()=>Journey.fresh(name,blood,...birthday)
 $('new-default').disabled=true
}
for(const id of ['new','lab'])if($(id))$(id).onclick=()=>run(()=>Journey.create($('name').value,id==='lab',$('blood').value,...chosenBirthday()))
$('resume').onclick=()=>{if(typeof unlockSceneAudio==='function')unlockSceneAudio();run(()=>Journey.load(localStorage.getItem(key)))}
$('save').onclick=()=>{
 const a=document.createElement('a');a.download='育成手帳.json';a.href=URL.createObjectURL(new Blob([Journey.save(current)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('read').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value=''
 try{if(f.size>Journey.maxSaveBytes)throw Error('檔案過大');const raw=await f.text();if(typeof unlockSceneAudio==='function')unlockSceneAudio();run(()=>Journey.load(raw))}catch(err){$('error').textContent=err.message}
}

// Files remain in this tab and are never part of the replay.
const music=new Audio(),voice=new Audio()
let endingReview
function clearEndingAssessment(){
 const review=endingReview
 if(!review)return
 endingReview=null
 if(review.urls.includes(voice.getAttribute('src'))){
  voice.onended=resume
  voice.pause();voice.removeAttribute('src');voice.load();voiceSuspended=false
 }
 review.urls.forEach(u=>URL.revokeObjectURL(u))
 review.button.remove()
}
function pauseEndingAssessment(review,restoreMusic=true){
 if(!review?.playing)return
 review.playing=false
 if(review.urls.includes(voice.getAttribute('src'))){
  voice.pause();voice.onended=resume
  voiceSuspended=false
 }
 review.button.textContent='繼續播放成年評語'
 if(restoreMusic)resume()
}
function prepareEndingAssessment(snapshot){
 const disc=outfitDisc
 if(endingReview?.state===snapshot&&endingReview.disc===disc)return
 clearEndingAssessment()
 if(snapshot.phase!=='ending'||!disc?.endingAssessmentVoice)return
 const ids=DiscMedia.endingOpeningMedia.endingAssessment(snapshot)
 if(!ids.length)return
 const button=document.createElement('button')
 button.id='endingAssessmentAudio';button.type='button';button.disabled=true
 button.textContent='讀取原版成年評語…'
 $('event').after(button)
 const review=endingReview={state:snapshot,disc,ids,urls:[],button,index:0}
 void Promise.all(ids.map(async id=>{
  const file=await disc.endingAssessmentVoice(id)
  if(!file||!await DiscMedia.waveOK(file))throw Error('原盤缺少成年評語')
  return file
 })).then(async files=>{
  if(endingReview!==review||current!==snapshot||outfitDisc!==disc)return
  review.urls=await Promise.all(files.map(f=>discObjectURL(f)))
  const play=(fromPause=false)=>{
   if(endingReview!==review)return
   const index=review.index,url=review.urls[index]
   review.playing=true
   voiceSuspended=false;music.pause()
   if(!fromPause||voice.getAttribute('src')!==url)voice.src=url
   if(button.dataset.cue!==String(ids[index]))button.dataset.cue=String(ids[index])
   button.textContent='暫停成年評語 '+(index+1)+' / '+ids.length
   voice.onended=()=>{
    if(endingReview!==review||voice.getAttribute('src')!==url)return
    if(++review.index<review.urls.length){play();return}
    review.index=0;review.playing=false
    button.disabled=false;button.textContent='重播原版成年評語'
    voice.onended=resume;resume()
   }
   voice.play().catch(err=>{
    if(endingReview!==review||voice.getAttribute('src')!==url||err.name==='AbortError')return
    review.playing=false;button.textContent='點一下繼續成年評語'
    voice.onended=resume;resume()
   })
  }
  button.onclick=()=>review.playing?pauseEndingAssessment(review):play(!voice.ended)
  button.disabled=false;button.textContent='播放原版成年評語'
 }).catch(()=>{if(endingReview===review){button.textContent='這份映像無法播放成年評語'}})
}
let fatherVoiceURL='',fatherVoiceTicket=0,fatherVoiceAutoPlay=false
function armFatherVoiceAutoPlay(){fatherVoiceAutoPlay=true;try{voice.muted=false}catch{}}
globalThis.PM2TalkVoice={arm:armFatherVoiceAutoPlay,replay:()=>playFatherVoice(current)}
function clearFatherVoice(){
 fatherVoiceTicket++
 if(!fatherVoiceURL)return
 if(voice.getAttribute('src')===fatherVoiceURL){
  voice.pause();voice.removeAttribute('src');voice.load();voiceSuspended=false
 }
 URL.revokeObjectURL(fatherVoiceURL);fatherVoiceURL=''
}
function prepareFatherVoice(snapshot,button){
 const disc=outfitDisc,ticket=++fatherVoiceTicket
 button.disabled=true;button.textContent='讀取原版語音…'
 void disc.fatherTalkVoice(Journey.voiceCue(snapshot.fatherReply)).then(async file=>{
  if(!file||!await DiscMedia.waveOK(file))throw Error('光碟沒有可播放的這句語音')
  if(ticket!==fatherVoiceTicket||current!==snapshot||outfitDisc!==disc)return
  if(fatherVoiceURL)URL.revokeObjectURL(fatherVoiceURL)
  fatherVoiceURL=await discObjectURL(file)
  button.disabled=false;button.textContent=labels['father-voice']
  globalThis.PM2Classic640?.onVoiceReady?.(snapshot,true)
  if(fatherVoiceAutoPlay){fatherVoiceAutoPlay=false;playVoice(fatherVoiceURL)}
 }).catch(()=>{
  if(ticket===fatherVoiceTicket)button.textContent='原版語音無法讀取'
 })
}
function playVoice(url){
 if(!url)return
 if(endingReview?.playing&&!endingReview.urls.includes(url))pauseEndingAssessment(endingReview,false)
 voiceSuspended=false;music.pause();voice.src=url
 // Call play() during the click, not after File/Blob I/O (Safari user activation).
 voice.play().catch(e=>{
  if(voice.getAttribute('src')!==url||e.name==='AbortError')return
  warn(e);resume()
 })
}
function playFatherVoice(snapshot){
 if(current===snapshot)playVoice(fatherVoiceURL)
}
music.loop=true
let urls=[],wanted=false,serial=0,sceneEnabled=false,scenePCM={},sceneA='',sceneSerial=0,voiceSuspended=false,pageAway=false
function classicSceneAudioAuto(){
 return !qaMode&&new URLSearchParams(location.search).get('mode')!=='legacy'
}
function unlockSceneAudio(){
 if(!classicSceneAudioAuto())return
 sceneEnabled=true
 if(typeof applyAudioSettings==='function')applyAudioSettings()
 refreshSceneAudio()
}
document.addEventListener('pointerdown',()=>{if(classicSceneAudioAuto()&&current)unlockSceneAudio()},{passive:true})
let campaignReview=null
function paintCampaignReview(run,offset=null){
 const c=$('campaignReviewCanvas'),ctx=c.getContext('2d')
 ctx.putImageData(run.picture,0,0)
 if(offset===null)return
 const {x,y,width,height,sourceY}=run.data.pan
 ctx.save()
 ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip()
 ctx.textAlign='center';ctx.textBaseline='top'
 ctx.font='16px "Microsoft JhengHei", "PingFang TC", sans-serif'
 ctx.fillStyle='#fff';ctx.shadowColor='#121212';ctx.shadowOffsetX=1;ctx.shadowOffsetY=1
 for(const line of run.data.credits){
  const top=y+line.y-sourceY-offset
  if(top>y-18&&top<y+height)ctx.fillText(line.line,x+width/2,top,width-8)
 }
 ctx.restore()
 c.dataset.reviewOffset=String(offset)
}
function stopCampaignReview(){
 if(campaignReview)cancelAnimationFrame(campaignReview.frame)
 campaignReview=null
 refreshSceneAudio()
}
$('campaignReview').onclose=stopCampaignReview
$('campaignReviewClose').onclick=()=>$('campaignReview').close()
document.addEventListener('visibilitychange',()=>{if(campaignReview)campaignReview.last=null})
async function openCampaignReview(state){
 const disc=outfitDisc,d=$('campaignReview'),status=$('campaignReviewStatus')
 if(d.open||current!==state||!disc?.campaignReview)return
 pauseEndingAssessment(endingReview,false)
 const run=campaignReview={state,disc,stage:'recap',frame:0,last:null,elapsed:0}
 const go=$('campaignReviewContinue')
 $('campaignReviewTitle').textContent='成年回顧'
 $('campaignReviewStats').replaceChildren()
 const score=$('campaignReviewScore');score.hidden=true;score.textContent='';delete score.dataset.total
 $('campaignReviewCreditList').replaceChildren()
 $('campaignReviewNames').hidden=true;$('campaignReviewNames').open=false
 const c=$('campaignReviewCanvas')
 c.hidden=true;delete c.dataset.reviewOffset
 status.textContent='讀取原版素材…'
 go.hidden=false;go.disabled=true;go.textContent='繼續至製作名單';go.onclick=null
 d.showModal()
 refreshSceneAudio()
 try{
  const data=await disc.campaignReview(state)
  if(campaignReview!==run||current!==state||disc!==outfitDisc||!d.open)return
  run.data=data
  if(data.portrait.width!==640||data.portrait.height!==480)throw Error('Unrecognized original ending image')
  run.picture=new ImageData(data.portrait.rgba,640,480)
  paintCampaignReview(run);c.hidden=false
  const el=row=>{const li=document.createElement('li');li.textContent=row;return li}
  $('campaignReviewStats').hidden=false
  $('campaignReviewStats').replaceChildren(...data.rows.map(el))
  score.dataset.total=String(data.assessment.total)
  score.textContent=data.assessment.label+'\n'+data.assessment.judgment
  score.hidden=false
  $('campaignReviewCreditList').replaceChildren(...data.credits.map(r=>el(r.line)))
  status.textContent='本局已核對的數值。回顧不會更動養成、評分或存檔。'
  go.disabled=false
  go.onclick=()=>{
   if(run.stage==='epilogue'){
    cancelAnimationFrame(run.frame)
    go.hidden=true;$('campaignReviewNames').open=true
    status.textContent='可在下方查看完整原版製作名單。'
    return
   }
   run.stage='epilogue'
   $('campaignReviewTitle').textContent='原版製作名單'
   $('campaignReviewStats').hidden=true;score.hidden=true
   $('campaignReviewNames').hidden=false
   go.textContent='略過捲動'
   status.textContent='原版 G31；可略過捲動或直接回到結局。'
   refreshSceneAudio()
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    paintCampaignReview(run,0)
    go.hidden=true;$('campaignReviewNames').open=true
    return
   }
   const step=time=>{
    if(campaignReview!==run||current!==state||!d.open)return
    if(!document.hidden){
     if(run.last!==null)run.elapsed+=Math.min(120,time-run.last)
     run.last=time
     const n=Math.min(data.pan.lastY,Math.floor(run.elapsed/(16*data.pan.ticksPerStep))*data.pan.step)
     if(c.dataset.reviewOffset!==String(n))paintCampaignReview(run,n)
     if(n===data.pan.lastY){go.hidden=true;return}
    }
    run.frame=requestAnimationFrame(step)
   }
   paintCampaignReview(run,0)
   run.frame=requestAnimationFrame(step)
  }
 }catch{
  if(campaignReview===run)status.textContent='未能從這張 ISO 讀取原版回顧，請確認光碟版本。'
 }
}
let northernAudio
function refreshSceneAudio(){
 const button=$('sceneAudio')
 button.setAttribute('aria-pressed',String(sceneEnabled))
 button.textContent=sceneEnabled?'關閉場景配樂':'啟用場景配樂'
 if(!sceneEnabled){$('sceneAudioStatus').textContent='';return}
 if(wanted==='manual'){$('sceneAudioStatus').textContent='素材試播中';return}
 const live=current?.phase==='festival-contest-result'&&festivalLive?.result===current.festivalResult?festivalLive:null
 const trail=adventureLab
 const scene=trail?(trail.departure??{phase:'expedition'}):current
 const encounter=trail?.encounter,trip=trail?.departure?.expedition
 const expeditionCue=trip?.lastBattle?undefined:encounter?.id?'ordinary-encounter':
  encounter?.ruins||encounter?.guardian||(encounter?.eastDragon&&trip?.eastDragonPending)?'dragon-audience':undefined
 const track=northernAudio!==undefined?northernAudio:Journey.sceneTrack(scene,{activity:activityMusic??undefined,festivalMode:live?.mode,expeditionCue,endingStage:campaignReview?.stage==='epilogue'?'epilogue':undefined})
 const resolved=typeof resolveSceneBgm==='function'?resolveSceneBgm(track):null
 const alternate=resolved?resolved.source==='a-tone':track==='G07'&&sceneA
 const url=resolved?.url||alternate||scenePCM[track]
 const sourceLabel=resolved?.source==='mp3'?'MIDI 音色 A ':alternate?'A 音色 ':'光碟 PCM '
 const label={G04:'春季育成',G05:'夏季育成',G06:'秋季育成',G07:'冬季育成',G08:'生病休養',G09:'王城',G10:'街上',G11:'教堂',G12:'打工',G13:'上課',G14:'武者修行',G15:'特殊遭遇',G16:'一般遭遇',G17:'修行戰鬥',G18:'海邊渡假',G19:'山上渡假',G20:'休息',G21:'藝術展',G22:'中央競技場',G29:'遭遇／決鬥邀約',G23:'武鬥',G24:'皇家舞會',G25:'料理大賽',G26:'祭典評分',G27:'精靈事件',G28:'來訪事件',G30:'職業結局',G31:'最終回顧'}[track]??'原版場景'
 $('sceneAudioStatus').textContent=url?label+' · '+sourceLabel+track
  :track?'等待 '+track+' 素材':'此場景尚未接配樂'
 if(!url){if(wanted==='scene'){wanted=false;music.pause()}return}
 wanted='scene'
 if(music.getAttribute('src')!==url)music.src=url
 resume()
}
$('sceneAudio').onclick=()=>{
 if(sceneEnabled&&wanted==='scene'&&music.paused&&voice.paused){resume();return}
 sceneEnabled=!sceneEnabled
 if(wanted==='manual'||!sceneEnabled)stop()
 refreshSceneAudio()
}
$('sceneA').onchange=async e=>{
 const n=++sceneSerial,file=e.target.files[0]
 e.target.value=''
 if(!file)return
 const status=$('sceneAStatus')
 try{
  if(!/^G07\.m4a$/i.test(file.name)||file.size<20||file.size>32*1024*1024)throw Error('請選擇本機 A 音色的 G07.m4a')
  const box=new Uint8Array(await file.slice(4,8).arrayBuffer())
  if(String.fromCharCode(...box)!=='ftyp')throw Error('不是可辨識的 M4A 容器')
  if(n!==sceneSerial)return
  const old=sceneA
  sceneA=URL.createObjectURL(file.slice(0,file.size,'audio/mp4'))
  refreshSceneAudio()
  if(old)URL.revokeObjectURL(old)
  status.textContent='已選取 G07.m4a（標示由使用者提供）'
 }catch(err){if(n===sceneSerial)status.textContent=err.message}
}
music.addEventListener('error',()=>{
 if(wanted==='scroll'){
  offerOpeningFallback(false)
  warn(Error('開場配樂無法播放，可繼續靜音觀看'))
  return
 }
 if(wanted==='scene'&&sceneA&&music.getAttribute('src')===sceneA){
  const failed=sceneA;sceneA='';URL.revokeObjectURL(failed)
  $('sceneAStatus').textContent='A 音色檔無法播放；若已載入光碟配樂，改用 PCM。'
  refreshSceneAudio()
 }
})
function stop(){
 pauseEndingAssessment(endingReview,false)
 wanted=false;voiceSuspended=false;music.pause();voice.pause()
}
function warn(err){$('assetStatus').textContent=err.message||'無法播放'}
function offerOpeningFallback(retry){
 if(!scrollRun||scrollRun.mutedPlayback)return
 $('openingScroll').textContent=retry?'點一下恢復開場配樂':'略過並返回標題'
 $('openingSilent').hidden=$('openingSkipBlocked').hidden=false
 scrollRun.needsGesture=retry
}
function resume(){
 if(wanted&&!(wanted==='scroll'&&scrollRun?.silent)&&!document.hidden&&!pageAway&&voice.paused&&!voiceSuspended&&music.paused){
  const source=music.getAttribute('src')
  music.play().then(()=>{if(wanted==='scene'&&source===music.getAttribute('src'))refreshSceneAudio()}).catch(err=>{
   if(!wanted||source!==music.getAttribute('src')||err.name==='AbortError')return
   warn(err)
   if(wanted==='scroll'){
    offerOpeningFallback(err.name==='NotAllowedError')
    return
   }
   if(wanted==='scene'){
    $('sceneAudio').textContent='點按播放／恢復配樂'
    $('sceneAudioStatus').textContent='瀏覽器需要點按才能播放配樂'
   }
  })
 }
}
voice.onended=resume
// iPad can emit both visibilitychange and pagehide. Do not forget a voice
// interrupted by the first event when the second sees it already paused.
function syncMediaLifecycle(){
 if(scrollRun)scrollRun.last=null
 if(pageAway||document.hidden){
  voiceSuspended=voiceSuspended||!voice.paused
  music.pause();voice.pause()
  return
 }
 if(!voiceSuspended){resume();return}
 voiceSuspended=false
 const source=voice.getAttribute('src')
 if(!source){resume();return}
 voice.play().catch(err=>{
  if(source!==voice.getAttribute('src')||pageAway||document.hidden||err.name==='AbortError')return
  // This voice may need another tap; the original line remains available.
  resume()
 })
}
document.addEventListener('visibilitychange',syncMediaLifecycle)
window.addEventListener('pagehide',()=>{pageAway=true;syncMediaLifecycle()})
window.addEventListener('pageshow',()=>{pageAway=false;syncMediaLifecycle()})
$('files').onchange=async e=>{
 const files=Array.from(e.target.files)
 const ticket=++serial
 stop()
 for(const a of [music,voice]){a.removeAttribute('src');a.load()}
 urls.forEach(u=>URL.revokeObjectURL(u));urls=[]
 $('preview').hidden=true;$('preview').removeAttribute('src')
 $('decoded').textContent=''
 for(const id of ['tracks','voices'])for(const opt of [...$(id).options])if(!opt.dataset.disc)opt.remove()
 try{
  if(files.length>400)throw Error('請分批選取')
  for(const f of files){
   if(ticket!==serial)return
   const name=f.name
   if(/\.txt$/i.test(name)){
    if(f.size>262144)throw Error('文字預覽上限 256 KiB')
    const bytes=await f.arrayBuffer()
    if(ticket!==serial)return
    $('decoded').textContent+=name+'\n'+new TextDecoder('big5',{fatal:true}).decode(bytes)+'\n'
   }else if(/^F001\.bmp$/i.test(name)){
    const head=new DataView(await f.slice(0,54).arrayBuffer())
    if(ticket!==serial)return
    if(f.size!==11062||head.getUint16(0)!==0x424d||head.getUint32(2,true)!==f.size)throw Error('F001 格式不符')
    const url=URL.createObjectURL(f.slice(0,f.size,'image/bmp'));urls.push(url)
    $('preview').src=url;await $('preview').decode()
    if(ticket!==serial)return
    $('preview').hidden=false
   }else if(/\.(m4a|wav)$/i.test(name)){
    const url=URL.createObjectURL(f);urls.push(url)
    $(/\.wav$/i.test(name)?'voices':'tracks').add(new Option(name,url))
   }else throw Error('不支援的格式')
  }
  $('assetStatus').textContent='已選取 '+files.length+' 個本機檔案'
 }catch(err){if(ticket===serial)warn(err)}finally{if(ticket===serial)refreshSceneAudio()}
}
$('play').onclick=()=>{
 if(!$('tracks').value)return
 voice.pause();voiceSuspended=false;wanted='manual';refreshSceneAudio()
 if(music.src!==$('tracks').value)music.src=$('tracks').value
 resume()
}
$('tracks').onchange=()=>{if(wanted==='manual')$('play').click()}
$('stop').onclick=()=>{stop();music.currentTime=0;sceneEnabled=false;refreshSceneAudio()}
$('say').onclick=()=>{
 if(!$('voices').value)return
 playVoice($('voices').value)
}

let scrollPicture=null,openingScene=null,scrollRun=null
const birthOptions=(node,count,selected)=>node.replaceChildren(...Array.from({length:count},(_,i)=>new Option(i+1,i+1,false,selected===i+1)))
birthOptions($('openingMonth'),12,1)
birthOptions($('openingDay'),31,2)
$('openingMonth').onchange=()=>{
 const month=Number($('openingMonth').value),n=Journey.campaignMonthLength(month)
 birthOptions($('openingDay'),n,Math.min(Number($('openingDay').value),n))
}
const chosenBirthday=()=>[Number($('openingMonth').value),Number($('openingDay').value)]
async function prepareScroll(disc){
 if(!scenePCM.G02&&!(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G02').url))return
 try{
  const image=await disc.openingArt(9)
  if(disc!==outfitDisc||current||image?.width!==384||image.height!==1224)return
  scrollPicture=new ImageData(image.rgba,384,1224)
  try{
   const [art,...lines]=await Promise.all([disc.openingArt(1),
    ...[0x2d6,0x2f6,0x311,0x33e,0x363].map(text=>disc.fatherTalkLine({segment:11,text}))])
   if(disc!==outfitDisc||current)return
   if(art?.width===640&&art.height===400)openingScene={
    image:new ImageData(art.rgba,640,400),pages:[[],lines.slice(0,1),lines.slice(1,3),lines.slice(3)]
   }
  }catch{/* A partial disc may still allow the scroll. */}
  if(openingScene)try{
   const [art,face,...lines]=await Promise.all([disc.openingArt(2),disc.openingFace(),
    ...[0x438,0x465,0x48a,0x4c3,0x4d6,0x4f1,0x51a,0x56b,0x589,0x5a8].map(text=>disc.fatherTalkLine({segment:11,text}))])
   if(disc!==outfitDisc||current)return
   if(art?.width===640&&art.height===400&&face){
    const words=lines.map(x=>x.replace(/%s/g,'家長'))
    openingScene.next={image:new ImageData(art.rgba,640,400),face:new ImageData(face.rgba,96,104),
     pages:[[],words.slice(0,2),words.slice(2,4),[],[words[4]],[],[words[5]],[],[words[6]],[],[words[7]],words.slice(8)]}
   }
  }catch{/* Keep the already validated opening section. */}
  if(openingScene?.next)try{
   const [art,king,minister,...lines]=await Promise.all([disc.openingArt(3),disc.openingFace(86),disc.openingFace(85),
    ...[0x7b4,0x7d7,0x830,0x88f,0x8e2].map(text=>disc.fatherTalkLine({segment:11,text}))])
   if(disc!==outfitDisc||current)return
   if(art?.width===640&&art.height===400&&king&&minister){
    openingScene.royal={image:new ImageData(art.rgba,640,400),
     king:new ImageData(king.rgba,96,104),minister:new ImageData(minister.rgba,96,104),
     lines:lines.map(line=>line.replace(/%s/g,'家長'))}
   }
  }catch{/* Keep earlier scenes available on a partial disc. */}
  if(openingScene?.royal&&(scenePCM.G03||(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G03').url)))try{
   const [digits,art,...lines]=await Promise.all([disc.openingArt(10),disc.openingArt(4),
    ...[0xcbf,0xd05,0xd1b,0xd41].map(text=>disc.fatherTalkLine({segment:11,text}))])
   if(disc!==outfitDisc||current)return
   if(digits?.width===640&&digits.height>=150&&art?.width===640&&art.height===400){
    openingScene.date={image:new ImageData(digits.rgba,digits.width,digits.height)}
    openingScene.star={image:new ImageData(art.rgba,640,400),
     pages:[[],...lines.slice(0,3).flatMap(line=>[[line.replace(/%s/g,'家長')],[]]),lines.slice(3)]}
   }
  }catch{/* Earlier cues remain usable if a later asset is missing. */}
  if(disc!==outfitDisc||current)return
  if(openingScene?.star)try{
   const [art,narrator,handOff]=await Promise.all([disc.openingArt(5),
    ...[0xd81,0xdb9].map(text=>disc.fatherTalkLine({segment:11,text}))])
   if(disc!==outfitDisc||current)return
   if(art?.width===640&&art.height===400){
    openingScene.story={image:new ImageData(art.rgba,640,400),narrator:narrator.replace(/%s/g,'家長'),handOff}
   }
  }catch{/* The star scene still works without this later section. */}
  if(openingScene?.story)try{
   const birthdays=[[7,23],[6,22],[3,21],[5,21],[11,23],[4,20],[1,2],[1,20],[2,19],[10,24]]
   const [art,parts]=await Promise.all([disc.openingArt(6),Promise.allSettled(birthdays.map(async ([m,d])=>{
    const profile=Journey.openingProfile(m,d)
    const [face,guardian,...lines]=await Promise.all([disc.openingFace(profile.face),
     disc.fatherTalkLine({segment:124,text:profile.name}),...profile.lines.map(text=>disc.fatherTalkLine({segment:11,text}))])
    if(!face||(lines[0].match(/%s/g)||[]).length!==3)throw Error('Incomplete original guardian')
    return {face:new ImageData(face.rgba,96,140),guardian,lines,planet:profile.planet}
   }))])
   if(disc!==outfitDisc||current)return
   if(art?.width===640&&art.height===400){
    const image=new ImageData(art.rgba,640,400)
    openingScene.guardians=new Map(parts.filter(x=>x.status==='fulfilled').map(({value})=>[value.planet,{image,...value}]))
    openingScene.guardian=openingScene.guardians.get(6)
   }
  }catch{/* The O005 sequence remains playable if these local assets are missing. */}
  if(openingScene?.guardian)try{
   const [art,credit]=await Promise.all([disc.openingFinale(),disc.fatherTalkLine({segment:11,text:0x1912})])
   if(disc!==outfitDisc||current)return
   if(art&&credit.length>=24)openingScene.finale={
    image:new ImageData(art.background.rgba,640,400),layer:new ImageData(art.layer.rgba,640,400),brushes:art.brushes,credit:credit.slice(0,24)
   }
  }catch{/* Keep the complete O006 sequence on partial discs. */}
  $('openingScroll').textContent=openingLabel()
  $('openingScroll').hidden=false
 }catch{/* Manual still selection reports unreadable assets. */}
}
const openingLabel=()=>openingScene?.finale?'播放原版開場與片尾（G02 → G03）':openingScene?.guardian?'播放開場至 O006（G02 → G03）':openingScene?.story?'播放開場至 O005（G02 → G03）':openingScene?.star?'播放開場至星神（G02 → G03）':openingScene?.royal?'播放開場前四段（G02）':openingScene?.next?'播放開場前三段（G02）':openingScene?'播放開場前兩段（G02）':'播放開場第一段（G02）'
// 11:038A and 1AB7. Default speed word 2. The next cue replaces the
// previous caption only after the 30-tick wait on the backing surface.
const royalCues=[0,60,240,270,570,600,630,930,960,1260,1380,1410,1440]
function paintRoyalOpening(run,ticks){
 const index=royalCues.filter(t=>t<=ticks).length-1
 if(run.page===16+index)return
 run.page=16+index
 const {image,king,minister,lines}=openingScene.royal,ctx=$('openingCanvas').getContext('2d')
 ctx.fillStyle='black';ctx.fillRect(0,0,640,480)
 if(index<11)ctx.putImageData(image,0,40)
 const line=lines[({2:0,4:1,7:2,9:3,12:4})[index]]??''
 ctx.font='bold 16px "Microsoft JhengHei", "PingFang TC", sans-serif'
 ctx.textBaseline='top'
 if(index>=1&&index<=9){
  ctx.fillStyle='#151121';ctx.fillRect(36,304,568,112)
  ctx.putImageData(index===6||index===7?minister:king,40,308)
  ctx.fillStyle='white';ctx.textAlign='left'
  const chars=Array.from(line)
  for(let i=0;i<chars.length;i+=25)ctx.fillText(chars.slice(i,i+25).join(''),150,335+i/25*24,440)
 }else if(line){
  ctx.fillStyle='white';ctx.textAlign='center'
  ctx.fillText(line,320,353,624)
 }
 $('openingCaption').textContent=line||'原版開場第四段 · O003'
}
function paintOpeningDate(run){
 if(run.page===29)return
 run.page=29;run.silent=true;music.pause()
 const {image}=openingScene.date,{month,day}=run.birth,ctx=$('openingCanvas').getContext('2d')
 ctx.fillStyle='black';ctx.fillRect(0,0,640,480)
 const strip=(x,y,sx,sy,w)=>ctx.putImageData(image,x-sx,y-sy,sx,sy,w,50)
 strip(0,210,0,0,640)
 function number(n,x){
  if(n<10){strip(x,210,n*64,50,64);return}
  strip(x,210,Math.trunc(n/10)*32,100,32)
  strip(x+32,210,n%10*32,100,32)
 }
 number(month,368);number(day,476)
 $('openingCaption').textContent='原版開場日期 · '+month+' 月 '+day+' 日'
}
const starCues=[0,60,300,360,600,660,900,960]
function paintStarOpening(run,ticks){
 const index=starCues.filter(t=>t<=ticks).length-1
 if(run.page===30+index)return
 if(!run.mutedPlayback&&(run.silent||music.src!==((typeof resolveSceneBgm==='function'&&resolveSceneBgm('G03').url)||scenePCM.G03))){
  run.silent=false;run.last=null
  music.src=(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G03').url)||scenePCM.G03
  resume()
 }
 run.page=30+index
 const {image,pages}=openingScene.star,ctx=$('openingCanvas').getContext('2d')
 ctx.fillStyle='black';ctx.fillRect(0,0,640,480)
 ctx.putImageData(image,0,40)
 ctx.font='bold 16px "Microsoft JhengHei", "PingFang TC", sans-serif'
 ctx.textAlign='center';ctx.textBaseline='top'
 ctx.lineWidth=3;ctx.strokeStyle='black';ctx.fillStyle='white'
 pages[index].forEach((line,i)=>{ctx.strokeText(line,320,353+24*i,624);ctx.fillText(line,320,353+24*i,624)})
 $('openingCaption').textContent=pages[index].join(' ')||'原版開場第五段 · O004'
}
// 11:0F07–0FBF. G03 continues; the black narration and empty pause
// precede the original illustration, with no new WAV request.
const storyCues=[0,10,250,310,430]
function paintStoryOpening(run,ticks){
 const index=storyCues.filter(t=>t<=ticks).length-1
 if(run.page===38+index)return
 // Seeking or resuming directly into this section must use the same track.
 if(!run.mutedPlayback&&(run.silent||music.src!==((typeof resolveSceneBgm==='function'&&resolveSceneBgm('G03').url)||scenePCM.G03))){
  run.silent=false;run.last=null;music.src=(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G03').url)||scenePCM.G03;resume()
 }
 run.page=38+index
 const ctx=$('openingCanvas').getContext('2d'),{image,narrator,handOff}=openingScene.story
 ctx.fillStyle='black';ctx.fillRect(0,0,640,480)
 if(index>=3)ctx.putImageData(image,0,40)
 const line=index===1?narrator:index===4?handOff:''
 if(line){
  ctx.font='bold 16px "Microsoft JhengHei", "PingFang TC", sans-serif'
  ctx.textAlign='center';ctx.textBaseline='top';ctx.strokeStyle='black';ctx.lineWidth=3;ctx.fillStyle='white'
  ctx.strokeText(line,320,353,624);ctx.fillText(line,320,353,624)
 }
 $('openingCaption').textContent=line||(index>=3?'原版開場第六段 · O005':'原版開場 · 敘事轉場')
}
// Default January 2 preview, guardian style 1. Native 11:1168 and 11:15BF.
const guardianCues=[0,30,270,300,600,690,930,960,1200,1230,1470,1500,1800,1920,1980]
function paintGuardianOpening(run,ticks){
 const index=guardianCues.filter(t=>t<=ticks).length-1
 if(run.page===43+index)return
 if(!run.mutedPlayback&&(run.silent||music.src!==((typeof resolveSceneBgm==='function'&&resolveSceneBgm('G03').url)||scenePCM.G03))){
  run.silent=false;run.last=null;music.src=(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G03').url)||scenePCM.G03;resume()
 }
 run.page=43+index
 const {image,face}=openingScene.guardian,lines=run.guardianLines,ctx=$('openingCanvas').getContext('2d')
 ctx.fillStyle='black';ctx.fillRect(0,0,640,480)
 if(index>=5&&index<=12)ctx.putImageData(image,0,40)
 const line=index===12?lines.slice(5,7).join(' '):(lines[({2:0,4:1,6:2,8:3,10:4,14:7})[index]]??'')
 ctx.font='bold 16px "Microsoft JhengHei", "PingFang TC", sans-serif'
 ctx.textBaseline='top'
 if(index>=1&&index<=12){
  ctx.fillStyle='#151121';ctx.fillRect(36,304,568,148)
  ctx.putImageData(face,40,308)
  ctx.fillStyle='white';ctx.textAlign='left'
  const chars=Array.from(line)
  for(let i=0;i<chars.length;i+=25)ctx.fillText(chars.slice(i,i+25).join(''),150,318+i/25*22,440)
 }else if(line){
  ctx.fillStyle='white';ctx.textAlign='center'
  ctx.fillText(line,320,353,624)
 }
 $('openingCaption').textContent=line||(index>=5&&index<=12?'原版開場 · O006':'原版開場 · 守護星')
}
// 11:193B–1A77 requests O007, then the top-left 448x218 masked
// O008/M surface. 10:04FC style 1 changes the tiled brush every 10 ticks.
function paintOpeningFinale(run,ticks){
 const {image,layer,credit,brushes}=openingScene.finale
 const count=brushes?.length??0
 const {index,brushIndex,showCredit}=DiscMedia.endingOpeningMedia.openingFinaleStage(ticks,count)
 const pattern=brushIndex===null?null:brushes[brushIndex]
 if(run.page===58+index)return
 if(!run.mutedPlayback&&(run.silent||music.src!==((typeof resolveSceneBgm==='function'&&resolveSceneBgm('G03').url)||scenePCM.G03))){
  run.silent=false;run.last=null;music.src=(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G03').url)||scenePCM.G03;resume()
 }
 run.page=58+index
 const ctx=$('openingCanvas').getContext('2d')
 ctx.fillStyle='black';ctx.fillRect(0,0,640,480)
 if(index>=1)ctx.putImageData(image,0,40)
 if(index>=2){
  const view=ctx.getImageData(0,0,448,218),stride=448*4,source=640*4
  for(let y=0;y<218;y++)for(let x=0;x<448;x++){
   const j=y*source+x*4
   // Win16's monochrome brush selects a new pixel where the DIB bit is clear.
   if(layer.data[j+3]&&(!pattern||!(pattern[y&7]&(0x80>>(x&7))))){
    const at=y*stride+x*4
    view.data[at]=layer.data[j];view.data[at+1]=layer.data[j+1];view.data[at+2]=layer.data[j+2]
   }
  }
  ctx.putImageData(view,0,0)
 }
 if(showCredit){
  ctx.fillStyle='white';ctx.textAlign='left';ctx.textBaseline='alphabetic'
  ctx.font='16px sans-serif';ctx.fillText(credit,64,300,572)
 }
 $('openingCaption').textContent='原版開場收尾 · '+(index>=2?'O008':index===1?'O007':'轉場')+(showCredit?' · '+credit:'')
}
function paintOpeningScene(run,ticks){
 if(ticks>=8620){paintOpeningFinale(run,ticks-8620);return}
 if(ticks>=6400){paintGuardianOpening(run,ticks-6400);return}
 if(ticks>=5730){paintStoryOpening(run,ticks-5730);return}
 if(ticks>=4530){paintStarOpening(run,ticks-4530);return}
 if(ticks>=4410){paintOpeningDate(run);return}
 if(ticks>=4350)return // The original waits 60 ticks before drawing the date.
 if(ticks>=2670){paintRoyalOpening(run,ticks-2670);return}
 const next=ticks>=780
 const scene=next?openingScene.next:openingScene
 const index=next?[0,60,330,570,600,780,810,990,1020,1260,1320,1590].filter(t=>t<=ticks-780).length-1
  :ticks<60?0:ticks<270?1:ticks<540?2:3
 const page=next?4+index:index
 if(page===run.page)return
 run.page=page
 const ctx=$('openingCanvas').getContext('2d')
 ctx.putImageData(scene.image,0,40)
 ctx.font='bold 16px "Microsoft JhengHei", "PingFang TC", sans-serif'
 ctx.textAlign='center';ctx.textBaseline='top'
 ctx.lineWidth=3;ctx.strokeStyle='black';ctx.fillStyle='white'
 const lines=scene.pages[index]
 if(next&&index>=4&&index<=8){
  ctx.fillStyle='#151121';ctx.fillRect(36,304,568,112)
  ctx.putImageData(scene.face,40,308)
  ctx.fillStyle='white';ctx.textAlign='left'
  const chars=Array.from(lines[0]||'')
  for(let i=0;i<chars.length;i+=26)ctx.fillText(chars.slice(i,i+26).join(''),150,335+i/26*24,440)
  $('openingCaption').textContent=lines[0]||'原版開場第三段 · O002'
  return
 }
 lines.forEach((line,i)=>{
  ctx.strokeText(line,320,353+24*i,624)
  ctx.fillText(line,320,353+24*i,624)
 })
 $('openingCaption').textContent=lines.join(' ')||(next?'原版開場第三段 · O002':'原版開場第二段 · O001')
}
function finishScroll(title){
 if(!scrollRun)return
 const startStandard=scrollRun.startStandard
 cancelAnimationFrame(scrollRun.frame)
 scrollRun=null
 $('new-default').disabled=false
 if(wanted==='scroll')stop()
 music.loop=true
 $('openingScroll').textContent=openingLabel()
 $('openingMusic').disabled=false
 $('openingMonth').disabled=$('openingDay').disabled=$('name').disabled=false
 $('openingSilent').hidden=$('openingSkipBlocked').hidden=true
 if(title&&startStandard)run(startStandard)
 else if(title)void showOpeningArt(0)
}
function paintScroll(run){
 if(scrollRun!==run)return
 const now=performance.now()
 if(!document.hidden&&!pageAway&&(run.silent||!music.paused&&!music.seeking&&music.readyState>=2)){
  if(run.last!==null)run.elapsed+=now-run.last
  run.last=now
  const y=Math.min(936,2*Math.floor(run.elapsed/96))
  if(y!==run.y){
   run.y=y
   $('openingCanvas').getContext('2d').putImageData(scrollPicture,128,96-y,0,y,384,288)
  }else if(y===936&&run.elapsed>=45024){
   const ticks=Math.floor((run.elapsed-45024)/16)
   if(!openingScene||ticks>=(openingScene.guardian?(openingScene.finale?8620+DiscMedia.endingOpeningMedia.openingFinaleStage(0,openingScene.finale.brushes?.length??0).endTick:8620):openingScene.story?6400:openingScene.star?5730:openingScene.royal?4350:openingScene.next?2670:780)){finishScroll(true);return}
   paintOpeningScene(run,ticks)
  }
 }else run.last=null
 run.frame=requestAnimationFrame(()=>paintScroll(run))
}
$('openingSkipBlocked').onclick=()=>{if(typeof unlockSceneAudio==='function')unlockSceneAudio();finishScroll(true)}
$('openingSilent').onclick=()=>{
 const run=scrollRun
 if(!run||$('openingSilent').hidden)return
 run.mutedPlayback=run.silent=true
 run.needsGesture=false;run.last=null
 music.pause()
 $('openingSilent').hidden=$('openingSkipBlocked').hidden=true
 $('openingScroll').textContent='略過並返回標題'
}
$('openingScroll').onclick=()=>{
 if(scrollRun?.needsGesture){
  scrollRun.needsGesture=false
  $('openingSilent').hidden=$('openingSkipBlocked').hidden=true
  $('openingScroll').textContent='略過並返回標題'
  resume();return
 }
 if(scrollRun){finishScroll(true);return}
 if(!scrollPicture||current||(!scenePCM.G02&&!(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G02').url)))return
 ++openingSerial
 stop()
 const birth=Journey.openingProfile(...chosenBirthday())
 const guardian=openingScene?.guardians?.get(birth.planet)??null
 if(openingScene)openingScene.guardian=guardian
 const names=['家長',$('name').value.trim()||'女兒',guardian?.guardian]
 const guardianLines=guardian?.lines.map((line,i)=>i===0?line.replace(/%s/g,()=>names.shift()):line)
 $('openingMonth').disabled=$('openingDay').disabled=$('name').disabled=true
 const run=scrollRun={elapsed:0,last:null,y:0,birth,guardianLines}
 const c=$('openingCanvas')
 c.width=640;c.height=480
 const ctx=c.getContext('2d')
 ctx.fillStyle='black';ctx.fillRect(0,0,640,480)
 ctx.putImageData(scrollPicture,128,96,0,0,384,288)
 $('openingPrev').disabled=$('openingNext').disabled=$('openingMusic').disabled=true
 $('openingScroll').textContent='略過並返回標題'
 $('openingCaption').textContent='原版開場第一段 · O009'
 wanted='scroll';music.src=(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G02').url)||scenePCM.G02;music.loop=true
 resume()
 paintScroll(run)
}
let openingIndex=0,openingSerial=0
async function showOpeningArt(index){
 const disc=outfitDisc,ticket=++openingSerial
 if(!disc?.openingArt||current)return
 try{
  const picture=await disc.openingArt(index)
  if(ticket!==openingSerial||disc!==outfitDisc||current||!picture)return
  openingIndex=index
  const canvas=$('openingCanvas')
  canvas.width=picture.width;canvas.height=picture.height
  canvas.getContext('2d').putImageData(new ImageData(picture.rgba,picture.width,picture.height),0,0)
  $('openingArt').hidden=false
  $('openingCaption').textContent=index?'原版開場素材 '+index+'／10（靜幀預覽）':'黃金合輯原版標題'
  $('openingPrev').disabled=index===0
  $('openingNext').disabled=index===10
  $('openingMusic').hidden=!(scenePCM.G01||(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G01').url))
 }catch{
  if(ticket===openingSerial&&index)$('openingCaption').textContent='這張開場素材無法解碼'
 }
}
$('openingPrev').onclick=()=>void showOpeningArt(openingIndex-1)
$('openingNext').onclick=()=>void showOpeningArt(openingIndex+1)
$('openingMusic').onclick=()=>{
 const url=(typeof resolveSceneBgm==='function'&&resolveSceneBgm('G01').url)||scenePCM.G01
 if(!url)return
 if(wanted==='opening'&&!music.paused){stop();return}
 wanted='opening'
 if(music.getAttribute('src')!==url)music.src=url
 resume()
}
music.addEventListener('playing',()=>{if(wanted==='opening')$('openingMusic').textContent='停止 G01'})
music.addEventListener('pause',()=>{$('openingMusic').textContent='試聽 G01'})

// The original ISO remains a user-owned File; only selected extents become local objects.
let discLoad=0,discURLs=[],outfitDisc=null,outfitToken=0,outfitKey=null
const wardrobePictures=new Map()
$('bodyPreview').onchange=refreshOutfitArt
async function refreshRoomArt(s=current){
 const canvas=$('roomCanvas'),room=$('pm2Room')
 if(!canvas||!room)return
 const disc=outfitDisc
 if(!disc?.roomArt||!s){
  canvas.hidden=true
  room.classList.remove('has-room-art')
  return
 }
 try{
  const pic=await disc.roomArt(s)
  if(!pic||disc!==outfitDisc||current!==s)return
  canvas.width=pic.width;canvas.height=pic.height
  canvas.getContext('2d').putImageData(new ImageData(pic.rgba,pic.width,pic.height),0,0)
  canvas.hidden=false
  canvas.dataset.asset=pic.path||''
  room.classList.add('has-room-art')
 }catch{
  canvas.hidden=true
  room.classList.remove('has-room-art')
 }
}
async function refreshOutfitArt(){
 const id=current?.outfit??43
 const app=current&&Journey.appearance(current)
 const selected=$('bodyPreview').value
 const form=selected==='auto'?(app?.form??'medium'):selected
 const pose=app?.pose??'standing'
 const key=id+':'+(current?.age??10)+':'+form+':'+pose
 const visible=!!current&&['plan','wardrobe','seasonal','father-talk','father-reply'].includes(current?.phase)
 if(visible&&outfitKey===key)return
 const token=++outfitToken
 const frame=$('wardrobeArt')
 outfitKey=visible?key:null
 frame.hidden=true
 $('discPortrait').hidden=!outfitDisc
 if(!visible)return
 try{
  const canvas=$('outfitCanvas')
  let drew=false
  if(outfitDisc){
   if(!wardrobePictures.has(key))wardrobePictures.set(key,pose==='standing'?outfitDisc.portraitArt(id,current.age,form):outfitDisc.specialPortrait(pose,current.age))
   const pic=await wardrobePictures.get(key)
   if(token!==outfitToken)return
   if(pic){
    canvas.width=pic.width;canvas.height=pic.height
    canvas.getContext('2d').putImageData(new ImageData(pic.rgba,pic.width,pic.height),0,0)
    canvas.dataset.outfit=String(id)
    canvas.dataset.body=form
    canvas.dataset.pose=pose
    canvas.hidden=false
    drew=true
   }
  }
  $('outfitCaption').textContent=current.age+' 歲・'+(pose==='sick'?'生病':pose==='delinquent'?'不良':outfits[id])
  $('discPortrait').hidden=true
  frame.hidden=!drew
  if(typeof applyHdPortrait==='function'&&await applyHdPortrait())frame.hidden=false
  else if(!drew)frame.hidden=true
 }catch(e){
  if(token===outfitToken){frame.hidden=true;wardrobePictures.delete(key);outfitKey=null}
 }
}

let festivalEpoch=0,festivalCurrent=null,festivalMotion=null,festivalLive=null,festivalArmed=null
const festivalCache=new Map()
// All text below is an offset into the locally selected Golden executable.
const festivalScript={
 art:{segment:23,names:[0,0x13b1,0x1505,0x163c,0x176a,0x18a2,0x19e4],before:[0x2f2],after:0x347,
  titles:[[0x12ef,0x12fa,0x130b,0x131a,0x1321],
   [0x13bc,0x13d3,0x13e4,0x13f9,0x1408,0x1417,0x1424,0x143b],
   [0x1510,0x151b,0x1526,0x1535,0x1540,0x154b,0x1556,0x1561],
   [0x1645,0x1654,0x1667,0x1678,0x1685,0x168e,0x1699,0x16a2],
   [0x1771,0x1780,0x1793,0x17a4,0x17af,0x17c2,0x17c7,0x17d6],
   [0x18ad,0x18b8,0x18d3,0x18e0,0x18e7,0x18fa,0x1905,0x1912],
   [0x19e9,0x19f8,0x1a09,0x1a1a,0x1a29,0x1a36,0x1a47,0x1a52]],
  lines:[0x364,0x387,0x3ac,0x3d9,0x3ee,0x431,0x47a,0x48d,0x4c8,0x4e9,0x52a,0x53f,0x58a,0x5b1,0x5eb,0x627,0x657,0x689]},
 dance:{segment:26,names:[0,0x19c3,0x1a56,0x1aeb,0x1b7a,0x1bfb,0x1c7c,0x1d23,0x1da6,0x1e25,0x1ea6],
  lines:[0x640,0x679,0x686,0x6ab,0x6b8,0x6e9]},
 cooking:{segment:25,names:[0,0x1050,0x10ae,0x1110,0x1162,0x11cc],after:0x12c,
  lines:[0x137,0x162,0x19d,0x258,0x265,0x296,0x1015,0x1083,0x10df,0x1141,0x1195,0x11fd,
   0x2e3,0x30c,0x33b,0x366,0x395,0x3c2,0x3e1,0x3ee,0x4a2,
   0x1495,0x14a0,0x14ab,0x1220,0x1253,0x1280,0x12b5,0x12e2,0x1315]}
}
function hideFestivalResult(hide){
 $('contestBoard').hidden=$('event').hidden=$('info').hidden=hide
 const back=$('festival-return-plan')
 if(back)back.hidden=hide
}
const martialAwardDialog=$('martialAwardDialogue')
$('martialAwardClose').onclick=()=>martialAwardDialog.close()
function martialAwardDialogueButton(disc,valid){
 if(!disc.martialAwardDialogue)return
 const button=document.createElement('button')
 button.id='openMartialAwardDialogue';button.type='button';button.textContent='觀看原版頒獎對話'
 button.onclick=async()=>{
  const state=current,award=state?.awards.at(-1)
  if(state?.phase!=='post'||!award||!valid())return
  const here=()=>valid()&&current===state
  button.disabled=true
  try{
   const cues=await disc.martialAwardDialogue(award,state.daughter)
   if(!here()||!cues.length)return
   let cursor=0
   const portrait=$('martialAwardPortrait'),speech=$('martialAwardSpeech'),next=$('martialAwardNext')
   const show=()=>{
    const c=cues[cursor]
    portrait.hidden=!c.portrait
    if(c.portrait){
     portrait.dataset.asset=c.face
     portrait.getContext('2d').putImageData(new ImageData(c.portrait.rgba,96,104),0,0)
    }else delete portrait.dataset.asset
    speech.dataset.role=c.role;speech.textContent=c.text
    next.textContent=cursor+1===cues.length?'完成':'繼續'
   }
   next.onclick=()=>{if(++cursor===cues.length)martialAwardDialog.close();else show()}
   show();if(!martialAwardDialog.open)martialAwardDialog.showModal()
  }catch{
   if(here())button.textContent='無法讀取頒獎對話・再試一次'
  }finally{if(valid()&&button.isConnected)button.disabled=false}
 }
 $('event').after(button)
}
async function refreshFestivalArt(){
 const state=current,liveResult=state?.phase==='festival-contest-result'?state.festivalResult:null
 const phase=liveResult?.kind??{choice:'lobby','festival-lobby':'lobby','festival-arena':'arena','battle':'battle',post:'martial-awards','festival-cooking':'cooking',
   'festival-art':'art','festival-dance':'dance','festival-dance-ready':'dance'}[state?.phase]
 const canvas=$('festivalArt'),caption=$('festivalCue'),reveal=$('cookingReveal'),disc=outfitDisc
 const opponent=phase==='battle'?state?.prompt?.opponent:null
 const age=state?.age,weapon=state?.weapon??null
 const original=!!(liveResult?.servingOrder||liveResult?.presentation)
 const assetKey=disc&&phase?(opponent?[phase,opponent,age,weapon].join('-'):phase):null
 const podium=phase==='martial-awards'?state.awards.at(-1):null
 const key=assetKey&&liveResult?assetKey+':'+(original?'full':'judging')+':'+liveResult.year:assetKey&&podium?
  [assetKey,podium.year,podium.place,podium.wins,podium.champion,podium.runnerUp,!!podium.item,state.daughter].join(':'):assetKey
 if(key===festivalCurrent){
  if(festivalLive?.result===liveResult&&festivalLive)hideFestivalResult(true)
  return
 }
 festivalCurrent=key
 $('openMartialAwardDialogue')?.remove()
 if(martialAwardDialog.open)martialAwardDialog.close()
 festivalLive=null;reveal.hidden=true;reveal.onclick=null
 clearTimeout(festivalMotion);festivalMotion=null
 const epoch=++festivalEpoch
 canvas.hidden=caption.hidden=true;caption.textContent=''
 for(const k of ['judgingFrame','danceEntry','dancePose','awardStep','idleFrame'])delete canvas.dataset[k]
 const animate=original&&festivalArmed===liveResult&&!!key
 if(festivalArmed===liveResult)festivalArmed=null
 if(!key)return
 const valid=()=>epoch===festivalEpoch&&disc===outfitDisc
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const ctx=canvas.getContext('2d')
 const put=(pic,scene,data=pic.rgba)=>{
  if(canvas.width!==pic.width)canvas.width=pic.width
  if(canvas.height!==pic.height)canvas.height=pic.height
  ctx.putImageData(new ImageData(data,pic.width,pic.height),0,0)
  canvas.dataset.scene=scene;canvas.dataset.opponent=opponent??'';canvas.hidden=false
 }
 if(phase==='martial-awards'){
  try{
   const award=state.awards.at(-1),pic=await disc.martialAwardArt()
   if(!valid()||!award||!pic)return
   martialAwardDialogueButton(disc,valid)
   const display=(count)=>{
    if(!valid())return
    put(pic,'martial-awards',pic.frames[count])
    canvas.dataset.awardStep=String(count)
    ctx.font='bold 16px "Microsoft JhengHei", sans-serif';ctx.fillStyle='#241c1a';ctx.textAlign='center'
    const name=id=>id===1?state.daughter:Journey.martialNames[id]??String(id??'')
    if(count>=1)ctx.fillText(name(award.champion),216,234,166)
    if(count>=2)ctx.fillText(name(award.runnerUp),424,234,166)   }
   if(reduced.matches)display(2)
   else{display(1);festivalMotion=setTimeout(()=>display(2),640)}
  }catch{}
  return
 }
 const cue=value=>{caption.textContent=value||'';caption.hidden=!value}
 const art=(name,cacheKey=name,...args)=>{
  if(!festivalCache.has(cacheKey))festivalCache.set(cacheKey,disc.festivalArt(name,...args).catch(e=>{festivalCache.delete(cacheKey);throw e}))
  return festivalCache.get(cacheKey)
 }
 if(original&&animate&&!reduced.matches){
  festivalLive={result:liveResult,mode:'contest'};hideFestivalResult(true);reveal.hidden=false
 }
 let finished=false,awardArt=null,word=new Map(),badges=[]
 const format=(pointer,...args)=>(word.get(pointer)??'').replace(/%[sd]/g,()=>String(args.shift()??''))
 const name=id=>id===1?state.daughter:word.get(festivalScript[phase]?.names[id-1])||'參賽者 '+id
 const artTitleOffsets=phase==='art'&&original?festivalScript.art.titles.map((row,i)=>row[i===0?state.artwork.grade:
  Math.min(7,Math.max(0,state.history.filter(a=>a==='continue').length-1))]):[]
 const title=id=>word.get(artTitleOffsets[id-1])||'展出作品'
 const awardImage=count=>{
  if(!awardArt)return
  put(awardArt,phase+'-awards',awardArt.awardFrames[count])
  ctx.fillStyle='#241c1a';ctx.font='16px "Microsoft JhengHei", "PingFang TC", sans-serif'
  ctx.textAlign='center';ctx.textBaseline='top'
  for(let i=0;i<count;i++){
   const row=badges[i],x=awardArt.awardPositions[i]+88
   if(!row)continue
   ctx.fillText(name(row.entry),x,222,142)
   if(phase!=='dance')ctx.fillText(String(row.score)+' 點',x,246,142)
  }
  canvas.dataset.awardStep=String(count)
 }
 function results(){
  if(finished||!valid())return
  finished=true
  clearTimeout(festivalMotion);festivalLive=null
  reveal.hidden=true;hideFestivalResult(false);cue('')
  delete canvas.dataset.judgingFrame;delete canvas.dataset.danceEntry;delete canvas.dataset.dancePose
  awardImage(3)
  refreshSceneAudio()
 }
 const then=(ms,fn)=>{festivalMotion=setTimeout(()=>{
  if(!valid()||finished)return
  if(reduced.matches&&original){results();return}
  if(document.hidden){then(100,fn);return}
  fn()
 },ms)}
 const playText=(rows,next)=>{
  let i=0
  function step(){
   if(i>=rows.length){next();return}
   const {line,board,delay}=rows[i++]
   if(board!=null)awardImage(board)
   cue(line)
   then(delay??Math.max(650,Math.min(1700,line.length*32)),step)
  }
  step()
 }
 const startAwards=()=>{
  if(!original){results();return}
  delete canvas.dataset.judgingFrame;delete canvas.dataset.danceEntry;delete canvas.dataset.dancePose
  if(festivalLive)festivalLive.mode='awards'
  refreshSceneAudio()
  awardImage(0)
  const rows=[],add=(line,board)=>rows.push({line,board})
  if(phase==='dance'){
   const intros=[0x640,0x686,0x6b8],wins=[0x679,0x6ab,0x6e9]
   badges.forEach((row,i)=>{add(format(intros[i]),i);add(format(wins[i],name(row.entry)),i+1)})
  }else if(phase==='art'){
   add(format(0x364),0)
   const [bronze,silver,gold]=badges
   add(format(0x387,name(bronze.entry),title(bronze.entry),bronze.score),1)
   add(format(0x3ac,name(bronze.entry)))
   add(format(bronze.entry===1?0x3ee:0x3d9))
   add(format(0x431,name(silver.entry),title(silver.entry),silver.score),2)
   add(format(silver.entry===1?0x48d:0x47a))
   add(format(0x4c8))
   add(format(0x4e9,name(gold.entry),title(gold.entry),gold.score),3)
   add(format(gold.entry===1?0x53f:0x52a))
   if(liveResult.place){
    add(format(0x58a,state.daughter))
    add(format([0,0x627,0x5eb,0x5b1][liveResult.place],state.daughter))
    if(liveResult.item===35)add(format(0x657))
   }else add(format(0x689,liveResult.scores[0]))
  }else{
   add(format(0x137),0);add(format(0x162))
   const [first,second,third]=badges
   add(format(0x19d,first.score,name(first.entry)),1)
   add(format(0x258));add(format([0x1015,0x1083,0x10df,0x1141,0x1195,0x11fd][first.entry-1]))
   add(format(0x265,name(first.entry)))
   add(format(0x296,name(second.entry),second.score,name(third.entry),third.score),3)
   const result=liveResult
   const win=result.rankings.findIndex(x=>x.entry===1)+1
   if(win===1){add(format(0x395,state.daughter));add(format(result.item===34?0x3c2:0x3e1));add(format(0x3ee))}
   if(win===2){add(format(0x33b,state.daughter));add(format(0x366))}
   if(win===3){add(format(0x2e3,state.daughter));add(format(0x30c))}
   if(!win)add(format(0x4a2,result.scores[0]))
  }
  playText(rows.filter(x=>x.line||x.board!=null),results)
 }
 const interlude=()=>{
  const line=word.get(festivalScript[phase]?.after)
  if(phase==='art'&&festivalLive){
   // 23:09B9 stops the stage music before the closing line.
   festivalLive.mode='interlude';refreshSceneAudio()
  }
  cue(line)
  then(line?1000:160,()=>{
   if(festivalLive)festivalLive.mode='interlude'
   refreshSceneAudio()
   then(160,startAwards)
  })
 }
 if(original)reveal.onclick=results
 try{
  const script=liveResult&&festivalScript[phase]
  const jobs=[art(phase,assetKey,opponent,age,weapon)]
  if(original){
   jobs.push(art(phase+'-awards').catch(()=>null),animate?art(phase+'-intro').catch(()=>null):null,
    phase==='dance'&&animate?disc.dancePerformance(liveResult).catch(()=>null):null)
  }else jobs.push(null,null,null)
  const offsets=script?(original?[...script.lines,...script.names,...artTitleOffsets,...(script.before??[]),script.after].filter(Boolean):
   phase==='cooking'?[0x1495,0x14a0,0x14ab]:[]):[]
  jobs.push(Promise.allSettled(offsets.map(async text=>[text,await disc.fatherTalkLine({segment:script.segment,text})])))
  const [pic,awards,intro,cast,read]=await Promise.all(jobs)
  if(!valid())return
  awardArt=awards
  word=new Map(read.filter(row=>row.status==='fulfilled').map(row=>row.value))
  if(original)badges=phase==='dance'?liveResult.winners.map(entry=>liveResult.scores.find(x=>x.entry===entry)):
   phase==='art'?[...liveResult.rankings].reverse():liveResult.rankings
  if(finished){if(awardArt)awardImage(3);else if(pic)put(pic,phase);return}
  if(!pic){if(original)results();return}
  const stage=()=>{
   put(pic,phase)
   if(cast&&pic.danceFloor){
    let dancer=0,motion=0,count=0
    function enter(){
     if(dancer===cast.ids.length){interlude();return}
     const id=cast.ids[dancer]
     cue(name(id));ctx.putImageData(new ImageData(pic.danceFloor.rgba,432,180),104,94)
     motion=0
     then(60*16,step)
    }
    function step(){
     const id=cast.ids[dancer],frames=cast.performances[id],frame=frames[motion++]
     const rgba=cast.frame(pic.danceFloor,id,[frame])
     ctx.putImageData(new ImageData(rgba,432,180),104,94)
     canvas.dataset.danceEntry=String(id);canvas.dataset.dancePose=String(frame.pose)
     canvas.dataset.judgingFrame=String(++count)
     if(motion<frames.length)then(Math.max(16,frame.ticks*16),step)
     else then(70*16,()=>{dancer++;enter()})
    }
    enter();return
   }
   if(liveResult&&pic.judging){
    const {frames,width,height,left,top}=pic.judging
    let tick=0
    function pass(){
     ctx.putImageData(new ImageData(frames[tick],width,height),left,top)
     const judgeCue=phase==='cooking'?DiscMedia.cookingJudgeCue(tick):null
     const dishIndex=judgeCue===null?-1:[0x1495,0x14a0,0x14ab].indexOf(judgeCue)
     const dish=original&&dishIndex>=0?word.get([0x1220,0x1253,0x1280,0x12b5,0x12e2,0x1315][liveResult.servingOrder[dishIndex]-1]):null
     const judge=word.get(judgeCue)
     cue(judge?(dish?judge+' '+dish:judge):null)
     canvas.dataset.judgingFrame=String(++tick)
     if(tick<frames.length)then(192,pass)
     else if(original)then(192,interlude)
    }
    const introLine=original?word.get(festivalScript[phase]?.before?.[0]):null
    if(introLine)cue(introLine)
    if(!reduced.matches)then(introLine?1000:192,pass)
    else if(original)results()
   }else if(original)interlude()
   else if(pic.idle){
    const {frames,left,top,size}=pic.idle,images=frames.map(rgba=>new ImageData(rgba,size,size))
    let tick=0
    function playIdle(){
     if(!valid())return
     const frame=reduced.matches?0:(tick++>>1)&1
     if(canvas.dataset.idleFrame!==String(frame)){
      ctx.putImageData(images[frame],left,top);canvas.dataset.idleFrame=String(frame)
     }
     if(!reduced.matches)then(80,playIdle)
    }
    playIdle()
   }
  }
  if(original&&(!animate||reduced.matches)){if(!awardArt)put(pic,phase);results();return}
  if(intro){put(intro,phase+'-intro');then(640,stage)}
  else stage()
 }catch{
  if(valid()){festivalCache.delete(assetKey);festivalCurrent=null;if(original)results()}
 }
}

let adventureLab=null
$('wideMapToggle').onclick=()=>{
 const native=$('adventureStage').classList.toggle('map-native')
 $('wideMapToggle').setAttribute('aria-pressed',String(!native))
 $('wideMapToggle').textContent=native?'地圖：原尺寸':'地圖：大畫面'
}
function refreshAdventureAvailability(){
 const allowed=!!outfitDisc?.adventureView
 const ready=allowed&&!current?.restaurantDebt
 const east=ready&&Journey.expeditionAvailable(current,'east')
 $('adventureOpen').hidden=!east||!current.lab
 $('adventurePlan').hidden=!east
 $('adventurePlan').textContent='武者修行：東部森林'
 for(const [id,region] of [['adventureSouth','south'],['adventureNorth','north'],['adventureWest','west']]){
  $(id).hidden=!ready||!Journey.expeditionAvailable(current,region)
  $(id).textContent=(current?.lab?'排入行程：':'武者修行：')+expeditionNames[region]
 }
}
function endAdventureLab(reveal=true){
 stopTapWalk(adventureLab)
 if($('trailItems').open)$('trailItems').close()
 if($('eastDragon').open)$('eastDragon').close()
 if($('sacredTree').open)$('sacredTree').close()
 if($('northGuardian').open)$('northGuardian').close()
 if($('northScene').open)$('northScene').close()
 if($('ruins').open)$('ruins').close()
 if($('westExit').open)$('westExit').close()
 if($('westElder').open)$('westElder').close()
 if($('demonBanquet').open)$('demonBanquet').close()
 $('westSpringReturn').hidden=$('westSpringKeep').hidden=true
 $('westElderNext').hidden=false
 if($('forestDialog').open)$('forestDialog').close()
 if(adventureLab)clearTimeout(adventureLab.timer)
 adventureLab=null;$('adventureLab').hidden=true;document.body.classList.remove('expedition-layout')
 if(northernAudio!==undefined){northernAudio=undefined;refreshSceneAudio()}
 if(reveal&&current)$('game').hidden=false
 refreshSceneAudio()
 if(typeof syncClassicWindow==='function')syncClassicWindow(current)
}
async function paintAdventureLab(session,message=''){
 const {walker,disc}=session
 const canvas=$('adventureCanvas')
 session.busy=true
 try{
  const pic=await disc.adventureView(walker.region,walker.cameraX,walker.cameraY,{...walker,stride:session.steps},session.night,session.map)
  if(adventureLab!==session)return
  canvas.getContext('2d').putImageData(new ImageData(pic.rgba,pic.width,pic.height),0,0)
  const x=walker.cameraX+walker.column,y=walker.cameraY+walker.row
  session.paintedWalker=walker
  canvas.dataset.position=x+','+y;canvas.dataset.light=session.night?'night':'day'
  canvas.dataset.water=String(walker.region==='RPGS'&&Expedition.southWaterFlag(session.map,x,y+2)===-1)
  refreshSceneAudio()
  $('adventureLight').textContent=session.night?'夜間':'白天'
  $('adventureCamp').hidden=!canCampForBanquet(session,x,y+2)
  $('adventureStatus').textContent=message||'角色位置 '+x+'，'+y
 }catch{if(adventureLab===session)$('adventureStatus').textContent='無法顯示原盤地形。'}
 finally{session.busy=false}
}
async function northernPresentation(s,kind,walker,landing){
 const stairs=kind==='stairs',canvas=$('adventureCanvas'),dialog=$('northScene'),next=$('northSceneNext')
 const after=stairs?'武神道別後，通往天界的階梯消失了。':'回望來路，冰橋已消失，不能再往上走。'
 const live=()=>adventureLab===s
 s.walker=stairs?{...walker,...landing}:{...walker,cameraY:walker.cameraY+1}
 await paintAdventureLab(s)
 if(!live())return
 s.busy=true
 const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const ctx=canvas.getContext('2d')
 const place=(img,x,y)=>{
  if(!img)return
  const tile=document.createElement('canvas');tile.width=img.width;tile.height=img.height
  tile.getContext('2d').putImageData(new ImageData(img.rgba,img.width,img.height),0,0)
  ctx.drawImage(tile,x-64,y-48)
 }
 const finish=async()=>{
  if(!live())return
  s.departure=Journey.act(s.departure,stairs?'north-stairs':'north-bridge-close')
  s.map=Expedition.northTerrain(s.map,s.departure)
  await paintAdventureLab(s,after)
  if(stairs&&live()){northernAudio='G14';refreshSceneAudio()}
 }
 try{
  const art=await s.disc.northernSequence(kind)
  if(!live())return
  dialog.dataset.kind=kind
  const show=async i=>{
   const portrait=$('northSceneFace'),slot=art.scene.captions[i].slot
   const pic=slot===1?null:slot===2?art.other:art.daughter
   portrait.hidden=!pic
   if(pic){
    portrait.width=pic.width;portrait.height=pic.height
    portrait.getContext('2d').putImageData(new ImageData(pic.rgba,pic.width,pic.height),0,0)
    portrait.dataset.asset=(slot===2?art.scene.openingPortrait:art.scene.daughter??art.scene.portrait).asset
   }
   dialog.dataset.cue=String(i)
   $('northSceneLine').textContent=art.lines[i]
   if(!dialog.open)dialog.showModal()
   return new Promise(resolve=>{
    // Closing the previous speech group queues a close event. The final line
    // can open before it runs (notably with reduced motion). Do not let that
    // old event advance a newly opened line.
    const closed=()=>{if(!dialog.open)finishLine()}
    const finishLine=()=>{
     dialog.removeEventListener('close',closed)
     next.onclick=null;dialog.oncancel=null
     resolve()
    }
    next.onclick=finishLine
    dialog.addEventListener('close',closed)
    dialog.oncancel=e=>{e.preventDefault();finishLine()}
   })
  }
  const sweep=async()=>{
   const p=art.scene.paint
   canvas.dataset.northSweep=kind
   ctx.fillStyle='#000'
   if(reduce())ctx.fillRect(p.x0-64,p.firstY-48,p.x1-p.x0,p.frames*2)
   else for(let i=0;i<p.frames&&live();i++){
    await delay(p.ticks*16)
    if(live())ctx.fillRect(p.x0-64,p.firstY-48+i*2,p.x1-p.x0,2)
   }
   delete canvas.dataset.northSweep
  }
  if(stairs){
   if(!reduce())await delay(30*16)
   if(!live())return
   place(art.spirit,art.scene.spirit.x,art.scene.spirit.y)
   if(!reduce())await delay(30*16)
   for(let i=0;i<4&&live();i++){
    if(i===1)place(art.restore,art.scene.restore.x,art.scene.restore.y)
    await show(i)
   }
   if(dialog.open)dialog.close()
  }
  await sweep()
  if(!live())return
  // The original writes the new CHIP/ATTR table before the last line.
  s.map=Expedition.northTerrain(s.map,{...s.departure,...(stairs?{northStairsSeen:true}:{northBridgeGone:true})})
  await paintAdventureLab(s)
  if(!live())return
  s.busy=true
  if(stairs){northernAudio=null;refreshSceneAudio()}
  await show(stairs?4:0)
  if(dialog.open)dialog.close()
 }catch{if(dialog.open)dialog.close()}
 finally{if(live())await finish()}
}
function showForestEncounter(s,id){
 const phase=s.night?2:1
 // Use a fixed placeholder only to retrieve the introduction, not to roll a
 // response. The original one-of-three draw occurs after choosing an action.
 const talk=s.readEncounter(id,phase,0,1)
 $('forestHide').hidden=true
 $('forestPerson').textContent=talk.name
 $('forestIntro').textContent=talk.intro
 for(const [i,key] of ['forestGreet','forestIgnore','forestAttack'].entries())$(key).textContent=talk.buttons[i]
 $('forestActions').hidden=false
 $('forestAnswer').hidden=true
 s.encounter={id,phase}
 refreshSceneAudio()
 $('forestCombat').hidden=true
 const trip=s.departure
 const available=!!trip&&Journey.forestGearAllowed(trip)
 $('forestAttack').disabled=!available
 $('forestAttackHint').textContent=available?'戰鬥試作：目前只支援一般遭遇與已核對的裝備。':'須排定出發。若已出發，請改用已核對的裝備或先卸下裝備。'
 $('forestDialog').showModal()
}
function answerForest(key){
 const s=adventureLab,e=s?.encounter
 if(!e||$('forestActions').hidden)return
 if(e.secondary)return answerRegionalSpecial(key==='talk'?1:2)
 const action=key==='talk'?0:1
 const roll=action===1&&e.id===2?1:s.probe.draw(3)
 const r=s.readEncounter(e.id,e.phase,action,roll)
 $('forestActions').hidden=true
 $('forestReply').textContent=r.response+'\n'+r.reply
 $('forestAnswer').hidden=false
 $('forestBack').focus()
}
$('forestGreet').onclick=()=>answerForest('talk')
$('forestIgnore').onclick=()=>answerForest('pass')
function paintForestCombat(s){
 refreshSceneAudio()
 const {battle,lastBattle,vitals}=s.departure.expedition
 const hero=battle?.hero??vitals
 $('forestActions').hidden=true
 $('forestAnswer').hidden=true
 $('forestCombat').hidden=false
 $('forestMeters').textContent='生命 '+hero.hp+'・魔力 '+hero.mp+'・意志 '+hero.resolve+
  (battle?'｜對手生命 '+battle.foe.hp+'・意志 '+battle.foe.resolve:'')
 $('forestHit').hidden=$('forestSpell').hidden=!battle
 $('forestSpell').disabled=hero.mp<10
 const pills=s.departure.bag?.filter(id=>id===16).length??0
 $('forestPill').hidden=!battle||battle.guardian||battle.dragon&&!battle.eastDragon||pills===0
 const bombs=s.departure.bag?.filter(id=>id===17).length??0
 $('forestBomb').hidden=!(battle&&(battle.eastDragon||battle.secondary||(!battle.guardian&&!battle.dragon)))||bombs===0
 $('forestBomb').textContent='使用 '+Expedition.trailFindItems[17].name+'（'+bombs+'）'
 $('forestPill').textContent='使用 '+Expedition.trailFindItems[16].name+'（'+pills+'）'
 $('forestContinue').hidden=!lastBattle
 if(lastBattle){
  const north=s.encounter?.guardian
  const description=north?{1:'擊倒武神，罪孽增加 3',2:'戰倒，必須返家',3:'撤退至北部第二區',4:'武神撤退'}[lastBattle.status]:{1:'獲勝',2:'戰倒，必須返家',3:'失去鬥志，退出戰鬥',4:'對方撤退或戰鬥時間結束'}[lastBattle.status]
  $('forestCombatLog').textContent=description+(lastBattle.delta?'・獲得 '+lastBattle.delta+'G':'')+
   (lastBattle.item?'・取得道具 #'+lastBattle.item:'')
  $('forestContinue').textContent=lastBattle.status===2?'返家並結束本期':'繼續探索'
  $('forestContinue').focus()
 }else{
  $('forestCombatLog').textContent=battle.log.length?battle.log.map(r=>
   r.item===16?'快癒丸：回復 '+r.gained+' 生命':r.item===17?'炸彈：傷害 '+r.damage:(r.side==='opponent'?'我方':'對手')+'：'+(r.hit?'傷害 '+r.damage+(r.critical?'（會心）':''):'未命中')).join('；'):'選擇行動。'
  if(document.activeElement===$('forestAttack')||document.activeElement===$('forestSpell')&&$('forestSpell').disabled)$('forestHit').focus()
 }
}
function forestCombatAction(action){
 const s=adventureLab
 if(!s?.encounter||!s.departure)return
 try{
  const last=s.departure.expedition?.lastBattle
  const next=Journey.act(s.departure,action)
  if(action==='forest-battle-continue'&&s.encounter.guardian&&last.status===3){
   void retreatNorth(next)
   return
  }
  s.departure=next
  if(action==='forest-battle-continue'){
   if(next.phase==='expedition'){
    if(s.encounter.dragon){
     const at=s.encounter.at,pass=last.status===1||last.status===4
     s.walker={...at,column:(pass?93:97)-at.cameraX,facing:pass?2:3}
     void paintAdventureLab(s,pass?'已通過遺跡入口。':'退出遺跡。')
    }
    if(s.encounter.eastDragon&&s.encounter.stage===3){
     s.walker={...s.walker,row:s.walker.row+2}
     void paintAdventureLab(s,'繼續探索。')
    }
    if(s.encounter.guardian&&next.guardianCleared){
     const at=s.encounter.at
     s.walker={...at,cameraY:at.cameraY-10,row:at.row+11}
     void paintAdventureLab(s,'已通過武神。')
    }
    $('forestDialog').close()
   }
   else run(()=>next)
  }else paintForestCombat(s)
 }catch(e){
  $(s.departure.expedition?.battle||s.departure.expedition?.lastBattle?'forestCombatLog':'forestAttackHint').textContent=e.message
 }
}
 $('forestAttack').onclick=()=>{
  const s=adventureLab
  if(s?.encounter&&!$('forestActions').hidden&&!$('forestAttack').disabled){
   if(s.encounter.secondary)answerRegionalSpecial(0)
   else forestCombatAction(s.departure.expedition.region+'-attack:'+s.day+':'+s.encounter.id)
  }
 }
 $('forestHit').onclick=()=>forestCombatAction('forest-hit')
 $('forestSpell').onclick=()=>forestCombatAction('forest-spell')
 $('forestPill').onclick=()=>forestCombatAction('forest-pill')
 $('forestBomb').onclick=()=>forestCombatAction('forest-bomb')
 $('forestContinue').onclick=()=>forestCombatAction('forest-battle-continue')
 $('forestDialog').oncancel=e=>{
  const trip=adventureLab?.departure?.expedition
  if(trip?.battle||trip?.lastBattle||trip?.secondary)e.preventDefault()
 }
 $('forestBack').onclick=()=>$('forestDialog').close()
$('forestDialog').onclose=()=>{
 const s=adventureLab
 if(!s?.encounter)return
 s.encounter=null
 s.lastTick=Math.floor(performance.now()/16)
 refreshSceneAudio()
}
$('forestTalk').onchange=$('forestObserve').onchange=()=>{
 const s=adventureLab
 if(!s)return
 if(!s.east){
  const southern=s.walker.area===3
  const on=$('forestTalk').checked
  if(!southern){
   if(on&&!s.probe){
    s.probe={draw:Expedition.previewDraw(s.origin.seed),steps:0}
    s.clock.encounter=Expedition.expeditionEncounterTicks(s.probe.draw(1080))
   }else if(!on){s.probe=null;s.clock.encounter=0x7fffffff}
   return
  }
  const newTimer=on&&!s.southRoll
  if(newTimer)s.southRoll=Expedition.previewDraw(s.origin.seed)
  s.probe=on?{draw:s.southRoll,steps:s.probe?.steps??0}:null
  if(newTimer)s.clock.encounter=Expedition.expeditionEncounterTicks(s.southRoll(1080))
  if(!on&&!(southern&&s.departure?.eastDragonWon&&!s.departure?.southDragonWon)){
   s.southRoll=null
   s.clock.encounter=0x7fffffff
  }
  return
 }
 const enabled=$('forestObserve').checked||$('forestTalk').checked
 $('forestSignal').hidden=!$('forestObserve').checked
 if(enabled&&s.probe)return
 $('forestSignal').textContent='等待判定。觀測進度不寫入存檔。'
 s.probe=enabled?{draw:Expedition.previewDraw(s.origin.seed),steps:0}:null
 s.clock.encounter=enabled?Expedition.expeditionEncounterTicks(s.probe.draw(1080)):0x7fffffff
}
function observeForest(s){
 const p=s.probe
 if(!p||s.clock.light<0||(s.clock.encounter>=0&&p.steps<80))return
 const w=s.walker,x=w.cameraX+w.column,y=w.cameraY+w.row+2
 const areaFlag=$('southSpecial').checked?Expedition.eastWaterFlag(s.map,x,y):0
 const signal=Expedition.forestSignal(s.clock.light,s.clock.encounter,p.steps,s.origin.sense,p.draw)
 const {kind:priority,id:entry}=Expedition.regionalEncounterPriority('east',{signal:signal.code,x,y,areaFlag,phase:s.night?2:1},p.draw,
  {ordinary:(c,draw)=>Expedition.forestOpponent(c.x,c.y,c.areaFlag,draw)})
 const r={...signal,branch:priority==='secondary'?'event:'+entry:priority==='enemy'?'enemy:'+entry:priority==='clock'?'light':priority,
  ...(priority==='pickup'?Expedition.forestPickupResult(p.draw):{})}
 p.steps=r.steps
 if(r.timer)s.clock.encounter=r.delay
 const label={light:'檢查光照',terrain:'座標入口 '+Expedition.forestTerrain(x,y),menu:'選單',
  pickup:r.item?'物品 #'+r.item:'拾金 '+r.gold+'G',none:'未拾得'}
 const [kind,id]=r.branch.split(':')
 const interactive=$('forestTalk').checked
 if(kind==='enemy'&&s.readEncounter&&interactive)showForestEncounter(s,Number(id))
 if(kind==='pickup'&&s.departure&&interactive)awardExpeditionFind(s,'east',r)
 if(kind==='event'&&Expedition.supportsSecondary('east',Number(id))&&interactive&&$('southSpecial').checked&&s.readSpecial&&s.departure&&Journey.forestGearAllowed(s.departure)){
  try{showRegionalSpecial(s,Number(id))}catch(e){$('adventureStatus').textContent=e.message}
 }
 const route=id?Expedition.forestRoute(kind,Number(id)):null
 const suffix=route?' · 分派碼 0x'+route[0].toString(16).toUpperCase():''
 $('forestSignal').textContent=(r.timer?'計時回傳 '+r.code:'方向計數 80')+' · '+
  (label[r.branch]??r.branch.replace('enemy:','對手 #').replace('event:','地區事件 #'))+suffix
}
function awardExpeditionFind(s,region,r){
  const before=s.departure
  const reward=r.item?'i'+r.item:'g'+r.gold
  try{
   s.departure=Journey.act(before,region+'-find:'+s.day+':'+reward)
   const item=Expedition.trailFindItems[r.item]?.name
   $('adventureStatus').textContent=r.item?
    ((before.bag?.length??0)<50?'撿到'+item+'，返家後保存。':'行囊已滿，沒有撿起'+item+'。'):
    '拾金 · +'+(s.departure.gold-before.gold)+'G，返家後保存。'
  }catch(e){$('adventureStatus').textContent=e.message}
 }
const trailsNames={...Object.fromEntries(Object.entries(Expedition.trailFindItems).map(([id,v])=>[id,v.name])),...Object.fromEntries(Object.entries(Journey.homeItems).map(([id,v])=>[id,v.name]))}
function paintTrailItems(s){
 const set=[...new Set(s.departure.bag??[])]
 const buttons=set.flatMap(id=>{
  if(id!==16&&!Object.hasOwn(Journey.homeItems,id))return []
  const b=document.createElement('button')
  b.type='button';b.dataset.trailItem=String(id)
  b.textContent='使用 '+trailsNames[id]+'（'+s.departure.bag.filter(x=>x===id).length+'）'
  return [b]
 })
 $('trailItemChoices').replaceChildren(...buttons)
 if(!buttons.length&&!$('trailItemStatus').textContent)$('trailItemStatus').textContent='沒有能在此使用的道具。'
}
$('adventureBag').onclick=()=>{
 const s=adventureLab
 if(!s?.departure||s.encounter||s.busy)return
 $('trailItemStatus').textContent=''
 s.bagOpen=true;paintTrailItems(s);$('trailItems').showModal()
}
$('trailItemChoices').onclick=e=>{
 const s=adventureLab,id=e.target.closest('button')?.dataset.trailItem
 if(!s?.bagOpen||!id)return
 try{
  s.departure=Journey.act(s.departure,'forest-use:'+s.day+':'+id)
  const result=s.departure.expedition.lastItem
  $('trailItemStatus').textContent='已使用 '+trailsNames[id]+(result.gained!==undefined?'，恢復 '+result.gained+' 點生命。':'，道具已消耗。')
  paintTrailItems(s)
 }catch(error){$('trailItemStatus').textContent=error.message}
}
$('trailItemBack').onclick=()=>$('trailItems').close()
$('trailItems').onclose=()=>{if(adventureLab){adventureLab.bagOpen=false;adventureLab.lastTick=Math.floor(performance.now()/16)}}
function observeRegionalPickup(s,region){
 if(!s.probe||s.probe.steps<80||s.encounter)return
 const r=Expedition.forestSignal(s.clock.light,s.clock.encounter,s.probe.steps,s.departure.sense,s.probe.draw)
 s.probe.steps=r.steps
 if(r.code===4)awardExpeditionFind(s,region,Expedition.southPickup(s.probe.draw))
}
function showRegionalSpecial(s,event){
 const read=s.readSpecial
 const candidate=Journey.act(s.departure,s.departure.expedition.region+'-special-open:'+s.day+(event===1?'':':'+event))
 const name=read(candidate.expedition.secondary.opening.name),intro=read(0x11,name),choices=read(0x37).split(',')
 s.departure=candidate;s.encounter={secondary:true,name}
 refreshSceneAudio()
 $('forestPerson').textContent=name;$('forestIntro').textContent=intro
 for(const [i,key] of ['forestAttack','forestGreet','forestIgnore','forestHide'].entries()){
  $(key).textContent=choices[i];$(key).hidden=false
 }
 $('forestAttack').disabled=false;$('forestAttackHint').textContent=''
 $('forestActions').hidden=false;$('forestAnswer').hidden=true;$('forestCombat').hidden=true
 $('forestDialog').showModal()
}
function answerRegionalSpecial(choice){
 const s=adventureLab,e=s?.encounter
 if(!e?.secondary||$('forestActions').hidden)return
 const before=s.departure
 try{
  const cues=[],next=Journey.act(before,before.expedition.region+'-special-choice:'+choice,cues)
  const read=s.readSpecial,name=e.name,hero=before.daughter
  let lines=[]
  if(choice===0)lines=[read(0x76,hero,name)]
  else if(choice===1){
   lines.push(read(0x96,hero,name))
   if(next.phase==='expedition-combat')lines.push(read(0xc2,name),read(0xdd))
   else{
    const hint=cues[0]?.hint
    if(hint===0xad||hint===0xb4)lines.push(read(hint,read(before.expedition.secondary.opening.pointers[hint===0xad?4:5])))
   }
  }else if(choice===2)lines=[read(0xe8,hero),...(next.phase==='expedition-combat'?[read(0x13f),read(0x158)]:[read(0x107)])]
  else lines=[read(0x163,hero),...(next.phase==='expedition-secondary'?[read(0x1af,hero,name),read(0x1be)]:[read(0x17a,name,hero)])]
  s.departure=next
  $('forestIntro').textContent=lines.join(' ')
  if(next.phase==='expedition-secondary'){
   $('forestHide').hidden=true
   for(const [i,key] of ['forestAttack','forestGreet','forestIgnore'].entries())$(key).textContent=read(0x1d7).split(',')[i]
  }else if(next.phase==='expedition-combat')paintForestCombat(s)
  else{
   $('forestActions').hidden=true;$('forestAnswer').hidden=false
   $('forestReply').textContent='';$('forestBack').focus()
  }
 }catch(e){$('forestAttackHint').textContent=e.message}
}
$('forestHide').onclick=()=>answerRegionalSpecial(3)
function observeSouthRegular(s,code){
 if(!s.probe||s.encounter)return
 if(!s.readEncounter)return
 const {cameraX,cameraY,column,row}=s.walker
 const x=cameraX+column,y=cameraY+row+2,w=s.map.width
 const areaFlag=Expedition.southWaterFlag(s.map,x,y)
 // Dry-land terrain plus the original paired CHIP water classification.
 const badFoot=x<0||x+1>=w||y<0||y>=s.map.height||
  !areaFlag&&![s.map.attributes[y*w+x],s.map.attributes[y*w+x+1]].every(a=>a===1)
 observeRegionalEncounter(s,'south',{x,y,areaFlag,signal:code,secondaryBlocked:badFoot})
}
// Clock and fixed map transitions retain the region-specific RNG stream.
function observeRegionalEncounter(s,region,ctx){
 const allowSpecial=$('southSpecial').checked&&s.readSpecial&&s.departure&&Journey.forestGearAllowed(s.departure)
 const lookup={
  south:(c,draw)=>Expedition.southOpponent(c.x,c.y,c.areaFlag,draw),
  west:(c,draw)=>Expedition.westOpponent(c.x,c.y,draw),
  north:(c,draw)=>Expedition.northOpponent(c.area,c.x,c.y,draw)
 }
 const selected=Expedition.regionalEncounterPriority(region,{...ctx,phase:s.night?2:1,
  secondaryBlocked:ctx.secondaryBlocked||!allowSpecial},s.probe.draw,{ordinary:lookup[region]})
 if(selected.kind==='enemy'&&s.readEncounter)showForestEncounter(s,selected.id)
 if(selected.kind==='secondary'&&Expedition.supportsSecondary(region,selected.id)){
  try{showRegionalSpecial(s,selected.id)}catch(e){$('adventureStatus').textContent=e.message}
 }
}
function canCampForBanquet(s,x,y){
 return !!(s.west&&s.departure?.marriageRoutes&&s.day<s.departure.expedition.period.hi&&
  Journey.demonBanquetGate(x,y,s.departure.expedition.demonBanquetSeen))
}
$('adventureCamp').onclick=()=>{
 const s=adventureLab
 if(!s||s.busy||s.encounter||s.bagOpen)return
 const {cameraX,cameraY,column,row}=s.walker,x=cameraX+column,y=cameraY+row+2
 if(!canCampForBanquet(s,x,y))return
 s.day++
 s.night=false;s.phaseDragonChecked=false;s.clock.light=s.budget.day
 $('adventureDate').textContent=s.departure.expedition.period.month+' 月 '+s.day+' 日'
 void showDemonBanquet(s,x,y)
}
async function showDemonBanquet(session,x,y){
 const departure=session.departure,dialog=$('demonBanquet')
 session.encounter={banquet:true};session.busy=true
 $('demonMessage').textContent='西部夜間酒宴'
 $('demonActions').replaceChildren()
 try{
  const offsets=departure.faith>=20?[0x954,0xa78]:[0x954,0xa21]
  const lines=await Promise.all(offsets.map(text=>session.disc.fatherTalkLine({segment:78,text})))
  if(adventureLab!==session)return
  $('demonMessage').textContent=lines.join('\n')
 }catch{/* Leave the choices usable on partial discs. */}
 if(adventureLab!==session)return
 const choices=departure.faith<20?[['leave','繼續']]:
  [['0','體力'],['1','腕力'],['2','智力'],['3','氣質'],['4','魅力'],['leave','拒絕交換']]
 for(const [value,label] of choices){
  const button=document.createElement('button')
  button.id='banquet-'+value;button.textContent=label
  button.onclick=()=>{
   try{
    session.departure=Journey.act(session.departure,'west-banquet:'+session.day+':'+x+':'+y+':'+value)
    const boon=session.departure.lastDemonBoon
    dialog.close();session.encounter=null
    void paintAdventureLab(session,departure.faith<20?'酒宴結束，罪孽 +80。':value==='leave'?'拒絕了魔王的交換。':
     label+' +'+boon.bonus+'、信仰 −'+boon.cost+'、罪孽 +25。')
   }catch(e){$('demonMessage').textContent=e.message}
  }
  $('demonActions').append(button)
 }
 session.busy=false
 if(!dialog.open)dialog.showModal()
}
$('demonBanquet').oncancel=e=>e.preventDefault()
function runAdventureLight(session){
 if(adventureLab!==session)return
 const now=Math.floor(performance.now()/16)
 const elapsed=now-session.lastTick
 session.lastTick=now
 if(!document.hidden&&!session.busy&&!session.encounter&&!session.bagOpen&&elapsed>0){
  // The optional observer owns a separate draw stream. A planned route settles
  // only once the character returns.
  session.clock=Expedition.debitExpeditionTicks(session.clock,elapsed)
  if(session.east)observeForest(session)
  const signal=Expedition.expeditionClockSignal(session.clock)
  if(session.southRoll){
   if(signal==='light-ended'&&!session.phaseDragonChecked){
    session.phaseDragonChecked=true
    if(tryRegionalDragon(session,session.walker,2)){
     session.timer=setTimeout(()=>runAdventureLight(session),32);return
    }
   }else if(signal==='encounter-timer'){
    const code=session.southRoll(1080)
    session.clock.encounter=Expedition.expeditionEncounterTicks(code)
    // 48:0376 tests pickup before the fixed-event prepass. When the
    // dragon chain owns the timer, this pickup still applies with the
    // optional encounter observer turned off.
    if(code===4&&session.departure)awardExpeditionFind(session,'south',Expedition.southPickup(session.southRoll))
    else{
     if(tryRegionalDragon(session,session.walker,code,()=>observeSouthRegular(session,code))){
      session.timer=setTimeout(()=>runAdventureLight(session),32);return
     }
     observeSouthRegular(session,code)
    }
   }else if(!signal)observeRegionalPickup(session,'south')
  }
  if((session.west||session.walker.area>=4)&&session.probe&&signal==='encounter-timer'){
   const code=session.probe.draw(1080)
   session.clock.encounter=Expedition.expeditionEncounterTicks(code)
   const {area,cameraX,cameraY,column,row}=session.walker
   const region=session.west?'west':'north'
   if(code===4&&session.departure)awardExpeditionFind(session,region,Expedition.southPickup(session.probe.draw))
   else observeRegionalEncounter(session,region,{area,x:cameraX+column,y:cameraY+row+2,signal:code})
  }else if((session.west||session.walker.area>=4)&&!signal)observeRegionalPickup(session,session.west?'west':'north')
  if(signal==='light-ended'){
   if(session.departure){
    const date=session.departure.expedition.period
    const boundary=Expedition.expeditionForestPhase(session.day,date.hi,session.night?2:1,0)
    if(boundary.action==='return'){
     const region=expeditionNames[session.departure.expedition.region]
     const saved=run(()=>Journey.act(session.departure,'expedition-return:'+boundary.day))
     if(saved)$('notice').textContent='修行期滿：已於 '+date.month+' 月 '+boundary.day+' 日從'+region+'返家。 '+$('notice').textContent
     return
    }
    session.day=boundary.day
    $('adventureDate').textContent=date.month+' 月 '+session.day+' 日'
   }
   session.night=!session.night
   session.phaseDragonChecked=false
   session.clock.light=session.budget[session.night?'night':'day']
   void paintAdventureLab(session)
  }
 }
 session.timer=setTimeout(()=>runAdventureLight(session),32)
}
document.addEventListener('visibilitychange',()=>{
 if(adventureLab)adventureLab.lastTick=Math.floor(performance.now()/16)
})
async function openAdventureLab(planned,area='east',queued=false){
 const [region,title]={east:['RPGE','東部森林'],west:['RPGW','西部沙漠'],south:['RPGS','南部'],north:['RPGN1','北部'] }[area]
 const west=area==='west',east=area==='east'
 const disc=outfitDisc
 if(!disc?.adventureView){if(queued)$('error').textContent='請先載入自備的黃金合輯 ISO，再出發。';return}
 if(adventureLab||(!queued&&!Journey.expeditionAvailable(current,area))||queued&&current.phase!=='expedition-queued'||!planned&&!current.lab)return
 const origin=current
 let departure
 if(planned){
  try{departure=Journey.act(current,queued?'scheduled-expedition':'expedition-'+area)}
  catch(e){$('error').textContent=e.message;return}
 }
 const budget=Expedition.expeditionLightTicks((departure??current).date.month)
 const session={west,east,walker:Expedition.beginExpedition(region),disc,steps:0,busy:true,budget,night:false,origin,departure,day:departure?.date.day,
  clock:{light:budget.day,encounter:0x7fffffff}}
 if(area==='south'&&departure?.eastDragonWon&&!departure.southDragonWon){
  session.southRoll=Expedition.previewDraw(origin.seed)
  session.clock.encounter=Expedition.expeditionEncounterTicks(session.southRoll(1080))
 }
 adventureLab=session
 refreshSceneAudio()
 stopTapWalk(session)
 $('adventureTitle').textContent=title+'・武者修行'
 $('adventureCanvas').setAttribute('aria-label',title+'地圖')
 $('forestTalk').closest('p').hidden=!qaMode
 $('forestObserve').closest('label').hidden=!qaMode||!east
 $('southSpecialOption').hidden=!qaMode;$('southSpecial').checked=false;$('southSpecial').disabled=true
 $('southSpecialLabel').textContent=title+'特殊遭遇'
 $('forestTalk').checked=false;$('forestTalk').disabled=true
 $('forestObserve').checked=false;$('forestSignal').hidden=true
 const canvas=$('adventureCanvas')
 delete canvas.dataset.position;delete canvas.dataset.light;$('adventureLight').textContent=''
 canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height)
 $('game').hidden=true;$('adventureLab').hidden=false;document.body.classList.add('expedition-layout')
 if(typeof syncClassicWindow==='function')syncClassicWindow(current)
 $('adventureStatus').textContent='讀取原版'+title
 $('adventureBag').hidden=!departure
 $('adventureDate').hidden=!departure
 $('adventureDate').textContent=departure?departure.date.month+' 月 '+session.day+' 日':''
 $('adventureClose').hidden=!!departure&&!current.lab
 $('adventureClose').textContent=departure?'返家並結束本期':'返回育成'
 try{
  session.map=await disc.adventureMap(region)
  if(west&&departure?.westSpringDry)session.map=Expedition.dryWestSpringMap(session.map)
  if(adventureLab===session){
   let warning=''
   if(west)warning='可探索、開箱，並選擇付費或挑戰遺跡守門龍。'
   try{session.readEncounter=await disc.forestReader()}
   catch{warning='此光碟無法載入遭遇文字，仍可探索。'}
   try{session.readSpecial=await disc.southSpecialReader()}catch{}
   if(adventureLab!==session)return
   $('southSpecial').disabled=!session.readSpecial
   $('forestTalk').disabled=!session.readEncounter
   if(!qaMode&&departure){
    $('southSpecial').checked=!!session.readSpecial&&!!departure.regionalExpeditionRules
    $('forestTalk').checked=!!session.readEncounter
    if(session.readEncounter)$('forestTalk').onchange()
   }
   await paintAdventureLab(session,warning)
   session.lastTick=Math.floor(performance.now()/16)
   runAdventureLight(session)
  }
 }catch{
  if(adventureLab===session){$('adventureStatus').textContent='無法讀取原版'+title+'。';session.busy=false}
 }
}
function tryRegionalDragon(s,w,signal,afterMiss){
 const trip=s.departure
 if(!trip)return false
 const {area,cameraX,cameraY,column,row}=w,x=cameraX+column,y=cameraY+row+2
 const areaFlag=area===3?Expedition.southWaterFlag(s.map,x,y):0
 const gate={area,x,y,signal,areaFlag,first:Number(!!trip.eastDragonWon),second:Number(!!trip.southDragonWon),third:Number(!!trip.northDragonWon)}
 if(!Expedition.regionalDragonOpportunity(gate,()=>2))return false
 s.walker=w
 void openDragonGate(s,':'+x+':'+y+':'+signal,area===3?2:3,afterMiss)
 return true
}
async function openDragonGate(s,suffix,stage,afterMiss){
 s.busy=true
 try{
  s.dragonReader??=await s.disc.eastDragonReader()
  if(adventureLab!==s)return
  const d=s.dragonReader(stage)
  s.departure=Journey.act(s.departure,'east-dragon-gate:'+s.day+suffix)
  if(!s.departure.expedition.eastDragonPending){
   afterMiss?.()
   return paintAdventureLab(s,'已通過。')
  }
  s.dragonText=d
  $('eastDragonTitle').textContent=d.name
  $('eastDragonLines').textContent=d.intro.join('\n')
  $('eastDragonSpare').textContent=d.choice[0]
  $('eastDragonFight').textContent=d.choice[1]
  $('eastDragonFight').disabled=!Journey.forestGearAllowed(s.departure)
  $('eastDragonSpare').hidden=$('eastDragonFight').hidden=false
  $('eastDragonBack').hidden=true
  $('eastDragonError').textContent=''
  s.encounter={eastDragon:true,stage}
  $('eastDragon').showModal()
  return paintAdventureLab(s,'途中遭遇。')
 }catch{
  if(adventureLab===s)return paintAdventureLab(s,'途中遭遇未能載入，仍可繼續探索。')
 }
}
function chooseEastDragon(spare){
 const s=adventureLab
 if(!s?.encounter?.eastDragon||!s.departure.expedition.eastDragonPending)return
 try{
  const before=s.departure.gold
  s.departure=Journey.act(s.departure,'east-dragon-'+(spare?'spare':'fight')+':'+s.day)
  if(spare){
   $('eastDragonLines').textContent=s.dragonText.spare.join('\n')+'\n獲得 '+(s.departure.gold-before)+'G。'
   $('eastDragonSpare').hidden=$('eastDragonFight').hidden=true
   $('eastDragonBack').hidden=false
   $('eastDragonBack').focus()
  }else{
   $('eastDragon').close()
   $('forestPerson').textContent=s.dragonText.name
   $('forestIntro').textContent=['','東部森林・龍族遭遇','南部水鄉・血薔薇通緝事件','北部第一區・旋風通緝事件'][s.encounter.stage]
   $('forestDialog').showModal()
   paintForestCombat(s)
   $('forestHit').focus()
  }
 }catch(error){$('eastDragonError').textContent=error.message}
}
$('eastDragonSpare').onclick=()=>chooseEastDragon(true)
$('eastDragonFight').onclick=()=>chooseEastDragon(false)
$('eastDragonBack').onclick=()=>{
 const s=adventureLab
 if(!s?.encounter?.eastDragon||s.departure.expedition.eastDragonPending)return
 $('eastDragon').close()
 if(s.encounter.stage===3)s.walker={...s.walker,row:s.walker.row+2}
 s.encounter=null
 s.lastTick=Math.floor(performance.now()/16)
 void paintAdventureLab(s,'繼續探索。')
}
$('eastDragon').oncancel=e=>{e.preventDefault();if(!$('eastDragonBack').hidden)$('eastDragonBack').click()}
function dismissSacredTree(){
 const s=adventureLab
 if(!s?.encounter?.sacredTree)return
 if(s.encounter.choosing)return settleSacredTree(false)
 s.encounter=null
 if($('sacredTree').open)$('sacredTree').close()
 s.lastTick=Math.floor(performance.now()/16)
 void paintAdventureLab(s,'離開精靈神木，繼續探索。')
}
function paintSacredTreeText(s,lines,choosing){
 const [scene,...rest]=lines
 $('sacredTreeScene').textContent=scene??''
 $('sacredTreeLine').textContent=rest.join('\n')
 $('sacredTreeChoices').hidden=!choosing
 $('sacredTreeBack').hidden=choosing
 s.encounter={sacredTree:true,choosing}
}
function settleSacredTree(accept){
 const s=adventureLab
 if(!s?.encounter?.choosing)return
 const r=Journey.treeVisit(s.departure,accept)
 const start=r.lines.indexOf(0xeac)+1
 const lines=s.readTree(s.departure.daughter,r.lines.slice(start))
 s.departure=Journey.act(s.departure,'east-tree:'+(accept?'yes':'no')+':'+s.day)
 paintSacredTreeText(s,lines,false)
 $('sacredTreeBack').focus()
}
$('sacredTreeYes').onclick=()=>settleSacredTree(true)
$('sacredTreeNo').onclick=()=>settleSacredTree(false)
$('sacredTreeBack').onclick=dismissSacredTree
$('sacredTree').oncancel=e=>{e.preventDefault();dismissSacredTree()}
$('adventureOpen').onclick=()=>void openAdventureLab(false)
$('adventureWest').onclick=()=>void openAdventureLab(true,'west')
$('adventureSouth').onclick=()=>void openAdventureLab(true,'south')
$('adventureNorth').onclick=()=>void openAdventureLab(true,'north')
function finishRuins(action){
 const s=adventureLab
 if(!s?.encounter?.ruins)return
 const at=s.encounter.at
 const passed=action==='west-pay'
 const result=Expedition.ruinsResult(s.departure.gold,passed?0:1)
 s.departure=Journey.act(s.departure,action)
 s.walker={...at,column:(action==='west-out'?98:result.column)-at.cameraX,facing:passed?2:3}
 s.encounter=null
 if($('ruins').open)$('ruins').close()
 s.lastTick=Math.floor(performance.now()/16)
 void paintAdventureLab(s,(passed?'已付 200G，進入遺跡。':'已離開遺跡。')+'持有 '+s.departure.gold+'G')
}
$('ruinsFight').onclick=()=>{
 const s=adventureLab
 if(!s?.encounter?.ruins||s.busy||!$('ruins').open)return
 try{
  s.departure=Journey.act(s.departure,'west-fight:'+s.day)
  s.encounter={dragon:true,at:s.encounter.at}
  $('ruins').close()
  $('forestPerson').textContent='年輕的龍'
  $('forestIntro').textContent='西部遺跡守門戰'
  $('forestDialog').showModal()
  paintForestCombat(s)
 }catch(e){$('ruinsPrompt').textContent=e.message}
}
$('ruinsPay').onclick=()=>finishRuins('west-pay')
$('ruinsLeave').onclick=()=>finishRuins('west-leave')
$('ruins').oncancel=e=>{e.preventDefault();finishRuins('west-leave')}
$('westElderNext').onclick=()=>{
 const s=adventureLab,e=s?.encounter
 if(!e?.elder)return
 if(++e.index<e.lines.length){$('westElderLine').textContent=e.lines[e.index];return}
 if(e.choices&&!e.chosen){
  $('westElderNext').hidden=true
  const buttons=$('westExtraChoices')
  buttons.replaceChildren(...e.choices.map(([key,label])=>{
   const b=document.createElement('button');b.type='button';b.id='west-option-'+key;b.textContent=label
   b.onclick=()=>void decideWestExtra(key);return b
  }))
  buttons.hidden=false;buttons.firstElementChild.focus();return
 }
 if(e.ring&&!e.ring.result){
  $('westElderNext').hidden=true
  $('westSpringReturn').hidden=$('westSpringKeep').hidden=false
  $('westSpringReturn').focus()
  return
 }
 s.encounter=null;$('westExtraChoices').hidden=true;$('westElder').close()
 s.lastTick=Math.floor(performance.now()/16)
 void paintAdventureLab(s,e.spring?'已回到沙漠。':e.house?'已退回小屋外。':'已離開老龍的石室。')
}
async function decideWestExtra(choice){
 const s=adventureLab,e=s?.encounter
 if(!e?.choose||e.chosen||s.busy)return
 s.busy=true
 try{
  const lines=await e.choose(choice)
  if(adventureLab!==s)return
  e.chosen=choice;e.lines=lines;e.index=0
  $('westExtraChoices').hidden=true
  $('westElderNext').hidden=false
  if(lines.length){$('westElderLine').textContent=lines[0];$('westElderNext').focus()}
  else $('westElderNext').onclick()
 }catch{if(adventureLab===s)$('westElderLine').textContent='無法讀取這個選項的原版演出。'}
 finally{if(adventureLab===s)s.busy=false}
}
function decideWestSpringRing(choice){
 const session=adventureLab,e=session?.encounter
 if(!e?.ring||e.ring.result||!$('westElderNext').hidden)return
 const trip=session.departure
 try{
  const loss=Expedition.westSpringRingLoss(trip.sense)
  session.departure=Journey.act(trip,'west-spring-ring:'+choice+':'+session.day)
  e.ring.result=choice
  e.lines=e.ring[choice].filter((_,i)=>choice!=='keep'||i<5||loss!==0).map(line=>{
   const args=[trip.daughter,String(loss)]
   return line.replace(/%s/g,()=>args.shift())
  })
  e.index=0
  $('westElderLine').textContent=e.lines[0]
  $('westSpringReturn').hidden=$('westSpringKeep').hidden=true
  $('westElderNext').hidden=false
  $('westElderNext').focus()
 }catch(err){$('westElderLine').textContent=err.message}
}
$('westSpringReturn').onclick=()=>decideWestSpringRing('return')
$('westSpringKeep').onclick=()=>decideWestSpringRing('keep')
$('westElder').oncancel=e=>e.preventDefault()
$('westStay').onclick=()=>$('westExit').close()
$('westExit').onclose=()=>{
 const s=adventureLab
 if(!s?.encounter?.exit)return
 const at=s.encounter.at
 const back=s.encounter.back
 s.walker=back?{...at,column:at.column+(back.dx??0),row:at.row+(back.dy??0),facing:back.facing}:{...at,column:at.column-2,facing:2}
 s.encounter=null
 void paintAdventureLab(s,'已取消返家。')
 s.lastTick=Math.floor(performance.now()/16)
}
$('westReturn').onclick=()=>{
 const s=adventureLab
 if(s?.encounter?.exit&&$('westExit').open&&current===s.origin)run(()=>Journey.act(s.departure,'expedition-return:'+s.day))
}
$('adventurePlan').onclick=()=>void openAdventureLab(true)
$('adventureClose').onclick=()=>{
 const s=adventureLab
 if(s?.encounter)return
 if(s?.departure&&s.map&&current===s.origin){
  run(()=>Journey.act(s.departure,'expedition-return:'+s.day))
 }else endAdventureLab()
}
function engageGuardian(action){
 const s=adventureLab
 if(!s?.encounter?.guardian||s.busy||!$('northGuardian').open)return
 try{
  s.departure=Journey.act(s.departure,action+':'+s.day)
  $('northGuardian').close()
  $('forestPerson').textContent='武神'
  $('forestIntro').textContent=action==='north-talk'?'交談後進入戰鬥。':'武神戰鬥'
  paintForestCombat(s)
  $('forestDialog').showModal()
 }catch(e){$('northError').textContent=e.message}
}
$('northFight').onclick=()=>engageGuardian('north-fight')
$('northTalk').onclick=()=>engageGuardian('north-talk')
async function retreatNorth(next){
 const s=adventureLab
 if(!s?.encounter?.guardian||s.busy)return
 s.busy=true
 const dest=Expedition.northRetreat()
 try{
  const map=await s.disc.adventureMap(dest.region,s.departure)
  if(adventureLab!==s)return
  s.map=map
  s.walker={...s.walker,...dest}
  s.encounter=null
  if(next){
   s.departure=next
   $('forestDialog').close()
  }else $('northGuardian').close()
  s.lastTick=Math.floor(performance.now()/16)
  await paintAdventureLab(s,'已撤退至北部第二區。')
 }catch{
  if(adventureLab===s){
   s.busy=false
   $(next?'forestCombatLog':'northError').textContent='無法讀取北部第二區，請重試。'
  }
 }
}
$('northRun').onclick=()=>void retreatNorth()
$('northGuardian').oncancel=e=>{e.preventDefault();void retreatNorth()}
async function walkAdventure(direction,route){
 const session=adventureLab
 if(!session?.map||session.busy||session.encounter||session.bagOpen)return
 let w=session.walker
 // 31:17DD continues at 0FEA along the last heading of the indicated axis.
 for(let i=0;i<256;i++){
  const move=Expedition.expeditionTerrainStep(w,direction,session.map.attributes)
  if(session.probe)session.probe.steps++
  w=move.state
  if(move.dx||move.dy)session.steps++
  if(move.forcedDirection!==null){
   direction=['north','south','west','east'][move.forcedDirection]
   continue
  }
  if(route&&move.code===7)route.event=true
  const x=w.cameraX+w.column,y=w.cameraY+w.row+2
  if(move.code===7&&session.west){
   if(Expedition.ruinsGate(x,y)){
     if(session.departure.westDragonCleared){
      session.walker=w
      return paintAdventureLab(session)
     }
     session.encounter={ruins:true,at:w}
     if(session.departure.expedition.insideRuins)return finishRuins('west-out')
     const gold=session.departure.gold
     $('ruinsPrompt').textContent='持有 '+gold+'G。'+(gold<200?'不足 200G，必須離開。':'付 200G 可通過這次入口。')
     $('ruinsPay').hidden=$('ruinsFight').hidden=gold<200
     $('ruinsFight').disabled=!Journey.forestGearAllowed(session.departure)
     $('ruins').showModal()
     return
   }
   if(x===95&&y>=35&&y<=38&&(session.departure.expedition.insideRuins||session.departure.westDragonCleared)){
    session.walker=w
    return paintAdventureLab(session,'前方是遺跡出口。')
   }
   const fixed=Expedition.westFixed16(x,y,session.departure.expedition.westFixed16Won)
   if(fixed&&session.readSpecial&&Journey.forestGearAllowed(session.departure)){
    const prior=session.walker
    session.walker={...w,column:w.column+fixed.dx,row:w.row+fixed.dy}
    try{showRegionalSpecial(session,16);return paintAdventureLab(session)}
    catch{session.walker=prior;return paintAdventureLab(session,'無法呈現此固定遭遇。')}
   }
   const id=Expedition.westChest(x,y,w.facing,move.dx,move.dy,[])
   if(id){
    if(session.departure.westChests?.includes(id))return paintAdventureLab(session,'已領過這個寶箱。')
    if(id===1){
     if((session.departure.bag?.length??0)>=50)return paintAdventureLab(session,'行囊已滿，寶箱尚未領取。')
     session.departure=Journey.act(session.departure,'west-item:1')
     return paintAdventureLab(session,'沙漠寶箱 · 龍之牙，返家後保存。')
    }
    const before=session.departure.gold
    session.departure=Journey.act(session.departure,'west-chest:'+id)
    return paintAdventureLab(session,'沙漠寶箱 · +'+(session.departure.gold-before)+'G，返家後保存。')
   }
   // The leading right tile touches the exit one column before the trigger.
   if(move.dx===1&&move.dy===0&&Expedition.westExit(x+1,y)){
    session.walker=w
    return paintAdventureLab(session,'前方是沙漠出口。')
   }
   const sign=Expedition.westSign(w,move.dx,move.dy)
   if(sign){
    session.walker=sign.state
    session.busy=true
    try{
     session.westSigns??=await session.disc.westSignsReader()
     if(adventureLab!==session)return
     return paintAdventureLab(session,session.westSigns[sign.sign-1])
    }catch{
     if(adventureLab===session)return paintAdventureLab(session,'無法讀取這張原版告示。')
     return
    }
   }
   const trip=session.departure
   if(trip.westSpringRules&&Expedition.westSpringGate(x,y)){
    const spring=Expedition.westSpringVisit(trip)
    if(!spring){session.walker=w;return paintAdventureLab(session)}
    session.busy=true
    try{
     const read=text=>session.disc.fatherTalkLine({segment:70,text})
     const name=line=>line.replace('%s',()=>trip.daughter)
     let encounter
     if(spring==='wet'&&trip.bag?.includes(22)){
      const cues=Expedition.westSpringRingLines
      const [intro,returned,kept]=await Promise.all(Object.values(cues).map(rows=>Promise.all(rows.map(read))))
      if(adventureLab!==session)return
      encounter={elder:true,spring:true,index:0,lines:intro.map(name),ring:{return:returned,keep:kept}}
     }else{
      const lines=(await Promise.all((spring==='dry'?[0xd55,0xd6e]:[0xc46,0xc76]).map(read))).map(name)
      if(adventureLab!==session)return
      session.departure=Journey.act(trip,'west-spring:'+session.day)
      encounter={elder:true,spring:true,index:0,lines}
     }
     session.walker=w;session.encounter=encounter
     $('westElderNext').hidden=false
     $('westSpringReturn').hidden=$('westSpringKeep').hidden=true
     $('westElderLine').textContent=encounter.lines[0]
     $('westElder').setAttribute('aria-label','西部泉水')
     $('westElder').showModal();session.busy=false
    }catch{if(adventureLab===session)void paintAdventureLab(session,'無法讀取原版泉水對話。')}
    return
   }
   if(trip.westHouseRules&&Expedition.westHouseGate(x,y)&&trip.bag?.includes(27)){
    if(trip.expedition.westCrystalSeen){session.walker=w;return paintAdventureLab(session)}
    session.busy=true
    try{
     const scenes=Expedition.westHouseCrystalScenes[trip.westCrystalVisits?'later':'first']
     const read=async rows=>Promise.all(rows.map(async text=>(await session.disc.fatherTalkLine({segment:76,text})).replace(/%s/g,()=>trip.daughter)))
     const lines=await read(scenes.intro)
     if(adventureLab!==session)return
     session.walker=w
     const keys=Expedition.westHouseCrystalChoices
     session.encounter={elder:true,house:true,crystal:true,index:0,lines,
      choices:keys.map((key,i)=>[key,['長高 1 公分','縮矮 1 公分','減重 1 公斤','不改體型'][i]]),
      async choose(key){
       const next=await read(scenes.result[keys.indexOf(key)])
       if(adventureLab===session)session.departure=Journey.act(trip,'west-house-crystal:'+key)
       return next
      }}
     $('westExtraChoices').hidden=true
     $('westElderNext').hidden=false
     $('westElderLine').textContent=lines[0]
     $('westElder').setAttribute('aria-label','西部小屋：水晶')
     $('westElder').showModal();session.busy=false
    }catch{if(adventureLab===session){session.busy=false;void paintAdventureLab(session,'無法讀取水晶小屋的原版對話。')}}
    return
   }
   if(session.departure.westHouseRules&&Expedition.westHouseGate(x,y)&&!session.departure.bag?.includes(27)){
    const e=session.departure.expedition,visit=Expedition.westHouseVisit(e.westHouseResident,e.westHouseVisits)
    session.busy=true
    try{
     const line=await session.disc.fatherTalkLine({segment:47,text:visit.text})
     if(adventureLab!==session)return
     session.departure=Journey.act(session.departure,'west-house')
     session.walker={...w,row:w.row+visit.dy,facing:visit.facing}
     session.encounter={elder:true,house:true,index:0,lines:[line]}
     $('westElderLine').textContent=line
     $('westElder').setAttribute('aria-label','西部小屋')
     $('westElder').showModal();session.busy=false
    }catch{if(adventureLab===session)void paintAdventureLab(session,'無法讀取原版小屋對話。')}
    return
   }
   if(Expedition.westElderGate(x,y)){
    const start=session.departure
    if(start.expedition.elderSeen){session.walker=w;return paintAdventureLab(session)}
    let earned
    try{earned=Journey.act(start,'west-elder:'+session.day)}
    catch{return paintAdventureLab(session,'此石室的後續事件尚未開放。')}
    const opts=start.westFixedRules?Journey.westElderOptions(earned):null
    const visit=Expedition.westElderVisit(start.westElderVisits,earned.age,earned.charm,opts)
    session.busy=true
    try{
     const read=rows=>Promise.all(rows.map(async text=>{
      const args=text===0x749||text===0x98c?[String(visit.gold),earned.daughter]:
       [0x17fa,0x1857,0x192a].includes(text)?[earned.daughter,String(visit.gold)]:[earned.daughter]
      return (await session.disc.fatherTalkLine({segment:73,text})).replace(/%s/g,()=>args.shift()??earned.daughter)
     }))
     const lines=await read(visit.texts)
     if(adventureLab!==session)return
     session.departure=earned;session.walker=w;session.encounter={elder:true,index:0,lines}
     if(visit.offer)Object.assign(session.encounter,{
      choices:[['accept','收下龍的緊身衣'],['decline','婉拒贈禮']],
      async choose(key){
       const data=Expedition.westElderScenes
       const after=await read(key==='accept'?data.accept[opts.track]??data.accept[0]:data.decline)
       if(adventureLab===session)session.departure=Journey.act(earned,'west-elder-gift:'+key)
       return after
      }
     })
     $('westExtraChoices').hidden=true
     $('westElderNext').hidden=false
     $('westElderLine').textContent=lines[0]
     $('westElder').setAttribute('aria-label','西部石室')
     $('westElder').showModal();session.busy=false
    }catch{if(adventureLab===session)void paintAdventureLab(session,'無法讀取原版石室對話。')}
    return
   }
   if(!Expedition.westExit(x,y))return paintAdventureLab(session,'此處的沙漠事件尚未開放。')
   session.encounter={exit:true,at:w}
   $('westExit').showModal()
   return
  }
  if(move.code===7){
   if(!session.east){
    const back=Expedition.regionalExit(w.area,x,y)
    if(back){
     session.encounter={exit:true,at:w,back}
     $('westExit').showModal()
     return
    }
    if(w.area===3){
     const currentLanding=Expedition.southCurrent(w)
     if(currentLanding){
      session.walker=currentLanding
      return paintAdventureLab(session,'順著水流漂到下游。')
     }
     const notice=Expedition.southSign(w)
     if(notice){
      session.walker=notice.state
      session.busy=true
      try{session.signs??=await session.disc.southSignsReader()}
      catch{session.signs=[]}
      if(adventureLab!==session)return
      const labels=['','警備隊告示：淺灘水流急，別勉強涉水。','水鄉警備隊正在招募。','警備隊告示：南方是濕地，當心瀑布。','通緝血薔薇女盜賊，懸賞 1,500G。']
      return paintAdventureLab(session,session.signs[notice.sign-1]??labels[notice.sign])
     }
     const id=Expedition.southChest(x,y,w.facing,move.dx,move.dy)
     if(id){
      if(session.departure.southChests?.includes(id))return paintAdventureLab(session,'已領過這個寶箱。')
      const before=session.departure
      const detail=Expedition.southAwards[id]
      session.walker={...w,row:w.row+1,facing:0}
      if(detail.item&&(before.bag?.length??0)>=50)return paintAdventureLab(session,'行囊已滿，沒有領取這個寶箱。')
      session.departure=Journey.act(before,'south-chest:'+id)
      session.map=Expedition.southTerrain(session.map,session.departure)
      return paintAdventureLab(session,detail.gold?'寶箱 · +'+(session.departure.gold-before.gold)+'G，返家後保存。':
       '寶箱 · '+({26:'漆黑的鱗片',42:'妖精之蜜'}[detail.item])+'，返家後保存。')
     }
    }
    if(w.area===4&&y===19&&x>=64&&x<=66){
     if(tryRegionalDragon(session,w,1))return
     session.walker=w
     return paintAdventureLab(session,'繼續探索。')
    }
    // 15:02DA latches the flag at departure, not during this visit.
    if(w.area===5&&x===16&&y===33&&move.dx===0&&Math.abs(move.dy)===1){
     if(session.origin.northBlessing){
      session.walker={...w,row:w.row+3}
      return paintAdventureLab(session,'此行無法再進入北部深處。')
     }
     session.walker=w
     return paintAdventureLab(session)
    }
    if(w.area===6&&session.departure.guardianCleared){
     if((x===17||x===18)&&y===33&&!session.departure.northBlessing){
      session.walker=w
      return paintAdventureLab(session)
     }
     if(x===17&&y===23&&!session.departure.northBlessing){
      session.departure=Journey.act(session.departure,'north-blessing')
      const label={temperament:'氣質',sense:'感受',moral:'道德',intelligence:'智力',faith:'信仰',charm:'魅力'}
      session.walker={...w,cameraY:w.cameraY-10,row:w.row+12}
      return paintAdventureLab(session,'守護星祝福 · '+label[session.departure.northBlessing]+' +100。')
     }
     const landing=Expedition.northStairs(w.area,x,y,session.departure.northBlessing,session.departure.northStairsSeen)
     if(landing){
      return northernPresentation(session,'stairs',w,landing)
     }
    }
    if(w.area===6&&[16,17].includes(x)&&y===94&&session.departure.northStairsSeen&&!session.departure.northBridgeGone){
     return northernPresentation(session,'bridge',w)
    }
    const event=Expedition.northApproach(w.area,x,y)
    if(event==='path'||(event==='guardian'&&session.departure.guardianCleared)){
     session.walker=w
     return paintAdventureLab(session)
    }
    if(event==='guardian'){
     session.encounter={guardian:true,at:w}
     $('northError').textContent=''
     $('northGuardian').showModal()
     return
    }
    const link=Expedition.northLink(w.area,x,y)
    if(!link||!(move.dx||move.dy))return paintAdventureLab(session,'此區域事件尚未開放。')
    session.busy=true
    try{
     const map=await session.disc.adventureMap(link.region,session.departure)
     if(adventureLab!==session)return
     session.map=map
     session.walker={...w,...link}
     return paintAdventureLab(session,['北部第一區','北部第二區','北部第三區'][link.area-4])
    }catch{
     if(adventureLab===session)return paintAdventureLab(session,'無法讀取下一張地圖，保留原位置。')
     return
    }
   }
   if(session.departure&&Expedition.eastExit(x,y)){
    session.encounter={exit:true,at:w,back:{dx:2,facing:3}}
    $('westExit').showModal()
    return
   }
   const dest=Expedition.forestLanding(x,y,w.facing)
   if(dest){
    const handler=Expedition.forestTerrain(x,y)
    session.walker={...w,...dest}
    const trip=session.departure
    if(handler==='134B'&&trip){
     if(!Expedition.forestStoryTrigger(x,y,{treeEncounter:Number(!!trip.expedition.treeEncounter)}))
      return paintAdventureLab(session,'已通過神木。')
     session.busy=true
     try{
      session.readTree??=await session.disc.treeReader()
      if(adventureLab!==session)return
      const r=Journey.treeVisit(trip)
      const end=r.offers?r.lines.indexOf(0xeac)+1:r.lines.length
      const lines=session.readTree(trip.daughter,r.lines.slice(0,end))
      // Preflight both choices from the same local segment before presenting them.
      if(r.offers){
       session.readTree(trip.daughter,r.lines.slice(end))
       session.readTree(trip.daughter,Journey.treeVisit(trip,true).lines.slice(end))
      }else if(r.lock)session.departure=Journey.act(trip,'east-tree:no:'+session.day)
      paintSacredTreeText(session,lines,r.offers)
      $('sacredTree').showModal()
      return paintAdventureLab(session,'抵達精靈神木。')
     }catch{
      if(adventureLab===session)return paintAdventureLab(session,'神木文字無法讀取，仍可繼續探索。')
      return
     }
    }
    if(handler==='14F4'&&trip&&!trip.eastDragonWon)return openDragonGate(session,'',1)
    return paintAdventureLab(session,'已通過。')
   }
   if(session.departure){
    const id=Expedition.forestChest(x,y,w.facing,move.dx,move.dy,[])
    if(id){
     if(session.departure.eastChests?.includes(id))return paintAdventureLab(session,'已領過這個寶箱。')
     if(id===2){
      if(!Expedition.chestItem(session.departure.bag?.length??0,50))
       return paintAdventureLab(session,'行囊已滿，寶箱尚未領取。')
      session.departure=Journey.act(session.departure,'east-item:2')
      return paintAdventureLab(session,'寶箱 · 古代的牛奶，返家後保存。')
     }
     const before=session.departure.gold
     session.departure=Journey.act(session.departure,'east-chest:'+id)
     return paintAdventureLab(session,'寶箱 · +'+(session.departure.gold-before)+'G，返家後保存。')
    }
   }
   return paintAdventureLab(session,'地形事件 '+Expedition.forestTerrain(x,y)+' 尚未接入。')
  }
  session.walker=w
  return paintAdventureLab(session,move.dx||move.dy?'':'此方向無法通行。')
 }
 $('adventureStatus').textContent='強制移動超出安全範圍，停在原處。'

}
function stopTapWalk(s,text=''){
 if(s)s.tapWalk=null
 $('tapWalkStop').hidden=true
 $('tapWalkStatus').textContent=text
}
function tapWalkClear(s){
 return adventureLab===s&&!s.busy&&!s.encounter&&!s.bagOpen&&!document.hidden&&
  !$('adventureLab').querySelector('dialog[open]')
}
function manualExpeditionStep(dir){
 if(adventureLab?.tapWalk)stopTapWalk(adventureLab)
 return walkAdventure(dir)
}
$('tapWalkStop').onclick=()=>stopTapWalk(adventureLab,'已停止移動。')
document.addEventListener('visibilitychange',()=>{if(document.hidden&&adventureLab?.tapWalk)stopTapWalk(adventureLab)})
$('adventureCanvas').onclick=async e=>{
 const s=adventureLab,canvas=$('adventureCanvas')
 if(!s?.map||!s.paintedWalker||!tapWalkClear(s))return
 const rect=canvas.getBoundingClientRect()
 const target=Expedition.expeditionTapTile(s.paintedWalker,(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height)
 if(!target)return
 stopTapWalk(s)
 const directions=Expedition.expeditionTapRoute(s.walker,s.map.attributes,target)
 if(!directions){stopTapWalk(s,'無法走到該處。可點較近的路面，或用方向鍵。');return}
 if(!directions.length){stopTapWalk(s,'已在該處。');return}
 const route=s.tapWalk={event:false},region=s.walker.region,day=s.day
 $('tapWalkStop').hidden=false
 $('tapWalkStatus').textContent='正在前往指定地點…'
 try{
  for(const dir of directions){
   if(s.tapWalk!==route)return
   if(!tapWalkClear(s)||s.walker.region!==region||s.day!==day){stopTapWalk(s,'行程已暫停。');return}
   const before=s.departure
   await walkAdventure(dir,route)
   if(adventureLab!==s||s.tapWalk!==route)return
   if(route.event||s.departure!==before||!tapWalkClear(s)||s.walker.region!==region||s.day!==day){
    stopTapWalk(s,'途中遇到事件，已停止移動。');return
   }
   // Yield to the existing light, encounter and animation timer between inputs.
   await new Promise(resolve=>setTimeout(resolve,84))
  }
  if(adventureLab===s&&s.tapWalk===route){
   const p=Expedition.expeditionFoot(s.walker)
   stopTapWalk(s,p.x===target.x&&p.y===target.y?'已到達指定地點。':'路況已變，移動已停止。')
  }
 }catch{if(adventureLab===s&&s.tapWalk===route)stopTapWalk(s,'無法繼續移動。')}
}
$('adventureKeys').onclick=e=>{const move=e.target.closest('button')?.dataset.walk;if(move)void manualExpeditionStep(move)}
document.addEventListener('keydown',e=>{
 if(!adventureLab||adventureLab.encounter||adventureLab.bagOpen||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select,[contenteditable]'))return
 const map={ArrowUp:'north',ArrowDown:'south',ArrowLeft:'west',ArrowRight:'east'}
 if(e.key==='Escape'){e.preventDefault();if(adventureLab.tapWalk)stopTapWalk(adventureLab,'已停止移動。');else if(!adventureLab.departure)endAdventureLab();return}
 if(Object.hasOwn(map,e.key)){e.preventDefault();void manualExpeditionStep(map[e.key])}
})
// Keep the selected File alive: clearing the picker immediately can revoke
// WebKit's file-backed slices, including later on-demand voice and art reads.
function loadSelectedDisc(){
 const file=$('discFile').files[0]
 $('discReload').hidden=!file
 if(file)void loadGolden(()=>DiscMedia.openGoldenISO(file))
}
$('discFile').onchange=loadSelectedDisc
$('discReload').onclick=loadSelectedDisc

// === Auto-load the local ISO by relative path (HTTP Range streaming) ===
const LOCAL_ISO_REL='./local-iso/PM1&2_v10_repaired.iso'
async function discObjectURL(blob){
 if(blob instanceof Blob)return URL.createObjectURL(blob)
 return URL.createObjectURL(new Blob([await blob.arrayBuffer()],{type:blob.type||'application/octet-stream'}))
}
function httpRangeBlob(url,size){
 const make=(lo,hi,type)=>({
  size:hi-lo,
  type:type||'',
  slice(start,end,mime){
   const norm=(v,d)=>{if(v==null)return d;v=Math.trunc(v);return v<0?Math.max(0,hi-lo+v):Math.min(hi-lo,v)}
   const a=lo+norm(start,0),b=lo+norm(end,hi-lo)
   return make(a,Math.max(a,b),mime)
  },
  async arrayBuffer(){
   if(hi===lo)return new ArrayBuffer(0)
   const res=await fetch(url,{headers:{Range:'bytes='+lo+'-'+(hi-1)},cache:'no-store'})
   if(res.status!==206)throw Error('本機伺服器未支援分段讀取 ISO')
   const buf=await res.arrayBuffer()
   if(buf.byteLength!==hi-lo)throw Error('ISO 分段長度不符')
   return buf
  }
 })
 return {size,slice(start,end,mime){return make(0,size).slice(start,end,mime)}}
}
async function autoLoadLocalIso(){
 const status=$('discStatus')
 if(location.protocol!=='http:'&&location.protocol!=='https:'){
  status.dataset.localIsoNote='若直接以 file:// 開啟，瀏覽器會阻擋自動讀取本機 ISO。請改用 Start-PM2-HTML.cmd 開啟，或手動選擇 ISO。'
  if(!status.textContent.includes('Start-PM2-HTML'))status.textContent=(status.textContent?status.textContent+' ':'')+status.dataset.localIsoNote
  return
 }
 const url=new URL(encodeURI('./local-iso/')+encodeURIComponent('PM1&2_v10_repaired.iso'),location.href).href
 try{
  const head=await fetch(url,{method:'HEAD',cache:'no-store'})
  if(!head.ok)return
  const size=Number(head.headers.get('Content-Length'))
  const ranges=(head.headers.get('Accept-Ranges')||'').toLowerCase()
  if(!Number.isFinite(size)||size<=0||!ranges.includes('bytes'))return
  if($('discFile').files?.length)return
  await loadGolden(()=>DiscMedia.openGoldenISO(httpRangeBlob(url,size)))
  status.dataset.localIso='loaded'
 }catch{}
}
void autoLoadLocalIso()
async function loadGolden(open){
 const ticket=++discLoad
 const status=$('discStatus')
 status.textContent='正在分段讀取…'
 try{
  if(adventureLab?.departure)throw Error('請先結束本次武者修行再更換光碟。')
  const disc=await open()
  const [portrait,tracks,line]=await Promise.all([disc.portrait(),disc.musicArchive(),disc.voice()])
  const [pic,hasVoice]=await Promise.all([portrait.arrayBuffer().then(DiscMedia.indexedBMP),DiscMedia.waveOK(line)])
  const hasMusic=tracks.some(t=>t.id==='G07')
  if(ticket!==discLoad)return
  // A rejected replacement must not stop the active disc or clear its controls.
  if(adventureLab?.departure)throw Error('請先結束本次武者修行再更換光碟。')
  if(adventureLab)endAdventureLab()
  stop();clearFatherVoice();clearEndingAssessment()
  finishScroll(false);scrollPicture=null;openingScene=null;$('openingScroll').hidden=true
  ++openingSerial;$('openingArt').hidden=true
  const button=$('father-voice')
  if(button){button.disabled=true;button.textContent='讀取原版語音…'}
  for(const id of ['tracks','voices']){
   for(const opt of [...$(id).options])if(opt.dataset.disc)opt.remove()
  }
  stopActivityAnimation()
  $('surveillanceRecap').open=false;clearSurveillanceScene();
  outfitDisc=null;if(current)void renderCityService(current);refreshAdventureAvailability();wardrobePictures.clear();festivalCache.clear();refreshOutfitArt();void refreshFestivalArt()
  $('animationGallery').hidden=true
  scenePCM={};discURLs.forEach(u=>URL.revokeObjectURL(u));discURLs=[];refreshSceneAudio()
  $('discPortrait').hidden=true
  const canvas=$('discPortrait')
  canvas.width=pic.width;canvas.height=pic.height
  canvas.getContext('2d').putImageData(new ImageData(pic.rgba,pic.width,pic.height),0,0)
  canvas.hidden=false
  outfitDisc=disc
 globalThis.PM2Classic640?.onDiscLoaded?.(disc)
  if(['father-reply','ending','daily-event','daily-offer','daily-duel','duel-result','daily-missing','daily-intervention','west-spring-anniversary','dragon-proposal','dragon-proposal-result','castle','castle-guard','castle-officer','castle-officer-result','jester-home'].includes(current?.phase))render(current)
 else if(current)void renderCityService(current)
  refreshAdventureAvailability();refreshOutfitArt();void refreshRoomArt();void refreshFestivalArt();$('animationGallery').hidden=false
  async function add(select,name,blob){
   const url=await discObjectURL(blob),opt=new Option(name,url)
   opt.dataset.disc='true';discURLs.push(url);$(select).add(opt);return url
  }
  for(const {id,blob} of tracks){
   const url=await add('tracks','光碟 PCM · '+id,blob)
   scenePCM[id]=url
  }
  if(scenePCM.G07)$('tracks').value=scenePCM.G07
  void showOpeningArt(0);void prepareScroll(disc)
  if(typeof unlockSceneAudio==='function')unlockSceneAudio()
  else refreshSceneAudio()
  if(hasVoice)await add('voices','光碟語音 · T001',line)
  if(document.getElementById('privateGoldenPack')&&!qaMode)$('discTools').hidden=true
  status.textContent='原版肖像已載入。'+(hasMusic?' G07 配樂可試播。':' G07 在此映像無可用 WAV。')
   +(hasVoice?' T001 語音可試播。':' T001 語音不是可播放 WAV；可在素材檢查區選擇已備份的語音。')
 }catch(err){if(ticket===discLoad)status.textContent=err.message||'無法讀取光碟映像'}
}

if(qaMode){
 $('mediaTools').hidden=false
 $('bodyPreview').hidden=false
 document.querySelector('label[for=bodyPreview]').hidden=false
}
const privateMedia=document.getElementById('privateGoldenPack')
function embeddedGoldenPack(node){
 if(!node.content)return JSON.parse(node.textContent)
 const files=Object.create(null)
 for(const entry of node.content.querySelectorAll('script[data-path]')){
  const path=entry.dataset.path
  if(Object.hasOwn(files,path))throw Error('個人素材包含重複檔案')
  Object.defineProperty(files,path,{enumerable:true,get:()=>entry.textContent})
 }
 return {format:node.dataset.format,files}
}
if(privateMedia){
 $('discTools').querySelector('summary').textContent='已內建自用光碟素材'
 void loadGolden(()=>DiscMedia.openGoldenPack(embeddedGoldenPack(privateMedia)))
}

// Original dialogue is looked up only in the selected disc. Keep it out of saves.
async function renderDailyLines(s,summary){
 const e=s.log.at(-1).dailyEvent,disc=outfitDisc,box=$('event')
 let segment,offsets,word
 if(s.phase==='daily-missing'){
  segment=6;offsets=[0x1065,0x1086,0x10a9]
 }else if(s.phase==='daily-intervention'){
  segment=77;offsets=[0xb2d,0xb6e,0xb9f,0xbb6,0xbd3,0xbf8,0xc2b,0xc7e]
 }else if(s.phase==='daily-offer'){
  segment=6;offsets=[0x1190,0x1209]
 }else if(e.id===21){
  segment=120
  const r=e.duel,ratings=Journey.duelRatings(s)
  const physical=ratings[0]-(r?.field==='warrior'?r.delta:0)>=ratings[1]-(r?.field==='magic'?r.delta:0)
  if(!r)offsets=s.duel?[physical?0x63b:0x652,0xa4b]:[physical?0x463:0x4a0,0x4dd,0x504]
  else if(!r.winner)offsets=physical?[0x549,0x576,0x5f9]:[0x597,0x5c0,0x61a]
  else if(r.winner===1)offsets=[r.result===4?0x1639:0x1a47,physical?0x210f:0x2130,r.field==='warrior'?0x21a4:0x21c3]
  else offsets=[r.result===3?0x13e4:0x1e8e,physical?0x23bd:0x23de]
  if(disc)void disc.duelFace(e.opponent).then(pic=>{
   if(!pic||current!==s||disc!==outfitDisc)return
   const canvas=document.createElement('canvas')
   canvas.id='duelFace';canvas.width=pic.width;canvas.height=pic.height
   canvas.getContext('2d').putImageData(new ImageData(pic.rgba,pic.width,pic.height),0,0)
   box.before(canvas)
  }).catch(()=>{})
 }else if(e.id===20){
  segment=67
  offsets=[0x15a5,0x15c8,0x15df,0x15f6,0x1621,0x1634,0x1675,0x168a,...(e.accepted?[0x16e9,0x1702]:[0x16a1,0x16c4])]
 }else if(e.id===23){
  segment=68
  offsets=[0x7d,0x94,0xb3,0xca,0xe7,0xfc,...(e.setsFlag?[0x18c,0x1a9,0x1ca]:[0x117,0x150,0x16b])]
 }else if(e.id===24){
  segment=69
  offsets=[
   [0x1d6,0x1fd,0x212,0x272,0x2a9,0x2be,0x30d,0x320,0x395,0x3b2,0x3fb,0x40e,0x43f,0x4aa,0x4ff,0x533],
   [0x967,0x988,0x9af,0x9c4,0xa0b,0xa1a,0xa59,0xa70,0xab1,0xae8,0xb67,0xbdb,0xc2a,0xc67,0xc82,0xc95,0xcd9],
   [0x1173,0x119c,0x11b9,0x11ce,0x1201,0x1269,0x12c6,0x12df,0x1310,0x131b,0x1384,0x13b5,0x140c,0x1421,0x1474,0x14b1,0x151c,0x1545,0x15ab],
   [0x1aa8,0x1acd,0x1ae6,0x1b01,0x1b26,0x1b37,0x1b5e,0x1ba3,0x1bc6,0x1bfb,0x1c0e,0x1c70,0x1cab,0x1cc2,0x1cfd,0x1d14,0x1d39,0x1d48,0x1d5d,0x1d77]
  ][e.rival-1]
  word=[
   [0x22f,0x238,0x241,0x24a,0x253,0x25c,0x26d],
   [0xb8c,0xb99,0xba6,0xbb3,0xbc0,0xbc7,0xbd4],
   [0x122c,0x1231,0x1238,0x1241,0x1250,0x1257,0x1260],
   [0x1c2f,0x1c36,0x1c3f,0x1c46,0x1c4f,0x1c54,0x1c5f]
  ][e.rival-1][e.stat-1]
 }else return
 if(!disc){box.textContent+=' 載入自備 ISO 可查看對白。';return}
 const read=text=>disc.fatherTalkLine({segment,text})
 try{
  const stat=word&&await read(word)
  const lines=await Promise.all(offsets.map(async offset=>{
   const value=await read(offset)
   if(segment===77){
    const args=offset===0xb6e?[s.daughter,s.parent]:[s.parent,s.daughter]
    return value.replace(/%s/g,()=>args.shift()??'')
   }
   if(segment===120){
    const name=Journey.martialNames[e.opponent]
    const args=[0x463,0x4a0,0x1639].includes(offset)?[name]:
     [0x5f9,0x61a,0x21a4,0x21c3].includes(offset)?[s.daughter,Math.abs(e.duel.delta)]:[s.daughter,name]
    return value.replace(/%s/g,()=>args.shift()??'')
   }
   const arg=segment===67&&offset===0x1634?e.offer:
    segment===69&&[0x272,0xbdb,0x1269,0x1c70].includes(offset)?stat:
    segment===69&&[0x9c4,0x119c].includes(offset)?s.parent:s.daughter
   return value.replace(/%s/g,()=>arg)
  }))
  if(current===s&&disc===outfitDisc)box.textContent=[summary,...lines].join('\n')
 }catch{if(current===s&&disc===outfitDisc)box.textContent=summary+' 原版對白讀取失敗。'}
}


// Original window-2 portrait and local dialogue. Keep the existing receipt
// separate so reading a disc can never spend money, heal, or advance time.
async function renderCityService(s){
 const scene=$('cityServiceScene'),portrait=$('cityServiceFace'),plate=$('cityServicePlate'),lines=$('cityServiceLines'),disc=outfitDisc
 scene.hidden=portrait.hidden=plate.hidden=true
 lines.textContent=''
 delete scene.dataset.kind
 delete portrait.dataset.asset
 delete plate.dataset.asset
 if(!disc?.cityServiceArt||!['restaurant','restaurant-offer','restaurant-result','hospital','hospital-result'].includes(s.phase))return
 try{
  const art=await disc.cityServiceArt(s)
  if(!art||current!==s||outfitDisc!==disc)return
  portrait.width=112;portrait.height=120
  const ctx=portrait.getContext('2d')
  ctx.putImageData(new ImageData(art.frame.rgba,112,120),0,0)
  ctx.putImageData(new ImageData(art.face.rgba,96,104),8,8)
  portrait.dataset.asset=art.faceId
  portrait.hidden=false
  if(art.plate){
   plate.width=200;plate.height=128
   plate.getContext('2d').putImageData(new ImageData(art.plate.rgba,200,128),0,0)
   plate.dataset.asset=art.plateId
   plate.hidden=false
  }
  lines.textContent=art.lines.join('\n')
  lines.hidden=!art.lines.length
  scene.dataset.kind=art.kind
  scene.hidden=false
 }catch(e){
  if(current===s&&outfitDisc===disc){
   lines.textContent='無法從目前的光碟讀取原版服務演出。'
   lines.hidden=false
   portrait.hidden=true
   scene.hidden=false
  }
 }
}
