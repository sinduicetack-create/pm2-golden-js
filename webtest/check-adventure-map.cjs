'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass Golden ISO')
const expected={
 RPGE:[200,100,2123997360,-1156702294,1586457187], RPGW:[200,100,1603982408,-895831170,-1105916349],
 RPGS:[160,160,-2087680825,-1517296999,-1649631576], RPGN1:[160,80,-1916572447,199543136,629116079],
 RPGN2:[160,96,-1302718198,1745908917,-610710102], RPGN3:[40,104,783227361,471087234,-979535871]
}
const locations={
 RPGE:[0,50,1712359418],RPGW:[172,26,-1363213993],RPGS:[48,0,-2022043209],
 RPGN1:[88,56,1379349062],RPGN2:[0,0,-1725060575],RPGN3:[0,0,-484143219]
}
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:390,height:850}})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  // Keep this test independent from any existing personal browser progress.
  await p.tap('#lab')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  const result=await p.evaluate(async locations=>{
   const before=Journey.save(current)
   const hash=words=>words.reduce((h,w)=>(31*h+w)|0,1)
   const data={}
   for(const [r,[x,y]] of Object.entries(locations)){
    const {width,height,tiles,masks,attributes}=await outfitDisc.adventureMap(r)
    if(tiles.length!==width*height||masks.length!==tiles.length||attributes.length!==tiles.length)throw Error('Incorrect map layer length')
    const view=await outfitDisc.adventureView(r,x,y)
    if(view.width!==448||view.height!==384)throw Error('Incorrect expedition viewport size')
    data[r]=[width,height,hash(attributes),hash(tiles),hash(masks),hash(view.rgba)]
   }
   for(const bad of ['RPGN4','../PM2WIN.EXE','__proto__']){
    if((await outfitDisc.adventureMap(bad))!==null)throw Error('Unexpected expedition map alias')
   }
   const [day,night,northDay,northNight]=await Promise.all([
    outfitDisc.adventureView('RPGE',0,50),outfitDisc.adventureView('RPGE',0,50,null,true),
    outfitDisc.adventureView('RPGN3',0,0),outfitDisc.adventureView('RPGN3',0,0,null,true)
   ])
   if(hash(day.rgba)===hash(night.rgba)||hash(northDay.rgba)!==hash(northNight.rgba))throw Error('Incorrect original expedition palette selection')
   const east=await outfitDisc.adventureMap('RPGE')
   let walker=Expedition.beginExpedition('RPGE')
   const route=['east','east','east','east','east','east','north','north','west','south']
   for(const dir of route){
    const result=Expedition.expeditionTerrainStep(walker,dir,east.attributes)
    if(!result.dx&&!result.dy||result.code!==null)throw Error('Ordinary woodland path did not match')
    walker=result.state
   }
   if(walker.cameraX+walker.column!==9||walker.cameraY+walker.row!==59)throw Error('Incorrect expedition route destination')
   if(before!==Journey.save(current))throw Error('Read-only map load changed gameplay')
   return data
  },locations)
  assert.deepEqual(result,Object.fromEntries(Object.entries(expected).map(([key,values])=>[key,[...values,locations[key][2]]])))
  await p.clock.install()
  const beforeLab=await p.evaluate(()=>Journey.save(current))
  await p.tap('#adventureOpen')
  const here=position=>p.waitForFunction(v=>document.querySelector('#adventureCanvas').dataset.position===v,position)
  await here('4,60')
  assert(await p.locator('#game').isHidden())
  const welcome=await p.evaluate(async ()=>{
   const c=document.querySelector('#adventureCanvas'),live=c.getContext('2d').getImageData(64,160,32,48).data
   const raw=await outfitDisc.adventureView('RPGE',0,50)
   let changed=0
   for(let y=0;y<48;y++)for(let x=0;x<32;x++){
    const o=(y*32+x)*4,b=((160+y)*448+64+x)*4
    if(live[o]!==raw.rgba[b]||live[o+1]!==raw.rgba[b+1]||live[o+2]!==raw.rgba[b+2])changed++
   }
   return changed
  })
  assert(welcome>30)
  const checked=await p.evaluate(()=>{
   const names=new Set()
   for(let id=1;id<=9;id++)for(let phase=1;phase<=4;phase++)for(let action=0;action<2;action++)for(let roll=1;roll<=3;roll++){
    const v=adventureLab.readEncounter(id,phase,action,roll)
    if(!v.name||!v.intro||!v.reply||!v.response||v.buttons.length!==3||JSON.stringify(v).includes('%s'))throw Error('Invalid local encounter text')
    names.add(v.name)
   }
   return names.size
  })
  assert.equal(checked,9)
  await p.tap('#forestTalk')
  for(const [id,button] of [[1,'forestGreet'],[2,'forestIgnore']]){
   await p.evaluate(id=>{
    const rolls=[99,1,id,2]
    adventureLab.clock.encounter=-1
    adventureLab.probe.draw=()=>rolls.shift()
   },id)
   await p.clock.runFor(96)
   assert(await p.isVisible('#forestDialog'))
   assert(await p.isDisabled('#forestAttack'))
   assert(await p.evaluate(()=>document.querySelector('#forestDialog').scrollWidth<=document.querySelector('#forestDialog').clientWidth))
   const light=await p.evaluate(()=>adventureLab.clock.light)
   await p.keyboard.press('ArrowRight')
   await p.clock.runFor(8000)
   assert.equal(await p.evaluate(()=>adventureLab.clock.light),light)
   await here('4,60')
   await p.tap('#'+button)
   assert(await p.isVisible('#forestReply'))
   assert(await p.evaluate(({id,button})=>{
    const r=adventureLab.readEncounter(id,1,button==='forestGreet'?0:1,2)
    return document.querySelector('#forestPerson').textContent===r.name&&document.querySelector('#forestReply').textContent.endsWith(r.reply)
   },{id,button}))
   await p.tap('#forestBack')
   await p.clock.runFor(60)
   assert.equal(await p.evaluate(()=>!!adventureLab.encounter),false)
   assert.equal(await p.evaluate(()=>Journey.save(current)),beforeLab)
  }
  await p.tap('#forestTalk')
  await p.locator('[data-walk=east]').focus()
  await p.keyboard.press('ArrowRight');await here('5,60')
  await p.tap('[data-walk=east]');await here('6,60')
  await p.tap('[data-walk=north]');await p.waitForFunction(()=>!adventureLab.busy);await here('6,59')
  assert.equal(await p.locator('#adventureCanvas').getAttribute('data-light'),'day')
  const snapshot=()=>p.locator('#adventureCanvas').evaluate(c=>c.getContext('2d').getImageData(0,0,144,144).data.reduce((h,b)=>(31*h+b)|0,1))
  const dayPixels=await snapshot()
  await p.clock.runFor(6800)
  await p.waitForFunction(()=>document.querySelector('#adventureCanvas').dataset.light==='night')
  assert.notEqual(await snapshot(),dayPixels)
  await here('6,59') // Time does not move the daughter.
  await p.clock.runFor(13100)
  await p.waitForFunction(()=>document.querySelector('#adventureCanvas').dataset.light==='day')
  assert.equal(await snapshot(),dayPixels)
  await p.tap('#adventureClose')
  assert(await p.locator('#adventureLab').isHidden())
  assert(await p.locator('#game').isVisible())
  assert.equal(await p.evaluate(()=>Journey.save(current)),beforeLab)
  await p.clock.runFor(1000)
  assert(await p.locator('#adventureLab').isHidden())
  await p.tap('#adventurePlan')
  await here('4,60')
  assert.equal(await p.locator('#adventureDate').textContent(),'1 月 3 日')
  assert.equal(await p.evaluate(()=>Journey.save(current)),beforeLab)
  await p.tap('#forestObserve')
  await p.evaluate(()=>{adventureLab.clock.encounter=-1;adventureLab.probe.draw=()=>1})
  await p.clock.runFor(96)
  assert.match(await p.textContent('#forestSignal'),/計時回傳 1/)
  await p.evaluate(()=>{
   const rolls=[99,1,1]
   adventureLab.clock.encounter=-1
   adventureLab.probe.draw=()=>rolls.shift()
  })
  await p.clock.runFor(96)
  assert.match(await p.textContent('#forestSignal'),/對手 #1 · 分派碼 0x88/)
  await p.evaluate(()=>{adventureLab.clock.encounter=500;adventureLab.probe.steps=79;adventureLab.probe.draw=n=>n})
  await p.tap('[data-walk=east]');await here('5,60')
  await p.clock.runFor(96)
  assert.match(await p.textContent('#forestSignal'),/方向計數 80/)
  assert.equal(await p.evaluate(()=>Journey.save(current)),beforeLab)
  await p.tap('#forestObserve')
  await p.tap('#forestObserve')
  // Walk both routes through the keyboard handler. No writes to the walker.
  const shared='s4 e1 s1 e5 s1 e9 s4 e7 n1 e2 n1 e1 n1 e1 n23 e1 n8 e1 n4 e1 n3 e1 n2 e2 n1 e3 n1 e2 n1'
  async function follow(route){
   await p.locator('[data-walk=north]').focus()
   let count=0
   for(const token of route.split(' ')){
    const key=({n:'ArrowUp',s:'ArrowDown',e:'ArrowRight',w:'ArrowLeft'})[token[0]]
    for(let i=0;i<Number(token.slice(1));i++){
     await p.keyboard.press(key)
     await p.waitForFunction(()=>!adventureLab.busy)
     count++
    }
   }
   return count
  }
  const initialGold=await p.evaluate(()=>adventureLab.departure.gold)
  const first=1+await follow('e45 '+shared+' n1 e33 s1 e2 s1 e5 s1 e2 s1 e1 s1 e1 s4 w1 s1 w2 s2 w9')
  await here('103,54')
  const endFirst=await follow('e6 n1')
  console.log('220G route inputs',first+endFirst)
  assert.match(await p.textContent('#adventureStatus'),/220G/)
  await p.tap('[data-walk=north]');await p.waitForFunction(()=>!adventureLab.busy)
  assert.equal(await p.evaluate(()=>adventureLab.departure.gold),initialGold+220)
  assert.equal(await p.evaluate(()=>Journey.save(current)),beforeLab)
  await p.clock.runFor(20200)
  await p.waitForFunction(()=>document.querySelector('#adventureDate').textContent==='1 月 4 日')
  await p.tap('#adventureClose')
  assert(await p.locator('#game').isVisible())
  const after=await p.evaluate(()=>({date:current.date,next:current.queue[0],log:current.log.at(-1),
   reloaded:Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1')))===Journey.save(current)}))
  assert.equal(after.date.day,12)
  assert.equal(after.next.lo,13)
  assert.equal(after.log.returnedDay,4)
  assert.equal(after.log.homeDays,8)
  assert(after.reloaded)
  await p.tap('#adventurePlan')
  await here('4,60')
  assert.equal(await p.isChecked('#forestObserve'),false)
  await p.tap('#forestObserve')
  const second=await follow('e46 '+shared+' s1 w14 n1 w3 s2 w7 n1 w1 n3 w20 s1 w1 s14 e1 s1 e1 s1 e1 s1 e8 s8 w13 s1 w8 n4 w2 n1')
  console.log('250G route inputs',second)
  assert.match(await p.textContent('#adventureStatus'),/250G/)
  await follow('n1')
  assert.match(await p.textContent('#adventureStatus'),/已領過/)
  assert.equal(await p.evaluate(()=>adventureLab.departure.gold),initialGold+470)
  await follow('e2 n1')
  assert.match(await p.textContent('#adventureStatus'),/古代的牛奶/)
  await follow('n1')
  assert.match(await p.textContent('#adventureStatus'),/已領過/)
  for(let day=13;day<22;day++){
   await p.clock.runFor(19600)
   await p.waitForFunction(d=>document.querySelector('#adventureDate').textContent.includes(' '+d+' '),day+1)
  }
  await p.clock.runFor(6800)
  await p.waitForFunction(()=>document.querySelector('#adventureLab').hidden)
  assert.deepEqual(await p.evaluate(()=>[current.date.day,current.log.at(-1).returnedDay,current.log.at(-1).homeDays,current.queue[0].lo]),[22,22,0,23])
  assert.deepEqual(await p.evaluate(()=>{
   const s=Journey.load(localStorage.getItem('pm2-journey-v1'))
   return [s.gold,s.eastChests,s.log.at(-1).delta,s.bag.filter(id=>id===104).length]
  }),[initialGold+470,[1,3,2],250,1])
  // Trigger one ordinary encounter without altering the daughter's attributes.
  const preFight=await p.evaluate(()=>Journey.save(current))
  await p.tap('#adventurePlan');await here('4,60')
  await p.tap('#forestTalk')
  await p.evaluate(()=>{
   const rolls=[99,1,1,2,3]
   adventureLab.clock.encounter=-1
   adventureLab.probe.draw=()=>rolls.shift()
  })
  await p.clock.runFor(96)
  assert(await p.isEnabled('#forestAttack'))
  await p.tap('#forestAttack')
  assert(await p.isVisible('#forestCombat'))
  const fightLight=await p.evaluate(()=>adventureLab.clock.light)
  await p.keyboard.press('Escape');await p.keyboard.press('ArrowRight')
  await p.clock.runFor(1024)
  assert(await p.isVisible('#forestDialog'));await here('4,60')
  assert.equal(await p.evaluate(()=>adventureLab.clock.light),fightLight)
  assert.equal(await p.evaluate(()=>Journey.save(current)),preFight)
  let moves=0
  while(await p.isVisible('#forestHit')&&moves<20){
   const spell=await p.isEnabled('#forestSpell')
   await p.tap(spell?'#forestSpell':'#forestHit')
   moves++
  }
  assert(moves>0)
  assert(await p.isVisible('#forestContinue'))
  const terminal=await p.evaluate(()=>adventureLab.departure.expedition.lastBattle.status)
  await p.tap('#forestContinue')
  if(terminal===2)assert(await p.locator('#adventureLab').isHidden())
  else{
   await p.clock.runFor(96)
   assert(await p.locator('#forestDialog').isHidden())
   await p.tap('#adventureClose')
  }
  assert.equal(await p.evaluate(()=>current.attackCount),1)
  assert(await p.evaluate(()=>Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1')))===Journey.save(current)))
  console.log('Forest combat: '+moves+' turns, terminal '+terminal+', modal and persisted return verified.')
  // A separate synthetic fixture tests physical victory, loot and resuming the map.
  await p.evaluate(()=>run(()=>Journey.create('QA',true)))
  const preWin=await p.evaluate(()=>Journey.save(current))
  await p.tap('#adventurePlan');await here('4,60')
  await p.tap('#forestTalk')
  await p.evaluate(()=>{
   Object.assign(adventureLab.departure,{fightHidden:200,swordHidden:250,defenseHidden:80})
   const rolls=[99,1,5,2,3]
   adventureLab.clock.encounter=-1
   adventureLab.probe.draw=()=>rolls.shift()
  })
  await p.clock.runFor(96)
  await p.tap('#forestAttack')
  await p.tap('#forestHit')
  assert.deepEqual(await p.evaluate(()=>adventureLab.departure.expedition.lastBattle),{status:1,delta:502,item:19,turn:0})
  assert.match(await p.textContent('#forestCombatLog'),/502G/)
  await p.tap('#forestContinue')
  await p.clock.runFor(96)
  assert(await p.locator('#forestDialog').isHidden())
  await p.tap('[data-walk=east]');await here('5,60')
  assert.equal(await p.evaluate(()=>Journey.save(current)),preWin)
  assert.equal(await p.evaluate(()=>adventureLab.departure.bag.filter(id=>id===19).length),1)
  console.log('Synthetic QA: physical victory, 502G/item 19 awarded once, and map input resumed.')
  // Buy via street UI and prove cancel/reload there before using the test injury.
  await p.evaluate(()=>run(()=>Journey.create('QA',true)))
  await p.tap('#town');await p.tap('#market')
  const pillOffer='[id="market-offer:16"]',bombOffer='[id="market-offer:17"]'
  await p.tap(pillOffer)
  assert.match(await p.textContent('#date'),/500 G/)
  await p.tap('#back')
  assert.match(await p.textContent('#date'),/500 G/)
  for(const a of [pillOffer,bombOffer,pillOffer]){
   await p.tap(a);await p.tap('#market-confirm')
  }
  assert.match(await p.textContent('#date'),/340 G/)
  await p.tap('#resume')
  assert.deepEqual(await p.evaluate(()=>current.bag),[16,17,16])
  await p.tap('#back');await p.tap('#back')
  await p.tap('#adventurePlan');await here('4,60')
  await p.tap('#forestTalk')
  await p.evaluate(()=>{
   const walk=adventureLab,rolls=[99,1,1,2,3]
   Object.assign(walk.departure,{fightHidden:200,defenseHidden:80})
   walk.departure.expedition.vitals={maxHp:50,maxMp:17,hp:5,mp:17,resolve:700}
   walk.clock.encounter=-1
   walk.probe.draw=()=>rolls.shift()
  })
  await p.clock.runFor(96)
  await p.tap('#forestAttack')
  assert.match(await p.textContent('#forestPill'),/2/)
  await p.tap('#forestPill')
  assert.match(await p.textContent('#forestCombatLog'),/回復/)
  assert.deepEqual(await p.evaluate(()=>adventureLab.departure.bag),[17,16])
  assert(await p.evaluate(()=>adventureLab.departure.expedition.battle.hero.hp>5))
  assert.deepEqual(await p.evaluate(()=>current.bag),[16,17,16])
  console.log('Street purchase/cancel/reload plus synthetic injury QA: only one pill used, and permanent save unchanged until home.')
  // Purchase and equip through the browser before the expedition; no stat injection.
  await p.evaluate(()=>run(()=>Journey.create('QA',true)))
  for(const a of ['town','arms','buy1','buy11','back','back','gear1','gear11'])await p.tap('#'+a)
  await p.tap('#adventurePlan');await here('4,60')
  await p.tap('#forestTalk')
  await p.evaluate(()=>{
   const rolls=[99,1,1,2,3]
   adventureLab.clock.encounter=-1
   adventureLab.probe.draw=()=>rolls.shift()
  })
  await p.clock.runFor(96)
  await p.tap('#forestAttack')
  assert.deepEqual(await p.evaluate(()=>{
   const h=adventureLab.departure.expedition.battle.hero
   return [h.attack-current.swordHidden,h.defence-(current.defenseHidden??0),h.critical]
  }),[3,8,3])
  await p.tap('#forestSpell')
  await p.tap('#forestContinue')
  assert(await p.locator('#adventureLab').isHidden())
  assert.deepEqual(await p.evaluate(()=>{
   const reloaded=Journey.load(localStorage.getItem('pm2-journey-v1'))
   return [reloaded.weapon,reloaded.armor,reloaded.attackCount,Journey.save(reloaded)===Journey.save(current)]
  }),[1,11,1,true])
  console.log('Weapon and armor: real purchase, equip, battle and strict reload.')
  // Unforced encounter: all draws and timers come from a fresh game.
  await p.evaluate(()=>run(()=>Journey.create('QA',true)))
  await p.tap('#adventurePlan');await here('4,60')
  await p.tap('#forestTalk')
  const natural=await p.evaluate(()=>({delay:adventureLab.clock.encounter,seed:current.seed}))
  assert(natural.delay>0);assert.equal(natural.seed,1)
  await p.clock.runFor(1300)
  assert(await p.locator('#forestDialog').isVisible())
  assert.equal(await p.evaluate(()=>adventureLab.encounter.id),1)
  await p.tap('#forestGreet')
  assert(await p.locator('#forestReply').isVisible())
  await p.tap('#forestBack');await p.clock.runFor(16)
  assert(await p.locator('#forestDialog').isHidden())
  assert.equal(await p.evaluate(()=>current.seed),1)
  await p.tap('#adventureClose')
  assert.equal(await p.evaluate(()=>current.seed),1)
  console.log('Fresh seeded route: an ordinary encounter appeared using real timers with no injected rolls.')
  // Prove reward application separately from the unforced encounter.
  await p.evaluate(()=>run(()=>Journey.create('QA',true)))
  await p.tap('#adventurePlan');await here('4,60')
  await p.tap('#forestObserve')
  async function samplePickup(rolls){
   await p.evaluate(sequence=>{
    adventureLab.clock.encounter=-1;adventureLab.probe.draw=()=>sequence.shift()
   },rolls)
   await p.clock.runFor(96)
  }
  await samplePickup([4,20])
  assert.equal(await p.evaluate(()=>adventureLab.departure.bag?.length??0),0)
  await p.tap('#forestTalk')
  await samplePickup([4,20])
  assert.match(await p.textContent('#adventureStatus'),/快癒丸/)
  await samplePickup([4,40,31])
  assert.match(await p.textContent('#adventureStatus'),/31G/)
  assert.deepEqual(await p.evaluate(()=>[current.gold,current.bag?.length??0]),[500,0])
  await p.tap('#adventureClose')
  assert.deepEqual(await p.evaluate(()=>{
   const saved=Journey.load(localStorage.getItem('pm2-journey-v1'))
   return [saved.gold,saved.bag,saved.log.at(-1).delta,Journey.save(saved)===Journey.save(current)]
  }),[501,[16],31,true])
  console.log('Forced pickup trials: observation alone does not award; enabled findings settle once on return and replay.')
  assert.deepEqual(bad,[])
  console.log('Six original expedition map layers and static viewports verified in offline Edge; forest movement logic checked on original terrain.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
