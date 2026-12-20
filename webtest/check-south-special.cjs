'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const J=require('../rng/journey.cjs'),grown=require('../rng/guardian-trained-route.cjs');
if(!process.argv[2])throw Error('Pass Golden ISO');
(async()=>{
 const b=await chromium.launch({channel:'msedge'});
 try{
  for(const move of process.argv.includes('--final')?['mermaid','giant']:process.argv.includes('--fish')?['snake','fish']:process.argv.includes('--dragonhead')?['dragonhead']:process.argv.includes('--amoeba')?['amoeba']:['fight','hide','talk','win']){
   const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:390,height:850}}),bad=[];
   p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())});
   await p.goto(pathToFileURL(path.join(__dirname,'Journey.html')).href);
   if(['talk','win','amoeba','dragonhead','snake','fish','mermaid','giant'].includes(move)){
    const {state}=grown(false);a.ok(state.stamina>=200&&!state.lab);
    await p.locator('#read').setInputFiles({name:'trained.json',mimeType:'application/json',buffer:Buffer.from(J.save(state))});
    await p.waitForFunction(()=>current?.phase==='plan');
   }else await p.tap('#new');
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
   await p.waitForFunction(()=>!!outfitDisc);
   await p.clock.install();
   await p.tap('#adventureSouth');
   await p.waitForFunction(()=>!adventureLab?.busy&&!!adventureLab?.readSpecial);
   await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1000)));
   const trace=exit=>p.evaluate(({exit,kind})=>{
    const {walker,map}=adventureLab,seen=new Set(),dirs=['north','south','west','east'];
    const q=[[walker,'']];
    for(let i=0;i<q.length;i++){
     const [w,seq]=q[i],x=w.cameraX+w.column,y=w.cameraY+w.row+2;
     const key=[x,y,w.lastHorizontal,w.lastVertical].join();
     if(seen.has(key))continue;seen.add(key);
     const areaFlag=Expedition.southWaterFlag(map,x,y);
     const dry=map.attributes[y*map.width+x]===1&&map.attributes[y*map.width+x+1]===1;
     if(!exit&&y>=37&&(kind==='mermaid'?areaFlag<0:dry&&areaFlag===0)&&
       Expedition.southSecondaryPool(x,y,areaFlag).join()===({amoeba:'2,1',dragonhead:'13,1',snake:'22,1',fish:'23,1',mermaid:'24',giant:'25,1'}[kind]??'1')&&
       Expedition.southOpponent(x,y,areaFlag,()=>1)===0)return seq;
     for(let d=0;d<4;d++){
      let r=Expedition.expeditionTerrainStep(w,dirs[d],map.attributes);
      for(let n=0;r.forcedDirection!==null&&n<256;n++)r=Expedition.expeditionTerrainStep(r.state,dirs[r.forcedDirection],map.attributes);
      const v=r.state;
      const x=v.cameraX+v.column,y=v.cameraY+v.row+2;
      if(exit&&r.code===7&&Expedition.regionalExit(3,x,y))return seq+d;
      const current=r.code===7?Expedition.southCurrent(v):null;
      if(current)q.push([current,seq+d]);
      else if(r.code===null)q.push([v,seq+d]);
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
    await p.tap('#westReturn');await p.tap('#resume');
    return replyRoute.length;
   };
   await p.tap('#southSpecial');await p.tap('#forestTalk');
   for(let attempt=0;attempt<12;attempt++){
    for(let i=0;i<300&&await p.isHidden('#forestDialog');i++)await p.clock.runFor(160);
    const target={amoeba:'阿米巴',dragonhead:'龍頭蟲',snake:'蛇身女',fish:'魚人',mermaid:'狂人魚',giant:'巨人'}[move];
    if(!target||await p.textContent('#forestPerson')===target||await p.isHidden('#forestDialog'))break;
    // Ordinary trained talk skips an intervening event 1 without changing the terrain or injecting a new draw.
    await p.tap('#forestGreet');a.ok(await p.isVisible('#forestBack'));await p.tap('#forestBack');
   }
   a.ok(await p.isVisible('#forestDialog'));
   a.equal(await p.evaluate(()=>adventureLab.encounter.secondary),true);
   if(move==='mermaid')a.equal(await p.evaluate(()=>{const {map,walker:w}=adventureLab;return Expedition.southWaterFlag(map,w.cameraX+w.column,w.cameraY+w.row+2);}),-1);
   a.match(await p.textContent('#forestPerson'),({amoeba:/阿米巴/,dragonhead:/龍頭蟲/,snake:/蛇身女/,fish:/魚人/,mermaid:/狂人魚/,giant:/巨人/}[move]??/誘拐小孩的人/));
   a.equal(await p.evaluate(()=>Journey.save(current)),before);
   if(move==='talk'){
    await p.tap('#forestGreet');
    a.ok(await p.isVisible('#forestBack'),await p.textContent('#forestAttackHint'));
    a.match(await p.textContent('#forestIntro'),/『.+』/);
    await p.tap('#forestBack');await p.tap('#forestTalk');
    const replyRoute=await returnPath();
    a.ok(await p.evaluate(()=>current.log.at(-1).region==='south'&&
     Journey.save(current)===Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1')))));
    a.deepEqual(bad,[]);
    console.log('Ordinary trained South talk: '+route.length+' out / '+replyRoute+' back; original answer, no battle and strict save.');
    await p.close();continue;
   }
   if(move==='hide'){
    await p.tap('#forestHide');
    if(await p.isVisible('#forestBack')){
     await p.tap('#forestBack');
     a.equal(await p.evaluate(()=>adventureLab.departure.phase),'expedition');
     a.equal(await p.evaluate(()=>Journey.save(current)),before);
     console.log('Ordinary South hide left the special encounter without committing any career state; '+route.length+' moves.');
     a.deepEqual(bad,[]);await p.close();continue;
    }
    a.ok(await p.isHidden('#forestHide'));
   }
   await p.tap('#forestAttack');
   a.ok(await p.isVisible('#forestHit'),await p.textContent('#forestAttackHint'));
   while(await p.isVisible('#forestHit'))await p.tap('#forestHit');
   if(['win','amoeba','dragonhead','snake','fish','mermaid','giant'].includes(move)){
    const {status,delta}=await p.evaluate(()=>adventureLab.departure.expedition.lastBattle);
    if(['dragonhead','snake','fish','mermaid','giant'].includes(move))a.ok([1,4].includes(status));else a.equal(status,1);
    if(status===4||['amoeba','dragonhead'].includes(move))a.equal(delta,0);
    else a.ok(delta>=1&&delta<={win:150,snake:50,fish:80,mermaid:125,giant:200}[move]);
    a.equal(await p.evaluate(()=>Journey.save(current)),before);
    await p.tap('#forestContinue');await p.tap('#forestTalk');
    const back=await returnPath();
    a.deepEqual(await p.evaluate(()=>{
     const s=Journey.load(localStorage.getItem('pm2-journey-v1'));
     return [s.secondaryWins,s.log.at(-1).delta,!!s.southDragonWon,Journey.save(s)===Journey.save(current)];
    }),[status===1?1:undefined,delta,false,true]);a.deepEqual(bad,[]);
    console.log('Ordinary trained South '+move+' ended with status '+status+' and '+delta+'G, took '+back+' moves home, and reloaded reward once.');
    await p.close();continue;
   }
   a.equal(await p.evaluate(()=>adventureLab.departure.expedition.lastBattle.status),2);
   await p.tap('#forestContinue');await p.tap('#resume');
   a.ok(await p.evaluate(()=>current.log.at(-1).region==='south'&&current.butler===2&&
    Journey.save(current)===Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1')))));
   a.deepEqual(bad,[]);
   console.log('Ordinary South '+move+' special encounter: '+route.length+' real moves; original text, defeat, home and strict save.');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
