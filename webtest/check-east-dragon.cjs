'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const {pathToFileURL}=require('node:url'),J=require('../rng/journey.cjs');
if(!process.argv[2])throw Error('Pass Golden ISO');
(async()=>{
 const visible=process.argv.includes('--visible'),priority=process.argv.includes('--priority');
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]});
 try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:visible?null:{width:390,height:850}}),errors=[];
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000));
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href);
  await p.tap(process.argv.includes('--ordinary-bounty')?'#new':'#lab');
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
  await p.waitForFunction(()=>!!outfitDisc);
  const ordinary=process.argv.includes('--ordinary-bounty'),bounty=ordinary||process.argv.includes('--bounty'),chain=bounty||process.argv.includes('--chain'),win=chain||process.argv.includes('--win'),lose=process.argv.includes('--lose');
  if(win){
   const {state}=require('../rng/guardian-trained-route.cjs')(!ordinary);
   await p.locator('#read').setInputFiles({name:'trained.json',mimeType:'application/json',buffer:Buffer.from(J.save(state))});
   await p.waitForFunction(y=>current.date.year===y,state.date.year);
  }
  if(bounty)await p.tap('#bounty-enable');
  await p.clock.install();
  await p.tap('#adventurePlan');
  await p.waitForFunction(()=>!adventureLab?.busy&&adventureLab?.map);
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1000)));
  const gold=await p.evaluate(()=>adventureLab.departure.gold);
  const before=await p.evaluate(()=>Journey.save(current));
  async function endTrip(area){
   if(!ordinary){await p.tap('#adventureClose');return;}
   const route=await p.evaluate(async area=>{
    const {walker,map,disc,departure}=adventureLab,seen=new Set(),dirs=['north','south','west','east'];
    const all={[map.region]:map};
    if(area===4)for(const key of ['RPGN1','RPGN2'])all[key]??=await disc.adventureMap(key,departure);
    const q=[[walker,'']];
    for(let i=0;i<q.length;i++){
     const [w,path]=q[i],key=[w.region,w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical].join();
     if(seen.has(key))continue;
     seen.add(key);
     for(let d=0;d<4;d++){
      let r=Expedition.expeditionTerrainStep(w,dirs[d],all[w.region].attributes);
      for(let n=0;r.forcedDirection!==null&&n<256;n++)r=Expedition.expeditionTerrainStep(r.state,dirs[r.forcedDirection],all[w.region].attributes);
      const v=r.state,x=v.cameraX+v.column,y=v.cameraY+v.row+2;
      if(r.code===7){
       if(area===1&&Expedition.eastExit(x,y)||area!==1&&Expedition.regionalExit(v.area,x,y))return path+d;
       const link=area===4?Expedition.northLink(v.area,x,y):null;
       if(link&&all[link.region]){q.push([{...v,...link},path+d]);continue;}
       const stream=area===3?Expedition.southCurrent(v):null;
       const notice=area===3?Expedition.southSign(v):null;
       const landing=area===1&&Expedition.forestTerrain(x,y)!=='134B'?Expedition.forestLanding(x,y,v.facing):null;
       if(stream||notice||landing)q.push([stream??notice?.state??{...v,...landing},path+d]);
      }else if(r.dx||r.dy)q.push([v,path+d]);
     }
    }
    throw Error('No natural route home: '+area);
   },area);
   await p.locator('[data-walk=east]').focus();
   for(const d of route){
    await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)]);
    await p.waitForFunction(()=>!adventureLab?.busy);
   }
   a.ok(await p.isVisible('#westExit'));
   await p.tap('#westReturn');
   console.log('Ordinary natural return from area '+area+' in '+route.length+' inputs.');
  }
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
    await endTrip(1);
   }
  }else{
   await p.tap('#eastDragonSpare');
   a.match(await p.textContent('#eastDragonLines'),/80G/);
   await p.tap('#eastDragonBack');
   await p.waitForFunction(()=>!adventureLab?.busy);
   await passage();
   a.ok(await p.isHidden('#eastDragon'));
   await endTrip(1);
  }
  a.deepEqual(await p.evaluate(()=>{
   const replay=Journey.load(localStorage.getItem('pm2-journey-v1'));
   return [replay.gold,replay.bag??[],!!replay.eastDragonWon,!!replay.westDragonCleared,replay.butler,replay.eastDragonEncounters,
    Journey.save(current)===Journey.save(replay)];
  }),[gold+(win?30:lose?0:80),win?[11]:[],win,false,lose?2:0,1,true]);
  if(chain){
   await p.tap('#resume');
   async function regionalWalk(area){
    const route=await p.evaluate(async area=>{
     const {walker,map,disc,departure}=adventureLab,seen=new Set(),dirs=['north','south','west','east'];
     const all={[map.region]:map};
     if(area===4)for(const key of ['RPGN1','RPGN2'])all[key]??=await disc.adventureMap(key,departure);
     const q=[[walker,'']];
     for(let i=0;i<q.length;i++){
      const [w,path]=q[i],key=[w.region,w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical].join();
      if(seen.has(key))continue;
      seen.add(key);
      for(let d=0;d<4;d++){
       let r=Expedition.expeditionTerrainStep(w,dirs[d],all[w.region].attributes);
       for(let n=0;r.forcedDirection!==null&&n<256;n++)r=Expedition.expeditionTerrainStep(r.state,dirs[r.forcedDirection],all[w.region].attributes);
       const v=r.state,x=v.cameraX+v.column,y=v.cameraY+v.row+2;
       if(area===3&&x>=123&&x<=140&&y>=129&&y<=139&&r.code===null)return path+d;
       if(area===4&&v.area===4&&x>=64&&x<=66&&y===19&&r.code===7)return path+d;
       const link=area===4&&r.code===7?Expedition.northLink(v.area,x,y):null;
       if(link&&all[link.region]){q.push([{...v,...link},path+d]);continue;}
       const current=area===3&&r.code===7?Expedition.southCurrent(v):null;
       const sign=area===3&&r.code===7?Expedition.southSign(v):null;
       if(current)q.push([current,path+d]);
       else if(sign)q.push([sign.state,path+d]);
       else if(r.code===null&&(r.dx||r.dy))q.push([v,path+d]);
      }
     }
     throw Error('No natural regional route for '+area);
    },area);
    await p.locator('[data-walk=east]').focus();
    for(const d of route){
     await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(d)]);
     await p.waitForFunction(()=>!adventureLab?.busy);
     if(await p.isVisible('#eastDragon'))break;
    }
    return route.length;
   }
   await p.tap('#adventureSouth');
   await p.waitForFunction(()=>!adventureLab?.busy&&adventureLab?.map);
   const south=await regionalWalk(3);
   if(priority){
    a.ok(await p.isHidden('#eastDragon'));
    const gold=await p.evaluate(()=>{
     const s=adventureLab,{cameraX,cameraY,column,row}=s.walker
     if(!(cameraX+column>=123&&cameraX+column<=140&&cameraY+row+2>=129&&cameraY+row+2<=139&&s.southRoll&&!s.probe))
      throw Error('not at the native South fixed-event tile with observer disabled')
     const original=s.southRoll,rolls=[4,100,3]
     s.priorityBounds=[]
     s.southRoll=n=>{if(!rolls.length)return original(n);s.priorityBounds.push(n);return rolls.shift()}
     s.clock.encounter=0;s.clock.light=Math.max(100,s.clock.light)
     return s.departure.gold
    })
    await p.clock.runFor(32)
    a.deepEqual(await p.evaluate(()=>{const s=adventureLab;return [s.departure.gold,s.priorityBounds,!!s.encounter,!!s.departure.expedition.eastDragonPending]}),
     [gold+3,[1080,100,50],false,false])
    a.ok(await p.isHidden('#forestDialog'))
    console.log('South fixed-event tile: timer pickup paid once with observer off; no dragon or ordinary encounter on that tick.')
   }
   for(let i=0;i<450&&await p.isHidden('#eastDragon');i++)await p.clock.runFor(160);
   a.ok(await p.isVisible('#eastDragon'),'No timed southern dragon');
   a.equal(await p.evaluate(()=>adventureLab.departure.expedition.eastDragonPending),2);
   a.match(await p.textContent('#eastDragonLines'),/血薔薇/);
   const fight=async(hp,delta,item)=>{
    await p.tap('#eastDragonFight');
    const enemy=await p.evaluate(()=>adventureLab.departure.expedition.battle?.foe.hp);
    a.equal(enemy,hp);
    let rounds=0;
    while(await p.isVisible('#forestHit')&&rounds<20){await p.tap('#forestHit');rounds++;}
    const end=await p.evaluate(()=>adventureLab.departure.expedition.lastBattle);
    a.deepEqual([end.status,end.delta,end.item],[1,delta,item]);
    await p.tap('#forestContinue');
    await p.waitForFunction(()=>!adventureLab?.encounter&&!adventureLab?.busy);
    return rounds;
   };
   const r2=await fight(380,286,12);
   await endTrip(3);await p.tap('#resume');
   a.ok(await p.evaluate(()=>current.southDragonWon&&current.bag.includes(12)));
   await p.tap('#adventureNorth');
   await p.waitForFunction(()=>!adventureLab?.busy&&adventureLab?.map);
   let north=await regionalWalk(4);
   for(let i=0;i<12&&await p.isHidden('#eastDragon');i++){
    await p.keyboard.press('ArrowDown');await p.waitForFunction(()=>!adventureLab?.busy);
    north+=1+await regionalWalk(4);
   }
   a.ok(await p.isVisible('#eastDragon'),'No northern terrain dragon');
   a.equal(await p.evaluate(()=>adventureLab.departure.expedition.eastDragonPending),3);
   a.match(await p.textContent('#eastDragonLines'),/旋風/);
   const y=Number((await p.getAttribute('#adventureCanvas','data-position')).split(',')[1]);
   const r3=await fight(492,386,14);
   a.equal(Number((await p.getAttribute('#adventureCanvas','data-position')).split(',')[1]),y+2);
   await endTrip(4);
   a.deepEqual(await p.evaluate(()=>{
    const s=Journey.load(localStorage.getItem('pm2-journey-v1'));
    return [s.eastDragonWon,s.southDragonWon,s.northDragonWon,s.eastDragonEncounters,s.bag,
     s.log.slice(-3).map(x=>x.delta),Journey.save(current)===Journey.save(s)];
   }),[true,true,true,3,[11,12,14],[30,priority?289:286,386],true]);
   if(bounty){
    a.ok(await p.isVisible('#bounty-claim'));
    const expected=await p.evaluate(async()=>{
     const reader=await outfitDisc.dragonBountyReader();
     return reader(current,Journey.bountyPreview(current)).join('\n');
    });
    await p.waitForFunction(v=>document.querySelector('#event').textContent===v,expected,{timeout:5000});
    await p.tap('#resume');
    a.ok(await p.isVisible('#bounty-claim'));
    const at=await p.evaluate(()=>[current.gold,current.warrior,current.magic]);
    await p.tap('#bounty-claim');
    a.ok(await p.isHidden('#bounty-claim'));
    a.deepEqual(await p.evaluate(()=>[current.gold,current.warrior,current.magic,current.dragonBountyPaid,current.dragonBountyVisits]),
       [at[0]+5500,at[1]+90,at[2],[1,2,3],1]);
    await p.tap('#resume');
    a.ok(await p.isHidden('#bounty-claim'));
    a.deepEqual(await p.evaluate(()=>[current.gold,current.warrior,current.dragonBountyPaid]),[at[0]+5500,at[1]+90,[1,2,3]]);
    await p.tap('#confirm');
    a.equal(await p.evaluate(()=>Journey.bountyPreview(current)),null);
    a.equal(await p.evaluate(()=>current.dragonBountyVisits),1);
    a.ok(await p.isHidden('#bounty-claim'));
    a.ok(await p.evaluate(()=>Journey.save(current)===Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1')))));
    console.log('Original bounty dialogue read from ISO; 5500G and 90 Warrior paid once, reloaded and advanced another month.');
   }
   console.log('Three-region chain: '+south+' South moves, '+north+' North moves, won in '+hits+'/'+r2+'/'+r3+' rounds, replayed all prizes.');
  }
  a.deepEqual(errors,[]);
  console.log('East dragon: passages '+routes.join('/')+', '+(win?'victory':lose?'defeat':'sparing')+', '+hits+' hits, strict replay.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
