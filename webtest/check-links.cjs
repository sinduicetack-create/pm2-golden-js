'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:390,height:850}})
  const bad=[]
  p.on('pageerror',e=>bad.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey.html')).href)
  await p.tap('#lab')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  await p.clock.install()
  await p.tap('#adventureSouth')
  await p.waitForFunction(()=>!!adventureLab?.map&&!adventureLab.busy)
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1000)))
  async function reach(target){
  const route=await p.evaluate(target=>{
   const {walker,map}=adventureLab,seen=new Set(),dirs=['north','south','west','east']
   const q=[[walker,'']]
   for(let i=0;i<q.length;i++){
    const [w,path]=q[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical].join()
    if(seen.has(key))continue
    seen.add(key)
    for(let d=0;d<4;d++){
     let m=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes)
     for(let n=0;m.forcedDirection!==null&&n<256;n++)
      m=Expedition.expeditionTerrainStep(m.state,dirs[m.forcedDirection],map.attributes)
     const v=m.state,x=v.cameraX+v.column,y=v.cameraY+v.row+2
     if(target==='guardian'&&m.code===7&&v.area===6&&y===69&&[16,17].includes(x))return path+d
     if(!(v.area===5&&target===4&&x<128)&&m.code===7&&(m.dx||m.dy)&&(target!=='guardian'&&(typeof target==='number'?Expedition.northLink(v.area,x,y)?.area===target:Expedition.regionalExit(v.area,x,y))))return path+d
     if(m.code===null||(m.code===7&&v.area===6&&y===94&&[16,17].includes(x))||(m.code===7&&v.area===5&&x===16&&y===33&&!m.dx&&m.dy))q.push([v,path+d])
    }
   }
   throw Error('No route to '+target+' from '+map.region)
  },target)
  await p.locator('[data-walk=west]').focus()
  for(const d of route){
   await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)])
   await p.waitForFunction(()=>!adventureLab.busy)
  }
  assert.doesNotMatch(await p.textContent('#adventureStatus'),/無法顯示|無法讀取/)
  console.log('Target '+target+' with '+route.length+' arrow inputs',await p.getAttribute('#adventureCanvas','data-position'))
  }
  const pos=()=>p.getAttribute('#adventureCanvas','data-position')
  const again=async(dir,expected)=>{
   await reach('exit')
   assert(await p.isVisible('#westExit'))
   await p.tap('#westStay')
   await p.waitForFunction(()=>!adventureLab.encounter&&!adventureLab.busy)
   assert.equal(await pos(),expected)
   await reach('exit')
   await p.tap('#westReturn')
   assert(await p.evaluate(area=>{
    const saved=Journey.load(localStorage.getItem('pm2-journey-v1'))
    return saved.log.at(-1).region===area&&Journey.save(saved)===Journey.save(current)
   },dir))
  }
  await again('south','61,2')
  await p.tap('#adventureNorth')
  await p.waitForFunction(()=>!!adventureLab?.map&&!adventureLab.busy)
  await reach(5)
  assert.equal(await p.evaluate(()=>adventureLab.map.region),'RPGN2')
  assert.match(await pos(),/,93$/)
  await p.keyboard.press('ArrowUp')
  await p.waitForFunction(()=>!adventureLab.busy)
  assert.match(await pos(),/,92$/)
  await reach(6)
  assert.equal(await p.evaluate(()=>adventureLab.map.region),'RPGN3')
  assert.equal(await pos(),'16,101')
  await p.keyboard.press('ArrowUp')
  await p.waitForFunction(()=>!adventureLab.busy)
  assert.equal(await pos(),'16,100')
  if(process.argv.includes('--guardian')){
   const before=await p.evaluate(()=>Journey.save(adventureLab.departure))
   await reach('guardian')
   assert(await p.isVisible('#northGuardian'))
   await p.tap('#northRun')
   await p.waitForFunction(()=>!adventureLab.busy&&!adventureLab.encounter)
   assert.equal(await p.evaluate(()=>adventureLab.map.region),'RPGN2')
   assert.equal(await p.evaluate(()=>Journey.save(adventureLab.departure)),before)
  }else await reach(5)
  assert.equal(await pos(),'16,0')
  await reach(4)
  assert.equal(await p.evaluate(()=>adventureLab.map.region),'RPGN1')
  assert.match(await pos(),/,0$/)
  await p.keyboard.press('ArrowUp')
  await p.waitForFunction(()=>!adventureLab.busy)
  assert.match(await pos(),/,0$/)
  await again('north','101,75')
  assert.deepEqual(bad,[])
  console.log('North round trip, exits and reload passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
