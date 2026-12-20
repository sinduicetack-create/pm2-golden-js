'use strict';
const {chromium}=require('playwright-core'),a=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const visible=process.argv.includes('--visible');
if(!process.argv[2])throw Error('Pass the Golden ISO');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]});
 try{
  const p=await browser.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href);
   const hit=selector=>p.locator(selector)[visible?'click':'tap']();
   const dims=await p.evaluate(()=>[screen.width,devicePixelRatio,innerWidth]);
   if(visible)a.ok(dims[0]*dims[1]>=3000&&dims[2]>=1200);
   else a.equal(dims[2],390);
  await hit('#lab');
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
  await p.waitForFunction(()=>!!outfitDisc);
  await p.clock.install();
  const trained=process.argv.includes('--exchange');
  const J=require('../rng/journey.cjs');
  const start=trained?require('../rng/tree-trained-route.cjs')():null;
  if(start)await p.locator('#read').setInputFiles({name:'trained.json',mimeType:'application/json',buffer:Buffer.from(J.save(start))});
  if(start)await p.waitForFunction(v=>current?.sense===v,start.sense);
  const before=await p.evaluate(()=>Journey.save(current));
  const target='#adventureCanvas';
  async function go(){
   await hit('#adventurePlan');
   await p.waitForFunction(()=>!adventureLab?.busy&&adventureLab?.map);
   a.equal(await p.getAttribute(target,'data-position'),'4,60');
  }
  await go();
  a.equal(await p.evaluate(()=>adventureLab.departure.sense>=200),trained);
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1000)));
  async function reach(){
  const dirs=['north','south','west','east'];
  const route=await p.evaluate(dirs=>{
   const {walker,map}=adventureLab,seen=new Set(),q=[[walker,'']];
   for(let i=0;i<q.length;i++){
    const [w,path]=q[i],key=[w.cameraX+w.column,w.cameraY+w.row,w.lastHorizontal,w.lastVertical].join();
    if(seen.has(key))continue;
    seen.add(key);
    for(let d=0;d<4;d++){
     let m=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes);
     for(let n=0;m.forcedDirection!==null&&n<256;n++)
      m=Expedition.expeditionTerrainStep(m.state,dirs[m.forcedDirection],map.attributes);
     const v=m.state,x=v.cameraX+v.column,y=v.cameraY+v.row+2;
     if(!(m.dx||m.dy))continue;
     if(m.code!==7){q.push([v,path+d]);continue;}
     if(Expedition.forestTerrain(x,y)==='134B')return path+d;
     const landing=Expedition.forestLanding(x,y,v.facing);
     if(landing)q.push([{...v,...landing},path+d]);
    }
   }
   throw Error('No path to original tree entrance');
  },dirs);
  const keys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  await p.locator('[data-walk=east]').focus();
  for(const char of route){
   await p.keyboard.press(keys[Number(char)]);
   await p.waitForFunction(()=>!adventureLab?.busy);
  }
   return route.length;
  }
  const steps=await reach();
  a.ok(await p.isVisible('#sacredTree'));
  a.equal(await p.getAttribute(target,'data-position'),'103,54');
  if(trained){
   const read=()=>p.evaluate(()=>[current.fightHidden,current.magicHidden,current.magicPowerHidden,current.magicDefenseHidden,current.eastTreeVisits??0]);
   const before=await read();
   a.ok(await p.isVisible('#sacredTreeChoices'));
   await hit('#sacredTreeYes');
   a.ok(await p.isVisible('#sacredTreeBack'));
   a.deepEqual(await read(),before);  // Nothing is saved before returning home.
   a.deepEqual(await p.evaluate(()=>[adventureLab.departure.expedition.treeEncounter,adventureLab.departure.eastTreeVisits]),[true,1]);
   await hit('#sacredTreeBack');
   await p.waitForFunction(()=>!adventureLab?.busy);
   await reach();
   a.ok(await p.isHidden('#sacredTree'));
   await hit('#adventureClose');
   const accepted=[before[0]-5,before[1]+5,before[2]+5,before[3]+5,1];
   a.deepEqual(await read(),accepted);
   await hit('#resume');
   a.deepEqual(await read(),accepted);
   await go();
   await reach();
   a.ok(await p.isVisible('#sacredTreeChoices'));
   await hit('#sacredTreeNo');await hit('#sacredTreeBack');
   await p.waitForFunction(()=>!adventureLab?.busy);
   await hit('#adventureClose');
   a.deepEqual(await read(),[...accepted.slice(0,4),2]);
   a.ok(await p.evaluate(()=>Journey.save(current)===Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1')))));
   for(const id of ['town','arms','buy3','back','back','gear3'])await hit('#'+id);
   a.equal(await p.evaluate(()=>current.weapon),3);
   await go();
   await reach();
   a.ok(await p.isVisible('#sacredTree'));
   a.ok(await p.isHidden('#sacredTreeChoices'));
   a.ok(await p.evaluate(()=>document.querySelector('#sacredTree').scrollWidth<=document.querySelector('#sacredTree').clientWidth));
   a.equal(await p.evaluate(()=>adventureLab.departure.eastTreeVisits),3);
   await hit('#sacredTreeBack');
   await p.waitForFunction(()=>!adventureLab?.busy);
   await hit('#adventureClose');
   a.deepEqual(await read(),[...accepted.slice(0,4),3]);
   a.ok(await p.evaluate(()=>Journey.save(current)===Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1')))));
   a.deepEqual(errors,[]);
   console.log('Trained lab career: '+steps+' directions to first visit; exchange effects, same-trip lock, return, reload, next-trip decline, and iron-equipped rejection passed.');
   return;
  }
  const lines=await p.evaluate(()=>[
   ...adventureLab.readTree(adventureLab.departure.daughter),
   document.querySelector('#sacredTreeScene').textContent,
   document.querySelector('#sacredTreeLine').textContent
  ]);
  a.deepEqual(lines.slice(0,2),lines.slice(2));a.ok(lines.every(l=>l.length>8&&!l.includes('%s')));
  a.ok(await p.evaluate(()=>document.querySelector('#sacredTree').scrollWidth<=document.querySelector('#sacredTree').clientWidth));
  const light=await p.evaluate(()=>adventureLab.clock.light);
  await p.keyboard.press('ArrowRight');
  await p.clock.runFor(250);
  a.equal(await p.getAttribute(target,'data-position'),'103,54');
  a.equal(await p.evaluate(()=>adventureLab.clock.light),light);
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!adventureLab?.busy);
  a.ok(await p.isHidden('#sacredTree'));
  a.equal(await p.evaluate(()=>Journey.save(current)),before);
  a.ok(await p.evaluate(()=>!adventureLab.encounter));
  await hit('#adventureClose');
  a.deepEqual(await p.evaluate(()=>[
   current.log.at(-1).region,current.log.at(-1).delta,current.bag??[],
   Journey.save(current)===Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1')))
  ]),['east',0,[],true]);
  a.deepEqual(errors,[]);
  console.log('Sacred tree: '+steps+' real directions, authentic local dialogue, no state reward, correct landing, return and reload.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
