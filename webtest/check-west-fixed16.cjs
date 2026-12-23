'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible'),win=process.argv.includes('--win')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}})
  const hit=sel=>p.locator(sel)[visible?'click':'tap']()
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await hit('#new')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  await p.clock.install();await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+700)))
  if(win){
   const Journey=require('../rng/journey.cjs')
   const {state}=require('../rng/guardian-trained-route.cjs')(false)
   await p.locator('#read').setInputFiles({name:'earned-training.json',mimeType:'application/json',buffer:Buffer.from(Journey.save(state))})
   await p.waitForFunction(()=>current.date.year===1214&&!current.lab)
  }
  const depart=async()=>{await hit('#adventureWest');await p.waitForFunction(()=>adventureLab?.map&&!adventureLab.busy)}
  await depart()
  const status=()=>p.evaluate(()=>[adventureLab.departure.gold,adventureLab.departure.sin??0,adventureLab.departure.secondaryWins??0,!!adventureLab.departure.expedition.westFixed16Won])
  const before=await status()
  const route=await p.evaluate(()=>{
   const {map,walker}=adventureLab,dirs=['north','south','west','east'],visited=new Set(),todo=[[walker,'']]
   for(let i=0;i<todo.length;i++){
    const [w,path]=todo[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical].join(',')
    if(visited.has(key))continue;visited.add(key)
    for(let j=0;j<4;j++){
     let m=Expedition.expeditionTerrainStep(w,dirs[j],map.attributes)
     for(let n=0;m.forcedDirection!==null&&n<256;n++)m=Expedition.expeditionTerrainStep(m.state,dirs[m.forcedDirection],map.attributes)
     if(m.forcedDirection!==null)continue
     const u=m.state,x=u.cameraX+u.column,y=u.cameraY+u.row+2
     if(m.code===7&&Expedition.westFixed16(x,y))return path+j
     if(m.code===null)todo.push([u,path+j])
    }
   }
  })
  a.ok(route,'original fixed map feature must be reachable')
  async function walk(route){for(const d of route){
   await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)])
   await p.waitForFunction(()=>!adventureLab.busy)
  }
  }
  await walk(route)
  await p.locator('#forestDialog').waitFor()
  const initial=await p.evaluate(()=>({event:adventureLab.departure.expedition.secondary.event,
   x:adventureLab.walker.cameraX+adventureLab.walker.column,y:adventureLab.walker.cameraY+adventureLab.walker.row+2,
   observer:document.querySelector('#forestObserve').checked,special:document.querySelector('#southSpecial').checked,
   phase:adventureLab.departure.phase,clock:adventureLab.clock}))
  a.deepEqual([initial.event,initial.x,initial.y,initial.observer,initial.special,initial.phase],[16,118,87,false,false,'expedition-secondary'])
  a.equal(await p.locator('#forestPerson').textContent(),'沙蟲')
  await p.clock.runFor(2500)
  a.deepEqual(await p.evaluate(()=>adventureLab.clock),initial.clock)
  await hit('#forestAttack')
  await p.locator('#forestCombat').waitFor()
  a.equal(await p.evaluate(()=>adventureLab.departure.expedition.battle.specialEvent),16)
  const reward=await p.evaluate(()=>adventureLab.departure.expedition.battle.reward)
  for(let i=0;i<20&&await p.locator('#forestHit').isVisible();i++)await hit('#forestHit')
  await p.locator('#forestContinue').waitFor()
  a.equal(await p.evaluate(()=>adventureLab.departure.expedition.lastBattle.status),win?1:2)
  if(win){
   a.deepEqual(await status(),[before[0]+reward,before[1]+3,before[2]+1,true])
  }
  await hit('#forestContinue')
  if(win){
   await p.clock.runFor(100)
   await p.waitForFunction(()=>!adventureLab.busy&&!adventureLab.encounter)
   const settled=await status()
   // Leave the trigger rectangle and step back in, without advancing the clock.
   const revisit=await p.evaluate(()=>{
    const {map,walker}=adventureLab,dirs=['north','south','west','east']
    const step=(w,d)=>Expedition.expeditionTerrainStep(w,dirs[d],map.attributes)
    for(let i=0;i<4;i++){
     const out=step(walker,i)
     if(out.forcedDirection!==null||out.code!==null||(!out.dx&&!out.dy))continue
     for(let j=0;j<4;j++){
      const back=step(out.state,j),w=back.state
      if(back.code===7&&Expedition.westFixed16(w.cameraX+w.column,w.cameraY+w.row+2))return ''+i+j
     }
    }
   })
   a.ok(revisit,'same-trip contact must be reachable')
   await walk(revisit)
   a.ok(await p.locator('#forestDialog').isHidden())
   a.deepEqual(await status(),settled)
  }
  for(let i=0;i<140&&await p.locator('#adventureLab').isVisible();i++)await p.clock.runFor(2000)
  a.ok(await p.locator('#adventureLab').isHidden())
  a.ok(await p.evaluate(()=>current.log.at(-1).region==='west'))
  const saved=await p.evaluate(()=>Journey.save(current))
  await p.reload();await hit('#resume');a.equal(await p.evaluate(()=>Journey.save(current)),saved)
  if(win){
   if(!await p.evaluate(()=>!!outfitDisc)){
    await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
    await p.waitForFunction(()=>!!outfitDisc)
   }
   await depart()
   a.equal((await status())[3],false)
   await walk(route)
   await p.locator('#forestDialog').waitFor()
   a.equal(await p.evaluate(()=>adventureLab.departure.expedition.secondary.event),16)
  }
  a.deepEqual(bad,[])
  console.log('West fixed event 16: natural walk, centered (118,87), original dialogue, frozen modal, combat and exact resume.'+(win?' Earned victory, same-trip lock and next-trip reset.':''))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
