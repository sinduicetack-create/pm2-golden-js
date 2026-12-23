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
  await p.tap('#lab')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  await p.clock.install()
  for(const [button,area,map,start,dir] of [['South','south','RPGS','61,6','south'],['North','north','RPGN1','101,71','north']]){
   await p.tap('#adventure'+button)
   await p.waitForFunction(()=>!!adventureLab?.map&&!adventureLab.busy,null,{timeout:5000})
   const pos=()=>p.getAttribute('#adventureCanvas','data-position')
   assert.equal(await pos(),start)
   assert.equal(await p.evaluate(()=>adventureLab.map.region),map)
   assert.equal(await p.isHidden('#forestTalk'),area==='north')
   assert(await p.isHidden('#forestObserve'))
   await p.tap('[data-walk='+dir+']')
   await p.waitForFunction(()=>!adventureLab.busy)
   console.log(area,start,await pos())
   assert.equal(await pos(),area==='south'?'61,7':'101,70')
   if(area==='south')await p.tap('#adventureClose')
   else{
    await p.clock.runFor(6800)
    await p.waitForFunction(()=>document.querySelector('#adventureCanvas').dataset.light==='night',null,{timeout:5000})
    for(let day=14;day<=22;day++){
     await p.clock.runFor(day===14?13200:19600)
     await p.waitForFunction(d=>adventureLab?.day===d,day,{timeout:5000})
    }
    await p.clock.runFor(6800)
    await p.waitForFunction(()=>!adventureLab)
   }
   assert.deepEqual(await p.evaluate(()=>{
    const saved=Journey.load(localStorage.getItem('pm2-journey-v1')),last=saved.log.at(-1)
    return [last.region,last.returnedDay,last.homeDays,saved.queue[0].lo,Journey.save(saved)===Journey.save(current)]
   }),area==='south'?['south',3,9,13,true]:['north',22,0,23,true])
  }
  assert.deepEqual(bad,[])
  console.log('Early return, expiry and reload passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
