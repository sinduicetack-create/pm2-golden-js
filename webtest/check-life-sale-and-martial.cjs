'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),{resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const J=require('../rng/journey.cjs'),trained=require('../rng/guardian-trained-route.cjs');
const visible=process.argv.includes('--visible'),iso=process.argv[2];
const html=process.argv.find(q=>q.startsWith('--html='))?.slice(7)??resolve(__dirname,'Journey-QA.html');
const only=process.argv.find(q=>q.startsWith('--only='))?.slice(7); const embedded=process.argv.includes('--embedded');
if(!iso)throw Error('Pass local Golden ISO');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]});
 async function scene(fn){
  const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}});
  p.setDefaultTimeout(20000);
  const err=[];
  p.on('pageerror',e=>err.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url())});
  const hit=s=>p.locator(s)[visible?'click':'tap']();
  const snap=()=>p.evaluate(()=>Journey.save(current));
  const restore=async buffer=>{
   await p.locator('#read').setInputFiles({name:'replay.json',mimeType:'application/json',buffer:Buffer.from(buffer)});
   await p.waitForFunction(t=>current&&Journey.save(current)===t,buffer);
  };
  try{
   await p.goto(pathToFileURL(resolve(html)).href);
   const dims=await p.evaluate(()=>[screen.width,devicePixelRatio,innerWidth]);
   if(visible)assert.ok(dims[0]*dims[1]>=3000&&dims[2]>=1200);
   else assert.equal(dims[2],390);
   if(!embedded)await p.locator('#discFile').setInputFiles(resolve(iso));
   await p.waitForFunction(()=>!!outfitDisc);
   await fn({p,hit,snap,restore});
   assert.deepEqual(err,[]);
  }finally{await p.close();}
 }
 try{
  if(!only||only==='sale')await scene(async({p,hit,snap,restore})=>{
   await hit('#new');
   for(const key of ['town','arms','buy1','back','back','gear1','town','market','shop-sell','shop-sale\\:0'])await hit('#'+key);
   assert.equal(await p.locator('#shop-sale-confirm').count(),0);
   const noSale=await p.evaluate(()=>[current.gold,current.bag.length,current.weapon,Journey.dayKey(current)]);
   await hit('#back');await hit('#back');await hit('#back');await hit('#back');await hit('#gear1');
   await hit('#town');await hit('#market');await hit('#shop-sell');await hit('#shop-sale\\:0');
   const quote=await snap();await restore(quote);
   assert.match(await p.locator('#event').textContent(),/7G/);
   await hit('#back');assert.deepEqual(await p.evaluate(()=>[current.gold,current.bag.length]),noSale.slice(0,2));
   await hit('#shop-sale\\:0');await hit('#shop-sale-confirm');
   assert.deepEqual(await p.evaluate(()=>[current.gold,current.bag.length,current.lastSale.received,Journey.dayKey(current)]),[noSale[0]+7,0,7,noSale[3]]);
   const sold=await snap();await restore(sold);
   assert.equal(await p.locator('#shop-sale-confirm').count(),0);
   console.log('Shop: half base rounded down, equipped rejection, decline, then sale +7G and pending/completed replays');
  });
  if(!only||only==='martial')for(const [activity,expectedPlace] of [['free',1],['nursery',2]])await scene(async({p,hit,snap,restore})=>{
   let {state:s}=trained(false);
   for(let i=0;i<45&&s.phase!=='choice';i++)s=J.act(s,({receipt:'resume',announcement:'continue',plan:activity})[s.phase]);
   assert.equal(s.phase,'choice');
   await restore(J.save(s));
   await p.evaluate(()=>{
    window.observedMartialCues=[];
    const target=document.querySelector('#martialCanvas');
    new MutationObserver(()=>window.observedMartialCues.push(target.dataset.cue)).observe(target,{attributes:true,attributeFilter:['data-cue']});
   });
   await hit('#enter');
   if(await p.locator('#festival-arena').isVisible())await hit('#festival-arena');
   if(await p.locator('#festival-fight').isVisible())await hit('#festival-fight');
   for(let turn=0;turn<50&&await p.locator('#hit').isVisible();turn++){
    const spell=turn%2&&await p.locator('#spell').isVisible();
    await hit(spell?'#spell':'#hit');
    await p.locator('#martialMotion').waitFor({state:'visible'});
    if(turn===0){
     await p.waitForFunction(()=>observedMartialCues.includes('playerPhysical')&&observedMartialCues.includes('enemyPhysical'));
     const mid=await snap();await restore(mid);
     assert.ok(await p.locator('#martialMotion').isHidden());
    }else await p.locator('#martialMotion').waitFor({state:'hidden'});
   }
   await p.waitForFunction(()=>document.querySelector('#festivalArt').dataset.scene==='martial-awards'&&document.querySelector('#festivalArt').dataset.awardStep==='2');
   assert.equal(await p.evaluate(()=>current.awards.at(-1).place),expectedPlace);
   const cues=new Set(await p.evaluate(()=>observedMartialCues));
   assert.ok(cues.has('playerPhysical')&&cues.has('playerMagic')&&cues.has('enemyPhysical')&&cues.has('playerWin'));
   if(expectedPlace===2)assert.ok(cues.has('enemyMagic')&&cues.has('enemyWin'));
   const a=await snap();await restore(a);
   assert.ok(await p.locator('#martialMotion').isHidden());
   const expected=await p.evaluate(async()=> (await outfitDisc.martialAwardDialogue(current.awards.at(-1),current.daughter)).map(({text,face})=>({text,face})));
   for(let replay=0;replay<2;replay++){
    await hit('#openMartialAwardDialogue');
    for(const row of expected){
     await p.locator('#martialAwardDialogue[open]').waitFor();
     assert.equal(await p.locator('#martialAwardSpeech').textContent(),row.text);
     assert.equal(await p.locator('#martialAwardPortrait').isVisible(),!!row.face);
     if(row.face)assert.equal(await p.locator('#martialAwardPortrait').getAttribute('data-asset'),row.face);
     await hit('#martialAwardNext');
    }
    assert.equal(await snap(),a);
   }
   await hit('#return');
   assert.ok(await p.evaluate(()=>current.awards.at(-1).place!==null));
   console.log('Martial placement',expectedPlace, 'real ISO motion cues',Array.from(cues).join(','),'award card, original dialogue / JSON / home');
  });
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
