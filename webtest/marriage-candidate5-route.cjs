'use strict'
const a=require('node:assert/strict'),path=require('node:path')
const J=require('../rng/journey.cjs'),train=require('../rng/guardian-trained-route.cjs')
module.exports=async function reachDragonEnding(p,hit,iso,{decline=false,touch=false,extended=false}={}){
 const state=()=>p.evaluate(()=>current)
 const earned=train(false)
 await p.locator('#read').setInputFiles({name:'ordinary-trained.json',mimeType:'application/json',buffer:Buffer.from(J.save(earned.state))})
 await p.waitForFunction(()=>current?.date.year===1214&&!current.lab)
 await p.locator('#discFile').setInputFiles(path.resolve(iso));await p.waitForFunction(()=>!!outfitDisc)
 await hit('#marriage-routes-enable')
 if(extended)await hit('#west-fixed-events-enable')
 await p.clock.install();await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+700)))
 async function reach(target){
  const route=await p.evaluate(target=>{
   const {map,walker,departure}=adventureLab,dirs=['north','south','west','east'],visited=new Set(),todo=[[walker,'']]
   for(let i=0;i<todo.length;i++){
    const [w,path]=todo[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical].join()
    if(visited.has(key))continue;visited.add(key)
    for(let d=0;d<4;d++){
     let m=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes)
     for(let n=0;m.forcedDirection!==null&&n<256;n++)m=Expedition.expeditionTerrainStep(m.state,dirs[m.forcedDirection],map.attributes)
     if(m.forcedDirection!==null)continue
     const q=m.state,x=q.cameraX+q.column,y=q.cameraY+q.row+2
     if(m.code===7&&(target==='elder'?Expedition.westElderGate(x,y):d===2&&x===96&&y>=35&&y<=38))return path+d
     if(m.code===null||m.code===7&&departure.westDragonCleared&&(Expedition.ruinsGate(x,y)||x===95&&y>=35&&y<=38))todo.push([q,path+d])
    }
   }
  },target)
  a.ok(route,'original path to '+target)
  for(const d of route){
   if(touch)await hit('[data-walk='+['north','south','west','east'][Number(d)]+']')
   else await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)])
   await p.waitForFunction(()=>!adventureLab.busy)
  }
 }
 const depart=async()=>{await hit('#adventureWest');await p.waitForFunction(()=>adventureLab?.map&&!adventureLab.busy)}
 const deadline=async(day)=>{
  for(let i=0;i<160&&await p.locator('#adventureLab').isVisible();i++)await p.clock.runFor(2000)
  a.ok(await p.locator('#adventureLab').isHidden())
  a.equal((await state()).date.day,day)
 }
 const month=async()=>{
  if(await p.locator('#continue').count()){await hit('#continue');await hit('#skip')}
  for(const [i,field] of (await p.locator('#planner select').all()).entries())
    await field.selectOption(i===0?'farm':'free')
  await hit('#confirm');a.equal(await p.locator('#error').textContent(),'')
 }
 const report=[];
 await depart();await reach('guard');await hit('#ruinsFight')
 let hits=0
 while(await p.locator('#forestHit').isVisible()&&hits<20){await hit('#forestHit');hits++}
 a.equal(await p.evaluate(()=>adventureLab.departure.expedition.lastBattle?.status),1)
 a.equal(hits,extended?2:3);await hit('#forestContinue')
 await p.waitForFunction(()=>!adventureLab.encounter&&!adventureLab.busy)
 await deadline(10)
 let s=await state();a.equal(s.westDragonCleared,true)
 report.push([s.date,s.gold])
 while((await state()).age<15)await month()
 for(const visit of [1,2]){
  await depart();await reach('elder')
  await p.locator('#westElder').waitFor()
  a.equal(await p.evaluate(()=>adventureLab.departure.westElderAffinity),visit)
  for(let i=0;i<(visit===1?10:7);i++)await hit('#westElderNext')
  await deadline(10*visit)
  s=await state();report.push([s.date,s.gold,s.westElderAffinity])
 }
 let m=0
 while((s=await state()).phase!=='dragon-proposal'&&m++<15)await month()
 if(extended)a.deepEqual([s.date.year,s.date.month,s.date.day,s.age,s.westElderAffinity],[1216,1,31,16,2])
 else a.deepEqual([s.date.year,s.date.month,s.date.day,s.age,s.gold,s.moral,s.westElderAffinity],
  [1216,1,31,16,4631,254,2])
 if(extended){
  await p.waitForFunction(()=>document.querySelector('#event').textContent.split('\n').length>=32)
  const snapshot=await state()
  await p.reload();await hit('#resume')
  a.deepEqual(await state(),snapshot)
  await p.locator('#discFile').setInputFiles(path.resolve(iso));await p.waitForFunction(()=>!!outfitDisc)
  await p.waitForFunction(()=>document.querySelector('#event').textContent.split('\n').length>=32)
 }
 const pre=s
 await hit(decline?'#dragon-proposal-decline':'#dragon-proposal-accept')
 s=await state();a.equal(!!s.dragonBetrothed,!decline);a.equal(s.gold,pre.gold+(decline?0:10000))
 a.equal(s.familyRelation,decline?10:0)
 a.equal(s.temperament,pre.temperament+(decline?5:0))
 if(extended){
  a.equal(s.phase,'dragon-proposal-result')
  a.equal(s.moral,pre.moral+(decline?0:-30))
  await p.waitForFunction(n=>document.querySelector('#event').textContent.split('\n').length>=n,decline?13:7)
  const snapshot=s
  await p.reload();await hit('#resume');a.deepEqual(await state(),snapshot)
  await hit('#west-proposal-close');s=await state()
 }
 a.equal(s.moral,pre.moral+(decline?3:-27))
 report.push([s.date,s.gold,s.moral,s.dragonBetrothed??false])
 while((s=await state()).age<18||!s.monthClosed)await month()
 await hit('#adulthood')
 const outcome=J.marriageOutcome(await state())
 a.equal(outcome?.primary??0,decline?0:5)
 return report
}
