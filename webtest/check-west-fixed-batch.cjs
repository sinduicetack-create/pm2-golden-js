'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const J=require('../rng/journey.cjs'),R=require('../rng/west-fixed-route.cjs')
const url=pathToFileURL(path.join(__dirname,'Journey-QA.html')).href
const iso=process.argv.slice(2).find(x=>!x.startsWith('--')),visible=process.argv.includes('--visible')
const only=process.argv.find(x=>x.startsWith('--only='))?.slice(7)
if(!iso)throw Error('Pass the original local Golden ISO')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 async function scenario(start,play){
  const p=await b.newPage({offline:true,hasTouch:!visible,acceptDownloads:true,viewport:visible?null:{width:390,height:850}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(12000)
  try{
   await p.goto(url)
   if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
   else a.equal(await p.evaluate(()=>innerWidth),390)
   const hit=sel=>p.locator(sel)[visible?'click':'tap']()
   const disk=async()=>{
    await p.locator('#discFile').setInputFiles(path.resolve(iso))
    await p.waitForFunction(()=>!!outfitDisc)
   }
   const state=()=>p.evaluate(()=>current)
   const trip=()=>p.evaluate(()=>adventureLab.departure)
   const quiet=async()=>a.equal(await p.locator('#error').textContent(),'')
   const replay=async s=>{
    await p.locator('#read').setInputFiles({name:'west-fixture.json',mimeType:'application/json',buffer:Buffer.from(J.save(s))})
    await quiet()
    a.deepEqual(await state(),s)
   }
   const reload=async()=>{
    const old=await state()
    await p.reload()
    await hit('#resume')
    a.deepEqual(await state(),old)
    await disk()
   }
   await replay(start)
   await disk()
   await p.clock.install();await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+700)))
   const enter=async()=>{
    if(await p.locator('#continue').isVisible()){await hit('#continue');await hit('#skip')}
    if((await state()).phase==='daily-event'){
     a.equal((await state()).log.at(-1).dailyEvent.id,56)
     await hit('#daily-continue')
    }
    a.equal((await state()).phase,'plan')
    await hit('#adventureWest')
    await p.waitForFunction(()=>adventureLab?.map&&!adventureLab.busy)
   }
   const walk=async name=>{
    const route=await p.evaluate(name=>{
     const gates={spring:Expedition.westSpringGate,hut:Expedition.westHouseGate,elder:Expedition.westElderGate}
     const {map,walker,departure}=adventureLab,dirs=['north','south','west','east']
     const visited=new Set(),todo=[[walker,'',!!departure.expedition.insideRuins]]
     for(let i=0;i<todo.length;i++){
      const [w,r,inside]=todo[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical,inside].join(',')
      if(visited.has(key))continue;visited.add(key)
      for(let d=0;d<4;d++){
       let m=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes)
       for(let n=0;m.forcedDirection!==null&&n<256;n++)m=Expedition.expeditionTerrainStep(m.state,dirs[m.forcedDirection],map.attributes)
       if(m.forcedDirection!==null)continue
       const u=m.state,x=u.cameraX+u.column,y=u.cameraY+u.row+2
       if(m.code===7&&gates[name](x,y))return r+d
       if(m.code===7&&Expedition.ruinsGate(x,y))todo.push([{...u,column:(inside?98:93)-u.cameraX,facing:inside?3:2},r+d+(inside?'':'P'),!inside])
       else if(m.code===null||m.code===7&&x===95&&y>=35&&y<=38&&inside)todo.push([u,r+d,inside])
      }
     }
    },name)
    a.ok(route,'Original '+name+' reachable on foot')
    for(const d of route){
     if(d==='P')await hit('#ruinsPay')
     else await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)])
     await p.waitForFunction(()=>!adventureLab.busy)
    }
   }
   const read=()=>p.locator('#westElderLine').textContent()
   const captions=async n=>{
    await p.locator('#westElder').waitFor()
    const old=await p.evaluate(()=>adventureLab.clock)
    await p.clock.runFor(2000)
    a.deepEqual(await p.evaluate(()=>adventureLab.clock),old)
    for(let i=0;i<n;i++){
     const text=await read()
     a.ok(text.length>=4&&!/%s|�/.test(text))
     await hit('#westElderNext')
    }
   }
   const finish=async()=>{
    for(let k=0;k<140&&await p.locator('#adventureLab').isVisible();k++)await p.clock.runFor(2000)
    a.ok(await p.locator('#adventureLab').isHidden())
    await quiet()
   }
   const month=async(job='free')=>{
    if(await p.locator('#continue').isVisible()){await hit('#continue');await hit('#skip')}
    const picks=await p.locator('#planner select').all()
    for(const select of picks)await select.selectOption(job)
    await hit('#confirm');await quiet()
   }
   await play({p,hit,state,trip,enter,walk,reload,captions,finish,month,replay,disk})
   a.deepEqual(errors,[])
  }finally{await p.close()}
 }
 try{
 if(!only||only==='hut'){
  const base=R.crystalRoute()
  for(const [choice,hd,wd,n] of [['grow',100,0,3],['shrink',-100,0,3],['slim',0,-100,3],['leave',0,0,17]])await scenario(base,async c=>{
   await c.enter();await c.walk('hut')
   const before=await c.trip(),body=J.appearance(before)
   await c.captions(10)
   await c.hit('#west-option-'+choice)
   await c.p.waitForFunction(()=>!adventureLab.busy)
   const after=await c.trip(),changed=J.appearance(after)
   a.deepEqual([changed.height-body.height,changed.weight-body.weight,after.forestCrystalCount],[hd,wd,0])
   a.ok(!after.bag.includes(27));a.deepEqual(after.date,before.date)
   await c.captions(n);await c.finish();await c.reload()
   console.log('West hut '+choice+': spent naturally earned crystal, native stat/ISO lines/return/replay match.')
  })
 }
 if(!only||only==='spring')for(const option of ['return','keep'])await scenario(R.ringRoute(),async c=>{
  await c.enter();await c.walk('spring');await c.captions(14)
  await c.hit(option==='return'?'#westSpringReturn':'#westSpringKeep')
  await c.captions(option==='return'?6:7)
  await c.finish()
  const first=await c.state(),stamp=first.westSpringRingDecision.date
  a.equal(first.westLastFixedEvent,0x1c)
  await c.reload()
  if(option==='return'){
   for(let k=0;k<15&&(await c.state()).phase!=='west-spring-anniversary';k++){
    if((await c.state()).phase==='visiting-merchant')await c.hit('#merchant-leave')
    const prior=await c.state()
    // Enable the new dispatch only on the anniversary month of this existing replay.
    if(prior.date.year*12+prior.date.month-stamp.year*12-stamp.month===11){
     for(const id of ['work-enable','health-enable','care-enable','vacation-enable','work-conditions-enable','daily-events-enable','daily-priority-enable'])await c.hit('#'+id)
    }
    await c.month()
    while((await c.state()).phase==='itinerary')await c.hit('#itinerary-next')
   }
   const before=await c.state()
   a.equal(before.daily.monthly,true)
   a.equal(before.phase,'west-spring-anniversary')
   a.equal(before.date.year*12+before.date.month-stamp.year*12-stamp.month,12)
   await c.reload()
   try{await c.p.waitForFunction(()=>document.querySelector('#event').textContent.split('\n').length===20)}
   catch(e){
    console.log(await c.p.evaluate(async()=>({text:document.querySelector('#event').textContent.split('\n').length,
     media:await Promise.all(Expedition.westSpringSceneLines.map(text=>outfitDisc.fatherTalkLine({segment:63,text}).then(line=>line.length,e=>String(e))))})))
    throw e
   }
   await c.hit('#west-annual-continue')
   const after=await c.state()
   a.deepEqual([after.gold-before.gold,after.sense-before.sense,after.westSpringAnnualVisits,after.westSpringReturnedOn],[2000,100,1,undefined])
   a.equal(after.westLastFixedEvent,0x1c)
  }else{
   await c.month()
   a.equal((await c.state()).westSpringDry,true)
  }
  // Show the original blocked launch, then a different fixed event and a
  // fresh period before checking the re-opened version. Wallet funding
  // is normal payroll, not a state edit.
  let home=await c.state()
  while(home.gold<300){if(home.phase==='visiting-merchant')await c.hit('#merchant-leave');await c.month('farm');home=await c.state()}
  await c.enter();await c.walk('spring');a.ok(await c.p.locator('#westElder').isHidden())
  await c.finish()
  if((await c.state()).phase==='visiting-merchant')await c.hit('#merchant-leave')
  await c.enter();await c.walk('elder')
  await c.captions(8);await c.finish()
  if((await c.state()).phase==='visiting-merchant')await c.hit('#merchant-leave')
  await c.enter()
  const before=await c.trip()
  await c.walk('spring');await c.captions(2)
  const after=await c.trip()
  a.equal(after.sense,before.sense+(option==='return'?2:0))
  if(option==='keep')a.deepEqual(await c.p.evaluate(()=>Array.from(adventureLab.map.tiles.slice(410,414))),[501,502,505,506])
  await c.finish();await c.reload()
  console.log('West spring '+option+': rollover, native last-event lock and wet/dry map+replay match.')
 })
 if(!only||only==='elder')await scenario(R.elderRoute(),async c=>{
  async function chamber(){await c.enter();await c.walk('elder')}
  await chamber();await c.captions(10);await c.finish()
  await c.enter()
  const before=await c.trip()
  await c.walk('elder')
  const high=await c.trip()
  a.ok(high.expedition.westElderGift);a.equal(high.gold,before.gold+(high.expedition.loot??0)+before.charm)
  await c.captions(6);await c.hit('#west-option-decline');await c.captions(2);await c.finish()
  a.ok(!(await c.state()).bag?.includes(53))
  await chamber();const offered=await c.trip()
  await c.captions(6);await c.hit('#west-option-accept')
  const track=J.westElderOptions(offered).track
  await c.captions(require('../rng/adventure-motion.cjs').westElderScenes.accept[track].length)
  await c.finish()
  a.ok((await c.state()).bag.includes(53))
  await chamber()
  const last=await c.trip()
  a.equal(last.expedition.westElderGift,undefined)
  await c.captions(require('../rng/adventure-motion.cjs').westElderScenes.later[track].length)
  await c.finish();await c.reload()
  a.equal((await c.state()).bag.filter(i=>i===53).length,1)
  console.log('West elder: first welcome, paid decline, paid acceptance, unique gift and later variant exact replay.')
 })
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
