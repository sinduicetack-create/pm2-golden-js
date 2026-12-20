'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const J=require('../rng/journey.cjs'),grown=require('../rng/guardian-trained-route.cjs');
const visible=process.argv.includes('--visible');
if(!process.argv[2])throw Error('Pass Golden ISO');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]});
 try{
  for(const move of ['amoeba','dragonhead']){
   const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}}),bad=[];
   p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())});
   await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href);
   const hit=selector=>p.locator(selector)[visible?'click':'tap']();
   const dims=await p.evaluate(()=>[screen.width,devicePixelRatio,innerWidth]);
   if(visible)a.ok(dims[0]*dims[1]>=3000&&dims[2]>=1200);
   else a.equal(dims[2],390);
   const {state}=grown(false);a.ok(!state.lab);
   await p.locator('#read').setInputFiles({name:'trained.json',mimeType:'application/json',buffer:Buffer.from(J.save(state))});
   await p.waitForFunction(()=>current?.phase==='plan');
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
   await p.waitForFunction(()=>!!outfitDisc);
   await p.clock.install();
   await hit('#adventurePlan');
   await p.waitForFunction(()=>!adventureLab?.busy&&!!adventureLab?.readSpecial);
   await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1000)));
   const trace=exit=>p.evaluate(({exit,kind})=>{
    const {walker,map}=adventureLab,seen=new Set(),dirs=['north','south','west','east'];
    const q=[[walker,'']];
    for(let i=0;i<q.length;i++){
     const [w,seq]=q[i],x=w.cameraX+w.column,y=w.cameraY+w.row+2;
     const key=[x,y,w.lastHorizontal,w.lastVertical].join();
     if(seen.has(key))continue;seen.add(key);
     const areaFlag=Expedition.eastWaterFlag(map,x,y);
     const dry=map.attributes[y*map.width+x]===1&&map.attributes[y*map.width+x+1]===1;
     if(!exit&&y>=37&&((dry||areaFlag<0))&&
       Expedition.forestPool(x,y,areaFlag).filter(k=>k===2||k===13).join()===(kind==='amoeba'?'2':'13')&&
       Expedition.forestOpponent(x,y,areaFlag,()=>1)===0)return seq;
     for(let d=0;d<4;d++){
      let r=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes);
      for(let n=0;r.forcedDirection!==null&&n<256;n++)r=Expedition.expeditionTerrainStep(r.state,dirs[r.forcedDirection],map.attributes);
      const v=r.state;
      const x=v.cameraX+v.column,y=v.cameraY+v.row+2;
      if(exit&&r.code===7&&Expedition.eastExit(x,y))return seq+d;
      if(r.code===null)q.push([v,seq+d]);
     }
    }
   },{exit,kind:move});
   const route=await trace(false);
   a.ok(route,'No reachable native terrain location for '+move);
   await p.locator('[data-walk=south]').focus();
   for(const d of route){await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][+d]);await p.waitForFunction(()=>!adventureLab.busy);}
   const before=await p.evaluate(()=>Journey.save(current));
   const returnPath=async()=>{
    const replyRoute=await trace(true);
    a.ok(replyRoute);
    await p.locator('[data-walk=south]').focus();
    for(const d of replyRoute){await p.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][+d]);await p.waitForFunction(()=>!adventureLab.busy);}
    a.ok(await p.isVisible('#westExit'));
    await hit('#westReturn');await hit('#resume');
    return replyRoute.length;
   };
   await hit('#southSpecial');await hit('#forestTalk');
   for(let attempt=0;attempt<12;attempt++){
    for(let i=0;i<300&&await p.isHidden('#forestDialog');i++)await p.clock.runFor(160);
    const target=move==='amoeba'?'阿米巴':'龍頭蟲';
    if(!target||await p.textContent('#forestPerson')===target||await p.isHidden('#forestDialog'))break;
    // Ordinary trained talk skips an intervening event 1 without changing the terrain or injecting a new draw.
    await hit('#forestGreet');a.ok(await p.isVisible('#forestBack'));await hit('#forestBack');
   }
   a.ok(await p.isVisible('#forestDialog'));
   a.equal(await p.evaluate(()=>adventureLab.encounter.secondary),true);
   a.match(await p.textContent('#forestPerson'),move==='amoeba'?/阿米巴/:/龍頭蟲/);
   a.equal(await p.evaluate(()=>Journey.save(current)),before);
   await hit('#forestAttack');
   a.ok(await p.isVisible('#forestHit'),await p.textContent('#forestAttackHint'));
   while(await p.isVisible('#forestHit'))await hit('#forestHit');
   const {status,delta}=await p.evaluate(()=>adventureLab.departure.expedition.lastBattle);
   if(move==='dragonhead')a.ok([1,4].includes(status));else a.equal(status,1);
   a.equal(delta,0);
   a.equal(await p.evaluate(()=>Journey.save(current)),before);
   await hit('#forestContinue');await hit('#forestTalk');
   const back=await returnPath();
   a.deepEqual(await p.evaluate(()=>{
    const s=Journey.load(localStorage.getItem('pm2-journey-v1'));
    return [s.secondaryWins,s.log.at(-1).delta,!!s.eastDragonWon,Journey.save(s)===Journey.save(current),s.log.at(-1).region];
   }),[status===1?1:undefined,delta,false,true,'east']);
   a.deepEqual(bad,[]);
   console.log('Ordinary trained East '+move+' status '+status+', '+back+' moves home and exact save reload.');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
