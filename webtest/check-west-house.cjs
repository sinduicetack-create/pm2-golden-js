'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible'),ring=process.argv.includes('--ring'),spring=ring||process.argv.includes('--spring')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
 for(const occupied of ring?[false,true]:spring?[false]:[false,true]){
  const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}})
  const hit=sel=>p.locator(sel)[visible?'click':'tap']()
  p.setDefaultTimeout(8000)
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await hit('#new');await hit(spring?'#west-spring-enable':'#west-house-enable')
  if(occupied&&!ring)for(let i=0;i<6;i++)for(const id of ['#town','#restaurant','#back','#back'])await hit(id)
  if(ring){
   await hit('#daily-visitors-enable')
   for(let i=0;i<11;i++){
    for(const l of await p.locator('#planner select').all())await l.selectOption('farm')
    await hit('#confirm')
    if(await p.locator('[id="merchant-offer:22"]').isVisible()){
     await hit('[id="merchant-offer:22"]');await hit('#merchant-confirm')
    }
    if(await p.locator('#continue').isVisible()){await hit('#continue');await hit('#skip')}
   }
   a.deepEqual(await p.evaluate(()=>[current.gold,current.bag]),[262,[22]])
  }
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  await p.clock.install();await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+700)))
  await hit('#adventureWest');await p.waitForFunction(()=>adventureLab?.map&&!adventureLab.busy)
  if(!spring)a.equal(await p.evaluate(()=>adventureLab.departure.expedition.westHouseResident),occupied)
  const initial=await p.evaluate(()=>({sense:adventureLab.departure.sense,temperament:adventureLab.departure.temperament}))
  const initialSense=initial.sense
  for(let visit=0;visit<2;visit++){
   const route=await p.evaluate(spring=>{
    const {map,walker,departure}=adventureLab,dirs=['north','south','west','east']
    const visited=new Set(),todo=[[walker,'',!!departure.expedition.insideRuins]]
    for(let i=0;i<todo.length;i++){
     const [w,route,inside]=todo[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical,inside].join(',')
     if(visited.has(key))continue;visited.add(key)
     for(let d=0;d<4;d++){
      let m=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes)
      for(let n=0;m.forcedDirection!==null&&n<256;n++)m=Expedition.expeditionTerrainStep(m.state,dirs[m.forcedDirection],map.attributes)
      if(m.forcedDirection!==null)continue
      const u=m.state,x=u.cameraX+u.column,y=u.cameraY+u.row+2
      if(m.code===7&&(spring?Expedition.westSpringGate(x,y):Expedition.westHouseGate(x,y)))return route+d
      if(m.code===7&&Expedition.ruinsGate(x,y))todo.push([{...u,column:(inside?98:93)-u.cameraX,facing:inside?3:2},route+d+(inside?'':'P'),!inside])
      else if(m.code===null||m.code===7&&x===95&&y>=35&&y<=38&&inside)todo.push([u,route+d,inside])
     }
    }
   },spring)
   a.ok(route,'Native hut reachable on foot')
   for(const d of route){
    if(d==='P')await hit('#ruinsPay')
    else await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)])
    await p.waitForFunction(()=>!adventureLab.busy)
   }
   if(ring){
    if(visit){a.ok(await p.locator('#westElder').isHidden());continue}
    await p.locator('#westElder[aria-label="西部泉水"]').waitFor()
    const read=()=>p.locator('#westElderLine').textContent()
    a.match(await read(),/泉水/)
    const clock=await p.evaluate(()=>adventureLab.clock)
    for(let i=0;i<14;i++)await hit('#westElderNext')
    await p.clock.runFor(2500);a.deepEqual(await p.evaluate(()=>adventureLab.clock),clock)
    await hit(occupied?'#westSpringKeep':'#westSpringReturn')
    const lines=[]
    for(let i=0;i<(occupied?7:6);i++){lines.push(await read());await hit('#westElderNext')}
    a.match(lines.at(-1),occupied?/感受下降了6點/:/氣質上昇５０點/)
    const phase=await p.evaluate(()=>adventureLab.departure)
    a.deepEqual([phase.westSpringRingDecision.choice,phase.bag.includes(22),phase.sense,phase.temperament],
     occupied?['keep',true,initialSense-6,initial.temperament]:['return',false,initialSense,initial.temperament+50])
    continue
   }
   if(spring){
    a.equal(await p.evaluate(()=>adventureLab.departure.sense),initialSense+2)
    if(visit){a.ok(await p.locator('#westElder').isHidden());continue}
    await p.locator('#westElder[aria-label="西部泉水"]').waitFor()
    a.match(await p.locator('#westElderLine').textContent(),/漂亮的泉水/)
    const clock=await p.evaluate(()=>adventureLab.clock)
    await p.clock.runFor(2500);a.deepEqual(await p.evaluate(()=>adventureLab.clock),clock)
    await hit('#westElderNext')
    a.match(await p.locator('#westElderLine').textContent(),/感受上昇２點/)
    await hit('#westElderNext');await p.waitForFunction(()=>!adventureLab.busy)
    continue
   }
   await p.locator('#westElder[aria-label="西部小屋"]').waitFor()
   a.match(await p.locator('#westElderLine').textContent(),!occupied?/什麼都沒有/:visit?/什麼人住在/:/太危險/)
   const locals=await p.evaluate(()=>({clock:adventureLab.clock,row:adventureLab.walker.cameraY+adventureLab.walker.row+2,
    facing:adventureLab.walker.facing,n:adventureLab.departure.expedition.westHouseVisits??0}))
   a.deepEqual([locals.row,locals.facing,locals.n],[47,1,occupied?visit+1:0])
   await p.clock.runFor(2500);a.deepEqual(await p.evaluate(()=>adventureLab.clock),locals.clock)
   await hit('#westElderNext');await p.waitForFunction(()=>!adventureLab.busy)
  }
  for(let i=0;i<140&&await p.locator('#adventureLab').isVisible();i++)await p.clock.runFor(2000)
  a.ok(await p.locator('#adventureLab').isHidden())
  const saved=await p.evaluate(()=>Journey.save(current))
  await p.reload();await hit('#resume');a.equal(await p.evaluate(()=>Journey.save(current)),saved)
  const state=JSON.parse(saved).state
  a.equal(state.expedition,undefined);a.equal(state.log.at(-1).region,'west')
  a.deepEqual(errors,[])
  if(ring){a.equal(state.westSpringRingDecision.choice,occupied?'keep':'return');a.equal(state.bag.includes(22),occupied)}
  else if(spring){a.equal(state.westSpringSeen,true);a.equal(state.sense,initialSense+2)}
  if(ring)console.log('West spring ring: farm-funded purchase, original choice '+(occupied?'keep':'return')+', repeat guard and exact replay.')
  else if(spring)console.log('West spring: original two lines, paused clock, one earned +2, no duplicate on foot and exact replay.')
  else console.log('West hut '+(occupied?'resident first and repeat':'empty twice')+': normal entry, original lines, y47 retreat, paused clock and exact replay.')
  await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
