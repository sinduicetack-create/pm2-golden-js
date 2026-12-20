'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:390,height:850}})
  const bad=[]
  p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey.html')).href)
  await p.tap('#lab')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc);await p.clock.install()
  await p.tap('#adventureSouth')
  await p.waitForFunction(()=>!!adventureLab?.map&&!adventureLab.busy)
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1000)))
  const initial=await p.evaluate(()=>Journey.save(current))
  async function walk(id){
   const route=await p.evaluate(id=>{
    const {walker,map}=adventureLab,seen=new Set(),dirs=['north','south','west','east']
    const q=[[walker,'']]
    for(let i=0;i<q.length;i++){
     const [w,path]=q[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical].join()
     if(seen.has(key))continue
     seen.add(key)
     for(let d=0;d<4;d++){
      let r=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes)
      for(let n=0;r.forcedDirection!==null&&n<256;n++)
       r=Expedition.expeditionTerrainStep(r.state,dirs[r.forcedDirection],map.attributes)
      const v=r.state,x=v.cameraX+v.column,y=v.cameraY+v.row+2
      if(r.code===7&&Expedition.southChest(x,y,v.facing,r.dx,r.dy)===id)return path+d
      const current=r.code===7?Expedition.southCurrent(v):null
      if(current)q.push([current,path+d])
      else if(r.code===null)q.push([v,path+d])
     }
    }
    return null
   },id)
   if(route==null)return false
   await p.locator('[data-walk=west]').focus()
   for(const d of route){
    await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)])
    await p.waitForFunction(()=>!adventureLab.busy)
   }
   console.log('South chest '+id+': '+route.length+' directional inputs')
   return true
  }
  const ids=[]
  for(const id of [1,2,3]){
   if(!await walk(id)){console.log('No route without unsupported terrain event:',id);continue}
   ids.push(id);assert.match(await p.textContent('#adventureStatus'),/寶箱/)
  }
  assert.deepEqual(ids,[1,2,3])
  assert.equal(await p.evaluate(()=>Journey.save(current)),initial)
  await p.tap('#adventureClose');await p.tap('#resume')
  assert.deepEqual(await p.evaluate(()=>{
   const s=Journey.load(localStorage.getItem('pm2-journey-v1'))
   return [s.gold,s.bag,s.southChests,s.log.at(-1).delta,Journey.save(s)===Journey.save(current)]
  }),[770,[26,42],[1,2,3],300,true])
  assert.deepEqual(bad,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
