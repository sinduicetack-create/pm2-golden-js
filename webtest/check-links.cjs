'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const standard=process.argv.includes('--standard-win'),visible=process.argv.includes('--visible')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850},reducedMotion:standard?'reduce':'no-preference'})
  const hit=selector=>p.locator(selector)[visible?'click':'tap']()
  const bad=[]
  p.on('pageerror',e=>bad.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,standard?'Journey.html':'Journey-QA.html')).href)
  const trained=standard||process.argv.includes('--trained-win')
  if(trained){
   const build=require('../rng/guardian-trained-route.cjs'),Journey=require('../rng/journey.cjs')
   const {state,periods,steps}=standard?build.standard():build()
   console.log('Fixture via '+(steps??periods)+' normal action steps, lab='+state.lab)
   await p.locator('#read').setInputFiles({name:'guardian-career.json',mimeType:'application/json',buffer:Buffer.from(Journey.save(state))})
   await p.waitForFunction(year=>current?.date.year===year,state.date.year)
  }else await hit('#lab')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  await p.clock.install()
  if(!trained){
   await hit('#adventureSouth')
   await p.waitForFunction(()=>!!adventureLab?.map&&!adventureLab.busy)
  }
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
     if(target==='blessing-gate'&&v.area===5&&x===16&&y===33&&m.code===7&&m.dy===-1)return path+d
     if(target==='bridge'&&v.area===6&&y===94&&[16,17].includes(x)&&m.code===7)return path+d
     if(target==='stairs'&&v.area===6&&y===33&&[17,18].includes(x)&&m.code===7)return path+d
     if(target==='blessing'&&v.area===6&&x===17&&y===23&&m.code===7)return path+d
     if(target==='guardian'&&m.code===7&&v.area===6&&y===69&&[16,17].includes(x))return path+d
     if(!(v.area===5&&target===4&&x<128)&&m.code===7&&(m.dx||m.dy)&&(target!=='guardian'&&(typeof target==='number'?Expedition.northLink(v.area,x,y)?.area===target:Expedition.regionalExit(v.area,x,y))))return path+d
     if(m.code===null||((target==='blessing'||target==='bridge')&&v.area===6&&[69,33].includes(y)&&m.code===7)||(m.code===7&&v.area===6&&y===94&&[16,17].includes(x))||(m.code===7&&v.area===5&&x===16&&y===33&&!m.dx&&m.dy))q.push([v,path+d])
    }
   }
   throw Error('No route to '+target+' from '+map.region)
  },target)
  await p.locator('[data-walk=west]').focus()
  for(const d of route){
   await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)])
   await p.waitForFunction(()=>!adventureLab.busy||document.querySelector('#northScene').open)
   if(standard&&await p.locator('#northScene').isVisible()){
    const kind=await p.locator('#northScene').getAttribute('data-kind')
    for(let i=0;i<(kind==='stairs'?5:1);i++){
     await p.waitForFunction(i=>document.querySelector('#northScene').open&&Number(document.querySelector('#northScene').dataset.cue)===i,i)
     assert.ok((await p.locator('#northSceneLine').textContent()).trim())
     await hit('#northSceneNext')
    }
    await p.waitForFunction(()=>!adventureLab.busy&&!document.querySelector('#northScene').open)
   }
  }
  assert.doesNotMatch(await p.textContent('#adventureStatus'),/無法顯示|無法讀取/)
  console.log('Target '+target+' with '+route.length+' arrow inputs',await p.getAttribute('#adventureCanvas','data-position'))
  }
  const pos=()=>p.getAttribute('#adventureCanvas','data-position')
  const again=async(dir,expected)=>{
   await reach('exit')
   assert(await p.isVisible('#westExit'))
   await hit('#westStay')
   await p.waitForFunction(()=>!adventureLab.encounter&&!adventureLab.busy)
   assert.equal(await pos(),expected)
   await reach('exit')
   await hit('#westReturn')
   assert(await p.evaluate(area=>{
    const saved=Journey.load(localStorage.getItem('pm2-journey-v1'))
    return saved.log.at(-1).region===area&&Journey.save(saved)===Journey.save(current)
   },dir))
  }
  if(!trained)await again('south','61,2')
  await hit('#adventureNorth')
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
  if(trained){
   const before=await p.evaluate(()=>({stats:current.temperament,sin:current.sin??0,old:Journey.save(current)}))
   await reach('guardian')
   await hit('#northFight')
   let hits=0
   while(await p.isVisible('#forestHit')&&hits<60){await hit('#forestHit');hits++}
   assert.equal(hits,standard?11:12)
   assert.equal(await p.evaluate(()=>adventureLab.departure.expedition.lastBattle.status),1)
   await hit('#forestContinue')
   await p.waitForFunction(()=>!adventureLab.encounter&&!adventureLab.busy)
   assert.equal(await pos(),'16,68')
   await reach('blessing')
   await reach('stairs')
   assert.equal(await pos(),'16,66')
   assert.match(await p.textContent('#adventureStatus'),/階梯消失/)
   assert.equal(await p.evaluate(()=>adventureLab.map.attributes[33*40+17]),0)
   await reach('bridge')
   assert.equal(await pos(),'16,93')
   assert.match(await p.textContent('#adventureStatus'),/冰橋已消失/)
   assert.deepEqual(await p.evaluate(()=>{
    const m=adventureLab.map
    return [m.tiles[69*40+16],m.tiles[75*40+17],m.tiles[76*40+16],m.attributes[76*40+16]]
   }),[0x56,0xb7,1,0])
   assert.equal(await p.evaluate(()=>localStorage.getItem('pm2-journey-v1')),before.old)
   await reach(5);await reach(4);await reach('exit');await hit('#westReturn')
   await hit('#resume')
   assert.deepEqual(await p.evaluate(()=>{
    const s=Journey.load(localStorage.getItem('pm2-journey-v1'))
    return [s.temperament,(s.sin??0),s.guardianCleared,s.bag.filter(id=>id===9).length,s.northBlessing,s.northStairsSeen,s.northBridgeGone,Journey.save(s)===Journey.save(current)]
   }),[before.stats+100,before.sin+3,true,1,'temperament',true,true,true])
   await hit('#adventureNorth');await p.waitForFunction(()=>!!adventureLab?.map&&!adventureLab.busy)
   await reach(5)
   await reach('blessing-gate')
   assert.equal(await pos(),'16,34')
   assert.match(await p.textContent('#adventureStatus'),/此行無法再進入/)
   if(standard){await reach(4);await reach('exit');await hit('#westReturn')}
   else await hit('#adventureClose')
   assert.equal(await p.evaluate(()=>current.bag.filter(id=>id===9).length),1)
   assert.deepEqual(bad,[])
   console.log((standard?'Standard new game':'Trained lab career')+' beats guardian: '+hits+' attacks; blessing, relic, native stair and bridge, return, strict replay, and next-trip gate verified.')
   return
  }
  if(process.argv.includes('--synthetic-win')){
   // Test-only stats in the pending trip. Never return or save this synthetic run.
   const original=await p.evaluate(()=>localStorage.getItem('pm2-journey-v1'))
   await reach('guardian')
   const old=await p.evaluate(()=>{
    const d=adventureLab.departure
    Object.assign(d,{stamina:500,fightHidden:260,swordHidden:320,defenseHidden:180})
    return d.temperament
   })
   await hit('#northFight')
   for(let n=0;n<60&&await p.isVisible('#forestHit');n++)await hit('#forestHit')
   assert.match(await p.textContent('#forestCombatLog'),/擊倒武神/)
   await hit('#forestContinue')
   await p.waitForFunction(()=>!adventureLab.encounter&&!adventureLab.busy)
   assert.equal(await pos(),'16,68')
   await reach('blessing')
   assert.deepEqual(await p.evaluate(()=>{
    const d=adventureLab.departure
    return [d.temperament,d.bag,d.sin,d.northBlessing]
   }),[old+100,[9],3,'temperament'])
   assert.equal(await p.evaluate(()=>localStorage.getItem('pm2-journey-v1')),original)
   assert.deepEqual(bad,[])
   console.log('Synthetic stats only: guardian victory and blessing; no save')
   return
  }
  if(process.argv.includes('--fight')||process.argv.includes('--talk')){
   await reach('guardian')
   const talk=process.argv.includes('--talk')
   await hit(talk?'#northTalk':'#northFight')
   await p.waitForSelector('#forestDialog[open]',{timeout:4000})
   assert.match(await p.textContent('#forestMeters'),/對手生命 780/)
   await p.keyboard.press('Escape')
   assert(await p.isVisible('#forestDialog'))
   await hit(talk?'#forestSpell':'#forestHit')
   assert.match(await p.textContent('#forestCombatLog'),/戰倒/)
   await hit('#forestContinue')
   await p.waitForSelector('#game',{timeout:4000})
   assert.deepEqual(await p.evaluate(()=>{
    const saved=Journey.load(localStorage.getItem('pm2-journey-v1')),last=saved.log.at(-1)
    return [last.region,last.returnedDay,saved.butler,!!saved.guardianCleared,Journey.save(saved)===Journey.save(current)]
   }),['north',13,2,false,true])
   assert.deepEqual(bad,[])
   console.log('Guardian defeat, return and reload passed',talk?'talk/spell':'fight/hit')
   return
  }
  if(process.argv.includes('--guardian')){
   const before=await p.evaluate(()=>Journey.save(adventureLab.departure))
   await reach('guardian')
   assert(await p.isVisible('#northGuardian'))
   await hit('#northRun')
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
