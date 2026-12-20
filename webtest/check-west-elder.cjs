'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible')
 const older=process.argv.includes('--older')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
 const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}})
 const hit=sel=>p.locator(sel)[visible?'click':'tap']()
 const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
 await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
 if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
 await hit('#new')
 if(older){
  for(let month=0;month<61;month++){
   if(await p.locator('#continue').count()){await hit('#continue');await hit('#skip')}
   const fields=await p.locator('#planner select').all()
   for(const [i,field] of fields.entries())await field.selectOption(i===0?'farm':'free')
   await hit('#confirm')
   a.equal(await p.locator('#error').textContent(),'')
  }
  a.equal(await p.evaluate(()=>current.age),15)
 }
 await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
 await p.waitForFunction(()=>!!outfitDisc)
 await p.clock.install();await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+700)))


 const enter=async()=>{
  await hit('#adventureWest');await p.waitForFunction(()=>adventureLab?.map&&!adventureLab.busy)
 }
 const walk=async()=>{
  const path=await p.evaluate(()=>{
   const {map,walker}=adventureLab,dirs=['north','south','west','east'],visited=new Set(),todo=[[walker,'',!!adventureLab.departure.expedition.insideRuins]]
   for(let i=0;i<todo.length;i++){
    const [w,path,inside]=todo[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical,inside].join(',')
    if(visited.has(key))continue;visited.add(key)
    for(let d=0;d<4;d++){
     let m=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes)
     for(let n=0;m.forcedDirection!==null&&n<256;n++)m=Expedition.expeditionTerrainStep(m.state,dirs[m.forcedDirection],map.attributes)
     if(m.forcedDirection!==null)continue
     const p=m.state,x=p.cameraX+p.column,y=p.cameraY+p.row+2
     if(m.code===7&&Expedition.westElderGate(x,y))return path+d
     if(m.code===7&&Expedition.ruinsGate(x,y))todo.push([{...p,column:(inside?98:93)-p.cameraX,facing:inside?3:2},path+d+(inside?'':'P'),!inside])
     else if(m.code===null||m.code===7&&x===95&&y>=35&&y<=38&&inside)todo.push([p,path+d,inside])
    }
   }
  })
  a.ok(path,'Walkable path to the original West coordinates')
  for(const d of path.slice(0,-1)){
   if(d==='P'){await hit('#ruinsPay');await p.waitForFunction(()=>!adventureLab.busy);continue}
   await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)])
   await p.waitForFunction(()=>!adventureLab.busy)
  }
  await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(path.at(-1))])
  return (path.match(/P/g)||[]).length
 }
 for(let visit=1;visit<=2;visit++){
  await enter()
  const before=await p.evaluate(()=>adventureLab.departure)
  const payments=await walk()
  await p.locator('#westElder').waitFor()
  const paused=await p.evaluate(()=>adventureLab.clock)
  await p.clock.runFor(2500)
  a.deepEqual(await p.evaluate(()=>adventureLab.clock),paused)
  const after=await p.evaluate(()=>adventureLab.departure)
  const gift=older&&visit===2?Math.max(2,before.charm):0
  a.deepEqual([after.westElderVisits,after.gold,after.seed,after.bag],
    [visit,before.gold-200*payments+gift,before.seed,before.bag])
  a.equal(after.westElderAffinity??0,older?visit:0)
  const lines=older?(visit===1?10:7):(visit===1?8:2)
  for(let i=0;i<lines;i++){
   const line=await p.locator('#westElderLine').textContent()
   a.ok(line.length>5&&!line.includes('%s'))
   if(gift&&i===3)a.ok(line.includes(String(gift)),line)
   await hit('#westElderNext')
  }
  a.ok(await p.locator('#westElder').isHidden())
  for(const dir of ['ArrowUp','ArrowDown']){
   await p.keyboard.press(dir)
   await p.waitForFunction(()=>!adventureLab.busy)
  }
  a.ok(await p.locator('#westElder').isHidden())
  a.equal(await p.evaluate(()=>adventureLab.departure.westElderVisits),visit)
  for(let i=0;i<140&&await p.locator('#adventureLab').isVisible();i++)await p.clock.runFor(2000)
  a.ok(await p.locator('#adventureLab').isHidden())
  a.equal((await p.evaluate(()=>current)).westElderVisits,visit)
 }
 const saved=await p.evaluate(()=>Journey.save(current))
 await p.reload();await hit('#resume');a.equal(await p.evaluate(()=>Journey.save(current)),saved)
 a.deepEqual(bad,[])
 console.log('Walked to the west elder chamber twice: '+(older?'older 10/7 lines and exact gift':'younger 8/2 lines')+'; timed return and reload matched.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
