'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const {pathToFileURL}=require('node:url'),J=require('../rng/journey.cjs');
if(!process.argv[2])throw Error('Pass the original Golden ISO');
const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]});
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:mobile?{width:390,height:850}:{width:2560,height:1370}});
  const race=process.argv.includes('--race')
  const hit=selector=>mobile?p.tap(selector):p.click(selector);
  const bad=[];
  p.on('pageerror',e=>bad.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())});
  await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href);
  p.setDefaultTimeout(5000)
  let state=J.create('QA')
  for(let i=0;i<17;i++){
   if(state.phase==='announcement')state=J.act(J.act(state,'continue'),'skip')
   state=J.act(state,'month:free,free,free')
  }
  a.equal(state.gold,-10)
  await p.locator('#read').setInputFiles({name:'expenses.json',mimeType:'application/json',buffer:Buffer.from(J.save(state))})
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  console.log(await p.evaluate(()=>[screen.width*devicePixelRatio,innerWidth]))
  const findRoute=region=>p.evaluate(region=>{
   const {walker,map}=adventureLab,Q=[[walker,'']],seen=new Set(),dirs=['north','south','west','east'];
   for(let i=0;i<Q.length;i++){
    const [w,seq]=Q[i],x=w.cameraX+w.column,y=w.cameraY+w.row+2;
    const k=[x,y,w.lastHorizontal,w.lastVertical].join();
    if(seen.has(k))continue;seen.add(k);
    for(let d=0;d<4;d++){
     let r=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes);
     for(let n=0;r.forcedDirection!==null&&n<256;n++)r=Expedition.expeditionTerrainStep(r.state,dirs[r.forcedDirection],map.attributes);
     const v=r.state,xx=v.cameraX+v.column,yy=v.cameraY+v.row+2;
     if(r.code===7&&(region==='east'?Expedition.eastExit(xx,yy):
       region==='west'?Expedition.westExit(xx,yy):Expedition.regionalExit(v.area,xx,yy)))return seq+d;
     const current=region==='south'&&r.code===7?Expedition.southCurrent(v):null;
     if(current)Q.push([current,seq+d]);
     else if(r.code===null)Q.push([v,seq+d]);
    }
   }
  },region);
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
  for(const [region,control,start,amount] of [['east','adventurePlan',-40,10],['south','adventureSouth',-30,25],['west','adventureWest',-5,10],['north','adventureNorth',-25,50]]){
   await hit('#'+control)
   await p.waitForFunction(()=>!!adventureLab?.map&&!adventureLab.busy)
   await hit('#forestTalk')
   a.equal(await p.evaluate(()=>adventureLab.departure.gold),start)
   await p.evaluate(({amount,race})=>{
    const s=adventureLab,draw=s.probe.draw,rolls=[4,100,amount]
    s.drawBounds=[]
    s.probe.draw=n=>{s.drawBounds.push(n);return rolls.length?rolls.shift():draw(n)}
    if(race){s.probe.steps=80;s.clock.light=0}
    if(s.walker.area===3)s.southRoll=s.probe.draw
    s.clock.encounter=0
   },{amount,race})
   if(race){
    const check=async(bounds,steps,gold)=>{
     await p.waitForFunction(()=>!adventureLab.busy)
     a.deepEqual(await p.evaluate(()=>{
      const s=adventureLab
      return [s.night,s.drawBounds,s.probe.steps,s.departure.gold,!!s.encounter]
     }),[true,bounds,steps,gold,false],region+' timing priority')
    }
    await p.clock.runFor(32)
    await check([],80,start)
    await p.clock.runFor(32)
    await check([1080,100,50],80,start+amount)
    await p.clock.runFor(32)
    await check([1080,100,50,100],0,start+amount)
   }else await p.clock.runFor(40)
   a.equal(await p.evaluate(()=>adventureLab.departure.gold),start+amount)
   a.ok(await p.isHidden('#forestDialog'))
   await hit('#forestTalk')
   await walk(await findRoute(region))
   await hit('#westReturn')
   await hit('#resume')
   a.deepEqual(await p.evaluate(()=>{
    const saved=Journey.load(localStorage.getItem('pm2-journey-v1')),last=saved.log.at(-1)
    return [last.region,last.delta,saved.gold,Journey.save(saved)===Journey.save(current)]
   }),[region,amount,start+amount,true])
   console.log(region,start,amount,start+amount)
  }
  const saved=await p.evaluate(()=>Journey.save(current))
  await p.reload();await hit('#resume')
  a.equal(await p.evaluate(()=>Journey.save(current)),saved)
  a.deepEqual(bad,[])
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
