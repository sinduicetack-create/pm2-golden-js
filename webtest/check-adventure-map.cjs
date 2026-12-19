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
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey.html')).href)
  // Keep this test independent from any existing personal browser progress.
  await p.tap('#new')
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
  assert.deepEqual(bad,[])
  console.log('Six original expedition map layers and static viewports verified in offline Edge; forest movement logic checked on original terrain.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
