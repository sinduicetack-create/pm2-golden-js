'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),{resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const J=require('../rng/journey.cjs'),grow=require('../rng/guardian-trained-route.cjs');
const iso=process.argv.slice(2).find(x=>!x.startsWith('--')),visible=process.argv.includes('--visible');
const gearMatch=process.argv.includes('--gear');
const region=gearMatch?'west':'east';
const only=Number(process.argv.find(x=>x.startsWith('--only='))?.slice(7)??0);
if(!iso)throw Error('Pass original Golden ISO');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]});
 try{
  for(const id of (gearMatch?[17]:[8,9,10,11,12]).filter(id=>!only||id===only)){
   const page=await browser.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}});
   const hit=q=>page.locator(q)[visible?'click':'tap']();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   page.setDefaultTimeout(30000);
   try{
    await page.goto(pathToFileURL(resolve(__dirname,'Journey-QA.html')).href);
    const [width,physical]=await page.evaluate(()=>[innerWidth,screen.width*devicePixelRatio]);
    if(visible)assert.ok(width>=1200&&physical>=3000);
    else assert.equal(width,390);
    let {state}=grow(false);
    state=J.act(state,'regional-expedition-enable');
    if(gearMatch){
     // A normal trained game followed by 58 earned farm periods makes the
     // candidate-17 victory drop rate reproducible without editing stats.
     for(let i=0;i<58;i++){
      state=J.act(state,'farm');
      while(state.phase!=='plan')state=J.act(state,({receipt:'resume',announcement:'continue',choice:'skip',result:'resume'})[state.phase]);
     }
     assert.deepEqual(state.date,{year:1216,month:1,day:10});
    }
    assert.ok(!state.lab);
    await page.locator('#read').setInputFiles({name:'ordinary-schedule.json',mimeType:'application/json',buffer:Buffer.from(J.save(state))});
    await page.waitForFunction(()=>current?.phase==='plan');
    await page.locator('#discFile').setInputFiles(resolve(iso));
    await page.waitForFunction(()=>!!outfitDisc).catch(async error=>{
     throw new Error('ISO did not load: '+(await page.locator('#error').textContent())+' '+errors.join('; '),{cause:error});
    });
    await page.clock.install();
    await hit(gearMatch?'#adventureWest':'#adventurePlan');
    await page.waitForFunction(()=>adventureLab?.readSpecial&&!adventureLab.busy);
    await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+450)));
    const trace=exit=>page.evaluate(({id,exit,region})=>{
     const {walker,map}=adventureLab,Q=[[walker,'']],seen=new Set(),dirs=['north','south','west','east'];
     for(let i=0;i<Q.length;i++){
      const [w,seq]=Q[i],x=w.cameraX+w.column,y=w.cameraY+w.row+2;
      const key=[x,y,w.lastHorizontal,w.lastVertical,w.facing].join(',');
      if(seen.has(key))continue;
      seen.add(key);
      const flag=region==='west'?0:Expedition.eastWaterFlag(map,x,y);
      if(!exit&&Expedition.regionalSecondaryPool(region,{x,y,areaFlag:flag}).includes(id))return seq;
      for(let d=0;d<4;d++){
       let r=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes);
       for(let n=0;r.forcedDirection!==null&&n<256;n++)r=Expedition.expeditionTerrainStep(r.state,dirs[r.forcedDirection],map.attributes);
       let next=r.state,xx=next.cameraX+next.column,yy=next.cameraY+next.row+2;
       if(r.code===7){
        if((region==='west'?Expedition.westExit:Expedition.eastExit)(xx,yy)){if(exit)return seq+d;continue;}
        if(region==='west')continue;
        const dest=Expedition.forestLanding(xx,yy,next.facing);
        if(dest)next={...next,...dest};else continue;
       }else if(r.code!==null)continue;
       Q.push([next,seq+d]);
      }
     }
     return null;
    },{exit,id,region});
    async function walk(route){
     assert.equal(typeof route,'string','no reachable original tile for East '+id);
     await page.locator('[data-walk=south]').focus();
     for(const dir of route){
      await page.keyboard.press(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][Number(dir)]);
      await page.waitForFunction(()=>!adventureLab?.busy);
      assert.ok(!(await page.locator('#westExit').isVisible())||dir===route.at(-1));
     }
    }
    await walk(await trace(false));
    await hit('#southSpecial');
    await hit('#forestTalk');
    // Deterministically select this genuine tile's candidate through the
    // ordinary timer and original-size draw; never change the player save.
    const from=await page.evaluate(({id,region})=>{
     const s=adventureLab,{cameraX,cameraY,column,row}=s.walker,x=cameraX+column,y=cameraY+row+2;
     const areaFlag=region==='west'?0:Expedition.eastWaterFlag(s.map,x,y);
     const pool=Expedition.regionalSecondaryPool(region,{x,y,areaFlag});
     const values=[5,2,1+pool.indexOf(id)],fallback=s.probe.draw;
     if(!pool.includes(id))throw Error('Target is not in original pool');
     s.probe.draw=max=>{
      if(!values.length)return fallback(max);
      const value=values.shift();
      if(value<1||value>max)throw Error('Invalid native roll '+value+'/'+max);
      return value;
     };
     s.clock.encounter=-1;
     return {x,y,pool};
    },{id,region});
    await page.clock.runFor(64);
    await page.locator('#forestDialog').waitFor({state:'visible'});
    const data=await page.evaluate(()=>{
     const s=adventureLab,t=s.departure.expedition.secondary;
     return [t.opening.opponent,s.readSpecial(t.opening.name),s.readSpecial(0x11,s.readSpecial(t.opening.name))];
    });
    assert.equal(data[0],id);
    assert.equal(await page.locator('#forestPerson').textContent(),data[1]);
    assert.equal(await page.locator('#forestIntro').textContent(),data[2]);
    await hit('#forestAttack');
    assert.ok(await page.locator('#forestHit').isVisible());
    let turns=0;
    while(await page.locator('#forestHit').isVisible()&&turns++<220)await hit('#forestHit');
    const result=await page.evaluate(()=>adventureLab.departure.expedition.lastBattle);
    assert.ok([1,2,3,4].includes(result?.status));
    if(gearMatch)assert.deepEqual([result.status,result.item],[1,4]);
    await hit('#forestContinue');
    if(result.status!==2){
     await page.waitForFunction(()=>adventureLab&&!adventureLab.encounter&&!adventureLab.busy);
     await hit('#forestTalk');
     await walk(await trace(true));
     await hit('#westReturn');
    }
    await hit('#resume');
    assert.ok(await page.evaluate(region=>current.log.at(-1).region===region&&Journey.save(current)===Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1'))),region));
    if(gearMatch){
     await page.locator('#gear-region-accessory4').waitFor({state:'visible'});
     assert.equal(await page.locator('#gear4').count(),0);
     const before=await page.evaluate(()=>Journey.gear(current));
     await hit('#gear-region-accessory4');
     assert.deepEqual(await page.evaluate(()=>[current.weapon??null,current.armor,current.regionalAccessory4Equipped,Journey.gear(current).pAtk]),[state.weapon??null,4,true,before.pAtk+12]);
     const tape=await page.evaluate(()=>Journey.save(current));
     await page.locator('#read').setInputFiles({name:'equipped.json',mimeType:'application/json',buffer:Buffer.from(tape)});
     assert.equal(await page.evaluate(()=>Journey.save(current)),tape);
     await hit('#gear-region-accessory4');
     assert.ok(await page.evaluate(()=>!current.regionalAccessory4Equipped&&current.armor==null));
     await hit('#town');await hit('#arms');await hit('#buy4');await hit('#back');await hit('#back');
     assert.equal(await page.locator('#gear4').count(),1);
     assert.equal(await page.locator('#gear-region-accessory4').count(),1);
     await hit('#gear4');
     assert.ok(await page.evaluate(()=>current.weapon===4&&!current.regionalAccessory4Equipped));
    }
    assert.deepEqual(errors,[]);
    console.log(region+' candidate',id,data[1],'at',from.x,from.y,'pool',from.pool,'battle',result.status,'and exact return/replay');
   }finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
