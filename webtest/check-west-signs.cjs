'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible')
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
 await hit('#adventureWest');await p.waitForFunction(()=>adventureLab?.map&&!adventureLab.busy)
 const before=await p.evaluate(()=>Journey.save(adventureLab.departure)),names=await p.evaluate(()=>outfitDisc.westSignsReader())
 const seen=[]
 for(let i=0;i<6;i++){
  const next=await p.evaluate(seen=>{
   const {map,walker}=adventureLab,dirs=['north','south','west','east'],visited=new Set(),todo=[[walker,'']]
   for(let i=0;i<todo.length;i++){
    const [w,path]=todo[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical].join(',')
    if(visited.has(key))continue;visited.add(key)
    for(let d=0;d<4;d++){
     let m=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes)
     for(let n=0;m.forcedDirection!==null&&n<256;n++)m=Expedition.expeditionTerrainStep(m.state,dirs[m.forcedDirection],map.attributes)
     if(m.forcedDirection!==null)continue
     const sign=m.code===7?Expedition.westSign(m.state,m.dx,m.dy):null
     if(sign&&!seen.includes(sign.sign))return {path:path+d,...sign}
     if(m.code===null)todo.push([m.state,path+d])
    }
   }
  },seen)
  if(!next)break
  for(const n of next.path){
   await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(n)])
   await p.waitForFunction(()=>!adventureLab.busy)
  }
  a.equal(await p.locator('#adventureStatus').textContent(),names[next.sign-1])
  a.equal(await p.evaluate(()=>adventureLab.walker.cameraY+adventureLab.walker.row+2),next.state.cameraY+next.state.row+2)
  a.equal(await p.evaluate(()=>Journey.save(adventureLab.departure)),before)
  seen.push(next.sign)
 }
 a.deepEqual(seen.slice().sort(),[1,2,3,4,5,6])
 console.log('Original West signs read on foot:',seen)
 for(let i=0;i<140&&await p.locator('#adventureLab').isVisible();i++)await p.clock.runFor(2000)
 a.ok(await p.locator('#adventureLab').isHidden())
 a.equal((await p.evaluate(()=>current)).log.at(-1).region,'west')
 const saved=await p.evaluate(()=>Journey.save(current))
 await p.reload();await hit('#resume');a.equal(await p.evaluate(()=>Journey.save(current)),saved)
 a.deepEqual(bad,[])
 console.log('Read original West signs without mutating trip:',seen)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
