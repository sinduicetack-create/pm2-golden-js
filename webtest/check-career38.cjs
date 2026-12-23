'use strict'
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {careerInput}=require('../rng/career-ending.cjs')
const url=require('url').pathToFileURL(require('path').resolve(__dirname,'Journey-QA.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:false,args:['--start-maximized']})
 try{
 const p=await b.newPage({offline:true,viewport:null})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(3500)
 const cabaret=process.argv.includes('--cabaret'),club=process.argv.includes('--club'),tavern=process.argv.includes('--tavern'),evening=cabaret||club||tavern
 await p.goto(url)
 if(evening){await p.selectOption('#openingMonth','11');await p.selectOption('#openingDay','1')}
 const family=Number(process.argv.find(x=>x.startsWith('--family='))?.split('=')[1]??0)
 if(family){assert([30,81].includes(family));await p.selectOption('#blood','O')}
 await p.click('#new')
 if(family)for(const id of ['health-enable','care-enable','vacation-enable'])await p.click('#'+id)
 console.log('physical screen',await p.evaluate(()=>[screen.width*devicePixelRatio,screen.height*devicePixelRatio]))
 const disc=async()=>{
  await p.locator('#discFile').setInputFiles(require('path').resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
 }
 const farm=process.argv.includes('--farm')
 const church=process.argv.includes('--church')
 const nursery=process.argv.includes('--nursery')
 const lumber=process.argv.includes('--lumber')
 const lumberLimit=Number(process.argv.find(x=>x.startsWith('--lumber-exp='))?.split('=')[1]??10)
 const salon=process.argv.includes('--salon'),construction=process.argv.includes('--construction')
 const inn=process.argv.includes('--inn'),restaurant=process.argv.includes('--restaurant'),hospitality=inn||restaurant
 const innHigh=inn&&process.argv.includes('--inn-high')
 let studying=false
 const newWork=salon||construction
 const hunter=process.argv.includes('--hunter'),grave=process.argv.includes('--grave'),fieldWork=hunter||grave
 const tutor=process.argv.includes('--tutor')
 const code=tavern?35:cabaret?36:club?37:tutor?34:hunter?32:grave?33:inn?25:restaurant?28:salon?30:construction?31:lumber?29:farm?26:church?27:nursery?24:38
 if(lumber||newWork||hospitality||fieldWork||tutor||evening)await p.click('#work-enable')
 const farmLimit=Number(process.argv.find(x=>x.startsWith('--farm-exp='))?.split('=')[1]??10)
 const variant=family?(family>=80?1:2):tavern?3:cabaret?2:club?1:tutor?3:hunter?1:grave?2:inn?(innHigh?1:2):restaurant?1:salon?3:construction?1:lumber?(lumberLimit===10?2:1):farm?({10:3,30:2,50:1})[farmLimit]:church?1:3
 const face=tavern?'F028':cabaret?'F038':club?'F030':tutor?'F023':hunter?'F030':grave?'F038':lumber&&variant===1?'F030':['','F021','F020','F031'][variant]
 const faceSelector='#careerFace[data-asset='+face+']'
 for(let i=1;i<=97;i++){
  if(await p.locator('#continue').count()){await p.click('#continue');await p.click('#skip')}
  if(hospitality){
   const s=await p.evaluate(()=>current)
   const job=inn?'job34':'job37',xp=(inn?s.innExp:s.restaurantExp)||0,r=careerInput(s).ratings
   const farmGoal=innHigh?32:inn?10:16,base=inn&&!innHigh?95:105
   if(s.gold>=10000||i>=71)studying=true
   const index=[0,1,2].sort((a,b)=>r[a]-r[b])[0]
   const k=s.farmExp<farmGoal?'farm':!studying||xp<=s.farmExp?job:
    r[index]<base&&s.gold>1000?['sword','magic','etiquette'][index]:s.gold<850&&r[index]<base?job:'free'
   const plan=[k,k===job||k==='farm'?k:'free','free']
   for(const [n,id] of plan.entries())await p.selectOption('#period'+n,id)
  }
  if(fieldWork){
   const s=await p.evaluate(()=>current),xp=(hunter?s.huntingExp:s.graveyardExp)??0
   const r=careerInput(s).ratings,low=[0,1,2,3].sort((a,b)=>r[a]-r[b])[0]
   const job=hunter?'job40':'job41'
   const k=grave&&i>=92&&r[3]<78?'housework':s.stamina<(hunter?210:100)?'farm':
    hunter&&s.intelligence<45&&s.gold>500?'science':grave&&s.faith<150?'church':
    s.age>=(hunter?12:13)&&(xp<(hunter?s.farmExp+2:Math.ceil((s.farmExp+2)/1.5))||s.gold<1800)?job:
    Math.max(...r)-r[low]>=46&&(s.gold>630||low===3)?['sword','magic','etiquette','housework'][low]:'free'
   for(const [n,id] of [k,k==='farm'?k:'free','free'].entries())await p.selectOption('#period'+n,id)
  }
  if(tutor){
   const s=await p.evaluate(()=>current),r=careerInput(s).ratings,low=[0,1,2,3].sort((a,b)=>r[a]-r[b])[0]
   const k=s.farmExp<14?'farm':s.intelligence<165&&s.gold>=500?'science':
    s.age>=14&&((s.tutorExp??0)*2<=s.farmExp||s.gold<1150)?'job42':
    Math.max(...r)-r[low]>=46&&(s.gold>630||low===3)?['sword','magic','etiquette','housework'][low]:'free'
   for(const [n,id] of [k,k==='farm'?k:'free','free'].entries())await p.selectOption('#period'+n,id)
  }
  if(evening){
   const s=await p.evaluate(()=>current),job=tavern?'job43':cabaret?'job44':'nightclub'
   const xp=['experience','innExp','farmExp','churchExp','restaurantExp','lumberExp','hairdresserExp','constructionExp','huntingExp','graveyardExp','tutorExp','tavernExp','cabaretExp','nightclubExp'].map((k,i)=>Math.trunc((s[k]??0)*([1.5,2,2,2.5,4][i-9]??1)))
   const role=cabaret?12:13
   const r=careerInput(s).ratings,low=[0,1,2,3].sort((a,b)=>r[a]-r[b])[0],art=s.artHidden??s.art
   const eligible=s.age>=(cabaret?15:16)&&s.charm>=65&&(cabaret||art>=30)&&s.moral>65
   const k=tavern?(s.farmExp<40?'farm':s.charm<66&&s.gold>=500&&art<70?'dance':
    s.moral<65?'church':s.age>=14&&require('../rng/journey.cjs').tavernAvailable(s)&&s.charm>=60&&xp[11]<Math.max(...xp.filter((_,j)=>j!==11))+10?'job43':
    Math.max(...r)-r[low]>=39&&(s.gold>=450||low===3)?['sword','magic','etiquette','housework'][low]:'free'):
    i>=94&&club&&r[3]<45?'housework':s.farmExp<(cabaret?22:32)?'farm':
    s.charm<75&&s.gold>=680&&art<69?'dance':s.moral<80||s.sin>145?'church':
    eligible&&(xp[role]<=Math.max(...xp.filter((_,j)=>j!==role))+1||s.gold<900)?job:
    Math.max(...r)-r[low]>=42&&(s.gold>760||low===3)?['sword','magic','etiquette','housework'][low]:'free'
   for(const [n,id] of [k,k==='farm'?k:'free','free'].entries())await p.selectOption('#period'+n,id)
  }
  const preLumber=lumber?await p.evaluate(()=>current):null
  const worker=newWork?await p.evaluate(({salon})=>{
   if(current.farmExp<(salon?18:14))return 'farm'
   if((current.artHidden??current.art)<(salon?40:35)&&current.gold>=280)return 'painting'
   const xp=salon?current.hairdresserExp:current.constructionExp
   return current.age>=(salon?11:12)&&(xp??0)<20?(salon?'hairdresser':'job39'):'free'
  },{salon}):null
  const working=farm?await p.evaluate(limit=>current.farmExp<limit,farmLimit):church?await p.evaluate(()=>(current.churchExp??0)<10):nursery&&await p.evaluate(()=>current.experience<10)
  if(!hospitality&&!fieldWork&&!tutor&&!evening)for(let k=0;k<3;k++)await p.selectOption('#period'+k,i===1&&k===0?'combat':newWork?(i>1&&(k===0||k===1&&worker!=='painting')?worker:'free'):lumber?(preLumber.farmExp<2&&k===0?'farm':preLumber.age>=11&&(preLumber.lumberExp??0)<lumberLimit&&k<2?'job38':'free'):working&&k<2?(church?'church':nursery?'nursery':'farm'):'free')
  if(family&&i>=(family===81?71:88)){
   const queue=await p.evaluate(()=>current.queue.length)
   for(let k=0;k<queue;k++){
    for(const id of ['father-talk','father-recent','back','back'])await p.click('#'+id)
    const option=await p.evaluate(()=>Journey.healthStatus(current).sick?'care-steward':'vacation-coast')
    await p.selectOption('#period0',option)
    await p.click('#confirm-first')
    assert.equal(await p.innerText('#error'),'')
   }
  }else await p.click('#confirm')
  assert.equal(await p.innerText('#error'),'')
  if(i%12===0){
   await p.reload();await p.click('#resume')
   const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('pm2-journey-v1')).state)
   assert.equal(s.months,i);assert.equal(s.annual,i/12)
   console.log(s.date.year,s.age,s.gold,s.seed)
   if(i===96)assert.equal(s.age,17)
  }
 }
 const pre=await p.evaluate(()=>localStorage.getItem('pm2-journey-v1'))
 await disc();await p.click('#adulthood')
 await p.waitForSelector(faceSelector)
 const media=async()=>{
  await p.waitForSelector('#careerTitle[data-asset=Z074]')
  await p.waitForSelector('#careerBackdrop[data-asset=W017A]')
  return p.evaluate(async()=>{
   const read=async id=>{
    const el=document.getElementById(id)
    const bytes=await crypto.subtle.digest('SHA-256',el.getContext('2d').getImageData(0,0,el.width,el.height).data)
    return [el.width,el.height,Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')]
   }
   return Promise.all(['careerTitle','careerBackdrop','careerFace'].map(read))
  })
 }
 const pictures=await media()
 assert.equal(new Set(pictures.map(x=>x[2])).size,3)
 console.log('Original ending canvas dimensions:',pictures.map(x=>x.slice(0,2)))
 const scene=await p.innerText('#event');assert(scene.length>60&&!scene.includes('%s'))
 assert(await p.evaluate(()=>new Set(document.querySelector('#careerFace').getContext('2d').getImageData(0,0,32,32).data).size>4))
 assert.match(await p.innerText('#event'),new RegExp('職業代碼 '+code))
 assert.equal(await p.locator('#confirm').count(),0)
 const saved=await p.evaluate(()=>localStorage.getItem('pm2-journey-v1'))
 assert.equal(JSON.parse(saved).state.gold,JSON.parse(pre).state.gold)
 if(family){
  const s=JSON.parse(saved).state
  assert.deepEqual([s.familyRelation,s.ending,s.gold],[family,{code:38,variant},-2650])
  assert.deepEqual(careerInput(s).ratings,[25,28,41,69])
  assert.ok(s.fatherRecentCount>=family)
 }
 if(farm){
  const s=JSON.parse(saved).state
  assert.deepEqual([s.farmExp,s.stamina,s.ending],[farmLimit,{10:121,30:291,50:462}[farmLimit],{code:26,variant,occupationScore:50}])
  assert.match(scene,/職業分 50/)
  assert.equal(scene.split('\n').length,variant===3?6:5)
 }
 if(lumber){
  const s=JSON.parse(saved).state
  assert.deepEqual([s.farmExp,s.lumberExp,s.stamina+s.strength,s.ending],[2,lumberLimit===10?10:18,lumberLimit===10?303:441,{code:29,variant,occupationScore:50}])
  assert.match(scene,/和樹木為伍的.*職業分 50/)
 }
 if(newWork){
  const s=JSON.parse(saved).state
  assert.deepEqual([s.farmExp,salon?s.hairdresserExp:s.constructionExp,salon?s.artHidden:s.stamina,s.ending],
   salon?[19,21,42,{code:30,variant:3,occupationScore:50}]:[15,20,605,{code:31,variant:1,occupationScore:50}])
  assert.match(scene,salon?/美髮師.*職業分 50/:/水泥匠.*職業分 50/)
 }
 if(evening){
  const s=JSON.parse(saved).state
  assert.deepEqual(s.date,{year:1218,month:11,day:30})
  assert.deepEqual([tavern?s.tavernExp:cabaret?s.cabaretExp:s.nightclubExp,s.charm,s.gold,careerInput(s).ratings],
   tavern?[25,68,37,[113,98,135,131]]:cabaret?[10,235,995,[51,80,50,40]]:[18,538,647,[37,80,61,52]])
  assert.deepEqual(s.ending,{code,variant,occupationScore:50})
  assert.match(scene,tavern?/酒家的店員.*職業分 50/:cabaret?/不正當場所的女主人.*職業分 50/:/舞蹈師.*職業分 50/)
  const old=JSON.parse(saved);old.state.ending={code:null}
  assert.deepEqual(require('../rng/journey.cjs').load(JSON.stringify(old)),s)
 }
 if(tutor){
  const s=JSON.parse(saved).state
  assert.deepEqual([s.tutorExp,s.intelligence,s.conversationHidden,s.gold,careerInput(s).ratings],[21,178,11,1366,[26,27,41,69]])
  assert.deepEqual(s.ending,{code:34,variant:3,occupationScore:50})
  assert.match(scene,/家庭教師.*職業分 50/)
 }
 if(fieldWork){
  const s=JSON.parse(saved).state
  assert.deepEqual([hunter?s.huntingExp:s.graveyardExp,s.stamina,s.gold,careerInput(s).ratings],
   hunter?[53,667,1791,[111,74,67,69]]:[51,112,1676,[83,123,75,88]])
  assert.deepEqual(s.ending,{code,variant,occupationScore:50})
  assert.match(scene,hunter?/獵人.*職業分 50/:/守墓者.*職業分 50/)
  assert.match(scene,hunter?/狩獵工作/:/墓場打工/)
  const legacy=JSON.parse(saved);legacy.state.ending={code:null}
  assert.deepEqual(require('../rng/journey.cjs').load(JSON.stringify(legacy)),s)
 }
 if(hospitality){
  const s=JSON.parse(saved).state
  const expected=innHigh?[33,52,316,100]:inn?[11,74,129,100]:[17,69,180,22]
  assert.deepEqual([s.farmExp,inn?s.innExp:s.restaurantExp,s.stamina,s.cleaningHidden],expected)
  assert.deepEqual(s.ending,{code,variant,occupationScore:50})
  assert.match(scene,inn?/經營旅館的.*職業分 50/:/餐廳的店員.*職業分 50/)
 }
 if(church){
  const s=JSON.parse(saved).state
  assert.deepEqual([s.churchExp,s.moral,s.faith,s.ending],[11,425,212,{code:27,variant:1,occupationScore:50}])
  assert.match(scene,/教會中的工作.*職業分 50/)
  assert.equal(scene.split('\n').length,5)
 }
 if(nursery){
  const s=JSON.parse(saved).state
  assert.deepEqual([s.experience,s.stamina,s.ending],[11,25,{code:24,variant:3,occupationScore:50}])
  assert.match(scene,/保姆.*職業分 50/)
  assert.equal(scene.split('\n').length,6)
 }
 const downloadPromise=p.waitForEvent('download')
 await p.click('#save')
 const download=await downloadPromise
 await p.reload();await p.click('#resume')
 assert.match(await p.innerText('#event'),new RegExp('職業代碼 '+code))
 await p.locator('#read').setInputFiles(await download.path())
 assert.equal(await p.innerText('#error'),'')
 assert.equal(await p.evaluate(()=>localStorage.getItem('pm2-journey-v1')),saved)
 await disc();await p.waitForSelector(faceSelector);assert.equal(await p.innerText('#event'),scene);assert.deepEqual(await media(),pictures)
 console.log((evening?'1218/11/30':'1218/1/31')+' occupation '+code+', JSON export/import and browser resume pass')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
