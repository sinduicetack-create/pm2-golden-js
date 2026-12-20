'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass Golden ISO')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  for(const lab of [false,true]){
   const p=await b.newPage({offline:true,viewport:{width:390,height:850},hasTouch:true})
   const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
   await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
   await p.tap(lab?'#lab':'#new')
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
   await p.waitForFunction(()=>document.querySelector('#tracks').options.length===31)
   await p.tap('#sceneAudio')
   await p.evaluate(()=>{while(current.date.month<9||current.phase==='plan')document.querySelector('#confirm').click()})
   assert.match(await p.locator('#date').textContent(),/1210 \/ 9 \/ 30/)
   assert(await p.evaluate(()=>music.paused))
   const track=async id=>p.waitForFunction(t=>sceneAudioStatus.textContent.endsWith(t)&&!music.paused&&music.currentTime>0.1,id)
   await p.tap('#continue');await p.tap('#enter')
   assert.match(await p.locator('#date').textContent(),/1210 \/ 10 \/ 1/)
   function sample(name){
    return p.locator('#festivalArt').evaluate((c,scene)=>{
     if(c.hidden||c.dataset.scene!==scene)throw Error('wrong festival art')
     const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
     let opaque=0,hash=1
     for(let i=0;i<d.length;i+=4){opaque+=d[i+3]===255;hash=(31*hash+d[i]+3*d[i+1]+5*d[i+2])|0}
     return [c.width,c.height,opaque,hash]
    },name)
   }
   await track('G06')
   await p.locator('#festivalArt').waitFor()
   const lobbyArt=await sample('lobby')
   assert.deepEqual(lobbyArt,[640,480,640*480,591376511])
   await p.tap('#festival-arena');await track('G22')
   await p.locator('#festivalArt').waitFor()
   const arenaArt=await sample('arena')
   assert.deepEqual(arenaArt,[640,480,640*480,-637667076])
   assert.notEqual(lobbyArt[3],arenaArt[3])
   const saved=await p.evaluate(()=>Journey.save(current))
   assert.equal(await p.evaluate(text=>Journey.save(Journey.load(text)),saved),saved)
   await p.tap('#festival-fight');await track('G23')
   await p.locator('#festivalArt').waitFor()
   const battleArt=await sample('battle')
   assert.deepEqual(battleArt.slice(0,3),[640,480,640*480])
   assert.notEqual(battleArt[3],8434050) // Original base without opponent.
   const firstID=await p.evaluate(()=>current.prompt.opponent)
   const portraitHashes=await p.evaluate(async id=>{
    const hash=d=>{let h=1;for(let i=0;i<d.length;i+=4)h=(31*h+d[i]+3*d[i+1]+5*d[i+2])|0;return h}
    const live=document.querySelector('#festivalArt').getContext('2d').getImageData(528,144,96,104)
    const full=await outfitDisc.festivalArt('battle',id,14)
    const older=new Uint8ClampedArray(96*104*4)
    for(let y=0;y<104;y++)older.set(full.rgba.subarray(((144+y)*640+528)*4,((144+y)*640+624)*4),y*96*4)
    const center=new Uint8ClampedArray(384*180*4)
    for(let y=0;y<180;y++)center.set(full.rgba.subarray(((94+y)*640+128)*4,((94+y)*640+512)*4),y*384*4)
    return [hash(live.data),hash(older),hash(center)]
   },firstID)
   assert.deepEqual(portraitHashes,[1137474141,-1903932357,-1175080812]) // Independent Pillow reference.
   const beforeIdle=await p.evaluate(()=>Journey.save(current))
   const seen=await p.locator('#festivalArt').evaluate(async c=>{
    const samples=new Map()
    for(let i=0;i<40&&samples.size<2;i++){
     samples.set(c.dataset.idleFrame,c.getContext('2d').getImageData(360,191,80,80).data.reduce((h,b)=>(31*h+b)|0,1))
     await new Promise(resolve=>setTimeout(resolve,25))
    }
    return [...samples.entries()]
   })
   assert.deepEqual(seen.map(([k])=>k).sort(),['0','1'])
   assert.notEqual(seen[0][1],seen[1][1])
   assert.equal(await p.evaluate(()=>Journey.save(current)),beforeIdle)
   assert(await p.evaluate(async id=>!(await outfitDisc.festivalArt('battle',id,10,1)).idle,firstID))
   assert.equal(await p.locator('#festivalArt').getAttribute('data-opponent'),String(firstID))
   assert.notEqual(battleArt[3],arenaArt[3])
   const firstRival=await p.evaluate(()=>Journey.martialNames[current.prompt.opponent])
   assert(firstRival && (await p.locator('body').textContent()).includes(firstRival))
   const rivals=new Set([firstID])
   for(let i=0;i<60&&await p.locator('#hit').count();i++){
    await p.tap('#hit')
    const now=await p.evaluate(()=>current.prompt?.opponent)
    if(now&&!rivals.has(now)){
     await p.waitForFunction(id=>{const c=document.querySelector('#festivalArt');return !c.hidden&&c.dataset.opponent===String(id)},now)
     assert.notEqual((await sample('battle'))[3],battleArt[3])
     rivals.add(now)
    }
   }
   assert.equal(rivals.size,lab?4:1)
   assert(await p.locator('#return').isVisible())
   assert.equal(await p.locator('#festivalArt').isVisible(),false)
   assert(await p.evaluate(()=>music.paused))
   const data=await p.evaluate(()=>current.awards.at(-1))
   assert(lab?data.place===1:data.wins===0)
   assert.equal(data.champion===1,lab)
   assert.notEqual(data.champion,data.runnerUp)
   assert.equal(data.bouts.length,lab?4:1)
   assert(data.bouts.every(({won,bonus})=>won===lab&&(!lab?bonus===0:bonus>0)))
   assert.equal(data.bonus,lab?3000:0)
   assert.equal(data.delta,data.bouts.reduce((sum,b)=>sum+b.bonus,0)+data.bonus)
   const resultText=await p.locator('body').textContent()
   assert(resultText.includes(firstRival))
   assert(resultText.includes(lab?'名次獎金 3000 G':'名次獎金 0 G'))
   const postSave=await p.evaluate(()=>Journey.save(current))
   const replay=await p.evaluate(save=>Journey.load(save).awards.at(-1),postSave)
   assert.deepEqual(replay,data)
   await p.tap('#return');await track('G06')
   assert.match(await p.locator('#date').textContent(),/1210 \/ 10 \/ 31/)
   assert.deepEqual(bad,[])
   console.log(lab?'Champion':'First-round loss','G06/G22/G23, result and return passed')
   await p.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
