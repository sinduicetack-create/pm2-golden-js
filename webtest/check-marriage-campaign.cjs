'use strict'
const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url'),Journey=require('../rng/journey.cjs')
const {officerPlan}=require('./officer-route.cjs')
const {candidate2Route}=require('./marriage-candidate2-route.cjs')
const {candidate4Route}=require('./marriage-candidate4-route.cjs')
const candidate5Route=require('./marriage-candidate5-route.cjs')
const iso=process.argv.slice(2).find(arg=>!arg.startsWith('--')),visible=process.argv.includes('--visible')
const only=Number(process.argv.find(arg=>arg.startsWith('--only='))?.split('=')[1]??0)
const decline=process.argv.includes('--decline')
if(decline&&only!==5)throw Error('Use --decline with --only=5')
if(!iso)throw Error('Pass Golden ISO')
const url=pathToFileURL(path.join(__dirname,'Journey-QA.html')).href
const directions=['north','south','west','east']
async function banquet(p,hit,disc){
 await disc();await hit('#adventureWest')
 await p.waitForFunction(()=>adventureLab?.map&&!adventureLab.busy)
 await p.clock.install();await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+700)))
 const route=await p.evaluate(()=>{
  const dirs=['north','south','west','east'],{map,walker}=adventureLab,seen=new Set(),todo=[[walker,'']]
  for(let i=0;i<todo.length;i++){
   const [w,route]=todo[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical].join()
   if(seen.has(key))continue;seen.add(key)
   for(let d=0;d<4;d++){
    let m=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes)
    for(let n=0;m.forcedDirection!==null&&n<256;n++)m=Expedition.expeditionTerrainStep(m.state,dirs[m.forcedDirection],map.attributes)
    if(m.forcedDirection!==null||m.code!==null)continue
    const q=m.state,x=q.cameraX+q.column,y=q.cameraY+q.row+2
    if(Journey.demonBanquetGate(x,y,false))return route+d
    todo.push([q,route+d])
   }
  }
 })
 assert.ok(route,'walk from start to original West night rectangle')
 for(const d of route){
  if(visible)await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)])
  else await hit('[data-walk='+directions[Number(d)]+']')
  await p.waitForFunction(()=>adventureLab&&!adventureLab.busy)
 }
 const before=await p.evaluate(()=>adventureLab.day)
 await hit('#adventureCamp');await p.locator('#demonBanquet').waitFor()
 assert.match(await p.locator('#demonMessage').textContent(),/路西弗/)
 const coords=await p.evaluate(()=>{
  const {walker,day,night}=adventureLab
  return {day,x:walker.cameraX+walker.column,y:walker.cameraY+walker.row+2,night}
 })
 assert.deepEqual([coords.day,coords.night],[before+1,false])
 await hit('#banquet-4')
 assert.equal(await p.evaluate(()=>adventureLab.departure.demonBargains),1)
 for(let i=0;i<160&&await p.locator('#adventureLab').isVisible();i++)await p.clock.runFor(2000)
 assert.ok(await p.locator('#adventureLab').isHidden())
 const returnDay=await p.evaluate(()=>current.log.at(-1).returnedDay)
 return {...coords,returnDay}
}
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  for(const candidate of only?[only]:[1,2,3,4,5]){
   const p=await b.newPage({offline:true,acceptDownloads:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}})
   const hit=sel=>p.locator(sel)[visible?'click':'tap'](),errors=[]
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   p.setDefaultTimeout(8000);await p.goto(url)
   if(visible)assert.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
   const snap=()=>p.evaluate(()=>current)
   const disk=async()=>{
    await p.locator('#discFile').setInputFiles(path.resolve(iso))
    await p.waitForFunction(()=>!!outfitDisc)
   }
   const reload=async()=>{
    const old=await snap();await p.reload();await hit('#resume');assert.deepEqual(await snap(),old)
   }
   const apply=async action=>{
    const fields=await p.locator('#planner select').all()
    if(action.startsWith('month:')){
     const jobs=action.slice(6).split(',')
     for(const [i,id] of jobs.entries())await fields[i].selectOption(id)
     await hit('#confirm')
    }else if(fields.length&&await fields[0].locator('option[value="'+action+'"]').count()){
     await fields[0].selectOption(action);await hit('#confirm-first')
    }else await hit('[id="'+action+'"]')
    assert.equal(await p.locator('#error').textContent(),'')
   }
   if([2,4].includes(candidate))await p.selectOption('#blood','O')
   if(candidate===5){
    await candidate5Route(p,hit,iso,{decline,touch:!visible,extended:process.argv.includes('--west-extended')})
   }else{
    await hit('#new')
    if(candidate===2||candidate===4){
     let actions=candidate===2?candidate2Route('Test').actions:candidate4Route('Test').actions
     if(candidate===4){
      const index=actions.indexOf('expedition-west')
      for(const action of actions.slice(0,index))await apply(action)
      const played=await banquet(p,hit,disk)
      actions=candidate4Route('Test',played).actions.slice(index+3)
      const prefix=candidate4Route('Test',played).actions.slice(0,index+3)
      assert.deepEqual((await snap()).history,prefix)
      await reload()
     }
     for(const [i,action] of actions.entries()){
      if(action==='adulthood')break
      await apply(action)
      if(i>0&&i%96===0)await reload()
     }
    }else{
     for(const key of ['work-enable','health-enable','care-enable'])await apply(key)
     for(let i=1;i<=97;i++){
      if((await snap()).phase==='announcement'){await apply('continue');await apply('skip')}
      const s=await snap()
      const job=Journey.healthStatus(s).sick?'care-steward':s.sense<250?'nursery':s.age>=15&&s.charm<200?'job44':s.sin>0?'church':'free'
      await apply('month:'+(candidate===1?officerPlan(s):s.queue.map((_,i)=>job==='job44'&&i>0?'free':job)).join(','))
      if(candidate===1&&(await snap()).date.month===1&&(await snap()).date.year<=1217){
       for(const key of ['castle','castle-officer','officer-accept','back'])await apply(key)
      }
      if(i%24===0)await reload()
     }
    }
    assert.equal((await snap()).age,18)
    await hit('#adulthood')
   }
   const end=await snap(),outcome=Journey.marriageOutcome(end)
   if(decline){
    assert.equal(outcome,null);assert.ok(await p.locator('#marriage').isHidden())
    await reload();assert.deepEqual(await snap(),end)
    assert.deepEqual(errors,[])
    await p.close();console.log('Candidate 5 refusal: original relationship effects, no marriage, exact replay')
    continue
   }
   assert.equal(outcome.primary,candidate);assert.equal(outcome.marriageScore,candidate===1?200:candidate===4?-200:0)
   assert.deepEqual(Journey.load(Journey.save(end)),end)
   if(!await p.evaluate(()=>!!outfitDisc))await disk()
   async function pixels(){
    await p.waitForFunction(()=>document.querySelector('#marriage')?.textContent.includes('\n'))
    await p.locator('#marriageArt').waitFor()
    return p.evaluate(async()=>{
     const pic=await outfitDisc.marriageArt(current.planet),ctx=document.querySelector('#marriageArt').getContext('2d')
     const read=(x,y,w,h)=>ctx.getImageData(x,y,w,h).data
     const narrative=document.querySelector('#marriage').textContent
     return [read(488,168,96,140).every((b,i)=>b===pic.face.rgba[i]),
      read(0,0,480,1).every((b,i)=>b===pic.background.rgba[i]),
      read(480,160,112,8).every((b,i)=>b===pic.frame.rgba[i]),
      narrative.includes('%s')||narrative.includes('�'),narrative]
    })
   }
   const art=await pixels()
   assert.deepEqual(art.slice(0,4),[true,true,true,false])
   const download=p.waitForEvent('download');await hit('#save');const file=await (await download).path()
   await reload();await p.locator('#read').setInputFiles(file);assert.deepEqual(await snap(),end)
   await disk();assert.deepEqual(await pixels(),art)
   assert.deepEqual(errors,[])
   await p.close()
   console.log('Candidate '+candidate+': earned original scene, score, portrait pixels, exact adult JSON reload')
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
