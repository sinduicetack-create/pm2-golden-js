'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const {pathToFileURL}=require('node:url'),J=require('../rng/journey.cjs'),grown=require('../rng/guardian-trained-route.cjs');
if(!process.argv[2])throw Error('Pass the original Golden ISO');
const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]});
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:mobile?{width:390,height:850}:{width:2560,height:1370}});
  const hit=selector=>mobile?p.tap(selector):p.click(selector);
  const bad=[];
  p.on('pageerror',e=>bad.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())});
  await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href);
  const carryTest=process.argv.includes('--carry');
  const clockReturn=process.argv.includes('--clock-return');
  const pickupItems=process.argv.includes('--pickup-items');
  const bagTest=pickupItems||carryTest||process.argv.includes('--bag');
  if(clockReturn&&bagTest)throw Error('--clock-return runs without forced item rolls');
  let {state}=grown(false);
  if(carryTest)state=J.act(state,'trail-carry-enable');
  if(bagTest&&!pickupItems)for(const action of ['town','market',...Array.from({length:4},()=>['market-offer:16','market-confirm']).flat(),'back','back'])state=J.act(state,action);
  await p.locator('#read').setInputFiles({name:'trained.json',mimeType:'application/json',buffer:Buffer.from(J.save(state))});
  await p.waitForFunction(()=>current?.phase==='plan');
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
  await p.waitForFunction(()=>!!outfitDisc);
  const metrics=await p.evaluate(()=>[screen.width,screen.height,devicePixelRatio,innerWidth,innerHeight]);
  console.log('Screen CSS/scale/viewport',metrics.join('/'));
  if(visible)a.ok(metrics[0]*metrics[2]>=3000&&metrics[3]*metrics[2]>=3000&&metrics[3]>=1200,'Test must use the attached large display');
  await p.selectOption('#period0','farm');await p.selectOption('#period1','expedition-east');
  await p.selectOption('#period2','free');await hit('#confirm');
  await hit('#resume');await hit('#itinerary-next');await hit('#resume');
  const findRoute=(region,exit)=>p.evaluate(({region,exit})=>{
   const {walker,map}=adventureLab,Q=[[walker,'']],seen=new Set(),dirs=['north','south','west','east'];
   let fallback;
   for(let i=0;i<Q.length;i++){
    const [w,seq]=Q[i],x=w.cameraX+w.column,y=w.cameraY+w.row+2;
    const k=[x,y,w.lastHorizontal,w.lastVertical].join();
    if(seen.has(k))continue;seen.add(k);
    const areaFlag=region==='east'?Expedition.eastWaterFlag(map,x,y):region==='south'?Expedition.southWaterFlag(map,x,y):0;
    const hasGround=map.attributes[y*map.width+x]===1&&map.attributes[y*map.width+x+1]===1;
    if(!exit&&(hasGround||areaFlag<0||region==='north'||region==='west')){
     const pool=Expedition.regionalSecondaryPool(region,{x,y,area:w.area,areaFlag});
     const ordinary=region==='east'?Expedition.forestOpponent(x,y,areaFlag,()=>1):
      region==='south'?Expedition.southOpponent(x,y,areaFlag,()=>1):
      region==='west'?Expedition.westOpponent(x,y,()=>1):Expedition.northOpponent(w.area,x,y,()=>1);
     if(!ordinary&&pool.length)return seq;
     if(pool.length&&fallback===undefined)fallback=seq;
    }
    for(let d=0;d<4;d++){
     let r=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes);
     for(let n=0;r.forcedDirection!==null&&n<256;n++)r=Expedition.expeditionTerrainStep(r.state,dirs[r.forcedDirection],map.attributes);
     const v=r.state,xx=v.cameraX+v.column,yy=v.cameraY+v.row+2;
     if(exit&&r.code===7&&(region==='east'?Expedition.eastExit(xx,yy):
       region==='west'?Expedition.westExit(xx,yy):Expedition.regionalExit(v.area,xx,yy)))return seq+d;
     const current=region==='south'&&r.code===7?Expedition.southCurrent(v):null;
     if(current)Q.push([current,seq+d]);
     else if(r.code===null)Q.push([v,seq+d]);
    }
   }
   return fallback;
  },{region,exit});
  async function walk(route){
   a.ok(typeof route==='string','route not found');
   await p.locator('[data-walk=south]').focus();
   for(const dir of route){
    await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(dir)]);
    await p.waitForFunction(()=>!adventureLab?.busy);
   }
  }
  await p.clock.install();
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+600)));
  for(const [region,control] of [['east','scheduled-expedition'],['south','adventureSouth'],['west','adventureWest'],['north','adventureNorth']]){
   await hit('#'+control);
   await p.waitForFunction(()=>!adventureLab?.busy&&!!adventureLab?.readSpecial);
   if(pickupItems){
    await hit('#forestTalk');
    for(const [roll,id,name] of [[20,16,'快癒丸'],[10,17,'雷火彈']]){
     const initial=await p.evaluate(()=>({bag:adventureLab.departure.bag??[],gold:adventureLab.departure.gold,hp:adventureLab.departure.expedition.vitals?.hp??null}));
     await p.evaluate(roll=>{
      const s=adventureLab,original=s.probe.draw,draws=[4,roll];
      const once=n=>draws.length?draws.shift():original(n);
      s.probe.draw=once;
      if(s.walker.area===3)s.southRoll=once;
      s.clock.encounter=0;
     },roll);
     await p.clock.runFor(40);
     const after=await p.evaluate(()=>({bag:adventureLab.departure.bag??[],gold:adventureLab.departure.gold,hp:adventureLab.departure.expedition.vitals?.hp??null}));
     a.deepEqual(after,{...initial,bag:[...initial.bag,id]},region+' pickup has no instant effect');
     a.match(await p.textContent('#adventureStatus'),new RegExp(name));
     a.ok(await p.isHidden('#forestDialog'));
    }
    await hit('#forestTalk');
   }
   if(bagTest){
    const before=await p.evaluate(()=>adventureLab.departure.bag.filter(x=>x===16).length);
    await hit('#adventureBag');
    const timer=await p.evaluate(()=>({...adventureLab.clock}));
    await p.clock.runFor(320);
    a.deepEqual(await p.evaluate(()=>adventureLab.clock),timer);
    a.match(await p.textContent('[data-trail-item="16"]'),/快癒丸/);
    a.equal(await p.locator('[data-trail-item="17"]').count(),0);
    await hit('[data-trail-item="16"]');
    a.match(await p.textContent('#trailItemStatus'),/恢復 0 點生命/);
    a.equal(await p.evaluate(()=>adventureLab.departure.bag.filter(x=>x===16).length),before-1);
    await hit('#trailItemBack');
    await p.waitForFunction(()=>!adventureLab?.bagOpen);
    await hit('#forestTalk');
    const purse=await p.evaluate(()=>adventureLab.departure.gold);
    await p.evaluate(()=>{
     const s=adventureLab;
     const original=s.probe.draw;
     const draws=[4,100,50];
     const once=n=>draws.length?draws.shift():original(n);
     s.probe.draw=once;
     if(s.walker.area===3)s.southRoll=once;
     s.clock.encounter=0;
    });
    await p.clock.runFor(40);
    a.equal(await p.evaluate(()=>adventureLab.departure.gold),purse+50,region+' timer code 4 pickup');
    a.ok(await p.isHidden('#forestDialog'));
    if(carryTest){
     const before=await p.evaluate(()=>({charm:adventureLab.departure.charm,def:adventureLab.departure.defenseHidden??0}));
     await p.evaluate(rare=>{
      const s=adventureLab,original=s.probe.draw,draws=[4,rare];
      const once=n=>draws.length?draws.shift():original(n);
      s.probe.draw=once;
      if(s.walker.area===3)s.southRoll=once;
      s.clock.encounter=0;
     },region==='east'||region==='north'?5:1);
     await p.clock.runFor(40);
     const after=await p.evaluate(()=>({charm:adventureLab.departure.charm,def:adventureLab.departure.defenseHidden??0,item:adventureLab.departure.bag.at(-1)}));
     a.deepEqual(after,region==='east'||region==='north'?{...before,charm:before.charm+10,item:42}:{...before,def:before.def+3,item:26});
    }
    await hit('#forestTalk');
   }
   const view=await p.evaluate(()=>{
    const c=document.querySelector('#adventureCanvas'),b=c.getBoundingClientRect(),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    return {w:b.width,h:b.height,expected:c.width/c.height,painted:d.some((v,i)=>i%4===3&&v>0),fits:b.x>=-1&&b.right<=innerWidth+1};
   });
   a.ok(view.painted&&view.fits&&Math.abs(view.w/view.h-view.expected)<0.04,JSON.stringify(view));
   if(!mobile&&metrics[3]>=1200&&metrics[4]>=760){
    a.ok(view.w>520,'large screen should enlarge original scene');
    if(region==='east'){
     await hit('#wideMapToggle');
     const z=await p.locator('#adventureCanvas').boundingBox();a.ok(z.width<=448.5);
     await hit('#wideMapToggle');
    }
   }else a.ok(await p.isHidden('#wideMapToggle'));
   if(clockReturn){
    const before=await p.evaluate(()=>({period:adventureLab.departure.expedition.period,gold:adventureLab.departure.gold}))
    const timeline=await p.evaluate(()=>[adventureLab.day,adventureLab.night])
    a.deepEqual(timeline,[before.period.lo,false])
    // Advance the browser's running timers instead of changing countdown state.
    for(let frame=0;frame<140&&!(await p.isHidden('#adventureLab'));frame++)await p.clock.runFor(2000);
    a.ok(await p.isHidden('#adventureLab'),region+' returned by its deadline')
    a.match(await p.textContent('#notice'),new RegExp('修行期滿.*'+before.period.month+' 月 '+before.period.hi+' 日'))
    const settled=await p.evaluate(()=>current)
    const row=settled.log.at(-1)
    a.deepEqual([row.region,row.returnedDay,row.homeDays,row.delta],[region,before.period.hi,0,0])
    a.equal(settled.gold,before.gold)
    const saved=await p.evaluate(()=>Journey.save(current))
    await p.reload();await hit('#resume')
    a.equal(await p.evaluate(()=>Journey.save(current)),saved)
    await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
    await p.waitForFunction(()=>!!outfitDisc)
    if(region==='east')await hit('#itinerary-next')
    console.log(region,'natural browser-clock return',row.returnedDay)
    continue
   }
   const out=await findRoute(region,false);await walk(out);
   await hit('#southSpecial');await hit('#forestTalk');
   let monster;
   for(let attempt=0;attempt<12;attempt++){
    for(let i=0;i<350&&await p.isHidden('#forestDialog');i++)await p.clock.runFor(160);
    a.ok(await p.isVisible('#forestDialog'),region+' timed event');
    const snapshot=()=>p.evaluate(()=>{
     const s=adventureLab;
     return [s.clock,s.probe.steps,s.departure.gold,s.departure.bag,s.departure.expedition.secondary?.event??null];
    });
    const paused=await snapshot();
    await p.clock.runFor(640);
    a.deepEqual(await snapshot(),paused,region+' encounter blocks timer and pickup');
    a.ok(await p.isVisible('#forestDialog'));
    monster=await p.evaluate(()=>adventureLab.departure.expedition.secondary?.event);
    if(Number.isInteger(monster))break;
    await hit('#forestGreet');await hit('#forestBack');
   }
   a.ok(Number.isInteger(monster),region+' selected a regional secondary event');
   await hit('#forestAttack');
   a.ok(await p.isVisible('#forestHit'),await p.textContent('#forestAttackHint'));
   if(pickupItems){
    const bombs=await p.evaluate(()=>adventureLab.departure.bag.filter(x=>x===17).length);
    a.match(await p.textContent('#forestBomb'),/雷火彈/);
    await hit('#forestBomb');
    a.equal(await p.evaluate(()=>adventureLab.departure.bag.filter(x=>x===17).length),bombs-1);
   }
   while(await p.isVisible('#forestHit'))await hit('#forestHit');
   const status=await p.evaluate(()=>adventureLab.departure.expedition.lastBattle.status);
   await hit('#forestContinue');
   let stepsHome=0;
   if(status!==2){
    await hit('#forestTalk');
    const back=await findRoute(region,true);await walk(back);stepsHome=back.length;
    a.ok(await p.isVisible('#westExit'));await hit('#westReturn');
   }
   await hit('#resume');
   a.ok(await p.evaluate(region=>{
    const s=Journey.load(localStorage.getItem('pm2-journey-v1'));
    return s.log.at(-1).region===region&&Journey.save(s)===Journey.save(current);
   },region));
   console.log(region,monster,status,out.length,stepsHome,view.w+'x'+view.h);
   if(region==='east'){
    await hit('#itinerary-next');
    a.equal(await p.evaluate(()=>current.log.at(-1).job),'free');
   }
  }
  const saved=await p.evaluate(()=>Journey.save(current));
  await p.reload();await hit('#resume');
  a.equal(await p.evaluate(()=>Journey.save(current)),saved);
  const after=await p.evaluate(()=>current.log.slice(-6).map(x=>x.region??x.job));
  a.deepEqual(after,['farm','east','free','south','west','north']);
  a.deepEqual(bad,[]);
  console.log(clockReturn?'Four regions: browser clock deadline, no early return, strict reload.':'One ordinary campaign, mixed schedule, four special encounters, reload, no network.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
