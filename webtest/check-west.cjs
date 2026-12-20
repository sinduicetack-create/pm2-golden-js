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
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  const ordinary=process.argv.includes('--ordinary-loss')
  await p.tap(ordinary?'#new':'#lab')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  await p.clock.install()
  const go=async()=>{
   await p.tap('#adventureWest')
   await p.waitForFunction(()=>!!adventureLab?.map&&!adventureLab.busy)
   assert.equal(await p.getAttribute('#adventureCanvas','data-position'),'193,34')
   assert(await p.isVisible('#forestTalk')&&!await p.isChecked('#forestTalk')&&await p.isHidden('#forestObserve'))
   assert.equal(await p.evaluate(()=>adventureLab.map.region),'RPGW')
  }
  const east=async()=>{
   await p.tap('[data-walk=east]')
   await p.waitForFunction(()=>!adventureLab.busy)
  }
  const before=await p.evaluate(()=>Journey.save(current))
  await go()
  for(let x=194;x<=196;x++){
   await east()
   assert.equal(await p.getAttribute('#adventureCanvas','data-position'),x+',34')
  }
  await east()
  assert(await p.isVisible('#westExit'))
  await p.clock.runFor(8000)
  assert.equal(await p.getAttribute('#adventureCanvas','data-light'),'day')
  await p.tap('#westStay')
  await p.clock.runFor(96)
  assert.equal(await p.evaluate(()=>Journey.save(current)),before)
  await p.waitForFunction(()=>!adventureLab.busy)
  assert.equal(await p.getAttribute('#adventureCanvas','data-position'),'195,34')
  await east()
  await east()
  await p.tap('#westReturn')
  const log=()=>p.evaluate(()=>{
   const saved=Journey.load(localStorage.getItem('pm2-journey-v1')),last=saved.log.at(-1)
   return [last.region,last.returnedDay,last.homeDays,saved.queue[0].lo,Journey.save(saved)===Journey.save(current)]
  })
  assert.deepEqual(await log(),['west',3,9,13,true])
  console.log('West exit cancel, confirm and reload passed')
  await go()
  await p.clock.runFor(6800)
  await p.waitForFunction(()=>document.querySelector('#adventureCanvas').dataset.light==='night',null,{timeout:5000})
  for(let day=14;day<=22;day++){
   await p.clock.runFor(day===14?13200:19600)
   await p.waitForFunction(d=>adventureLab?.day===d,day,{timeout:5000})
  }
  await p.clock.runFor(6800)
  await p.waitForFunction(()=>!adventureLab)
  assert.deepEqual(await log(),['west',22,0,23,true])
  await go()
  // Derive the distant exit route from the supplied ISO. Replay via controls only.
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
     if(target==='ruins'&&d===2&&m.code===7&&x===96&&y>=35&&y<=38)return path+d
     if(target&&d===0&&m.code===7&&Expedition.westChest(x,y,v.facing,m.dx,m.dy,[])===target)return path+d
     if(!target&&m.code===7&&x===193&&y>=63&&y<=66)return path+d
     if(m.code===null||(m.code===7&&m.dx===1&&!m.dy&&x===192&&y>=63&&y<=66))q.push([v,path+d])
    }
   }
   throw Error('No route to desert exit')
  },target)
  await p.locator('[data-walk=west]').focus()
  for(const d of route){
   await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)])
   await p.waitForFunction(()=>!adventureLab.busy)
  }
  console.log('Target '+target+' with '+route.length+' arrow inputs',await p.getAttribute('#adventureCanvas','data-position'))
  }
  if(ordinary||process.argv.includes('--dragon-win')||process.argv.includes('--dragon-loss')){
   const trained=process.argv.includes('--dragon-win')
   if(trained){
    const {state}=require('../rng/guardian-trained-route.cjs')()
    const j=require('../rng/journey.cjs')
    await p.locator('#read').setInputFiles({name:'trained-lab.json',mimeType:'application/json',buffer:Buffer.from(j.save(state))})
    await p.waitForFunction(()=>current.date.year===1214)
    await go()
   }
   const gold=await p.evaluate(()=>adventureLab.departure.gold)
   await reach('ruins')
   await p.tap('#ruinsFight')
   assert.match(await p.textContent('#forestMeters'),/對手生命 245/)
   let hits=0
   while(await p.isVisible('#forestHit')&&hits<20){await p.tap('#forestHit');hits++}
   const result=await p.evaluate(()=>adventureLab.departure.expedition.lastBattle)
   assert.equal(result.status,trained?1:2)
   await p.tap('#forestContinue')
   if(trained){
    await p.clock.runFor(32)
    await p.waitForFunction(()=>!adventureLab.encounter&&!adventureLab.busy)
    assert.match(await p.getAttribute('#adventureCanvas','data-position'),/^93,/)
    await reach(1)
    assert.match(await p.textContent('#adventureStatus'),/龍之牙/)
    await p.tap('#adventureClose')
   }
   const read=()=>p.evaluate(()=>{
    const s=Journey.load(localStorage.getItem('pm2-journey-v1'))
    return [s.gold,s.bag??[],s.westDragonCleared??false,s.butler,Journey.save(s)===Journey.save(current)]
   })
   assert.deepEqual(await read(),trained?[gold+200,[16,28],true,0,true]:[gold,[],false,2,true])
   if(trained){
    await go()
    await reach('ruins')
    assert(await p.locator('#ruins').isHidden())
    await p.tap('[data-walk=west]');await p.waitForFunction(()=>!adventureLab.busy)
    assert.match(await p.getAttribute('#adventureCanvas','data-position'),/^95,/)
   }
   assert.deepEqual(bad,[])
   console.log('Dragon '+(trained?'victory, no toll, 200G + pill + fang, repeat entrance':'defeat, no toll, compulsory return')+'; '+hits+' attacks, strict replay')
   return
  }
  for(const id of [4,2,3]){
   await reach(id)
   assert.match(await p.textContent('#adventureStatus'),id===1?/龍之牙/:new RegExp([800,600,350][id-2]+'G'))
   await p.keyboard.press('ArrowUp')
   await p.waitForFunction(()=>!adventureLab.busy)
   assert.match(await p.textContent('#adventureStatus'),/已領過/)
  }
  await reach(0)
  assert(await p.isVisible('#westExit'))
  await p.tap('#westReturn')
  assert(await p.isVisible('#game'))
  assert(await p.evaluate(()=>Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1')))===Journey.save(current)))
  assert.deepEqual(await p.evaluate(()=>current.westChests),[4,2,3])
  assert.deepEqual(await p.evaluate(()=>[(current.bag??[]).filter(v=>v===28).length,current.log.at(-1).delta]),[0,1750])
  await go()
  const balance=await p.evaluate(()=>adventureLab.departure.gold)
  await reach('ruins')
  await p.tap('#ruinsLeave')
  await p.waitForFunction(()=>!adventureLab.busy)
  assert.match(await p.getAttribute('#adventureCanvas','data-position'),/^97,/)
  await p.tap('[data-walk=west]')
  await p.tap('#ruinsPay')
  await p.waitForFunction(()=>!adventureLab.busy)
  assert.match(await p.getAttribute('#adventureCanvas','data-position'),/^93,/)
  assert.equal(await p.evaluate(()=>adventureLab.departure.gold),balance-200)
  await reach(1)
  assert.match(await p.textContent('#adventureStatus'),/龍之牙/)
  await p.keyboard.press('ArrowUp')
  await p.waitForFunction(()=>!adventureLab.busy)
  assert.match(await p.textContent('#adventureStatus'),/已領過/)
  await p.tap('#adventureClose')
  assert.equal(await p.evaluate(()=>Journey.load(localStorage.getItem('pm2-journey-v1')).bag.filter(id=>id===28).length),1)
  assert.equal(await p.evaluate(()=>Journey.load(localStorage.getItem('pm2-journey-v1')).log.at(-1).delta),-200)
  console.log('Natural paid route: item 28, duplicate rejection and reload passed')
  await p.tap('#adventurePlan')
  await p.waitForFunction(()=>!!adventureLab?.map&&!adventureLab.busy)
  assert(await p.isVisible('#forestTalk'))
  assert.equal(await p.getAttribute('#adventureCanvas','data-position'),'4,60')
  assert.deepEqual(bad,[])
  console.log('Desert night, expiry and re-entry into forest passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
