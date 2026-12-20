'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const {pathToFileURL}=require('node:url'),J=require('../rng/journey.cjs');
if(!process.argv[2])throw Error('Pass Golden ISO');
(async()=>{
 const b=await chromium.launch({channel:'msedge'});
 try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:390,height:850}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(path.join(__dirname,'Journey.html')).href);
  await p.tap('#lab');
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
  await p.waitForFunction(()=>!!outfitDisc);
  const win=process.argv.includes('--win'),lose=process.argv.includes('--lose');
  if(win){
   const {state}=require('../rng/guardian-trained-route.cjs')();
   await p.locator('#read').setInputFiles({name:'trained.json',mimeType:'application/json',buffer:Buffer.from(J.save(state))});
   await p.waitForFunction(y=>current.date.year===y,state.date.year);
  }
  await p.clock.install();
  await p.tap('#adventurePlan');
  await p.waitForFunction(()=>!adventureLab?.busy&&adventureLab?.map);
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1000)));
  const gold=await p.evaluate(()=>adventureLab.departure.gold);
  const before=await p.evaluate(()=>Journey.save(current));
  async function passage(){
   const route=await p.evaluate(()=>{
    const dirs=['north','south','west','east'],{walker,map}=adventureLab,seen=new Set(),q=[[walker,'']];
    for(let i=0;i<q.length;i++){
     const [w,path]=q[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical].join();
     if(seen.has(key))continue;
     seen.add(key);
     for(let d=0;d<4;d++){
      let m=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes);
      for(let n=0;m.forcedDirection!==null&&n<256;n++)m=Expedition.expeditionTerrainStep(m.state,dirs[m.forcedDirection],map.attributes);
      const v=m.state,x=v.cameraX+v.column,y=v.cameraY+v.row+2;
      if(!(m.dx||m.dy))continue;
      if(m.code!==7){q.push([v,path+d]);continue;}
      if(Expedition.forestTerrain(x,y)==='14F4')return path+d;
      if(Expedition.forestTerrain(x,y)==='134B')continue;
      const landing=Expedition.forestLanding(x,y,v.facing);
      if(landing)q.push([{...v,...landing},path+d]);
     }
    }
    throw Error('No route to East dragon passage');
   });
   await p.locator('[data-walk=east]').focus();
   const keys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
   for(const d of route){
    await p.keyboard.press(keys[Number(d)]);
    await p.waitForFunction(()=>!adventureLab?.busy);
   }
   return route.length;
  }
  const routes=[];
  for(let i=0;i<12&&await p.isHidden('#eastDragon');i++)routes.push(await passage());
  a.ok(await p.isVisible('#eastDragon'));
  a.match(await p.getAttribute('#adventureCanvas','data-position'),/^(74|78),24$/);
  a.ok(await p.evaluate(()=>document.querySelector('#eastDragon').scrollWidth<=document.querySelector('#eastDragon').clientWidth));
  a.equal(await p.evaluate(()=>Journey.save(current)),before);
  let hits=0;
  if(win||lose){
   await p.tap('#eastDragonFight');
   a.match(await p.textContent('#forestMeters'),/319/);
   while(await p.isVisible('#forestHit')&&hits<20){await p.tap('#forestHit');hits++;}
   const end=await p.evaluate(()=>adventureLab.departure.expedition.lastBattle);
   a.deepEqual([end.status,end.delta,end.item],win?[1,30,11]:[2,0,0]);
   await p.tap('#forestContinue');
   if(win){
    await p.waitForFunction(()=>!adventureLab?.encounter);
    await p.tap('#adventureClose');
   }
  }else{
   await p.tap('#eastDragonSpare');
   a.match(await p.textContent('#eastDragonLines'),/80G/);
   await p.tap('#eastDragonBack');
   await p.waitForFunction(()=>!adventureLab?.busy);
   await passage();
   a.ok(await p.isHidden('#eastDragon'));
   await p.tap('#adventureClose');
  }
  a.deepEqual(await p.evaluate(()=>{
   const replay=Journey.load(localStorage.getItem('pm2-journey-v1'));
   return [replay.gold,replay.bag??[],!!replay.eastDragonWon,!!replay.westDragonCleared,replay.butler,replay.eastDragonEncounters,
    Journey.save(current)===Journey.save(replay)];
  }),[gold+(win?30:lose?0:80),win?[11]:[],win,false,lose?2:0,1,true]);
  a.deepEqual(errors,[]);
  console.log('East dragon: passages '+routes.join('/')+', '+(win?'victory':lose?'defeat':'sparing')+', '+hits+' hits, strict replay.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
